import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseCity, groupTiles, instancesFor, modelOptions, ASSEMBLY } from '../public/city-overview.js';
import { buildGlb, Mesh, rgb } from '../public/glb.js';
import { buildingDimensionDescription } from '../public/building-geometry.js';

const root = new URL('../public/data/buildings/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('greater-kuching/manifest.json', root)));
const meta = JSON.parse(await readFile(new URL('greater-kuching/city.json', root)));
const bin = await readFile(new URL('greater-kuching/city.bin', root));
const buffer = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length);
const city = parseCity(buffer, manifest);
const glbJson = b => JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + new DataView(b.buffer, b.byteOffset).getUint32(12, true))));

test('city file is the one the manifest describes, one record per footprint', () => {
  assert.equal(createHash('sha256').update(bin).digest('hex'), meta.sha256);
  assert.equal(meta.release, manifest.release);
  assert.equal(meta.records, manifest.fragmentCount);
  assert.equal(meta.heights.source + meta.heights.satellite + meta.heights.unknown, manifest.fragmentCount, 'every footprint is accounted for');
  assert.throws(() => parseCity(buffer.slice(10), manifest), /size/);
});

test('each box sits on its own footprint and is about its size', async () => {
  let checked = 0;
  for (const key of ['14/13214/8120', '14/13213/8121', '14/13215/8130']) {
    const tile = city.tiles.get(key); if (!tile) continue;
    const { features } = JSON.parse(await readFile(new URL(`greater-kuching/${key}.json`, root)));
    features.forEach((f, i) => {
      const ring = f.geometry.coordinates[0], b = city.box(tile, i);
      const lon = ring.map(p => p[0]), lat = ring.map(p => p[1]), slack = 2e-6;
      assert.ok(b.lon >= Math.min(...lon) - slack && b.lon <= Math.max(...lon) + slack && b.lat >= Math.min(...lat) - slack && b.lat <= Math.max(...lat) + slack, `${key} #${i}`);
      const span = Math.hypot((Math.max(...lon) - Math.min(...lon)) * 111280, (Math.max(...lat) - Math.min(...lat)) * 110575);
      assert.ok(b.length <= span + 1, `${key} #${i} is longer than its footprint`);
      checked++;
    });
  }
  assert.ok(checked > 5000);
});

test('no building is taller than the tallest one mapped, and unknown stays unknown', () => {
  let flat = 0, top = 0;
  for (const tile of city.tiles.values()) for (let i = 0; i < tile.count; i++) { const h = city.height(tile.key, i); if (h === null) flat++; else top = Math.max(top, h); }
  assert.equal(flat, meta.heights.unknown); assert.ok(top <= 120, `tallest ${top}`);
});

test('the Assembly box makes way for its model, and phones skip only flat specks', () => {
  const tile = [...city.tiles.values()].find(t => ASSEMBLY.lon >= t.bounds.west && ASSEMBLY.lon < t.bounds.east && ASSEMBLY.lat >= t.bounds.south && ASSEMBLY.lat < t.bounds.north);
  const full = instancesFor(city, tile, ASSEMBLY), lite = instancesFor(city, tile, ASSEMBLY, true);
  for (let i = 0; i < full.translation.length; i += 3) assert.ok(Math.hypot(full.translation[i], full.translation[i + 1]) >= 46.9);
  const raised = a => a.scale.filter((v, i) => i % 3 === 2 && v > 0.5).length;
  assert.equal(raised(lite), raised(full)); assert.ok(lite.scale.length < full.scale.length);
});

test('every block of the city gets its own model cache name', () => {
  // Cesium keys its cache on basePath. Sharing one turned 55 blocks into copies of the Assembly.
  const C = { Axis: {} }, ids = [...groupTiles(city.tiles).keys(), 'assembly'];
  assert.equal(new Set(ids.map(id => modelOptions(C, id, null).basePath)).size, ids.length);
});

test('GLB container is well formed and the landmark keeps its mapped height', async () => {
  const m = new Mesh(); m.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], rgb('#ffffff'));
  const small = buildGlb(m, [{ name: 'a', instances: { translation: new Float32Array(6), rotation: new Float32Array(8), scale: new Float32Array(6) } }]);
  assert.equal(new DataView(small.buffer).getUint32(8, true), small.length); assert.equal(small.length % 4, 0);
  assert.equal(glbJson(small).accessors[glbJson(small).nodes[0].extensions.EXT_mesh_gpu_instancing.attributes.SCALE].count, 2);
  const file = await readFile(new URL('assembly.glb', root)), json = glbJson(new Uint8Array(file));
  assert.equal(file.readUInt32LE(8), file.length);
  const { min, max } = json.accessors[0];
  assert.ok(max[2] <= 100.5 && max[2] >= 99); assert.ok(min[2] >= -0.5); assert.ok(max[0] < 56 && min[0] > -56);
  assert.equal(json.asset.extras.source, 'https://www.openstreetmap.org/way/1357531465');
});

test('a satellite height is named as an estimate in every language', () => {
  const p = { height: 6, heightSource: 'default-estimate', satelliteHeight: 7.5 };
  assert.match(buildingDimensionDescription(p, 'en'), /estimate, 2023: 7\.5 m/);
  assert.match(buildingDimensionDescription(p, 'ms'), /Anggaran.*7\.5 m/); assert.match(buildingDimensionDescription(p, 'zh'), /估算高度 7\.5 m/);
  assert.match(buildingDimensionDescription({ ...p, heightSource: 'overture-height', height: 83 }, 'en'), /Source height 83 m/);
});

test('a failed landmark file cannot take the city down', async () => {
  const source = await readFile(new URL('../public/city-overview.js', import.meta.url), 'utf8');
  assert.match(source, /\n    loadLandmark\(\);\n    if \(heritage\) for [^\n]+\n[^\n]+\n    for \(const \{ id, tiles, origin \} of groups\)/, 'the city must not wait for the Assembly');
  assert.match(source, /retry\(\) \{ if \(landmark === 'failed'\) loadLandmark\(\); \}/);
});
