// The whole city at once: one box per mapped building, drawn as GPU instances
// from a 3 MB file (scripts/arnis/bake-heights.py documents the 10-byte record).
// Exact footprints replace the boxes near the camera; see regional-buildings.js.
const version = new URL(import.meta.url).searchParams.get('v') || '';
const { Mesh, buildGlb, rgb } = await import(`./glb.js?v=${encodeURIComponent(version)}`);
const { roofKind } = await import(`./roofs.js?v=${encodeURIComponent(version)}`);
const { heritageModels } = await import(`./heritage.js?v=${encodeURIComponent(version)}`);

export const BAZAAR = Object.freeze({ lon: 110.3465, lat: 1.5584 });
export const ASSEMBLY = Object.freeze({ lon: 110.347913, lat: 1.56175, buildingId: '2325b16f-1f4f-4564-8825-6496ad586310' });
const RECORD = 10, FLAT_M = 0.4;
const M_LAT = 110575, mLon = lat => 111320 * Math.cos(lat * Math.PI / 180), EARTH_D = 2 * 6378137;

export function parseCity(buffer, manifest) {
  if (buffer.byteLength !== manifest.fragmentCount * RECORD) throw Error('City file size mismatch');
  const view = new DataView(buffer), tiles = new Map();
  let start = 0;
  for (const { key, bounds, featureCount } of manifest.tiles) {
    if (featureCount) tiles.set(key, { key, bounds, start, count: featureCount });
    start += featureCount;
  }
  if (start !== manifest.fragmentCount) throw Error('City file does not match the manifest');
  // Metres, or null when neither a source nor the satellite gives a height.
  const height = (key, i) => view.getUint8((tiles.get(key).start + i) * RECORD + 9) / 2 || null;
  const box = (tile, i) => {
    const o = (tile.start + i) * RECORD, b = tile.bounds;
    return {
      lon: b.west + view.getUint16(o, true) / 65535 * (b.east - b.west),
      lat: b.south + view.getUint16(o + 2, true) / 65535 * (b.north - b.south),
      width: view.getUint16(o + 4, true) / 10, length: view.getUint16(o + 6, true) / 10,
      angle: view.getUint8(o + 8) / 256 * Math.PI, height: view.getUint8(o + 9) / 2,
    };
  };
  return { tiles, height, box };
}

// One draw group per 4 x 4 block of tiles; every tile stays its own node so it
// can step aside for its exact footprints.
export function groupTiles(tiles) {
  const groups = new Map();
  for (const tile of tiles.values()) {
    const [z, x, y] = tile.key.split('/').map(Number), id = `${z - 2}/${x >> 2}/${y >> 2}`;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(tile);
  }
  return groups;
}

// A phone leaves out the small pieces that would only be flat specks: 87,000 fewer boxes.
const speck = b => !b.height && b.length * b.width < 200;

// Boxes stand on the ground: the floor sits just under the lowest corner, the roof is
// measured from the ground at the centre, so a slope never leaves a gap below a wall.
// Which of the three far shapes a box takes. A shed reads as a gable from this far.
export const boxShape = b => { const { kind } = roofKind({ height: b.height, area: b.length * b.width, length: b.length, width: b.width });
  return kind === 'flat' ? 'flat' : kind === 'hip' ? 'hip' : 'gable'; };

export function instancesFor(city, tile, origin, lite = false, ground = () => 0, drawn = [], shape = null) {
  const translation = [], rotation = [], scale = [], kx = mLon(origin.lat);
  for (let i = 0; i < tile.count; i++) {
    if (drawn.includes(i)) continue; // an old shophouse row, drawn by heritage.js
    const b = city.box(tile, i);
    // The Assembly has its own model.
    if (Math.hypot((b.lon - ASSEMBLY.lon) * mLon(b.lat), (b.lat - ASSEMBLY.lat) * M_LAT) < 47) continue;
    if (lite && speck(b)) continue;
    if (shape && boxShape(b) !== shape) continue;
    const x = (b.lon - origin.lon) * kx, y = (b.lat - origin.lat) * M_LAT;
    const c = Math.cos(b.angle), s = Math.sin(b.angle), g = ground(b.lon, b.lat);
    let floor = g;
    if (g > 0) for (const [p, q] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]])
      floor = Math.min(floor, ground(b.lon + (p * b.length * c - q * b.width * s) / kx, b.lat + (p * b.length * s + q * b.width * c) / M_LAT));
    if (g > 0) floor -= SINK;
    translation.push(x, y, floor - (x * x + y * y) / EARTH_D); // the ground curves away from the group's flat plane
    rotation.push(0, 0, Math.sin(b.angle / 2), Math.cos(b.angle / 2));
    scale.push(b.length, b.width, g - floor + (b.height || FLAT_M));
  }
  return { translation: Float32Array.from(translation), rotation: Float32Array.from(rotation), scale: Float32Array.from(scale) };
}

export const PITCHED = '#968a7e'; // one quiet roof tone, near and far; no severity colour
// A box one metre each way, ridge along x. The roof takes the top quarter of whatever height it is given.
export function unitShape(shape) {
  const m = new Mesh(), low = rgb('#6f6c66'), high = rgb('#c9c4b9'), top = shape === 'flat' ? 1 : .75;
  const c = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]];
  c.forEach((p, i) => { const q = c[(i + 1) % 4]; m.quad([...p, 0], [...q, 0], [...q, top], [...p, top], low, high); });
  if (shape === 'flat') { m.quad(...c.map(p => [...p, 1]), rgb('#d8d3c8')); return m; }
  const [a, b, d, e] = c.map(p => [...p, top]), roof = rgb(PITCHED), r = shape === 'gable' ? .5 : .22;
  const west = [-r, 0, 1], east = [r, 0, 1], end = shape === 'gable' ? high : roof;
  m.quad(a, b, east, west, roof); m.quad(d, e, west, east, roof);
  m.tri(b, d, east, end); m.tri(e, a, west, end);
  return m;
}

const place = (C, lon, lat, m = 0) => C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromDegrees(lon, lat, m));
// Cesium caches a model by its base path, even one passed as bytes. Without its own
// name, every block of the city came back as the first model loaded: the Assembly.
export const modelOptions = (C, name, modelMatrix, more) => ({ basePath: `./model/${name}/`, modelMatrix, upAxis: C.Axis.Z, forwardAxis: C.Axis.X, ...more });

const SKY = 1, SINK = 1;

export async function createOverview({ C, scene, manifest, base, signal, ground = () => 0, onLandmark = () => {} }) {
  const get = async (path, body) => {
    for (let attempt = 0; ; attempt++) {
      const request = new AbortController(), timer = setTimeout(() => request.abort(), 90000);
      try {
        const r = await fetch(`${base}${path}?v=${version}`, { signal: request.signal });
        if (!r.ok) throw Error('City asset HTTP ' + r.status);
        return await r[body]();
      } catch (e) {
        if (signal.aborted || attempt === 2) throw e;
      } finally { clearTimeout(timer); }
      await new Promise(r => setTimeout(r, 400 * 3 ** attempt));
    }
  };
  // Without the shophouse file the rows stay ordinary boxes.
  let [meta, buffer, heritage] = await Promise.all([get('greater-kuching/city.json', 'json'), get('greater-kuching/city.bin', 'arrayBuffer'),
    get('heritage.json', 'json').catch(e => { console.warn('Shophouse rows unavailable:', e.message); return null; })]);
  if (heritage?.release !== manifest.release) heritage = null; // its record numbers belong to one release
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (meta.release !== manifest.release || digest !== meta.sha256) throw Error('City file does not match the footprints');
  const city = parseCity(buffer, manifest), shapes = { flat: unitShape('flat'), gable: unitShape('gable'), hip: unitShape('hip') }, models = [], nodes = new Map();
  const lite = matchMedia('(max-width: 720px)').matches;
  let visible = true, landmark = 'loading', shown = manifest.fragmentCount;
  if (lite) for (const t of city.tiles.values()) for (let i = 0; i < t.count; i++) if (speck(city.box(t, i))) shown--;
  // Even grey sky light: Cesium's default sky tints pale walls green.
  const light = new C.ImageBasedLighting();
  light.sphericalHarmonicCoefficients = Array.from({ length: 9 }, (_, i) => new C.Cartesian3(...Array(3).fill(i ? 0 : SKY)));
  light.imageBasedLightingFactor = new C.Cartesian2(1, 0);
  // The landmark loads on its own. When it fails, the city still stands and the caller draws the mapped parts.
  const loadLandmark = async () => {
    landmark = 'loading';
    try {
      add(await C.Model.fromGltfAsync(modelOptions(C, 'assembly', place(C, ASSEMBLY.lon, ASSEMBLY.lat, ground(ASSEMBLY.lon, ASSEMBLY.lat)), {
        gltf: new Uint8Array(await get('assembly.glb', 'arrayBuffer')), id: 'assembly', imageBasedLighting: light })))
        .readyEvent.addEventListener(() => scene.requestRender());
      landmark = 'ready';
    } catch (e) { landmark = 'failed'; console.warn('Assembly model unavailable:', e.message); }
    onLandmark(landmark);
  };
  // Groups nearest the Assembly first, so the view the user is looking at fills in first.
  const groups = [...groupTiles(city.tiles)].map(([id, tiles]) => {
    const mid = (a, b) => (Math.min(...tiles.map(t => t.bounds[a])) + Math.max(...tiles.map(t => t.bounds[b]))) / 2;
    return { id, tiles, origin: { lon: mid('west', 'east'), lat: mid('south', 'north') } };
  }).sort((a, b) => Math.hypot(a.origin.lon - ASSEMBLY.lon, a.origin.lat - ASSEMBLY.lat) - Math.hypot(b.origin.lon - ASSEMBLY.lon, b.origin.lat - ASSEMBLY.lat));
  const add = (model) => { model.show = visible; scene.primitives.add(model); models.push(model); scene.requestRender(); return model; };
  const load = async () => {
    loadLandmark();
    if (heritage) for (const { name, glb } of heritageModels(heritage, BAZAAR, ground))
      add(await C.Model.fromGltfAsync(modelOptions(C, name, place(C, BAZAAR.lon, BAZAAR.lat), { gltf: glb, id: 'heritage', imageBasedLighting: light })));
    for (const { id, tiles, origin } of groups) {
      if (signal.aborted) return;
      // Phones keep plain boxes in the far view: a third of the draw calls.
      const list = tiles.flatMap(t => (lite ? ['flat'] : Object.keys(shapes)).map(shape => ({ name: `${t.key}/${shape}`, tile: t.key, mesh: shapes[shape],
        instances: instancesFor(city, t, origin, lite, ground, heritage?.pieces[t.key], lite ? null : shape) }))).filter(n => n.instances.translation.length);
      if (!list.length) continue;
      const model = add(await C.Model.fromGltfAsync(modelOptions(C, id, place(C, origin.lon, origin.lat), { gltf: buildGlb(shapes.flat, list), allowPicking: false, imageBasedLighting: light })));
      model.readyEvent.addEventListener(() => { for (const { name, tile } of list) nodes.set(tile, [...(nodes.get(tile) || []), model.getNode(name)]); scene.requestRender(); });
      await new Promise(r => setTimeout(r)); // let the page breathe between groups
    }
  };
  return {
    meta, shown, height: city.height,
    // Are drawn shophouses close enough for their note to matter?
    heritageNear: (lon, lat, up) => up < 600 && !!heritage?.units.some(u => Math.hypot((u[0] - lon) * mLon(lat), (u[1] - lat) * M_LAT) < 600),
    isHeritage: (key, i) => !!heritage?.pieces[key]?.includes(i), loaded: load(),
    get landmark() { return landmark; },
    retry() { if (landmark === 'failed') loadLandmark(); },
    showTile(key, on) { for (const n of nodes.get(key) || []) if (n.show !== on) { n.show = on; scene.requestRender(); } },
    set visible(on) { visible = on; for (const m of models) m.show = on; scene.requestRender(); },
  };
}
