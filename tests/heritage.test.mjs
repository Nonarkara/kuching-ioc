import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PLATE, wallColours, storeys, shopMesh, heritageModels } from '../public/heritage.js';

const root = new URL('../public/data/buildings/', import.meta.url);
const data = JSON.parse(await readFile(new URL('heritage.json', root)));
const manifest = JSON.parse(await readFile(new URL('greater-kuching/manifest.json', root)));
const tiles = Object.fromEntries(await Promise.all(Object.keys(data.pieces).map(async k => [k, JSON.parse(await readFile(new URL(`greater-kuching/${k}.json`, root))).features])));

test('every drawn shop stands on a mapped row that it replaces', () => {
  assert.equal(data.release, manifest.release);
  const rings = Object.entries(data.pieces).flatMap(([k, list]) => list.map(i => tiles[k][i].geometry.coordinates[0]));
  const inside = (x, y, r) => r.reduce((on, [ax, ay], i) => { const [bx, by] = r[(i || r.length) - 1]; return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !on : on; }, false);
  for (const [lon, lat, width, depth, angle, height, street] of data.units) {
    const a = angle * Math.PI / 180, x = lon - depth / 2 * Math.sin(a) / 111279, y = lat + depth / 2 * Math.cos(a) / 110575;
    assert.ok(rings.some(r => inside(x, y, r)), `${lon},${lat}`);
    assert.ok(width > 3 && width < 8.2 && depth >= 7 && depth <= 24 && height >= 5 && height <= 12 && data.streets[street]);
  }
});

test('named landmarks keep their plain shape, and each piece is listed once', () => {
  for (const [k, list] of Object.entries(data.pieces)) {
    assert.equal(new Set(list).size, list.length);
    for (const i of list) assert.ok([null, undefined, '', '328 Gallery Sdn. Bhd.'].includes(tiles[k][i].properties.name), tiles[k][i].properties.name);
  }
});

test('colours are Wada plate 246 and neighbours differ', () => {
  assert.deepEqual([PLATE.pink, PLATE.brick, PLATE.sulphur, PLATE.cinnamon], ['#f8b6ba', '#a84222', '#f5ecc2', '#fdc57e']);
  const c = wallColours(data.units);
  data.units.forEach((u, i) => { if (i && u[6] === data.units[i - 1][6]) assert.notEqual(c[i], c[i - 1]); });
  assert.equal(new Set(c).size, 3);
});

test('a taller row gets a third storey, and the models stay small', () => {
  assert.equal(storeys(6.5), 2); assert.equal(storeys(11), 3);
  assert.ok(shopMesh('#ffffff', 3).position.length > shopMesh('#ffffff', 2).position.length);
  assert.ok(heritageModels(data, { lon: 110.3465, lat: 1.5584 }).reduce((n, m) => n + m.glb.length, 0) < 400000);
});
