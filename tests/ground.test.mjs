import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { parseGround, hillshade, PEAKS } from '../public/ground.js';
import { instancesFor } from '../public/city-overview.js';

const dir = new URL('../public/data/terrain/', import.meta.url);
const meta = JSON.parse(readFileSync(new URL('ground.json', dir))), packed = readFileSync(new URL('ground.bin', dir));
const ground = parseGround(new Uint8Array(gunzipSync(packed)), meta.grids);

test('the terrain file matches its record and names its source', () => {
  assert.equal(createHash('sha256').update(packed).digest('hex'), meta.sha256);
  assert.match(meta.attribution, /COPERNICUS/);
});

test('hills stand where OpenStreetMap says they are, and the city is low', () => {
  for (const p of PEAKS) { // the highest post within about 400 m of the mapped summit
    let top = 0;
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) top = Math.max(top, ground.heightAt(p.lon + a * .001, p.lat + b * .001));
    assert.ok(Math.abs(top - p.m) < 60, `${p.name}: ${top.toFixed(0)} m against ${p.m} m`);
  }
  assert.ok(ground.heightAt(110.345, 1.558) < 20);
  assert.equal(ground.heightAt(110.3, 1.82), 0); // sea
  assert.equal(ground.heightAt(0, 0), 0); // outside the file is flat, never NaN
});

test('no cliff where the detailed grid meets the wide one', () => {
  const g = meta.grids[0];
  for (let lat = g.south + .03; lat < g.north; lat += .01)
    assert.ok(Math.abs(ground.heightAt(g.west - 1e-6, lat) - ground.heightAt(g.west + 1e-6, lat)) < 1);
});

test('a box on a slope reaches the ground at its lowest corner and keeps its roof height', () => {
  const slope = (lon) => 50 + (lon - 110) * 111320 * .2, b = { lon: 110, lat: 1.5, width: 20, length: 40, angle: 0, height: 10 };
  const one = instancesFor({ box: () => b }, { count: 1 }, { lon: 110, lat: 1.5 }, false, slope);
  const [floor, tall] = [one.translation[2], one.scale[2]];
  assert.ok(floor < 46.1 && floor > 44, String(floor));
  assert.ok(Math.abs(floor + tall - 60) < 1e-3);
});

test('shading is clear on flat land and dark on slopes facing away from the light', () => {
  const g = { width: 5, height: 5, kx: 1000, ky: 1000, west: 0, north: 0, z: Int16Array.from({ length: 25 }, (_, i) => -(i % 5) * 60) };
  assert.ok(hillshade(g).data[(2 * 5 + 2) * 4 + 3] > 40);
  assert.equal(hillshade({ ...g, z: new Int16Array(25) }).data[(2 * 5 + 2) * 4 + 3], 0);
});

test('the page asks for every board module at once', async () => {
  const { boardModules, renderIndexHtml } = await import('../site-build.mjs');
  const names = await boardModules(), html = await renderIndexHtml({ assetVersion: 'abc' });
  for (const name of ['ground.js', 'city-overview.js', 'glb.js']) assert.ok(names.includes(name), name);
  for (const name of names) assert.ok(html.includes(`<link rel="modulepreload" href="./${name}?v=abc" />`), name);
});

test('a hidden 2D map is not counted as fitted, and is fitted when it is shown', () => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /hasInitialMapFit = true/);
  assert.match(app, /invalidateSize\(\);\s+if \(!state\.hasInitialMapFit\) fitInitialView\(\)/);
});
