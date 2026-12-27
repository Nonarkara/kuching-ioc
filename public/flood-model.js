// A what-if flood model: rain on the whole terrain, water moving downhill, and a tide holding it back.
// Pure code, so tests and the worker run the same thing. It is a scenario, never a forecast.
//
// Scheme: the local inertial form of the shallow water equations (Bates, Horritt & Fewtrell 2010,
// J. Hydrology 387), damped as de Almeida et al. 2012 (Water Resources Research 48, W05528) so that
// deep, smooth channels do not slosh from cell to cell, with Manning friction, on a square grid. Water is conserved: a cell never
// gives away more than it holds, and every litre entering or leaving is counted.

export const G = 9.81;
// The lowland where the city and its known flood places are.
export const AREA = { west: 110.20, south: 1.43, east: 110.48, north: 1.62, step: 3 / 3600 };
// holdM: the river level the gates keep, taken from the barrage gauge's recorded normal (0.06 m).
export const BARRAGE = { lon: 110.40928, lat: 1.57601, holdM: 0 };

// Assumed, not surveyed: how far each mapped waterway is cut below the ground beside it, in metres,
// and how many cells wide. The height data cannot see under water.
export const CHANNELS = {
  'Sungai Sarawak': { depth: 7, wide: 2, main: true },
  river: { depth: 3, wide: 1 }, canal: { depth: 2, wide: 1 },
  stream: { depth: 1, wide: 1 }, drain: { depth: 0.6, wide: 1 }, ditch: { depth: 0.5, wide: 1 },
};
const N_CHANNEL = 0.035, N_LAND = 0.08; // Manning roughness: open channel, built-up ground

// h^(7/3) for Manning friction, looked up to the millimetre: this runs a billion times a scenario.
const POW = Float64Array.from({ length: 12001 }, (_, i) => (i / 1000) ** (7 / 3));

export function buildGrid(heightAt, features = [], area = AREA) {
  const { west, south, east, north, step } = area;
  const nx = Math.round((east - west) / step), ny = Math.round((north - south) / step), n = nx * ny;
  const dx = step * 111195 * Math.cos((south + north) / 2 * Math.PI / 180), dy = step * 110574;
  const ground = new Float32Array(n), bed = new Float32Array(n), rough = new Float32Array(n).fill(N_LAND), channel = new Uint8Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) ground[j * nx + i] = heightAt(west + (i + .5) * step, north - (j + .5) * step);
  bed.set(ground);
  const cell = (lon, lat) => {
    const i = Math.floor((lon - west) / step), j = Math.floor((north - lat) / step);
    return i >= 0 && j >= 0 && i < nx && j < ny ? j * nx + i : -1;
  };
  const cut = (i, j, spec) => {
    for (let b = 0; b < spec.wide; b++) for (let a = 0; a < spec.wide; a++) {
      if (i + a < 0 || j + b < 0 || i + a >= nx || j + b >= ny) continue;
      const k = (j + b) * nx + i + a, z = ground[k] - spec.depth;
      if (z < bed[k]) bed[k] = z;
      rough[k] = N_CHANNEL; channel[k] = Math.max(channel[k], spec.main ? 2 : 1);
    }
  };
  for (const f of features) {
    const p = f.properties || {}, spec = CHANNELS[p.name] || CHANNELS[p.kind];
    if (!spec || f.geometry?.type !== 'LineString' || p.tunnel === 'yes') continue;
    const line = f.geometry.coordinates;
    for (let s = 1; s < line.length; s++) {
      const [x0, y0] = line[s - 1], [x1, y1] = line[s];
      let i = Math.floor((x0 - west) / step), j = Math.floor((north - y0) / step);
      const i1 = Math.floor((x1 - west) / step), j1 = Math.floor((north - y1) / step);
      cut(i, j, spec);
      // One side at a time, never diagonally: water only crosses the four sides of a cell.
      while (i !== i1 || j !== j1) {
        const h = Math.abs(i1 - i), v = Math.abs(j1 - j);
        if (h >= v) i += Math.sign(i1 - i); else j += Math.sign(j1 - j);
        cut(i, j, spec);
      }
    }
  }
  return { nx, ny, dx, dy, area, ground, bed, rough, channel, cell };
}

// scenario: rain (mm/h by hour), lossMmH (soaks away or leaves by drains the model cannot see),
// tide(tHours) in metres above sea level, inflows [{cell, cms}], outlets [{cell, capacityM2}],
// sea (cells held at the tide), walls [[a, b]] neighbouring cells no water passes between, initial(k) water depth, spinHours before an inflow takes its stormCms.
export function createSim(grid, scenario) {
  const { nx, ny, dx, dy, bed: z, rough } = grid, n = nx * ny, area = dx * dy;
  const h = new Float64Array(n), qx = new Float64Array(n), qy = new Float64Array(n); // qx[k]: k → k+1, qy[k]: k → k+nx, m³/s
  const sea = new Uint8Array(n);
  for (const k of scenario.sea || []) sea[k] = 1;
  if (scenario.initial) for (let k = 0; k < n; k++) h[k] = Math.max(0, scenario.initial(k));
  const out = new Float64Array(n), px = new Float64Array(n), py = new Float64Array(n); // p: the last step's flows
  const THETA = 0.7; // how much of a face's own flow it keeps; the rest comes from the faces either side
  const books = { rain: 0, inflow: 0, outflow: 0 }; // m³; outflow is net of what the sea gives back
  let t = 0, dt = 1;
  const wallX = new Uint8Array(n), wallY = new Uint8Array(n);
  for (const [a, b] of scenario.walls || []) (Math.abs(a - b) === 1 ? wallX : wallY)[Math.min(a, b)] = 1;

  const flux = (a, b, q, before, after, width, length) => {
    const ha = h[a], hb = h[b];
    if (ha < 1e-3 && hb < 1e-3) return 0;
    const ea = ha + z[a], eb = hb + z[b];
    const hf = (ea > eb ? ea : eb) - (z[a] > z[b] ? z[a] : z[b]);
    if (hf < 1e-3) return 0;
    const unit = q / width, n2 = (rough[a] + rough[b]) ** 2 / 4;
    const kept = (THETA * q + (1 - THETA) / 2 * (before + after)) / width;
    let next = (kept - G * hf * dt * (eb - ea) / length) / (1 + G * dt * n2 * Math.abs(unit) / (hf < 12 ? POW[(hf * 1000 + .5) | 0] : hf * hf * Math.cbrt(hf)));
    const fast = hf * Math.sqrt(G * hf); // never faster than a wave (Froude ≤ 1): steep hillsides stay steady
    if (next > fast) next = fast; else if (next < -fast) next = -fast;
    return next * width;
  };

  function step(limit) {
    let deepest = 0.5;
    for (let k = 0; k < n; k++) if (h[k] > deepest) deepest = h[k];
    dt = Math.min(limit, 30, 0.7 * Math.min(dx, dy) / Math.sqrt(G * deepest));
    dt = Math.min(dt, (Math.floor(t / 3600 + 1e-9) + 1) * 3600 - t); // rain changes on the hour
    px.set(qx); py.set(qy);
    for (let j = 0; j < ny; j++) for (let i = 0, k = j * nx; i < nx; i++, k++) {
      if (i < nx - 1 && !wallX[k]) qx[k] = flux(k, k + 1, px[k], i > 0 ? px[k - 1] : px[k], i < nx - 2 ? px[k + 1] : px[k], dy, dx);
      if (j < ny - 1 && !wallY[k]) qy[k] = flux(k, k + nx, py[k], j > 0 ? py[k - nx] : py[k], j < ny - 2 ? py[k + nx] : py[k], dx, dy);
    }
    // Scale down what leaves a cell to what it holds.
    out.fill(0);
    for (let k = 0; k < n; k++) {
      const a = qx[k], b = qy[k];
      if (a > 0) out[k] += a; else if (a < 0) out[k + 1] -= a;
      if (b > 0) out[k] += b; else if (b < 0) out[k + nx] -= b;
    }
    for (let k = 0; k < n; k++) { const want = out[k] * dt, has = h[k] * area; out[k] = want > has ? has / want : 1; }
    for (let k = 0; k < n; k++) {
      let a = qx[k], b = qy[k];
      if (a !== 0) { a *= out[a > 0 ? k : k + 1]; qx[k] = a; const d = a * dt / area; h[k] -= d; h[k + 1] += d; }
      if (b !== 0) { b *= out[b > 0 ? k : k + nx]; qy[k] = b; const d = b * dt / area; h[k] -= d; h[k + nx] += d; }
    }
    const hour = t / 3600 + 1e-9;
    const rain = Math.max(0, scenario.rain?.[Math.floor(hour)] || 0), loss = scenario.lossMmH || 0;
    const add = (rain - loss) / 3.6e6 * dt; // metres this step
    if (add !== 0) for (let k = 0; k < n; k++) {
      if (sea[k]) continue;
      const d = add > 0 ? add : -Math.min(h[k], -add);
      h[k] += d; books.rain += d * area;
    }
    for (const { cell, cms, stormCms = cms } of scenario.inflows || []) {
      const v = (hour < (scenario.spinHours || 0) ? cms : stormCms) * dt; h[cell] += v / area; books.inflow += v;
    }
    const tide = scenario.tide ? scenario.tide(hour) : 0;
    // The barrage gates: water passes to the sea only while the river stands higher than it.
    for (const { cell, capacityM2, holdM = -Infinity } of scenario.outlets || []) {
      const head = h[cell] + z[cell] - Math.max(tide, holdM);
      if (head <= 0) continue;
      const v = Math.min(h[cell] * area, head * area, 0.6 * capacityM2 * Math.sqrt(2 * G * head) * dt);
      h[cell] -= v / area; books.outflow += v;
    }
    for (let k = 0; k < n; k++) {
      if (h[k] < 0) h[k] = 0; // rounding only
      if (!sea[k]) continue;
      const want = Math.max(0, tide - z[k]);
      books.outflow += (h[k] - want) * area; h[k] = want;
    }
    t += dt;
  }

  return {
    h, books,
    get time() { return t; },
    volume() { let v = 0; for (let k = 0; k < n; k++) v += h[k]; return v * area; },
    // Runs to the given hour on the scenario clock.
    until(hour) { const end = hour * 3600; while (t < end - 1e-6) step(end - t); },
  };
}

export const FLOODED_M = 0.15; // the depth at which a place counts as flooded: over an ankle

// Rain totals spread as one storm: rising to a peak in the middle, then falling.
export function storm(totalMm, hours = 24, peakHour = 12) {
  const w = Array.from({ length: hours }, (_, i) => Math.exp(-(((i + .5 - peakHour) / 4) ** 2)) + .08);
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map(v => totalMm * v / sum);
}

// A twice-daily tide with one of its highs at peakHour. Heights are assumed, not a tide table.
export const sineTide = (high, peakHour = 12) => t => high * Math.cos((t - peakHour) * 2 * Math.PI / 12.42);

// Turns choices into the arrays createSim wants. spin hours of ordinary weather come first,
// so that rivers are already flowing when the storm starts.
export function buildScenario(grid, { rain, tide, riverCms, lossMmH = 4, spin = 4, usualCms = 130 }) {
  const { nx, ny, bed, ground, channel, cell, area } = grid;
  // Before the storm: an ordinary day, so the starting picture does not depend on what is chosen.
  const usual = sineTide(1.2);
  // Then the chosen tide comes in over three hours, not in one step.
  const shift = t => {
    const k = Math.max(0, Math.min(1, (t - spin) / 3));
    return usual(t - spin) * (1 - k) + tide(t - spin) * k;
  };
  const nearestChannel = (lon, lat) => {
    const c = cell(lon, lat); if (c < 0) return -1;
    const ci = c % nx, cj = (c - ci) / nx;
    let best = -1, low = Infinity;
    for (let j = Math.max(0, cj - 4); j <= Math.min(ny - 1, cj + 4); j++) for (let i = Math.max(0, ci - 4); i <= Math.min(nx - 1, ci + 4); i++) {
      const k = j * nx + i; if (channel[k] && bed[k] < low) { low = bed[k]; best = k; }
    }
    return best < 0 ? c : best;
  };
  // The Sarawak River below the barrage, and the low northern and eastern edges, follow the sea.
  const sea = [], below = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, lon = area.west + (i + .5) * area.step;
    if (channel[k] === 2 && lon > BARRAGE.lon) below[k] = 1;
    const edge = (j === 0 || i === nx - 1) && ground[k] < 2.5;
    if (below[k] || edge) sea.push(k);
  }
  // The barrage itself: no channel above it is joined to the river below it. Water can still go over land.
  const walls = [];
  for (let k = 0; k < nx * ny; k++) for (const m of [k % nx < nx - 1 ? k + 1 : -1, k + nx < nx * ny ? k + nx : -1]) {
    if (m >= 0 && channel[k] && channel[m] && below[k] !== below[m]) walls.push([k, m]);
  }
  // Sarawak Kiri at Batu Kitang and Sarawak Kanan at Siniawan bring the hills' water in.
  const inflows = [[110.2822778, 1.452416667], [110.2185833, 1.446611111]]
    .map(([lon, lat]) => nearestChannel(lon, lat)).filter(k => k >= 0).map((k, _, all) => ({ cell: k, cms: usualCms / all.length, stormCms: riverCms / all.length }));
  const gate = nearestChannel(BARRAGE.lon - .004, BARRAGE.lat);
  if (gate >= 0 && below[gate]) throw Error('The barrage gate fell below the barrage');
  return {
    spin,
    rain: [...Array(spin).fill(0), ...rain], spinHours: spin,
    lossMmH, tide: shift, inflows, sea, walls,
    outlets: gate >= 0 ? [{ cell: gate, capacityM2: 500, holdM: BARRAGE.holdM }] : [],
    // Channels start part full, to a metre below the ground beside them.
    initial: k => channel[k] ? Math.max(0, ground[k] - 1 - bed[k]) : 0,
  };
}

// Water standing above the ground (not the normal water inside a channel).
export const floodDepth = (grid, h, k) => h[k] - (grid.ground[k] - grid.bed[k]);

// One picture of the flood: how far water stands above the ground beyond what an ordinary morning had there.
export function floodFrame(grid, h, usual) {
  return Float32Array.from(h, (_, k) => {
    const rise = floodDepth(grid, h, k) - usual[k];
    return rise > FLOODED_M ? rise : 0;
  });
}
export const ordinaryWater = (grid, h) => Float32Array.from(h, (_, k) => Math.max(0, floodDepth(grid, h, k)));
