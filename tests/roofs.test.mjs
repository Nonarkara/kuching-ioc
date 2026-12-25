import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { roofKind, roofRise, roofRects, roofTriangles, roofFor } from '../public/roofs.js';
import { unitShape, boxShape } from '../public/city-overview.js';

const rect = (w, h, x = 0, y = 0) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const L = [[0, 0], [14, 0], [14, 6], [6, 6], [6, 14], [0, 14], [0, 0]];
// Every slope must face the sky, or it is lit from inside and reads as a hole.
const upward = tris => tris.every(([a, b, c]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0);

test('no height, no roof; the mapped shape wins over the drawn one', () => {
  assert.equal(roofKind({ height: null, area: 100, length: 10, width: 10 }).kind, 'flat');
  assert.deepEqual(roofKind({ shape: 'pyramidal', height: 30, area: 100, length: 10, width: 10 }), { kind: 'pyramid', mapped: true });
  assert.deepEqual(roofFor({ ring: rect(10, 8), top: null }).slopes, []);
});

test('low houses get pitched roofs; towers, parts, courtyards and specks stay flat', () => {
  const at = o => roofKind({ height: 5, area: 120, length: 12, width: 10, ...o }).kind;
  assert.equal(at({}), 'hip'); assert.equal(at({ length: 30, width: 8, area: 240 }), 'gable');
  assert.equal(at({ height: 40 }), 'flat'); assert.equal(at({ part: true }), 'flat'); assert.equal(at({ area: 20 }), 'flat');
  assert.equal(at({ area: 4000, length: 80, width: 50 }), 'shed');
  assert.deepEqual(roofFor({ ring: rect(20, 20), holes: 1, top: 6 }).slopes, []);
});

test('the known height stays the highest point, whatever the outline', () => {
  for (const ring of [rect(12, 8), L]) {
    const r = roofFor({ ring, top: 7 });
    assert.ok(r.slopes.length && r.eave < 7 && r.eave > 4);
    const peak = Math.max(...r.slopes.flat().map(p => p[2]));
    assert.ok(Math.abs(r.eave + peak - 7) < 1e-9);
    assert.ok(upward(r.slopes));
  }
  assert.ok(roofRise('gable', 5, 100) <= 5 * .35);
});

test('an L-shaped house gets two wings; a round or ragged outline gets none', () => {
  const wings = roofRects(L);
  assert.equal(wings.length, 2);
  for (const w of wings) assert.ok(Math.abs(w.length - 14) < 1e-6 && Math.abs(w.width - 6) < 1e-6);
  const star = Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 4 : 12, a = i % 10 / 10 * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; });
  assert.deepEqual(roofRects(star), []);
});

test('a notched building is roofed in wings, not with one box hanging over the notch', () => {
  const notched = [[0, 0], [60, 0], [60, 30], [40, 30], [40, 22], [0, 22], [0, 0]]; // fills 91% of its box
  for (const r of roofRects(notched)) {
    const c = Math.cos(r.angle), s = Math.sin(r.angle);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = r.cx + (u * r.length * c - v * r.width * s) / 2, y = r.cy + (u * r.length * s + v * r.width * c) / 2;
      assert.ok(!(x < 37 && y > 25), `corner over the notch at ${x.toFixed(1)}, ${y.toFixed(1)}`);
    }
  }
  assert.ok(roofRects(notched).length >= 2);
});

test('a turned house is roofed along its own walls, in either winding', () => {
  const a = Math.PI / 6, turned = rect(20, 8).map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
  for (const ring of [turned, turned.slice().reverse()]) {
    const [r] = roofRects(ring);
    assert.ok(Math.abs(r.length - 20) < 1e-6 && Math.abs(r.width - 8) < 1e-6);
    assert.ok(Math.abs(Math.sin(r.angle - a)) < 1e-6);
  }
});

test('a square house has no empty triangle: one of them stops the renderer', () => {
  for (const kind of ['gable', 'hip', 'half-hip', 'pyramid', 'skillion', 'shed']) {
    const r = roofTriangles(kind, { cx: 0, cy: 0, angle: .4, length: 9, width: 9 }, 1.5);
    for (const [a, b, c] of [...r.slopes, ...r.ends]) {
      const u = a.map((v, i) => b[i] - v), v = a.map((w, i) => c[i] - w);
      assert.ok(Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > .01, kind);
    }
  }
});

test('every roof form faces outward', () => {
  for (const kind of ['gable', 'hip', 'half-hip', 'pyramid', 'skillion', 'shed']) assert.ok(upward(roofTriangles(kind, { cx: 0, cy: 0, angle: .4, length: 12, width: 8 }, 2).slopes), kind);
  for (const shape of ['gable', 'hip']) {
    const m = unitShape(shape);
    for (let i = 0; i < m.position.length; i += 9) {
      const c = [0, 1, 2].map(k => (m.position[i + k] + m.position[i + 3 + k] + m.position[i + 6 + k]) / 3), n = m.normal.slice(i, i + 3);
      assert.ok(n[0] * c[0] + n[1] * c[1] + n[2] * (c[2] - .5) > 0, `${shape} triangle ${i / 9}`);
    }
  }
  assert.equal(boxShape({ height: 0, length: 12, width: 8 }), 'flat');
});

test('real houses around the Assembly mostly get a roof', async () => {
  const { features } = JSON.parse(await readFile(new URL('../public/data/buildings/greater-kuching/14/13214/8120.json', import.meta.url)));
  let houses = 0, roofed = 0;
  for (const f of features) {
    const ring = f.geometry.coordinates[0], [lon0, lat0] = ring[0];
    const local = ring.map(([x, y]) => [(x - lon0) * 111279, (y - lat0) * 110575]);
    const r = roofFor({ ring: local, holes: f.geometry.coordinates.length - 1, top: 5 });
    houses++; if (r.slopes.length) roofed++;
    assert.ok(r.slopes.flat(2).every(Number.isFinite));
  }
  assert.ok(roofed / houses > .7, `${roofed} of ${houses}`);
});
