import test from 'node:test';
import assert from 'node:assert/strict';
import { AREA, BARRAGE, buildGrid, createSim, buildScenario, storm, sineTide, floodDepth, floodFrame, ordinaryWater } from '../public/flood-model.js';
import { firstHours, bandOf, COPY_KEYS } from '../public/flood-view.js';

// A small square of made-up ground: nx by ny cells of about 93 m.
const box = (nx, ny) => ({ west: 110.3, north: 1.5, step: AREA.step, east: 110.3 + nx * AREA.step, south: 1.5 - ny * AREA.step });
const flat = (area, height = () => 5) => buildGrid((lon, lat) => height(Math.floor((lon - area.west) / area.step), Math.floor((area.north - lat) / area.step)), [], area);
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test('rain in a walled box is all still there, and never negative', () => {
  const grid = flat(box(12, 12), (i, j) => Math.hypot(i - 6, j - 6));
  const sim = createSim(grid, { rain: [50, 0, 0] });
  sim.until(3);
  const fell = 0.05 * grid.nx * grid.ny * grid.dx * grid.dy;
  near(sim.volume(), fell, fell * 1e-6);
  assert.ok(sim.h.every(h => h >= 0));
  assert.ok(sim.h[6 * 12 + 6] > 0.5, 'water gathers in the hollow');
  assert.ok(sim.h[0] < 0.05, 'and leaves the rim');
});

test('a still lake over uneven ground stays still', () => {
  const grid = flat(box(10, 10), (i, j) => (i * 7 + j * 3) % 4);
  const sim = createSim(grid, { initial: k => 5 - grid.bed[k] });
  sim.until(1);
  for (let k = 0; k < sim.h.length; k++) near(sim.h[k] + grid.bed[k], 5, 1e-6);
});

test('a bump in deep water smooths out instead of sloshing cell to cell', () => {
  const grid = flat(box(40, 3), () => 0);
  const sim = createSim(grid, { initial: k => 10 + (k % 40 === 20 ? 0.5 : 0) });
  sim.until(2);
  const row = Array.from(sim.h.slice(40, 80));
  assert.ok(Math.max(...row) - Math.min(...row) < 0.05, `left ${Math.max(...row) - Math.min(...row)} m of ripple`);
});

test('a high sea holds the outlet back', () => {
  const run = tideM => {
    const grid = flat(box(8, 3), i => i === 7 ? 0 : 1);
    const sim = createSim(grid, { rain: [100, 0, 0, 0], tide: () => tideM, outlets: [{ cell: 15, capacityM2: 50 }] });
    sim.until(4);
    return sim.volume();
  };
  assert.ok(run(2) > run(-2) * 1.2);
});

test('mapped waterways are cut through cells that share a side', () => {
  const area = box(10, 10);
  const line = [[area.west + AREA.step * 0.5, area.north - AREA.step * 0.5], [area.west + AREA.step * 8.5, area.north - AREA.step * 8.5]];
  const grid = buildGrid(() => 5, [{ properties: { kind: 'stream' }, geometry: { type: 'LineString', coordinates: line } }], area);
  const cut = [...grid.channel.keys()].filter(k => grid.channel[k]);
  assert.equal(cut.length, 17);
  for (let n = 1; n < cut.length; n++) {
    const a = cut[n - 1], b = cut[n];
    assert.equal(Math.abs(a % 10 - b % 10) + Math.abs(Math.floor(a / 10) - Math.floor(b / 10)), 1);
  }
  near(grid.bed[cut[0]], 4, 1e-6);
});

test('the scenario starts from an ordinary day whatever is chosen', () => {
  const grid = buildGrid(() => 3, []);
  const a = buildScenario(grid, { rain: storm(350), tide: sineTide(2.9), riverCms: 800 });
  const b = buildScenario(grid, { rain: storm(100), tide: sineTide(1.2), riverCms: 130 });
  for (let t = 0; t < a.spin; t += 0.5) assert.equal(a.tide(t), b.tide(t));
  assert.equal(a.inflows[0].cms, b.inflows[0].cms);
  assert.ok(a.inflows[0].stormCms > b.inflows[0].stormCms);
  assert.deepEqual(a.rain.slice(0, a.spin), Array(a.spin).fill(0));
  assert.equal(floodDepth(grid, new Float64Array(grid.nx * grid.ny).fill(1), 0), 1);
});

test('a storm adds up to the total chosen', () => {
  near(storm(200).reduce((a, b) => a + b, 0), 200, 1e-9);
  assert.ok(storm(200)[12] > storm(200)[0] * 5);
});

test('places report the first hour water covers enough of them', () => {
  const meta = { nx: 20, ny: 20, area: box(20, 20) };
  const dry = new Float32Array(400), wet = new Float32Array(400).fill(1);
  const place = { name: 'here', lon: meta.area.west + 10 * AREA.step, lat: meta.area.north - 10 * AREA.step };
  assert.equal(firstHours([dry, dry, wet], meta, [place])[0].hour, 2);
  assert.equal(firstHours([dry], meta, [place])[0].hour, null);
  assert.equal(firstHours([wet], meta, [{ name: 'far', lon: 100, lat: 1 }])[0].hour, null);
  assert.deepEqual([0, 0.2, 1, 3].map(bandOf), [-1, 0, 1, 2]);
});

test('the three languages say the same things', () => {
  const { en, ms, zh } = COPY_KEYS();
  assert.deepEqual(ms, en);
  assert.deepEqual(zh, en);
});

test('the barrage keeps the tide out of the river above it', () => {
  const area = { west: BARRAGE.lon - 30 * AREA.step, north: BARRAGE.lat + 4 * AREA.step, step: AREA.step, east: BARRAGE.lon + 10 * AREA.step, south: BARRAGE.lat - 4 * AREA.step };
  const river = { properties: { name: 'Sungai Sarawak', kind: 'river' }, geometry: { type: 'LineString', coordinates: [[area.west + AREA.step, BARRAGE.lat], [area.east - AREA.step, BARRAGE.lat]] } };
  const grid = buildGrid(() => 5, [river], area);
  const scenario = buildScenario(grid, { rain: [0, 0, 0, 0, 0, 0, 0, 0], tide: () => 3, riverCms: 0, usualCms: 0, lossMmH: 0 });
  const above = grid.cell(BARRAGE.lon - 8 * AREA.step, BARRAGE.lat), below = grid.cell(BARRAGE.lon + 4 * AREA.step, BARRAGE.lat);
  const sim = createSim(grid, scenario);
  sim.until(scenario.spin);
  const before = sim.h[above];
  sim.until(scenario.spin + 8);
  near(sim.h[below] + grid.bed[below], 3, 0.05);
  assert.ok(sim.h[above] <= before + 0.02, `the river above rose from ${before} to ${sim.h[above]}`);
});

test('ground that starts wet still shows when it rises', () => {
  const grid = flat(box(3, 1), () => 1);
  const usual = ordinaryWater(grid, [0.4, 0, 0]);
  assert.deepEqual(Array.from(floodFrame(grid, [1.4, 0.5, 0.1], usual)).map(v => Math.round(v * 10) / 10), [1, 0.5, 0]);
});
