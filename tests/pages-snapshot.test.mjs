import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildSnapshot, collectLayer, publishSnapshot, shouldSkipScheduledDeploy } from "../build.mjs";
import { contentSecurityPolicy } from "../site-build.mjs";

const ids = ["drainage", "transit", "land_use", "flood_risk", "flood_zones", "mpp_wards"];
const pathFor = id => `api/layers/${id}.json`;
const sha256 = body => createHash("sha256").update(body).digest("hex");
const artifact = name => new URL(`../public/${name}`, import.meta.url);

test("the credential-free Pages fixture bake retains GIS bytes and keeps its receipts consistent", async t => {
  const work = await mkdtemp(join(tmpdir(), "pages-snapshot-"));
  t.after(() => rm(work, { force: true, recursive: true }));
  const publicDir = join(work, "public");
  await mkdir(join(publicDir, "api", "layers"), { recursive: true });
  for (const name of ["_headers", "404.html", "index.html", "api/dashboard.json", "health.json",
    "api/build-manifest.json", ...ids.map(pathFor)]) {
    await copyFile(artifact(name), join(publicDir, name));
  }
  const read = name => readFile(join(publicDir, name), "utf8");
  const original = await read("api/dashboard.json");
  const oldDrainage = await read(pathFor("drainage"));
  const inputs = new Map(await Promise.all(ids.map(async id => [`/api/layers/${id}`, await read(pathFor(id))])));
  const payload = JSON.parse(await readFile(new URL("../design/measure-fixture/dashboard.json", import.meta.url), "utf8"));
  const requests = [];
  async function fixture(path) {
    requests.push(path);
    if (path === "/api/dashboard") return JSON.stringify(payload);
    if (path === "/api/layers/drainage") throw new Error("Fixture drainage request timed out");
    if (path === "/api/layers/transit") return '{"type":"FeatureCollection","features":[]}';
    assert.ok(inputs.has(path), `Unexpected fixture request: ${path}`);
    return inputs.get(path);
  }
  const metadata = {
    publicDir, assetVersion: "fixture-release", builtAt: "2026-12-12T01:02:03.000Z", buildDurationMs: 200,
    pagesUrl: "https://kuching.nonarkara.org/", liveUrl: "https://kuching.nonarkara.org/", env: {},
    commitSha: "fixture-sha",
  };

  await assert.rejects(publishSnapshot({}, [], metadata), /lacks a generation time/);
  await assert.rejects(publishSnapshot(payload, [], metadata), /Incomplete GIS layer set/);
  assert.equal(await read("api/dashboard.json"), original);
  assert.equal(await read(pathFor("drainage")), oldDrainage);

  payload.groundPulse = { lanes: [{ label: "Padawan", history: [{ mentions24h: 2 }] }] };
  const manifest = await buildSnapshot(fixture, metadata);
  assert.deepEqual(requests.slice(0, 2), ["/api/layers/drainage", "/api/dashboard"]);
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
  for (const { id, sha256: expected } of manifest.layers) assert.equal(sha256(await read(pathFor(id))), expected);
  assert.equal(await read(pathFor("drainage")), oldDrainage);
  assert.equal(manifest.layers.find(layer => layer.id === "transit").delivery, "retained");
  assert.equal(manifest.layers.find(layer => layer.id === "land_use").delivery, "current-bake");

  payload.generatedAt = "2026-12-12T01:32:03.000Z";
  const rebake = await buildSnapshot(fixture, { ...metadata, builtAt: payload.generatedAt });
  const nextHealth = JSON.parse(await read("health.json"));
  assert.notEqual(rebake.builtAt, manifest.builtAt);
  assert.equal(nextHealth.snapshot_hash, health.snapshot_hash);
  const now = Date.parse(rebake.builtAt);
  assert.equal(shouldSkipScheduledDeploy("schedule", nextHealth, health, now), true);
  assert.equal(shouldSkipScheduledDeploy("schedule", nextHealth, health, now + 30 * 60_000), false);

  const files = ["index.html", "_headers", "health.json", "api/dashboard.json", "api/build-manifest.json"];
  const receipt = await Promise.all(files.map(read));
  const layers = await Promise.all(ids.map(id => collectLayer(id, () => fixture(`/api/layers/${id}`), publicDir)));
  const unsafe = structuredClone(payload);
  unsafe.sources[0].url = "file:///example";
  await assert.rejects(publishSnapshot(unsafe, layers, metadata), /safe HTTPS URL/);
  unsafe.sources[0].url = "https://example.test/";
  unsafe.mppLocalities.items[0].residential = 33;
  await assert.rejects(publishSnapshot(unsafe, layers, metadata), /private council records/);

  // A corrupt retained layer is fatal when the source is also unavailable.
  const retainedPath = join(publicDir, pathFor("drainage"));
  await writeFile(retainedPath, '{"type":"FeatureCollection","features":[]}');
  await assert.rejects(buildSnapshot(fixture, metadata), /drainage: response is not a non-empty mapped FeatureCollection/);
  assert.deepEqual(await Promise.all(files.map(read)), receipt);
  await writeFile(retainedPath, oldDrainage);
  const recovered = await buildSnapshot(path => path === "/api/layers/drainage"
    ? inputs.get(path)
    : fixture(path), { ...metadata, builtAt: "2026-12-12T01:34:03.000Z" });
  assert.equal(recovered.layers.find(layer => layer.id === "drainage").delivery, "current-bake");
  assert.equal(shouldSkipScheduledDeploy("schedule", JSON.parse(await read("health.json")), health, now), false);
});
