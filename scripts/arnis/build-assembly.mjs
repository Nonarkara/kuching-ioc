// Sarawak State Legislative Assembly, drawn from its mapped parts.
//   node scripts/arnis/build-assembly.mjs   → public/data/buildings/assembly.glb
//
// Mapped (OpenStreetMap parts of way 1357531465, via Overture): centre, nine bays
// with tips at 44 m, 30 m bays, three 18-fold roof rings, 83.39 m to the roof tip.
// Read from photographs, so approximate: arches, the flared crown, the roof curve,
// canopies, colours and the mast. Wikipedia gives 114 to 115 m overall; that does
// not match the mapped roof, so the mast is drawn to photo proportion, not to it.
import { writeFile } from 'node:fs/promises';
import { Mesh, buildGlb, rgb } from '../../public/glb.js';

const m = new Mesh();
const C = { gold: '#d9b063', goldDeep: '#b98a3e', stone: '#e9e2d3', stoneDim: '#b9b0a0', glass: '#5b4a44', glassHi: '#8b6f66', crown: '#a49e91', crownDim: '#77716a', dark: '#4a403a', terrace: '#cfc7b8' };
for (const k in C) C[k] = rgb(C[k]);
const PHASE = 18, RAD = Math.PI / 180;
const at = (r, deg, z) => [r * Math.cos(deg * RAD), r * Math.sin(deg * RAD), z];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ring: [r, degrees, z][] anticlockwise. Skin between two rings of equal length.
const skin = (lo, hi, colLo, colHi = colLo) => lo.forEach((p, i) => {
  const j = (i + 1) % lo.length;
  m.quad(at(...p), at(...lo[j]), at(...hi[j]), at(...hi[i]), colLo, colHi);
});
const cap = (ring, z, col) => ring.forEach((p, i) => m.tri([0, 0, z], at(p[0], p[1], p[2]), at(...ring[(i + 1) % ring.length]), col));
const circle = (r, z, n = 72) => Array.from({ length: n }, (_, i) => [r, i * 360 / n, z]);
// Nine-pointed star: tip on each bay axis, notch between bays.
const star = (tip, notch, z) => Array.from({ length: 18 }, (_, i) => [i % 2 ? notch : tip, PHASE + i * 20, z]);
// 18-fold pleated ring, as the three mapped roof rings are.
const pleat = (out, inn, zOut, zIn = zOut) => Array.from({ length: 36 }, (_, i) => [i % 2 ? inn : out, PHASE + i * 10, i % 2 ? zIn : zOut]);

// A square rod along points; the ribs, arches and struts.
function rod(points, w, col) {
  const frames = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let d = b.map((v, k) => v - a[k]); const l = Math.hypot(...d); d = d.map(v => v / l);
    let s = [-p[1], p[0], 0]; const sl = Math.hypot(...s) || 1; s = s.map(v => v / sl);
    const dot = s[0] * d[0] + s[1] * d[1] + s[2] * d[2]; s = s.map((v, k) => v - dot * d[k]);
    const sn = Math.hypot(...s) || 1; s = s.map(v => v / sn);
    const o = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i1, i2]) => p.map((v, k) => v + (s[k] * i1 + o[k] * i2) * w / 2));
  });
  for (let i = 1; i < frames.length; i++) for (let k = 0; k < 4; k++)
    m.quad(frames[i - 1][k], frames[i - 1][(k + 1) % 4], frames[i][(k + 1) % 4], frames[i][k], col);
}

// Plinth: the mapped nine-pointed plan with a 2 m step round it, not a disc
skin(star(46, 36, 0), star(46, 36, 2.2), C.stoneDim, C.terrace); cap(star(46, 36, 2.2), 2.2, C.terrace);

// Nine bays: glazed walls with pale floor bands
const TIP = 42, NOTCH = 32.5, EAVE = 24;
skin(star(TIP, NOTCH, 2.2), star(TIP, NOTCH, EAVE), C.glass, C.glassHi);
for (const z of [7, 11.4, 15.8, 20.2]) {
  skin(star(TIP + 0.5, NOTCH + 0.4, z), star(TIP + 0.5, NOTCH + 0.4, z + 0.7), C.stoneDim);
  skin(star(TIP + 0.5, NOTCH + 0.4, z + 0.7), star(TIP, NOTCH, z + 0.7), C.stoneDim);
}
// Pointed arches: each column forks, neighbours meet at the eave
const edge = star(1, 1, 0);
for (let e = 0; e < 18; e++) {
  const A = e % 2 ? [NOTCH, TIP] : [TIP, NOTCH];
  const p = at(A[0], edge[e][1], 0), q = at(A[1], edge[e][1] + 20, 0);
  const t = q.map((v, k) => v - p[k]), len = Math.hypot(...t), dir = t.map(v => v / len), out = [dir[1], -dir[0], 0];
  const N = 3, step = len / N;
  for (let k = 0; k < N; k++) for (const side of [-1, 1]) {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const s = i / 8, along = step * (k + 0.5) + side * step / 2 * s ** 2.4, off = 0.9 + 4.6 * s ** 3;
      return p.map((v, j) => v + dir[j] * along + out[j] * off).map((v, j) => j === 2 ? 2.2 + (EAVE - 2.2) * s ** 0.9 : v);
    });
    rod(pts, 0.75, C.stone);
  }
}
// Eave slab, then a gold pyramid over each bay
skin(star(TIP, NOTCH, EAVE - 0.6), star(50, 38, EAVE), C.stoneDim);
skin(star(50, 38, EAVE), star(50, 38, EAVE + 1.1), C.stone);
skin(star(50, 38, EAVE + 1.1), star(24, 24, EAVE + 2.6), C.stone, C.stoneDim);
for (let k = 0; k < 9; k++) {
  const a = PHASE + k * 40, base = [at(44.5, a, 25.6), at(35, a + 15, 25.8), at(24.5, a, 26.4), at(35, a - 15, 25.8)], top = at(34, a, 35.5);
  base.forEach((p, i) => m.tri(p, base[(i + 1) % 4], top, C.goldDeep, C.goldDeep, C.gold));
}
// Drum under the crown, flaring glass, and the struts that carry the brim
skin(circle(25.5, 25), circle(26, 31), C.dark, C.glass);
skin(circle(26, 31), circle(32, 41.5), C.glass, C.dark);
for (const [r, z] of [[27.8, 34], [30, 37.8]]) skin(circle(r, z), circle(r + 0.5, z + 0.6), C.stoneDim);
for (let i = 0; i < 18; i++) for (const s of [-1, 1])
  rod([at(26.4, PHASE + i * 20, 29.5), at(31.4, PHASE + i * 20 + s * 4.5, 35.6), at(37.6, PHASE + i * 20 + s * 9.2, 40.2)], 0.6, C.stone);
// Folded brim, 18 points at the mapped 39 m
skin(pleat(39, 34.6, 39.2, 41.2), pleat(39, 34.6, 40, 42), C.crown);
skin(pleat(39, 34.6, 40, 42), pleat(30.5, 28.6, 45.6, 44.2), C.crownDim, C.crown);
skin(pleat(30.5, 28.6, 44.8, 43.4), pleat(39, 34.6, 39.2, 41.2), C.crownDim);

// The umbrella: pleats that flatten as the curve steepens
const profile = [[30.5, 45.4], [26.5, 47.2], [22.2, 49.8], [18, 53], [14.2, 57], [11, 61.2], [8.4, 65.4], [6.5, 69.2], [5.4, 72]];
for (let i = 1; i < profile.length; i++) {
  const ring = ([r, z], k) => pleat(r, r * (0.9 + 0.06 * k / profile.length), z + 0.5 * (1 - k / profile.length), z - 0.9 * (1 - k / profile.length));
  skin(ring(profile[i - 1], i - 1), ring(profile[i], i), mix(C.goldDeep, C.gold, (i - 1) / 4 > 1 ? 1 : (i - 1) / 4).map(Math.round), C.gold);
}
// Collar, lattice spire, tip at the mapped 83.39 m, mast
skin(circle(6, 71.6, 18), circle(6, 72.8, 18), C.stone); skin(circle(6, 72.8, 18), circle(4.6, 73, 18), C.stone);
skin(circle(4.2, 73, 18), circle(0.7, 82.6, 18), C.crownDim, C.crown);
for (let i = 0; i < 9; i++) rod([at(4.7, PHASE + i * 40, 73), at(0.9, PHASE + i * 40, 82.8)], 0.35, C.gold);
for (const [r, z] of [[3.7, 75.5], [2.7, 78.2]]) skin(circle(r, z, 18), circle(r, z + 0.4, 18), C.gold);
skin(circle(1, 82.4, 12), circle(0.25, 83.39, 12), C.stone);
skin(circle(0.22, 83.39, 8), circle(0.12, 100, 8), C.stoneDim);

// Five entrance canopies on the river front (the bay facing south south west)
for (let i = -2; i <= 2; i++) {
  const c = at(49.5, 258 + i * 11, 0), s = i ? 3.1 : 4, eave = i ? 7 : 8, top = i ? 9.6 : 11.4, t = (258 + i * 11) * RAD;
  const corner = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [c[0] + s * (x * Math.cos(t) - y * Math.sin(t)), c[1] + s * (x * Math.sin(t) + y * Math.cos(t))]);
  corner.forEach((p, k) => { const q = corner[(k + 1) % 4]; m.tri([...p, eave], [...q, eave], [c[0], c[1], top], C.goldDeep, C.goldDeep, C.gold); rod([[c[0] + (p[0] - c[0]) * 0.25, c[1] + (p[1] - c[1]) * 0.25, 0], [...p, eave]], 0.4, C.stone); });
}

const glb = buildGlb(m, [{ name: 'assembly' }], { roughness: 0.6, extras: { source: 'https://www.openstreetmap.org/way/1357531465', centre: [110.347913, 1.56175], note: 'Mapped footprint, bays and roof heights; form read from photographs.' } });
await writeFile(new URL('../../public/data/buildings/assembly.glb', import.meta.url), glb);
console.log(`${m.position.length / 9} triangles, ${(glb.length / 1024).toFixed(0)} KB`);
