// The smallest GLB writer the 3D city needs: flat triangles with vertex colour,
// optionally repeated many times (EXT_mesh_gpu_instancing). Used in the browser
// for the city boxes and by scripts/arnis/build-assembly.mjs for the landmark.
const linear = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const rgb = hex => [1, 3, 5].map(i => Math.round(linear(parseInt(hex.slice(i, i + 2), 16)) * 255));

export class Mesh {
  constructor() { this.position = []; this.normal = []; this.color = []; }
  // a, b, c anticlockwise seen from outside; colour per corner or one for all.
  tri(a, b, c, col, colB = col, colC = col) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    if (len < 1e-9) return;
    for (const [p, k] of [[a, col], [b, colB], [c, colC]]) {
      this.position.push(...p); this.normal.push(n[0] / len, n[1] / len, n[2] / len); this.color.push(...k, 255);
    }
  }
  quad(a, b, c, d, low, high = low) { this.tri(a, b, c, low, low, high); this.tri(a, c, d, low, high, high); }
}

// nodes: [{ name, mesh?, instances?: { translation, rotation, scale } }]; a node without its own mesh shares `mesh`.
export function buildGlb(mesh, nodes, { roughness = 0.85, extras } = {}) {
  const views = [], accessors = [], chunks = [];
  let offset = 0;
  const range = (data, size) => {
    const min = Array(size).fill(Infinity), max = Array(size).fill(-Infinity);
    for (let i = 0; i < data.length; i++) { const k = i % size, v = data[i]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
    return { min, max };
  };
  const add = (data, componentType, type, size, more = {}) => {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length });
    chunks.push([offset, bytes]); offset = Math.ceil((offset + bytes.length) / 4) * 4;
    accessors.push({ bufferView: views.length - 1, componentType, type, count: data.length / size, ...more });
    return accessors.length - 1;
  };
  const meshes = [...new Set([mesh, ...nodes.map(n => n.mesh || mesh)])];
  const primitives = meshes.map(m => {
    const position = Float32Array.from(m.position);
    return { attributes: {
      POSITION: add(position, 5126, 'VEC3', 3, range(position, 3)),
      NORMAL: add(Float32Array.from(m.normal), 5126, 'VEC3', 3),
      COLOR_0: add(Uint8Array.from(m.color), 5121, 'VEC4', 4, { normalized: true }),
    }, material: 0 };
  });
  const json = {
    asset: { version: '2.0', generator: 'kuching-ioc', ...(extras ? { extras } : {}) },
    scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes: nodes.map(({ name, instances, mesh: own }) => ({ name, mesh: meshes.indexOf(own || mesh), ...(instances ? { extensions: { EXT_mesh_gpu_instancing: { attributes: {
      TRANSLATION: add(instances.translation, 5126, 'VEC3', 3, range(instances.translation, 3)),
      ROTATION: add(instances.rotation, 5126, 'VEC4', 4),
      SCALE: add(instances.scale, 5126, 'VEC3', 3),
    } } } } : {}) })),
    meshes: primitives.map(p => ({ primitives: [p] })),
    materials: [{ doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: roughness } }],
    accessors, bufferViews: views, buffers: [{ byteLength: offset }],
  };
  if (nodes.some(n => n.instances)) json.extensionsUsed = json.extensionsRequired = ['EXT_mesh_gpu_instancing'];
  let text = new TextEncoder().encode(JSON.stringify(json));
  const padded = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(32); padded.set(text); text = padded;
  const out = new Uint8Array(28 + text.length + offset), dv = new DataView(out.buffer);
  [0x46546C67, 2, out.length, text.length, 0x4E4F534A].forEach((v, i) => dv.setUint32(i * 4, v, true));
  out.set(text, 20);
  dv.setUint32(20 + text.length, offset, true); dv.setUint32(24 + text.length, 0x004E4942, true);
  for (const [at, bytes] of chunks) out.set(bytes, 28 + text.length + at);
  return out;
}
