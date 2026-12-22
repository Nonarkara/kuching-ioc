#!/usr/bin/env node
// ---------------------------------------------------------------------------
// Snapshot build for Cloudflare Pages.
//
// Boots a local server, gathers and validates the release files, then writes
// the staged snapshot to public/. The Pages workflow deploys only after success.
//
// Usage:  node build.mjs
//
// Works locally too — `node build.mjs && npx serve public` gives you a fully
// static preview without keeping the server running.
// ---------------------------------------------------------------------------

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";
import {
  DEFAULT_LIVE_URL,
  DEFAULT_PAGES_URL,
  PUBLIC_DIR,
  renderIndexHtml,
  renderPagesHeaders,
  resolveAssetVersion,
} from "./site-build.mjs";
import { fetchGroundPulseHistory } from "./scripts/sheets-read.mjs";
import { buildHealthPayload } from "./public/data-health.js";

const BUILD_PORT = 9876;
const HEALTH_OUTPUT_PATH = join(PUBLIC_DIR, "health.json");
const BASE = `http://127.0.0.1:${BUILD_PORT}`;
const MAX_WAIT_MS = 300_000;
const LAYER_IDS = ["drainage", "transit", "land_use", "flood_risk", "flood_zones", "mpp_wards"];
const layerPath = (id) => `api/layers/${id}.json`;

// Keys that record WHEN a bake or fetch ran, not WHAT was observed. Every bake
// boots a fresh server with an empty cache, so these differ on every run; hashing
// them made the scheduled deploy-skip impossible to trigger.
const BAKE_STAMP_KEYS = new Set(["generatedAt", "updatedAt", "fetchedAt", "serverNow", "builtAt", "timeSignal"]);
function stripBakeStamps(value) {
  if (Array.isArray(value)) return value.map(stripBakeStamps);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) if (!BAKE_STAMP_KEYS.has(k)) out[k] = stripBakeStamps(v);
  return out;
}

/**
 * Deterministic content hash of the baked snapshot + GIS layer digests + commit SHA.
 * Bake/fetch stamps are removed at every depth, so an unchanged scheduled re-bake
 * produces the same hash and CI can skip a redundant deploy; any change to an
 * observation, a layer, or the commit changes it.
 */
export function computeSnapshotHash(parsedPayload, layerDigests = {}, commitSha = "") {
  const canonical = {
    commitSha: String(commitSha || ""),
    payload: stripBakeStamps(parsedPayload || {}),
    layers: Object.keys(layerDigests).sort().map((k) => [k, layerDigests[k]]),
  };
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

// Layer metadata has the same per-fetch stamps as the dashboard. Hash parsed
// content so indentation and a successful re-fetch cannot masquerade as change.
export function computeLayerDigest(layer) {
  return createHash("sha256").update(JSON.stringify(stripBakeStamps(layer))).digest("hex");
}

// Even unchanged observations need a fresh retrieval receipt. Never let this
// optimization preserve an old bake indefinitely (warnings use a 2h window).
export function shouldSkipScheduledDeploy(event, next, live, now = Date.now()) {
  const age = now - Date.parse(live?.baked_at);
  return event === "schedule" && typeof next?.snapshot_hash === "string"
    && next.snapshot_hash.length === 64 && next.snapshot_hash === live?.snapshot_hash
    && Number.isFinite(age) && age >= 0 && age < 60 * 60 * 1000;
}

export async function writeHealthArtifact(parsedPayload, { buildId, bakedAt, snapshotHash, outputPath = HEALTH_OUTPUT_PATH } = {}) {
  const health = buildHealthPayload(parsedPayload, { buildId, bakedAt, snapshotHash });
  const tmpPath = `${outputPath}.tmp`;
  await writeFile(tmpPath, `${JSON.stringify(health, null, 2)}\n`);
  await rename(tmpPath, outputPath);
  return health;
}

async function fetchWithRetry(url, signal, retries = 2, timeout = 90_000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    signal.throwIfAborted();
    try {
      const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (!text || text.length < 2) throw new Error("Empty body");
      return text;
    } catch (error) {
      console.warn(`  [attempt ${attempt}/${retries}] ${url}: ${error.message}`);
      if (attempt === retries) throw error;
      await delay(2000 * attempt, undefined, { signal });
    }
  }
}

async function waitForServer(server, signal, maxMs = 30_000) {
  let listening = false;
  let failure;
  server.stdout.on("data", (data) => {
    if (data.toString().includes(`listening on ${BASE}`)) listening = true;
  });
  server.once("error", (error) => { failure = error; });
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (failure || server.exitCode !== null || server.signalCode !== null) {
      throw failure || new Error("Bake server exited before listening");
    }
    if (listening) return;
    await delay(200, undefined, { signal });
  }
  throw new Error("Server did not become ready in time");
}

function inspectLayer(id, body, delivery) {
  const layer = JSON.parse(body);
  if (layer?.type !== "FeatureCollection" || !Array.isArray(layer.features) || !layer.features.length
      // Flood history is a list of named places; it has no mapped outline to give.
      || layer.features.some(feature => feature?.type !== "Feature" || (id !== "flood_zones" && !feature.geometry))) {
    throw new Error(`${id}: response is not a non-empty mapped FeatureCollection`);
  }
  return {
    id,
    status: delivery === "retained" ? "rejected" : "fulfilled",
    delivery,
    features: layer.features.length,
    digest: computeLayerDigest(layer),
    sha256: createHash("sha256").update(body).digest("hex"),
    fetchedAt: layer.meta?.fetchedAt ?? null,
    sourceUpdatedAt: layer.meta?.updatedAt ?? null,
  };
}

function validatePublicDashboard(payload, body) {
  for (const [index, source] of payload.sources.entries()) {
    const url = typeof source?.url === "string" && URL.canParse(source.url) ? new URL(source.url) : null;
    if (!url || url.protocol !== "https:" || url.username || url.password) {
      throw new Error(`Dashboard source ${index + 1} lacks a safe HTTPS URL`);
    }
  }
  // These are the client-provided fields deliberately redacted in the public
  // register and roster. Check generated snapshots as well as tracked files.
  const councillors = payload.mppCouncillors;
  const roster = [councillors?.chairman, councillors?.deputy,
    ...(councillors?.wards || []).flatMap((ward) => ward.councillors || [])];
  const localities = payload.mppLocalities;
  const register = [localities?.totals, ...(localities?.items || [])];
  const counts = ["residential", "commercial", "industrial", "exempted"];
  if (roster.some((person) => person?.phone != null)
      || localities?.sheetTotals != null
      || register.some((record) => counts.some((key) => record?.[key] != null))) {
    throw new Error("Dashboard contains private council records");
  }
  const privateContent = /firms\.modaps\.eosdis\.nasa\.gov\/api\/country\/csv\/[0-9a-f]{16,}|wa\.me\/60\d{6,}|google\.com\/maps\/d\/[^\s"]*mid=|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i;
  if (privateContent.test(body)) throw new Error("Dashboard contains a private URL or credential");
}

export async function collectLayer(id, fetchBody, publicDir = PUBLIC_DIR) {
  let body;
  try {
    body = await fetchBody();
    return { body, receipt: inspectLayer(id, body, "current-bake") };
  } catch {
    console.warn(`  → ${id}: new response unavailable or invalid, using previous file if valid`);
  }
  // A missing or invalid retained file fails the build. Publishing with the
  // previous valid file preserves its original dates and exact served bytes.
  body = await readFile(join(publicDir, layerPath(id)), "utf8");
  return { body, receipt: inspectLayer(id, body, "retained") };
}

export async function publishSnapshot(parsed, layers, options = {}) {
  const { assetVersion, builtAt, buildDurationMs, pagesUrl, liveUrl, commitSha } = options;
  const publicDir = options.publicDir ?? PUBLIC_DIR;
  if (!Number.isFinite(Date.parse(parsed?.generatedAt)) || !Array.isArray(parsed.sources) || !parsed.sources.length) {
    throw new Error("Dashboard payload lacks a generation time or source records");
  }
  if (layers.length !== LAYER_IDS.length || LAYER_IDS.some(id => !layers.some(layer => layer.receipt.id === id))) {
    throw new Error("Incomplete GIS layer set");
  }
  const dashboard = JSON.stringify(parsed);
  validatePublicDashboard(parsed, dashboard);
  const layerDigests = Object.fromEntries(layers.map(({ receipt }) => [receipt.id, [receipt.digest, receipt.delivery]]));
  const snapshotHash = computeSnapshotHash(parsed, layerDigests, commitSha);
  const boardLabel = "SNAPSHOT BOARD";
  const deploymentMode = "pages-static";
  const manifest = {
    assetVersion, builtAt, buildDurationMs, deploymentMode, boardLabel, pagesUrl, liveUrl,
    dashboardSizeKb: Math.round(Buffer.byteLength(dashboard) / 1024),
    snapshotHash,
    layers: layers.map(({ receipt }) => receipt),
  };
  const index = await renderIndexHtml({ ...manifest, env: options.env });
  const headers = renderPagesHeaders(index, await readFile(join(publicDir, "_headers"), "utf8"));
  if (!(await readFile(join(publicDir, "404.html"))).length) throw new Error("Missing Pages 404 document");

  const staged = await mkdtemp(join(publicDir, "..", ".bake-"));
  try {
    const files = new Map(layers.map(({ body, receipt }) => [layerPath(receipt.id), body]));
    files.set("api/dashboard.json", dashboard);
    files.set("index.html", index);
    files.set("_headers", headers);
    const health = buildHealthPayload(parsed, { buildId: assetVersion, bakedAt: builtAt, snapshotHash });
    files.set("health.json", JSON.stringify(health, null, 2));
    files.set("api/build-manifest.json", JSON.stringify(manifest, null, 2));
    await mkdir(join(staged, "api", "layers"), { recursive: true });
    // Complete all fallible data preparation before replacing any output.
    for (const [path, body] of files) await writeFile(join(staged, path), body);
    for (const path of files.keys()) await rename(join(staged, path), join(publicDir, path));
    return manifest;
  } finally {
    await rm(staged, { recursive: true, force: true });
  }
}

export async function buildSnapshot(fetchBody, options) {
  const publicDir = options.publicDir ?? PUBLIC_DIR;
  // Warming drainage before asking for the dashboard lets the server derive
  // water-path context from the same layer response delivered with the bake.
  const drainage = await collectLayer("drainage", () => fetchBody("/api/layers/drainage"), publicDir);
  const parsed = JSON.parse(await fetchBody("/api/dashboard"));
  await options.enrich?.(parsed);
  const layers = await Promise.all(LAYER_IDS.map((id) => id === "drainage" ? drainage
    : collectLayer(id, () => fetchBody(`/api/layers/${id}`), publicDir)));
  options.signal?.throwIfAborted();
  const { builtAt = new Date().toISOString(), buildDurationMs = Date.now() - options.started } = options;
  return publishSnapshot(parsed, layers, { ...options, builtAt, buildDurationMs });
}

async function main() {
  const started = Date.now();
  const buildStartedAt = new Date().toISOString();
  const assetVersion = resolveAssetVersion({ builtAt: buildStartedAt });
  console.log("=== Greater Kuching IOC — Static Build ===");
  console.log(`Port: ${BUILD_PORT} | Budget: ${MAX_WAIT_MS / 1000}s | Asset: ${assetVersion}`);

  // 1. Boot the server.
  const server = spawn(process.execPath, ["server.mjs"], {
    env: {
      ...process.env,
      HOST: "127.0.0.1",
      PORT: String(BUILD_PORT),
      ASSET_VERSION: assetVersion,
    },
    stdio: ["ignore", "pipe", "pipe"],
    cwd: import.meta.dirname,
  });
  server.stdout.on("data", (d) => process.stdout.write(`  [server] ${d}`));
  server.stderr.on("data", (d) => process.stderr.write(`  [server:err] ${d}`));

  const signal = AbortSignal.timeout(MAX_WAIT_MS);
  let exitCode = 0;
  try {
    console.log("Waiting for server...");
    await waitForServer(server, signal);
    console.log("Server ready.");

    const manifest = await buildSnapshot((path) => path === "/api/dashboard"
      ? fetchWithRetry(`${BASE}${path}`, signal, 2, 120_000)
      : fetchWithRetry(`${BASE}${path}`, signal, 1, 90_000), {
      assetVersion,
      started,
      signal,
      pagesUrl: process.env.PAGES_PUBLIC_URL || DEFAULT_PAGES_URL,
      liveUrl: process.env.LIVE_IOC_URL || DEFAULT_LIVE_URL,
      commitSha: process.env.GITHUB_SHA || "",
      async enrich(parsed) {
        try {
          const history = await fetchGroundPulseHistory({
            sheetId: process.env.GOOGLE_SHEETS_ID,
            saJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
            daysBack: 14,
            signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
          });
          for (const lane of parsed.groundPulse?.lanes || []) {
            if (history) lane.history = history[lane.label] || [];
          }
        } catch {
          // Provider responses may contain spreadsheet or account details.
          console.warn("  → Ground Pulse archive unavailable");
        }
      },
    });
    for (const layer of manifest.layers) console.log(`  → ${layer.id}: ${layer.features} features (${layer.delivery})`);
    console.log(`  → Pages snapshot ${manifest.snapshotHash.slice(0, 12)}`);

    console.log(`\n✓ Build complete in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  } catch (error) {
    console.error(`\n✗ Build failed: ${error.message}`);
    exitCode = 1;
  } finally {
    server.kill("SIGTERM");
    // Grace period.
    await delay(500);
    if (server.exitCode === null && server.signalCode === null) server.kill("SIGKILL");
  }

  process.exit(exitCode);
}

// realpath both sides: a symlinked invocation (/tmp -> /private/tmp on macOS)
// must still build, never exit 0 having written nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main();
}
