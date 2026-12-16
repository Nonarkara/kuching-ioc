const MAX_MATCH_KM = 2;
const NEAR_TIE_KM = 0.015;
const MAX_DEPTH = 6;
const MAX_SEGMENTS = 80;
const KM_PER_DEGREE = 111.195;

function position(coord) {
  return Array.isArray(coord) && Number.isFinite(coord[0]) && Math.abs(coord[0]) <= 180
    && Number.isFinite(coord[1]) && Math.abs(coord[1]) <= 90;
}

function longitudeScale(lat) {
  return KM_PER_DEGREE * Math.cos(lat * Math.PI / 180);
}

export function buildWaterwayNetwork(features) {
  const segments = new Map();
  const memberships = new Map();
  for (const feature of features || []) {
    const coords = feature?.geometry?.type === "LineString" ? feature.geometry.coordinates : null;
    const rawId = feature?.id ?? feature?.properties?.id;
    if (rawId == null || !Array.isArray(coords) || coords.length < 2 || !coords.every(position)) continue;
    const id = String(rawId);
    const ids = feature.properties?.osmNodeIds;
    const explicit = Array.isArray(ids) && ids.length === coords.length && ids.every(Number.isInteger);
    // The retained extract has coordinates only. Use exact shared endpoints
    // for that extract and explicit shared OSM nodes when they are supplied.
    const nodes = explicit ? ids.map((node) => `osm:${node}`) : [coords[0], coords.at(-1)].map(([lon, lat]) => `position:${lon}|${lat}`);
    let lengthKm = 0;
    for (let i = 1; i < coords.length; i++) {
      const [lon, lat] = coords[i], [prevLon, prevLat] = coords[i - 1];
      lengthKm += Math.hypot((lon - prevLon) * longitudeScale((lat + prevLat) / 2), (lat - prevLat) * KM_PER_DEGREE);
    }
    segments.set(id, { coords, nodes, lengthKm, name: feature.properties?.name || null, kind: feature.properties?.kind || "unknown" });
    for (const node of new Set(nodes)) {
      if (!memberships.has(node)) memberships.set(node, new Set());
      memberships.get(node).add(id);
    }
  }
  return { segments, memberships };
}

function distanceToLineKm(station, coords) {
  const lonScale = longitudeScale(station.lat);
  const local = ([lon, lat]) => [(lon - station.lon) * lonScale, (lat - station.lat) * KM_PER_DEGREE];
  let best = Infinity;
  let [ax, ay] = local(coords[0]);
  for (const coord of coords.slice(1)) {
    const [bx, by] = local(coord);
    const dx = bx - ax, dy = by - ay;
    const lengthSq = dx * dx + dy * dy;
    const fraction = lengthSq ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSq)) : 0;
    best = Math.min(best, Math.hypot(ax + fraction * dx, ay + fraction * dy));
    ax = bx;
    ay = by;
  }
  return best;
}

export function connectedWaterways(station, { segments, memberships }, { fetchedAt = null } = {}) {
  if (!position([station?.lon, station?.lat])) return null;
  const evidence = { sourceFetchedAt: fetchedAt, method: "connected-reach" };
  const matches = [];
  for (const [id, seg] of segments) {
    const km = distanceToLineKm(station, seg.coords);
    if (km <= MAX_MATCH_KM) matches.push({ id, seg, km });
  }
  matches.sort((a, b) => a.km - b.km || a.id.localeCompare(b.id));
  const nearest = matches[0];
  if (!nearest) return { ...evidence, status: "unsnapped", note: "No mapped waterway within 2 km." };
  const snapDistanceKm = Math.round(nearest.km * 1000) / 1000;

  const seen = new Set([nearest.id]);
  const queue = [{ id: nearest.id, depth: 0 }];
  for (let i = 0; i < queue.length && seen.size < MAX_SEGMENTS; i++) {
    const { id, depth } = queue[i];
    if (depth >= MAX_DEPTH) continue;
    const neighbours = new Set(segments.get(id).nodes.flatMap((key) => [...memberships.get(key)]));
    for (const neighbour of [...neighbours].sort()) {
      if (seen.has(neighbour)) continue;
      seen.add(neighbour);
      queue.push({ id: neighbour, depth: depth + 1 });
      if (seen.size >= MAX_SEGMENTS) break;
    }
  }
  if (matches.some((candidate) => candidate.km - nearest.km <= NEAR_TIE_KM && !seen.has(candidate.id))) {
    return { ...evidence, status: "ambiguous", snapDistanceKm, note: "Several mapped waterways are similarly close to this station." };
  }
  let totalLengthKm = 0;
  const kindCounts = {};
  for (const id of seen) {
    const { lengthKm, kind } = segments.get(id);
    totalLengthKm += lengthKm;
    kindCounts[kind] = (kindCounts[kind] || 0) + 1;
  }
  return { ...evidence, status: "snapped", snappedSegmentId: nearest.id, snapSegmentName: nearest.seg.name,
    snapDistanceKm, segmentIds: [...seen], segmentCount: seen.size, totalLengthKm: Math.round(totalLengthKm * 100) / 100, kindCounts };
}
