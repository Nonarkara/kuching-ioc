// Old shophouse rows on the streets published sources name (scripts/arnis/bake-heritage.py).
// Outlines and heights are mapped or measured. Shop divisions, facades and colours are drawn.
const version = new URL(import.meta.url).searchParams.get('v') || '';
const { Mesh, buildGlb, rgb } = await import(`./glb.js?v=${encodeURIComponent(version)}`);

// Sanzo Wada, plate 246, from Palette (colors.nonarkara.org/#246): three limewashes and
// one clay roof. A colour tells one shop from the next. It is not that shop's paint.
export const PLATE = Object.freeze({ number: 246, pink: '#f8b6ba', brick: '#a84222', sulphur: '#f5ecc2', cinnamon: '#fdc57e' });
const WALLS = [PLATE.sulphur, PLATE.cinnamon, PLATE.pink];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const M_LAT = 110575, mLon = lat => 111320 * Math.cos(lat * Math.PI / 180);

// Two storeys unless the satellite height leaves room for three.
export const storeys = height => height >= 9.5 ? 3 : 2;
// Neighbours never share a colour, and the pale one leads.
export function wallColours(units) {
  let last = -1, street = -1;
  return units.map(([lon, , , , , , s], i) => {
    if (s !== street) { street = s; last = -1; }
    let c = [0, 1, 0, 2, 0, 1, 2][(i * 5 + Math.round(lon * 1e6)) % 7];
    if (c === last) c = (c + 1) % 3;
    return last = c;
  });
}

// One shop, one metre wide and deep, front at y = 0 facing -y. Heights are real metres.
export function shopMesh(wall, floors) {
  const m = new Mesh(), paint = rgb(wall), shade = rgb(mix(wall, '#3a2a20', .3)), trim = rgb(mix(PLATE.sulphur, '#ffffff', .45));
  const dark = rgb(mix(PLATE.brick, '#1a120e', .72)), shutter = rgb(mix(PLATE.brick, '#1a120e', .4)), tileA = rgb(PLATE.brick), tileB = rgb(mix(PLATE.brick, '#1a120e', .2));
  const W = 5.4, D = 20, x = v => v / W, y = v => v / D; // drawn at 5.4 x 20 m, stretched to the plot
  const G = 3.6, F = 3.1, eave = G + F * (floors - 1), ridge = eave + 2.3, walk = y(1.7);
  const front = (x0, x1, z0, z1, at, c) => m.quad([x0, at, z0], [x1, at, z0], [x1, at, z1], [x0, at, z1], c);
  const box = (x0, x1, y0, y1, z0, z1, c, top = c) => {
    m.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c); m.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], c);
    m.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], c); m.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], c);
    m.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], top);
  };
  // Covered walkway: two piers, the shopfront set back behind them.
  box(-.5, .5, 0, 1, -2, .15, shade, rgb('#a9a399'));
  box(-.5, -.5 + x(.45), 0, y(.45), .15, G, trim); box(.5 - x(.45), .5, 0, y(.45), .15, G, trim);
  front(-.5, .5, .15, G, walk, shade); front(-.5 + x(.7), .5 - x(.7), .15, 2.9, walk - y(.06), dark);
  m.quad([-.5, walk, G - .35], [.5, walk, G - .35], [.5, 0, G - .35], [-.5, 0, G - .35], shade); // its ceiling
  // Upper floors: a painted wall, a band at each floor, three shuttered windows with a light head.
  front(-.5, .5, G - .35, eave, 0, paint);
  for (let f = 1; f < floors; f++) {
    const z = G + F * (f - 1);
    box(-.5, .5, -y(.14), 0, z - .16, z + .06, trim);
    for (const c of [-1.65, 0, 1.65]) {
      front(x(c - .6), x(c + .6), z + .55, z + 2.45, -y(.05), trim);
      front(x(c - .46), x(c - .03), z + .65, z + 2.1, -y(.09), shutter); front(x(c + .03), x(c + .46), z + .65, z + 2.1, -y(.09), shutter);
    }
  }
  box(-.5, .5, -y(.2), 0, eave - .2, eave + .05, trim);
  // Sides and back, up to the gable.
  for (const s of [-.5, .5]) {
    const a = [s, walk, -2], b = [s, 1, -2], c = [s, 1, eave], d = [s, .5, ridge], e = [s, 0, eave], g = [s, 0, G - .35], h = [s, walk, G - .35];
    const flip = s < 0 ? (p, q, r) => m.tri(r, q, p, shade) : (p, q, r) => m.tri(p, q, r, shade);
    flip(a, b, c); flip(a, c, h); flip(h, c, e); flip(h, e, g); flip(e, c, d);
  }
  m.quad([.5, 1, -2], [-.5, 1, -2], [-.5, 1, eave], [.5, 1, eave], shade);
  // Clay tile courses run down both slopes, a low firewall stands between neighbours.
  const courses = 9, cap = rgb(mix(PLATE.sulphur, PLATE.brick, .35));
  for (let i = 0; i < courses; i++) {
    const p = -.5 + i / courses, q = p + 1 / courses, c = i % 2 ? tileB : tileA;
    m.quad([p, -y(.5), eave - .1], [q, -y(.5), eave - .1], [q, .5, ridge], [p, .5, ridge], c);
    m.quad([q, 1 + y(.3), eave - .1], [p, 1 + y(.3), eave - .1], [p, .5, ridge], [q, .5, ridge], c);
  }
  for (const [y0, z0, y1, z1] of [[0, eave, .5, ridge], [.5, ridge, 1, eave]]) for (const s of [-.5, .5 - x(.16)]) {
    const e = s + x(.16), up = .38;
    m.quad([s, y0, z0 + up], [e, y0, z0 + up], [e, y1, z1 + up], [s, y1, z1 + up], cap);
    m.quad([s, y1, z1], [s, y0, z0], [s, y0, z0 + up], [s, y1, z1 + up], cap); m.quad([e, y0, z0], [e, y1, z1], [e, y1, z1 + up], [e, y0, z0 + up], cap);
  }
  return m;
}

export function shopInstances(units, origin, ground = () => 0) {
  const translation = [], rotation = [], scale = [], kx = mLon(origin.lat);
  for (const [lon, lat, width, depth, angle] of units) {
    const a = angle * Math.PI / 180, at = (u, v) => ground(lon + (u * Math.cos(a) - v * Math.sin(a)) / kx, lat + (u * Math.sin(a) + v * Math.cos(a)) / M_LAT);
    translation.push((lon - origin.lon) * kx, (lat - origin.lat) * M_LAT, at(0, 0));
    rotation.push(0, 0, Math.sin(a / 2), Math.cos(a / 2));
    scale.push(width, depth, 1);
  }
  return { translation: Float32Array.from(translation), rotation: Float32Array.from(rotation), scale: Float32Array.from(scale) };
}

// The part of a mapped row behind the drawn shops: same outline, plain, a little lower.
export function restMesh(rest, origin, ground = () => 0) {
  const m = new Mesh(), kx = mLon(origin.lat), wall = rgb('#c9c4b9'), foot = rgb('#8a857b'), roof = rgb(mix(PLATE.brick, '#c9c4b9', .92));
  for (const { height, roof: tris, walls } of rest) {
    const all = walls.flat(), g = Math.min(...all.map(p => ground(...p))), top = g + height * .8;
    const p = ([lon, lat], z) => [(lon - origin.lon) * kx, (lat - origin.lat) * M_LAT, z];
    for (const t of tris) m.tri(...t.map(q => p(q, top)), roof);
    for (const r of walls) for (let i = 1; i < r.length; i++) m.quad(p(r[i - 1], g - 1), p(r[i], g - 1), p(r[i], top), p(r[i - 1], top), foot, wall);
  }
  return m;
}

// [{ name, glb }] ready for Cesium: one per colour and storey count, one for the plain parts.
export function heritageModels(data, origin, ground) {
  const kinds = new Map(), colour = wallColours(data.units);
  data.units.forEach((u, i) => { const k = `${colour[i]}-${storeys(u[5])}`; kinds.set(k, [...(kinds.get(k) || []), u]); });
  return [...[...kinds].map(([k, units]) => ({ name: 'heritage-' + k, glb: buildGlb(shopMesh(WALLS[+k[0]], +k[2]), [{ name: k, instances: shopInstances(units, origin, ground) }]) })),
    { name: 'heritage-rest', glb: buildGlb(restMesh(data.rest, origin, ground), [{ name: 'rest' }]) }];
}
