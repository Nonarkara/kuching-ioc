import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { dataHealth, recentRiverReadings, HEALTH_SOURCE_KEYS, buildHealthPayload } from '../public/data-health.js';
import { computeSnapshotHash, computeLayerDigest, shouldSkipScheduledDeploy, writeHealthArtifact } from '../build.mjs';
const now = Date.parse('2026-09-25T00:00:00Z');
const station = { focus:'padawan', waterLevelM:0, band:'normal', observedAt:'25-09-2026 08:00' };
const payload = stations => ({ generatedAt:new Date(now).toISOString(), infobanjir:{stations} });
test('missing or null readings are unknown, never all clear', () => {
  assert.equal(dataHealth({}, 'padawan', now).uncertain, true);
  assert.equal(dataHealth(payload([{...station,waterLevelM:null}]), 'padawan', now).count, 0);
});
test('zero metres is a real reading, not a missing reading', () => {
  assert.equal(dataHealth(payload([station]), 'padawan', now).uncertain, false);
});
test('Padawan does not borrow other councils’ coverage or hazard band', () => {
  const p = payload([station,{focus:'other',waterLevelM:4,band:'danger'}]);
  assert.equal(dataHealth(p,'padawan',now).highest,'normal');
  assert.equal(dataHealth(p,'greater_kuching',now).highest,'danger');
});

test('only fresh classified readings in the selected scope can drive gauge actions', () => {
  const oldDanger = { ...station, observedAt: '25-09-2026 05:00', waterLevelM: 5, band: 'danger' };
  const metroWarning = { ...station, focus: 'metro', waterLevelM: 4, band: 'warning' };
  const hydro = { status: 'live', stations: [station, oldDanger, metroWarning] };
  assert.deepEqual(recentRiverReadings(hydro, 'padawan', now), [station]);
  assert.deepEqual(recentRiverReadings(hydro, 'greater_kuching', now), [station, metroWarning]);
  assert.deepEqual(recentRiverReadings({ ...hydro, status: 'reference' }, 'padawan', now), []);
});
test('old, invalid and future timestamps require review', () => {
  for (const generatedAt of ['2026-09-24T00:00:00Z','invalid','2026-09-26T00:00:00Z']) {
    assert.equal(dataHealth({...payload([station]),generatedAt},'padawan',now).uncertain,true);
  }
});
test('unclassified readings cannot claim normal', () => {
  assert.equal(dataHealth(payload([{...station,band:'reference'}]),'padawan',now).uncertain,true);
});
test('partial and offline coverage require review even with numeric readings', () => {
  assert.equal(dataHealth(payload([station,{...station,waterLevelM:null}]),'padawan',now).uncertain,true);
  const p = payload([station]);
  p.infobanjir.status = 'offline';
  assert.equal(dataHealth(p,'padawan',now).uncertain,true);
});

test('bake writes valid health.json with every source key data-health.js knows', async (t) => {
  const dashRaw = await fs.readFile(new URL('../public/api/dashboard.json', import.meta.url), 'utf8');
  const dash = JSON.parse(dashRaw);
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kuching-health-'));
  t.after(() => fs.rm(tmpDir, { recursive: true, force: true }));
  const outPath = path.join(tmpDir, 'health.json');

  const hashA = computeSnapshotHash(dash, { drainage: 'abc' }, 'deadbeef');
  const hashB = computeSnapshotHash({ ...dash, generatedAt: '2099-01-01T00:00:00.000Z' }, { drainage: 'abc' }, 'deadbeef');
  assert.equal(hashA, hashB, 'snapshot hash must ignore volatile generatedAt timestamps');

  await writeHealthArtifact(dash, {
    buildId: 'test-build-1',
    bakedAt: '2026-11-25T00:00:00.000Z',
    snapshotHash: hashA,
    outputPath: outPath,
  });

  const parsed = JSON.parse(await fs.readFile(outPath, 'utf8'));
  assert.equal(parsed.service, 'kuching-ioc');
  assert.equal(parsed.build_id, 'test-build-1');
  assert.equal(parsed.baked_at, '2026-11-25T00:00:00.000Z');
  assert.equal(parsed.snapshot_hash, hashA);
  assert.ok(Array.isArray(parsed.sources) && parsed.sources.length > 0);

  const keys = new Set(parsed.sources.map(s => s.key));
  for (const knownKey of HEALTH_SOURCE_KEYS) {
    assert.ok(keys.has(knownKey), `health.json must include source key "${knownKey}"`);
  }
  for (const s of parsed.sources) {
    assert.equal(typeof s.key, 'string');
    assert.ok(s.key.length > 0);
    assert.ok(s.observed_at === null || typeof s.observed_at === 'string');
    assert.equal(typeof s.status, 'string');
  }

  // Also verify buildHealthPayload includes HEALTH_SOURCE_KEYS even on a minimal payload.
  const minimal = buildHealthPayload({});
  const minKeys = new Set(minimal.sources.map(s => s.key));
  for (const knownKey of HEALTH_SOURCE_KEYS) {
    assert.ok(minKeys.has(knownKey), `minimal health payload must include "${knownKey}"`);
  }
});

test('snapshot hash ignores bake stamps at every depth but sees observations, layers and commit', () => {
  const base = { generatedAt: 'a', timeSignal: { serverNow: 'a' },
    infobanjir: { updatedAt: 'a', stations: [{ id: 's1', waterLevelM: 1.2, observedAt: '29-11-2026 21:15' }] },
    news: { updatedAt: 'a', items: [{ title: 'x' }] }, nrebApi: { fetchedAt: 'a', api: 28 },
    sources: [{ id: 'did-ihydro', status: 'live', generatedAt: 'a' }] };
  const rebake = JSON.parse(JSON.stringify(base).replaceAll('"a"', '"b"'));
  const h = (p, l = { d: '1' }, sha = 'c1') => computeSnapshotHash(p, l, sha);
  assert.equal(h(base), h(rebake), 'a second bake with only new stamps must hash the same');
  const moved = structuredClone(base); moved.infobanjir.stations[0].waterLevelM = 1.3;
  assert.notEqual(h(base), h(moved), 'a new reading must change the hash');
  assert.notEqual(h(base), h(base, { d: '2' }), 'a changed layer must change the hash');
  assert.notEqual(h(base), h(base, { d: '1' }, 'c2'), 'a new commit must change the hash');
});

test('health.json never passes a fetch or bake time off as an observation', () => {
  const p = { generatedAt: '2026-11-29T13:18:52Z',
    climate: { weather: { updatedAt: '2026-11-29T13:18:10Z', observedAt: '2026-11-29T21:15' }, air: { updatedAt: '2026-11-29T13:18:10Z' } },
    infobanjir: { updatedAt: '2026-11-29T13:18:21Z', status: 'live', stations: [{ observedAt: '29-11-2026 21:00' }, { observedAt: '29-11-2026 21:15' }] },
    sources: [{ id: 'open-meteo-weather', status: 'live' }, { id: 'nasa-firms', status: 'offline', generatedAt: '2026-11-29T13:18:52Z' }, { id: 'open-meteo-air', status: 'fallback', generatedAt: '2026-11-29T13:18:52Z' }] };
  const by = Object.fromEntries(buildHealthPayload(p, { bakedAt: p.generatedAt }).sources.map(s => [s.key, s]));
  assert.equal(by['nasa-firms'].observed_at, null, 'offline source has no observation');
  assert.equal(by['open-meteo-air'].observed_at, null, 'no observedAt in payload -> null, not the bake time');
  assert.equal(by['open-meteo-weather'].observed_at, '2026-11-29T21:15:00+08:00', 'local Open-Meteo time carries its zone');
  assert.equal(by['did-ihydro'].observed_at, '2026-11-29T21:15:00+08:00', 'latest station reading, not the fetch stamp');
  assert.equal(by['did-ihydro'].fetched_at, '2026-11-29T13:18:21Z');
  for (const s of Object.values(by)) assert.notEqual(s.observed_at, p.generatedAt);
});

test('real GIS fetch stamps do not change the final fingerprint; geometry does', async () => {
  const layer = JSON.parse(await fs.readFile(new URL('../public/api/layers/drainage.json', import.meta.url), 'utf8'));
  const rebake = structuredClone(layer);
  rebake.meta = { ...rebake.meta, fetchedAt: '2099-01-01T00:00:00Z' };
  const fingerprint = fc => computeSnapshotHash({}, { drainage: computeLayerDigest(fc) }, 'same-commit');
  assert.equal(fingerprint(layer), fingerprint(rebake));
  rebake.features[0].geometry.coordinates = [0, 0];
  assert.notEqual(fingerprint(layer), fingerprint(rebake));
});

test('identical scheduled bakes cannot keep expired retrieval receipts online', () => {
  const hash = 'a'.repeat(64), next = { snapshot_hash: hash };
  const now = Date.parse('2026-11-30T10:00:00Z');
  const live = minutes => ({ snapshot_hash: hash, baked_at: new Date(now - minutes * 60000).toISOString() });
  assert.equal(shouldSkipScheduledDeploy('schedule', next, live(30), now), true);
  for (const minutes of [-1, 60, 240]) assert.equal(shouldSkipScheduledDeploy('schedule', next, live(minutes), now), false);
  assert.equal(shouldSkipScheduledDeploy('push', next, live(30), now), false);
  assert.equal(shouldSkipScheduledDeploy('schedule', next, {}, now), false);
  assert.equal(shouldSkipScheduledDeploy('schedule', next, { ...live(30), snapshot_hash: 'b'.repeat(64) }, now), false);
});

test('NREB health preserves the observation independently of retrieval', () => {
  const source = { takenAt: '25 October 2026, Sunday 10:00 P.M.', fetchedAt: '2026-10-26T01:00:00Z' };
  const health = buildHealthPayload({ nrebApi: source, sources: [{ id: 'nreb-api', status: 'live' }] });
  assert.equal(health.sources[0].observed_at, '2026-10-25T14:00:00.000Z');
  assert.equal(health.sources[0].fetched_at, source.fetchedAt);
});
