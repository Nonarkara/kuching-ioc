import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { collectLayer, publishSnapshot } from "../build.mjs";
import { contentSecurityPolicy } from "../site-build.mjs";

const ids = ["drainage", "transit", "land_use", "flood_risk", "flood_zones", "mpp_wards"];
const pathFor = id => `api/layers/${id}.json`;
const sha256 = body => createHash("sha256").update(body).digest("hex");
const artifact = name => new URL(`../public/${name}`, import.meta.url);

test("the staged release retains real GIS bytes and keeps its receipts consistent", async t => {
  const work = await mkdtemp(join(tmpdir(), "pages-snapshot-"));
  t.after(() => rm(work, { force: true, recursive: true }));
  const publicDir = join(work, "public");
  await mkdir(join(publicDir, "api", "layers"), { recursive: true });
  for (const name of ["_headers", "404.html", "index.html", "api/dashboard.json", ...ids.map(pathFor)]) {
    await copyFile(artifact(name), join(publicDir, name));
  }
  const read = name => readFile(join(publicDir, name), "utf8");
  const original = await read("api/dashboard.json");
  const oldDrainage = await read(pathFor("drainage"));
  const layers = await Promise.all(ids.map(id => collectLayer(id, async () => {
    if (id === "drainage") return '{"type":"FeatureCollection","features":[]}';
    return read(pathFor(id));
  }, publicDir)));
  const metadata = {
    publicDir, assetVersion: "fixture-release", builtAt: "2026-12-12T01:02:03.000Z", buildDurationMs: 200,
    pagesUrl: "https://kuching.nonarkara.org/", liveUrl: "https://kuching.nonarkara.org/",
  };

  await assert.rejects(publishSnapshot({}, layers, metadata), /lacks a generation time/);
  await assert.rejects(publishSnapshot(JSON.parse(original), layers.slice(1), metadata), /Incomplete GIS layer set/);
  assert.equal(await read("api/dashboard.json"), original);
  assert.equal(await read(pathFor("drainage")), oldDrainage);

  const payload = JSON.parse(original);
  payload.groundPulse = { lanes: [{ label: "Padawan", history: [{ mentions24h: 2 }] }] };
  const manifest = await publishSnapshot(payload, layers, metadata);
  const health = JSON.parse(await read("health.json"));
  const index = await read("index.html");
  assert.equal(health.baked_at, manifest.builtAt);
  assert.equal(health.build_id, manifest.assetVersion);
  assert.equal(health.snapshot_hash, manifest.snapshotHash);
  assert.deepEqual(JSON.parse(await read("api/build-manifest.json")), manifest);
  assert.deepEqual(JSON.parse(await read("api/dashboard.json")), payload);
  assert.match(index, /app\.js\?v=fixture-release/);
  assert.ok((await read("_headers")).includes(contentSecurityPolicy(index)));
  const drainage = manifest.layers.find(layer => layer.id === "drainage");
  assert.equal(drainage.delivery, "retained");
  assert.equal(drainage.features, JSON.parse(oldDrainage).features.length);
  assert.equal(drainage.fetchedAt, JSON.parse(oldDrainage).meta.fetchedAt);
  assert.equal(drainage.sha256, sha256(await read(pathFor("drainage"))));
  assert.equal(await read(pathFor("drainage")), oldDrainage);
  assert.equal(manifest.layers.find(layer => layer.id === "transit").delivery, "current-bake");
});
