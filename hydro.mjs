import { malaysiaTime } from "./public/met-weather.js";
// DID iHYDRO: read the published page, decide which gauge is which, and band it.
// Pure, so a saved page can be replayed in a test. On 13 Dec 2026 a loose name match
// was found showing Maong Tengah's level under Kuala Maong's name.
const finite = (v) => { const n = Number.parseFloat(v); return Number.isFinite(n) ? n : null; };
const round = (value, digits = 0) => Number(value.toFixed(digits));

const GK_HYDRO_BOUNDS = { minLat: 1.15, maxLat: 1.85, minLon: 109.9, maxLon: 110.7 };

export const HYDRO_BANDS = [
  { id: "danger", label: "Danger", tone: "critical", color: "#d32f2f" },
  { id: "warning", label: "Warning", tone: "alert", color: "#ef6c00" },
  { id: "alert", label: "Alert", tone: "warn", color: "#f2b705" },
  { id: "normal", label: "Normal", tone: "good", color: "#7fcfa6" },
  { id: "reference", label: "Reference", tone: "muted", color: "#8aa2c8" },
];

export function classifyHydroBand(level, thresholds) {
  // Without a usable Alert or Danger mark nothing can be called Normal.
  if (!Number.isFinite(level) || !thresholds || (!Number.isFinite(thresholds.alert) && !Number.isFinite(thresholds.danger))) return "reference";
  if (thresholds.danger != null && level >= thresholds.danger) return "danger";
  if (thresholds.warning != null && level >= thresholds.warning) return "warning";
  if (thresholds.alert != null && level >= thresholds.alert) return "alert";
  return "normal";
}

function slugHydroName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const escapeRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The curated record for a published name: whole words only, longest key first. */
export function findCuratedHydro(name, curatedList) {
  const text = String(name || "").toLowerCase();
  return curatedList.flatMap((s) => [...s.matchKeys, s.name.toLowerCase()].map((key) => ({ s, key })))
    .sort((a, b) => b.key.length - a.key.length)
    .find(({ key }) => new RegExp(`(^|[^a-z0-9])${escapeRe(key)}([^a-z0-9]|$)`).test(text))?.s || null;
}

// Marks must be real numbers in rising order. A published Alert far below the one on
// record (a typo such as 0.30 m for 3.00 m) would raise an alarm on a calm river.
function usableThresholds(live = {}, known = null) {
  const pick = (k) => (Number.isFinite(live?.[k]) ? live[k] : null);
  const t = { normal: pick("normal"), alert: pick("alert"), warning: pick("warning"), danger: pick("danger") };
  const marks = [t.alert, t.warning, t.danger].filter((v) => v != null);
  const rising = marks.length > 0 && marks.every((v, i) => v > 0 && (!i || v >= marks[i - 1]));
  const typo = known && Number.isFinite(known.alert) && t.alert != null && t.alert < known.alert / 2;
  if (!rising || typo) return known ? { ...known } : { normal: null, alert: null, warning: null, danger: null };
  return { normal: t.normal ?? known?.normal ?? null, alert: t.alert ?? known?.alert ?? null, warning: t.warning ?? known?.warning ?? null, danger: t.danger ?? known?.danger ?? null };
}

// -999 and 99.99 are sensor faults, not rivers. They become "no reading" and are
// named as faults, never Normal and never an alarm.
function plausibleLevel(level, live, known) {
  if (!Number.isFinite(level)) return { level: null, suspect: false };
  const { danger, alert } = usableThresholds(live, known);
  const top = danger ?? alert;
  const bad = level < -10 || (top != null && level > top + 6);
  return bad ? { level: null, suspect: true } : { level, suspect: false };
}

export function parseIhydroMapMarkers(html) {
  if (!html || typeof html !== "string") return [];
  const pat = /\[\s*(\d+)\s*,\s*'((?:\\'|[^'])*)'\s*,\s*'((?:\\'|[^'])*)'\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*'((?:\\'|[^'])*)'\s*,\s*'((?:\\'|[^'])*)'\s*,\s*'((?:\\'|[^'])*)'\s*\]/g;
  const out = [];
  let m;
  while ((m = pat.exec(html)) !== null) {
    const rawName = m[2].replace(/\\'/g, "'");
    const typ = m[3];
    const lat = Number.parseFloat(m[4]);
    const lon = Number.parseFloat(m[5]);
    const rfStatus = m[6];
    const wlStatus = m[7];
    const info = m[8].replace(/\\'/g, "'");
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (lat < GK_HYDRO_BOUNDS.minLat || lat > GK_HYDRO_BOUNDS.maxLat) continue;
    if (lon < GK_HYDRO_BOUNDS.minLon || lon > GK_HYDRO_BOUNDS.maxLon) continue;
    // Prefer water / combine stations; skip pure rainfall pins for the WL list.
    if (/rainfall/i.test(typ) && !/combine|water/i.test(typ)) continue;
    const grab = (label) => {
      const mm = info.match(new RegExp(`${label}\\s*:\\s*([-\\d.]+)\\s*m`, "i"));
      return mm ? finite(mm[1]) : null;
    };
    const dailyRf = (() => {
      const mm = info.match(/Daily RF\s*:\s*([-\d.]+)\s*mm/i);
      return mm ? Number.parseFloat(mm[1]) : null;
    })();
    const name = rawName.replace(/-(Combine|Rainfall|Water)$/i, "").trim();
    const thresholds = {
      normal: grab("Normal Level"),
      alert: grab("Alert Level"),
      warning: grab("Warning Level"),
      danger: grab("Danger Level"),
    };
    const level = grab("Latest WL");
    out.push({
      name,
      type: typ,
      basin: info.match(/River Basin\s*:\s*([^<]+)/i)?.[1]?.trim() || null,
      lat,
      lon,
      waterLevelM: Number.isFinite(level) ? level : null,
      thresholds,
      rainfallTodayMm: Number.isFinite(dailyRf) ? dailyRf : null,
      wlStatusRaw: wlStatus,
      rfStatusRaw: rfStatus,
      observedAt: (() => {
        const tm = info.match(/Time Taken\s*:\s*([0-9]{2}-[0-9]{2}-[0-9]{4}\s+[0-9]{2}:[0-9]{2})/i);
        return tm ? tm[1] : null;
      })(),
    });
  }
  return out;
}

export function parseIhydroWlTable(html) {
  if (!html || typeof html !== "string") return [];
  const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
  const out = [];
  for (const row of rows) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      c[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/•/g, "").trim(),
    );
    if (cells.length < 10) continue;
    if (/station name/i.test(cells[1] || "")) continue;
    const name = cells[1];
    const level = Number.parseFloat(cells[5]);
    const normal = Number.parseFloat(cells[6]);
    const alert = Number.parseFloat(cells[7]);
    const warning = Number.parseFloat(cells[8]);
    const danger = Number.parseFloat(cells[9]);
    if (!name || !Number.isFinite(alert)) continue;
    out.push({
      name,
      waterLevelM: Number.isFinite(level) ? level : null,
      thresholds: {
        normal: Number.isFinite(normal) ? normal : null,
        alert,
        warning: Number.isFinite(warning) ? warning : null,
        danger: Number.isFinite(danger) ? danger : null,
      },
      observedAt: cells[4] || null,
      division: cells[2] || null,
      basin: cells[3] || null,
    });
  }
  return out;
}

function hydrateHydroStation(live, curated) {
  const { level, suspect } = plausibleLevel(live.waterLevelM, live.thresholds, curated?.thresholds);
  const thresholds = usableThresholds(live.thresholds, curated?.thresholds);
  const band = classifyHydroBand(level, thresholds);
  const id = curated?.id || slugHydroName(live.name);
  return {
    id,
    name: curated?.name || live.name,
    basin: live.basin || curated?.basin || null,
    council: curated?.council || "Greater Kuching",
    focus: curated?.focus || "metro",
    lat: live.lat ?? curated?.lat ?? null,
    lon: live.lon ?? curated?.lon ?? null,
    matchKeys: curated?.matchKeys || [live.name.toLowerCase()],
    thresholds,
    note: curated?.note || "DID Sarawak iHYDRO gauge",
    humanBrief: curated?.humanBrief || null,
    affectedEstimate: curated?.affectedEstimate || null,
    lastEvent: curated?.lastEvent || null,
    waterLevelM: level != null ? round(level, 2) : null,
    suspectLevelM: suspect ? live.waterLevelM : null,
    band,
    bandLabel: HYDRO_BANDS.find((b) => b.id === band)?.label || band,
    rainfallTodayMm: live.rainfallTodayMm != null ? round(live.rainfallTodayMm, 1) : null,
    observedAt: live.observedAt || null,
    source: "DID Sarawak iHYDRO",
  };
}

/** One row per gauge. Two published gauges can never share a curated record. */
export function mergeHydro(markers, curatedList) {
  const byId = new Map();
  for (const marker of markers) {
    let curated = findCuratedHydro(marker.name, curatedList);
    if (curated && byId.has(curated.id)) curated = null;
    // Unreadable marks: a known gauge uses the ones on record; an unknown one is skipped.
    if (!curated && marker.thresholds.alert == null && marker.thresholds.danger == null) continue;
    const station = hydrateHydroStation(marker, curated);
    if (!byId.has(station.id)) byId.set(station.id, station);
  }
  // Every curated gauge appears, even when the page did not list it.
  for (const curated of curatedList) {
    if (!byId.has(curated.id)) byId.set(curated.id, { ...curated, waterLevelM: null, band: "reference", bandLabel: "Reference", rainfallTodayMm: null, observedAt: null, source: "reference" });
  }
  return [...byId.values()];
}

/** The river site drops about one request in three from GitHub. When it does, show the last
    published readings with the time DID took them, for a day; never today's rain from another day. */
export function keepLastReadings(stations, previous, now = Date.now()) {
  const last = new Map((previous || []).filter((s) => {
    const age = now - malaysiaTime(s?.observedAt);
    return Number.isFinite(s?.waterLevelM) && age >= 0 && age < 24 * 3600000;
  }).map((s) => [s.id, s]));
  const known = new Set(stations.map((s) => s.id));
  const pick = (s) => ({ ...s, rainfallModel: undefined, rainfallTodayMm: null, kept: true });
  return [
    ...stations.map((s) => (last.has(s.id) ? pick(last.get(s.id)) : s)),
    ...[...last.values()].filter((s) => !known.has(s.id)).map(pick),
  ];
}

// Each reading remembers the one published before it, so the board can say rising or falling.
export function withPreviousReadings(stations, published) {
  const last = new Map((published || []).map((s) => [s.id, s]));
  return stations.map((s) => {
    const p = last.get(s.id);
    if (!p || !Number.isFinite(p.waterLevelM)) return s;
    const previous = p.observedAt === s.observedAt ? p.previous : { levelM: p.waterLevelM, observedAt: p.observedAt };
    return previous ? { ...s, previous } : s;
  });
}
