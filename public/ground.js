// Ground heights for both maps, from public/data/terrain (scripts/terrain/bake-ground.py).
// 3D stands the hills up; 2D shades them. Without the file both maps stay flat and keep working.
const version = new URL(import.meta.url).searchParams.get('v') || '';
const BASE = './data/terrain/';

// OpenStreetMap natural=peak nodes and their ele tags, read 24 Dec 2026. No other hill is named.
export const PEAKS = [
  { name: 'Gunung Santubong', lat: 1.7368773, lon: 110.3325372, m: 810, node: 2424906213 },
  { name: 'Gunung Serapi', lat: 1.5846641, lon: 110.1935444, m: 911, node: 5702439981 },
  { name: 'Gunung Singai', lat: 1.5045811, lon: 110.1645765, m: 562, node: 5169251503 },
  { name: 'Gunung Siburan', lat: 1.3444038, lon: 110.3845021, m: 332, node: 13312710908 },
  { name: 'Gunung Penrissen', lat: 1.1144787, lon: 110.2228709, m: 1326, node: 1070188657 },
];

// bytes: the unzipped file. Each grid is delta coded west to east, low bytes then high bytes.
export function parseGround(bytes, grids) {
  let at = 0;
  const layers = grids.map(g => {
    const n = g.width * g.height, z = new Int16Array(n);
    if (bytes.length < at + 2 * n) throw Error('Terrain file is short');
    for (let i = 0; i < n; i++) {
      const d = (bytes[at + i] | bytes[at + n + i] << 8) << 16 >> 16;
      z[i] = d + (i % g.width ? z[i - 1] : i ? z[i - g.width] : 0);
    }
    at += 2 * n;
    return { ...g, z, kx: (g.width - 1) / (g.east - g.west), ky: (g.height - 1) / (g.north - g.south) };
  });
  const sample = (g, lon, lat) => {
    const x = (lon - g.west) * g.kx, y = (g.north - lat) * g.ky;
    const i = Math.min(g.width - 2, Math.floor(x)), j = Math.min(g.height - 2, Math.floor(y)), fx = x - i, fy = y - j, k = j * g.width + i;
    return ((g.z[k] * (1 - fx) + g.z[k + 1] * fx) * (1 - fy) + (g.z[k + g.width] * (1 - fx) + g.z[k + g.width + 1] * fx) * fy) / 2;
  };
  const [fine, wide] = layers;
  const within = (g, lon, lat) => lon >= g.west && lon <= g.east && lat >= g.south && lat <= g.north;
  const EDGE = 0.02; // the fine grid blends into the wide one, so there is no cliff at its border
  const at_ = (lon, lat) => {
    const far = wide && within(wide, lon, lat) ? sample(wide, lon, lat) * Math.min(1, Math.min(lon - wide.west, wide.east - lon, lat - wide.south, wide.north - lat) / 0.1) : 0;
    if (!within(fine, lon, lat)) return far;
    const k = wide ? Math.min(1, Math.min(lon - fine.west, fine.east - lon, lat - fine.south, fine.north - lat) / EDGE) : 1;
    return sample(fine, lon, lat) * k + far * (1 - k);
  };
  return { fine, wide, heightAt: at_ };
}

let loading;
// Never rejects: null means "no terrain", and the callers draw a flat map.
export function loadGround() {
  return loading ||= (async () => {
    const get = async (name, body) => { const r = await fetch(`${BASE}${name}?v=${version}`); if (!r.ok) throw Error('HTTP ' + r.status); return r[body](); };
    const [meta, packed] = await Promise.all([get('ground.json', 'json'), get('ground.bin', 'arrayBuffer')]);
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', packed))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (sum !== meta.sha256) throw Error('Terrain file does not match its record');
    const raw = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return { ...parseGround(new Uint8Array(raw), meta.grids), meta };
  })().catch(e => { console.warn('Terrain unavailable, maps stay flat:', e.message); loading = null; return null; });
}

export function terrainProvider(C, ground) {
  // Same grid as the picture tiles: one picture per patch of ground, not up to six.
  const N = 64, scheme = new C.WebMercatorTilingScheme(), deg = 180 / Math.PI;
  return new C.CustomHeightmapTerrainProvider({
    width: N, height: N, tilingScheme: scheme, credit: 'Terrain: Copernicus DEM GLO-30 © DLR, Airbus, ESA',
    callback(x, y, level) {
      const r = scheme.tileXYToRectangle(x, y, level), out = new Float32Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++)
        out[j * N + i] = ground.heightAt((r.west + (r.east - r.west) * i / (N - 1)) * deg, (r.north - (r.north - r.south) * j / (N - 1)) * deg);
      return out;
    },
  });
}

// Relief shading: light from the north-west, black for shaded slopes and white for lit ones,
// clear on flat land so the town and its roads keep their own colours.
// weight fades one grid into the other; the coarse grid needs more lift to look as steep.
export function hillshade(g, LIFT = 2, weight = () => 1) {
  const { width: w, height: h, z } = g, out = new Uint8ClampedArray(w * h * 4), dx = 2 * 111000 / g.kx, dy = 2 * 111000 / g.ky;
  const zen = Math.PI / 4, flat = Math.cos(zen), l = Math.sin(zen) * Math.SQRT1_2;
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const k = j * w + i, e = LIFT * (z[k + 1] - z[k - 1]) / 2 / dx, n = LIFT * (z[k - w] - z[k + w]) / 2 / dy;
    const s = Math.max(0, (e * l - n * l + flat) / Math.hypot(e, n, 1)) - flat, d = Math.max(0, Math.abs(s) - .02); // leave town-sized bumps out
    out.fill(s > 0 ? 255 : 0, k * 4, k * 4 + 3);
    out[k * 4 + 3] = (s > 0 ? Math.min(130, d * 420) : Math.min(190, d * 330)) * weight(g.west + i / g.kx, g.north - j / g.ky);
  }
  return typeof ImageData === "undefined" ? { data: out } : new ImageData(out, w, h);
}

// Two shaded pictures, the wide one fading out where the detailed one starts.
function reliefPictures(ground) {
  const f = ground.fine, fine = (lon, lat) => Math.max(0, Math.min(1, Math.min(lon - f.west, f.east - lon, lat - f.south, f.north - lat) / 0.06));
  return ground.relief ||= [ground.wide, f].map(g => {
    const canvas = document.createElement('canvas');
    canvas.width = g.width; canvas.height = g.height;
    canvas.getContext('2d').putImageData(g === f ? hillshade(g, 2, fine) : hillshade(g, 3, (lon, lat) => 1 - fine(lon, lat)), 0, 0);
    return { g, url: canvas.toDataURL() };
  });
}

// Drawn maps are pale, so a hill in 3D needs the same shading to be seen at all.
export function addRelief3D(C, layers, ground) {
  for (const { g, url } of reliefPictures(ground)) layers.addImageryProvider(new C.SingleTileImageryProvider({
    url, tileWidth: g.width, tileHeight: g.height, rectangle: C.Rectangle.fromDegrees(g.west, g.south, g.east, g.north) }));
}

export function mountRelief(map, L, ground) {
  const pane = map.createPane('relief'); pane.style.zIndex = 250; pane.style.pointerEvents = 'none';
  for (const { g, url } of reliefPictures(ground)) L.imageOverlay(url, [[g.south, g.west], [g.north, g.east]], { pane: 'relief', interactive: false,
    attribution: g === ground.fine ? 'Terrain: Copernicus DEM &copy; DLR, Airbus, ESA' : '' }).addTo(map);
  // Hill names sit under the drawn lines and gauges: they orient, the rivers inform.
  const names = map.createPane('peaks'); names.style.zIndex = 350; names.style.pointerEvents = 'none';
  for (const p of PEAKS) L.marker([p.lat, p.lon], { pane: 'peaks', interactive: false, keyboard: false,
    icon: L.divIcon({ className: 'peak-label', html: `<span>▲ ${p.name} <em>${p.m} m</em></span>`, iconSize: [0, 0] }) }).addTo(map);
  // Up close the shading is only blur; the picture itself shows the slope.
  const fade = () => { pane.style.opacity = map.getZoom() >= 16 ? 0 : map.getZoom() >= 14 ? .5 : 1; };
  map.on('zoomend', fade); fade();
}
