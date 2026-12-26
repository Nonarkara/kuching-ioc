// Roof shapes. The map names a shape for about 50 of 310,878 pieces; those are used.
// Every other roof is DRAWN from the footprint's outline and height (owner, 26 Dec 2026)
// and is labelled so on screen. No height, no roof: the piece stays a flat footprint.
// Everything here is plain geometry in local metres, x east, y north, z up.

const PITCH = Math.tan(25 * Math.PI / 180), SHED_PITCH = Math.tan(10 * Math.PI / 180);
const MAPPED = { dome: 'pyramid', gabled: 'gable', hipped: 'hip', half_hipped: 'half-hip', pyramidal: 'pyramid', skillion: 'skillion', flat: 'flat' };

// length >= width. `part` is an OSM building part: parts stack, so none gets a drawn roof.
export function roofKind({ shape = null, height, area, length, width, part = false }) {
  if (!(height > 0)) return { kind: 'flat', mapped: false };
  if (MAPPED[shape]) return { kind: MAPPED[shape], mapped: true };
  if (part || height < 2.5 || height > 12 || area < 25 || width < 3) return { kind: 'flat', mapped: false };
  if (area > 2500) return { kind: height <= 10 ? 'shed' : 'flat', mapped: false };
  return { kind: length >= width * 2 ? 'gable' : 'hip', mapped: false };
}

// How much of the height the roof takes. The known height stays the highest point.
export function roofRise(kind, height, width) {
  if (kind === 'flat') return 0;
  return kind === 'shed' ? Math.min(width / 2 * SHED_PITCH, height * .2) : Math.min(width / 2 * PITCH, height * .35);
}

const area = r => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;
const within = (x, y, r) => r.reduce((on, [ax, ay], i) => { const [bx, by] = r[(i || r.length) - 1]; return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !on : on; }, false);
const turn = (a) => { const c = Math.cos(a), s = Math.sin(a); return ([x, y]) => [x * c - y * s, x * s + y * c]; };

// The direction most walls run in, and how much of the outline agrees with it or its right angle.
function axis(ring) {
  const edges = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return [Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1])]; });
  const angle = Math.atan2(edges.reduce((s, [a, l]) => s + l * Math.sin(4 * a), 0), edges.reduce((s, [a, l]) => s + l * Math.cos(4 * a), 0)) / 4;
  const total = edges.reduce((s, [, l]) => s + l, 0);
  const square = edges.reduce((s, [a, l]) => s + (Math.abs(Math.sin(2 * (a - angle))) < .35 ? l : 0), 0);
  return { angle, square: total ? square / total : 0 };
}

// A roof may not hang in the air: every corner of its rectangle is on the building or within 3 m of it.
const reach = 3;
const near = (x, y, r) => within(x, y, r) || r.some(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length], dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) <= reach; });
const supported = ([x0, y0, x1, y1], r) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].every(([x, y]) => near(x, y, r));

const lines = values => values.sort((a, b) => a - b).reduce((out, v) => (out.length && v - out.at(-1) < 1.5 ? out : [...out, v]), []);

// An L, T or U shaped house is several overlapping rectangles, each with its own roof:
// the largest rectangles that fit the outline, until every corner of it is covered.
function wings(ring) {
  const xs = lines(ring.map(p => p[0])), ys = lines(ring.map(p => p[1]));
  if (xs.length < 2 || ys.length < 2 || xs.length > 14 || ys.length > 14) return null;
  const nx = xs.length - 1, ny = ys.length - 1;
  const full = Array.from({ length: nx }, (_, i) => Array.from({ length: ny }, (_, j) => within((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, ring)));
  const fits = (a, b, c, d) => { for (let i = a; i < b; i++) for (let j = c; j < d; j++) if (!full[i][j]) return false; return true; };
  const all = [];
  for (let a = 0; a < nx; a++) for (let b = a + 1; b <= nx; b++) for (let c = 0; c < ny; c++) for (let d = c + 1; d <= ny; d++)
    if (fits(a, b, c, d) && Math.min(xs[b] - xs[a], ys[d] - ys[c]) >= 2.5) all.push({ a, b, c, d, size: (xs[b] - xs[a]) * (ys[d] - ys[c]) });
  all.sort((p, q) => q.size - p.size);
  const done = new Set(), out = [];
  for (const r of all) {
    const fresh = [];
    for (let i = r.a; i < r.b; i++) for (let j = r.c; j < r.d; j++) if (!done.has(i * 100 + j)) fresh.push(i * 100 + j);
    if (!fresh.length) continue;
    fresh.forEach(k => done.add(k));
    out.push([xs[r.a], ys[r.c], xs[r.b], ys[r.d]]);
    if (out.length === 6) break;
  }
  return out.length && out.every(r => supported(r, ring)) ? out : null;
}

// Where roofs may sit on this outline: [{ cx, cy, angle, length, width }], length >= width.
// Empty means the outline is too irregular for a drawn roof, so it stays flat.
export function roofRects(outline) {
  const ring = outline.slice(0, outline.length - (outline[0][0] === outline.at(-1)[0] && outline[0][1] === outline.at(-1)[1] ? 1 : 0));
  if (ring.length < 3) return [];
  const { angle, square } = axis(ring), local = ring.map(turn(-angle));
  const size = Math.abs(area(local));
  const xs = local.map(p => p[0]), ys = local.map(p => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const fill = size / ((box[2] - box[0]) * (box[3] - box[1]) || 1);
  // Nearly a rectangle: one roof. Notched: a roof per wing. Slanted but compact: one roof, if it does not overhang.
  const whole = fill > .85 && supported(box, local) ? [box] : null;
  const rects = fill > .95 && whole ? whole : (square >= .85 && wings(local)) || whole;
  return (rects || []).map(([x0, y0, x1, y1]) => {
    const [cx, cy] = turn(angle)([(x0 + x1) / 2, (y0 + y1) / 2]), flat = x1 - x0 >= y1 - y0;
    return { cx, cy, angle: flat ? angle : angle + Math.PI / 2, length: Math.max(x1 - x0, y1 - y0), width: Math.min(x1 - x0, y1 - y0) };
  });
}

// One roof over one rectangle, eave at z = 0. Returns { slopes, ends }: triangles
// anticlockwise seen from outside; ends are the upright gable walls.
// A square hip has a ridge of no length. Cesium stops drawing altogether on a triangle with no area.
const solid = ([a, b, c]) => { const u = a.map((v, i) => b[i] - v), v = a.map((w, i) => c[i] - w);
  return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > .01; };

export function roofTriangles(kind, rect, rise, eave) {
  const { slopes, ends } = shapeTriangles(kind, rect, rise, eave);
  return { slopes: slopes.filter(solid), ends: ends.filter(solid) };
}

function shapeTriangles(kind, { cx, cy, angle, length, width }, rise, eave = .35) {
  const L = length / 2 + eave, W = width / 2 + eave, place = turn(angle);
  const p = (x, y, z) => { const [a, b] = place([x, y]); return [a + cx, b + cy, z]; };
  const a = p(-L, -W, 0), b = p(L, -W, 0), c = p(L, W, 0), d = p(-L, W, 0);
  if (kind === 'skillion') {
    const e = p(L, W, rise), f = p(-L, W, rise);
    return { slopes: [[a, b, e], [a, e, f]], ends: [[b, c, e], [d, a, f], [c, d, f], [c, f, e]] };
  }
  if (kind === 'pyramid') {
    const top = p(0, 0, rise);
    return { slopes: [[a, b, top], [b, c, top], [c, d, top], [d, a, top]], ends: [] };
  }
  // Ridge half length: full for a gable, pulled in by the half width for a hip.
  const r = kind === 'gable' || kind === 'shed' ? L : Math.max(0, L - W * (kind === 'half-hip' ? .5 : 1));
  const west = p(-r, 0, rise), east = p(r, 0, rise);
  const slopes = [[a, b, east], [a, east, west], [c, d, west], [c, west, east]], ends = [[b, c, east], [d, a, west]];
  return r === L ? { slopes, ends } : { slopes: [...slopes, ...ends], ends: [] };
}

// Everything a building needs: eave height under `top`, and the roof triangles (z from the eave).
export function roofFor({ ring, holes = 0, shape = null, top, base = 0, mappedRise = null, part = false }) {
  const none = { eave: top, mapped: false, slopes: [], ends: [] };
  if (!(top > base) || holes) return none;
  const rects = roofRects(ring);
  if (!rects.length) return none;
  const main = rects[0], { kind, mapped } = roofKind({ shape, height: top, area: Math.abs(area(ring)), length: main.length, width: main.width, part });
  if (kind === 'flat') return { ...none, mapped };
  const limit = (top - base) * .9;
  const rises = rects.map(r => Math.min(limit, mappedRise ?? roofRise(kind, top - base, r.width)));
  const all = rects.map((r, i) => roofTriangles(kind, r, rises[i]));
  return { eave: top - Math.max(...rises), mapped, kind, slopes: all.flatMap(r => r.slopes), ends: all.flatMap(r => r.ends) };
}
