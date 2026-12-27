// MEASUREMENT MODE (spatial gate only). The gate loads each route with a
// `__spatial=` token. Width of a KPI qualifier depends on strings like
// "10 min ago", which changes between runs and moves the page, so the same
// build failed the gate twice with no code change. Pin the clock to the
// snapshot's own build time so "ago" strings are identical every run; and
// below, skip the live weather self-completion. Layout is untouched — only
// the clock and one network completion are frozen. Visitors never carry the token.
const __MEASURING__ = /[?&]__spatial=/.test(location.search);
const { measurementClock, boardContentReady } = await import(`./measurement.js${new URL(import.meta.url).search}`);
let Date = globalThis.Date;
if (__MEASURING__) {
  const built = await fetch("./api/build-manifest.json").then((r) => r.json()).catch(() => null);
  Date = measurementClock(built?.builtAt, true);
}

// Dynamic versioned import of data.js — pulls the asset version from the
// app.js <script> tag's ?v= query so that updating the script tag (which
// build.mjs already does on every build) cache-busts data.js too. Without
// this, the browser keeps the old data.js parsed in module memory and any
// new export silently fails to import. Top-level await is supported in ES
// modules, which app.js declares via <script type="module">.
const __ASSET_VER__ = (() => {
  try {
    const tag = document.querySelector('script[src*="app.js"]');
    return tag?.src.match(/[?&]v=([^&]+)/)?.[1] || "";
  } catch { return ""; }
})();
const __dataUrl__ = `./data.js${__ASSET_VER__ ? `?v=${encodeURIComponent(__ASSET_VER__)}` : ""}`;
const {
  SITE, JURISDICTIONS, LOCAL_MARKERS, SARAWAK_RIVER, ASEAN_CLOCKS,
  MAP_WATCHPOINTS, FALLBACK_NEWS, CITY_DEMOGRAPHICS, TRANSLATIONS,
  round, aqiBand, weatherCodeLabel, kmBetween, classifyAircraft,
  sourceRecord, buildMapLayers, URBAN_LAYERS, RIVER_BYPASS_PROJECT, 
  MPP_OFFICIAL_SERVICES,
  MPP_WARD_CATEGORIES, WARD_TO_CATEGORY, GAUGE_WARD,
  LAYER_NAMES, GAUGE_NOTES, HELP_KEYS, HELP_MARKS, sayPhrase
} = await import(__dataUrl__);
const { noWeather, noAir, noAircraft, noRates, rainNext6h } = await import(`./no-reading.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const healthModule = await import(`./data-health.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const dataHealth = (p, scope, at = Date.now()) => healthModule.dataHealth(p, scope, at);
const observationHealth = (s, at = Date.now()) => healthModule.observationHealth(s, at);
const warningHealth = (m, at = Date.now()) => healthModule.warningHealth(m, at);
const briefModule = await import(`./morning-brief.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const morningBrief = (p, lang, scope, at = Date.now()) => briefModule.morningBrief(p, lang, scope, at);
const { classifyRainRegime, summariseOpenMeteo, RAIN_REGIME_OPEN_METEO_URL } = await import(`./rain-regime.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { gridUrl, backTrajectory, firesAlongPath, originSector } = await import(`./air-path.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { riverLadder, riverChange } = await import(`./river-ladder.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { summariseTide, TIDE_URL } = await import(`./tide.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { buildWaterwayNetwork, connectedWaterways } = await import(`./waterway-context.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { stationModelRain } = await import(`./station-rain.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { loadGround, terrainProvider, mountRelief, addRelief3D, PEAKS } = await import(`./ground.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { setupFloodView } = await import(`./flood-view.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { mountTerrain } = await import(`./terrain-contours.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { hazeState, hazeEvidence, hazeAdvice, API_BANDS, inflowPath } = await import(`./haze.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { anchorHourIndex } = await import(`./open-meteo-anchor.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { windowComplete, seriesContinuous, observationWindow, metricFreshness: readingFreshness } = await import(`./climate-validate.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const metricFreshness = (p, id, fallback) => {
  const said = readingFreshness(p, id, fallback, Date.now());
  const words = { ms: { "just now": "baharu", "min old": "minit lalu", "h old": "jam lalu", baked: "salinan", "browser-completed": "dilengkapkan pelayar", "at last refresh": "kemas kini terakhir" },
    zh: { "just now": "刚刚", "min old": "分钟前", "h old": "小时前", baked: "快照", "browser-completed": "浏览器补全", "at last refresh": "上次更新" } }[state.lang];
  return words ? String(said).replace(/just now|min old|h old|baked|browser-completed|at last refresh/g, (w) => words[w]) : said;
};
const { PIPELINE, DICTIONARY, RECIPES, OMISSIONS, SYSTEM_BLUEPRINT, buildRecord, DICT_SOURCE_IDS } = await import(`./research-data.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { evidenceText, localityEvidence, waterEvidence, dictionaryArtifact, nrebFreshness, compactNrebObservation, FUNNEL, RESEARCH_REFERENCES } = await import(`./evidence.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { openResearchTools } = await import(`./research-tools.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { researchText } = await import(`./research-catalog.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { padawanResearchContext } = await import(`./research-selection.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { isValidSarawakCoord, isValidKuchingCoord } = await import(`./spatial-guard.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { setupBuildings3D } = await import(`./buildings-3d.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { setupRegionalBuildings } = await import(`./regional-buildings.js?v=${encodeURIComponent(__ASSET_VER__)}`);
const { setupOperatorGuide } = await import(`./operator-guide.js?v=${encodeURIComponent(__ASSET_VER__)}`);

const BOOT = window.__IOC_BOOT__ || {};

// Geographic scope — "padawan" (default, MPP-only hydro + news) or
// "greater_kuching" (all 3 councils, all iHYDRO stations, full news).
// Mutable at runtime; persisted in localStorage. The masthead scope-toggle
// calls setScope() and the html data-view attribute is set in lockstep for
// the existing CSS rules (padawan → "secretary" trimmed layout,
// greater_kuching → "full" everything).
const SCOPE_STORAGE_KEY = "kch_ioc_scope_v1";
const VALID_SCOPES = ["padawan", "greater_kuching"];
const SCOPES = {
  padawan: {
    id: "padawan",
    mapCenter: [1.42, 110.28],
    mapZoom: 11,
    bounds: [[1.14, 110.10], [1.71, 110.43]],
    label: { en: "MY WARDS (PADAWAN)", ms: "ZON SAYA (PADAWAN)", zh: "我的辖区 (巴达旺)" },
    pill: { en: "MY WARDS // PADAWAN", ms: "ZON SAYA // PADAWAN", zh: "我的辖区 // 巴达旺" },
  },
  greater_kuching: {
    id: "greater_kuching",
    mapCenter: [1.53, 110.35],
    mapZoom: 11,
    bounds: [[1.30, 110.10], [1.75, 110.60]],
    label: { en: "WHOLE KUCHING", ms: "SELURUH KUCHING", zh: "全古晋大都会" },
    pill: { en: "WHOLE KUCHING", ms: "SELURUH KUCHING", zh: "全古晋大都会" },
  },
};
function readStoredScope() {
  try {
    const raw = localStorage.getItem(SCOPE_STORAGE_KEY);
    if (raw && VALID_SCOPES.includes(raw)) return raw;
  } catch (_) { /* localStorage disabled */ }
  // Backwards compat: an explicit data-view="full" on <html> implies the
  // user previously opted into the broader view, otherwise default to padawan.
  const fromHtml = document.documentElement.dataset.view;
  if (fromHtml === "full") return "greater_kuching";
  if (fromHtml === "secretary") return "padawan";
  return "padawan";
}
function writeStoredScope(scope) {
  try { localStorage.setItem(SCOPE_STORAGE_KEY, scope); } catch (_) { /* quota / disabled */ }
}
// Runtime check — replaces the old module-load `isSecretary` const. All
// renderers that previously read `isSecretary` now read this so that the
// `g` keyboard shortcut and the masthead toggle can switch scope without
// a full page reload.
function isPadawanScope() { return state.scope === "padawan"; }

// Map dimension — "2d" (Leaflet, default) or "3d" (CesiumJS digital twin).
// Persisted in localStorage. CesiumJS is lazy-loaded only on the first 3D
// toggle to keep the 2D default payload lean.
const DIM_STORAGE_KEY = "kch_ioc_dimension_v1";
const VALID_DIMS = ["2d", "3d"];
function readStoredDim() {
  try {
    const raw = localStorage.getItem(DIM_STORAGE_KEY);
    if (raw && VALID_DIMS.includes(raw)) return raw;
  } catch (_) { /* localStorage disabled */ }
  return "2d";
}
function writeStoredDim(dim) {
  try { localStorage.setItem(DIM_STORAGE_KEY, dim); } catch (_) { /* quota */ }
}

// Reading size is a user preference, not a zoom workaround. The board starts
// at a more legible operational scale and this control gives presentations and
// lower-vision users a genuinely larger mode without changing map geometry.
const TEXT_SCALE_STORAGE_KEY = "kch_ioc_text_scale_v1";
function readStoredTextScale() {
  try { return localStorage.getItem(TEXT_SCALE_STORAGE_KEY) === "large" ? "large" : "default"; } catch (_) { return "default"; }
}
function writeStoredTextScale(value) {
  try { localStorage.setItem(TEXT_SCALE_STORAGE_KEY, value); } catch (_) { /* quota */ }
}

const SOURCE_STATUS_LABEL = {
  live: ["live", "langsung", "实时"],
  official: ["official", "rasmi", "官方"],
  fallback: ["backup feed", "sumber sandaran", "备用来源"],
  offline: ["not answering", "tidak menjawab", "无响应"],
  unavailable: ["unavailable", "tidak tersedia", "不可用"],
  reference: ["reference", "rujukan", "参考资料"],
  curated: ["hand-curated", "disusun manual", "人工整理"],
  partial: ["partial", "separa", "部分"],
  unconfigured: ["not connected", "belum disambung", "未接入"],
  retained: ["last good reading", "bacaan baik terakhir", "上次有效读数"],
  stable: ["live, no events", "langsung, tiada kejadian", "实时，无事件"],
};
const sourceStatusText = (status) => boardText(...(SOURCE_STATUS_LABEL[status] || [status, status, status]));

// --- State ---
const state = {
  map: null, boundaryLayerGroup: null, markerLayerGroup: null, labelLayerGroup: null,
  urbanLayerGroups: new Map(),
  drainageFeatures: null, drainageFeatureIndex: null,
  tileLayers: new Map(), activeLayerId: "imagery", payload: null, hasInitialMapFit: false,
  theme: "light", lang: "en", mapResizeObserver: null,
  activeWard: null,
  activeLocality: null,
  activeWaterPath: null,
  scope: readStoredScope(),
  dimension: readStoredDim(),
  textScale: readStoredTextScale(),
  cesiumViewer: null,
  cesiumInitialised: false,
  localityFilter: { ward: null, stateCode: null, parliamentCode: null, propertyType: null, search: "" },
  wardFeatures: null, wardLayerGroup: null, wardHighlightLayer: null,
  activeWardCategory: null,
  heroMapMode: false,
};

// Lock the html data-view attribute to whatever scope was hydrated, so the
// existing `[data-view="secretary"]` CSS rules gate the trimmed panel set
// the same way as before. Setting this once at module load is enough —
// setScope() will update it again when the user toggles.
document.documentElement.dataset.view = state.scope === "padawan" ? "secretary" : "full";
document.documentElement.dataset.textScale = state.textScale;

// --- DOM ---
const $ = id => document.getElementById(id);

// --- Utilities ---
const nowIso = () => new Date().toISOString();
const num = (v, d = 0) => v == null || !Number.isFinite(Number(v)) ? "—" : Number(v).toLocaleString("en-MY", { maximumFractionDigits: d, minimumFractionDigits: d });
const formatShortStamp = value => !Number.isFinite(Date.parse(value)) ? boardText("undated", "tiada tarikh", "无日期") : new Date(value).toLocaleString("en-MY", {
  timeZone: "Asia/Kuching",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const formatBadgeStamp = value => value ? new Date(value).toLocaleString("en-MY", {
  timeZone: "Asia/Kuching",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}) : null;

// --- Pass 1: Control-room helpers (delta digest, directive state, glyph status) ---
const SNAPSHOT_KEY = "kch_ioc_snapshot_v1";
const VISIT_KEY    = "kch_ioc_last_visit_v1";
const DIRECTIVE_STATE_KEY = "kch_ioc_directive_state_v1";

// djb2-ish small hash; stable, fast, no crypto needed.
function hashStr(s) {
  let h = 5381;
  const str = String(s ?? "");
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
}

// Map a status string to a HUD glyph (▰ live, ▱ cached, ◐ degraded, ✕ offline).
function statusGlyph(status) {
  const map = {
    live: "▰", ok: "▰", clear: "▰", none: "▰",
    cached: "▱", reference: "▱", curated: "▱", snapshot: "▱",
    degraded: "◐", fallback: "◐", warn: "◐",
    offline: "✕", error: "✕",
  };
  return map[String(status || "").toLowerCase()] || "⊙";
}
function statusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "live" || s === "ok" || s === "clear" || s === "none") return "ok";
  if (s === "offline" || s === "error") return "alert";
  if (s === "degraded" || s === "fallback" || s === "warn") return "warn";
  return "muted";
}
function glyphHTML(status, label) {
  const g = statusGlyph(status);
  const tone = statusTone(status);
  const txt = label != null ? `<span>${escapeHtml(label)}</span>` : "";
  // `status` is drawn from source records, which echo upstream vocabulary.
  return `<span class="glyph" data-tone="${tone}" title="${escapeHtml(status)}">${g}</span>${txt}`;
}

function safeStorage() {
  try { return window.localStorage; } catch (_) { return null; }
}
function readJson(key) {
  const ls = safeStorage(); if (!ls) return null;
  try { const v = ls.getItem(key); return v ? JSON.parse(v) : null; } catch (_) { return null; }
}
function writeJson(key, value) {
  const ls = safeStorage(); if (!ls) return;
  try { ls.setItem(key, JSON.stringify(value)); } catch (_) { /* quota / disabled */ }
}

// Pass 2.5: pulse-ring period scaled to data freshness (newer = faster).
function freshnessPeriodSeconds(updatedAt) {
  if (!updatedAt) return 8;
  const ageMin = (Date.now() - Date.parse(updatedAt)) / 60_000;
  if (ageMin < 1) return 1.6;
  if (ageMin < 10) return 2.6;
  if (ageMin < 60) return 4;
  return 8;
}

function boardModeFromBoot() {
  if (BOOT.deploymentMode) return BOOT.deploymentMode;
  const host = window.location.hostname;
  if (host.endsWith("github.io")) return "pages-static";
  return "live-service";
}

// Layer fetch order matters: on Pages, /api/layers/mpp_wards has no extension
// and returns the SPA HTML with 200 OK, which then throws on .json() parse
// (49 "Ward boundaries unavailable" console warns per page load). On local
// server.mjs, the extensionless route is what serves the live data. Try the
// static .json first when we know we're on Pages.
async function fetchLayer(id) {
  const isStatic = boardModeFromBoot() === "pages-static";
  const primary = isStatic ? `${id}.json` : id;
  const secondary = isStatic ? id : `${id}.json`;
  const parseIfJson = async (res) => {
    if (!res || !res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("json")) return null;
    try { return await res.json(); } catch { return null; }
  };
  let out = await parseIfJson(await fetch(apiUrl(`/api/layers/${primary}`)).catch(() => null));
  if (!out) out = await parseIfJson(await fetch(apiUrl(`/api/layers/${secondary}`)).catch(() => null));
  return out;
}

function boardLabelFromBoot() {
  return BOOT.boardLabel || (boardModeFromBoot() === "pages-static" ? "SNAPSHOT BOARD" : "LIVE BOARD");
}

function apiUrl(pathname) {
  const relativePath = pathname.startsWith("./") ? pathname : `.${pathname}`;
  const basePath = window.location.pathname.endsWith("/")
    ? window.location.pathname
    : window.location.pathname.replace(/[^/]+$/, "");
  const url = new URL(relativePath, `${window.location.origin}${basePath}`);
  if (BOOT.assetVersion) url.searchParams.set("v", BOOT.assetVersion);
  return url.toString();
}

function buildModeMeta(mode) {
  if (mode === "live-api") {
    return { label: "LIVE API", detail: "Same-origin Node telemetry", tone: "live" };
  }
  if (mode === "static-snapshot") {
    return { label: "STATIC SNAPSHOT", detail: "GitHub Pages baked snapshot", tone: "snapshot" };
  }
  return { label: "CLIENT FALLBACK", detail: "Browser fallback telemetry", tone: "fallback" };
}

function decoratePayload(payload, { mode, manifest = null, error = null } = {}) {
  const modeMeta = buildModeMeta(mode);
  return {
    ...payload,
    delivery: {
      mode,
      modeLabel: modeMeta.label,
      modeDetail: modeMeta.detail,
      tone: modeMeta.tone,
      boardMode: boardModeFromBoot(),
      boardLabel: boardLabelFromBoot(),
      boardBuiltAt: BOOT.builtAt || null,
      pagesUrl: BOOT.pagesUrl || null,
      liveUrl: BOOT.liveUrl || null,
      appVersion: BOOT.version || null,
      assetVersion: manifest?.assetVersion || BOOT.assetVersion || null,
      snapshotBuiltAt: manifest?.builtAt || null,
      error: error ? String(error.message || error) : null,
    },
  };
}

function buildRuntimeDetail(delivery, payload) {
  // Secretary-facing: one short line, timestamps only. Asset hash + switch
  // links live in the title tooltip for debugging without eating masthead height.
  const parts = [];
  if (delivery.appVersion) parts.push(`v${delivery.appVersion}`);
  const payloadStamp = formatBadgeStamp(payload.generatedAt || payload.timeSignal?.serverNow);
  if (payloadStamp) parts.push(`Payload ${payloadStamp}`);
  if (delivery.mode === "static-snapshot" && delivery.snapshotBuiltAt) {
    parts.push(`Snapshot ${formatBadgeStamp(delivery.snapshotBuiltAt)}`);
    parts.push(boardText("Rebuilt about every 2–4 h", "Dibina semula kira-kira setiap 2–4 jam", "约每 2–4 小时重建"));
  } else if (delivery.mode === "live-api" && delivery.boardBuiltAt) {
    parts.push(`Board ${formatBadgeStamp(delivery.boardBuiltAt)}`);
  }
  if (delivery.error && delivery.mode === "client-fallback") parts.push("static snapshot unavailable");
  return parts.join(" · ");
}

function buildRuntimeTooltip(delivery) {
  const bits = [];
  if (delivery.appVersion) bits.push(`v${delivery.appVersion}`);
  if (delivery.assetVersion) bits.push(`Asset ${delivery.assetVersion}`);
  const norm = (u) => String(u || "").replace(/\/$/, "");
  const pagesUrl = delivery.pagesUrl, liveUrl = delivery.liveUrl;
  if (norm(pagesUrl) && norm(liveUrl) && norm(pagesUrl) !== norm(liveUrl)) {
    bits.push(delivery.boardMode === "pages-static" ? `Live board: ${liveUrl}` : `Snapshot board: ${pagesUrl}`);
  }
  return bits.join(" · ");
}

function sourceStatusBucket(status) {
  if (status === "live" || status === "stable") return "live"; // stable = answered, nothing to report
  if (status === "official") return "official";
  if (["offline", "unavailable", "unconfigured"].includes(status)) return "offline";
  return "degraded";
}

function getSatelliteNarrative(sat) {
  if (!sat) {
    return {
      context: "No orbital evidence selected.",
      technique: "Evidence pending",
      prompt: "Select an orbital frame to anchor the scene read.",
      disclaimer: "Visual evidence is unavailable right now.",
    };
  }

  const notes = {
    "true-color": {
      context: "Best visible-light pass for cloud edge, haze smear, and river contrast over the urban core.",
      technique: "True color",
      prompt: "Use this to judge whether the sky looks genuinely dirty or the dashboard is just warning early.",
    },
    "terra-true-color": {
      context: "Second visible-light pass for checking whether haze or cloud structure is persisting across the wider basin.",
      technique: "True color",
      prompt: "Use this when crews report different conditions between north bank, airport corridor, and Padawan.",
    },
    terra: {
      context: "Second visible-light pass for checking whether haze or cloud structure is persisting across the wider basin.",
      technique: "True color",
      prompt: "Use this when crews report different conditions between north bank, airport corridor, and Padawan.",
    },
    precipitation: {
      context: "Rainfall intensity field. It does not show water on the road, but it does show where nuisance can escalate fast.",
      technique: "Rainfall field",
      prompt: "Use this to decide where low-lying drains deserve physical eyes before complaints pile up.",
    },
    aerosol: {
      context: "Aerosol depth proxy for smoke and haze load across the metro footprint.",
      technique: "Aerosol depth",
      prompt: "Use this to decide whether the AQI is just a number or something people will actually feel in their throat and eyes.",
    },
    "night-lights": {
      context: "Night luminosity pattern for growth, roadside intensity, and where the urban footprint keeps spreading.",
      technique: "Radiance map",
      prompt: "Use this for land-use pressure and corridor growth, not immediate incident response.",
    },
    vegetation: {
      context: "Vegetation density pass for canopy health and edge pressure at the city-growth boundary.",
      technique: "NDVI",
      prompt: "Use this for green-cover and watershed arguments, not minute-by-minute operations.",
    },
  };

  const match = notes[sat.id] || {};
  return {
    context: sat.description || match.context || "Orbital evidence for Greater Kuching.",
    technique: match.technique || "Orbital snapshot",
    prompt: match.prompt || "Use this as visual evidence, then verify on the ground.",
    disclaimer: "Orbital photo only. This is not a street camera or CCTV feed.",
  };
}

function buildQualitativeLens(payload, activeSatellite) {
  const weather = payload.climate?.weather || {};
  const air = payload.climate?.air || {};
  const airport = payload.airport || {};
  const news = payload.news || { items: [], operatorItems: [] };
  const rainMetric = payload.metrics.find((metric) => metric.id === "rain6h");
  const rain6h = Number(rainMetric?.value ?? 0);
  const degradedSources = (payload.sources || []).filter((source) => ["fallback", "offline", "reference", "curated", "partial", "unavailable", "unconfigured", "retained"].includes(source.status));
  const satellite = activeSatellite || payload.satellites?.[0] || null;
  const satelliteNarrative = getSatelliteNarrative(satellite);

  const observations = [];
  if (weather.current?.apparentTemperatureC >= 35) {
    observations.push(`Street feel is punishing and sticky at roughly ${weather.current.apparentTemperatureC}C apparent. Outdoor crews will fatigue before the numbers look dramatic.`);
  } else if (weather.current?.apparentTemperatureC >= 32) {
    observations.push(`Surface conditions feel heavy rather than dangerous. People will still slow down, especially in open asphalt corridors.`);
  }
  if (rain6h >= 8) {
    observations.push(`A late rain burst can flip low-lying connectors from nuisance to blockage quickly. Batu Kawa and Penrissen deserve attention before the complaints start.`);
  } else if (rain6h >= 4) {
    observations.push(`Rain risk is present but still tactical. Expect ponding and messy movement rather than citywide disruption.`);
  }
  if (air.current?.aqi >= 85 || air.current?.pm25 >= 30) {
    observations.push(`Air quality is in the zone where sensitive people will notice throat and eye irritation, even if the city keeps moving.`);
  } else if (air.current?.aqi >= 70) {
    observations.push(`Visibility and comfort are beginning to degrade. Most people will cope, but sensitive groups will feel it.`);
  }
  if (airport.status === "live" && (airport.movements?.arrivals || 0) >= 4) {
    observations.push(`Inbound pulse is real: ${airport.movements.arrivals} arrivals are inside the current airspace envelope.`);
  }
  if (observations.length < 3 && satelliteNarrative.prompt) {
    observations.push(satelliteNarrative.prompt);
  }

  const checks = [];
  if (rain6h >= 6) {
    checks.push("Put physical eyes on low points before the heaviest rain window, especially Batu Kawa, Penrissen, and feeder drains.");
  } else {
    checks.push("Keep one mobile crew free for a fast drainage check if rain cells thicken over the southern growth corridor.");
  }
  if (air.current?.aqi >= 70 || satellite?.id === "aerosol") {
    checks.push("Use a real horizon check from the waterfront or airport corridor to confirm whether haze is operationally visible, not just numerically elevated.");
  } else {
    checks.push("Cross-check comfort and visibility with one field call before escalating environmental messaging.");
  }
  if (airport.status !== "live") {
    checks.push("If airport timing matters, switch to the live board or a tower-side source before making traffic commitments.");
  } else if (payload.delivery?.mode !== "live-api") {
    checks.push("This board is not the authoritative live surface. Use the live board before making time-sensitive calls.");
  } else {
    checks.push("At shift handover, compare the action cards with what crews are actually seeing. People drift; the board should not.");
  }

  const sourceItems = (news.operatorItems?.length ? news.operatorItems : news.items).slice(0, 3);
  const sourceCards = sourceItems.map((item) => ({
    ...item,
    badge: item.isOfficial ? "OFFICIAL" : item.languageBadge || item.languageLabel || "PRESS",
    note: item.isOfficial
      ? "Formal notice or direct operator-facing update."
      : `${item.languageLabel || "Local"} press lane used as human context, not command authority.`,
  }));

  const evidenceBits = [];
  if (satellite?.title) evidenceBits.push(`Visual anchor: ${satellite.title}`);
  if (degradedSources.length > 0) evidenceBits.push(`${degradedSources.length} feed gap${degradedSources.length > 1 ? "s" : ""} in the stack`);
  const modeLine = payload.delivery?.mode === "live-api"
    ? "Same-origin live API"
    : payload.delivery?.modeLabel || "Snapshot delivery";

  const lead = [
    rain6h >= 6 ? "The city feels one storm cell away from small-but-fast disruption." : "Conditions are readable, but they still need human verification.",
    airport.status !== "live" ? "Aircraft movements are not available on this board." : "Airspace telemetry is live on this surface.",
    payload.delivery?.mode !== "live-api" ? "Treat this as a snapshot board, not a control surface." : "This board is suitable for live situational monitoring.",
  ].join(" ");

  return {
    lead,
    evidenceLine: evidenceBits.join(" · ") || "Visual anchor and qualitative reporting active.",
    modeLine,
    caveat: "No street-photo feed is configured yet. This scene read uses orbital imagery plus multilingual reporting as a qualitative proxy.",
    observations: observations.slice(0, 3),
    checks: checks.slice(0, 3),
    sources: sourceCards,
  };
}

// Directive text in the active language; the server ships BM/ZH twins in
// item.i18n. Falls back field by field to the English original.
function localOp(o) {
  const tw = o?.i18n?.[state.lang] || {};
  return {
    owner: tw.owner || o.owner, title: tw.title || o.title,
    detail: tw.detail || o.detail, humanContext: tw.humanContext !== undefined ? tw.humanContext : o.humanContext,
  };
}

function queueMapResize() {
  if (!state.map) return;
  window.requestAnimationFrame(() => {
    state.map.invalidateSize(false);
    window.setTimeout(() => state.map?.invalidateSize(false), 120);
  });
}

async function fetchJson(url, ms = 10000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(`${r.status}`); return await r.json(); }
  finally { clearTimeout(t); }
}

async function fetchOptionalJson(url, ms = 5000) {
  try {
    return await fetchJson(url, ms);
  } catch {
    return null;
  }
}

// --- i18n ---
function t(key) { return (TRANSLATIONS[state.lang] ?? TRANSLATIONS.en)[key] ?? key; }

// t() has no interpolation and never had. Added for the handful of strings that
// genuinely substitute a value — the build-record line in the Research tab. An
// unknown placeholder is left visible so a missing key shows up as "{at}"
// rather than silently rendering an empty gap.
function tFill(key, vars = {}) {
  return t(key).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}
// Translation with an explicit fallback for payload-driven labels.
function tOr(key, fallback) { return (TRANSLATIONS[state.lang] ?? TRANSLATIONS.en)[key] ?? fallback; }

// --- Data Loaders ---
async function loadWeather() {
  const u = new URL("https://api.open-meteo.com/v1/forecast");
  u.searchParams.set("latitude", String(SITE.focus.lat));
  u.searchParams.set("longitude", String(SITE.focus.lon));
  u.searchParams.set("current","temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code,cloud_cover,pressure_msl");
  u.searchParams.set("hourly","temperature_2m,precipitation_probability,precipitation");
  u.searchParams.set("daily","temperature_2m_max,temperature_2m_min,uv_index_max,sunrise,sunset,precipitation_sum");
  // No forecast_hours: it drops past_days and empties the anchored windows —
  // nextHours went permanently [] and rain6h read a false 0mm (mirrors the
  // server-side fix in server.mjs loadWeather).
  u.searchParams.set("past_days","1");
  u.searchParams.set("forecast_days","2"); u.searchParams.set("timezone","auto");
  try {
    const p = await fetchJson(u.toString());
    const c = p.current??{}, h = p.hourly??{}, d = p.daily??{};
    const fin = Number.isFinite;
    const times = Array.isArray(h.time) ? h.time : [];
    const nowIdx = anchorHourIndex(times, c.time);
    const dIdx = typeof c.time === "string" ? (Array.isArray(d.time) ? d.time : []).indexOf(c.time.slice(0,10)) : -1;
    const nextWin = (a) => windowComplete(a, nowIdx, 6);
    const pastWin = (a) => windowComplete(a, nowIdx-24, 24);
    // Audit #11 (client twin): never label an incomplete payload "live" —
    // route to the labelled stub instead of printing zeros as measurements.
    const ok = fin(c.temperature_2m) && fin(c.apparent_temperature) && fin(c.relative_humidity_2m)
      && fin(c.wind_speed_10m) && fin(c.precipitation) && fin(c.cloud_cover) && fin(c.weather_code)
      && fin(c.pressure_msl) && nowIdx >= 24 && nowIdx+6 <= times.length
      && seriesContinuous(times, nowIdx, 6) && seriesContinuous(times, nowIdx-24, 24)
      && observationWindow(c.time) === null
      && nextWin(h.temperature_2m) && nextWin(h.precipitation) && nextWin(h.precipitation_probability)
      && pastWin(h.temperature_2m) && dIdx >= 0
      && fin(d.temperature_2m_max?.[dIdx]) && fin(d.temperature_2m_min?.[dIdx])
      && fin(d.precipitation_sum?.[dIdx]) && fin(d.uv_index_max?.[dIdx])
      && typeof d.sunrise?.[dIdx] === "string" && typeof d.sunset?.[dIdx] === "string";
    if (!ok) return noWeather("degraded");
    return {
      status:"live", updatedAt: nowIso(), observedAt: c.time,
      current: { temperatureC:round(c.temperature_2m,1), apparentTemperatureC:round(c.apparent_temperature,1), humidity:Math.round(c.relative_humidity_2m), windKph:round(c.wind_speed_10m,1), precipitationMm:round(c.precipitation,1), cloudCover:Math.round(c.cloud_cover), weatherLabel:weatherCodeLabel(Number(c.weather_code)), pressureHpa:round(c.pressure_msl,1) },
      nextHours: times.slice(nowIdx, nowIdx+6).map((tm,i)=>({ time:String(tm).slice(11,16), precipitationMm:round(h.precipitation[nowIdx+i],1), rainChance:Math.round(h.precipitation_probability[nowIdx+i]), temperatureC:round(h.temperature_2m[nowIdx+i],1) })),
      daily: { maxC:round(d.temperature_2m_max[dIdx],1), minC:round(d.temperature_2m_min[dIdx],1), rainTotalMm:round(d.precipitation_sum[dIdx],1), uvIndexMax:round(d.uv_index_max[dIdx],1), sunrise:String(d.sunrise[dIdx]).slice(11,16), sunset:String(d.sunset[dIdx]).slice(11,16) },
      history: h.temperature_2m.slice(nowIdx-24, nowIdx),
    };
  } catch { return noWeather(); }
}

async function loadAirQuality() {
  const u = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  u.searchParams.set("latitude",String(SITE.focus.lat)); u.searchParams.set("longitude",String(SITE.focus.lon));
  u.searchParams.set("current","us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide");
  u.searchParams.set("hourly","us_aqi,pm2_5");
  // No forecast_hours — same window-emptying bug as loadWeather above.
  u.searchParams.set("past_days","1"); u.searchParams.set("timezone","auto");
  try {
    const p = await fetchJson(u.toString());
    const c = p.current??{}, h = p.hourly??{};
    const fin = Number.isFinite;
    const times = Array.isArray(h.time) ? h.time : [];
    const nowIdx = anchorHourIndex(times, c.time);
    const nextWin = (a) => windowComplete(a, nowIdx, 6);
    const pastWin = (a) => windowComplete(a, nowIdx-24, 24);
    const ok = fin(c.us_aqi) && fin(c.pm2_5) && fin(c.pm10) && fin(c.ozone) && fin(c.nitrogen_dioxide)
      && nowIdx >= 24 && nowIdx+6 <= times.length
      && seriesContinuous(times, nowIdx, 6) && seriesContinuous(times, nowIdx-24, 24)
      && observationWindow(c.time) === null
      && nextWin(h.us_aqi) && nextWin(h.pm2_5) && pastWin(h.us_aqi);
    if (!ok) return noAir("degraded");
    const aqi = Math.round(c.us_aqi);
    return {
      status:"live", updatedAt:nowIso(), observedAt: c.time,
      current:{ aqi, band:aqiBand(aqi), pm25:round(c.pm2_5,1), pm10:round(c.pm10,1), ozone:round(c.ozone,1), no2:round(c.nitrogen_dioxide,1) },
      nextHours: times.slice(nowIdx, nowIdx+6).map((tm,i)=>({ time:String(tm).slice(11,16), aqi:Math.round(h.us_aqi[nowIdx+i]), pm25:round(h.pm2_5[nowIdx+i],1) })),
      history: h.us_aqi.slice(nowIdx-24, nowIdx).map(v=>Math.round(v)),
    };
  } catch { return noAir(); }
}

// --- Climate browser completion ---------------------------------------------
// Rain regime completes itself in the browser when the bake could not reach
// Open-Meteo (see completeRainRegimeInBrowser). Climate had no such path, so
// whenever the CI runner was refused — documented, and reproducible, since the
// shared runner gets 429/503 — the Pages board served buildWeatherFallback()'s
// constants for the rest of the bake window. The chip said "degraded" and the
// numbers read like measurements, which is the one thing this board must never
// do. A visitor's browser is not refused, and Open-Meteo is CORS-open.
//
// Three defects in the first version of this, all found by the 19 Oct audit:
//
//   1. It replaced payload.climate and stopped. metrics, summary and operations
//      were computed by the *bake* from the fallback reading, so the panel
//      showed a live 24 °C beside a metric strip still reading the fallback 30
//      °C. Every climate-derived consumer is now recomputed from the accepted
//      reading — never relabelled.
//   2. A module-level `climateClientTried` latched forever, so a payload that
//      arrived degraded after the first success never recovered, and a failed
//      first attempt could not retry until reload. Now bounded and reset when
//      a genuinely new snapshot arrives.
//   3. The awaited result was applied unconditionally, so a slow response could
//      land after a newer payload had been installed and render stale data.
//      Now gated on payload identity.
//
// Reuses loadWeather/loadAirQuality rather than re-deriving the parse, so a
// browser-completed payload is validated exactly like the bake's. Static tier
// only: the live API refreshes every 60 s and the server is not what's blocked.
const climateRecovery = { attempts: 0, max: 2, inflight: false, forSnapshot: null, accepted: null };
const RECOVERY_REUSE_MS = 15 * 60 * 1000;

// Recompute every value the bake derives from climate, from the same builders
// the bake used, so the board cannot show two different weather readings.
//
// All-or-nothing on purpose: if any builder throws on an unexpected payload
// shape, nothing is assigned. A partially applied update would leave the board
// showing live climate beside stale metrics — the exact defect this function
// exists to remove — and would never be corrected.
function applyClimateToPayload(payload, weather, air) {
  const jurisdictions = payload.jurisdictions;
  const news = payload.news;
  const trends = payload.trends;
  const airport = payload.airport;
  const zoning = payload.padawanZoning
    || (payload.mapScene
      ? { wardCount: payload.mapScene.wardCount, status: payload.mapScene.wardStatus }
      : { wardCount: null, status: "unavailable" });

  // --- compute, do not assign ---
  // The tasks and headline stay the server's: they weigh rivers, MET bulletins
  // and official haze, which the browser's own builders know nothing about.
  // ONLY the four climate cards may change. Replacing the whole array with
  // buildMetrics would swap the server's 14 cards for the client's 8, rename
  // padawan-share to pdw-share (losing its provenance line) and drop nreb-api,
  // wards, properties, population, headlines, trends and flood-watch entirely.
  const CLIMATE_CARD_IDS = ["heat", "aqi", "pm25", "rain6h"];
  const rebuilt = buildMetrics(weather, air, airport, jurisdictions, news, zoning, trends);
  const byId = new Map(rebuilt.filter((m) => CLIMATE_CARD_IDS.includes(m.id)).map((m) => [m.id, m]));
  let nextMetrics = null;
  if (byId.size && Array.isArray(payload.metrics)) {
    nextMetrics = payload.metrics.map((m) => {
      const next = byId.get(m.id);
      if (!next) return m;
      // Keep the baked id/label/unit so i18n keys and the source map still
      // resolve; only the values, history and context are climate-derived.
      return { ...next, id: m.id, label: m.label, unit: m.unit };
    });
  }

  // --- commit ---
  if (nextMetrics) payload.metrics = nextMetrics;
}

// Put accepted browser readings into a payload. False = nothing was changed.
function installClimate(payload, weather, air) {
  const climate = payload.climate;
  const nextWeather = weather ? { ...weather, computedIn: "browser" } : climate.weather;
  const nextAir = air ? { ...air, computedIn: "browser" } : climate.air;
  try {
    // Recompute the derived values BEFORE touching the payload: these builders
    // can throw on an unexpected shape, and a half-applied update would leave
    // live climate beside stale metrics.
    applyClimateToPayload(payload, nextWeather, nextAir);
  } catch {
    return false;
  }
  climate.weather = nextWeather;
  climate.air = nextAir;
  // The source chips read payload.sources, not climate.*.status.
  for (const src of payload.sources || []) {
    if (src.id === "open-meteo-weather" && weather) src.status = "live";
    if (src.id === "open-meteo-air" && air) src.status = "live";
  }
  payload.climateRecoveredIn = "browser";
  return true;
}

async function completeClimateInBrowser(payload) {
  if (__MEASURING__) return;
  if (payload?.delivery?.mode !== "static-snapshot") return;
  // Ownership: boot installs a new payload every 60 s. A completion that
  // arrives after that belongs to a superseded board and must not paint it.
  if (payload !== state.payload) return;
  const climate = payload?.climate;
  if (!climate) return;
  const wantWeather = climate.weather && climate.weather.status !== "live";
  const wantAir = climate.air && climate.air.status !== "live";
  if (!wantWeather && !wantAir) {
    // This snapshot is healthy — give a later snapshot a fresh retry budget.
    climateRecovery.forSnapshot = null;
    return;
  }
  const snapshotId = payload.generatedAt || payload.snapshotBuiltAt || null;
  if (climateRecovery.forSnapshot !== snapshotId) {
    climateRecovery.forSnapshot = snapshotId;
    climateRecovery.attempts = 0;
  }
  // Each 60 s refresh brings the same unrecovered snapshot back. Reuse the reading
  // already accepted for it, before anything is drawn, or the board flips back.
  const kept = climateRecovery.accepted;
  if (kept && kept.snapshotId === snapshotId && Date.now() - kept.at < RECOVERY_REUSE_MS) {
    installClimate(payload, kept.weather, kept.air);
    // Only one half may have arrived; keep asking for the other.
    if ((!wantWeather || kept.weather) && (!wantAir || kept.air)) return;
  }
  if (climateRecovery.inflight || climateRecovery.attempts >= climateRecovery.max) return;
  climateRecovery.inflight = true;
  climateRecovery.attempts += 1;
  try {
    const [w, a] = await Promise.all([
      wantWeather ? loadWeather() : Promise.resolve(null),
      wantAir ? loadAirQuality() : Promise.resolve(null),
    ]);
    // Re-check identity after the await: a newer snapshot may have landed.
    if (payload !== state.payload) return;
    const liveW = w?.status === "live";
    const liveA = a?.status === "live";
    if (!liveW && !liveA) return;
    if (!installClimate(payload, liveW ? w : null, liveA ? a : null)) return;
    const prior = kept?.snapshotId === snapshotId && Date.now() - kept.at < RECOVERY_REUSE_MS ? kept : null;
    climateRecovery.accepted = { snapshotId, weather: liveW ? w : prior?.weather || null, air: liveA ? a : prior?.air || null, at: Date.now() };
    if ((!wantWeather || liveW) && (!wantAir || liveA)) climateRecovery.attempts = 0;
    renderDashboard(payload);
  } finally {
    climateRecovery.inflight = false;
  }
}

async function loadEarthquakes() {
  try {
    const y = new Date(Date.now()-86400000).toISOString();
    const gj = await fetchJson(`https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${y}&latitude=1.5&longitude=110.3&maxradiuskm=1000`, 10000);
    const ev = (gj.features||[]).map(f=>({ mag:f.properties.mag, distanceKm:round(kmBetween(f.geometry.coordinates[1],f.geometry.coordinates[0],SITE.airport.lat,SITE.airport.lon),0), place:f.properties.place, time:new Date(f.properties.time).toISOString() }));
    return { status:ev.length>0?"live":"stable", updatedAt:nowIso(), events:ev, summary:ev.length>0?`Mag ${ev[0].mag} @ ${ev[0].place}`:"No seismic activity in 24h." };
  } catch { return { status:"offline", updatedAt:nowIso(), events:[], summary:"USGS feed unavailable." }; }
}

async function loadAirport() {
  try {
    const u = new URL("https://opensky-network.org/api/states/all");
    u.searchParams.set("lamin","1.28"); u.searchParams.set("lomin","110.16");
    u.searchParams.set("lamax","1.67"); u.searchParams.set("lomax","110.58");
    const p = await fetchJson(u.toString(),10000);
    const fl = (p.states??[]).filter(s=>s?.[5]!=null&&s?.[6]!=null&&s[8]!==true).map((s,i)=>{
      const lon=Number(s[5]),lat=Number(s[6]),alt=Math.max(0,Number(s[13]??s[7]??0));
      const spd=round((Number(s[9]??0)||0)*3.6,0), hdg=Number(s[10]??0)||0, vr=Number(s[11]??0)||0;
      const dist=round(kmBetween(lat,lon,SITE.airport.lat,SITE.airport.lon),1);
      const type=classifyAircraft(lat,lon,hdg,vr,alt);
      return { id:`${s[0]||"x"}-${i}`, callsign:String(s[1]||"UNID").trim()||"UNID", type, altitudeM:round(alt,0), speedKph:spd, distanceKm:dist, latitude:lat, longitude:lon, etaMinutes:type==="arrival"&&spd>80?Math.max(2,Math.round(dist/spd*60)):null, label:type==="arrival"?"Inbound":"Outbound" };
    }).filter(f=>f.distanceKm<=90).sort((a,b)=>a.distanceKm-b.distanceKm).slice(0,14);
    return { status:"live", updatedAt:nowIso(), liveFlights:fl, movements:{ totalTracked:fl.length, arrivals:fl.filter(f=>f.type==="arrival").length, departures:fl.filter(f=>f.type==="departure").length } };
  } catch { return noAircraft(); }
}

async function loadExchangeRates() {
  try {
    const p = await fetchJson("https://open.er-api.com/v6/latest/MYR", 8000);
    // A currency the service did not return is left out, not guessed.
    const pairs = [["USD", 4, "US Dollar"], ["SGD", 4, "Singapore Dollar"], ["THB", 2, "Thai Baht"], ["IDR", 0, "Indonesian Rupiah"],
      ["CNY", 4, "Chinese Yuan"], ["JPY", 2, "Japanese Yen"], ["GBP", 4, "British Pound"], ["EUR", 4, "Euro"]]
      .filter(([code]) => Number.isFinite(p.rates?.[code])).map(([code, digits, label]) => ({ code, rate: round(p.rates[code], digits), label }));
    return pairs.length ? { status: "live", updatedAt: nowIso(), base: "MYR", pairs } : noRates();
  } catch { return noRates(); }
}

function loadNews() { return { status:"curated", updatedAt:nowIso(), items:FALLBACK_NEWS }; }
function loadTrends() {
  return { status:"offline", updatedAt:nowIso(), items:[], localMatchCount:0, localMatches:[], summary:"Search trends unavailable." };
}
function loadFires() { return { status:"offline", updatedAt:nowIso(), hotspots:[], summary:"NASA FIRMS offline." }; }
function loadJurisdictions() {
  const total = JURISDICTIONS.reduce((s,j)=>s+j.areaKm2,0);
  return { updatedAt:nowIso(), totalAreaKm2:round(total,2), items:JURISDICTIONS.map(j=>({ ...j, polygons:j.fallbackPolygons, areaSharePct:round(j.areaKm2/total*100,1) })), localMarkers:LOCAL_MARKERS, river:SARAWAK_RIVER };
}
function loadPadawanZoning() { return { status:"reference", wardCount:14 }; }

// --- Builders ---
function buildSummary(w, a, ap, j, n, pz, tr) {
  const rain6h = rainNext6h(w);
  const pdw = j.items.find(i=>i.id==="mpp");
  const cond = [];
  if (rain6h>=8) cond.push("drainage watch");
  if (a.current.aqi>=75) cond.push("air-quality watch");
  const posture = cond.length>=3?"stretched":cond.length===2?"watch":cond.length===1?"steady-watch":"stable";
  const map = { stretched:"Multi-vector pressure detected. Coordinated response required.", watch:"Watch mode active. Weather-air mix can turn fast.", "steady-watch":"Stable enough to clear backlog with one eye open.", stable:"Greater Kuching operating within normal parameters." };
  return { posture, headline:map[posture], detail:[w.current.apparentTemperatureC!=null?`Heat index ${w.current.apparentTemperatureC}°C`:null, a.current.aqi!=null?`AQI ${a.current.aqi} (model)`:null, rain6h!=null?`${rain6h} mm rain in 6 h`:null, `${n.items.length} headlines`].filter(Boolean).join(" · ") };
}

function buildMetrics(w, a, ap, j, n, pz, tr) {
  const rain6h = rainNext6h(w);
  const pdw = j.items.find(i=>i.id==="mpp");
  return [
    { id:"heat", label:"Heat Index", value:w.current.apparentTemperatureC, unit:"C", tone:w.current.apparentTemperatureC>=35?"warn":"neutral", history:w.history, context:w.current.weatherLabel??"No reading received" },
    { id:"aqi", label:"AQI", value:a.current.aqi, unit:"", tone:a.current.band?.tone??"neutral", history:a.history, context:a.current.band?.label??"Moderate" },
    { id:"rain6h", label:"Rain 6h", value:rain6h, unit:"mm", tone:rain6h>=6?"warn":"neutral", context:w.daily.rainTotalMm!=null?`${w.daily.rainTotalMm} mm expected today`:"No forecast received" },
    { id:"airport", label:"KCH Aircraft", value:ap.movements.totalTracked, unit:"ac", tone:"neutral", context:ap.status==="live"?`${ap.movements.arrivals} in / ${ap.movements.departures} out`:"Aircraft feed unavailable" },
    { id:"pm25", label:"PM2.5", value:a.current.pm25, unit:"ug", tone:a.current.pm25>25?"warn":"neutral", context:a.current.no2!=null?`NO₂ ${a.current.no2} µg/m³`:"No reading received" },
    { id:"area", label:"Metro Area", value:j.totalAreaKm2, unit:"km2", tone:"neutral", context:"DBKU+MBKS+MPP" },
    { id:"pdw-share", label:"Padawan", value:pdw?.areaSharePct??0, unit:"%", tone:"focus", context:`${pdw?.areaKm2??0} km2` },
    // Unsourced demographic tiles (population growth, green cover, GDP, birth rate) removed 29 Sep 2026.
    { id:"tourism", label:"Tourism", value:round((CITY_DEMOGRAPHICS.touristArrivals2024 || CITY_DEMOGRAPHICS.touristArrivals2025)/1000000,1), unit:"M", tone:"neutral", context:"Sarawak 2024 (Immigration)" },
  ];
}

function buildOperations({ weather, air, airport, news, jurisdictions, padawanZoning, trends, fires, quakes }) {
  const rain6h = rainNext6h(weather);
  const items = [];
  if (rain6h>=6) items.push({ severity:"high", owner:"Drainage", title:"Sweep low-lying feeder roads", detail:`${rain6h}mm projected. Prioritise Penrissen and Batu Kawa.` });
  if (air.current.aqi>=70||air.current.pm25>=25) items.push({ severity:"medium", owner:"Health", title:"Haze advisory for sensitive groups", detail:`AQI ${air.current.aqi}, PM2.5 ${air.current.pm25}` });
  if (trends.localMatches.length>0) items.push({ severity:"medium", owner:"Comms", title:"Local search pulse active", detail:trends.localMatches.slice(0,2).map(i=>i.title).join(" / ") });
  items.push({ severity:"low", owner:"Planning", title:"Padawan growth ring", detail:`${jurisdictions.items.find(i=>i.id==="mpp")?.areaKm2??0} km2 across ${padawanZoning.wardCount} wards.` });
  return items.slice(0,6);
}


const GROUND_PULSE_LANES = [
  { key: "kuching", label: "Kuching", intent: "What the city is being talked about right now.",
    match: /kuching|古晋|kch\b|wbgg|batu kawa|petra jaya|satok|padungan|waterfront|stutong|pending/i },
  { key: "padawan", label: "Padawan", intent: "What residents and councils say about MPP country.",
    match: /padawan|巴达旺|kota padawan|mpp\b|siburan|matang|penrissen|beratok|kuap|tapah|sungai maong/i },
  { key: "sarawak", label: "Sarawak", intent: "State-wide signals that touch Greater Kuching.",
    match: /sarawak|砂拉越|sarawakian|dbku|mbks|premier\s+of\s+sarawak|chief\s+minister\s+sarawak|\bcms\b|\bsdec\b|\bdewan\s+undangan\s+negeri\b/i },
];

function buildClientGroundPulse(news, trends) {
  const items = Array.isArray(news?.items) ? news.items : [];
  const trendItems = Array.isArray(trends?.items) ? trends.items : [];
  const dayFloor = Date.now() - 24 * 60 * 60 * 1000;
  const gen = nowIso();

  const lanes = GROUND_PULSE_LANES.map((lane) => {
    const matched = items.filter((item) => lane.match.test(`${item.title || ""} ${item.source || ""}`));
    const last24h = matched.filter((item) => Date.parse(item.publishedAt || 0) >= dayFloor);
    const headlines = matched.slice(0, 3).map((item) => ({
      title: item.title, source: item.source, url: item.link,
      publishedAt: item.publishedAt, language: item.language,
      languageBadge: item.languageBadge, isOfficial: Boolean(item.isOfficial),
    }));
    const trendMatches = trendItems
      .filter((t) => lane.match.test(`${t.title || ""} ${t.newsTitle || ""} ${t.primarySource || ""}`))
      .slice(0, 3)
      .map((t) => ({ term: t.title, trafficLabel: t.trafficLabel || null, link: t.link || null,
        newsTitle: t.newsTitle || null, newsSource: t.primarySource || null }));
    const top = headlines[0];
    const narrative = top
      ? `${top.source || "Local press"} · ${top.title}`
      : trendMatches[0]
        ? `Search surge: ${trendMatches[0].term}`
        : `No fresh ${lane.label} coverage in the 24-hour window — the lane is quiet.`;
    return { key: lane.key, label: lane.label, intent: lane.intent,
      mentionCount: matched.length, last24hCount: last24h.length,
      headlines, trendMatches, narrative };
  });

  const totalMentions = lanes.reduce((s, l) => s + l.mentionCount, 0);
  const totalLast24h = lanes.reduce((s, l) => s + l.last24hCount, 0);
  return {
    generatedAt: gen,
    status: totalMentions > 0 ? "live" : "fallback",
    systemLabel: "Ground Pulse // per-city mention rollup from Google News lanes + Google Trends local matches",
    summary: totalMentions > 0
      ? `${totalMentions} total mentions across Kuching / Padawan / Sarawak lanes, ${totalLast24h} from the last 24 hours.`
      : "Ground pulse is quiet — no matching mentions in the current news or trends window.",
    totals: { mentions: totalMentions, last24h: totalLast24h },
    lanes,
  };
}

async function buildFallbackDashboard() {
  const [weather, air, airport, quakes, exchange] = await Promise.all([
    loadWeather(), loadAirQuality(), loadAirport(), loadEarthquakes(), loadExchangeRates(),
  ]);
  const jurisdictions = loadJurisdictions(), news = loadNews(), fires = loadFires();
  const padawanZoning = loadPadawanZoning(), trends = loadTrends();
  const gen = nowIso();

  // Compute news counts by language/official status for renderNewsIntake
  const officialCount = news.items.filter(i => i.isOfficial).length;
  const enCount = news.items.filter(i => i.language === "en").length;
  const msCount = news.items.filter(i => i.language === "ms").length;
  const zhCount = news.items.filter(i => i.language === "zh").length;
  const enrichedNews = {
    ...news,
    counts: { official: officialCount, en: enCount, ms: msCount, zh: zhCount },
    operatorItems: news.items.filter(i => i.isOfficial).slice(0, 3),
    summary: `${news.items.length} headlines across ${officialCount} official + ${enCount + msCount + zhCount - officialCount} press sources.`,
    systemLabel: "Multilingual intake active.",
  };

  // Hydro bands for map legend
  const defaultHydroBands = [
    { id: "danger", label: "Danger", color: "#d32f2f" },
    { id: "warning", label: "Warning", color: "#ef6c00" },
    { id: "alert", label: "Alert", color: "#f2b705" },
    { id: "normal", label: "Normal", color: "#7fcfa6" },
    { id: "reference", label: "Reference", color: "#8aa2c8" },
  ];

  return {
    generatedAt: gen, site: SITE,
    timeSignal: { serverNow: gen, asean: ASEAN_CLOCKS },
    summary: buildSummary(weather, air, airport, jurisdictions, enrichedNews, padawanZoning, trends),
    metrics: buildMetrics(weather, air, airport, jurisdictions, enrichedNews, padawanZoning, trends),
    jurisdictions, mapLayers: buildMapLayers(), climate: { weather, air },
    airport, news: enrichedNews, trends,
    groundPulse: buildClientGroundPulse(enrichedNews, trends),
    exchange,
    fires, quakes,
    govStats: {
      status: "unavailable", year: null,
      latestSarawakPop: null,
      datasetCount: null,
      updatedAt: gen,
      districts: [],
    },
    mppService: { status: "unavailable", source: "mpp.sarawak.gov.my" },
    waterSupply: { status: "unavailable" }, rainRegime: { status: "unavailable", label: "unknown", evidence: [] },
    mppCoverage: { status: "unavailable" }, reliefCentres: { status: "unavailable", items: [] },
    // Parity with the server payload: no-CORS or bake-only sources are honest stubs here.
    regionalFires: { status: "unavailable", points: [], cells: {} }, tide: { status: "unavailable" },
    apims: { status: "unavailable", stations: [], worst: null },
    nrebApi: { status: "unavailable", stations: [], kuching: null, worst: null },
    metWarnings: {
      status: "fallback",
      activeCount: 0,
      items: [],
      forecast: { label: "Warning status unavailable.", tone: "warn" },
      generatedAt: gen
    },
    demographics: CITY_DEMOGRAPHICS,
    operations: buildOperations({ weather, air, airport, news: enrichedNews, jurisdictions, padawanZoning, trends, fires, quakes }),
    floodForecast: {
      status: "fallback", station: "Sarawak River at Kuching", units: "m³/s",
      model: "unreachable",
      todayCms: null, peakCms: null, worstCaseCms: null,
      forecast: [],
    },
    mapScene: { hydroBands: defaultHydroBands },
    // Forecast and flood matrix are pipeline outputs. Without the payload there is none.
    forecast: { status: "absent", series: {}, stations: {} },
    floodMatrix: { status: "absent", rows: [] },
    alphaEarth: {
      status: "ready",
      image: "data/alphaearth/growth-padawan-2017-2024.png",
      bounds: { west: 110.269963, south: 1.390003, east: 110.40006, north: 1.482227 },
      years: { a: 2017, b: 2024 },
      timeline: [
        {
          image: "data/alphaearth/growth-padawan-2017-2020.png",
          bounds: { west: 110.269963, south: 1.390003, east: 110.40006, north: 1.482227 },
          years: { a: 2017, b: 2020 }
        },
        {
          image: "data/alphaearth/growth-padawan-2017-2024.png",
          bounds: { west: 110.269963, south: 1.390003, east: 110.40006, north: 1.482227 },
          years: { a: 2017, b: 2024 }
        }
      ]
    },
    impervious: {
      status: "ready",
      image: "data/alphaearth/impervious-2024.png",
      bounds: { west: 110.269963, south: 1.390003, east: 110.40006, north: 1.482227 },
      stats: { mean: 0.42, p50: 0.407, p75: 0.522, p90: 0.617, max: 0.867 }
    },
    cityReports: { status: "not-connected", count: 0, open: 0, resolved: 0, recent: [],
      note: "No citizen report feed is connected. MPP complaints go through Talikhidmat (talikhidmat.sarawak.gov.my)." },
    // MPP governance — sample stubs so the councillor + locality panels
    // render meaningfully even in pure client-fallback mode (no server, no snapshot).
    mppCouncillors: {
      status: "fallback", updatedAt: gen, term: "2025–2028",
      chairman: { title: "Cr.", name: "Tan Kai", phone: null, role: "Chairman", coverage: "All zones" },
      deputy: { title: "Cr.", name: "Mahmud Bin Dato Sri Haji Ibrahim", phone: null, role: "Deputy Chairman", coverage: "All zones" },
      contacts: "withheld",
      wards: [
        { code: "A", codeGroup: ["A"], label: "Ward 1", area: "Upper Padawan", councillorCount: 2,
          councillors: [{ title: "Cr.", name: "Mark Kellon anak Awo", phone: null }] },
        { code: "FG", codeGroup: ["F","G"], label: "Ward 4", area: "Kota Padawan, Kuap, Landeh & Batu 10-15 Kuching-Serian Road", councillorCount: 4,
          councillors: [{ title: "Cr.", name: "Lim Lian Kee", phone: null }] },
      ],
      totals: { wards: 10, councillors: 32 },
    },
    mppLocalities: {
      status: "fallback", updatedAt: gen, propertyUsage: "withheld",
      items: [
        { no: 1, code: "A001", name: "PANGKALAN EMPAT", letter: "A", wardCode: "A",
          constituency: { raw: "N.19 Mambong under P.198 Puncak Borneo",
            parsed: [{ stateCode: "N.19", stateName: "Mambong", parliamentCode: "P.198", parliamentName: "Puncak Borneo" }], compound: false },
          residential: null, commercial: null, industrial: null, exempted: null },
      ],
      totals: { localities: 525, residential: null, commercial: null, industrial: null, exempted: null, stateConstituencies: 9, parliamentConstituencies: 5 },
      breakdowns: { byWard: { A:20, B:16, D:17, FG:76, H:75, I:56, JL:101, K:84, M:42, NPQ:27, X:11 } },
    },
    // FloodDash-grade hydro stubs — replaced by DID iHYDRO on live/server tiers.
    infobanjir: {
      status: "reference",
      updatedAt: gen,
      source: "DID Sarawak iHYDRO (reference hold)",
      sourceUrl: "https://ihydro.sarawak.gov.my/",
      liveCount: 0,
      stationCount: 6,
      padawanLiveCount: 0,
      highestBand: "normal",
      highestBandLabel: "Normal",
      stations: [
        { id: "batu-kitang", name: "Batu Kitang Telemetry", focus: "padawan", council: "MPP", lat: 1.4524, lon: 110.2823, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 1.85, alert: 3.0, warning: 4.5, danger: 5.0 } , humanBrief: "Upstream canary for urban Kuching and the Padawan growth ring. When this gauge reads Alert, riverside kampungs along Batu Kitang are at doorstep risk." },
        { id: "batu-kawa", name: "Batu Kawa Bridge", focus: "padawan", council: "MPP", lat: 1.5087, lon: 110.2703, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 0.68, alert: 2.5, warning: 3.0, danger: 4.2 } , humanBrief: "Operational gauge for the Batu Kawa retention programme. Rising here means Taman Desa Wira and nearby kampungs are next." },
        { id: "desa-wira", name: "Desa Wira", focus: "padawan", council: "MPP", lat: 1.5104, lon: 110.3044, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 0.35, alert: 2.5, warning: 3.0, danger: 3.5 } , humanBrief: "Inside a hard-hit residential pocket of Padawan. A Warning here is already a street-level event." },
        { id: "siniawan", name: "Siniawan", focus: "padawan", council: "MPP", lat: 1.4466, lon: 110.2186, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 0.0, alert: 5.5, warning: 6.2, danger: 7.2 } , humanBrief: "Heritage town + weekend night market. A sudden rise during market hours is a crowd-safety incident." },
        { id: "kuala-maong", name: "Kuala Maong", focus: "metro", council: "MBKS", lat: 1.5422, lon: 110.3114, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 0.25, alert: 2.0, warning: 2.4, danger: 2.8 } , humanBrief: "Urban canary. At Alert, Jalan Song / Stutong junctions flood and southern Kuching gridlocks." },
        { id: "barrage", name: "Barrage", focus: "metro", council: "DBKU", lat: 1.576, lon: 110.4093, waterLevelM: null, band: "reference", bandLabel: "Reference", thresholds: { normal: 0.06, alert: 2.8, warning: 2.92, danger: 3.2 } , humanBrief: "Tidal gate for the urban reach. High reading here with upstream rain means the river cannot drain." },
      ],
      summary: "Client fallback — open live server or baked snapshot for DID iHYDRO gauges.",
    },
    floodAction: {
      status: "reference",
      updatedAt: gen,
      score: 20,
      band: "watch",
      verb: "Keep watching",
      verbBm: "Terus pantau",
      verbZh: "继续留意",
      tone: "muted",
      reason: "Holding pattern — open live DID iHYDRO for gauge-backed action.",
      drivers: ["Live hydro feed unavailable in client-only mode"],
      checklist: [
        "Check iHYDRO Padawan gauges: Batu Kitang, Batu Kawa, Desa Wira, Siniawan.",
        "Keep one mobile crew free for Penrissen / Kota Padawan ponding.",
      ],
      worstStation: null,
      padawanLive: 0,
      metroLive: 0,
      realityCheck: { verdict: "CALM", newsCount: 0, measuredBand: "reference", headlines: [] },
      shelters: [
        { id: "sk-beradek", name: "SK Beradek Permanent Disaster Relocation Centre (PPKB)", area: "Padawan", status: "under-construction", maps: "https://www.google.com/maps/search/?api=1&query=SK+Beradek+Padawan" },
      ],
      hotlines: [
        { id: "999", label: "Emergency", number: "999" },
        { id: "mpp", label: "Majlis Perbandaran Padawan", number: "082-615566", url: "https://mpp.sarawak.gov.my/" },
        { id: "ihydro", label: "DID Sarawak iHYDRO", number: null, url: "https://ihydro.sarawak.gov.my/" },
      ],
      source: "DID Sarawak iHYDRO",
      sourceUrl: "https://ihydro.sarawak.gov.my/",
      confidence: "Reference hold — live DID feed not loaded",
    },
    sources: [
      sourceRecord("mpp","MPP Council","official","Padawan data","https://mpp.sarawak.gov.my",gen),
      sourceRecord("mbks","MBKS","official","Kuching South","https://mbks.sarawak.gov.my",gen),
      sourceRecord("dbku","DBKU","official","Kuching North","https://dbku.sarawak.gov.my",gen),
      sourceRecord("weather","Open-Meteo",weather.status,"Weather + forecast","https://open-meteo.com",gen),
      sourceRecord("aqi","Open-Meteo AQI",air.status,"AQI, PM2.5, PM10","https://open-meteo.com",gen),
      sourceRecord("opensky","OpenSky",airport.status,"Live airspace KCH","https://opensky-network.org",gen),
      sourceRecord("usgs","USGS",quakes.status,"Regional seismic","https://earthquake.usgs.gov",gen),
      sourceRecord("exchange","ExchangeRate API",exchange.status,"FX rates","https://open.er-api.com",gen),
      sourceRecord("gov-stats","DOSM/CKAN","reference","Sarawak demographics + datasets","https://open.dosm.gov.my",gen),
      sourceRecord("met-warnings","MetMalaysia","reference","Official weather warnings","https://www.met.gov.my",gen),
    ],
  };
}

async function loadDashboardPayload() {
  const liveDashboardUrl = apiUrl("/api/dashboard");
  const staticDashboardUrl = apiUrl("/api/dashboard.json");
  const manifestUrl = apiUrl("/api/build-manifest.json");
  // On static hosting there is no live API; probing it 404s on every 60s
  // refresh. Go straight to the baked snapshot (tier 2).
  const liveAvailable = boardModeFromBoot() !== "pages-static";
  try {
    if (!liveAvailable) throw new Error("static host — no live API");
    const [payload, exchange] = await Promise.all([fetchJson(liveDashboardUrl, 8000), loadExchangeRates()]);
    return decoratePayload({
      ...payload,
      exchange,
      mapLayers: buildMapLayers(),
    }, { mode: "live-api" });
  } catch (liveError) {
    try {
      const [payload, manifest, exchange] = await Promise.all([
        fetchJson(staticDashboardUrl, 10000),
        fetchOptionalJson(manifestUrl, 5000),
        loadExchangeRates(),
      ]);
      return decoratePayload({
        ...payload,
        exchange,
        mapLayers: buildMapLayers(),
      }, { mode: "static-snapshot", manifest });
    } catch (snapshotError) {
      // A missed refresh is not a reason to throw away real readings. Keep the
      // last good board; every reading on it carries its own age.
      if (state.payload && state.payload.delivery?.mode !== "client-fallback") {
        console.warn("IOC refresh failed; keeping the last good readings.", snapshotError);
        return { ...state.payload, delivery: { ...state.payload.delivery, tone: "fallback",
          modeLabel: boardText("LAST READING KEPT", "BACAAN TERAKHIR DIKEKALKAN", "保留上次读数"),
          modeDetail: boardText("The latest refresh failed", "Kemas kini terakhir gagal", "最近一次刷新失败") } };
      }
      console.warn("IOC API + static snapshot unavailable, using client fallback payload.", liveError, snapshotError);
      return decoratePayload(await buildFallbackDashboard(), { mode: "client-fallback", error: snapshotError || liveError });
    }
  }
}

// --- Renderers ---
function sparkline(vals, tone = "neutral") {
  if (!Array.isArray(vals) || vals.length < 2) return "";
  const w=120,h=16,mn=Math.min(...vals),mx=Math.max(...vals),rng=Math.max(mx-mn,1);
  const pts=vals.map((v,i)=>`${(i/(vals.length-1))*w},${h-((v-mn)/rng)*h}`).join(" ");
  const c = tone==="critical"?"#d32f2f":tone==="warn"?"#ffaa00":"var(--cyan)";
  return `<svg viewBox="0 0 ${w} ${h}" class="sparkline" preserveAspectRatio="none"><polyline fill="none" stroke="${c}" stroke-width="2" points="${pts}"/></svg>`;
}

// Metric → source provenance map. Each entry: short source name + ttl/cadence
// hint. Surfaced on hover so a glance reveals "this number came from X, fresh
// to Y minutes". Reinforces honesty: every reading on the board is traceable.
const METRIC_SOURCES = {
  heat:        { src: "Open-Meteo",     fresh: "60 s",  link: "https://open-meteo.com/" },
  aqi:         { src: "Open-Meteo US AQI", fresh: "60 s", link: "https://open-meteo.com/en/docs/air-quality-api" },
  "waqi-aqi": { src: "WAQI · US AQI", fresh: "station mirror", link: "https://aqicn.org/" },
  pm25:        { src: "Open-Meteo AQI", fresh: "60 s",  link: "https://open-meteo.com/en/docs/air-quality-api" },
  'nreb-api':  { src: 'NREB Sarawak', fresh: 'official station', link: 'https://www.nreb.gov.my/' },
  rain6h:      { src: "Open-Meteo",     fresh: "60 s",  link: "https://open-meteo.com/" },
  airport:     { src: "OpenSky Network",fresh: "at last refresh",  link: "https://opensky-network.org/" },
  fires:       { src: "NASA FIRMS · NOAA-20 VIIRS", fresh: "24 h window", link: "https://firms.modaps.eosdis.nasa.gov/map/" },
  wards:       { src: "MPP zoning map", fresh: "static",link: "https://mpp.sarawak.gov.my/" },
  area:        { src: "MPP / MBKS / DBKU profiles", fresh: "static" },
  "padawan-share":{ src: "MPP profile", fresh: "static" },
  properties:  { src: "MPP / DBKU disclosed counts", fresh: "static" },
  population:  { src: "DOSM census",    fresh: "static",link: "https://open.dosm.gov.my/" },
  headlines:   { src: "Google News + UKAS / TVS / MPP / MBKS / DBKU", fresh: "15 min" },
  trends:      { src: "Google Trends MY",fresh: "30 min",link: "https://trends.google.com/" },
  "flood-watch":{src: "MET Malaysia",   fresh: "15 min",link: "https://api.data.gov.my/weather/warning/" },
};

// The literal "60 s" is the local loader's cadence, and it sat next to a Pages
// snapshot that the 4 h bake can leave hours old — a number claiming a freshness
// it did not have. Say what is true instead: how old the observation actually
// is, and which tier produced it. A reading with no usable timestamp falls back
// to the declared cadence rather than inventing an age.
//
// Only cards genuinely derived from climate may borrow the climate reading's
// age. Everything else — airport, wards, census, headlines — keeps its declared
// cadence; captioning those with the weather's timestamp is a fresh wrong
// provenance, the same defect as the literal it replaces.
// Contexts arrive in English from the bake; the ones on the top strip are
// rebuilt here from the payload in the reader's language.
function metricContext(m) {
  const p = state.payload || {}, c = p.climate || {};
  if (m.id === "rain6h" && c.weather?.daily?.rainTotalMm != null) { const v = c.weather.daily.rainTotalMm; return boardText(`${v} mm expected today`, `${v} mm dijangka hari ini`, `今日预计 ${v} 毫米`); }
  if (m.id === "airport" && p.airport?.status === "live") { const a = p.airport.movements, at = formatBadgeStamp(p.airport.updatedAt); return boardText(`${a.arrivals} in, ${a.departures} out · ${at}`, `${a.arrivals} tiba, ${a.departures} berlepas · ${at}`, `到达 ${a.arrivals}，离港 ${a.departures} · ${at}`); }
  if (m.id === "nreb-api" && p.nrebApi?.takenAt) return `NREB · ${compactNrebObservation(p.nrebApi.takenAt, state.lang)}`;
  if (m.value == null && ["aqi", "waqi-aqi"].includes(m.id)) return boardText("Current air reading unavailable", "Bacaan udara semasa tiada", "暂无当前空气质量读数");
  if (m.id === "heat") return phrase(c.weather?.current?.weatherLabel || "No reading received");
  return m.context;
}
function renderMetrics(metrics) {
  const assessment = warningHealth(state.payload?.metWarnings);
  metrics = metrics.map(m => m.id === "flood-watch"
    ? { ...m, value: assessment.activeCount, unit: "", tone: assessment.uncertain || assessment.activeCount > 0 ? "warn" : "neutral", context: metSummary(assessment) }
    : m);
  metrics = metrics.map(m => ({ ...m, context: metricContext(m) }));
  state.lastMetrics = metrics;
  $("metricBand").innerHTML = metrics.slice(0,12).map(m => {
    const prov = METRIC_SOURCES[m.id];
    const nreb = m.id === 'nreb-api' ? nrebFreshness(state.payload?.nrebApi, Date.now(), state.lang) : null;
    const fresh = m.id === "flood-watch"
      ? (state.payload?.metWarnings?.updatedAt ? formatBadgeStamp(state.payload.metWarnings.updatedAt) : "—")
      : nreb?.label || (prov ? metricFreshness(state.payload, m.id, prov.fresh) : "");
    const provHtml = prov
      ? `<div class="metric-source"><span class="src-name" title="${escapeHtml(prov.src)}">${escapeHtml(prov.src)}</span><span class="src-fresh" title="${escapeHtml(nreb?.title || fresh)}">${escapeHtml(fresh)}</span></div>`
      : "";
    return `
    <article class="metric-card" data-tone="${m.tone||'neutral'}" data-metric-id="${m.id}">
      <div class="metric-heading"><div class="metric-label" title="${escapeHtml(tOr(`m_${m.id}`, m.label))}">${escapeHtml(tOr(`m_${m.id}`, m.label))}</div>
      <button type="button" class="metric-evidence-open" data-evidence-metric="${escapeHtml(m.id)}" aria-label="${escapeHtml(evidenceText('why', state.lang) + ' ' + tOr(`m_${m.id}`, m.label))}">?</button></div>
      <div class="metric-value">${m.value == null ? "—" : num(m.value,m.value%1===0?0:1)}<span class="metric-unit">${m.value == null ? "" : m.unit||''}</span></div>
      <div class="metric-context" title="${escapeHtml(m.context||'')}">${escapeHtml(m.context||'')}</div>
      <div class="sparkline-shell">${m.history?sparkline(m.history,m.tone):''}</div>
      ${provHtml}
    </article>`;
  }).join("");
  $('metricBand').querySelectorAll('[data-evidence-metric]').forEach(button => button.addEventListener('click', () => {
    const m = state.lastMetrics?.find(x => x.id === button.dataset.evidenceMetric);
    if (!m) return;
    const prov = METRIC_SOURCES[m.id];
    const context = m.id === 'nreb-api' && state.payload?.nrebApi?.takenAt ? String(m.context || '').replace(' · ' + state.payload.nrebApi.takenAt, '') : m.context || '';
    openEvidenceDialog(tOr(`m_${m.id}`, m.label), `<p><strong>${m.value == null ? '—' : escapeHtml(num(m.value))} ${escapeHtml(m.unit || '')}</strong></p><p>${escapeHtml(context)}</p>
      <p>${escapeHtml(prov?.src || evidenceText('unknown', state.lang))}${m.id === 'nreb-api' ? '' : ' · ' + escapeHtml(metricFreshness(state.payload, m.id, prov?.fresh || '—'))}</p>
      ${m.id === 'nreb-api' ? `<p>${escapeHtml(evidenceText('observation', state.lang))}: ${escapeHtml(state.payload?.nrebApi?.takenAt || '—')} MYT</p><p>${escapeHtml(evidenceText('retrieved', state.lang))}: ${escapeHtml(state.payload?.nrebApi?.fetchedAt || '—')}</p>` : ''}
      <p>${escapeHtml(evidenceText('verify', state.lang))}</p>
      ${['heat','rain6h','aqi','pm25'].includes(m.id) ? `<p>${escapeHtml(evidenceText('modelLimit', state.lang))}</p>` : ''}
      ${prov?.link ? `<a href="${m.id === "flood-watch" ? escapeHtml(metBulletinUrl(state.payload?.metWarnings)) : safeUrl(prov.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(evidenceText('source', state.lang))} ↗︎</a>` : ''}`);
  }));
}

function highlightCatchment(station, bandColor, { frame = true } = {}) {
  if (!state.map || !window.L) return;
  // Clear any prior highlight.
  if (state.catchmentHighlightLayers?.length) {
    state.catchmentHighlightLayers.forEach(l => state.map.removeLayer(l));
  }
  state.catchmentHighlightLayers = [];

  const segIds = station.catchment?.segmentIds;
  if (!segIds || segIds.length === 0) {
    // No catchment available — flash the station marker area only.
    const flash = window.L.circleMarker([station.lat, station.lon], {
      radius: 22, fillColor: bandColor, fillOpacity: 0.15, color: bandColor, weight: 2, opacity: 0.6,
    }).addTo(state.map);
    state.catchmentHighlightLayers.push(flash);
    setTimeout(() => { state.map.removeLayer(flash); }, 2400);
    return;
  }
  const index = state.drainageFeatureIndex;
  if (!index || index.size === 0) {
    console.warn("Catchment requested but drainage layer not loaded; toggle the Drainage layer first.");
    return;
  }

  // Render highlight polylines on a dedicated overlay (above the drainage geoJSON).
  segIds.forEach((id) => {
    const lyr = index.get(id) || index.get(String(id)) || index.get(Number(id));
    if (!lyr) return;
    const latlngs = lyr.getLatLngs?.();
    if (!latlngs) return;
    // Halo (wider, soft).
    const halo = window.L.polyline(latlngs, {
      color: bandColor, weight: 8, opacity: 0.18, lineCap: "round",
    }).addTo(state.map);
    // Core (sharp).
    const core = window.L.polyline(latlngs, {
      color: bandColor, weight: 3.2, opacity: 0.95, lineCap: "round",
    }).addTo(state.map);
    state.catchmentHighlightLayers.push(halo, core);
  });

  // Frame the catchment.
  if (frame && state.catchmentHighlightLayers.length > 0) {
    const featureGroup = window.L.featureGroup(state.catchmentHighlightLayers);
    try { state.map.fitBounds(featureGroup.getBounds().pad(0.15), { maxZoom: 14 }); } catch (e) { /* ignore */ }
  }
}

function deriveConnectedWaterPath(station) {
  if (!state.drainageNetwork) return null;
  return connectedWaterways(station, state.drainageNetwork, { fetchedAt: state.drainageFetchedAt });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openWaterPath(station, bandColor) {
  if (!station) return;
  state.researchSelection = { kind: 'gauge', id: station.id };
  const selection = state.researchSelection;
  renderCatchmentStory({ ...station, catchment: { status: "loading" } });
  if (!state.drainageFeatures?.length) {
    const drainage = URBAN_LAYERS.find((layer) => layer.id === "drainage");
    const toggle = document.querySelector("#urbanLayerToggle button[data-id='drainage']");
    if (drainage && !drainage.active && toggle) toggle.click();
    for (let attempt = 0; attempt < 60 && !state.drainageFeatures?.length; attempt++) await wait(150);
  }
  if (state.researchSelection !== selection) return;
  const path = deriveConnectedWaterPath(station);
  const pathStation = path ? { ...station, catchment: path } : station;
  state.activeStation = pathStation.id;
  state.activeWaterPath = pathStation.catchment || null;
  renderCatchmentStory(pathStation);
  highlightCatchment(pathStation, bandColor);
}

const TOUCH_SCROLLS_PAGE = matchMedia("(pointer: coarse) and (max-width: 1040px)").matches;
// Large screens: reading.css sets --ui. The map surface stays at true scale, so its dots
// grow here and it opens one step closer.
const UI = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 1;
const BIG = UI >= 1.75 ? 1 : 0;
window.L?.CircleMarker.addInitHook(function () { this._radius *= UI; });
function renderMap(payload) {
  if (!window.L) return;
  const mc = $("mapCanvas");
  if (!mc) return;
  if (!state.map) {
    state.map = window.L.map(mc, {
      // Attribution on: OSM, Esri and RainViewer all require a visible credit.
      zoomControl: false, attributionControl: true, fadeAnimation: false,
      zoomSnap: 0.25, // so the wards fill the frame
      // preferCanvas: draw vectors on a single <canvas> instead of one SVG element
      // per feature. On large GeoJSON layers (transit 1MB, drainage 600KB) this
      // eliminates the zoom/pan stutter that was caused by the browser repainting
      // thousands of individual SVG path nodes on every frame.
      preferCanvas: true,
      maxBounds: SITE.mapMaxBounds, maxBoundsViscosity: 1.0,
      minZoom: SITE.minZoom, maxZoom: SITE.maxZoom,
      // One finger scrolls the page, two fingers move the map: on a phone the map
      // fills the screen and used to trap the thumb.
      dragging: !TOUCH_SCROLLS_PAGE,
      worldCopyJump: false, // §11.9 — no world-copy tile repetition
    });
    if ($("terrainControls")) state.terrain = mountTerrain({ map: state.map, leaflet: window.L, root: $("terrainControls"),
      getLanguage: () => state.lang, getDimension: () => state.dimension });
    state.boundaryLayerGroup = window.L.layerGroup().addTo(state.map);
    state.markerLayerGroup = window.L.layerGroup().addTo(state.map);
    state.labelLayerGroup = window.L.layerGroup().addTo(state.map);
    // Baked snapshots still mark the Esri dark canvas as the default. That canvas
    // plus the old brightness crush rendered as a black field. Satellite is the
    // picture of the city; Dark stays a toggle.
    const layers = (payload.mapLayers || buildMapLayers()).map(l => ({ ...l, active: l.id === "imagery" }));
    state.activeLayerId = "imagery";
    layers.forEach(l => {
      const tl = window.L.tileLayer(esriHosts(l.url), { subdomains: ESRI_HOSTS, maxZoom: l.maxZoom || 18, attribution: l.attribution || (l.id === "street" ? "&copy; OpenStreetMap contributors" : "Tiles &copy; Esri") });
      state.tileLayers.set(l.id, tl);
      if (l.active) tl.addTo(state.map);
    });
    renderLayerToggle(layers);
    mapUnderlay();
    renderUrbanLayerToggle();
    for (const id of ["drainage", "mpp_wards"]) {
      const btn = document.querySelector(`#urbanLayerToggle button[data-id="${id}"]`);
      if (btn && !btn.classList.contains("active")) btn.click();
    }
    loadWardFeatures();
    // Hills on the flat map, once the readings are on screen.
    (window.requestIdleCallback || setTimeout)(() => loadGround().then(g => g && mountRelief(state.map, window.L, g)));

    if (window.ResizeObserver) {
      state.mapResizeObserver = new ResizeObserver(() => queueMapResize());
      state.mapResizeObserver.observe(mc);
      if (mc.parentElement) state.mapResizeObserver.observe(mc.parentElement);
    }
  }

  state.boundaryLayerGroup.clearLayers();
  state.labelLayerGroup.clearLayers();
  state.markerLayerGroup.clearLayers();

  // Scope filter: Padawan shows only MPP boundary + its hydro stations;
  // Greater Kuching shows all 3 councils + all iHYDRO stations.
  const visibleJurisdictions = isPadawanScope()
    ? payload.jurisdictions.items.filter(j => j.id === "mpp")
    : payload.jurisdictions.items;

  visibleJurisdictions.forEach(item => {
    item.polygons.forEach(ring => {
      window.L.polygon(ring.map(p=>[p[1],p[0]]), { color:item.accent, weight:2.5, dashArray:"8 5", fillOpacity:0.08, fillColor:item.accent } /* dashed: hand-drawn, not a surveyed boundary */).addTo(state.boundaryLayerGroup);
    });
    const lat = item.polygons[0].reduce((s,p)=>s+p[1],0)/item.polygons[0].length;
    const lon = item.polygons[0].reduce((s,p)=>s+p[0],0)/item.polygons[0].length;
    if (isValidKuchingCoord(lat, lon)) {
      window.L.marker([lat,lon], { icon:window.L.divIcon({ className:"municipal-label", html:`<span>${escapeHtml(item.code)}</span>` }), interactive:false, keyboard:false }).addTo(state.labelLayerGroup);
    }
  });

  if (payload.jurisdictions.river) {
    window.L.polyline(payload.jurisdictions.river.map(p=>[p[1],p[0]]), { color:"#7ec8ff", weight:3.5, opacity:0.95 }).addTo(state.boundaryLayerGroup);
  }

  // One marker colour: category lives in the tooltip, not in ten hues.
  const catColors = {};
  (payload.jurisdictions.localMarkers||[]).forEach(m => {
    if (!isValidKuchingCoord(m.lat, m.lon)) return;
    window.L.circleMarker([m.lat,m.lon], { radius:5, fillColor:catColors[m.category]||"#ffffff", fillOpacity:0.9, color:"#1f4e79", weight:1, opacity:0.6 }).bindTooltip(m.name, { permanent:false, className:"marker-tooltip" }).addTo(state.markerLayerGroup);
  });

  // Airport flights on map
  if (payload.airport?.liveFlights) {
    payload.airport.liveFlights.forEach(f => {
      if (!isValidSarawakCoord(f.latitude, f.longitude, { allowBorneo: true })) return;
      const color = f.type === "arrival" ? "#7fcfa6" : f.type === "departure" ? "#ffaa00" : "#00f3ff";
      window.L.circleMarker([f.latitude, f.longitude], { radius: 3, fillColor: color, fillOpacity: 1, color, weight: 1 })
        .bindTooltip(`${escapeHtml(f.callsign)} | ${escapeHtml(f.type)} | ${escapeHtml(f.distanceKm)}km`, { className: "marker-tooltip" })
        .addTo(state.markerLayerGroup);
    });
  }

  // Hydrology stations (DID Sarawak iHYDRO): band-coloured circles + tooltips.
  // Click → highlight catchment (BFS-walked drainage segments) in band colour.
  const hydroBandColors = BAND_COLORS;
  // Stash for the hydro card click handler.
  state.hydroStationsByName = new Map();
  // Reset any previously highlighted catchment.
  if (state.catchmentHighlightLayers) {
    state.catchmentHighlightLayers.forEach(l => state.map.removeLayer(l));
  }
  state.catchmentHighlightLayers = [];

  // Scope filter: Padawan = MPP-side stations only; Greater Kuching = all
  // (the same station objects carry a `focus` flag — `padawan` or `metro` —
  // set in buildMapScene() / loadInfobanjir().)
  const allHydroStations = payload.mapScene?.hydroStations || payload.infobanjir?.stations || [];
  const hydroStations = isPadawanScope()
    // A river over its alert line is on the map in every scope: the headline may name it.
    ? allHydroStations.filter(s => s.focus === "padawan" || s.council === "MPP" || ["alert", "warning", "danger"].includes(s.band))
    : allHydroStations;
  state.pulseMarkerEls = new Map();
  hydroStations.forEach(s => {
    if (!isValidSarawakCoord(s.lat, s.lon)) return;
    state.hydroStationsByName.set(s.id, s);
    const color = hydroBandColors[s.band] || "#8aa2c8";
    const isLive = s.waterLevelM != null;
    const hasCatchment = s.catchment?.status === "snapped";
    const radius = s.band === "danger" ? 7 : s.band === "warning" ? 6 : s.band === "alert" ? 5 : isLive ? 5 : 4;
    // Pulse-ring overlay — period coded to freshness (faster = newer data).
    // Keep rings small so the basemap stays readable (Lopburi quiet-cartography).
    const period = isLive
      ? freshnessPeriodSeconds(s.observedAt || payload?.infobanjir?.updatedAt)
      : 9;
    const pulseHtml = `<div class="pulse-marker" data-station="${s.id}" style="--pulse-period:${period}s;color:${color};opacity:${isLive ? 0.9 : 0.45}"></div>`;
    const pulseIcon = window.L.divIcon({ className: "", html: pulseHtml, iconSize: [5, 5], iconAnchor: [2.5, 2.5] });
    const pulse = window.L.marker([s.lat, s.lon], { icon: pulseIcon, interactive: false, keyboard: false, zIndexOffset: -100 }).addTo(state.markerLayerGroup);
    state.pulseMarkerEls.set(s.id, { lat: s.lat, lon: s.lon, marker: pulse });
    const catchmentLine = hasCatchment
      ? `<br><span style="color:${color}">Connected reach: ${s.catchment.segmentCount} seg · ${s.catchment.totalLengthKm} km · snap ${s.catchment.snapDistanceKm} km</span><br><em>Click for water-path context</em>`
      : s.catchment?.status === "cold"
        ? "<br><em>Click for connected water-path context</em>"
        : s.catchment?.status === "unsnapped"
          ? "<br><em>No waterway within 2 km</em>"
          : "";
    const gauge = window.L.circleMarker([s.lat, s.lon], {
      radius,
      fillColor: color,
      fillOpacity: isLive ? 0.95 : 0.55,
      color: "#fff",
      weight: 1.5,
      opacity: 0.9,
      className: hasCatchment ? "hydro-marker hydro-has-catchment" : "hydro-marker",
    })
      .bindTooltip(
        `<strong>${escapeHtml(s.name)}</strong><br>${escapeHtml(s.basin || "Sarawak basin")} · ${escapeHtml(s.council || "")}<br>` +
        `Level: <strong>${s.waterLevelM != null ? s.waterLevelM + " m" : "no live reading"}</strong>` +
        ` · ${escapeHtml(s.bandLabel || s.band || "—")}` +
        (s.thresholds?.alert != null
          ? `<br>Alert starts at ${s.thresholds.alert} m`
          : "") +
        (s.humanBrief ? `<br><em style="opacity:.9">${escapeHtml(s.humanBrief)}</em>` : "") +
        catchmentLine,
        { className: "marker-tooltip", direction: "top" },
      )
      // Click a gauge → load the public drainage geometry if needed, then
      // highlight its connected reach and open the analytical brief.
      .on("click", () => { openWaterPath(s, color); })
      .addTo(state.markerLayerGroup);
    // Warning and Danger are named on the map itself, not only on hover.
    if (isLive && !s.kept && !observationHealth(s).uncertain && (s.band === "warning" || s.band === "danger")) {
      window.L.marker([s.lat, s.lon], { interactive: false, keyboard: false, zIndexOffset: 500,
        icon: window.L.divIcon({ className: "gauge-label", iconSize: [0, 0], html: `<span data-band="${s.band}" data-side="${s.lon > 110.32 ? "left" : "right"}">${escapeHtml(s.name)} <b>${s.waterLevelM} m</b></span>` }) })
        .addTo(state.labelLayerGroup);
    }
  });
  // Apims ground stations: square-ish markers via different radius/weight to distinguish.
  const apimsStations = payload.apims?.stations || [];
  apimsStations.forEach(s => {
    if (!isValidSarawakCoord(s.lat, s.lon) || s.status !== "live") return;
    const reading = hazeState({ apims: { ...payload.apims, worst: s } }, Date.now());
    if (!reading) return;
    const a = hazeEvidence(reading, state.lang);
    window.L.circleMarker([s.lat, s.lon], {
      radius: 6,
      fillColor: reading.band.color,
      fillOpacity: 0.85,
      color: "#fff",
      weight: 2,
      opacity: 0.95,
      dashArray: "2 2",
    })
      .bindTooltip(
        `<strong>WAQI · ${escapeHtml(s.stationName)}</strong><br>US AQI ${reading.api} · ${escapeHtml(a.label)}<br>${escapeHtml(reading.takenAt)}<br>Dominant: ${escapeHtml(s.dominant || "—")}`,
        { className: "marker-tooltip", direction: "top" },
      )
      .addTo(state.markerLayerGroup);
  });

  // Citizen Reports — ground-truth complaint markers. Red=high, amber=medium, green=resolved.
  // Pins only from a live feed — never demo or placeholder rows.
  const crReports = payload.cityReports?.status === "live" ? (payload.cityReports.recent || []) : [];
  const crColors = { high: "#d32f2f", medium: "#f59e0b", low: "#7fcfa6", completed: "#8aa2c8" };
  crReports.forEach((r) => {
    if (!isValidSarawakCoord(r.lat, r.lon)) return;
    const color = r.status === "completed" ? crColors.completed : (crColors[r.urgency] || crColors.medium);
    window.L.circleMarker([r.lat, r.lon], {
      radius: r.urgency === "high" ? 8 : 7,
      fillColor: color,
      fillOpacity: 0.9,
      color: "#000",
      weight: 1.5,
      opacity: 0.8,
      className: r.urgency === "high" ? "cr-pulse-high" : ""
    })
      .bindTooltip(
        `<strong>${escapeHtml(r.problem_type)}</strong><br>${escapeHtml(r.location_text || "—")}<br>Urgency: ${escapeHtml(String(r.urgency || "").toUpperCase())} · ${escapeHtml(String(r.status || "").replace("_"," ").toUpperCase())}<br><em>${escapeHtml(r.ticket)}</em>`,
        { className: "marker-tooltip cr-tooltip", direction: "top" },
      )
      .addTo(state.markerLayerGroup);
  });

  // JKM open relief centres (PPS) — official, with coordinates. Empty = none open.
  (payload.reliefCentres?.status === "live" ? payload.reliefCentres.items || [] : []).forEach((c) => {
    if (!isValidSarawakCoord(c.lat, c.lon)) return;
    window.L.circleMarker([c.lat, c.lon], { radius: 8, fillColor: "#1f4e79", fillOpacity: 0.95, color: "#ffffff", weight: 2 })
      .bindTooltip(`<strong>${escapeHtml(c.name)}</strong><br>JKM PPS · ${escapeHtml(c.district)} · ${escapeHtml(c.disaster || "")}<br>${c.evacuees} evacuees${c.capacity ? ` / capacity ${c.capacity}` : ""}`, { className: "marker-tooltip", direction: "top" })
      .addTo(state.markerLayerGroup);
  });

  renderMyPins();

  // Coordinate HUD — lat/lng overlay with one-tap copy for field ops.
  // Created once per map init; click snaps the coord, COPY button writes to clipboard.
  const mapFrame = mc.closest('.map-frame');
  if (mapFrame && !mapFrame.querySelector('.map-coord-hud')) {
    const hud = document.createElement('div');
    hud.className = 'map-coord-hud';
    hud.innerHTML = `
      <span class="coord-label">LAT / LNG</span>
      <span class="coord-value" id="coordValue">—</span>
      <button class="coord-copy" id="coordCopy">${escapeHtml(boardText("Copy", "Salin", "复制"))}</button>
      <button class="coord-copy coord-report" id="coordReport" title="Prepare a Talikhidmat report for this spot">${escapeHtml(boardText("Report", "Lapor", "报告"))}</button>`;
    mapFrame.appendChild(hud);

    let lastCoord = null;

    state.map.on('mousemove', (e) => {
      const { lat, lng } = e.latlng;
      lastCoord = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      hud.querySelector('#coordValue').textContent = lastCoord;
      hud.classList.add('is-active');
    });

    state.map.on('mouseout', () => {
      if (!hud.classList.contains('is-snapped')) hud.classList.remove('is-active');
    });

    // Click / touch: snap the coordinate and keep the HUD visible.
    state.map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      lastCoord = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      hud.querySelector('#coordValue').textContent = lastCoord;
      hud.classList.add('is-active', 'is-snapped');
      hud.classList.remove('is-copied');
    });

    hud.querySelector('#coordReport').addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!lastCoord) return;
      const [la, lo] = lastCoord.split(",").map(Number);
      openSpotReport(la, lo);
    });

    hud.querySelector('#coordCopy').addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!lastCoord) return;
      const flash = () => {
        const btn = hud.querySelector('#coordCopy');
        btn.textContent = boardText("Copied", "Disalin", "已复制");
        hud.classList.add('is-copied');
        setTimeout(() => {
          btn.textContent = boardText("Copy", "Salin", "复制");
          hud.classList.remove('is-copied');
        }, 1600);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(lastCoord).then(flash).catch(flash);
      } else {
        // Fallback for non-HTTPS or older browsers.
        const ta = document.createElement('textarea');
        ta.value = lastCoord;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) { /* best effort */ }
        document.body.removeChild(ta);
        flash();
      }
    });
  }

  if (!state.hasInitialMapFit) fitInitialView();

  queueMapResize();
}

const mapUnderlay = () => { state.map.getContainer().style.setProperty("background", UNDERLAY[state.activeLayerId], "important"); };
function renderLayerToggle(layers) {
  const el = $("layerToggle");
  el.innerHTML = layers.map(l=>`<button data-id="${l.id}" class="${l.id === state.activeLayerId ? 'active' : ''}">${escapeHtml(phrase(l.label))}</button>`).join("");
    el.querySelectorAll("button").forEach(btn=>btn.addEventListener("click",()=>{
    state.tileLayers.forEach((tl,id)=>{ if(id===btn.dataset.id){if(!state.map.hasLayer(tl))tl.addTo(state.map);}else{state.map.removeLayer(tl);} });
    el.querySelectorAll("button").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    state.activeLayerId = btn.dataset.id;
    mapUnderlay();
    setCesiumBase();
    const tp = document.querySelector(".leaflet-tile-pane");
    if (tp) tp.style.filter = "";
    queueMapResize();
  }));
}

// Base key (councils, river, gauge bands) is always shown; active GIS layers
// add their own entries after it instead of replacing it.
function baseLegendHTML() {
  const payload = state.payload;
  const items = payload?.jurisdictions?.items || [];
  const jurs = isPadawanScope() ? items.filter(j => j.id === "mpp") : items;
  const hydro = (payload?.mapScene?.hydroBands || []).filter(b => b.id !== "reference");
  const dot = (color, label) => `<span class="legend-item"><span class="legend-dot" style="background:${color}"></span>${escapeHtml(label)}</span>`;
  const approx = boardText("approximate outline", "garis anggaran", "大致轮廓");
  return jurs.map(j => dot(j.accent, `${j.code} (${approx})`)).join("") + dot("#7ec8ff", boardText("River", "Sungai", "河流"))
    + hydro.map(b => dot(BAND_COLORS[b.id] || b.color, t("gauge" + cap(b.id)))).join("") + dot("#ffffff", boardText("Places", "Tempat", "地点"));
}

function renderGisLegend(activeLayerIds) {
  const el = $("mapLegend");
  if (!el) return;

  if (!activeLayerIds || activeLayerIds.length === 0) {
    el.innerHTML = baseLegendHTML();
    return;
  }

  const legendMap = {
    drainage: [
      { label: t("drainage"), color: "#a9cfee" },
    ],
    mpp_wards: [
      { label: boardText("MPP wards (approximate)", "Wad MPP (anggaran)", "MPP 选区（大致）"), color: "#ffffff", line: true },
    ],
    transit: [
      { label: "Transit", color: "#fbbf24" },
    ],
    land_use: [
      { label: "Commercial", color: "#ffcc00" },
      { label: "Residential", color: "#44ff44" },
      { label: "Institutional", color: "#aa44ff" },
    ],
    flood_risk: [
      { label: "High Risk", color: "#ff4444" },
      { label: "Moderate", color: "#ff8800" },
      { label: "Alert", color: "#ffaa00" },
    ]
  };

  let html = baseLegendHTML();
  activeLayerIds.forEach(id => {
    const items = legendMap[id] || [];
    html += items.map(i => `<span class="legend-item"><span class="legend-dot${i.line ? " legend-line" : ""}" style="background:${i.color}"></span>${i.label}</span>`).join("");
  });
  el.innerHTML = html;
}


// Live weather tiles. RainViewer: newest past frame from its index (10-min
// cadence, native zoom ≤7, credit required). GIBS Himawari-9 Band 13 IR:
// "default" time = latest slot, native zoom ≤6.
async function toggleWeatherTiles(layer, btn) {
  const existing = state.urbanLayerGroups.get(layer.id);
  if (!layer.active) { if (existing) state.map.removeLayer(existing); return; }
  try {
    let tl;
    if (layer.id === "rain_radar") {
      const idx = await fetch("https://api.rainviewer.com/public/weather-maps.json").then(r => r.json());
      const frame = idx?.radar?.past?.at(-1);
      if (!frame?.path) throw new Error("no radar frame");
      tl = window.L.tileLayer(`${idx.host || "https://tilecache.rainviewer.com"}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
        opacity: 0.7, maxNativeZoom: 7, maxZoom: 18, zIndex: 450,
        attribution: `Weather data by <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a> · ${new Date(frame.time * 1000).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuching", hour: "2-digit", minute: "2-digit" })} MYT`,
      });
    } else {
      tl = window.L.tileLayer("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/Himawari_AHI_Band13_Clean_Infrared/default/default/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png", {
        opacity: 0.6, maxNativeZoom: 6, maxZoom: 18, zIndex: 440,
        attribution: 'Himawari-9 AHI Band 13 via <a href="https://www.earthdata.nasa.gov/gibs" target="_blank" rel="noopener">NASA GIBS</a> · ~40 min behind',
      });
    }
    if (existing) state.map.removeLayer(existing);
    state.urbanLayerGroups.set(layer.id, tl);
    tl.addTo(state.map);
  } catch (err) {
    console.warn("weather tiles unavailable", layer.id, err);
    layer.active = false;
    btn.classList.remove("active");
    btn.title = "Unavailable right now — try again later";
  }
}

function renderUrbanLayerToggle() {
  const el = $("watchpointList");
  if (!el) return;
  let container = $("urbanLayerToggle");
  if (!container) {
    container = document.createElement("div");
    container.id = "urbanLayerToggle";
    container.className = "segmented-control urban-toggle";
    document.querySelector(".map-controls").appendChild(container);
  }

  container.innerHTML = URBAN_LAYERS.map(l => `<button data-id="${l.id}" class="${l.active ? "active" : ""}">${escapeHtml(LAYER_NAMES[state.lang]?.[l.id] || l.label)}</button>`).join("");
  
  container.querySelectorAll("button").forEach(btn => btn.addEventListener("click", async () => {
    const layer = URBAN_LAYERS.find(l => l.id === btn.dataset.id);
    if (!layer) return;
    if (layer.id === "flood_zones") {
      btn.disabled = true;
      try {
        await loadFloodZoneFeatures();
        const records = state.floodZoneFeatures || [];
        openEvidenceDialog(t("flood_zones"), `<p>${escapeHtml(boardText("Historical reports by place. Flood boundaries are unavailable.", "Laporan sejarah mengikut tempat. Sempadan banjir tidak tersedia.", "按地点查看历史报告。暂无可核实的洪水范围。"))}</p>
          ${records.length ? `<ul>${records.map(({ properties: p = {} }) => `<li><strong>${escapeHtml(p.name || "—")}</strong><p lang="en">${escapeHtml(p.description || "")}</p><small>${escapeHtml(p.sourceNote || "")}</small></li>`).join("")}</ul>` : `<p>${escapeHtml(evidenceText("unknown", state.lang))}</p>`}`);
      } finally {
        btn.disabled = false;
      }
      return;
    }
    if (layer.id === "flood_risk") {
      openEvidenceDialog(t("floodRisk"), `${waterEvidenceHtml(state.payload)}
        <p>${escapeHtml(boardText("Gauge readings describe conditions at each station. Flood extent is unavailable.", "Bacaan tolok menunjukkan keadaan di setiap stesen. Keluasan banjir tidak tersedia.", "水位读数反映各测站的情况。暂无洪水范围。"))}</p>`);
      return;
    }

    layer.active = !layer.active;
    btn.classList.toggle("active", layer.active);

    if (layer.type === "tile") { await toggleWeatherTiles(layer, btn); return; }
    if (layer.type === "haze") { state.hazeUserChoice = true; await toggleHazeNow(layer, btn); return; }
    if (layer.type === "fires" || layer.type === "airpath") { await toggleHazeLayer(layer, btn); return; }

    // AlphaEarth raster overlays — route by layer id.
    if (layer.type === "image") {
      if (layer.id === "impervious") toggleImperviousOverlay(layer.active, btn);
      else toggleAlphaEarthOverlay(layer.active, btn);
      return;
    }

    if (!layer.active) {
      const existing = state.urbanLayerGroups.get(layer.id);
      if (existing && state.map.hasLayer(existing)) state.map.removeLayer(existing);
      const activeIds = URBAN_LAYERS.filter(l => l.active).map(l => l.id);
      renderGisLegend(activeIds);
      return;
    }

    // Cached: re-attach without refetch.
    if (state.urbanLayerGroups.has(layer.id)) {
      state.urbanLayerGroups.get(layer.id).addTo(state.map);
      const activeIds = URBAN_LAYERS.filter(l => l.active).map(l => l.id);
      renderGisLegend(activeIds);
      return;
    }

    // Fresh load: fetch GeoJSON, style by feature kind, attach to map.
    const originalLabel = btn.textContent;
    btn.textContent = "…";
    btn.disabled = true;
    try {
      const fc = await fetchLayer(layer.id);
      if (!fc) throw new Error("layer fetch failed");
      const features = fc.features || [];
      if (features.length === 0) {
        btn.textContent = originalLabel + " (0)";
        btn.classList.add("layer-empty");
        return;
      }

      // Drainage: blue, weight by waterway rank (river > canal > stream > drain > ditch).
      // Transit: amber, weight by highway rank (motorway > trunk > primary > secondary).
      const styleFor = (props) => {
        if (layer.id === "drainage") {
          const rank = props.rank || 0;
          return {
            // One colour; rank reads through line weight alone.
            color: "#a9cfee",
            weight: rank >= 4 ? 2 : rank >= 3 ? 1.4 : rank >= 2 ? 1 : 0.7,
            opacity: 0.75,
            dashArray: props.intermittent ? "4 4" : null,
          };
        }
        if (layer.id === "transit") {
          const rank = props.rank || 0;
          return {
            color: rank >= 5 ? "#d32f2f" : rank >= 4 ? "#ef6c00" : rank >= 3 ? "#f2b705" : "#fbbf24",
            weight: rank >= 5 ? 3.2 : rank >= 4 ? 2.6 : rank >= 3 ? 2 : 1.4,
            opacity: 0.9,
          };
        }
        if (layer.id === "mpp_wards") {
          const featCatId = WARD_TO_CATEGORY[props.wardCode];
          const featCat = featCatId ? MPP_WARD_CATEGORIES[featCatId] : null;
          const active = state.activeWard === props.wardCode;
          const inCat = !state.activeWardCategory || state.activeWardCategory === featCatId;
          // Ward lines are one white hairline; only the selected ward is filled.
          // Category colour stays on the chips, where it is labelled.
          return {
            color: "#ffffff",
            weight: active ? 2.5 : 1,
            opacity: inCat ? 0.85 : 0.25,
            fillColor: "#f59e0b",
            fillOpacity: active ? 0.2 : 0,
            dashArray: active ? null : "3 3",
          };
        }
        if (layer.id === "land_use" || layer.id === "flood_risk") {
          return {
            color: props.color || layer.color,
            weight: 1.5,
            opacity: props.opacity || 0.85,
            fillOpacity: props.opacity || 0.45,
          };
        }
        return { color: layer.color, weight: 1.5, opacity: 0.85 };
      };

      // Index sub-layers by feature id so the catchment highlighter can
      // find specific drainage segments by id later.
      const featureLayers = new Map();
      const group = window.L.geoJSON(fc, {
        style: (feat) => styleFor(feat.properties || {}),
        onEachFeature: (feat, lyr) => {
          const p = feat.properties || {};
          if (layer.id === "mpp_wards") {
            const featCatId = WARD_TO_CATEGORY[p.wardCode];
            const featCat = featCatId ? MPP_WARD_CATEGORIES[featCatId] : null;
            const lang = state.lang || "en";
            const catName = featCat ? (featCat.name[lang] || featCat.name.en) : "";
            const catBadge = featCat ? ` <span class="ward-tooltip-cat" style="color:${featCat.color}; font-size:11px;">· ${featCat.icon} ${escapeHtml(catName)}</span>` : "";
            const tooltip = `<strong>Ward ${escapeHtml(p.wardCode ?? "")}${p.wardLabel ? " // " + escapeHtml(p.wardLabel) : ""}</strong>${catBadge}<br>${escapeHtml(p.area || "")}<br>${escapeHtml(boardText("Approximate outline, drawn by hand. Not the official boundary.", "Garis anggaran, dilukis tangan. Bukan sempadan rasmi.", "手绘大致轮廓，并非官方边界。"))}<br><em>Click to filter councillors + localities</em>`;
            lyr.bindTooltip(tooltip, { className: "marker-tooltip", sticky: true });
            lyr.on("click", () => setActiveWard(state.activeWard === p.wardCode ? null : p.wardCode));
            return;
          }
          const lines = [
            `<strong>${escapeHtml(p.name) || `${escapeHtml(p.kind) || "feature"} #${escapeHtml(String(p.id ?? ""))}`}</strong>`,
            p.kind ? `Kind: ${escapeHtml(p.kind)}` : null,
            p.ref ? `Ref: ${escapeHtml(p.ref)}` : null,
            p.lanes ? `Lanes: ${escapeHtml(p.lanes)}` : null,
            p.tunnel ? `Tunnel: ${escapeHtml(p.tunnel)}` : null,
            p.intermittent ? "Intermittent" : null,
          ].filter(Boolean);
          lyr.bindTooltip(lines.join("<br>"), { className: "marker-tooltip", sticky: true });
          const fid = feat.id ?? p.id;
          if (fid != null) featureLayers.set(fid, lyr);
        },
      }).addTo(state.map);
      state.urbanLayerGroups.set(layer.id, group);
      if (layer.id === "drainage") {
        state.drainageFeatureIndex = featureLayers;
        state.drainageFeatures = fc.features || [];
        state.drainageNetwork = buildWaterwayNetwork(state.drainageFeatures);
        state.drainageFetchedAt = fc.meta?.fetchedAt;
      }
      if (layer.id === "mpp_wards") {
        state.wardFeatures = fc.features || [];
        state.wardLayerGroup = group;
      }
      btn.textContent = `${originalLabel.replace(/ \(\d+\)$/, "")} (${features.length})`;
    } catch (error) {
      console.warn(`Layer ${layer.id} failed:`, error);
      btn.textContent = originalLabel + " ✕";
      btn.classList.add("layer-failed");
      layer.active = false;
      btn.classList.remove("active");
    } finally {
      btn.disabled = false;
      const activeIds = URBAN_LAYERS.filter(l => l.active).map(l => l.id);
      renderGisLegend(activeIds);
    }
  }));
}

// IOC 2.0 — AlphaEarth growth-ring change overlay (Leaflet imageOverlay).
// Raster sits over the Kota Padawan growth frontier; amber→red marks where the
// land-surface embedding shifted most between 2017 and the latest year.
function toggleAlphaEarthOverlay(active, btn) {
  const ae = state.payload?.alphaEarth;
  if (!active) {
    if (state.alphaEarthOverlays) {
      state.alphaEarthOverlays.forEach(layer => {
        if (state.map.hasLayer(layer)) state.map.removeLayer(layer);
      });
    }
    const sliderContainer = document.getElementById("alphaEarthSlider");
    if (sliderContainer) sliderContainer.hidden = true;
    return;
  }
  if (!ae || ae.status !== "ready" || !ae.timeline || !ae.timeline.length) {
    // Pipeline not run yet (Earth Engine auth pending) — degrade gracefully AND
    // revert layer.active + button state so a second click isn't a no-op.
    const layer = URBAN_LAYERS.find((l) => l.id === "growth");
    if (layer) layer.active = false;
    btn.classList.remove("active");
    btn.classList.add("layer-empty");
    btn.textContent = "Growth (pending)";
    return;
  }
  
  if (!state.alphaEarthOverlays) {
    state.alphaEarthOverlays = ae.timeline.map(t => {
      const b = t.bounds;
      const url = apiUrl("/" + t.image.replace(/^\//, ""));
      return window.L.imageOverlay(
        url,
        [[b.south, b.west], [b.north, b.east]],
        { opacity: 0, interactive: false, className: "alphaearth-overlay" }
      );
    });
  }
  
  state.alphaEarthOverlays.forEach(layer => layer.addTo(state.map));
  
  initAlphaEarthSlider(ae);
  
  const b = ae.bounds;
  if (state.map.getZoom() < 11) state.map.flyTo([(b.south + b.north) / 2, (b.west + b.east) / 2], 12, { duration: 0.6 });
}

function initAlphaEarthSlider(ae) {
  const container = document.getElementById("alphaEarthSlider");
  const slider = document.getElementById("aeTimeSlider");
  const label = document.getElementById("aeSliderYear");
  const ticks = document.getElementById("aeSliderTicks");
  
  if (!container || !slider || !ae.timeline) return;
  
  const maxIdx = ae.timeline.length - 1;
  slider.max = maxIdx;
  
  ticks.innerHTML = ae.timeline.map((t) => {
    return `<span>${t.years.b}</span>`;
  }).join("");
  
  function updateSlider() {
    const idx = parseInt(slider.value, 10);
    const targetYear = ae.timeline[idx].years.b;
    label.textContent = targetYear;
    
    state.alphaEarthOverlays.forEach((layer, i) => {
      layer.setOpacity(i === idx ? 0.85 : 0);
    });
  }
  
  slider.oninput = updateSlider;
  slider.value = maxIdx;
  updateSlider();
  
  container.hidden = false;
}

// IOC 2.1 — AlphaEarth impervious-surface overlay. Transparent→amber→red ramp;
// red = dense concrete/rooftop, transparent = permeable. Helps Secretary Goh
// correlate the flood matrix drainage-stress flags with actual land cover.
function toggleImperviousOverlay(active, btn) {
  const imp = state.payload?.impervious;
  if (!active) {
    if (state.imperviousOverlay && state.map.hasLayer(state.imperviousOverlay)) {
      state.map.removeLayer(state.imperviousOverlay);
    }
    return;
  }
  if (!imp || imp.status !== "ready" || !imp.bounds || !imp.image) {
    const layer = URBAN_LAYERS.find((l) => l.id === "impervious");
    if (layer) layer.active = false;
    btn.classList.remove("active");
    btn.classList.add("layer-empty");
    btn.textContent = "Impervious (pending)";
    return;
  }
  if (!state.imperviousOverlay) {
    const b = imp.bounds;
    const url = apiUrl("/" + imp.image.replace(/^\//, ""));
    state.imperviousOverlay = window.L.imageOverlay(
      url,
      [[b.south, b.west], [b.north, b.east]],
      { opacity: 0.70, interactive: false, className: "alphaearth-overlay" },
    );
  }
  state.imperviousOverlay.addTo(state.map);
  if (state.map.getZoom() < 11) state.map.flyTo([(imp.bounds.south + imp.bounds.north) / 2, (imp.bounds.west + imp.bounds.east) / 2], 12, { duration: 0.6 });
}

// IOC 2.0 — TimesFM forecast rail. Each card: current reading, a sparkline with
// the p10–p90 uncertainty band around the p50 median (history → forecast), and
// the 7-day outlook with worst-case p90. p90 = the worst case, always shown
// alongside the median (Nonism §12.5). Source badge: TIMESFM vs BASELINE.
function forecastBand(history, q) {
  const hist = (Array.isArray(history) ? history : []).slice(-14);
  const p10 = q?.p10 || [], p50 = q?.p50 || [], p90 = q?.p90 || [];
  if (!p50.length) return "";
  const w = 168, h = 44, pad = 3;
  const histN = hist.length, fcN = p50.length, total = histN + fcN;
  const all = [...hist, ...p10, ...p50, ...p90].filter((v) => Number.isFinite(v));
  if (all.length < 2) return "";
  const mn = Math.min(...all), mx = Math.max(...all), rng = Math.max(mx - mn, 1e-6);
  const X = (idx) => (total <= 1 ? pad : (idx / (total - 1)) * (w - 2 * pad) + pad);
  const Y = (v) => h - pad - ((v - mn) / rng) * (h - 2 * pad);
  const up = p90.map((v, i) => `${X(histN + i).toFixed(1)},${Y(v).toFixed(1)}`);
  const dn = p10.map((v, i) => `${X(histN + i).toFixed(1)},${Y(v).toFixed(1)}`).reverse();
  const bandPath = up.length ? `M ${up.join(" L ")} L ${dn.join(" L ")} Z` : "";
  const medPts = [...hist, ...p50].map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  const splitX = X(Math.max(histN - 1, 0)).toFixed(1);
  return `<svg viewBox="0 0 ${w} ${h}" class="fc-spark" preserveAspectRatio="none" aria-hidden="true">
    ${bandPath ? `<path d="${bandPath}" class="fc-band"/>` : ""}
    <line x1="${splitX}" y1="${pad}" x2="${splitX}" y2="${h - pad}" class="fc-now-line"/>
    <polyline points="${medPts}" class="fc-median" fill="none"/>
  </svg>`;
}

// An old run gets one honest line, never its old bands: a green "OK" from June
// reads as today's answer.
function noOutlookText(fc) {
  const day = Number.isFinite(Date.parse(fc?.asOf))
    ? new Date(fc.asOf).toLocaleDateString(state.lang === "zh" ? "zh-CN" : state.lang === "ms" ? "ms-MY" : "en-MY", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuching" }) : null;
  return boardText("No current 14-day outlook.", "Tiada ramalan 14 hari yang terkini.", "暂无最新的 14 天展望。")
    + (day ? boardText(` Last run ${day}.`, ` Larian terakhir ${day}.`, `上次运行：${day}。`) : "");
}
function renderForecastRail(payload) {
  const el = $("forecastRail");
  if (!el) return;
  const fc = payload.forecast;
  const tEmpty = t("forecastIdle");
  if (fc?.status !== "live" || !Object.keys(fc.series || {}).length) {
    el.innerHTML = `<div class="forecast-empty">${escapeHtml(noOutlookText(fc))}</div>`;
    return;
  }
  // Filter to series with a usable median array — defensive against malformed JSON.
  const order = ["river_discharge", "rainfall", "aqi", "pm25"];
  const valid = (k) => fc.series[k] && Array.isArray(fc.series[k].median) && fc.series[k].median.length > 0;
  const keys = order.filter(valid).concat(Object.keys(fc.series).filter((k) => !order.includes(k) && valid(k) && !k.startsWith("station_")));
  if (!keys.length) {
    el.innerHTML = `<div class="forecast-empty">${escapeHtml(tEmpty)}</div>`;
    return;
  }
  const isTimesfm = String(fc.model || "").includes("timesfm");
  const badge = fc.status === "stale" ? (t("forecastStale") || "STALE")
    : isTimesfm ? "TIMESFM" : (t("forecastBaseline") || "BASELINE");
  const horizonLabel = t("forecastSub") || `${fc.horizon || 7}-day outlook · p10–p90 band`;
  el.innerHTML = `
    <div class="forecast-rail-head">
      <span class="forecast-badge" data-src="${isTimesfm ? "timesfm" : "stub"}">${escapeHtml(badge)}</span>
      <span class="forecast-sub">${escapeHtml(horizonLabel)}</span>
    </div>
    <div class="forecast-cards">
      ${keys.map((k) => {
        const s = fc.series[k];
        const median = s.median;
        const q = s.quantiles || {};
        const last = median[median.length - 1];
        const p10 = Array.isArray(q.p10) && q.p10.length ? q.p10[q.p10.length - 1] : null;
        const p90 = Array.isArray(q.p90) && q.p90.length ? q.p90[q.p90.length - 1] : null;
        const now = s.lastValue;
        const glyph = (last != null && now != null) ? (last > now ? "▲" : last < now ? "▼" : "—") : "—";
        const tone = (k === "river_discharge" && p90 != null && now && p90 >= now * 1.5) ? "warn"
          : (k === "aqi" && p90 != null && p90 >= 100) ? "warn" : "cool";
        const label = t(`forecastSeries_${k}`) || s.label || k;
        const range = (p10 != null && p90 != null) ? `[${p10} – ${p90}]` : "";
        return `<div class="forecast-card" data-tone="${tone}">
          <div class="fc-card-label">${escapeHtml(label)}</div>
          <div class="fc-now-row"><span class="fc-now-val">${now ?? "—"}</span><span class="fc-unit">${escapeHtml(s.unit || "")}</span></div>
          ${forecastBand(s.history, s.quantiles)}
          <div class="fc-outlook"><span class="fc-glyph">${glyph}</span> ${last ?? "—"} <span class="fc-range">${range}</span></div>
        </div>`;
      }).join("")}
    </div>`;
}

// --- Pass 1.1: Delta digest --- "what changed since you last looked"
function captureSnapshot(p) {
  const ops = (p?.operations || []).map(o => hashStr((o.owner || "") + "|" + (o.title || "")));
  const news = (p?.news?.items || []).slice(0, 12).map(i => hashStr(i.title || ""));
  return {
    t: Date.now(),
    apimsAqi: p?.apims?.worst?.aqi ?? null,
    aqi: p?.climate?.air?.current?.aqi ?? null,
    hydroBand: p?.infobanjir?.highestBand ?? null,
    hydroWorstName: p?.infobanjir?.stations?.[0]?.name ?? null,
    hydroWorstLevel: p?.infobanjir?.stations?.[0]?.waterLevelM ?? null,
    metActive: warningHealth(p?.metWarnings).activeCount,
    metHeading: warningHealth(p?.metWarnings).uncertain ? null : p?.metWarnings?.items?.[0]?.heading ?? null,
    rain6h: p?.metrics?.find(m => m.id === "rain6h")?.value ?? null,
    floodPeak: p?.floodForecast?.peakCms ?? null,
    posture: p?.summary?.posture ?? null,
    operationHashes: ops,
    newsHashes: news,
  };
}

function diffSnapshots(prev, curr) {
  if (!prev) return [];
  const lines = [];

  if (prev.apimsAqi != null && curr.apimsAqi != null && Math.abs(curr.apimsAqi - prev.apimsAqi) >= 8) {
    const up = curr.apimsAqi > prev.apimsAqi;
    lines.push({ glyph: up ? "↑" : "↓",
      text: `WAQI · US AQI ${prev.apimsAqi}→${curr.apimsAqi}`,
      tone: up ? "warn" : "cool" });
  }
  if (prev.posture && curr.posture && prev.posture !== curr.posture) {
    lines.push({ glyph: "Δ", text: `Posture ${prev.posture}→${curr.posture}`, tone: "warn" });
  }
  if (prev.hydroBand !== curr.hydroBand && (prev.hydroBand || curr.hydroBand)) {
    lines.push({ glyph: "Δ",
      text: `Hydro posture ${prev.hydroBand || "—"}→${curr.hydroBand || "—"}`,
      tone: "warn" });
  }
  if (prev.hydroWorstLevel != null && curr.hydroWorstLevel != null &&
      Math.abs(curr.hydroWorstLevel - prev.hydroWorstLevel) >= 0.2 &&
      curr.hydroWorstName) {
    const delta = (curr.hydroWorstLevel - prev.hydroWorstLevel).toFixed(1);
    const sign = delta > 0 ? "+" : "";
    lines.push({ glyph: "Δ",
      text: `${curr.hydroWorstName} ${sign}${delta}m`,
      tone: "warn" });
  }
  if (prev.metActive == null && curr.metActive != null) {
    lines.push({ glyph: "↻", text: metSummary(warningHealth(state.payload?.metWarnings)), tone: "cool" });
  } else if (prev.metActive != null && curr.metActive == null) {
    lines.push({ glyph: "!", text: t("weatherUnverified"), tone: "warn" });
  } else if (prev.metActive !== curr.metActive) {
    if (curr.metActive > prev.metActive) {
      lines.push({ glyph: "+",
        text: `MET warning${curr.metActive > 1 ? "s" : ""} active: ${curr.metHeading || "see brief"}`,
        tone: "alert" });
    } else if (prev.metActive > curr.metActive) {
      lines.push({ glyph: "−", text: `MET warning${prev.metActive > 1 ? "s" : ""} cleared`, tone: "cool" });
    }
  }
  const newOps  = curr.operationHashes.filter(h => !prev.operationHashes.includes(h)).length;
  const goneOps = prev.operationHashes.filter(h => !curr.operationHashes.includes(h)).length;
  if (newOps > 0)  lines.push({ glyph: "+", text: `${newOps} new directive${newOps > 1 ? "s" : ""}`, tone: "warn" });
  if (goneOps > 0) lines.push({ glyph: "−", text: `${goneOps} directive${goneOps > 1 ? "s" : ""} cleared`, tone: "cool" });
  const newNews = curr.newsHashes.filter(h => !prev.newsHashes.includes(h)).length;
  if (newNews >= 3) lines.push({ glyph: "+", text: `${newNews} new headline${newNews > 1 ? "s" : ""}`, tone: "info" });

  return lines.slice(0, 5);
}

function relativeMinutes(ts) {
  if (!ts) return null;
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return boardText("just now", "sebentar tadi", "刚刚");
  if (m < 60) return boardText(`${m} min ago`, `${m} minit lalu`, `${m} 分钟前`);
  const h = Math.floor(m / 60);
  if (h < 24) return boardText(`${h}h ${m % 60}m ago`, `${h} jam ${m % 60} minit lalu`, `${h} 小时 ${m % 60} 分钟前`);
  const d = Math.floor(h / 24);
  return boardText(`${d}d ago`, `${d} hari lalu`, `${d} 天前`);
}

function renderDeltaDigest(payload) {
  const strip = $("deltaStrip");
  const sinceEl = $("deltaSince");
  const listEl = $("deltaList");
  if (!strip || !sinceEl || !listEl) return;

  const prev = readJson(SNAPSHOT_KEY);
  const curr = captureSnapshot(payload);
  const lines = prev ? diffSnapshots(prev, curr) : [];
  const since = prev?.t ? relativeMinutes(prev.t) : null;

  if (!prev) {
    strip.dataset.empty = "true";
    sinceEl.textContent = boardText("First visit on this device", "Lawatan pertama pada peranti ini", "本设备首次访问");
    listEl.innerHTML = "";
  } else if (lines.length === 0) {
    strip.dataset.empty = "true";
    sinceEl.textContent = boardText(`No change since ${since || "earlier"}`, `Tiada perubahan sejak ${since || "tadi"}`, `自${since || "上次"}以来无变化`);
    listEl.innerHTML = "";
  } else {
    strip.dataset.empty = "false";
    sinceEl.textContent = `since ${since}`;
    listEl.innerHTML = lines.map(l => `
      <span class="delta-line" data-tone="${l.tone}">
        <span class="delta-glyph">${l.glyph}</span>
        <span class="delta-text">${escapeHtml ? escapeHtml(l.text) : l.text}</span>
      </span>`).join("");
  }

  // Persist the new snapshot for next visit / next render.
  writeJson(SNAPSHOT_KEY, curr);
  writeJson(VISIT_KEY, Date.now());
}

// --- Today's Brief: a single-line teleprompter under the title.
// Reads as the first thing a Secretary glances at: time · posture · key flags ·
// what needs his attention. Composed only from the existing payload, so it
// updates on every render (and in delta differential after midnight resets).
function composeTodayBrief(payload) {
  const segments = [];
  const stamp = new Date().toLocaleString("en-MY", {
    day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit", hour12: false,
    timeZone: "Asia/Kuching",
  }).replace(",", "");
  segments.push(stamp);

  const postureRaw = String(payload?.summary?.posture || "stable").toLowerCase();
  const postureHuman = {
    stable: "Calm",
    "steady-watch": "Keep an eye on it",
    watch: "Stay alert",
    stretched: "Pressure building",
  };
  const postureLabel = postureHuman[postureRaw] || postureRaw;
  segments.push(`<span class="brief-posture" data-posture="${escapeHtml(postureRaw)}">${escapeHtml(postureLabel)}</span>`);

  const metCount = warningHealth(payload?.metWarnings).activeCount;
  if (metCount > 0) {
    segments.push(`<span class="brief-flag" data-tone="alert">${metCount} weather warning${metCount > 1 ? "s" : ""}</span>`);
  } else {
    segments.push(`<span class="brief-flag" data-tone="muted">Check MET bulletin</span>`);
  }

  const hydroBand = payload?.infobanjir?.highestBand;
  if (hydroBand && !["normal", "reference"].includes(hydroBand)) {
    const worst = payload?.infobanjir?.stations?.[0];
    const bandWord = { alert: "rising", warning: "high", danger: "critical" }[hydroBand] || hydroBand;
    segments.push(`<span class="brief-flag" data-tone="warn">River ${bandWord}${worst?.name ? " at " + escapeHtml(worst.name) : ""}</span>`);
  }

  const haze = hazeState(payload, Date.now());
  if (haze?.tier === "mirror") {
    const tone = haze.api > 100 ? "warn" : "muted";
    segments.push(`<span class="brief-flag" data-tone="${tone}">WAQI · US AQI ${haze.api}</span>`);
  }

  const health = dataHealth(payload, state.scope);
  if (health.highest !== "normal") {
    segments.push(`<span class="brief-flag" data-tone="${health.highest === "alert" ? "warn" : "alert"}">River ${health.highest}: ${health.count}/${health.total} readings</span>`);
  }

  return segments.join(' <span class="brief-sep">·</span> ');
}

// --- Pass 3.6: Today's events stack — ATC-style time-anchored log ---
function freshnessBucket(tsMs) {
  const ageMin = (Date.now() - tsMs) / 60_000;
  if (ageMin < 30) return "now";
  if (ageMin < 240) return "recent";
  return "older";
}
function eventTime(tsMs) {
  return new Date(tsMs).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kuching" });
}
function composeEvents(payload) {
  const out = [];
  const cutoff = Date.now() - 24 * 3600 * 1000;
  // MET warnings
  for (const w of payload?.metWarnings?.items || []) {
    const t = Date.parse(w.validFrom);
    if (t && t >= cutoff) {
      out.push({ t, type: "MET", text: metReason(w) || metBulletinLabel() });
    }
  }
  // Hydro: any non-normal stations as events at the payload generatedAt
  const ib = payload?.infobanjir;
  if (ib?.stations) {
    const tIb = Date.parse(ib.updatedAt || payload.generatedAt) || Date.now();
    for (const s of ib.stations) {
      if (["alert", "warning", "danger"].includes(s.band)) {
        out.push({ t: tIb, type: "HYDRO", text: `${s.name} ${s.waterLevelM != null ? s.waterLevelM + "m" : ""} (${t("gauge" + cap(s.band))})` });
      }
    }
  }
  // Earthquakes (regional, last 24h)
  for (const q of payload?.quakes?.events || []) {
    const t = Date.parse(q.time);
    if (t && t >= cutoff && (q.distanceKm == null || q.distanceKm < 600)) {
      out.push({ t, type: "QUAKE", text: `M${Number.isFinite(q.mag) ? q.mag.toFixed(1) : "?"} ${q.place || "regional event"}` });
    }
  }
  // Airport peak
  const airTracked = payload?.airport?.movements?.totalTracked ?? 0;
  if (airTracked >= 8) {
    out.push({ t: Date.parse(payload.airport.updatedAt || payload.generatedAt) || Date.now(),
      type: "AIR", text: boardText(`${airTracked} aircraft tracked · busy local traffic`, `${airTracked} pesawat dijejak · trafik setempat sibuk`, `追踪到 ${airTracked} 架飞机 · 本地空域繁忙`) });
  }
  // Flood-forecast peak, only when unusually high
  const peak = payload?.floodForecast?.peakCms;
  if (peak != null && peak >= 270) { // one day in ten on the model record; see flood-action.mjs
    out.push({ t: Date.parse(payload.floodForecast.updatedAt || payload.generatedAt) || Date.now(),
      type: "FLOOD", text: boardText(`River model: main forecast peaks at ${peak} m³/s on Sarawak River`, `Model sungai: ramalan utama memuncak pada ${peak} m³/s di Sungai Sarawak`, `河流模型：砂拉越河主要预测峰值 ${peak} m³/s`) });
  }
  // News headlines (official-tier preferred). Last 24h.
  const news = (payload?.news?.items || [])
    .filter(i => {
      const t = Date.parse(i.publishedAt);
      return t && t >= cutoff;
    })
    .sort((a, b) => (b.isOfficial ? 1 : 0) - (a.isOfficial ? 1 : 0))
    .slice(0, 5);
  for (const n of news) {
    out.push({ t: Date.parse(n.publishedAt), type: "NEWS", text: `${n.source || ""}${n.source ? " · " : ""}${(n.title || "").slice(0, 80)}` });
  }
  out.sort((a, b) => b.t - a.t);
  return out.slice(0, 10);
}

const EVENT_TYPE = { MET: ["CUACA", "气象"], HYDRO: ["SUNGAI", "水位"], QUAKE: ["GEMPA", "地震"], AIR: ["UDARA", "航空"], FLOOD: ["BANJIR", "洪水"], NEWS: ["BERITA", "新闻"] };
function renderEventsStack(payload) {
  const el = $("eventsStack");
  if (!el) return;
  const events = composeEvents(payload);
  if (!events.length) {
    el.innerHTML = `<div class="events-empty">${escapeHtml(boardText("Nothing notable in the last 24 hours.", "Tiada kejadian penting dalam 24 jam lalu.", "过去 24 小时无重要事件。"))}</div>`;
    return;
  }
  el.innerHTML = events.map(e => `
    <article class="event-row" data-type="${e.type}" data-fresh="${freshnessBucket(e.t)}">
      <span class="event-time">${eventTime(e.t)}</span>
      <span class="event-type">${escapeHtml(boardText(e.type, ...EVENT_TYPE[e.type]))}</span>
      <span class="event-text">${escapeHtml(e.text)}</span>
    </article>`).join("");
}

// --- Pass 3.7: COMMAND EXPORT — WhatsApp clipboard, plain-text sitrep, print ---
function metBulletinUrl(met) {
  return safeUrl(met?.sourceUrl || "https://www.met.gov.my/en/cuaca/amaran/");
}

const phrase = (en) => boardText(en, ...sayPhrase(en));
function boardText(en, ms, zh) {
  return state.lang === "ms" ? ms : state.lang === "zh" ? zh : en;
}

// "11807 minutes ago" is not a fact anyone can read: minutes, then hours, then days.
function agoText(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 120) return `${m} ${t("minutesAgo")}`;
  const [n, en, ms, zh] = m < 2880 ? [Math.floor(m / 60), "hours ago", "jam lalu", "小时前"] : [Math.floor(m / 1440), "days ago", "hari lalu", "天前"];
  return `${n} ${boardText(en, ms, zh)}`;
}

function metBulletinLabel() {
  return boardText("MET bulletin", "Buletin MET", "气象局公告");
}

function metSummary(assessment) {
  if (assessment.uncertain) return t("weatherUnverified");
  if (assessment.activeCount > 0) {
    const n = assessment.activeCount, more = assessment.incomplete; // a row could not be read: there may be more
    return boardText(`${more ? "At least " : ""}${n} regional MET bulletin${n === 1 ? "" : "s"}`, `${more ? "Sekurang-kurangnya " : ""}${n} buletin wilayah MET`, `${more ? "至少 " : ""}${n} 则气象局区域公告`);
  }
  return boardText("No active regional warnings at last check", "Tiada amaran wilayah aktif pada semakan terakhir", "上次核查未发现生效的区域警报");
}

function buildSitrepText(p) {
  const now = new Date();
  const stamp = now.toLocaleString("en-MY", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kuching" });
  const health = dataHealth(p, state.scope);
  const warning = warningHealth(p.metWarnings);
  const posture = health.uncertain || warning.uncertain ? boardText("Verify conditions", "Sahkan keadaan", "核实情况") : (p.summary?.posture || "unconfirmed").toUpperCase();
  const shelterStatus = reliefStatusText(p.reliefCentres);
  const allOps = currentDirectives(p);
  const acts = allOps.filter(o => o.severity === "high").slice(0, 3);
  const env = [`${shelterStatus} · https://infobencanajkmv2.jkm.gov.my/`];
  const heat = p.metrics?.find(m => m.id === "heat");
  if (heat?.value != null) env.push(`Heat index ${heat.value}°C · ${heat.context}`);
  const airReading = hazeState(p, Date.now());
  if (airReading) env.push(`${airReading.source} · ${airReading.station} · ${airReading.index} ${airReading.api} · ${airReading.tier === "model" ? boardText("Model estimate", "Anggaran model", "模型估算") + " · " : ""}${compactNrebObservation(airReading.takenAt, state.lang) || evidenceText("unknown", state.lang)}`);
  const rain = p.metrics?.find(m => m.id === "rain6h");
  if (rain?.value != null) env.push(`Rain next 6h: ${rain.value}mm`);
  const selection = state.researchSelection;
  const stationId = selection?.kind === "gauge" ? selection.id : null;
  const selectedLocality = selection?.kind === "locality"
    ? p.mppLocalities?.items?.find(item => item.code === selection.id) : null;
  const place = selectedLocality?.name || selectedLocality?.locality || selectedLocality?.label
    || (state.scope === "padawan" ? "Padawan · MPP" : "Greater Kuching");
  const stations = (p.infobanjir?.stations || []).filter(s => state.scope !== "padawan" || s.focus === "padawan");
  const station = stationId ? stations.find(s => s.id === stationId) : stations[0];
  if (station) {
    const reading = waterEvidence(p, station.id, Date.now());
    if (reading) env.push(`DID iHYDRO · ${reading.name}: ${reading.level == null ? "—" : reading.level + " m"} · ${reading.observedAt ? reading.observedAt + " MYT" : evidenceText("unknown", state.lang)} · ${evidenceText(reading.age.status, state.lang)}`);
  }
  env.push(`MET Malaysia · ${metSummary(warning)} · ${metBulletinUrl(p.metWarnings)}`);
  const air = p.airport?.movements;

  // Hotlines — copy-paste-ready phone numbers. Secretary Goh pastes this
  // text into WhatsApp; the numbers must be dialable on tap.
  const hot = (p.floodAction?.hotlines || []).filter(h => h.number || h.url).slice(0, 5);
  const hotlineLines = hot.map(h => {
    const dial = h.number ? h.number.replace(/[^\d+]/g, "") : null;
    return dial ? `${h.label}: ${h.number}` : `${h.label}: ${h.url}`;
  });

  // Medium-severity items — these don't trigger ACT NOW but matter for the
  // council-brief thread (e.g. charter gap, public-health watch, drainage
  // stress). Keep them after ACT NOW so the eye reads the urgent block first.
  const medium = allOps.filter(o => o.severity === "medium").slice(0, 3);

  const lines = [
    boardText("Shift brief", "Ringkasan syif", "交班简报") + " · " + stamp + " MYT",
    place,
    `${boardText("Snapshot", "Salinan data", "数据快照")} · ${p.generatedAt || evidenceText("unknown", state.lang)}`,
    boardText("Verify observation times before action. Task marks stay in this browser.", "Sahkan masa pemerhatian sebelum bertindak. Tanda tugas disimpan dalam pelayar ini.", "行动前请核对观测时间。任务标记保存在此浏览器中。"),
    "",
    boardText("Situation", "Keadaan", "当前情况") + " · " + posture + (!warning.uncertain && !health.uncertain && p.summary?.headline ? " — " + p.summary.headline : ""),
    "",
    boardText("Priority actions", "Tindakan utama", "优先事项"),
    ...(acts.length ? acts.map((op, i) => { const o = localOp(op); return `${i + 1}. ${o.owner}: ${o.title}`; }) : [boardText("No high-priority tasks listed.", "Tiada tugas keutamaan tinggi disenaraikan.", "暂无高优先级任务。")]),
    "",
    boardText("Watch", "Pantau", "持续关注"),
    ...(medium.length ? medium.map(op => { const o = localOp(op); return `· ${o.owner}: ${o.title}`; }) : ["—"]),
    "",
    boardText("Conditions and sources", "Keadaan dan sumber", "情况与来源"),
    ...env,
    "",
    boardText("KCH airspace", "Ruang udara KCH", "KCH 空域"),
    air?.totalTracked != null ? `${air.totalTracked} aircraft tracked · ${air.arrivals} arrivals / ${air.departures} departures` : "—",
    "",
    boardText("Hotlines", "Talian bantuan", "联络热线"),
    ...(hotlineLines.length ? hotlineLines : ["—"]),
    "",
    boardText("Copied from kuching.nonarkara.org. Not an official MPP notice.", "Disalin daripada kuching.nonarkara.org. Bukan notis rasmi MPP.", "复制自 kuching.nonarkara.org，非巴达旺市议会官方通告。"),
  ];
  return lines.join("\n");
}

function showToast(msg, tone = "ok") {
  const el = $("exportToast");
  if (!el) return;
  el.textContent = msg;
  el.dataset.tone = tone;
  el.hidden = false;
  clearTimeout(el._tid);
  el._tid = setTimeout(() => { el.hidden = true; }, 3000);
}

async function exportSitrepWhatsApp() {
  if (!state.payload) return;
  const text = buildSitrepText(state.payload);
  try {
    await navigator.clipboard.writeText(text);
    showToast("✓ COPIED · paste in WhatsApp", "ok");
  } catch (_) {
    // Fallback: open a new window with the text selected (user copies manually).
    const w = window.open("", "_blank");
    if (w) {
      w.document.body.style = "background:#010203;color:#e8f4ff;font:13px 'JetBrains Mono',monospace;padding:24px;white-space:pre-wrap;";
      w.document.body.textContent = text;
      showToast("◐ CLIPBOARD BLOCKED · text in new tab", "error");
    } else {
      showToast("✕ EXPORT FAILED", "error");
    }
  }
}

// --- Pass 3.8: Telemetry strip + cross-reference connectors ---
function renderTelemetryStrip(payload) {
  const el = $("telemetryStrip");
  if (!el) return;
  const fmtTime = new Date().toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Kuching" });
  const entries = [];
  entries.push(`<span class="tlm-time">[${fmtTime}]</span>`);
  const mode = payload.delivery?.tone || "unknown";
  const modeStatus = deliveryToneToStatus(mode);
  entries.push(`<span class="tlm-entry">${glyphHTML(modeStatus, payload.delivery?.modeLabel || mode)}</span>`);
  // Per-source heartbeat glyphs.
  const sources = [
    ["did-ihydro", payload.infobanjir?.status],
    ["flood-action", payload.floodAction?.status],
    [payload.nrebApi?.status === "ready" ? "nreb" : "apims", payload.nrebApi?.status === "ready" ? "live" : payload.apims?.status],
    ["met", payload.metWarnings?.status],
    ["glofas", payload.floodForecast?.status],
    ["weather", payload.climate?.weather?.status],
    ["aqi", payload.climate?.air?.status],
    ["news", payload.news?.status],
  ];
  for (const [name, st] of sources) {
    if (st) entries.push(`<span class="tlm-entry">${glyphHTML(st, name)}</span>`);
  }
  el.innerHTML = entries.join('<span class="tlm-sep">·</span>');
}

// --- Pass 1.2: Directive status (queued → active → done) + age-decayed borders ---
const DIRECTIVE_STATUS_GLYPH = { queued: "◇", active: "◆", done: "●" };
function directiveStatusLabel(status) {
  return {
    queued: boardText("Queued", "Menunggu", "待处理"),
    active: boardText("In progress", "Sedang dibuat", "处理中"),
    done: boardText("Done", "Selesai", "已完成")
  }[status];
}

function directiveActionLabel(title, status) {
  return `${title} · ${directiveStatusLabel(status)} · ${boardText("Change local task status", "Tukar status tugas setempat", "更改本地任务状态")}`;
}
const DIRECTIVE_NEXT_STATUS = { queued: "active", active: "done", done: "queued" };

function loadDirectiveState() {
  const raw = readJson(DIRECTIVE_STATE_KEY) || {};
  // Auto-purge entries with firstSeen older than 24h to keep storage clean.
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const cleaned = {};
  for (const [hash, entry] of Object.entries(raw)) {
    if (entry?.firstSeen && entry.firstSeen >= cutoff) cleaned[hash] = entry;
  }
  if (Object.keys(cleaned).length !== Object.keys(raw).length) writeJson(DIRECTIVE_STATE_KEY, cleaned);
  return cleaned;
}
function saveDirectiveState(table) { writeJson(DIRECTIVE_STATE_KEY, table); }

function ageBucket(firstSeenMs) {
  if (!firstSeenMs) return "fresh";
  const ageH = (Date.now() - firstSeenMs) / 3_600_000;
  if (ageH < 4) return "fresh";
  if (ageH < 8) return "aging";
  return "stale";
}

function currentDirectives(payload) {
  const assessment = warningHealth(payload?.metWarnings);
  return (payload?.operations || []).filter(op => {
    if (op.sourceId === "haze-reading") {
      const haze = hazeState(payload, Date.now());
      return haze?.takenAt === op.observedAt && haze?.index === op.index;
    }
    const weatherRelated = op.sourceId === "official-warnings"
      || op.owner === "MET Malaysia"
      || /^Pre-emptive drain clearance:/i.test(op.title || "");
    return !weatherRelated || assessment.state === "active";
  });
}

function renderDirectives(ops) {
  const root = $("operationList");
  if (!root) return;
  root.closest(".section-group").hidden = !ops.length; // a heading over nothing is not an instruction
  if (!ops.length) {
    const label = boardText("No current task cards in this snapshot.", "Tiada kad tugas semasa dalam salinan data ini.", "此快照暂无当前任务卡。");
    root.innerHTML = `<p>${escapeHtml(label)} <a href="${escapeHtml(metBulletinUrl(state.payload?.metWarnings))}" target="_blank" rel="noopener noreferrer">${escapeHtml(metBulletinLabel())} ↗︎</a></p>`;
    return;
  }
  const table = loadDirectiveState();
  const now = Date.now();
  let mutated = false;

  root.innerHTML = ops.map(o => {
    const hash = hashStr((o.owner || "") + "|" + (o.title || ""));
    let entry = table[hash];
    if (!entry) {
      entry = { status: "queued", firstSeen: now };
      table[hash] = entry;
      mutated = true;
    }
    const age = ageBucket(entry.firstSeen);
    const status = Object.hasOwn(DIRECTIVE_NEXT_STATUS, entry.status) ? entry.status : "queued";
    const stale = age === "stale" ? `<span class="directive-stale-mark">FIRST SEEN &gt;8H AGO</span>` : "";
    const L = localOp(o);
    const ownerSafe = escapeHtml(L.owner || "");
    const titleSafe = escapeHtml(L.title || "");
    return `
      <article class="operation-card" role="button" tabindex="0"
               aria-label="${escapeHtml(directiveActionLabel(L.title || "", status))}"
               data-severity="${escapeHtml(o.severity || "low")}"
               data-status="${status}"
               data-age="${age}"
               data-hash="${hash}"
               title="${escapeHtml(boardText("Change local task status", "Tukar status tugas setempat", "更改本地任务状态"))}">
        <span class="directive-status" data-status="${status}" aria-hidden="true">${DIRECTIVE_STATUS_GLYPH[status]}</span>
        <div class="kicker">${ownerSafe}${stale}</div>
        <strong>${titleSafe}</strong>
        <span class="directive-state-label">${escapeHtml(directiveStatusLabel(status))}</span>
        <div class="operation-detail">${escapeHtml(L.detail || "")}</div>
        ${L.humanContext ? `<div class="directive-context">${escapeHtml(L.humanContext)}</div>` : ""}
      </article>`;
  }).join("");

  if (mutated) saveDirectiveState(table);

  // Click cycles status. Reads the table on each click (avoids stale closure).
  root.querySelectorAll(".operation-card").forEach(card => {
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); card.click(); }
    });
    card.addEventListener("click", () => {
      const hash = card.dataset.hash;
      if (!hash) return;
      const t = loadDirectiveState();
      const entry = t[hash] || { status: "queued", firstSeen: Date.now() };
      entry.status = DIRECTIVE_NEXT_STATUS[entry.status] || "queued";
      t[hash] = entry;
      saveDirectiveState(t);
      card.dataset.status = entry.status;
      card.setAttribute("aria-label", directiveActionLabel(card.querySelector("strong").textContent, entry.status));
      card.querySelector(".directive-state-label").textContent = directiveStatusLabel(entry.status);
      const glyph = card.querySelector(".directive-status");
      if (glyph) {
        glyph.dataset.status = entry.status;
        glyph.textContent = DIRECTIVE_STATUS_GLYPH[entry.status];
      }
    });
  });
}

// Map runtime delivery tone → status keyword for glyphs.
function deliveryToneToStatus(tone) {
  if (tone === "live") return "live";
  if (tone === "snapshot") return "cached";
  if (tone === "fallback") return "degraded";
  return "unknown";
}

function renderRuntimeMeta(payload) {
  const health = dataHealth(payload, state.scope);
  const system = $("sysStatus");
  if (system) system.textContent = health.outdated ? "DATA: TIME NEEDS REVIEW" : health.count === 0 ? "DATA: RIVER READINGS MISSING" : "DATA: CHECK SOURCE TIMES";
  const badge = $("dataModeBadge");
  const board = $("boardRoleBadge");
  const detail = $("runtimeDetail");
  const stamp = $("generatedAt");
  if (!badge || !board || !detail || !stamp) return;

  const delivery = payload.delivery || {};
  const status = deliveryToneToStatus(delivery.tone);
  badge.innerHTML = glyphHTML(status, delivery.modeLabel || "UNKNOWN");
  badge.dataset.mode = delivery.tone || "boot";
  board.innerHTML = glyphHTML(delivery.boardMode === "live-service" ? "live" : "cached", delivery.boardLabel || "BOARD");
  board.dataset.mode = delivery.boardMode || "boot";
  detail.textContent = buildRuntimeDetail(delivery, payload) || "Payload metadata unavailable.";
  detail.title = buildRuntimeTooltip(delivery);
  stamp.textContent = payload.generatedAt ? `PAYLOAD // ${formatBadgeStamp(payload.generatedAt)}` : "PAYLOAD // --";
}

function renderBriefStrip(payload) {
  const nowEl = $("briefNow");
  const nextEl = $("briefNext");
  const blindEl = $("briefBlind");
  if (!nowEl || !nextEl || !blindEl) return;

  const brief = morningBrief(payload, state.lang, state.scope);
  // Brief items can embed press titles/trends — escape at the HTML boundary.
  const renderItems = (items) => items.map((item, index) => `
    <div class="brief-item">
      <span class="brief-index">0${index + 1}</span>
      <span>${escapeHtml(item)}</span>
    </div>`).join("");

  nowEl.innerHTML = renderItems(brief.now);
  nextEl.innerHTML = renderItems(brief.next);
  blindEl.innerHTML = renderItems(brief.blind);
  const evidence = $("briefEvidence");
  if (evidence) evidence.innerHTML = renderItems((payload.operations || []).slice(0, 8)
    .map(item => { const o = localOp(item); return o.title || o.detail || o.owner; }).filter(Boolean));
}

function renderQualitativeLens(payload, activeSatellite) {
  const hero = $("qualHero");
  const observationsEl = $("qualObservations");
  const checksEl = $("qualChecks");
  const sourcesEl = $("qualSources");
  const cctvGridEl = $("cctvGrid");
  if (!hero || !observationsEl || !checksEl || !sourcesEl || !cctvGridEl) return;

  const lens = buildQualitativeLens(payload, activeSatellite);
  const renderList = (items) => items.map((item, index) => `
    <div class="qualitative-item">
      <span class="qualitative-index">0${index + 1}</span>
      <span>${item}</span>
    </div>`).join("");

  hero.innerHTML = `
    <div class="qual-hero-kicker">Scene Brief</div>
    <strong>${lens.lead}</strong>
    <div class="qual-hero-line">${lens.modeLine}</div>
    <div class="qual-hero-line">${lens.evidenceLine}</div>
    <div class="qual-hero-note">${lens.caveat}</div>`;
  observationsEl.innerHTML = renderList(lens.observations);
  checksEl.innerHTML = renderList(lens.checks);
  sourcesEl.innerHTML = lens.sources.length
    ? lens.sources.map((item) => `
      <a class="qualitative-source-item" href="${safeUrl(item.link)}" target="_blank" rel="noopener">
        <div class="qualitative-source-head">
          <span class="qualitative-source-badge">${escapeHtml(item.badge)}</span>
          <span>${formatShortStamp(item.publishedAt)}</span>
        </div>
        <strong>${escapeHtml(item.source)}</strong>
        <span class="qualitative-source-title">${escapeHtml(item.title)}</span>
        <span class="qualitative-source-note">${escapeHtml(item.note)}</span>
      </a>`).join("")
    : `<div class="qualitative-source-empty">Scene read is running on telemetry only — no field sources in this cycle.</div>`;

  // No public camera stream is connected. The old cards showed "LIVE" badges
  // and invented conditions over a placeholder; say what is true instead.
  cctvGridEl.innerHTML = `<div class="qualitative-source-empty">${escapeHtml(boardText("Public CCTV coverage is unverified. Confirm conditions with field staff.", "Liputan CCTV awam belum disahkan. Semak keadaan dengan petugas lapangan.", "公共摄像头覆盖范围尚未核实。请向现场人员确认情况。"))}</div>`;
}

function renderAirportStats(airport) {
  const el = $("airportStats");
  if (!el) return;
  const fl = airport.liveFlights || [];
  const arrivals = fl.filter(f=>f.type==="arrival");
  const departures = fl.filter(f=>f.type==="departure");
  const statusMap = {
    live: { label: boardText("Aircraft now · OpenSky", "Pesawat kini · OpenSky", "当前航班 · OpenSky"), tone: "live" },
    offline: { label: "Aircraft feed unavailable", tone: "offline" },
  };
  const statusMeta = statusMap[airport.status] || { label: "Reference telemetry", tone: "reference" };
  if (airport.status !== "live") {
    el.innerHTML = `<div class="airport-feed-status" data-status="offline">${escapeHtml(boardText("Aircraft feed unavailable. See OpenSky for live traffic.", "Suapan pesawat tidak tersedia. Lihat OpenSky untuk trafik langsung.", "航班数据暂缺。实时动态请查看 OpenSky。"))} <a href="https://opensky-network.org/network/explorer?lat=1.4847&lon=110.347&zoom=9" target="_blank" rel="noopener noreferrer">OpenSky ↗︎</a></div>`;
    return;
  }
  el.innerHTML = `
    <div class="airport-feed-status" data-status="${airport.status || "reference"}">${statusMeta.label}</div>
    <div class="airport-summary">
      <div class="airport-stat"><div class="stat-val">${fl.length}</div><div class="stat-label">${boardText("In the air", "Di udara", "空中")}</div></div>
      <div class="airport-stat arrival"><div class="stat-val">${arrivals.length}</div><div class="stat-label">${boardText("Arriving", "Tiba", "到达")}</div></div>
      <div class="airport-stat departure"><div class="stat-val">${departures.length}</div><div class="stat-label">${boardText("Leaving", "Berlepas", "离港")}</div></div>
    </div>
    <div class="flight-list">${fl.slice(0,6).map(f=>`
      <div class="flight-row ${f.type}">
        <span class="flight-callsign">${escapeHtml(f.callsign)}</span>
        <span class="flight-type">${f.type==="arrival"?"IN":"OUT"}</span>
        <span class="flight-dist">${f.distanceKm}km</span>
        ${f.etaMinutes?`<span class="flight-eta">${f.etaMinutes}min</span>`:''}
      </div>`).join("")}
    </div>`;
}

// --- Research tab ------------------------------------------------------------
// The blueprint for people who want to change this board rather than just read
// it. Authored prose lives in research-data.js; everything factual about the
// build on screen is read from the live payload, so a dictionary row cannot
// outlive the feed it describes.

function localeText(field) {
  return field?.[state.lang] ?? field?.en ?? "";
}

// Worst status across the feeds a dictionary row depends on. A row that depends
// on two sources is only as good as its weaker one.
function dictStatus(payload, ids) {
  const byId = new Map((payload?.sources || []).map((s) => [s.id, s]));
  const found = ids.map((id) => byId.get(id) || { id, name: id, status: 'offline' });
  if (!found.length) return null;
  const rank = { live: 0, official: 1, partial: 2, reference: 3, fallback: 4, offline: 5, degraded: 5 };
  return found.reduce((worst, s) => ((rank[s.status] ?? 3) > (rank[worst.status] ?? 3) ? s : worst), found[0]);
}

function renderResearch(payload) {
  const el = $("researchPanel");
  if (!el || !payload) return;
  const researchButton = $('researchToolsOpen');
  if (researchButton) {
    researchButton.textContent = researchText('open', state.lang);
    researchButton.onclick = () => {
      $('viewTools').open = false;
      const context = padawanResearchContext(state.researchSelection, payload);
      openResearchTools({ system: 'padawan', lang: state.lang, context, returnFocus: $('viewToolsLabel') });
    };
  }
  const record = buildRecord(payload, {
    assetVersion: payload?.delivery?.assetVersion,
    builtAt: payload?.delivery?.snapshotBuiltAt,
  });
  const glyph = (status) => statusGlyph(status || "offline");

  const pillarsHtml = SYSTEM_BLUEPRINT.pillars.map((p) => `
    <div class="rp-pillar-card" data-pillar="${escapeHtml(p.id)}">
      <div class="rp-pillar-head">
        <span class="rp-pillar-badge">${escapeHtml(p.step)}</span>
        <div>
          <strong>${escapeHtml(localeText(p.title))}</strong>
          <span class="rp-pillar-role">${escapeHtml(localeText(p.role))}</span>
        </div>
      </div>
      <p class="rp-pillar-desc">${escapeHtml(localeText(p.desc))}</p>
      <div class="rp-pillar-rule"><em>${escapeHtml(localeText(p.rule))}</em></div>
    </div>`).join("");

  const lawsHtml = SYSTEM_BLUEPRINT.laws.map((law) => `
    <li class="rp-law-item">
      <strong>${escapeHtml(localeText(law.name))}:</strong>
      <span>${escapeHtml(localeText(law.text))}</span>
    </li>`).join("");

  const blueprintHtml = `
    <div class="rp-blueprint">
      <div class="rp-blueprint-lead">${escapeHtml(t("researchBlueprintDesc"))}</div>
      <div class="rp-schematic-wrap">
        <div class="rp-subhead">${escapeHtml(t("researchSchematicTitle"))}</div>
        <pre class="rp-schematic"><code>${escapeHtml(SYSTEM_BLUEPRINT.schematic)}</code></pre>
      </div>
      <div class="rp-subhead">${escapeHtml(t("researchPillarsTitle"))}</div>
      <div class="rp-pillars-grid">${pillarsHtml}</div>
      <div class="rp-subhead">${escapeHtml(t("researchLawsTitle"))}</div>
      <ul class="rp-laws-list">${lawsHtml}</ul>
    </div>`;

  const pipelineHtml = PIPELINE.map((p) => `
    <li class="rp-step">
      <span class="rp-step-n">${escapeHtml(p.step)}</span>
      <div class="rp-step-body">
        <strong>${escapeHtml(localeText(p.title))}</strong>
        <span>${escapeHtml(localeText(p.body))}</span>
      </div>
    </li>`).join("");

  const dictHtml = DICTIONARY.map((d) => {
    const src = dictionaryArtifact(payload, d.id, Date.now()) || dictStatus(payload, DICT_SOURCE_IDS[d.id] || []);
    return `
    <tr>
      <th scope="row">${escapeHtml(localeText(d.signal))}</th>
      <td>${escapeHtml(localeText(d.is))}</td>
      <td class="rp-limit">${escapeHtml(localeText(d.limit))}</td>
      <td class="rp-state"><span class="rp-glyph" data-tone="${statusTone(src?.status || "offline")}" title="${escapeHtml(src?.name || "")}">${glyph(src?.status)}</span></td>
    </tr>`;
  }).join("");

  const recipeHtml = RECIPES.map((r) => `
    <li class="rp-recipe">
      <span class="rp-want">${escapeHtml(localeText(r.want))}</span>
      <code class="rp-do">${escapeHtml(localeText(r.do))}</code>
    </li>`).join("");

  const omitHtml = OMISSIONS.map((o) => `<li>${escapeHtml(localeText(o))}</li>`).join("");
  const funnelHtml = FUNNEL.map((p, i) => `<li class="rp-step"><span class="rp-step-n">${escapeHtml(i + 1)}</span><div class="rp-step-body"><strong>${escapeHtml(localeText(p.title))}</strong><span>${escapeHtml(localeText(p.body))}</span></div></li>`).join('');
  const referenceHtml = RESEARCH_REFERENCES.map(r => `<li><a href="${safeUrl(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)}</a> · ${escapeHtml(localeText(r.applied))}</li>`).join('');
  const waterHtml = waterEvidenceHtml(payload);
  const kitang = waterEvidence(payload, "batu-kitang", Date.now());
  const discharge = payload.floodForecast;
  const kitangHtml = kitang?.level != null
    ? `<strong>${escapeHtml(num(kitang.level, 2))} m</strong> · ${escapeHtml(kitang.observedAt || "—")} MYT` : "—";
  const dischargeText = ["live", "partial"].includes(discharge?.status) ? riverOutlookText(discharge) : "—";
  const studyNewsHtml = `<li>${escapeHtml(boardText(
    "Historical press report, 22 February 2016. Utusan Borneo reported flooding in Kampung Batu Kitang after heavy rain and rising river levels. The article identifies the village. The reported extent has no verified boundary on this map.",
    "Laporan akhbar, 22 Februari 2016. Utusan Borneo melaporkan banjir di Kampung Batu Kitang selepas hujan lebat dan kenaikan paras sungai. Laporan menamakan kampung tersebut. Sempadan kawasan banjir belum disahkan pada peta ini.",
    "历史报道，2016 年 2 月 22 日。《Utusan Borneo》报道，暴雨和河水上涨后，Kampung Batu Kitang 发生洪灾。报道点名了该村。地图暂无经核实的淹水范围。"))}
      <a href="https://www.utusanborneo.com.my/2016/02/22/sejarah-buruk-berulang-kampung-batu-kitang-dilanda-banjir-besar" target="_blank" rel="noopener noreferrer">Utusan Borneo (BM) ↗︎</a></li>`;
  const caseStudy = `<details class="research-method"><summary>${escapeHtml(boardText("Follow the evidence at Batu Kitang", "Jejak bukti di Batu Kitang", "追溯 Batu Kitang 的证据"))}</summary>
    <ol>
      <li>${escapeHtml(boardText("DID iHYDRO supplies the station identity, water level, observation time and marks. The bake validates the reading and checks its age before the board can raise its posture.", "DID iHYDRO membekalkan identiti stesen, paras air, masa pemerhatian dan ambang. Semakan semasa penyediaan data mengesahkan bacaan dan umur data sebelum status dinaikkan.", "DID iHYDRO 提供测站身份、水位、观测时间和阈值。看板在提升警戒状态前会核验读数和时效。"))}
      ${kitangHtml} · <a href="https://ihydro.sarawak.gov.my/iHydro/en/map/maps.jsp" target="_blank" rel="noopener noreferrer">DID iHYDRO ↗︎</a></li>
      <li>${escapeHtml(boardText("GloFAS models river discharge in m³/s. The board displays the main run and the ensemble maximum separately.", "GloFAS memodelkan aliran sungai dalam m³/s. Papan memaparkan larian utama dan maksimum ensembel secara berasingan.", "GloFAS 以 m³/s 模拟河流流量。看板分别显示主预报和集合模拟的最高值。"))}
      ${escapeHtml(dischargeText)} · <a href="https://open-meteo.com/en/docs/flood-api" target="_blank" rel="noopener noreferrer">GloFAS / Open-Meteo ↗︎</a></li>
      ${studyNewsHtml}
    </ol></details>`;


  el.innerHTML = `
    <div class="rp-record">
      <span title="${escapeHtml(record.assetVersion || "")}">${escapeHtml(boardText("Build", "Binaan", "版本"))} <b>${escapeHtml(String(record.assetVersion || "—").slice(0, 8))}</b></span>
      <span>${escapeHtml(record.mode)}</span>
      <span>${escapeHtml(tFill("researchBuilt", { at: formatShortStamp(record.builtAt) }))}</span>
      <span><b>${record.live}/${record.total}</b> ${escapeHtml(t("researchSourcesLive"))}</span>
      <button type="button" id="copyEvidenceRecord" class="rp-copy">${escapeHtml(t("researchCopyRecord"))}</button>
      <button type="button" id="readEvidenceMethod" class="rp-copy">${escapeHtml(evidenceText('readMethod', state.lang))}</button>
    </div>

    <div class="section-label">${escapeHtml(evidenceText('evidence', state.lang))}</div>
    <ol class="rp-pipeline evidence-funnel">${funnelHtml}</ol>
    ${waterHtml}
    ${caseStudy}
    <details class="research-method"><summary>${escapeHtml(t("researchBlueprint"))}</summary>${blueprintHtml}</details>

    <details class="research-method"><summary>${escapeHtml(t("researchHowItWorks"))}</summary><ol class="rp-pipeline">${pipelineHtml}</ol></details>
    <div class="section-label">${escapeHtml(evidenceText('source', state.lang))}</div>
    <ul class="rp-omissions">${referenceHtml}</ul>

    <div class="section-label">${escapeHtml(t("researchDictionary"))}</div>
    <table class="rp-table">
      <thead><tr>
        <th>${escapeHtml(t("researchColSignal"))}</th>
        <th>${escapeHtml(t("researchColIs"))}</th>
        <th>${escapeHtml(t("researchColLimit"))}</th>
        <th><span class="sr-only">${escapeHtml(t("researchColState"))}</span></th>
      </tr></thead>
      <tbody>${dictHtml}</tbody>
    </table>

    <div class="section-label">${escapeHtml(t("researchRecipes"))}</div>
    <ul class="rp-recipes">${recipeHtml}</ul>

    <div class="section-label">${escapeHtml(t("researchOmissions"))}</div>
    <ul class="rp-omissions">${omitHtml}</ul>`;

  // A screenshot cannot be reproduced later. This copies the facts that can.
  $("readEvidenceMethod")?.addEventListener("click", () => openEvidenceDialog(evidenceText('source', state.lang), `<ol class="rp-pipeline evidence-funnel">${funnelHtml}</ol>${waterHtml}<h3>${escapeHtml(evidenceText('source', state.lang))}</h3><ul>${referenceHtml}</ul>`));
  $("copyEvidenceRecord")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const blob = {
      board: "Greater Kuching IOC",
      capturedAt: nowIso(),
      assetVersion: record.assetVersion,
      snapshotBuiltAt: record.builtAt,
      deliveryMode: record.mode,
      note: "A snapshot proves what the board showed at this moment. It does not archive upstream responses; re-capture rather than replay.",
      climate: {
        weather: { status: payload?.climate?.weather?.status, observedAt: payload?.climate?.weather?.observedAt || null, current: payload?.climate?.weather?.current || null },
        air: { status: payload?.climate?.air?.status, observedAt: payload?.climate?.air?.observedAt || null, current: payload?.climate?.air?.current || null },
      },
      sources: (payload?.sources || []).map((s) => ({ id: s.id, name: s.name, status: s.status, generatedAt: s.generatedAt || null })),
    };
    const text = JSON.stringify(blob, null, 2);
    navigator.clipboard?.writeText(text).then(
      () => { btn.textContent = t("researchCopied"); setTimeout(() => { btn.textContent = t("researchCopyRecord"); }, 1800); },
      () => { btn.textContent = t("researchCopyFailed"); setTimeout(() => { btn.textContent = t("researchCopyRecord"); }, 1800); },
    );
  });
}

function waterEvidenceHtml(payload) {
  const w = waterEvidence(payload, state.activeStation || null, Date.now());
  if (!w) return `<p>${escapeHtml(evidenceText('unknown', state.lang))} · DID iHYDRO</p>`;
  const copy = key => escapeHtml(evidenceText(key, state.lang));
  return `<section class="water-evidence"><h3>${copy('observation')} · ${escapeHtml(w.name)}</h3>
    <p><strong>${w.level == null ? '—' : num(w.level, 2) + ' m'}</strong> · ${escapeHtml(w.observedAt || '—')} MYT · ${copy(w.age.status)}${w.age.minutes == null ? '' : ' · ' + agoText(w.age.minutes)}</p>
    <p>${escapeHtml(w.source)} · ${copy('threshold')}: ${w.threshold == null ? '—' : num(w.threshold, 2) + ' m'} · ${copy('verify')}</p>
    <p>${copy('gaugeLimit')}</p><a href="https://ihydro.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">DID iHYDRO ↗︎</a></section>`;
}

function openEvidenceDialog(title, html) {
  let dialog = $('evidenceDialog');
  if (!dialog) {
    dialog = document.createElement('dialog'); dialog.id = 'evidenceDialog'; dialog.className = 'evidence-dialog';
    dialog.setAttribute('aria-labelledby', 'evidenceTitle'); document.body.appendChild(dialog);
  }
  dialog.innerHTML = `<header><h2 id="evidenceTitle">${escapeHtml(title)}</h2><button type="button" data-close>${escapeHtml(evidenceText('close', state.lang))}</button></header>${html}`;
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  if (!dialog.open) dialog.showModal();
  return dialog;
}

function openLocalityEvidence(code) {
  const item = state.payload?.mppLocalities?.items?.find(x => x.code === code);
  const e = localityEvidence(item, state.payload, Date.now());
  if (!e) return;
  setActiveWard(e.ward);
  state.activeLocality = e.code;
  state.researchSelection = { kind: 'locality', id: e.code };
  const copy = key => escapeHtml(evidenceText(key, state.lang));
  const dialog = openEvidenceDialog(evidenceText('title', state.lang), `<p><strong>${escapeHtml(e.name)}</strong> · ${escapeHtml(e.code)}</p>
    <p>${e.ward ? 'MPP · ' + escapeHtml(e.ward) : copy('unknownWard')}${e.constituency ? ' · ' + escapeHtml(e.constituency) : ''}</p>
    <p>${copy('noPoint')}</p><h3>${copy('regional')}</h3>${waterEvidenceHtml(state.payload)}
    <p>Open-Meteo · ${copy(e.weather.status)} · ${escapeHtml(e.weather.observedAt || '—')} MYT</p><p>${copy('modelLimit')}</p>
    <p>${copy('change')}</p><h3>${copy('news')}</h3>
    ${e.news.length ? `<ul>${e.news.map(n => `<li><a href="${safeUrl(n.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(n.title)}</a> · ${escapeHtml(n.source || '')} · ${escapeHtml(n.publishedAt || '—')}</li>`).join('')}</ul>` : `<p>${copy('noNews')}</p>`}
    <p>${copy(e.reportStatus !== 'live' ? 'noReports' : 'reports')}</p>
    <h3>${copy('next')}</h3><p>${copy('nextText')}</p>
    <p><a href="https://mpp.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">MPP ↗︎</a> · <a href="https://talikhidmat.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">Talikhidmat ↗︎</a></p>`);
  dialog.addEventListener("close", () => {
    // Ward selection replaces the locality rows. Restore focus to the new
    // button for this record, rather than the detached original opener.
    if (document.querySelector("dialog[open]")) return;
    const row = [...document.querySelectorAll("#localityList .locality-row")]
      .find(node => node.dataset.code === e.code);
    (row?.querySelector(".locality-evidence-open") || document.querySelector('.tray-tab[data-pane="localities"]'))?.focus();
  }, { once: true });
  const investigate = document.createElement('button');
  investigate.type = 'button'; investigate.textContent = researchText('open', state.lang);
  investigate.addEventListener('click', () => openResearchTools({ system: 'padawan', lang: state.lang, context: { label: e.name } }));
  $('evidenceDialog').appendChild(investigate);
}

function reliefStatusText(centres) {
  return centres?.status === "live" && Number.isInteger(centres.localOpen)
    ? boardText(`Open JKM relief centres: ${centres.localOpen}`, `Pusat pemindahan JKM dibuka: ${centres.localOpen}`, `开放的 JKM 疏散中心：${centres.localOpen}`)
    : boardText("Open relief centres could not be verified", "Pusat pemindahan yang dibuka belum dapat disahkan", "暂无法核实开放的疏散中心");
}

function renderSourceList(payload) {
  const rank = { offline: 0, degraded: 1, live: 2, official: 3 };
  const byTrouble = [...(payload.sources || [])].sort((x, y) => rank[sourceStatusBucket(x.status)] - rank[sourceStatusBucket(y.status)]);
  $("sourceList").innerHTML = byTrouble.map(s=>`
      <div class="source-item">
        <div class="source-copy">
          <span class="source-name">${escapeHtml(s.name)}</span>
          <span class="source-detail">${escapeHtml(s.id === "jkm-pps" ? reliefStatusText(payload.reliefCentres) : s.detail || "")}
            ${s.id === "jkm-pps" ? '<a href="https://infobencanajkmv2.jkm.gov.my/" target="_blank" rel="noopener noreferrer">JKM InfoBencana ↗︎</a>' : ""}
          </span>
        </div>
        <div class="source-meta">
          <span class="source-status" data-status="${escapeHtml(s.status)}">${escapeHtml(sourceStatusText(s.status))}</span>
          <span class="source-updated">${(s.generatedAt ? formatShortStamp(s.generatedAt) : "—")}</span>
        </div>
      </div>`).join("");
}

function renderSourceMatrix(payload) {
  const el = $("sourceMatrix");
  if (!el) return;

  const sources = payload.sources || [];
  const counts = { live: 0, official: 0, degraded: 0, offline: 0 };
  sources.forEach((source) => {
    counts[sourceStatusBucket(source.status)] += 1;
  });

  const degraded = sources.filter((source) => ["fallback", "offline", "reference", "curated", "partial", "unavailable", "unconfigured", "retained"].includes(source.status))
    .sort((x, y) => (sourceStatusBucket(y.status) === "offline") - (sourceStatusBucket(x.status) === "offline")).slice(0, 4);
  const degradedMarkup = degraded.length
    ? degraded.map((source) => `<span class="source-chip" data-status="${escapeHtml(source.status)}">${escapeHtml(source.name)} · ${escapeHtml(sourceStatusText(source.status))}</span>`).join("")
    : `<span class="source-chip" data-status="live">${escapeHtml(boardText("No source is missing", "Tiada sumber yang hilang", "没有缺失的来源"))}</span>`;

  el.innerHTML = `
    <div class="source-matrix-grid">
      <div class="source-matrix-card" data-tone="live"><strong>${counts.live}</strong><span>${escapeHtml(boardText("Live", "Langsung", "实时"))}</span></div>
      <div class="source-matrix-card" data-tone="official"><strong>${counts.official}</strong><span>${escapeHtml(boardText("Official", "Rasmi", "官方"))}</span></div>
      <div class="source-matrix-card" data-tone="degraded"><strong>${counts.degraded}</strong><span>${escapeHtml(boardText("Partial or stored", "Separa atau disimpan", "部分或存档"))}</span></div>
      <div class="source-matrix-card" data-tone="offline"><strong>${counts.offline}</strong><span>${escapeHtml(boardText("Not available", "Tidak tersedia", "不可用"))}</span></div>
    </div>
    <div class="source-chip-row">${degradedMarkup}</div>`;
}

function renderNewsIntake(news) {
  const el = $("newsIntakePanel");
  if (!el) return;
  const lanes = [
    { code: "official", label: boardText("Official", "Rasmi", "官方"), badge: "OFF", count: news.counts?.official ?? news.items.filter((item) => item.isOfficial).length },
    { code: "en", label: boardText("English", "Inggeris", "英文"), badge: "EN", count: news.counts?.en ?? news.items.filter((item) => item.language === "en").length },
    { code: "ms", label: boardText("Malay", "Melayu", "马来文"), badge: "BM", count: news.counts?.ms ?? news.items.filter((item) => item.language === "ms").length },
    { code: "zh", label: boardText("Chinese", "Cina", "中文"), badge: "ZH", count: news.counts?.zh ?? news.items.filter((item) => item.language === "zh").length },
  ];
  // The rail reserves a fixed share of the one-screen column. Showing three
  // headlines left roughly 690px of empty panel below them on a tall window,
  // because nothing else in this rail grows. Show what is already in the
  // window — operator notices first, then the rest — and let CSS scroll the
  // list if the column turns out to be shorter than the content.
  const seen = new Set();
  const queue = [...(news.operatorItems || []), ...(news.items || [])]
    .filter((item) => {
      const key = item?.title + "|" + (item?.source || "");
      if (!item || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 14);
  const operatorItems = queue;
  // Language lanes already include official notices, so take them out of the press count.
  const official = lanes[0].count, press = Math.max(0, lanes[1].count + lanes[2].count + lanes[3].count - official);
  // "curated" and all-zero lanes both mean no feed answered: what follows is stored.
  const stored = news.status === "curated" || lanes.every((lane) => !lane.count);
  const note = stored
    ? boardText("News feeds did not answer. These are stored headlines; check each date.", "Sumber berita tidak menjawab. Ini tajuk yang disimpan; semak setiap tarikh.", "新闻来源无响应。以下为存档标题，请核对日期。")
    : boardText(`${official} official notices and ${press} press items in this window.`, `${official} notis rasmi dan ${press} berita dalam tempoh ini.`, `当前窗口内有 ${official} 则官方通告和 ${press} 条新闻。`);
  const hidden = Math.max(0, (news.items?.length || 0) - operatorItems.length);
  el.innerHTML = `
    <div class="news-intake-grid">
      ${lanes.map((lane) => `
        <div class="news-intake-card">
          <span class="news-intake-badge">${lane.badge || lane.code.toUpperCase()}</span>
          <strong>${lane.count}</strong>
          <span>${lane.label}</span>
        </div>`).join("")}
    </div>
    <div class="news-intake-note">${escapeHtml(note)}${hidden && !stored ? ` ${escapeHtml(tFill("newsMoreInWindow", { n: hidden }))}` : ""}</div>
    <div class="news-intake-list">
      ${operatorItems.map((item) => `
        <article class="news-intake-item">
          <div class="news-intake-item-head">
            <span class="news-intake-badge">${escapeHtml(item.languageBadge || (item.isOfficial ? "OFF" : "EN"))}</span>
            <strong>${escapeHtml(item.source)}</strong>
            <span>${formatShortStamp(item.publishedAt)}</span>
          </div>
          <div class="news-intake-title">${escapeHtml(item.title)}</div>
        </article>`).join("")}
    </div>`;
}

function renderIntelPanel(payload) {
  renderEconBand(payload.exchange);
  renderGroundPulse(payload.groundPulse);
  renderNewsDigest(payload.news);
  renderTrendsBand(payload.trends);
}

function renderEconBand(exchange) {
  const el = $("econBand");
  if (!el) return;
  const data = exchange ?? noRates();
  const fxPairs = data.pairs ?? [];
  // Macro pills only when the payload carries a sourced macro block. The old
  // hard-coded GDP/CPI figures were shown permanently with official-looking
  // periods and no source (audit 29 Sep 2026).
  const macro = data.macro?.source ? [
    { value: `${Number(data.macro.gdpGrowthPct).toFixed(1)}%`, label: `MY GDP growth · ${escapeHtml(data.macro.period || "")}` },
    { value: `${Number(data.macro.cpiInflationPct).toFixed(1)}%`, label: `CPI inflation · ${escapeHtml(data.macro.period || "")}` },
  ] : [];
  if (!fxPairs.length && !macro.length) { el.innerHTML = `<div class="cov-note">${escapeHtml(t("feedUnavailable"))}</div>`; return; }
  el.innerHTML = [
    ...fxPairs.map(p => `
      <div class="econ-pill">
        <span class="econ-pill-value">${escapeHtml(p.code)} ${escapeHtml(p.rate)}</span>
        <span class="econ-pill-label">${escapeHtml(boardText("per 1 MYR", "bagi 1 MYR", "每 1 MYR"))}</span>
      </div>`),
    ...macro.map(m => `
      <div class="econ-pill econ-macro">
        <span class="econ-pill-value">${m.value}</span>
        <span class="econ-pill-label">${m.label}</span>
      </div>`),
  ].join("");
}

function renderNewsDigest(news) {
  const el = $("newsDigest");
  if (!el || !news) return;
  const tabs = [
    { code: "en",  label: "EN" },
    { code: "ms",  label: "BM" },
    { code: "zh",  label: "ZH" },
  ];

  const renderTab = (code) => {
    el.dataset.tab = code;
    const items = (news.items ?? []).filter(i => i.language === code).slice(0, 5);
    el.querySelector(".news-digest-list").innerHTML = items.length
      ? items.map(i => `
          <div class="news-digest-item">
            <span class="news-digest-badge">${escapeHtml(i.source?.slice(0, 12) ?? code.toUpperCase())}</span>
            <span class="news-digest-title" title="${escapeHtml(i.title)}">${escapeHtml(i.title)}</span>
            <span class="news-digest-time">${formatShortStamp(i.publishedAt)}</span>
          </div>`).join("")
      : `<div class="news-digest-item"><span class="news-digest-title" style="color:var(--soft)">${escapeHtml(boardText("No headlines in this language now.", "Tiada tajuk dalam bahasa ini sekarang.", "目前没有该语言的新闻。"))}</span></div>`;
    el.querySelectorAll(".news-digest-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.lang === code));
  };

  el.innerHTML = `
    <div class="news-digest-tabs">
      ${tabs.map(t => `<button class="news-digest-tab" data-lang="${t.code}">${t.label}</button>`).join("")}
    </div>
    <div class="news-digest-list"></div>`;

  // The tab someone chose stays; until then, headlines follow the board language.
  renderTab(el.dataset.tab && el.dataset.chosen ? el.dataset.tab : state.lang);
  el.onclick = (event) => {
    const btn = event.target.closest(".news-digest-tab");
    if (!btn) return;
    el.dataset.chosen = "1";
    renderTab(btn.dataset.lang);
  };
}

function renderTrendsBand(trends) {
  const el = $("trendsBand");
  if (!el) return;
  const items = (trends?.items ?? []).slice(0, 5);
  if (!items.length) { el.innerHTML = ""; return; }
  el.innerHTML = `
    <div class="trends-band-head">Google Trends · Kuching / Malaysia</div>
    ${items.map((t, i) => `
      <div class="trend-row ${(t.locality?.score ?? 0) >= 2 ? "local" : ""}">
        <span class="trend-rank">${i + 1}</span>
        <span class="trend-term">${escapeHtml(t.title)}</span>
        <span class="trend-traffic">${escapeHtml(t.trafficLabel ?? "")}</span>
      </div>`).join("")}`;
}

function renderGroundPulseSparkline(history) {
  // Need at least 3 points to draw a meaningful trend.
  if (!Array.isArray(history) || history.length < 3) return "";
  const values = history.map((h) => Number(h.mentions24h) || 0);
  const max = Math.max(1, ...values);
  const w = 40;
  const h = 12;
  const step = w / Math.max(1, values.length - 1);
  const points = values
    .map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * h).toFixed(1)}`)
    .join(" ");
  const last = values[values.length - 1];
  const peak = last >= max * 0.66 && max > 0;
  return `<svg class="gp-spark ${peak ? "is-peak" : ""}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="1" />
  </svg>`;
}

function renderGroundPulseDelta(history, current) {
  // Compare current 24h count to ~24h ago (5 points back at 6h cadence) or
  // fall back to first point in window. Returns a styled chip or "".
  if (!Array.isArray(history) || history.length < 2) return "";
  const lookback = history[Math.max(0, history.length - 5)];
  const past = Number(lookback?.mentions24h) || 0;
  const now = Number(current) || 0;
  const diff = now - past;
  if (diff === 0) return `<span class="gp-delta is-flat" title="Flat vs ~24h ago">±0</span>`;
  const sign = diff > 0 ? "+" : "";
  const tone = diff > 0 ? "up" : "down";
  return `<span class="gp-delta is-${tone}" title="vs ~24h ago (${past} → ${now})">${sign}${diff}</span>`;
}

function renderGroundPulse(groundPulse) {
  const el = $("groundPulse");
  if (!el) return;
  if (!groundPulse || !Array.isArray(groundPulse.lanes) || groundPulse.lanes.length === 0) {
    el.innerHTML = "";
    return;
  }
  const totals = groundPulse.totals || { mentions: 0, last24h: 0 };
  const laneCards = groundPulse.lanes.map((lane) => {
    const headlines = (lane.headlines || []).map((h) => {
      const stamp = formatShortStamp(h.publishedAt) || "";
      const badge = h.isOfficial ? boardText("OFFICIAL", "RASMI", "官方") : (h.languageBadge || (h.language || "EN").toUpperCase());
      const safeTitle = escapeHtml(h.title || "").slice(0, 140);
      const href = h.url ? `href="${safeUrl(h.url)}" target="_blank" rel="noopener"` : "";
      return `
        <li class="gp-item">
          <span class="gp-badge">${escapeHtml(badge)}</span>
          <a class="gp-title" ${href}>${safeTitle}</a>
          <span class="gp-meta">${escapeHtml(h.source || "")}${stamp ? ` · ${stamp}` : ""}</span>
        </li>`;
    }).join("");

    const trendChips = (lane.trendMatches || []).map((t) => {
      const label = t.trafficLabel ? `${t.term} · ${t.trafficLabel}` : t.term;
      return `<span class="gp-trend" title="${escapeHtml(t.newsTitle || "")}">${escapeHtml(label)}</span>`;
    }).join("");

    const empty = !(lane.headlines || []).length && !(lane.trendMatches || []).length;
    const spark = renderGroundPulseSparkline(lane.history);
    const delta = renderGroundPulseDelta(lane.history, lane.last24hCount);
    return `
      <article class="gp-lane" data-lane="${lane.key}">
        <header class="gp-lane-head">
          <span class="gp-lane-label">${escapeHtml(lane.label)}</span>
          <span class="gp-lane-trend">${spark}${delta}</span>
          <span class="gp-lane-count">${lane.last24hCount || 0}<span class="gp-unit">·24h</span> / ${lane.mentionCount || 0}<span class="gp-unit">·14d</span></span>
        </header>
        <div class="gp-narrative">${lane.last24hCount || lane.headlines?.length ? escapeHtml(lane.narrative || "") : escapeHtml(boardText("Nothing new in 24 hours.", "Tiada yang baharu dalam 24 jam.", "24 小时内无新报道。"))}</div>
        ${trendChips ? `<div class="gp-trends">${trendChips}</div>` : ""}
        ${empty ? "" : `<ul class="gp-list">${headlines}</ul>`}
      </article>`;
  }).join("");

  el.innerHTML = `
    <div class="gp-head">
      <div class="gp-kicker">${escapeHtml(boardText("IN THE NEWS, BY PLACE", "DALAM BERITA, MENGIKUT TEMPAT", "各地新闻"))}</div>
      <div class="gp-totals">${boardText(`${totals.last24h} news mentions in 24 hours · ${totals.mentions} in 14 days`, `${totals.last24h} sebutan berita dalam 24 jam · ${totals.mentions} dalam 14 hari`, `24 小时内 ${totals.last24h} 条提及 · 14 天内 ${totals.mentions} 条`)}</div>
    </div>
    <div class="gp-lanes">${laneCards}</div>`;
}

// ── Flood Risk Matrix (IOC 2.1) ────────────────────────────────────────────
// One verb for the flood card, so the header can tell when it would only repeat it.
function floodCardVerb(payload) {
  const band = payload?.floodAction?.band;
  return dataHealth(payload, state.scope).uncertain && !["act", "prepare"].includes(band)
    ? boardText("Verify river readings", "Sahkan bacaan sungai", "核实河流水位")
    : floodActionVerb(payload) || "Check river conditions";
}

// iHYDRO writes 21-12-2026 16:00. People read "21 Dec, 16:00".
function observedText(value) {
  const m = /^(\d\d)-(\d\d)-(\d{4}) (\d\d):(\d\d)$/.exec(value || "");
  if (!m) return value || "";
  const day = new Date(Date.UTC(+m[3], m[2] - 1, +m[1]));
  if (day.getUTCDate() !== +m[1] || day.getUTCMonth() !== m[2] - 1) return value; // never invent a date
  const label = new Intl.DateTimeFormat({ ms: "ms-MY", zh: "zh-CN" }[state.lang] || "en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(day);
  return `${label}${state.lang === "zh" ? "" : ","} ${m[4]}:${m[5]}`;
}
// Kuching first, then colour: an advisory never hides a red warning here.
function leadBulletin(items) {
  const score = (b) => { const x = `${b?.heading || ""} ${b?.text || ""}`;
    return (/kuching/i.test(x) ? 6 : /sarawak/i.test(x) ? 3 : 0) + (/\bred\b/i.test(x) ? 3 : /\borange\b/i.test(x) ? 2 : /\byellow\b/i.test(x) ? 1 : 0) - (/advisory/i.test(b?.heading || "") ? 1 : 0); };
  return [...(items || [])].sort((a, b) => score(b) - score(a))[0];
}
// The official title says what the warning is; a count does not.
function metReason(item) {
  const title = String((state.lang === "ms" && item?.headingBm) || item?.heading || "").trim();
  if (!title) return "";
  const plain = title !== title.toUpperCase() ? title : (title[0] + title.slice(1).toLowerCase())
    .replace(/\b(malaysia|sarawak|sabah|kuching|serian|samarahan|betong|sri aman|sibu|mukah|bintulu|miri|limbang|kapit|sarikei|labuan)\b/g, (w) => w.replace(/\b\w/g, (c) => c.toUpperCase()))
    .replace(/\b(met|mmd|td|ts|\d+w)\b/g, (w) => w.toUpperCase());
  const end = healthModule.malaysiaTime(item.validTo);
  if (!Number.isFinite(end)) return plain;
  const [y, m, d, h, min] = new Date(end + 8 * 3600000).toISOString().split(/\D/);
  const until = observedText(`${d}-${m}-${y} ${h}:${min}`);
  return `${plain} · ${boardText(`until ${until}`, `hingga ${until}`, `有效至${until}`)}`;
}
function humanDates(text) {
  return String(text || "").replace(/\d\d-\d\d-\d{4} \d\d:\d\d/g, observedText)
    .replace(/\((\d{1,2})\/(\d{1,2})\)/g, (whole, d, m) => {
      const raw = `${d.padStart(2, "0")}-${m.padStart(2, "0")}-2028 00:00`, said = observedText(raw); // leap year; the year is not shown
      return said === raw ? whole : `(${said.replace(/,? 00:00$/, "")})`;
    });
}

function floodActionVerb(payload) {
  const fa = payload?.floodAction;
  if (!fa) return null;
  const lang = state.lang || "en";
  if (lang === "ms") return fa.verbBm || fa.verb;
  if (lang === "zh") return fa.verbZh || fa.verb;
  return fa.verb;
}

// The rule ships its reason, drivers and checklist in all three languages.
// One colour per gauge band, everywhere on the board.
const BAND_COLORS = { danger: "#d32f2f", warning: "#ef6c00", alert: "#f2b705", normal: "#7fcfa6", reference: "#8aa2c8" };
const cap = (band) => ({ normal: "Normal", alert: "Alert", warning: "Warning", danger: "Danger" })[band] || "Unknown";
function floodActionText(fa) { return fa && fa.i18n?.[state.lang] ? { ...fa, ...fa.i18n[state.lang] } : fa; }

const SHELTER_NAMES = {
  "pps-kuching-1": { ms: "PPS sementara Kuching (sekolah / dewan)", zh: "古晋临时疏散中心（学校／民众会堂）" },
  "pps-bau": { ms: "PPS daerah Bau", zh: "石隆门（Bau）县疏散中心" },
  "sk-beradek": { ms: "Pusat Pemindahan Kekal SK Beradek (PPKB)", zh: "SK Beradek 永久疏散中心（PPKB）" },
};
const CONTACT_NAMES = {
  999: { ms: "Kecemasan (Polis / Bomba / Ambulans)", zh: "紧急求助（警察／消防／救护车）" },
  jpam: { ms: "Pertahanan Awam (JPAM Sarawak)", zh: "民防部队（JPAM 砂拉越）" },
  did: { ms: "JPS Sarawak (operasi iHYDRO)", zh: "砂拉越水利灌溉局（iHYDRO）" },
  mpp: { ms: "Majlis Perbandaran Padawan", zh: "巴达旺市议会" },
};

// FloodDash-style action card — verb first, then checklist / shelters / hotlines.
// The level on DID's own scale: how far to the next line, and which way it is moving.
function ladderHtml(s) {
  // An old or kept reading gets no bar: a bar reads as "now".
  const l = s && !s.kept && !observationHealth(s).uncertain && riverLadder(s);
  if (!l) return "";
  const line = { alert: t("gaugeAlert"), warning: t("gaugeWarning"), danger: t("gaugeDanger") }[l.band];
  const gap = l.over
    ? boardText(`${l.gapM} m above ${line}`, `${l.gapM} m melebihi ${line}`, `超过${line} ${l.gapM} 米`)
    : boardText(`${l.gapM} m below ${line}`, `${l.gapM} m di bawah ${line}`, `距${line} ${l.gapM} 米`);
  const c = riverChange(s), since = c ? observedText(c.since) : "";
  const moved = !c ? "" : c.cm === 0
    ? boardText(`no change since ${since}`, `tiada perubahan sejak ${since}`, `较 ${since} 无变化`)
    : `${c.cm > 0 ? "▲" : "▼"} ${Math.abs(c.cm)} cm ${boardText(`since ${since}`, `sejak ${since}`, `（较 ${since}）`)}`;
  return `<div class="ladder" data-band="${escapeHtml(s.band || "reference")}" aria-hidden="true"><i class="ladder-fill" style="width:${l.fill}%"></i>${l.marks.map((m) => `<i class="ladder-mark" data-band="${m.band}" style="left:${m.at}%"></i>`).join("")}</div>`
    + `<div class="ladder-says"><span>${escapeHtml(gap)}</span>${moved ? `<span data-way="${c.cm > 0 ? "up" : c.cm < 0 ? "down" : "flat"}">${escapeHtml(moved)}</span>` : ""}</div>`;
}

function renderFloodAction(payload) {
  const el = $("floodActionCard");
  if (!el) return;
  const fa = floodActionText(payload?.floodAction);
  if (!fa) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.dataset.band = fa.band || "normal";
  const health = dataHealth(payload, state.scope);
  const coverageWarning = state.lang === "ms" ? "Sahkan keadaan sungai — data tidak lengkap atau lama." : state.lang === "zh" ? "请核实河流情况：数据不完整或已过时。" : "Verify river conditions — data incomplete or outdated.";
  const verb = floodCardVerb(payload);
  // When air or weather holds the headline, this tile is supporting evidence.
  const leads = $("verdictBar")?.dataset.repeats !== "false";
  const checking = health.uncertain && !["act", "prepare"].includes(fa.band);
  if (checking && fa.band === "normal") el.dataset.band = "watch"; // green would read as all-clear
  const checklist = (fa.checklist || []).map((item, i) => `<li${i || !leads ? "" : ' data-rank="3"'}>${escapeHtml(item)}</li>`).join("");
  const reality = fa.realityCheck || {};
  const headlines = (reality.headlines || []).slice(0, 2).map((h) =>
    h.url
      ? `<a href="${safeUrl(h.url)}" target="_blank" rel="noopener">${escapeHtml(h.title)}</a>`
      : escapeHtml(h.title),
  ).join(" · ");
  const hotlines = (fa.hotlines || []).slice(0, 4).map((h) => {
    const href = h.number ? `tel:${String(h.number).replace(/[^0-9+]/g, "")}` : safeUrl(h.url);
    const right = h.number || boardText("Open", "Buka", "打开");
    return `<a class="fa-hotline" href="${href}" ${h.url && !h.number ? 'target="_blank" rel="noopener"' : ""}><span><strong>${escapeHtml(CONTACT_NAMES[h.id]?.[state.lang] || h.label)}</strong></span><span>${escapeHtml(right)}</span></a>`;
  }).join("");
  const shelters = (fa.shelters || []).slice(0, 3).map((s) =>
    `<a class="fa-shelter" href="${safeUrl(s.maps || "#")}" target="_blank" rel="noopener"><span><strong>${escapeHtml(SHELTER_NAMES[s.id]?.[state.lang] || s.name)}</strong><br>${escapeHtml(s.area)} · ${escapeHtml(s.status === "standby" ? boardText("opens only on order", "dibuka atas arahan sahaja", "接到指令后才开放") : boardText("planned; opening not confirmed", "dirancang; pembukaan belum disahkan", "规划中；尚未确认启用"))}</span><span>${escapeHtml(boardText("Map", "Peta", "地图"))}</span></a>`,
  ).join("");
  const stations = payload?.infobanjir?.stations || [];
  // The gauge shown under the reason is the one the reason names.
  const pathStation = stations.find((station) => station.name && String(fa.reason || "").includes(station.name))
    || (fa.worstStation && stations.find((station) => station.id === fa.worstStation.id))
    || stations.find((station) => station.focus === "padawan")
    || null;
  const bandWord = { normal: t("gaugeNormal"), alert: t("gaugeAlert"), warning: t("gaugeWarning"), danger: t("gaugeDanger") }[pathStation?.band];
  const level = pathStation?.waterLevelM != null
    ? [`${pathStation.waterLevelM} m`, bandWord, observedText(pathStation.observedAt)].filter(Boolean).join(" · ")
    : boardText("No recent reading", "Tiada bacaan terkini", "暂无近期读数");
  const cause = fa.reasonCode === "model-worst-case" ? riverOutlookText(payload.floodForecast) : humanDates(fa.reason);
  // "Verify" is explained by the readings, not by the season.
  const [reason, caution] = checking ? [coverageWarning, cause] : [cause || coverageWarning, health.uncertain ? coverageWarning : ""];
  // Everything else that could change the picture; the reason line already has the first.
  const others = (fa.drivers || []).filter((driver) => driver !== fa.reason && !/\bMET\b|气象局/.test(driver)).slice(0, 2);
  // When the reason names the gauge, its bar belongs there and is not repeated below.
  const named = pathStation?.name && reason.includes(pathStation.name) ? ladderHtml(pathStation) : "";
  // A full tide slows the rivers' way out, so the next one is worth knowing while a gauge is up.
  const high = fa.band !== "normal" && payload.tide?.status === "live"
    && (payload.tide.highs || []).find((h) => { const wait = Date.parse(h.t) - Date.now(); return wait > 0 && wait < 24 * 3600000; });
  const when = high ? new Date(high.t).toLocaleString({ ms: "ms-MY", zh: "zh-CN" }[state.lang] || "en-GB", { timeZone: "Asia/Kuching", weekday: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const tideLine = high ? boardText(`High tide at the river mouth ${when} (model)`, `Air pasang di muara sungai ${when} (model)`, `河口高潮 ${when}（模型）`) : "";
  const watchFor = [...others, tideLine, metSummary(warningHealth(payload.metWarnings))].filter(Boolean).join(" · ");
  const snapped = pathStation?.catchment?.status === "snapped";
  const pathText = snapped ? boardText(`${pathStation.catchment.totalLengthKm} km of mapped drains and rivers`, `${pathStation.catchment.totalLengthKm} km parit dan sungai dipetakan`, `已绘制的排水道和河流共 ${pathStation.catchment.totalLengthKm} 公里`) : "";
  const traceButton = pathStation && snapped
    ? `<button class="fa-path-button" type="button" data-station="${escapeHtml(pathStation.id)}">${escapeHtml(boardText("Show on map", "Tunjuk pada peta", "在地图上显示"))} <span>↗︎</span></button>`
    : "";

  el.innerHTML = `
    <div class="fa-kicker">${t("floodAction")}</div>
    <div class="fa-verb"${leads ? ' data-rank="1"' : ""}>${escapeHtml(verb)}</div>
    <div class="fa-reason"${leads ? ' data-rank="2"' : ""}>${escapeHtml(reason)}</div>
    ${named ? `<div class="fa-ladder">${named}<div class="fa-when">${escapeHtml(observedText(pathStation.observedAt))} · DID</div></div>` : ""}
    ${caution && caution !== reason ? `<div class="fa-caution">${escapeHtml(caution)}</div>` : ""}
    <ul class="fa-checklist">${checklist}</ul>
    <div class="fa-story" aria-label="${escapeHtml(boardText("River situation", "Keadaan sungai", "河流情况"))}">
      ${named ? "" : `<div class="fa-story-row"><span>${escapeHtml(boardText("River now", "Sungai kini", "当前水位"))}</span><strong>${escapeHtml(pathStation?.name || "—")}</strong><p>${escapeHtml(level)}</p>${ladderHtml(pathStation)}</div>`}
      <div class="fa-story-row"><span>${escapeHtml(boardText("Also watch", "Pantau juga", "另请留意"))}</span><p>${escapeHtml(watchFor)}</p></div>
      ${snapped ? `<div class="fa-story-row fa-story-path"><span>${escapeHtml(boardText("Waterways", "Saluran air", "水道"))}</span><p>${escapeHtml(pathText)}</p>${traceButton}</div>` : ""}
    </div>
    <div class="fa-meta"><span>${escapeHtml(boardText(`${health.count - health.outdatedReadings} of ${health.total} gauges read in the last 2 hours. Attention score ${fa.score ?? "—"} of 100, set by this board. Follow DID, MET Malaysia and district orders.`, `${health.count - health.outdatedReadings} daripada ${health.total} tolok dibaca dalam 2 jam lalu. Skor perhatian ${fa.score ?? "—"} daripada 100, ditetapkan oleh papan ini. Ikut arahan JPS, MET Malaysia dan daerah.`, `过去2小时内有 ${health.count - health.outdatedReadings}/${health.total} 个监测站读数。关注分 ${fa.score ?? "—"}/100，由本看板设定。请遵照水利局、气象局和县署的指示。`))}</span></div>
    <details class="fa-details"${el.querySelector(".fa-details")?.open ? " open" : ""}>
      <summary>${escapeHtml(boardText("Contacts and shelters", "Hubungan dan pusat pemindahan", "联络与疏散中心"))}</summary>
      <div class="fa-reality" data-verdict="${escapeHtml(reality.verdict || "CALM")}">
        ${escapeHtml(boardText(`Highest river reading: ${t("gauge" + cap(reality.measuredBand))}. Local flood headlines: ${reality.newsCount ?? 0}.`, `Bacaan sungai tertinggi: ${t("gauge" + cap(reality.measuredBand))}. Tajuk berita banjir tempatan: ${reality.newsCount ?? 0}.`, `最高河流读数：${t("gauge" + cap(reality.measuredBand))}。本地水灾新闻：${reality.newsCount ?? 0} 条。`))}
        ${headlines ? `<div>${headlines}</div>` : ""}
      </div>
      <div class="fa-kicker">${escapeHtml(boardText("Call these numbers", "Hubungi nombor ini", "请拨打以下电话"))}</div>
      <div class="fa-hotlines">${hotlines}</div>
      <div class="fa-kicker fa-subsection">${escapeHtml(boardText("Shelters / PPS", "Pusat pemindahan (PPS)", "疏散中心（PPS）"))}</div>
      <div class="fa-shelters">${shelters}</div>
    </details>
    <div class="fa-source">Source: <a href="${safeUrl(fa.sourceUrl || "https://ihydro.sarawak.gov.my/")}" target="_blank" rel="noopener">${escapeHtml(fa.source || "DID Sarawak iHYDRO")}</a></div>`;

  el.querySelector(".fa-path-button")?.addEventListener("click", () => {
    const station = stations.find((item) => item.id === pathStation?.id);
    if (!station) return;
    if (station.lat != null && station.lon != null && state.map) state.map.setView([station.lat, station.lon], 14);
    const colors = BAND_COLORS;
    openWaterPath(station, colors[station.band] || "#8aa2c8");
  });
}

function renderHydroGauges(payload) {
  const el = $("hydroGaugePanel");
  if (!el) return;
  const ib = payload?.infobanjir;
  const stations = (ib?.stations || [])
    .filter((s) => s.focus === "padawan" || ["alert", "warning", "danger"].includes(s.band))
    // Highest first, so a cut-off can only ever drop a calm gauge.
    // Among equals, the wettest today comes first.
    .sort((a, b) => (BAND_TONE_ORDER[a.band] ?? 9) - (BAND_TONE_ORDER[b.band] ?? 9) || (b.rainfallTodayMm || 0) - (a.rainfallTodayMm || 0))
    .slice(0, 12);
  if (!stations.length) {
    el.innerHTML = `<div class="hg-head"><span class="hg-title">${t("hydroGauges")}</span></div><div class="hg-empty">No live river gauges in this cycle.</div>`;
    return;
  }
  const bandHuman = {
    normal: t("gaugeNormal"),
    alert: t("gaugeAlert"),
    warning: t("gaugeWarning"),
    danger: t("gaugeDanger"),
    reference: t("gaugeUnknown"),
  };
  const row = (s) => {
    const observation = observationHealth(s);
    const age = observation.ageMinutes === null ? t("observationUnknown")
      : observation.status === "future" ? t("observationFuture")
      : agoText(observation.ageMinutes);
    const seen = observedText(s.observedAt);
    const timeLabel = seen ? `${seen} · ${age}` : s.waterLevelM == null ? "" : t("observationUnknown");
    const ladder = ladderHtml(s);
    const thr = ladder ? "" : s.thresholds?.alert != null ? boardText(`Alert from ${s.thresholds.alert} m`, `Waspada dari ${s.thresholds.alert} m`, `${s.thresholds.alert} 米起警戒`) : (s.council || "");
    const level = s.waterLevelM != null ? `${s.waterLevelM} m` : "—";
    const brief = s.humanBrief
      ? `<div class="hg-brief">${gaugeNoteHtml(s)}</div>`
      : "";
    return `<div class="hg-row" data-station="${escapeHtml(s.id)}" data-band="${escapeHtml(s.band || "reference")}" role="button" tabindex="0">
      <div class="hg-main">
        <div class="hg-name">${escapeHtml(s.name)}<small>${escapeHtml(thr)}</small></div>
        <div class="hg-observed" data-status="${observation.status}">${escapeHtml(timeLabel)}${seen && observation.uncertain ? " · " + t("verifyReading") : ""}</div>
      </div>
      <div class="hg-level">${level}</div>
      <div class="hg-band" data-band="${escapeHtml(s.band || "reference")}">${escapeHtml(bandHuman[s.band] || s.bandLabel || s.band || "—")}</div>
      ${ladder ? `<div class="hg-ladder">${ladder}</div>` : ""}
      ${brief}
    </div>`;
  };
  const recent = stations.filter((s) => Number.isFinite(s.waterLevelM) && !observationHealth(s).uncertain).length;
  const calm = stations.filter((s) => s.band === "normal" && !observationHealth(s).uncertain);
  const look = stations.filter((s) => !calm.includes(s));
  const times = [...new Set(calm.map((s) => s.observedAt))];
  const calmLine = boardText(`${calm.length} gauges Normal`, `${calm.length} tolok Normal`, `${calm.length} 个监测站正常`)
    + (times.length === 1 ? ` · ${observedText(times[0])}` : "");
  const wasOpen = el.querySelector(".hg-calm")?.open;
  el.innerHTML = `
    <div class="hg-head">
      <span class="hg-title">${t("hydroGauges")}</span>
      <span class="hg-live" data-status="${escapeHtml(ib?.status || "reference")}" data-short="${recent < stations.length}">${escapeHtml(boardText(`${recent} of ${stations.length} recent`, `${recent} daripada ${stations.length} terkini`, `${recent}/${stations.length} 近期读数`))}</span>
    </div>
    ${look.map(row).join("")}
    ${calm.length ? `<details class="hg-calm"${wasOpen ? " open" : ""}><summary>${escapeHtml(calmLine)}</summary>${calm.map(row).join("")}</details>` : ""}`;

  el.querySelectorAll(".hg-row[data-station]").forEach((row) => {
    row.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); row.click(); }
    });
    row.addEventListener("click", () => {
      const id = row.getAttribute("data-station");
      const station = (ib?.stations || []).find((s) => s.id === id);
      if (station?.lat != null && station?.lon != null && state.map) {
        state.map.setView([station.lat, station.lon], 14);
      }
      if (station) {
        const colors = BAND_COLORS;
        openWaterPath(station, colors[station.band] || "#8aa2c8");
      }
      row.classList.toggle("hg-open");
    });
  });
}

// Per-station rows: AMC class + p90 forecast load → band at 6h / 24h / 72h.
// When forecast.json hasn't been updated yet (status=absent/stale), shows an
// idle state rather than blank — the structure is clear even without live data.
function renderFloodMatrix(payload) {
  const el = $("floodMatrix");
  if (!el) return;

  const fm = payload?.floodMatrix;
  const rows = (fm?.rows || []).filter(Boolean);
  const basinAmc = fm?.basin_amc || payload?.forecast?.basin_amc || null;
  const status   = fm?.status || "absent";

  const BAND_LABELS = {
    normal:  "OK",
    watch:   "Damp",
    alert:   "Watch",
    warning: "Wet",
  };
  const BAND_TONES = {
    normal:  "good",
    watch:   "muted",
    alert:   "warn",
    warning: "alert",
  };
  const AMC_TONE = { I: "good", II: "muted", III: "alert" };
  const AMC_HUMAN = {
    I: "Dry ground — rain soaks in",
    II: "Moist ground — runoff rising",
    III: "Saturated — same rain floods worse",
  };

  const amcHtml = basinAmc
    ? `<div class="fm-amc"><span class="fm-amc-label">Ground wetness</span><span class="fm-amc-val" data-tone="${AMC_TONE[basinAmc.class] || "muted"}">${escapeHtml(AMC_HUMAN[basinAmc.class] || basinAmc.label || ("Class " + basinAmc.class))}</span><span class="fm-amc-mm">${basinAmc.total_mm14d} mm rain / 14d</span></div>`
    : "";

  if (status !== "live" || !rows.length) {
    el.innerHTML = `<div class="fm-empty">${escapeHtml(noOutlookText(fm))}</div>`;
    return;
  }

  const bandCell = (r) => `<span class="fm-band" data-tone="${BAND_TONES[r?.band] || "muted"}">${BAND_LABELS[r?.band] || "—"}</span>`;

  const rowsHtml = rows.map((row) => {
    const stressIcon = row.drainage_stress === "high"    ? '<span class="fm-stress" title="Hard surfaces dominate — drains may overflow">⚠︎</span>'
                      : row.drainage_stress === "moderate" ? '<span class="fm-stress fm-stress-mod" title="Moderate drainage stress">△</span>'
                      : "";
    const impFrac = row.impervious_fraction != null
      ? `<span class="fm-imp" title="Share of hard surface (satellite 2024)">${Math.round(row.impervious_fraction * 100)}% hard</span>`
      : "";
    const amcBadge = row.amc
      ? `<span class="fm-row-amc" data-tone="${AMC_TONE[row.amc.class] || "muted"}" title="${escapeHtml(row.amc.note || AMC_HUMAN[row.amc.class] || "")}">Soil ${escapeHtml({ I: "dry", II: "damp", III: "wet" }[row.amc.class] || row.amc.class)}</span>`
      : "";
    return `<div class="fm-row" data-worst="${fm?.worst_band || "normal"}">
      <div class="fm-station">${stressIcon}${escapeHtml(row.name)}${amcBadge}${impFrac}</div>
      <div class="fm-cells">${bandCell(row.risk_6h)}${bandCell(row.risk_24h)}${bandCell(row.risk_72h)}</div>
    </div>`;
  }).join("");

  el.innerHTML = `
    ${amcHtml}
    <div class="fm-header">
      <span class="fm-col-label">Station</span>
      <span class="fm-horizons"><span>6h</span><span>24h</span><span>72h</span></span>
    </div>
    ${rowsHtml}`;
}

function renderCitizenReports(payload) {
  const el = $("citizenReports");
  if (!el) return;
  const cr = payload?.cityReports;
  if (!cr) {
    el.innerHTML = `<div class="cr-empty">${escapeHtml(boardText("No field data available.", "Tiada data lapangan.", "暂无现场数据。"))}</div>`;
    return;
  }

  const URGENCY_TONE = { high: "alert", medium: "warn", low: "muted" };
  const STATUS_LABEL = { received: boardText("NEW", "BAHARU", "新"), in_progress: boardText("OPEN", "TERBUKA", "处理中"), completed: boardText("DONE", "SELESAI", "已完成") };
  const STATUS_TONE  = { received: "warn", in_progress: "warn", completed: "good" };

  if (cr.status !== "live") {
    el.innerHTML = `<div class="cr-empty">${escapeHtml(t("crNotConnected"))} <a href="https://talikhidmat.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">Talikhidmat ↗︎</a></div>`;
    return;
  }
  const isDemo = false;
  const badge = isDemo
    ? `<span class="cr-mode-badge" style="color:var(--soft)">DEMO</span>`
    : `<span class="cr-mode-badge" style="color:var(--cyan)">LIVE</span>`;

  const summary = `<div class="cr-summary">
    ${badge}
    <span class="cr-count"><span style="color:var(--amber)">${cr.open}</span> ${escapeHtml(boardText("open", "terbuka", "处理中"))}</span>
    <span class="cr-count"><span style="color:var(--green)">${cr.resolved}</span> ${escapeHtml(boardText("resolved", "selesai", "已解决"))}</span>
  </div>`;

  const items = (cr.recent || []).slice(0, 5).map((r) => {
    const tone = URGENCY_TONE[r.urgency] || "muted";
    const statusTone = STATUS_TONE[r.status] || "muted";
    const ago = agoText((Date.now() - new Date(r.timestamp).getTime()) / 60_000);
    return `<div class="cr-row">
      <div class="cr-urgency-bar" data-tone="${tone}"></div>
      <div class="cr-body">
        <div class="cr-type">${escapeHtml(r.problem_type)}<span class="cr-status" data-tone="${statusTone}">${escapeHtml(STATUS_LABEL[r.status] || r.status || "NEW")}</span></div>
        <div class="cr-loc">${escapeHtml(r.location_text || "—")}</div>
        <div class="cr-meta"><span class="cr-ticket">${escapeHtml(r.ticket)}</span><span class="cr-ago">${ago}</span></div>
      </div>
    </div>`;
  }).join("");

  el.innerHTML = summary + items;
}

// Main forecast first; the wettest model run only ever appears under its own name.
function riverOutlookText(ff) {
  const day = (iso) => { const m = /^\d{4}-(\d{2})-(\d{2})/.exec(iso || ""); return m ? `${Number(m[2])}/${Number(m[1])}` : "—"; };
  if (ff?.peakCms == null && ff?.worstCaseCms == null) return boardText("River forecast unavailable.", "Ramalan sungai tidak tersedia.", "河流预测暂缺。");
  const main = ff.peakCms == null ? boardText("Main forecast missing.", "Ramalan utama tiada.", "主要预测缺失。") : boardText(`Main forecast, next 10 days: peak ${ff?.peakCms ?? "—"} m³/s.`, `Ramalan utama, 10 hari: puncak ${ff?.peakCms ?? "—"} m³/s.`, `主要预测（未来10天）：峰值 ${ff?.peakCms ?? "—"} m³/s。`);
  if (ff.worstCaseCms == null) return main;
  return `${main} ${boardText(`Wettest single model run: ${ff.worstCaseCms} m³/s (${day(ff.worstCaseDate)}).`, `Satu larian model paling basah: ${ff.worstCaseCms} m³/s (${day(ff.worstCaseDate)}).`, `最湿的单次模拟：${ff.worstCaseCms} m³/s（${day(ff.worstCaseDate)}）。`)}`;
}

function renderFloodForecast(floodForecast) {
  const el = $("floodForecast");
  if (!el) return;
  const isFallback = !floodForecast || floodForecast.status === "fallback";
  const today = isFallback
    ? (floodForecast?.todayCms ?? null)
    : (floodForecast.todayCms ?? (floodForecast.forecast?.[0]?.dischargeCms ?? null));
  const peak = floodForecast?.peakCms;
  const warnPeak = peak != null && peak >= 270;
  // Ten days as columns from zero: solid is the main run, the outline reaches the wettest of 50 runs.
  const series = (floodForecast?.forecast ?? []).filter((d) => d.dischargeCms != null);
  const top = Math.max(270, ...series.map((d) => Math.max(d.dischargeCms, d.maxCms ?? 0)));
  const pct = (v) => Math.max(0, (v / top) * 100).toFixed(1);
  const locale = state.lang === "zh" ? "zh-CN" : state.lang === "ms" ? "ms-MY" : "en-MY";
  const chart = series.length < 2 ? "" : `<ol class="river-days">${series.map((d) => {
    const day = new Date(`${d.date}T12:00:00+08:00`).toLocaleDateString(locale, { timeZone: "Asia/Kuching", weekday: "short", day: "numeric" });
    const wet = d.maxCms; // a gap in the ensemble draws no outline
    return `<li${d.dischargeCms >= 270 ? ' class="warn"' : ""} title="${escapeHtml(`${d.date}: ${d.dischargeCms} m³/s${wet == null ? "" : `, max ${wet} m³/s`}`)}"><b>${Math.round(d.dischargeCms)}</b><span class="rd-bar">${wet == null ? "" : `<i class="rd-wet" style="height:${pct(wet)}%"></i>`}<i class="rd-main" style="height:${pct(d.dischargeCms)}%"></i></span><small>${escapeHtml(day)}</small></li>`;
  }).join("")}</ol><div class="flood-model">${escapeHtml(boardText(`Solid: main forecast. Outline: wettest of 50 runs. Amber: 270 or more. Top of scale ${Math.round(top)} m³/s.`, `Padat: ramalan utama. Garis luar: larian paling basah daripada 50. Jingga: 270 atau lebih. Skala atas ${Math.round(top)} m³/s.`, `实心：主预报。轮廓：50 次模拟中最高值。琥珀色：270 及以上。刻度上限 ${Math.round(top)} m³/s。`))}</div>`;
  const reaches = (floodForecast?.reaches || []).map((r) => {
    const spread = r.spreadCms != null && r.spreadCms > 50 ? "flood-spread-wide" : "";
    return `<div class="flood-day" title="${escapeHtml(r.label)}">
      <span class="flood-day-label">${escapeHtml((r.id || "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))}</span>
      <span class="flood-day-val ${spread}">${r.todayCms ?? "—"}${r.spreadCms != null ? ` ±${r.spreadCms}` : ""}</span>
    </div>`;
  }).join("");
  // A partial bake names the reaches that did not answer instead of hiding them.
  const missing = (floodForecast?.missingReaches || []).map((id) => String(id).replace(/-/g, " "));
  const reachCount = (floodForecast?.reaches || []).length;
  el.innerHTML = `
    <div class="flood-station">${floodForecast?.station ?? "Sarawak River"}</div>
    <div class="flood-today">
      <span class="flood-value ${warnPeak ? "flood-peak-warn" : ""}">${today != null ? today : "—"}</span>
      <span class="flood-unit">m³/s · ${escapeHtml(floodForecast?.forecast?.[0]?.date || "—")}</span>
    </div>
    <div class="flood-model">${escapeHtml(riverOutlookText(floodForecast))}</div>
    ${chart}
    ${reaches ? `<div class="flood-days flood-reaches" style="margin-top:4px">${reaches}</div>` : ""}
    ${missing.length ? `<div class="flood-model flood-missing">${escapeHtml(boardText(`${reachCount} of ${reachCount + missing.length} river points answered. No forecast for ${missing.join(", ")}`, `${reachCount} daripada ${reachCount + missing.length} titik sungai menjawab. Tiada ramalan untuk ${missing.join(", ")}`, `${reachCount + missing.length} 个河段中有 ${reachCount} 个返回数据。缺少预测：${missing.join("、")}`))}</div>` : ""}
    <div class="flood-model">${isFallback ? boardText("River model did not answer. No forecast shown.", "Model sungai tidak menjawab. Tiada ramalan dipaparkan.", "河流模型无响应，未显示预测。") : boardText("River model: GloFAS, via Open-Meteo", "Model sungai: GloFAS, melalui Open-Meteo", "河流模型：GloFAS，经 Open-Meteo")}</div>`;
}

function renderBypassTracker() {
  const el = $("bypassTracker");
  if (!el) return;
  const p = RIVER_BYPASS_PROJECT;
  el.innerHTML = `
    <div class="bypass-head">
      <span class="bypass-title">${escapeHtml(p.name)}</span>
      <span class="bypass-budget">${escapeHtml(p.budget)}</span>
    </div>
    <div class="bypass-phases">
      ${p.phases.map(ph => `
        <div class="bypass-phase">
          <div class="bypass-dot ${ph.status === "active" ? "active" : ""}"></div>
          <span class="bypass-phase-label">${escapeHtml(ph.label)}</span>
          <span class="bypass-period">${escapeHtml(ph.period)}</span>
        </div>`).join("")}
    </div>
    <div class="bypass-benefit">${escapeHtml(p.benefit)}</div>
    <div class="bypass-src">${(p.sources || []).map((src) => `<a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.name)} ↗︎</a>`).join(" · ")}</div>`;
}

function renderPosture(payload) {
  const el = $("postureBlock");
  if (!el) return;
  const posture = payload.summary?.posture || "stable";
  const headline = payload.summary?.headline || "Waiting for the next situation read.";
  const labels = {
    stable: "Calm",
    "steady-watch": "Keep watching",
    watch: "Stay alert",
    stretched: "Under pressure",
  };
  el.dataset.posture = posture;
  // "Calm" beside a river card that says "Keep watching" is a contradiction, not a
  // reading. With no pressure signal this block has nothing to add, so it is not drawn.
  el.hidden = posture === "stable";
  el.innerHTML = `
    <div class="posture-title">${escapeHtml(tOr(`posture_${posture}`, labels[posture] || posture))}</div>
    <div class="posture-detail">${escapeHtml(headline)}</div>`;
}

function renderOfficialPulse(payload) {
  const el = $("officialPulse");
  if (!el || !payload.govStats?.updatedAt) return;
  const gov = payload.govStats;
  const districts = Array.isArray(gov.districts) ? gov.districts.filter((d) => d.status === "live" && d.population != null) : [];
  const districtChips = districts.length
    ? `<div class="pulse-districts">${districts.map((d) =>
        `<span class="pulse-district"><span class="pd-name">${escapeHtml(d.name)}</span><strong>${num(d.population, 0)}</strong></span>`
      ).join("")}</div>` : "";

  el.innerHTML = `
    <div class="official-pulse-block">
      <div class="pulse-header">
        <span class="pulse-label">${t("officialPulse")}${gov.year ? ` · ${escapeHtml(gov.year)}` : ""}</span>
        <div class="pulse-indicator"></div>
      </div>
      <div class="pulse-metagrid">
        <div class="pulse-stat">
          <strong>${gov.latestSarawakPop != null ? num(gov.latestSarawakPop, 0) : "—"}</strong>
          <span>${t("pulsePeople")}${gov.latestSarawakPop != null ? " · OpenDOSM" : ""}</span>
        </div>
        <div class="pulse-stat">
          <strong>${gov.datasetCount != null ? num(gov.datasetCount, 0) : "—"}</strong>
          <span>${t("pulseDatasets")}</span>
        </div>
      </div>
      ${districtChips}
    </div>
    ${renderMppLedger(payload.mppService)}`;
}

// MPP's own published service numbers. Each stat links to the page it came from;
// a section that failed to scrape is simply absent, never zero.
function renderMppLedger(ledger) {
  const head = `<div class="pulse-header"><span class="pulse-label">${t("mppLedger")}</span></div>${ledger?.status === "retained" ? `<p class="pulse-note">${escapeHtml(capturedNote(ledger.updatedAt))}</p>` : ""}`;
  if (!ledger || !["live", "retained"].includes(ledger.status)) {
    return `<div class="official-pulse-block">${head}<p class="pulse-note">${t("ledgerMissing")} <a href="https://mpp.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">mpp.sarawak.gov.my ↗︎</a></p></div>`;
  }
  const stat = (part, value, label) => part && part.status !== "unavailable" && value != null
    ? `<a class="pulse-stat" href="${safeUrl(part.url)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></a>` : "";
  const c = ledger.charter, q = c?.quarters?.find((x) => x.label === c.latestQuarter);
  const tn = ledger.tenders, f = ledger.food, r = ledger.refuse, pk = ledger.parks, m = ledger.markets;
  const stats = [
    stat(c, q?.score != null ? `${q.score}%` : null, `${t("ledgerCharter")} · ${escapeHtml(c?.latestQuarter || "")}`),
    stat(tn, tn?.active, `${t("ledgerTenders")}${tn?.nextClosing ? ` · ${t("ledgerNextClose")} ${escapeHtml(tn.nextClosing)}` : ""}`),
    stat(f, f?.gradeA, `${t("ledgerFood")}${f?.latestInspection ? ` · ${escapeHtml(f.latestInspection)}` : ""}`),
    stat(r, r?.zones, `${t("ledgerRefuse")}${r?.year ? ` · ${escapeHtml(r.year)}` : ""}`),
    stat(pk, pk?.count, `${t("ledgerParks")}${pk?.areaSqm ? ` · ${num(pk.areaSqm / 10000, 1)} ha` : ""}`),
    stat(m, m?.items?.length || null, t("ledgerMarkets")),
  ].join("");
  const weak = c?.weakest?.length
    ? `<p class="pulse-note">${t("ledgerWeakest")}: ${c.weakest.map((w) => `#${w.no} ${w.score}%`).join(" · ")}${c.updated ? ` · MPP ${escapeHtml(c.updated)}` : ""}</p>` : "";
  return `<div class="official-pulse-block">${head}<div class="pulse-metagrid">${stats}</div>${weak}</div>`;
}

// --- MPP governance: councillor roster + locality explorer -------------------
// Ward code ↔ locality-code-prefix join lives here. Clicks flow through
// state.activeWard so councillor chips, the locality list, and the ward polygon
// on the map all react to the same signal.

const WARD_CODE_ORDER = ["A", "B", "D", "FG", "H", "I", "JL", "K", "M", "NPQ"];
const WARD_COLOR_MAP = {
  A: "#9fb3c8", B: "#c9a27e", D: "#c08497", FG: "#f472b6", H: "#fb7185",
  I: "#fb923c", JL: "#fbbf24", K: "#84cc16", M: "#22d3ee", NPQ: "#38bdf8",
};

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));
}

// Only http(s) or same-origin relative URLs may reach an href — blocks
// javascript: and data: schemes from any external source record.
function safeUrl(u) {
  try {
    const url = new URL(String(u ?? ""), location.href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "#";
    return escapeHtml(url.href);
  } catch { return "#"; }
}

function renderMppServicesDirectory() {
  const el = $("mppServicesDirectory");
  if (!el) return;
  const lang = state.lang || "en";

  const contactHeader = {
    en: "MPP Council Headquarters",
    ms: "Ibu Pejabat Majlis Perbandaran Padawan",
    zh: "巴达旺市议会总部",
  }[lang] || "MPP Council Headquarters";

  const secretaryTitle = {
    en: "Council Secretary",
    ms: "Setiausaha Perbandaran",
    zh: "市议会秘书",
  }[lang] || "Council Secretary";

  const hotlineLabel = {
    en: "HQ Hotline",
    ms: "Talian Utama",
    zh: "热线总机",
  }[lang] || "HQ Hotline";

  const items = (MPP_OFFICIAL_SERVICES || []).map((s) => {
    const loc = s[lang] || s.en || {};
    const title = loc.title || s.id;
    const desc = loc.desc || "";
    const category = (s.category || "service").toUpperCase();
    return `
      <a class="mpp-service-item" href="${safeUrl(s.url)}" target="_blank" rel="noopener">
        <div class="mpp-service-top">
          <span class="mpp-service-badge">${escapeHtml(category)}</span>
          <span class="mpp-service-arrow">↗︎</span>
        </div>
        <strong class="mpp-service-title">${escapeHtml(title)}</strong>
        <p class="mpp-service-desc">${escapeHtml(desc)}</p>
      </a>`;
  }).join("");

  el.innerHTML = `
    <div class="mpp-services-wrapper">
      <div class="mpp-contact-card">
        <div class="mpp-contact-header">
          <strong>${escapeHtml(contactHeader)}</strong>
          <span class="mpp-hq-badge">KOTA PADAWAN</span>
        </div>
        <div class="mpp-contact-row">
          <span class="mpp-contact-label">${escapeHtml(hotlineLabel)}</span>
          <a class="mpp-contact-link" href="tel:082615566">082-615566</a>
        </div>
        <div class="mpp-contact-row mpp-contact-officer">
          <span class="mpp-contact-label">${escapeHtml(secretaryTitle)}</span>
          <span class="mpp-contact-val">Ir. Ts. Goh Thiam Ho (Daniel Goh)</span>
        </div>
      </div>
      <div class="mpp-services-grid">
        ${items}
      </div>
    </div>`;
}


const PUBLIC_SWITCHBOARD = "082-615566";

function propertyUsageWithheld(payload = state.payload) {
  return payload?.mppLocalities?.propertyUsage === "withheld"
    || payload?.mppLocalities?.totals?.residential == null;
}

function countOrDash(value) {
  return value == null || value === "" ? "—" : num(value, 0);
}

function switchboardLink() {
  return `<a class="councillor-phone" href="tel:082615566" title="${escapeHtml(boardText("Published council switchboard", "Talian am majlis", "市议会公开总机"))}">${PUBLIC_SWITCHBOARD}</a>`;
}

function renderCouncillorCard(person, { role, coverage, accentColor } = {}) {
  const color = accentColor || "var(--cyan)";
  const badge = role ? `<div class="councillor-role">${escapeHtml(role)}</div>` : "";
  const scope = coverage ? `<div class="councillor-scope">${escapeHtml(coverage)}</div>` : "";
  const phoneHtml = person?.phone
    ? `<a class="councillor-phone" href="tel:${String(person.phone).replace(/[^0-9+]/g, "")}">${escapeHtml(person.phone)}</a>`
    : switchboardLink();
  return `
    <article class="councillor-card" style="border-left-color:${color}">
      ${badge}
      <div class="councillor-name">${escapeHtml([person.title, person.name].filter(Boolean).join(" "))}</div>
      ${scope}
      ${phoneHtml}
    </article>`;
}

const zoneText = (z) => !z || /^all zones$/i.test(z) ? boardText("All zones", "Semua zon", "所有区域") : z;

function renderMppCouncillors(payload) {
  const target = $("councillorPanel");
  if (!target) return;
  const data = payload.mppCouncillors;
  if (!data || !data.wards?.length) {
    target.innerHTML = `<div class="panel-empty">${escapeHtml(boardText("Councillor list unavailable.", "Senarai ahli majlis tidak tersedia.", "议员名单暂不可用。"))}</div>`;
    return;
  }
  const wardsByCode = new Map(data.wards.map(w => [w.code, w]));
  const localityCounts = payload.mppLocalities?.breakdowns?.byWard || {};

  const chairmanHtml = data.chairman ? renderCouncillorCard(data.chairman, {
    role: boardText("Chairman", "Pengerusi", "主席"),
    coverage: zoneText(data.chairman.coverage),
    accentColor: "var(--cyan)",
  }) : "";
  const deputyHtml = data.deputy ? renderCouncillorCard(data.deputy, {
    role: boardText("Deputy", "Timbalan", "副主席"),
    coverage: zoneText(data.deputy.coverage),
    accentColor: "var(--cyan)",
  }) : "";

  const activeCatWards = state.activeWardCategory ? (MPP_WARD_CATEGORIES[state.activeWardCategory]?.wardCodes || null) : null;
  const wardChips = WARD_CODE_ORDER.map(code => {
    const w = wardsByCode.get(code);
    if (!w) return "";
    const localityCount = localityCounts[code] ?? 0;
    const catId = WARD_TO_CATEGORY[code];
    const cat = catId ? MPP_WARD_CATEGORIES[catId] : null;
    const inCategory = !activeCatWards || activeCatWards.includes(code);
    const color = cat?.color || WARD_COLOR_MAP[code] || "#9fb3c8";
    const active = state.activeWard === code ? "true" : "false";
    const dimStyle = inCategory ? "" : "opacity:0.75; filter:grayscale(1);";
    const catName = cat ? (cat.name[state.lang] || cat.name.en) : "";
    return `
      <button class="ward-chip" data-ward="${code}" data-active="${active}" style="--ward-color:${color}; ${dimStyle}">
        <div class="ward-chip-code">
          <span>${escapeHtml(code)}</span>
          ${cat ? `<span class="ward-chip-cat-icon" title="${escapeHtml(catName)}">${cat.icon}</span>` : ""}
        </div>
        <div class="ward-chip-area">${escapeHtml(w.area)}</div>
        <div class="ward-chip-stats">
          <span>${boardText(`${w.councillorCount} councillor${w.councillorCount === 1 ? "" : "s"}`, `${w.councillorCount} ahli majlis`, `${w.councillorCount} 位议员`)}</span>
          <span>·</span>
          <span>${boardText(`${localityCount} localit${localityCount === 1 ? "y" : "ies"}`, `${localityCount} lokaliti`, `${localityCount} 个地方`)}</span>
        </div>
      </button>`;
  }).filter(Boolean).join("");

  // Detail panel for the active ward (or a hint if none selected).
  const active = state.activeWard && wardsByCode.get(state.activeWard);
  const detailHtml = active ? `
    <div class="ward-detail" data-ward="${escapeHtml(active.code)}" style="border-left-color:${WARD_COLOR_MAP[active.code]}">
      <div class="ward-detail-head">
        <div class="ward-detail-label">${escapeHtml(active.label)} · ${escapeHtml(active.code)}</div>
        <div class="ward-detail-area">${escapeHtml(active.area)}</div>
      </div>
      <div class="ward-detail-roster">
        ${active.councillors.map(c => renderCouncillorCard(c, { accentColor: WARD_COLOR_MAP[active.code] })).join("")}
      </div>
    </div>
  ` : `<div class="ward-hint">${escapeHtml(boardText("Tap a ward to see its councillors and filter localities.", "Ketik wad untuk melihat ahli majlis dan menapis lokaliti.", "点按选区查看议员并筛选地方。"))}</div>`;

  target.innerHTML = `
    <div class="councillor-leaders">${chairmanHtml}${deputyHtml}</div>
    <div class="ward-chip-grid">${wardChips}</div>
    ${detailHtml}
    <div class="councillor-term">${escapeHtml(boardText(`Term ${data.term || "2025–2028"} · ${data.totals?.councillors ?? 0} councillors · ${data.totals?.wards ?? 0} wards`, `Penggal ${data.term || "2025–2028"} · ${data.totals?.councillors ?? 0} ahli majlis · ${data.totals?.wards ?? 0} wad`, `任期 ${data.term || "2025–2028"} · ${data.totals?.councillors ?? 0} 位议员 · ${data.totals?.wards ?? 0} 个选区`))}</div>
  `;

  // Wire up ward-chip clicks.
  target.querySelectorAll(".ward-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.ward;
      setActiveWard(state.activeWard === code ? null : code);
    });
  });
}

// --- Locality Explorer -------------------------------------------------------

const LOCALITY_PAGE_SIZE = 60;

function localityConstituencyBadge(item) {
  const first = item.constituency?.parsed?.[0];
  if (!first?.stateCode) return "—";
  const badge = `${first.stateCode} ${first.stateName}`;
  return item.constituency.compound ? `${badge} · +${item.constituency.parsed.length - 1}` : badge;
}

function filterLocalities(items, f) {
  const q = (f.search || "").trim().toUpperCase();
  const catWards = state.activeWardCategory ? MPP_WARD_CATEGORIES[state.activeWardCategory]?.wardCodes : null;
  return items.filter(it => {
    if (f.ward && it.wardCode !== f.ward) return false;
    if (!f.ward && catWards && !catWards.includes(it.wardCode)) return false;
    if (f.stateCode) {
      const codes = (it.constituency?.parsed || []).map(p => p.stateCode);
      if (!codes.includes(f.stateCode)) return false;
    }
    if (f.parliamentCode) {
      const codes = (it.constituency?.parsed || []).map(p => p.parliamentCode);
      if (!codes.includes(f.parliamentCode)) return false;
    }
    if (!propertyUsageWithheld() && f.propertyType === "residential" && !(it.residential > 0)) return false;
    if (!propertyUsageWithheld() && f.propertyType === "commercial"  && !(it.commercial  > 0)) return false;
    if (!propertyUsageWithheld() && f.propertyType === "industrial"  && !(it.industrial  > 0)) return false;
    if (!propertyUsageWithheld() && f.propertyType === "exempted"    && !(it.exempted    > 0)) return false;
    if (q) {
      const hay = `${it.code} ${it.name}`.toUpperCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderLocalityKpis(totals) {
  const target = $("localityKpis");
  if (!target) return;
  // Original 6-tile grid — kept for full mode (data-view="full") via CSS gate hiding via .locality-kpis.
  const tile = (label, value, unit = "") => `
    <article class="metric-card" data-tone="neutral">
      <div class="metric-label">${escapeHtml(label)}</div>
      <div class="metric-value">${countOrDash(value)}<span class="metric-unit">${value == null ? "" : escapeHtml(unit)}</span></div>
    </article>`;
  target.innerHTML = [
    tile(t("totalLocalities"), totals.localities),
    ...["residential", "commercial", "industrial"].filter(k => totals[k] != null).map(k => tile(t(k), totals[k])),
    tile(t("stateSeats"),      totals.stateConstituencies),
    tile(t("parliamentSeats"), totals.parliamentConstituencies),
  ].join("");
}

// Secretary mode replacement — single dense summary line above the list.
function renderLocalitySummary(payload) {
  const target = $("localityList")?.parentElement?.querySelector(".locality-summary")
    || (() => {
      const el = document.createElement("div");
      el.className = "locality-summary";
      const list = $("localityList");
      if (list) list.parentElement.insertBefore(el, list);
      return el;
    })();
  const totals = payload?.mppLocalities?.totals || {};
  const wards = payload?.mppLocalities?.breakdowns?.byWard || {};
  const wardCount = Object.values(wards).filter(c => (typeof c === "object" ? (c?.count ?? 0) : c) > 0).length;
  target.innerHTML = `
    <span><span class="locality-num">${num(totals.localities ?? 0, 0)}</span> ${t("totalLocalities").toLowerCase()}</span>
    <span><span class="locality-num">${wardCount}</span> ${t("wards")}</span>
    <span><span class="locality-num">${countOrDash(totals.residential)}</span> ${t("residential").toLowerCase()}</span>
    <span><span class="locality-num">${countOrDash(totals.commercial)}</span> ${t("commercial").toLowerCase()}</span>
    <span><span class="locality-num">${countOrDash(totals.industrial)}</span> ${t("industrial").toLowerCase()}</span>
    <span><span class="locality-num">${totals.stateConstituencies ?? 0}</span> ${boardText("state", "DUN", "州议席")} · <span class="locality-num">${totals.parliamentConstituencies ?? 0}</span> ${boardText("federal seats", "Parlimen", "国会议席")}</span>`;
}

function renderLocalityFilters(payload) {
  const target = $("localityFilters");
  if (!target) return;
  const f = state.localityFilter;
  const wards = WARD_CODE_ORDER.filter(c => (payload.mppLocalities?.breakdowns?.byWard?.[c] ?? 0) > 0);
  const stateSeats = payload.mppLocalities?.breakdowns?.byState || {};
  const parlSeats  = payload.mppLocalities?.breakdowns?.byParliament || {};

  const wardOpts = `<option value="">${t("allWards")}</option>` +
    wards.map(c => `<option value="${c}" ${f.ward === c ? "selected" : ""}>${c}</option>`).join("");
  const stateOpts = `<option value="">${t("stateConstituency")}: ${t("allConstituencies")}</option>` +
    Object.entries(stateSeats).sort().map(([code, v]) =>
      `<option value="${code}" ${f.stateCode === code ? "selected" : ""}>${code} ${escapeHtml(v.name)} (${v.count})</option>`
    ).join("");
  const parlOpts = `<option value="">${t("parliamentConstituency")}: ${t("allConstituencies")}</option>` +
    Object.entries(parlSeats).sort().map(([code, v]) =>
      `<option value="${code}" ${f.parliamentCode === code ? "selected" : ""}>${code} ${escapeHtml(v.name)} (${v.count})</option>`
    ).join("");
  const propOpts = propertyUsageWithheld(payload) ? "" : [
    ["", t("allPropertyTypes")],
    ["residential", t("residential")],
    ["commercial",  t("commercial")],
    ["industrial",  t("industrial")],
    ["exempted",    t("exempted")],
  ].map(([v, label]) => `<option value="${v}" ${f.propertyType === v ? "selected" : ""}>${label}</option>`).join("");

  target.innerHTML = `
    <select class="locality-filter" data-filter="ward">${wardOpts}</select>
    <select class="locality-filter" data-filter="stateCode">${stateOpts}</select>
    <select class="locality-filter" data-filter="parliamentCode">${parlOpts}</select>
    ${propOpts ? `<select class="locality-filter" data-filter="propertyType">${propOpts}</select>` : ""}
    <input type="search" class="locality-search" placeholder="${t("searchLocality")}" value="${escapeHtml(f.search || "")}" data-filter="search" />
    <button type="button" class="locality-reset" data-action="reset-locality-filter">${escapeHtml(boardText("Reset", "Set semula", "重置"))}</button>
  `;
  target.querySelectorAll("[data-filter]").forEach(el => {
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => {
      const key = el.dataset.filter;
      state.localityFilter = { ...state.localityFilter, [key]: el.value || null };
      if (key === 'search') {
        renderLocalityList(filterLocalities(state.payload?.mppLocalities?.items || [], state.localityFilter));
        return;
      }
      if (key === "ward") state.activeWard = el.value || null;
      renderMppLocalities(state.payload);
      renderMppCouncillors(state.payload);
      if (state.activeWard) highlightWard(state.activeWard);
    });
  });
  target.querySelector("[data-action=reset-locality-filter]")?.addEventListener("click", () => {
    state.localityFilter = { ward: null, stateCode: null, parliamentCode: null, propertyType: null, search: "" };
    state.activeWard = null;
    renderMppLocalities(state.payload);
    renderMppCouncillors(state.payload);
    clearWardHighlight();
  });
}

function renderLocalityList(items) {
  const target = $("localityList");
  const statusEl = $("localityStatus");
  if (!target) return;
  const visible = items.slice(0, LOCALITY_PAGE_SIZE);
  if (statusEl) {
    statusEl.textContent = `${t("showingResults")} ${visible.length} ${t("of")} ${num(items.length)}`;
  }
  if (!visible.length) {
    target.innerHTML = `<div class="panel-empty">No localities match the current filters.</div>`;
    return;
  }

  const renderRow = (it) => {
    const color = WARD_COLOR_MAP[it.wardCode] || "#8aa2c8";
    return `
      <article class="locality-row" data-code="${escapeHtml(it.code)}" data-ward="${escapeHtml(it.wardCode || "")}" style="border-left-color:${color}">
        <span class="locality-code">${escapeHtml(it.code)}</span>
        <span class="locality-name">${escapeHtml(it.name)}</span>
        <span class="locality-const">${escapeHtml(localityConstituencyBadge(it))}</span>
        <button type="button" class="locality-evidence-open">${escapeHtml(evidenceText('open', state.lang))}</button>
        <span class="locality-counts">
          ${propertyUsageWithheld() ? "" : `<span class="c-res" title="Residential">${num(it.residential)}R</span>
          <span class="c-com" title="Commercial">${num(it.commercial)}C</span>
          <span class="c-ind" title="Industrial">${num(it.industrial)}I</span>`}
        </span>
      </article>`;
  };

  if (isPadawanScope()) {
    // Group by ward — Secretary Goh's ask: "put the MPP Ward info together".
    const grouped = new Map();
    for (const it of visible) {
      const key = it.wardCode || "—";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(it);
    }
    const ordered = WARD_CODE_ORDER.filter(c => grouped.has(c)).concat(
      [...grouped.keys()].filter(c => !WARD_CODE_ORDER.includes(c))
    );
    target.innerHTML = ordered.map(wardCode => {
      const rows = grouped.get(wardCode);
      const color = WARD_COLOR_MAP[wardCode] || "#8aa2c8";
      return `
        <section class="locality-ward-group">
          <header class="locality-ward-header" data-ward="${escapeHtml(wardCode)}">
            <span><span class="ward-cat-dot" style="display:inline-block;background:${color}"></span> WARD ${escapeHtml(wardCode)}</span>
            <span class="ward-locality-count">${rows.length} ${rows.length === 1 ? "locality" : "localities"}</span>
          </header>
          ${rows.map(renderRow).join("")}
        </section>`;
    }).join("");
  } else {
    target.innerHTML = visible.map(renderRow).join("");
  }

  target.querySelectorAll(".locality-row").forEach(row => {
    row.addEventListener("click", () => {
      openLocalityEvidence(row.dataset.code);
    });
  });
  target.querySelectorAll(".locality-ward-header").forEach(hdr => {
    hdr.addEventListener("click", () => {
      const w = hdr.dataset.ward;
      if (w) setActiveWard(state.activeWard === w ? null : w);
    });
  });
}

function renderMppLocalities(payload) {
  const data = payload?.mppLocalities;
  if (!data) return;
  if (!state.localityFilter) {
    state.localityFilter = { ward: null, stateCode: null, parliamentCode: null, propertyType: null, search: "" };
  }
  if (state.activeWard && state.localityFilter.ward !== state.activeWard) {
    state.localityFilter = { ...state.localityFilter, ward: state.activeWard };
  }
  if (!state.activeWard && state.localityFilter.ward) {
    // Keep explicit filter even without activeWard (e.g. user picked dropdown).
  }
  renderLocalityKpis(data.totals || {});
  if (isPadawanScope()) renderLocalitySummary(payload);
  renderLocalityFilters(payload);
  const filtered = filterLocalities(data.items || [], state.localityFilter);
  renderLocalityList(filtered);
}

// --- Shared cross-panel state: activeWard drives map + councillors + localities

function setActiveWard(code) {
  state.researchSelection = code ? { kind: 'ward', id: code } : null;
  state.activeLocality = null;
  $('evidenceDialog')?.close();
  state.activeWard = code || null;
  state.localityFilter = {
    ...(state.localityFilter || { ward: null, stateCode: null, parliamentCode: null, propertyType: null, search: "" }),
    ward: code || null,
  };
  renderMppCouncillors(state.payload);
  renderMppLocalities(state.payload);
  renderWardBrief(code, state.payload);
  applyWardCategoryFilter();
  if (code) {
    highlightWard(code);
    if (typeof history !== "undefined" && history.replaceState) {
      history.replaceState(null, "", `#ward=${code}`);
    }
  } else {
    clearWardHighlight();
    if (typeof history !== "undefined" && history.replaceState && location.hash.startsWith("#ward=")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
}

// --- Ward Categorization & Hero Map Controls (Padawan Command Surface) ---

// A board that reopens in 3D has a 2D map of no size, and fitting that zooms all the
// way out. The fit then waits for setDimension("2d").
function fitInitialView() {
  if (state.scope === "padawan") {
    fitMapToPadawan();
  } else {
    const cfg = SCOPES[state.scope] || SCOPES.padawan;
    state.map.setView(cfg.mapCenter, cfg.mapZoom + BIG);
  }
  state.hasInitialMapFit = state.map.getSize().x > 0;
}

function fitMapToPadawan() {
  if (!state.map) return;
  if (state.wardLayerGroup && typeof state.wardLayerGroup.getBounds === "function") {
    try {
      const b = state.wardLayerGroup.getBounds();
      if (b && typeof b.isValid === "function" && b.isValid()) {
        state.map.fitBounds(b.pad(0.04), { animate: true });
        return;
      }
    } catch (_) {}
  }
  try {
    state.map.fitBounds(SCOPES.padawan.bounds, { animate: true });
  } catch (_) {
    state.map.setView(SCOPES.padawan.mapCenter, SCOPES.padawan.mapZoom + BIG);
  }
}

function updateMapKicker() {
  const kicker = $("mapKicker");
  if (!kicker) return;
  const isPadawan = state.scope === "padawan";
  kicker.textContent = isPadawan ? t("radarPadawan") : t("radarGreater");
}

function renderWardCategoryBar() {
  const bar = $("wardCategoryBar");
  if (!bar) return;

  if (state.scope !== "padawan") {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }

  bar.hidden = false;
  const lang = state.lang || "en";
  const allLabel = t("wardCategoryAll");
  const isAllActive = !state.activeWardCategory;

  let html = `<div class="ward-cat-track">
    <button type="button" class="ward-cat-chip ${isAllActive ? "active" : ""}" data-category="all" title="Show all 10 MPP resident councillor wards">
      <span class="ward-cat-name">${escapeHtml(allLabel)}</span>
      <span class="ward-cat-count">10</span>
    </button>`;

  for (const [id, cat] of Object.entries(MPP_WARD_CATEGORIES)) {
    const isActive = state.activeWardCategory === id;
    const catName = cat.shortLabel?.[lang] || cat.shortLabel?.en || cat.name[lang] || cat.name.en;
    const count = cat.wardCodes.length;
    html += `
      <button type="button" class="ward-cat-chip ${isActive ? "active" : ""}" data-category="${id}" style="--cat-color: ${cat.color};" title="${escapeHtml(cat.description[lang] || cat.description.en)}">
        <span class="ward-cat-dot" style="background: ${cat.color};"></span>
        <span class="ward-cat-name">${escapeHtml(catName)}</span>
        <span class="ward-cat-count">${count}</span>
      </button>`;
  }

  html += `</div>`;
  bar.innerHTML = html;

  bar.querySelectorAll(".ward-cat-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      const catId = btn.dataset.category === "all" ? null : btn.dataset.category;
      if (state.activeWardCategory === catId) {
        setWardCategory(null);
      } else {
        setWardCategory(catId);
      }
    });
  });
}

function setWardCategory(catId) {
  state.activeWardCategory = catId || null;

  // If an active ward is outside the new category, deselect it
  if (state.activeWard && catId) {
    const cat = MPP_WARD_CATEGORIES[catId];
    if (!cat?.wardCodes.includes(state.activeWard)) {
      setActiveWard(null);
    }
  }

  renderWardCategoryBar();
  applyWardCategoryFilter();

  if (state.payload) {
    renderMppCouncillors(state.payload);
    renderMppLocalities(state.payload);
  }
}

function applyWardCategoryFilter() {
  if (!state.map) return;
  const catId = state.activeWardCategory;
  const activeCat = catId ? MPP_WARD_CATEGORIES[catId] : null;

  // Restyle ward polygons
  if (state.wardLayerGroup && state.wardFeatures) {
    state.wardLayerGroup.eachLayer(layer => {
      const feat = layer.feature;
      const p = feat?.properties || {};
      const code = p.wardCode;
      const featCatId = WARD_TO_CATEGORY[code];
      const featCat = featCatId ? MPP_WARD_CATEGORIES[featCatId] : null;

      const inCategory = !catId || featCatId === catId;
      const isSelectedWard = state.activeWard === code;

      // Same rule as the base ward style: white hairline, only the selected ward filled.
      layer.setStyle({
        color: "#ffffff",
        weight: isSelectedWard ? 2.5 : 1,
        opacity: inCategory ? 0.85 : 0.25,
        fillColor: "#f59e0b",
        fillOpacity: isSelectedWard ? 0.2 : 0,
        dashArray: isSelectedWard ? null : "3 3",
      });
    });

    if (activeCat && activeCat.wardCodes.length) {
      const matchingLayers = [];
      state.wardLayerGroup.eachLayer(lyr => {
        if (activeCat.wardCodes.includes(lyr.feature?.properties?.wardCode)) {
          matchingLayers.push(lyr);
        }
      });
      if (matchingLayers.length > 0) {
        try {
          const group = window.L.featureGroup(matchingLayers);
          state.map.fitBounds(group.getBounds().pad(0.12), { animate: true });
        } catch (_) {}
      }
    } else if (!state.activeWard) {
      fitMapToPadawan();
    }
  }

  if (activeCat) {
    const lang = state.lang || "en";
    const name = activeCat.name[lang] || activeCat.name.en;
    showToast(`${name}: ${activeCat.wardCodes.join(", ")}`, "ok");
  }
}

function toggleHeroMapMode(force) {
  const colMap = document.querySelector(".col-map");
  if (!colMap) return;

  state.heroMapMode = typeof force === "boolean" ? force : !state.heroMapMode;
  colMap.classList.toggle("hero-map-active", state.heroMapMode);

  const heroBtn = $("heroMapToggleBtn");
  if (heroBtn) {
    heroBtn.classList.toggle("active", state.heroMapMode);
    const labelEl = heroBtn.querySelector(".hero-label");
    const iconEl = heroBtn.querySelector(".hero-icon");
    if (labelEl) labelEl.textContent = state.heroMapMode ? t("deepTrayToggle") : t("heroMapToggle");
    if (iconEl) iconEl.textContent = state.heroMapMode ? "⤡" : "⤢";
  }

  const collapseBtn = $("trayCollapseBtn");
  if (collapseBtn) {
    collapseBtn.classList.toggle("collapsed", state.heroMapMode);
    collapseBtn.setAttribute("aria-expanded", String(!state.heroMapMode));
    const icon = collapseBtn.querySelector(".collapse-icon");
    if (icon) icon.textContent = state.heroMapMode ? "▴" : "▾";
  }

  queueMapResize();
}

function setupHeroMapControls() {
  $("heroMapToggleBtn")?.addEventListener("click", () => toggleHeroMapMode());
  $("trayCollapseBtn")?.addEventListener("click", () => toggleHeroMapMode());
  toggleHeroMapMode(true); // the evidence tray opens when a tab is chosen
  const gaugeButton = $("gaugeRailToggle");
  const laptop = matchMedia("(min-width: 1041px) and (max-width: 1279px)");
  const syncGaugeRail = () => {
    const rail = $("gaugeRail");
    const open = !laptop.matches || gaugeButton.getAttribute("aria-expanded") === "true";
    if (!open && rail.contains(document.activeElement)) gaugeButton.focus();
    rail.hidden = !open;
    document.querySelector(".board-grid")?.classList.toggle("gauge-rail-closed", !open);
    queueMapResize();
  };
  gaugeButton?.addEventListener("click", () => {
    gaugeButton.setAttribute("aria-expanded", String(gaugeButton.getAttribute("aria-expanded") !== "true"));
    syncGaugeRail();
  });
  laptop.addEventListener("change", syncGaugeRail);
  syncGaugeRail();
  document.addEventListener("click", (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (laptop.matches && anchor && ["#hydroGaugePanel", "#floodActionCard", "#gaugeRail"].includes(anchor.hash)
      && $("gaugeRail").hidden) gaugeButton.click();
  }, true);
  const briefButton = $("briefRailToggle");
  briefButton?.addEventListener("click", () => {
    const open = briefButton.getAttribute("aria-expanded") !== "true";
    briefButton.setAttribute("aria-expanded", String(open));
    document.querySelector(".board-grid")?.classList.toggle("brief-rail-open", open);
    queueMapResize();
  });
}

// Pass 2.4: Per-ward briefing — read derived stats from the existing payload + mpp_wards features.
function renderWardBrief(wardCode, payload) {
  const el = $("wardBrief");
  if (!el) return;
  if (!wardCode) {
    el.dataset.active = "false";
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  const feat = (state.wardFeatures || []).find(f => f?.properties?.wardCode === wardCode);
  const props = feat?.properties || {};
  const color = props.color || WARD_COLOR_MAP[wardCode] || "#9fb3c8";
  const area = props.area || "";
  const wardLabel = props.wardLabel || "";

  // Localities in this ward (from existing mppLocalities.items[].wardCode).
  const localities = (payload?.mppLocalities?.items || []).filter(it => it.wardCode === wardCode);
  const totalLoc = localities.length;
  const totals = localities.reduce((acc, it) => {
    acc.residential += it.residential || 0;
    acc.commercial  += it.commercial || 0;
    acc.industrial  += it.industrial || 0;
    return acc;
  }, { residential: 0, commercial: 0, industrial: 0 });

  // Majority constituency (state + parliament) by mode.
  const stateCount = {}, parlCount = {};
  for (const it of localities) {
    const c = it.constituency?.parsed?.[0];
    if (!c) continue;
    if (c.stateCode) stateCount[c.stateCode + " " + (c.stateName || "")] = (stateCount[c.stateCode + " " + (c.stateName || "")] || 0) + 1;
    if (c.parliamentCode) parlCount[c.parliamentCode + " " + (c.parliamentName || "")] = (parlCount[c.parliamentCode + " " + (c.parliamentName || "")] || 0) + 1;
  }
  const topEntry = (table) => Object.entries(table).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  const stateSeat = topEntry(stateCount);
  const parlSeat  = topEntry(parlCount);

  // Councillor (already keyed by ward code in payload).
  const councillor = (payload?.mppCouncillors?.wards || []).find(w => w.code === wardCode);
  const councillorCard = councillor?.councillors?.[0];
  const councillorLine = councillorCard
    ? `${escapeHtml(councillorCard.name || councillorCard.title || "—")} · ${councillorCard.phone
        ? `<a class="ward-brief-phone" href="tel:${String(councillorCard.phone).replace(/[^0-9+]/g, "")}">${escapeHtml(councillorCard.phone)}</a>`
        : `<a class="ward-brief-phone" href="tel:082615566">${PUBLIC_SWITCHBOARD}</a>`}`
    : "—";

  // Only gauges MPP's own directory places in this ward.
  const hydroNear = (payload?.infobanjir?.stations || []).filter(s => GAUGE_WARD[s.id] === wardCode);
  const lang = state.lang || "en";
  const hydroNoneText = lang === "ms" ? "tiada yang disahkan" : lang === "zh" ? "无已确认的监测站" : "none confirmed";
  const hydroSummary = hydroNear.length
    ? hydroNear.slice(0, 2).map(s => `${escapeHtml(s.name)} ${s.waterLevelM != null ? escapeHtml(s.waterLevelM) + "m" : ""} (${escapeHtml(["normal", "alert", "warning", "danger"].includes(s.band) ? t("gauge" + cap(s.band)) : s.bandLabel || s.band)})`).join(" · ")
    : hydroNoneText;

  const floodHitsText = boardText("Verified flood extent unavailable", "Keluasan banjir yang disahkan tidak tersedia", "暂无经核实的洪水范围");

  const locWord = lang === "ms" ? "lokaliti" : lang === "zh" ? "地方" : "localities";
  const resWord = lang === "ms" ? "kediaman" : lang === "zh" ? "住宅" : "residential";
  const comWord = lang === "ms" ? "komersial" : lang === "zh" ? "商业" : "commercial";

  const lblState = lang === "ms" ? "Kerusi DUN" : lang === "zh" ? "州议席" : "State seat";
  const lblParl = lang === "ms" ? "Parlimen" : lang === "zh" ? "国会议席" : "Parliament";
  const lblCouncillor = lang === "ms" ? "Ahli Majlis" : lang === "zh" ? "市议员" : "Councillor";
  const lblHydro = lang === "ms" ? "Hidro" : lang === "zh" ? "水文" : "Hydro";
  const lblFloods = lang === "ms" ? "Zon banjir" : lang === "zh" ? "水浸区域" : "Flood zones";
  const lblExplore = lang === "ms"
    ? `Lihat ${totalLoc} lokaliti dalam Peneroka ↗︎`
    : lang === "zh"
    ? `在探索器中查看 ${totalLoc} 个地方 ↗︎`
    : `View ${totalLoc} localities in Explorer ↗︎`;

  const catId = WARD_TO_CATEGORY[wardCode];
  const cat = catId ? MPP_WARD_CATEGORIES[catId] : null;
  const catBadgeHtml = cat
    ? `<span class="ward-brief-cat-pill" style="display:inline-flex; align-items:center; gap:4px; padding:1px 6px; font-weight:600; background:${cat.color}22; color:var(--ink); border:1px solid ${cat.color};"><span class="cat-icon">${cat.icon}</span> ${escapeHtml(cat.name[lang] || cat.name.en)}</span>`
    : "";

  el.hidden = false;
  el.dataset.active = "true";
  el.innerHTML = `
    <div class="ward-brief-head">
      <div class="ward-brief-title">
        <div class="ward-brief-top-line" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="ward-cat-dot" style="background:${color}"></span>
          <span class="ward-brief-code">${escapeHtml(boardText("Ward", "Wad", "选区"))} ${escapeHtml(wardCode)}</span>
          ${catBadgeHtml}
        </div>
        <span class="ward-brief-area">${escapeHtml((wardLabel || "") + (area ? " · " + area : ""))}</span>
      </div>
      <button type="button" class="ward-brief-close" aria-label="${escapeHtml(boardText("Close ward brief", "Tutup ringkasan wad", "关闭选区简报"))}">✕</button>
    </div>
    <div class="ward-brief-stats">
      <div class="ward-brief-stat"><strong>${totalLoc}</strong>${locWord}</div>
      ${propertyUsageWithheld(payload) ? "" : `<div class="ward-brief-stat"><strong>${totals.residential.toLocaleString()}</strong>${resWord}</div>
      <div class="ward-brief-stat"><strong>${totals.commercial.toLocaleString()}</strong>${comWord}</div>`}
    </div>
    <button type="button" class="ward-brief-loc-btn" id="wardBriefExploreBtn">
      <span>${escapeHtml(lblExplore)}</span>
    </button>
    <div class="ward-brief-row"><span class="ward-brief-label">${lblState}</span>${escapeHtml(stateSeat)}</div>
    <div class="ward-brief-row"><span class="ward-brief-label">${lblParl}</span>${escapeHtml(parlSeat)}</div>
    <div class="ward-brief-row"><span class="ward-brief-label">${lblCouncillor}</span>${councillorLine}</div>
    <div class="ward-brief-section">
      <div class="ward-brief-row"><span class="ward-brief-label">${lblHydro}</span>${hydroSummary}</div>
      <div class="ward-brief-row"><span class="ward-brief-label">${lblFloods}</span>${floodHitsText}</div>
    </div>
    ${wardProjectsHTML()}`;

  el.querySelector(".ward-brief-close")?.addEventListener("click", () => setActiveWard(null));
  el.querySelector("#wardBriefExploreBtn")?.addEventListener("click", () => {
    const list = $("localityList");
    if (list) {
      list.dispatchEvent(new Event("tray:show", { bubbles: true }));
      list.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
}

// No verified ward project list is connected, so point to MPP's own tender page.
function wardProjectsHTML() {
  return `<div class="ward-brief-section ward-projects">
      <span class="ward-brief-label">${boardText("Projects", "Projek", "项目")}</span>
      <span class="ward-projects-empty">${boardText("No verified project list for this ward yet.", "Belum ada senarai projek yang disahkan untuk wad ini.", "本选区暂无已核实的项目清单。")}
        <a href="https://mpp.sarawak.gov.my/web/subpage/webpage_view/265" target="_blank" rel="noopener noreferrer">${boardText("MPP active tenders", "Tender aktif MPP", "MPP 现行招标")} ↗︎</a></span>
    </div>`;
}

// Ray-casting point-in-polygon. coords in [lon,lat]; geometry is GeoJSON Polygon.
function pointInRing(pt, geometry) {
  if (!geometry || !pt) return false;
  const rings = geometry.type === "Polygon" ? [geometry.coordinates[0]]
              : geometry.type === "MultiPolygon" ? geometry.coordinates.map(p => p[0])
              : null;
  if (!rings) return false;
  for (const ring of rings) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const intersect = ((yi > pt[1]) !== (yj > pt[1])) &&
        (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}

function clearWardHighlight() {
  if (state.wardHighlightLayer && state.map) {
    state.map.removeLayer(state.wardHighlightLayer);
  }
  state.wardHighlightLayer = null;
}

function highlightWard(code) {
  if (!state.map || !window.L || !state.wardFeatures) return;
  const feat = state.wardFeatures.find(f => f?.properties?.wardCode === code);
  if (!feat) return;
  clearWardHighlight();
  const color = feat.properties.color || WARD_COLOR_MAP[code] || "#9fb3c8";
  const layer = window.L.geoJSON(feat, {
    style: { color, weight: 3, opacity: 1, fillColor: color, fillOpacity: 0.28, dashArray: "4 4" },
  }).addTo(state.map);
  state.wardHighlightLayer = layer;
  try { state.map.fitBounds(layer.getBounds().pad(0.2), { maxZoom: 14 }); } catch (_) { /* ignore */ }
}

async function loadWardFeatures() {
  if (state.wardFeatures?.length) return;
  const fc = await fetchLayer("mpp_wards");
  state.wardFeatures = fc?.features || [];
  if (!state.wardFeatures.length) console.warn("Ward boundaries unavailable");
}

// Historical records retain names and source notes. Legacy boxes are never drawn.
async function loadFloodZoneFeatures() {
  if (state.floodZoneFeatures?.length) return;
  try {
    const fc = await fetchLayer("flood_zones");
    state.floodZoneFeatures = fc?.features || [];
  } catch (_) {
    state.floodZoneFeatures = [];
  }
}

// === IOC 3.0 Command Brief renderers ===================================
// Four computed views that surface what the payload already knows but the
// panel grid never told: the verdict, the rain→river cascade, the
// hazard×exposure ward join, and the growth-vs-drainage story.

const BAND_TONE_ORDER = { danger: 0, warning: 1, alert: 2, normal: 3, reference: 4 };

// Zone 1 — one sentence + chips. The Secretary reads the verb, then decides
// whether to read anything else.
function renderVerdict(payload) {
  const el = $("verdictBar");
  if (!el) return;
  const fa = floodActionText(payload.floodAction) || {};
  const met = payload.metWarnings || {};
  const warning = warningHealth(met);
  const health = dataHealth(payload, state.scope);
  const elevatedGauge = healthModule.recentRiverReadings(payload.infobanjir, state.scope, Date.now()).some(station => station.band !== "normal");
  // Air comes from hazeState: NREB official first, the model only as a fallback.
  const haze = hazeState(payload, Date.now());
  const aqi = haze && Number.isFinite(haze.api) ? Math.round(haze.api) : null;
  const hazeLevel = haze?.index === "API" ? haze.band.level : 0;

  // Strip band for human eyes: only prepare/act go red. "watch" is amber —
  // painting watch as alert made "Keep watching" look like a flood emergency.
  const floodAct = fa.band === "act";
  const floodPrep = fa.band === "prepare";
  const floodWatch = fa.band === "watch";
  const airBad = aqi != null && aqi > 100;
  const weatherUnknown = warning.uncertain;
  const band = floodAct || floodPrep || hazeLevel >= 3 ? "alert" : (health.uncertain || weatherUnknown || floodPrep || floodWatch || warning.activeCount > 0 || airBad) ? "watch" : "normal";
  el.dataset.band = band;

  let verb = state.lang === "ms" ? (fa.verbBm || fa.verb) : state.lang === "zh" ? (fa.verbZh || fa.verb) : fa.verb;
  // When flood is calm but weather/air drives the amber strip, name that driver
  // in plain words — never leave a soft flood verb under a hard red chip set.
  // Unhealthy official air outranks a weather warning: it changes what
  // people do today, everywhere in the city.
  const hazeVerb = airBad && haze?.tier === "official"
    ? (() => { const a = hazeAdvice(haze.band, state.lang); const where = haze.station;
        // Short enough for the one-line desktop command bar; source sits in the card.
        return state.lang === "ms" ? `Jerebu: udara ${a.label.toLowerCase()} di ${where}, IPU ${aqi}`
          : state.lang === "zh" ? `烟霾：${where}空气${a.label}，API ${aqi}`
          : `Haze: ${a.label.toLowerCase()} air in ${where}, API ${aqi}`; })()
    : null;
  // The headline carries its own reason and first step, whichever signal set it.
  let why = fa.reasonCode === "model-worst-case" ? riverOutlookText(payload.floodForecast) : humanDates(fa.reason);
  let first = (fa.checklist || [])[0] || "";
  const readMet = boardText("Read the official MET bulletin before deciding.", "Baca buletin rasmi MET sebelum membuat keputusan.", "决定前，请先查看气象局官方公告。");
  const airWhy = haze ? `${haze.source} · ${haze.station} · ${compactNrebObservation(haze.takenAt, state.lang)}` : "";
  if (!floodAct && !floodPrep && hazeVerb) {
    verb = hazeVerb; why = `${haze.source} · ${compactNrebObservation(haze.takenAt, state.lang)}`; /* station is in the headline */ first = [hazeAdvice(haze.band, state.lang).council].flat()[0] || "";
  } else if (!floodAct && !floodPrep && band === "watch") {
    verb = !weatherUnknown && warning.activeCount > 0
      ? (state.lang === "ms" ? `Semak ${warning.activeCount} buletin wilayah MET` : state.lang === "zh" ? `核对 ${warning.activeCount} 则区域气象公告` : `Review ${metSummary(warning)}`)
      : airBad ? (state.lang === "ms" ? `Semak kualiti udara · ${haze.index} ${aqi}` : state.lang === "zh" ? `查看空气质量 · ${haze.index} ${aqi}` : `Check air quality · ${haze.index} ${aqi}`) : verb;
    if (!weatherUnknown && warning.activeCount > 0) { why = metReason(leadBulletin(warning.items)) || boardText("Active now, title not published", "Aktif sekarang, tajuk tidak diterbitkan", "现正生效，未公布标题"); first = readMet; }
    else if (airBad) { why = airWhy; first = boardText("Check the official air reading before outdoor work.", "Semak bacaan udara rasmi sebelum membuat kerja di luar.", "安排户外工作前，请查看官方空气质量读数。"); }
  }
  const coverageWarning = state.lang === "ms" ? "Sahkan keadaan sungai — data tidak lengkap atau lama." : state.lang === "zh" ? "请核实河流情况：数据不完整或已过时。" : "Verify river conditions — data incomplete or outdated.";
  // Never soften "Get ready" or "Act now" because a reading aged; the chip says it did.
  if (health.uncertain && !floodAct && !floodPrep && !elevatedGauge && (weatherUnknown || !(warning.activeCount > 0)) && !airBad) { verb = boardText("Verify river readings", "Sahkan bacaan sungai", "核实河流水位"); why = coverageWarning; }
  if (weatherUnknown && !health.uncertain && !floodAct && !floodPrep && !airBad) { verb = t("weatherUnknown"); why = metSummary(warning); first = readMet; }
  el.dataset.lead = !floodAct && !floodPrep && hazeVerb ? "air" : first === readMet ? "met" : "";
  const chips = [];
  chips.push(`<span class="verdict-chip" title="${escapeHtml(health.uncertain ? coverageWarning : "")}" data-tone="${health.uncertain ? "warn" : health.highest === "normal" ? "ok" : "alert"}">${health.uncertain ? t("verifyReading") : t("gauge" + health.highest[0].toUpperCase() + health.highest.slice(1))} · ${health.count}/${health.total}</span>`);
  // A river at Alert is always on the bar, whoever holds the headline.
  const order = ["alert", "warning", "danger"];
  const high = healthModule.recentRiverReadings(payload.infobanjir, "greater_kuching", Date.now())
    .filter((g) => g.band !== "normal").sort((a, b) => order.indexOf(b.band) - order.indexOf(a.band));
  if (high.length && !String(why).includes(high[0].name)) chips.push(`<span class="verdict-chip" data-tone="alert">${escapeHtml(high[0].name)} · ${t("gauge" + high[0].band[0].toUpperCase() + high[0].band.slice(1))} ${high[0].waterLevelM} m${high.length > 1 ? ` +${high.length - 1}` : ""}</span>`);
  // The status is also the source action on wide screens.
  const warningLabel = weatherUnknown ? t("weatherUnverified") : warning.activeCount > 0 ? metSummary(warning) : boardText("MET check clear", "Semakan MET tiada amaran", "MET 核查无警报");
  const warningTone = weatherUnknown ? "warn" : warning.activeCount > 0 ? "alert" : "ok";
  chips.push(`<a class="verdict-chip verdict-source" data-tone="${warningTone}" href="${escapeHtml(metBulletinUrl(met))}" title="${escapeHtml(metBulletinLabel())}" target="_blank" rel="noopener noreferrer">${escapeHtml(warningLabel)} ↗︎</a>`);
  if (aqi != null) chips.push(`<button type="button" class="verdict-chip verdict-source haze-evidence-open" data-tone="${aqi > 150 ? "alert" : aqi > 100 ? "warn" : "ok"}" title="${escapeHtml(`${haze.source} · ${haze.station} · ${haze.takenAt}`)}">${haze.index} · ${aqi}</button>`);
  // Phone: when weather or air holds the headline, the flood answer still shows.
  if (verb !== floodCardVerb(payload)) chips.push(`<span class="verdict-chip verdict-flood" data-tone="${floodWatch ? "warn" : "ok"}">${escapeHtml(boardText("Flood", "Banjir", "洪水"))}: ${escapeHtml(floodCardVerb(payload) || "—")}</span>`);
  const ff = payload.floodForecast;
  if (ff?.todayCms != null && ff?.peakCms != null) {
    const rising = ff.peakCms > ff.todayCms * 1.15;
    chips.push(`<span class="verdict-chip" data-tone="${rising ? "warn" : "ok"}" title="${escapeHtml(riverOutlookText(ff))}">${escapeHtml(boardText("Flow", "Aliran", "流量"))} ${Math.round(ff.todayCms)}→${Math.round(ff.peakCms)} m³/s ${escapeHtml(boardText("in 10 days", "dalam 10 hari", "（10天内）"))}</span>`);
  }

  // No reason line here any more. It was morningBrief().now[0] — the same
  // string renderBriefStrip already prints as the first line of "DO THIS
  // TODAY" — so the board was saying one sentence twice, 30px apart, and the
  // top line paid 21px for the privilege. tests/anti-slop.test.mjs pins that
  // the bar carries the headline and its statuses, and nothing else.
  const metUrl = metBulletinUrl(met);
  const metLinkLabel = metBulletinLabel();
  const metLinkHtml = (weatherUnknown || warning.activeCount > 0) && metUrl
    ? `<a class="verdict-met-link" href="${escapeHtml(metUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(metLinkLabel)} ↗︎</a>`
    : "";
  // Phone: alert chips are never folded away; the sheet only holds the rest,
  // and its toggle carries the worst tone it hides (no neutral lid on a warning).
  const folded = chips.filter((c) => !c.includes('data-tone="alert"') && !c.includes("verdict-flood"));
  const foldedTone = folded.some((c) => c.includes('data-tone="warn"')) ? "warn" : "ok";
  const sheetLabel = state.lang === "ms"
    ? `${folded.length} status`
    : state.lang === "zh"
      ? `${folded.length} 项`
      : `${folded.length} checks`;
  const wasOpen = el.dataset.sheetOpen === "true";
  el.dataset.repeats = String(verb === floodCardVerb(payload));
  el.dataset.flood = fa.band || "";
  el.innerHTML = `
    <div class="verdict-head">
      <span class="verdict-verb" data-rank="1" title="${escapeHtml(verb || payload.summary?.posture || "")}">${escapeHtml(verb || payload.summary?.posture || "—")}</span>
      ${metLinkHtml}
      <button type="button" class="verdict-sheet-toggle" data-tone="${foldedTone}"${folded.length ? "" : " hidden"} aria-expanded="${wasOpen ? "true" : "false"}" aria-controls="verdictChips">${escapeHtml(sheetLabel)} <span class="verdict-sheet-caret" aria-hidden="true">${wasOpen ? "▴" : "▾"}</span></button>
    </div>
    ${why && why !== verb ? `<span class="verdict-reason" data-rank="2">${escapeHtml(why)}</span>` : ""}
    ${!first ? "" : first === readMet
      ? `<a class="verdict-first" data-rank="3" href="${escapeHtml(metBulletinUrl(met))}" target="_blank" rel="noopener noreferrer">▸ ${escapeHtml(first)} ↗︎</a>`
      : `<span class="verdict-first" data-rank="3">▸ ${escapeHtml(String(first).match(/^.*?[.。](?=\s|$|\p{Script=Han})/u)?.[0] || first)}</span>`}
    <div id="verdictChips" class="verdict-chips">${chips.join("")}</div>`;
  el.querySelector(".haze-evidence-open")?.addEventListener("click", () => {
    const layer = URBAN_LAYERS.find(entry => entry.id === "haze_now");
    if (!layer || !state.map) return;
    if (!layer.active) {
      const control = document.querySelector('#urbanLayerToggle [data-id="haze_now"]');
      control?.click();
    } else {
      renderHazeCard(haze);
    }
    $("hazeCard")?.querySelector(".hc-close")?.focus({ preventScroll: true });
  });
  const toggleBtn = el.querySelector(".verdict-sheet-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const next = el.dataset.sheetOpen !== "true";
      el.dataset.sheetOpen = next ? "true" : "false";
      toggleBtn.setAttribute("aria-expanded", next ? "true" : "false");
      const caret = toggleBtn.querySelector(".verdict-sheet-caret");
      if (caret) caret.textContent = next ? "▴" : "▾";
    });
  }
}

// Zone 2 — the causal chain. Rain lands in a catchment, the gauge sees it
// lag_h hours later; dry soil (AMC I) absorbs, saturated soil (III) sheds.
// All numbers are already computed server-side (TimesFM + AMC + risk bands).
function renderCascade(payload) {
  const el = $("cascadePanel");
  if (!el) return;
  const fc = payload.forecast;
  // The rail beside this panel says when there is no current run.
  if (fc?.status !== "live" || !fc.series?.river_discharge) {
    el.innerHTML = "";
    return;
  }
  const rd = fc.series.river_discharge;
  const median = rd.median || [];
  const p10 = rd.quantiles?.p10 || [];
  const p90 = rd.quantiles?.p90 || [];
  const n = median.length;

  // Fan chart: p10–p90 envelope + median. viewBox 300×110, 5px margins.
  let fanSvg = "";
  if (n > 1 && p10.length === n && p90.length === n) {
    const maxV = Math.max(...p90) * 1.05;
    const X = (i) => (i / (n - 1)) * 290 + 5;
    const Y = (v) => 103 - (v / maxV) * 96;
    const path = (arr) => arr.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
    const envelope = path(p90) + " " + p10.slice().reverse().map((v, i) => `${X(n - 1 - i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
    fanSvg = `
      <div class="cascade-fan">
        <svg viewBox="0 0 300 110" preserveAspectRatio="none" role="img" aria-label="River discharge 14-day forecast fan">
          <polygon points="${envelope}" class="fc-band" stroke="none"/>
          <polyline points="${path(median)}" fill="none" stroke="var(--cyan)" stroke-width="1.5"/>
          <line x1="5" y1="103" x2="295" y2="103" stroke="var(--line)" stroke-width="1"/>
        </svg>
      </div>
      <div class="cascade-fan-caption">
        <span>TODAY ${Math.round(median[0])} m³/s</span>
        <span>worst case (p90) peaks ${Math.round(Math.max(...p90))} m³/s · day ${p90.indexOf(Math.max(...p90)) + 1}</span>
        <span>+${n} DAYS</span>
      </div>`;
  }

  const stations = Object.values(fc.stations || {}).sort((a, b) => (a.lag_h ?? 99) - (b.lag_h ?? 99));
  const bandShort = { normal: "OK", alert: "ALERT", warning: "WARN", danger: "DANGER" };
  const bandCell = (r) => `<span class="cascade-band" data-tone="${r?.band || "na"}">${bandShort[r?.band] || "—"}</span>`;
  const rows = stations.map(s => `
    <tr>
      <td>${escapeHtml(s.name)}</td>
      <td class="c-lag">${s.lag_h === 0 ? "now" : "+" + s.lag_h + "h"}</td>
      <td class="c-muted">${escapeHtml(s.amc?.label || "—")} ${s.amc?.class ? "(" + s.amc.class + ")" : ""}</td>
      <td class="c-muted">${s.cumulative_p90_mm?.day4 != null ? s.cumulative_p90_mm.day4 + " mm" : "—"}</td>
      <td>${bandCell(s.risk_6h)}</td>
      <td>${bandCell(s.risk_24h)}</td>
      <td>${bandCell(s.risk_72h)}</td>
    </tr>`).join("");

  el.innerHTML = `
    <div class="cascade-head">
      <div class="cascade-title">Rain → River Cascade · TimesFM 14-day</div>
      <div class="cascade-explain">Rain that falls in each catchment reaches its gauge after the lag shown. Dry soil (class I) absorbs the first storms; saturated soil (class III) sends them straight to the river. Risk bands are worst-case (p90) rainfall load vs catchment capacity.</div>
    </div>
    ${fanSvg}
    <table class="cascade-table">
      <thead><tr><th>Catchment</th><th>Lag</th><th>Soil</th><th>Rain p90 4d</th><th>6h</th><th>24h</th><th>72h</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="7" class="c-muted">No per-station forecasts this cycle.</td></tr>`}</tbody>
    </table>`;
}

// Zone 3 — hazard × exposure. The gauge MPP's directory places in each ward
// (GAUGE_WARD), beside the rated holdings behind it and the ward's councillor.
function renderWardRisk(payload) {
  const el = $("wardRiskPanel");
  if (!el) return;
  const wards = payload.mppCouncillors?.wards || [];
  const localities = payload.mppLocalities?.items || [];
  if (!wards.length || !localities.length) {
    el.innerHTML = `<div class="ward-risk-note">${escapeHtml(boardText("Ward list or locality register unavailable in this update.", "Senarai wad atau daftar lokaliti tidak tersedia dalam kemas kini ini.", "本次更新没有选区名单或地方登记册。"))}</div>`;
    return;
  }

  // Exposure: rated holdings per ward code from the 525-locality register.
  const holdings = {};
  for (const loc of localities) {
    const w = loc.wardCode || "X";
    holdings[w] = holdings[w] || { props: 0, locs: 0 };
    holdings[w].props += (loc.residential || 0) + (loc.commercial || 0) + (loc.industrial || 0);
    holdings[w].locs += 1;
  }

  const gaugeByWard = {};
  for (const g of payload.infobanjir?.stations || []) {
    const code = GAUGE_WARD[g.id];
    if (!code || g.band === "reference") continue;
    const cur = gaugeByWard[code];
    if (!cur || (BAND_TONE_ORDER[g.band] ?? 9) < (BAND_TONE_ORDER[cur.band] ?? 9)) gaugeByWard[code] = { band: g.band || "na", name: g.name };
  }

  const rows = wards.map(w => {
    const code = w.code;
    const h = holdings[code] || { props: 0, locs: 0 };
    const g = gaugeByWard[code];
    return { code, label: w.label, area: w.area, props: h.props, locs: h.locs,
             tone: g?.band || "na", gauge: g ? g.name : "" };
  }).sort((a, b) => (BAND_TONE_ORDER[a.tone] ?? 9) - (BAND_TONE_ORDER[b.tone] ?? 9) || b.props - a.props);

  el.innerHTML = `
    <div class="ward-risk-note">${escapeHtml(boardText("A gauge is listed only where MPP's directory names its ward. Open a ward for its brief and councillors.", "Tolok disenaraikan hanya jika direktori MPP menamakan wadnya. Buka wad untuk ringkasan dan ahli majlis.", "仅在 MPP 名录注明选区时才列出监测站。打开选区可查看简报和议员。"))}</div>
    ${rows.map(r => `
      <div class="ward-risk-row" data-ward="${r.code}" role="button" tabindex="0" title="${escapeHtml(boardText(`Open ward ${r.code} brief`, `Buka ringkasan wad ${r.code}`, `打开选区 ${r.code} 简报`))}">
        <span class="wr-dot" data-tone="${r.tone}"></span>
        <span class="wr-ward">${escapeHtml(String(r.label || r.code).replace(/^Ward\b/, boardText("Ward", "Wad", "选区")))}</span>
        <span class="wr-area">${escapeHtml(r.area || "")}</span>
        <span class="wr-props">${r.props ? `${r.props.toLocaleString()}<sup> ${escapeHtml(boardText("hldg", "pegangan", "处"))}</sup>` : "—"}</span>
        <span class="wr-gauge">${escapeHtml(r.gauge)}</span>
      </div>`).join("")}`;

  el.querySelectorAll(".ward-risk-row").forEach(row => {
    row.addEventListener("click", () => setActiveWard(row.dataset.ward));
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveWard(row.dataset.ward); }
    });
  });
}

// === The Catchment Story ================================================
// Learned from the Phuket dashboard's Slope Story
// (phuket/dashboard/docs/SLOPE-STORY.md). That project's lesson, in its own
// words: a visitor clicking around "saw materials, not an argument." Kuching
// had the same problem — terrain, telemetry, satellite growth and a forecast,
// each its own toggle, none of them speaking to each other.
//
// Click a gauge and this card states the chain plainly:
//   the gauge → the ground → who is exposed → what is coming → why → act.
// It fuses DID iHYDRO telemetry, AlphaEarth impervious surface, the
// TimesFM catchment forecast, the 525-locality register and the ward roster
// into one sentence the council can act on today.
//
// Honesty rule (Production Doctrine law 3): every row degrades explicitly. A
// station with no catchment model says so rather than borrowing another
// station's numbers. Only 3 of 35 gauges carry the full six-source join;
// the card never pretends otherwise.

const gaugeNoteHtml = (s) => { const said = GAUGE_NOTES[s.id]?.[state.lang];
  return said ? escapeHtml(said) : `<span lang="en">${escapeHtml(s.humanBrief || "")}</span>`; };

function closeCatchmentStory() {
  if (state.researchSelection?.kind === 'gauge') state.researchSelection = null;
  const el = $("catchmentStory");
  if (!el) return;
  el.hidden = true;
  el.innerHTML = "";
  state.activeStation = null;
  state.activeWaterPath = null;
  $("mapCanvas")?.focus({ preventScroll: true });
}

function renderCatchmentStory(station) {
  const el = $("catchmentStory");
  const payload = state.payload;
  if (!el || !station || !payload) return;
  state.activeStation = station.id;

  const band = station.band || "normal";
  el.dataset.band = band;
  el.hidden = false;

  // An old model run says nothing about the next 72 hours, least of all "soil is dry".
  const fc = payload.forecast?.status === "live" ? payload.forecast.stations?.[station.id] : null;
  // Impervious zones map to a gauge by `station`; when several drain to the
  // same gauge keep the hardest-sealed one — that's the one that sets the risk.
  const zone = (payload.impervious?.zones || [])
    .filter(z => z.station === station.id)
    .sort((a, b) => (b.impervious_fraction || 0) - (a.impervious_fraction || 0))[0];
  const sealed = zone ? Math.round(zone.impervious_fraction * 100) : null;
  const amc = fc?.amc;
  const lag = fc?.lag_h;
  const risk = fc?.risk_72h;
  const path = station.catchment;

  // Councillor join — only where MPP's directory names the gauge's ward. Naming
  // the wrong councillor is worse than naming none.
  let councillor = null, wardLabel = null;
  const gaugeWard = GAUGE_WARD[station.id];
  if (gaugeWard) {
    const ward = (payload.mppCouncillors?.wards || [])
      .find(w => w.code === gaugeWard || (w.codeGroup || []).includes(gaugeWard));
    if (ward) { wardLabel = ward.label; councillor = ward.councillors?.[0]; }
  }

  // WHY — the causal chain in plain language. Sealed ground shortens the lag;
  // wet soil removes the buffer. Both facts are already in the payload; the
  // sentence is the only thing that was missing.
  const lang = state.lang || "en";
  const arrival = Number.isFinite(lag)
    ? boardText(`Modelled lag: ${lag} h.`, `Sela masa model: ${lag} jam.`, `模型时滞为 ${lag} 小时。`)
    : boardText("Travel time unavailable.", "Masa perjalanan tidak tersedia.", "暂无传播时间。");

  const soilText = {
    I: {
      en: "Soil is dry and can still absorb the first storms.",
      ms: "Tanah kering dan masih boleh menyerap ribut awal.",
      zh: "土壤干燥，仍可吸收初期暴雨。"
    },
    II: {
      en: "Soil is partly wet — a second storm would mostly run off.",
      ms: "Tanah separuh lembap — ribut kedua kebanyakannya menjadi limpahan permukaan.",
      zh: "土壤部分湿润——第二场暴雨多将形成地表径流。"
    },
    III: {
      en: "Soil is already saturated; the next rain arrives almost entirely as runoff.",
      ms: "Tanah sudah tepu air; hujan seterusnya hampir keseluruhan menjadi limpahan air.",
      zh: "土壤已达饱和；下一轮降雨几乎全数形成地表径流。"
    }
  };
  const soilClause = amc && soilText[amc.class]?.[lang] ? soilText[amc.class][lang] : null;

  let why, whyIsBrief = false;
  if (soilClause) {
    const cover = sealed == null ? "" : boardText(
      `Estimated sealed surface: ${sealed}%. `,
      `Anggaran permukaan kedap: ${sealed}%. `,
      `估算硬化地表占 ${sealed}%。`
    );
    why = escapeHtml(`${cover}${arrival} ${soilClause}`);
  } else if (station.humanBrief) {
    why = gaugeNoteHtml(station);
    whyIsBrief = true;
  } else {
    why = lang === "ms" ? `<em>Tiada model tadahan untuk tolok ini — bacaan adalah telemetri sahaja.</em>`
      : lang === "zh" ? `<em>此站点暂无集水区模型——仅显示遥测读数。</em>`
      : `<em>No catchment model for this gauge yet — reading is telemetry only.</em>`;
  }

  // ACT — band drives the posture; the councillor makes it a phone call.
  const contact = councillor
    ? lang === "ms" ? ` Hubungi ${escapeHtml(councillor.title || "Cr.")} ${escapeHtml(councillor.name)}${councillor.phone ? " · " + escapeHtml(councillor.phone) : ""}.`
      : lang === "zh" ? ` 致电 ${escapeHtml(councillor.title || "Cr.")} ${escapeHtml(councillor.name)}${councillor.phone ? " · " + escapeHtml(councillor.phone) : ""}。`
      : ` Call ${escapeHtml(councillor.title || "Cr.")} ${escapeHtml(councillor.name)}${councillor.phone ? " · " + escapeHtml(councillor.phone) : ""}.`
    : "";

  let act;
  if (band === "danger" || band === "warning") {
    act = lang === "ms"
      ? `Tahap sedia-pindah. Sahkan pusat pemindahan yang dibuka dengan JKM dan semak arahan daerah.${contact}`
      : lang === "zh"
      ? `准备疏散态势。向 JKM 核实开放的疏散中心并查看地区指引。${contact}`
      : `Evacuate-ready posture. Confirm open shelters with JKM and check district instructions.${contact}`;
  } else if (band === "alert") {
    act = lang === "ms"
      ? `Tempatkan satu pasukan bergerak dan sahkan sapuan longkang di hulu.${contact}`
      : lang === "zh"
      ? `预置一支机动队伍，确认上游排水渠清淤。${contact}`
      : `Pre-position one mobile crew and confirm the drain sweep upstream.${contact}`;
  } else if (risk && risk.pct >= 25) {
    act = lang === "ms"
      ? `Sapu sekarang sebelum beban ramalan tiba. Belum perlu penempatan awal.${contact}`
      : lang === "zh"
      ? `在预测降雨到达前立即清理。暂不需提前进驻。${contact}`
      : `Sweep now, before the forecast load arrives. No pre-positioning yet.${contact}`;
  } else {
    act = lang === "ms"
      ? `Sapuan rutin mengikut jadual. Semak semula selepas hujan seterusnya.`
      : lang === "zh"
      ? `按计划进行常规清扫。在下一轮降雨后复核。`
      : `Routine sweep on schedule. Re-check after the next rain band.`;
  }

  const row = (label, body) => `
    <div class="cs-row">
      <div class="cs-row-label">${label}</div>
      <div class="cs-row-body">${body}</div>
    </div>`;

  // Every generated phrase in the card, per language. Station notes written by
  // hand (why / exposure / last event) stay in their original English.
  const L = {
    en: { noReading: "no live reading", alertAt: "Alert at", bands: { normal: "Normal", alert: "Alert", warning: "Warning", danger: "Danger", reference: "Reference" },
      rainP90: "rain p90", risk: "risk", arrivesNow: "arrives now", lag: "lag", notTimesfm: "not in the TimesFM catchment set — telemetry only",
      forecastRain: "forecast rain / 6 h", segments: "segments", reach: "mapped connections near this gauge.", geomNote: "The network shows mapped connections. Flow direction and flood timing require other evidence.",
      pathLoading: "Loading public drainage geometry for this water-path context…", pathMissing: "Public drainage geometry is unavailable for this gauge. The level remains a JPS/iHYDRO observation.",
      notSurveyed: "exposure not yet surveyed for this gauge", curatedEst: "curated estimate · not an official survey", curatedNote: "curated note · verify with DID", originalEn: "" },
    ms: { noReading: "tiada bacaan langsung", alertAt: "Waspada pada", bands: { normal: "Normal", alert: "Waspada", warning: "Amaran", danger: "Bahaya", reference: "Rujukan" },
      rainP90: "hujan p90", risk: "risiko", arrivesNow: "tiba sekarang", lag: "sela", notTimesfm: "tiada dalam set tadahan TimesFM — telemetri sahaja",
      forecastRain: "ramalan hujan / 6 jam", segments: "segmen", reach: "saliran bersambung berhampiran tolok ini.", geomNote: "Peta menunjukkan sambungan saliran. Arah aliran dan masa banjir memerlukan bukti lain.",
      pathLoading: "Memuatkan geometri saliran awam untuk laluan air ini…", pathMissing: "Geometri saliran awam tiada untuk tolok ini. Paras air kekal sebagai pemerhatian JPS/iHYDRO.",
      notSurveyed: "pendedahan belum ditinjau untuk tolok ini", curatedEst: "anggaran kurasi · bukan tinjauan rasmi", curatedNote: "nota kurasi · sahkan dengan JPS", originalEn: "nota asal dalam bahasa Inggeris" },
    zh: { noReading: "暂无实时读数", alertAt: "警戒水位", bands: { normal: "正常", alert: "警戒", warning: "警告", danger: "危险", reference: "参考" },
      rainP90: "降雨 p90", risk: "风险", arrivesNow: "即时到达", lag: "滞后", notTimesfm: "不在 TimesFM 集水区模型内——仅遥测读数",
      forecastRain: "预测降雨 / 6 小时", segments: "段", reach: "此水位站附近相连的水道。", geomNote: "地图显示水道连接。流向与洪水到达时间需要其他证据。",
      pathLoading: "正在加载此水流路径的公共排水几何数据…", pathMissing: "此水位站暂无公共排水几何数据。水位仍以 JPS/iHYDRO 观测为准。",
      notSurveyed: "此水位站尚未调查受影响范围", curatedEst: "整理估算 · 非官方调查", curatedNote: "整理记录 · 请向水利灌溉局核实", originalEn: "原始记录为英文" },
  }[lang] || null;
  const Lx = L || { noReading: "no live reading" };
  const tagEn = (html) => Lx.originalEn ? `${html} <span class="cs-curated">${Lx.originalEn}</span>` : html;
  const level = station.waterLevelM != null
    ? `<span class="cs-num">${station.waterLevelM} m</span>`
    : `<em>${Lx.noReading}</em>`;
  const alertAt = station.thresholds?.alert != null ? ` · ${Lx.alertAt} ${station.thresholds.alert} m` : "";
  const bandText = Lx.bands?.[band] || station.bandLabel || band;

  const sealedLabel = lang === "ms" ? "permukaan kedap di hulu" : lang === "zh" ? "上游硬化地表" : "sealed upstream";
  const soilLabel = lang === "ms" ? "tanah" : lang === "zh" ? "土壤" : "soil";
  const ground = sealed != null
    ? `<span class="cs-num">${sealed}%</span> ${sealedLabel}${amc ? ` · ${soilLabel} ${escapeHtml(amc.label)} (${amc.class})` : ""}`
    : amc ? `${soilLabel} ${escapeHtml(amc.label)} (${amc.class})`
    : `<em>${lang === "ms" ? "tiada model tadahan untuk tolok ini" : lang === "zh" ? "暂无集水区模型" : "no catchment model for this gauge"}</em>`;

  const next = fc
    ? `${Lx.rainP90} <span class="cs-num">${fc.cumulative_p90_mm?.day4 ?? "—"} mm</span>/4d · ${Lx.risk} ${(risk?.band || "—").toUpperCase()} ${risk?.pct ?? "—"}%${lag === 0 ? ` · ${Lx.arrivesNow}` : lag != null ? ` · ${Lx.lag} +${lag}h` : ""}`
    : `<em>${Lx.notTimesfm}</em>`;

  const distance = path?.snapDistanceKm == null ? "" : `${num(path.snapDistanceKm, 3)} km`;
  const extractDate = path?.sourceFetchedAt?.slice(0, 10) || evidenceText("unknown", state.lang);
  const association = boardText(`Nearest mapped reach: ${path?.snapSegmentName || path?.snappedSegmentId} · ${distance} · OSM extract ${extractDate}.`,
    `Saluran terdekat dalam peta: ${path?.snapSegmentName || path?.snappedSegmentId} · ${distance} · ekstrak OSM ${extractDate}.`,
    `地图上最近的河段：${path?.snapSegmentName || path?.snappedSegmentId} · ${distance} · OSM 数据提取于 ${extractDate}。`);
  const ambiguous = boardText("Several mapped waterways are similarly close. The gauge-to-channel match is uncertain.",
    "Beberapa saluran dalam peta hampir sama dekat. Padanan dengan tolok belum pasti.",
    "附近多条水道距离相近，暂无法确定测站对应的河段。");
  const waterPath = path?.status === "snapped"
    ? `<span class="cs-num">${path.segmentCount} ${Lx.segments} · ${path.totalLengthKm} km</span> ${Lx.reach} ${escapeHtml(association)} <em>${Lx.geomNote}</em>`
    : `<em>${escapeHtml(path?.status === "loading" ? Lx.pathLoading : path?.status === "ambiguous" ? ambiguous : Lx.pathMissing)}</em>`;

  const sources = ["JPS/iHYDRO", path?.status === "snapped" ? "OpenStreetMap drainage (reference geometry)" : null, zone ? "AlphaEarth" : null, fc ? "TimesFM" : null, councillor ? "MPP roster" : null]
    .filter(Boolean).join(" · ");

  el.innerHTML = `
    <div class="cs-head">
      <div>
        <div class="cs-kicker"><span class="cs-dot"></span>${t("csKicker")}</div>
        <div class="cs-name">${escapeHtml(station.name)}</div>
        <div class="cs-sub">${escapeHtml(station.basin || "Sarawak basin")}${station.council ? " · " + escapeHtml(station.council) : ""}${wardLabel ? " · " + escapeHtml(wardLabel) : ""}</div>
      </div>
      <button type="button" class="cs-close" aria-label="${t("csClose")}">✕</button>
    </div>
    <div class="cs-rows">
      ${row(t("csGauge"), `${level} · ${escapeHtml(bandText)}${alertAt}`)}
      ${row(t("csGround"), ground)}
      ${row(t("csPath"), waterPath)}
      ${row(t("csExposed"), station.affectedEstimate ? `${tagEn(escapeHtml(station.affectedEstimate))} <span class="cs-curated">${Lx.curatedEst}</span>` : `<em>${Lx.notSurveyed}</em>`)}
      ${row(t("csNext"), next)}
      ${row(t("csWhy"), whyIsBrief ? tagEn(why) : why)}
      ${row(t("csAct"), act)}
      ${station.lastEvent ? row(t("csLast"), `${tagEn(`<em>${escapeHtml(station.lastEvent)}</em>`)} <span class="cs-curated">${Lx.curatedNote}</span>`) : ""}
      <div class="cs-src">${sources}</div>
    </div>`;

  const closeBtn = el.querySelector(".cs-close");
  closeBtn?.addEventListener("click", closeCatchmentStory);
  closeBtn?.focus({ preventScroll: true });
}

// Zone 5 — the strategic argument. Satellite-measured growth + sealed-surface
// share, each hardening zone tied to the gauge that inherits its runoff.
function renderGrowthStory(payload) {
  const el = $("growthStory");
  if (!el) return;
  const ae = payload.alphaEarth;
  const imp = payload.impervious;
  const totals = payload.mppLocalities?.totals || {};
  if (!imp?.stats && !ae) {
    el.innerHTML = `<div class="growth-lead">${escapeHtml(boardText("No satellite growth data in this update.", "Tiada data pertumbuhan satelit dalam kemas kini ini.", "本次更新没有卫星增长数据。"))}</div>`;
    return;
  }

  const meanPct = imp?.stats?.mean != null ? Math.round(imp.stats.mean * 100) : null;
  const p90Pct = imp?.stats?.p90 != null ? Math.round(imp.stats.p90 * 100) : null;
  const years = ae?.years ? `${ae.years.a}–${ae.years.b}` : "2017–2024";
  const stationName = (id) => (payload.infobanjir?.stations || []).find(s => s.id === id)?.name || id;

  const zones = (imp?.zones || []).slice().sort((a, b) => (b.impervious_fraction || 0) - (a.impervious_fraction || 0));
  const zoneRows = zones.map(z => {
    const pct = Math.round((z.impervious_fraction || 0) * 100);
    return `
      <div class="growth-zone-row" title="${escapeHtml(z.note || "")}">
        <span class="gz-name">${escapeHtml(z.name)}</span>
        <span class="gz-bar"><span class="gz-bar-fill" style="width:${pct}%"></span></span>
        <span class="gz-pct">${pct}%</span>
        <span class="gz-gauge">${escapeHtml(stationName(z.station))}</span>
      </div>`;
  }).join("");

  el.innerHTML = `
    <div class="growth-lead">${boardText(`Satellite estimates of built ground, ${years}.`, `Anggaran satelit bagi tanah terbina, ${years}.`, `卫星估算的已建地面，${years}。`)} ${meanPct != null ? boardText(`By ${imp.year}, <strong>${meanPct}% of the monitored basin is sealed surface</strong> in the land-cover estimate.`, `Menjelang ${imp.year}, <strong>${meanPct}% lembangan yang dipantau ialah permukaan kedap</strong> menurut anggaran litupan tanah.`, `按土地覆盖估算，到 ${imp.year} 年，<strong>监测流域的 ${meanPct}% 为不透水地面</strong>。`) : ""}</div>
    <div class="growth-stats">
      ${meanPct != null ? `<div class="growth-stat"><div class="g-val">${meanPct}%</div><div class="g-label">${boardText(`basin sealed (mean, ${imp.year})`, `lembangan kedap (purata, ${imp.year})`, `流域不透水比例（平均，${imp.year}）`)}</div></div>` : ""}
      ${p90Pct != null ? `<div class="growth-stat"><div class="g-val">${p90Pct}%</div><div class="g-label">${escapeHtml(boardText("or more sealed in the most built-up tenth", "atau lebih kedap di sepersepuluh paling padat", "或以上不透水（最密集的十分之一区域）"))}</div></div>` : ""}
      ${totals.residential ? `<div class="growth-stat"><div class="g-val">${totals.residential.toLocaleString()}</div><div class="g-label">${escapeHtml(boardText("residential holdings on register", "pegangan kediaman berdaftar", "登记住宅物业"))}</div></div>` : ""}
      ${totals.localities ? `<div class="growth-stat"><div class="g-val">${totals.localities}</div><div class="g-label">${boardText(`localities · ${totals.stateConstituencies || "—"} state seats`, `lokaliti · ${totals.stateConstituencies || "—"} kerusi DUN`, `个地方 · ${totals.stateConstituencies || "—"} 个州议席`)}</div></div>` : ""}
    </div>
    <div class="growth-zones">${zoneRows}</div>
    <div class="growth-foot">${escapeHtml(boardText("Zone and gauge pairings are model associations. Open Growth and Impervious Surface in Map layers for satellite context.", "Padanan zon dan tolok ialah kaitan model. Buka Pertumbuhan dan Permukaan Kedap dalam Lapisan peta untuk konteks satelit.", "分区与测站的配对来自模型。请在地图图层中查看增长与不透水地表。"))}</div>`;
}

function renderDashboard(payload) {
  state.payload = payload;
  completeClimateInBrowser(payload);
  // Dynamic <title> — encodes current posture + warning count so the browser
  // tab itself is a status indicator. Safe / Watch / Stretched glyph prefix.
  const postureToken = String(payload?.summary?.posture || "stable").toLowerCase();
  const titlePrefix = postureToken === "stretched" ? "▲" : postureToken === "watch" || postureToken === "steady-watch" ? "◐" : "▰";
  const metCount = warningHealth(payload?.metWarnings).activeCount;
  const titleSuffix = metCount > 0 ? ` · ${metCount} MET` : "";
  document.title = `${titlePrefix} ${(payload.site?.title || "Greater Kuching IOC")}${titleSuffix}`;
  if (payload.site?.title) $("titleText").title = payload.site.title;
  // Today's Brief — dynamic teleprompter line. Replaces the static partnership
  // subtitle (the partner-row of logos already credits the same partners visually).
  const subtitle = $("subtitleText");
  if (subtitle) {
    subtitle.classList.add("today-brief");
    subtitle.innerHTML = composeTodayBrief(payload);
  }
  $("summaryLead").textContent = payload.summary.headline;
  $("mapSummary").textContent = payload.summary.detail;
  renderRuntimeMeta(payload);
  renderDeltaDigest(payload);
  renderBriefStrip(payload);

  renderVerdict(payload);
  renderCascade(payload);
  renderWardRisk(payload);
  renderGrowthStory(payload);
  // Keep an open Catchment Story live across the 60s refresh — the gauge
  // reading in it must never go stale while the card sits open.
  if (state.activeStation) {
    const fresh = (payload.infobanjir?.stations || []).find(s => s.id === state.activeStation);
    if (fresh) {
      const path = deriveConnectedWaterPath(fresh) || state.activeWaterPath;
      renderCatchmentStory(path ? { ...fresh, catchment: path } : fresh);
    } else closeCatchmentStory();
  }

  renderFloodAction(payload);
  renderHydroGauges(payload);
  renderPosture(payload);
  renderForecastRail(payload);
  renderFloodMatrix(payload);
  renderCitizenReports(payload);
  // Decision-relevance order, not payload order: water first, then air, heat, context.
  // The official API card replaces the modelled AQI whenever NREB reports, and
  // leads the strip while the city's air is Unhealthy or worse.
  const hz = hazeState(payload, Date.now());
  const airId = hz?.tier === "official" ? "nreb-api" : hz?.tier === "mirror" ? "waqi-aqi" : "aqi";
  const existingAir = payload.metrics.find(metric => metric.id === airId);
  const airMetric = hz?.tier === "official" && hz.station === "Kuching" && existingAir
    ? existingAir
    : { id: airId, label: hz?.index || "US AQI", value: hz?.api ?? null,
        tone: hz?.api > 100 ? "warn" : "neutral",
        history: hz?.tier === "model" ? existingAir?.history : null,
        context: hz ? [hazeEvidence(hz, state.lang).label, hz.station, compactNrebObservation(hz.takenAt, state.lang)].join(" · ")
          : boardText("Current air reading unavailable", "Bacaan udara semasa tiada", "暂无当前空气质量读数") };
  // The aircraft feed refuses cloud servers, so its card is usually empty. Show it
  // only when it is live; otherwise the last place goes to satellite fire counts.
  const last = payload.airport?.status === "live" || !payload.metrics.some(m => m.id === "fires") ? "airport" : "fires";
  const metricOrder = hz?.tier === "official" && hz.api > 100
    ? [airId, "pm25", "rain6h", "flood-watch", "heat", last]
    : ["rain6h", "flood-watch", airId, "pm25", "heat", last];
  const curated = metricOrder.map(id => id === airId ? airMetric : payload.metrics.find(m => m.id === id)).filter(Boolean);
  renderMetrics(curated.length >= 4 ? curated : payload.metrics.slice(0, 6));
  renderMap(payload);
  updateMapKicker();
  renderWardCategoryBar();
  if (state.activeStation && state.activeWaterPath) {
    const fresh = (payload.infobanjir?.stations || []).find((station) => station.id === state.activeStation);
    if (fresh) highlightCatchment({ ...fresh, catchment: state.activeWaterPath }, BAND_COLORS[fresh.band] || "#8aa2c8", { frame: false }); // a refresh must not move the map
  }
  renderAirportStats(payload.airport);
  renderNewsIntake(payload.news);
  renderOfficialPulse(payload);
  renderWaterSupply(payload);
  renderRainRegime(payload);
  renderHazeSource(payload);
  refreshHazeLayer(payload);
  renderTide(payload);
  renderCoverage(payload);
  renderMppServicesDirectory();
  renderMppCouncillors(payload);
  renderMppLocalities(payload);

  // Directives — with human context, click-cyclable status, age-decayed borders.
  renderDirectives(currentDirectives(payload));

  // Ticker — Padawan scope prefers official-tier headlines (UKAS / TVS / MPP / MBKS / DBKU) first
  const allNews = payload.news.items || [];
  const news = isPadawanScope()
    ? [...allNews.filter(i => i.isOfficial), ...allNews.filter(i => !i.isOfficial)].slice(0, 8)
    : allNews.slice(0, 8);
  $("newsRail").innerHTML = [...news,...news].map(n=>`<span class="ticker-item"><span class="ticker-source">${escapeHtml(n.languageBadge || (n.isOfficial ? "OFF" : n.source))}</span> ${escapeHtml(n.title)}</span>`).join("");

  // Signals
  const signalHtml = payload.metrics.slice(0,4).map(s=>`
    <div class="signal-card"><strong>${escapeHtml(String(s.id).toUpperCase())} // ${escapeHtml(String(s.label).toUpperCase())}</strong>
    <div class="val">${num(s.value,1)}<sup>${escapeHtml(s.unit || "")}</sup></div>
    <div class="meta">${escapeHtml(s.context || "")}</div></div>`).join("");

  // Ground-truth additions: Flood Watch (DID iHYDRO) + APIMS ground AQ.
  const ib = payload.infobanjir;
  const apims = payload.apims;
  let groundHtml = "";
  if (ib) {
    const top = (ib.stations || [])
      .slice()
      .sort((a, b) => {
        const order = { danger: 0, warning: 1, alert: 2, normal: 3, reference: 4 };
        return (order[a.band] ?? 9) - (order[b.band] ?? 9);
      })
      .slice(0, 2);
    const snapped = (ib.stations || []).filter(s => s.catchment?.status === "snapped");
    const catchLine = ib.catchmentStatus === "reference"
      ? `<div class="meta">${escapeHtml(boardText(`Mapped waterways near ${snapped.length} gauges`, `Saluran dipetakan berhampiran ${snapped.length} tolok`, `${snapped.length} 个水位站附近有已绘制水道`))}</div>`
      : "";
    groundHtml += `
      <div class="signal-card" data-band="${ib.highestBand}">
        <strong>River gauges · DID iHYDRO</strong>
        <div class="val">${ib.liveCount}<sup>/${ib.stationCount}</sup></div>
        <div class="meta">${(ib.highestBandLabel || "Reference").toUpperCase()} · ${glyphHTML(ib.status === "live" ? "live" : "cached", ib.status === "live" ? "live feed" : "reference hold")}</div>
        ${top.map(s => `<div class="meta">${escapeHtml(s.name)} · ${s.waterLevelM != null ? s.waterLevelM + "m" : "—"} (${escapeHtml(s.bandLabel)})${s.catchment?.status === "snapped" ? ` · ${s.catchment.segmentCount}seg` : ""}</div>`).join("")}
        ${catchLine}
      </div>`;
  }
  if (apims) {
    const w = apims.worst;
    groundHtml += `
      <div class="signal-card">
        <strong>WAQI · US AQI</strong>
        <div class="val">${w?.aqi ?? "—"}<sup>${escapeHtml(w?.band?.key || apims.status)}</sup></div>
        <div class="meta">${(apims.stations || []).map(s => `${glyphHTML(s.status || (s.aqi != null ? "live" : "offline"), s.label + ": " + (s.aqi ?? "—"))}`).join(" · ")}</div>
        <div class="meta">${glyphHTML(apims.status || "live", "src: aqicn.org · " + (apims.tokenMode || "demo") + " token")}</div>
      </div>`;
  }

  const met = payload.metWarnings;
  const assessment = warningHealth(met);
  const metHtml = met ? `
    <div class="signal-card" data-warning-state="${assessment.state}">
      <strong>MET Malaysia</strong>
      <div class="meta">${escapeHtml(metSummary(assessment))}</div>
      <a href="${escapeHtml(metBulletinUrl(met))}" target="_blank" rel="noopener noreferrer">${escapeHtml(metBulletinLabel())} ↗︎</a>
    </div>` : "";

  $("signalCards").innerHTML = signalHtml + groundHtml + metHtml;

  // Jurisdictions — Padawan scope shows only MPP; Greater Kuching shows all 3
  const visibleJurs = isPadawanScope()
    ? payload.jurisdictions.items.filter(j => j.id === "mpp")
    : payload.jurisdictions.items;
  $("jurisdictionCards").innerHTML = visibleJurs.map(j=>`
    <div class="municipality-tag" style="border-color:${j.accent};color:${j.accent}">${j.code} // ${j.areaKm2}km2</div>`).join("");

  // Map legend
  renderGisLegend(URBAN_LAYERS.filter(l => l.active).map(l => l.id));
  $("watchpointList").innerHTML = MAP_WATCHPOINTS.map(w=>`<span>${w}</span>`).join("");

  // Intel panel: economy + news digest + trends + bypass tracker
  renderIntelPanel(payload);
  renderFloodForecast(payload.floodForecast);
  if (!isPadawanScope()) renderBypassTracker();
  if (!isPadawanScope()) renderQualitativeLens(payload);

  // Pass 3 additions
  renderEventsStack(payload);
  renderTelemetryStrip(payload);

  // Sources — rendered in every scope: the Sources tab and the operator
  // guide's "Data sources" shortcut must never open an empty panel.
  renderSourceMatrix(payload);
  renderResearch(payload);
  renderSourceList(payload);

  queueMapResize();
}

// --- Theme Toggle ---
function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", state.theme);
  if (state.cesiumViewer && window.Cesium) {
    state.cesiumViewer.scene.backgroundColor = window.Cesium.Color.fromCssColorString(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
    state.cesiumViewer.scene.requestRender();
  }
  const tp = document.querySelector(".leaflet-tile-pane");
  if (tp) tp.style.filter = "";
  const btn = $("themeToggle");
  if (btn) btn.textContent = state.theme === "dark" ? "LIGHT" : "DARK";
}

function toggleTextScale() {
  state.textScale = state.textScale === "large" ? "default" : "large";
  document.documentElement.dataset.textScale = state.textScale;
  writeStoredTextScale(state.textScale);
  const btn = $("textScaleToggle");
  if (btn) {
    const large = state.textScale === "large";
    btn.setAttribute("aria-pressed", String(large));
    btn.textContent = large ? "TEXT −" : "TEXT +";
  }
  state.map?.invalidateSize?.();
}

function renderTextScaleToggle() {
  const btn = $("textScaleToggle");
  if (!btn) return;
  const large = state.textScale === "large";
  btn.setAttribute("aria-pressed", String(large));
  btn.textContent = large ? "TEXT −" : "TEXT +";
  btn.addEventListener("click", toggleTextScale);
}

// --- Language Toggle ---
function setLang(lang) {
  $('evidenceDialog')?.close();
  state.activeLocality = null;
  state.lang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  document.dispatchEvent(new CustomEvent("operator-language", { detail: lang }));
  // Update labels
  $("titleText").textContent = ({en:"Greater Kuching IOC",ms:"IOC Greater Kuching",zh:"大古晋城市运行中心"})[state.lang] || "Greater Kuching IOC";
  $("subtitleText").textContent = t("subtitle");
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  // Scope pill text follows the active language.
  const pill = $("scopePill");
  if (pill && state.scope) {
    pill.textContent = SCOPES[state.scope].pill[state.lang] || SCOPES[state.scope].pill.en;
  }
  // Re-render focus toggle labels
  if (state.payload) {
    renderRuntimeMeta(state.payload);
    renderBriefStrip(state.payload);
    renderDirectives(currentDirectives(state.payload));
    renderVerdict(state.payload);
    if (state.activeStation) {
      const st = (state.payload.infobanjir?.stations || []).find(s => s.id === state.activeStation);
      if (st) renderCatchmentStory(st);
    }
    renderFloodAction(state.payload);
    renderFloodForecast(state.payload.floodForecast);
    renderHydroGauges(state.payload);
    renderForecastRail(state.payload);
    renderFloodMatrix(state.payload);
    renderCascade(state.payload);
    renderUrbanLayerToggle();
    renderGisLegend(URBAN_LAYERS.filter(l => l.active).map(l => l.id));
    renderInsights(state.payload);
    renderPosture(state.payload);
    if (state.lastMetrics) renderMetrics(state.lastMetrics);
    renderOfficialPulse(state.payload);
    renderWaterSupply(state.payload);
    renderRainRegime(state.payload);
    renderHazeSource(state.payload);
    renderTide(state.payload);
    renderCoverage(state.payload);
    renderResearch(state.payload);
    renderMppLocalities(state.payload);
    renderMppServicesDirectory();
    renderAirportStats(state.payload.airport);
    renderEventsStack(state.payload);
    renderCitizenReports(state.payload);
    if (state.map) renderLayerToggle(state.payload.mapLayers || buildMapLayers());
    for (const [id, name] of [["coordCopy", boardText("Copy", "Salin", "复制")], ["coordReport", boardText("Report", "Lapor", "报告")]]) if ($(id)) $(id).textContent = name;
    renderMppCouncillors(state.payload);
    renderWardRisk(state.payload);
    renderGrowthStory(state.payload);
    renderSourceMatrix(state.payload);
    renderSourceList(state.payload);
    renderNewsIntake(state.payload.news);
    renderIntelPanel(state.payload);
    if (state.activeWard) {
      renderWardBrief(state.activeWard, state.payload);
    }
  }
  // Highlight active lang button
  document.querySelectorAll(".lang-btn").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  state.terrain?.render();
  updateMapKicker();
  renderWardCategoryBar();
  const heroBtn = $("heroMapToggleBtn");
  if (heroBtn) {
    const labelEl = heroBtn.querySelector(".hero-label");
    if (labelEl) labelEl.textContent = state.heroMapMode ? t("deepTrayToggle") : t("heroMapToggle");
  }
}

// --- Keyboard shortcuts + help overlay ---
// Power-user navigation: ?, esc, 1-9/0 → wards, w → cycle, e → export,
// shift+e → print, t → theme, r → refresh, g → toggle full mode.
const SHORTCUT_WARD_MAP = ["A", "B", "D", "FG", "H", "I", "JL", "K", "M", "NPQ"];

function isTypingTarget(el) {
  if (!el) return false;
  const tag = (el.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (el.isContentEditable) return true;
  return false;
}

function renderHelpOverlay() {
  const at = { en: 0, ms: 1, zh: 2 }[state.lang] || 0;
  $("helpOverlay").innerHTML = `
    <header class="help-head"><span id="helpTitle" class="help-title">${escapeHtml(boardText("Keys and marks", "Kekunci dan tanda", "按键与标记"))}</span>
      <button type="button" class="help-close" aria-label="${escapeHtml(boardText("Close", "Tutup", "关闭"))}">✕</button></header>
    <dl class="help-keys">${HELP_KEYS.map(([key, ...said]) => `<dt><kbd>${escapeHtml(key)}</kbd></dt><dd>${escapeHtml(said[at])}</dd>`).join("")}</dl>
    <dl class="help-glyphs">${HELP_MARKS.map(([mark, tone, ...said]) => `<dt><span class="glyph" data-tone="${tone}">${mark}</span></dt><dd>${escapeHtml(said[at])}</dd>`).join("")}</dl>`;
  $("helpOverlay").querySelector(".help-close").addEventListener("click", hideHelpOverlay);
}
// A native modal dialog keeps Tab inside, closes on Escape and returns focus.
function showHelpOverlay() { renderHelpOverlay(); $("helpOverlay").showModal(); }
function hideHelpOverlay() { $("helpOverlay").close(); }
function toggleHelpOverlay() { $("helpOverlay").open ? hideHelpOverlay() : showHelpOverlay(); }

function cycleWard(direction) {
  const order = SHORTCUT_WARD_MAP;
  const cur = state.activeWard;
  if (!cur) {
    setActiveWard(order[direction > 0 ? 0 : order.length - 1]);
    return;
  }
  const idx = order.indexOf(cur);
  if (idx < 0) {
    setActiveWard(order[0]);
    return;
  }
  const next = (idx + direction + order.length) % order.length;
  setActiveWard(order[next]);
}

// --- Scope toggle (Geographic scope: Padawan vs Greater Kuching) ---
// Drives the masthead scope-toggle button + the `s` keyboard shortcut. Reactive:
// no full reload — just rewires the scope state, re-fits the map, and re-runs
// renderDashboard() so the filtered data flows through the same renderers.
function setScope(scope, { silent = false } = {}) {
  $('evidenceDialog')?.close();
  state.activeLocality = null;
  if (!VALID_SCOPES.includes(scope)) return;
  if (state.scope === scope) return;
  state.terrain?.clear();
  state.scope = scope;
  writeStoredScope(scope);
  // The open gauge may not exist in the new scope's station set.
  closeCatchmentStory();
  // Keep the html data-view attribute in lockstep so the existing
  // `[data-view="secretary"]` CSS rules gate the trimmed panel set.
  document.documentElement.dataset.view = scope === "padawan" ? "secretary" : "full";

  // Masthead scope pill text + active button state.
  const pill = $("scopePill");
  if (pill) {
    pill.dataset.scope = scope;
    pill.textContent = SCOPES[scope].pill[state.lang] || SCOPES[scope].pill.en;
  }
  document.querySelectorAll(".scope-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.scope === scope);
  });

  // Re-fit the map to the new scope's default extent.
  if (state.map) {
    if (scope === "padawan") {
      fitMapToPadawan();
      // In Padawan scope, ensure wards layer is active
      const wardsBtn = document.querySelector(`#urbanLayerToggle button[data-id="mpp_wards"]`);
      if (wardsBtn && !wardsBtn.classList.contains("active")) wardsBtn.click();
    } else {
      const cfg = SCOPES[scope];
      state.map.setView(cfg.mapCenter, cfg.mapZoom + BIG, { animate: true });
    }
    state.hasInitialMapFit = state.map.getSize().x > 0;
  }

  // In 3D mode, also fly the Cesium camera + re-render 3D entities
  // (since the scope filter changes which hydro + jurisdictions show).
  if (state.dimension === "3d" && state.cesiumInitialised) {
    if (state.cesiumViewer) {
      flyCesiumToScope(scope);
    }
    if (state.payload) {
      renderCesiumEntities(state.payload);
    }
  }

  updateMapKicker();
  renderWardCategoryBar();

  // Re-render the dashboard panels that branch on scope. No reload needed.
  if (state.payload) {
    renderDashboard(state.payload);
  }

  if (!silent) {
    const label = SCOPES[scope].label[state.lang] || SCOPES[scope].label.en;
    showToast(`▰ SCOPE: ${label}`, "ok");
  }
}

function toggleViewMode() {
  // Backwards-compat alias for the old `g` keyboard shortcut. Cycles scope
  // (no full reload — reuses the same reactive pipeline as the button).
  setScope(state.scope === "padawan" ? "greater_kuching" : "padawan");
}

// Wire the scope toggles (masthead + hero map header) + the inline pill to setScope().
function renderScopeToggle() {
  document.querySelectorAll(".scope-btn").forEach(btn => {
    btn.addEventListener("click", () => setScope(btn.dataset.scope));
  });
  // Initialise the pill text + active button to match the hydrated scope.
  const pill = $("scopePill");
  if (pill) {
    pill.dataset.scope = state.scope;
    pill.textContent = SCOPES[state.scope].pill[state.lang] || SCOPES[state.scope].pill.en;
    pill.addEventListener("click", () => {
      setScope(state.scope === "padawan" ? "greater_kuching" : "padawan");
    });
  }
  document.querySelectorAll(".scope-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.scope === state.scope);
  });
  setupHeroMapControls();
  updateMapKicker();
  renderWardCategoryBar();
}

// --- 2D / 3D dimension toggle ---
// 2D = the existing Leaflet map (default). 3D = CesiumJS digital twin with
// ground-clamped council outlines, short hydro pins, and the Sarawak River
// polyline — no extruded jurisdiction "blobs". Cesium is lazy-loaded from
// a CDN only when the user flips to 3D. No Ion token — ArcGIS imagery.
let cesiumLoaderPromise = null;
// Cesium reads window.CESIUM_BASE_URL at load time to find its Workers,
// Assets, and Widgets/textures. Must be set BEFORE the script tag is
// inserted — by the time Cesium.js executes it has already tried to
// fetch its worker scripts. Setting it inside initCesium() is too late.
const CESIUM_VERSION = "1.121.0";
const CESIUM_BASE_URL_CDN = `https://cdn.jsdelivr.net/npm/cesium@${CESIUM_VERSION}/Build/Cesium/`;
window.CESIUM_BASE_URL = CESIUM_BASE_URL_CDN;
function loadCesium() {
  if (window.Cesium) return Promise.resolve();
  if (cesiumLoaderPromise) return cesiumLoaderPromise;
  cesiumLoaderPromise = new Promise((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${CESIUM_BASE_URL_CDN}Widgets/widgets.css`;
    // Subresource integrity: a swapped CDN file is refused, not executed.
    // Update both hashes together with CESIUM_VERSION.
    css.integrity = "sha384-ghEeMdcWWzRv/BPeUcX835vcKDGrxvROXisl/Btpv3GeekBUXTSPVcFJpI1Tcrgp";
    css.crossOrigin = "anonymous";
    document.head.appendChild(css);
    const script = document.createElement("script");
    script.integrity = "sha384-q9nNk8suPYjCO59e/4iaSYbUEDnj0FxTd2QoWXfFeF0+L5FSerVuCAjKXM/EYiD9";
    script.crossOrigin = "anonymous";
    script.src = `${CESIUM_BASE_URL_CDN}Cesium.js`;
    script.onload = () => resolve(window.Cesium);
    script.onerror = (e) => reject(new Error("Cesium CDN failed: " + (e?.message || e)));
    document.head.appendChild(script);
  });
  return cesiumLoaderPromise;
}

async function setDimension(dim) {
  if (!VALID_DIMS.includes(dim)) return;
  if (state.dimension === dim) return;
  state.dimension = dim;
  state.terrain?.clear();
  writeStoredDim(dim);

  // Active button + map-frame dim attribute (CSS gates the swap).
  const mapFrame = document.querySelector(".map-frame");
  if (mapFrame) mapFrame.dataset.dim = dim;
  document.querySelectorAll(".dim-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.dim === dim);
  });

  if (dim === "3d") {
    // Lazy-load Cesium on the first 3D toggle; subsequent toggles reuse
    // the in-memory viewer.
    if (!state.cesiumInitialised) {
      try {
        // The hills come with the engine; without them the ground stays flat.
        [, state.ground] = await Promise.all([loadCesium(), loadGround()]);
        // The user may have gone back, or clicked 3D again, while it loaded.
        if (!state.cesiumInitialised) { initCesium(); state.cesiumInitialised = true; }
        if (state.dimension !== "3d") return;
      } catch (err) {
        console.error("Cesium load failed:", err);
        // Best-effort fallback: stay in 2D, surface the error.
        state.dimension = "2d";
        state.terrain?.render();
        if (mapFrame) mapFrame.dataset.dim = "2d";
        document.querySelectorAll(".dim-btn").forEach(b => {
          b.classList.toggle("active", b.dataset.dim === "2d");
        });
        showToast("✕ 3D UNAVAILABLE", "alert");
        return;
      }
    } else if (state.cesiumViewer) {
      state.cesiumViewer.scene.requestRender();
    }
    // Repopulate 3D entities from the current payload (may have refreshed
    // since the last 3D view) and fly the camera to the active scope.
    if (state.payload) {
      renderCesiumEntities(state.payload);
      flyCesiumToScope(state.scope);
    }
    // The map3d div was display:none while Cesium constructed the viewer,
    // so the underlying canvas is 0×0. Force a resize + render so the
    // WebGL framebuffer matches the now-visible container.
    if (state.cesiumViewer) {
      state.cesiumViewer.resize();
      state.repaintUntil = Date.now() + 6000; // see keepGroundSharp
    }
  } else {
    // Back to 2D — Leaflet needs an invalidateSize after the container
    // is unhidden, otherwise tiles paint at the old (0×0) size.
    if (state.map) {
      setTimeout(() => {
        state.map.invalidateSize();
        if (!state.hasInitialMapFit) fitInitialView();
      }, 50);
    }
  }

  buildingLayer?.dimensionChanged(dim);
  regionalBuildings?.dimensionChanged();
}

function renderDimensionToggle() {
  document.querySelectorAll(".dim-btn").forEach(btn => {
    btn.addEventListener("click", () => btn.dataset.dim === "3d" ? regionalBuildings.show() : setDimension("2d"));
  });
  document.querySelectorAll(".dim-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.dim === state.dimension);
  });
}

// What shows where a tile has not arrived yet: close to the picture, never a white hole.
const UNDERLAY = { imagery: "#33443a", street: "#f2efe9", dark: "#232227", light: "#d4dadc" };
// Esri still speaks HTTP/1.1: a browser opens six connections per address. Two addresses, twice the tiles.
const ESRI_HOSTS = ["server", "services"], esriHosts = url => url.replace("//server.arcgisonline.com", "//{s}.arcgisonline.com");

// The Satellite / Street / Dark / Light choice, in 3D.
function setCesiumBase(viewer = state.cesiumViewer) {
  const Cesium = window.Cesium, layer = buildMapLayers().find(l => l.id === state.activeLayerId);
  if (!viewer || !layer) return;
  const satellite = layer.id === "imagery";
  const provider = new Cesium.UrlTemplateImageryProvider({
    // Esri has no closest level for about half the region. By default it answers with a grey
    // "not yet available" picture; blankTile=false makes it a 404, and the level above stays on screen.
    url: esriHosts(layer.url) + (satellite ? "?blankTile=false" : ""), subdomains: ESRI_HOSTS,
    maximumLevel: satellite || layer.id === "street" ? 19 : 16,
    credit: layer.id === "street" ? "© OpenStreetMap contributors" : "Tiles © Esri",
  });
  // One failed request used to leave that patch of ground blurred for good.
  provider.errorEvent.addEventListener(e => { e.retry = e.error?.statusCode !== 404 && e.timesRetried < 4; });
  viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString(UNDERLAY[layer.id]);
  viewer.imageryLayers.removeAll();
  viewer.imageryLayers.addImageryProvider(provider);
  if (!satellite && state.ground) addRelief3D(Cesium, viewer.imageryLayers, state.ground);
  viewer.scene.requestRender();
}

// On-demand rendering stops when nobody moves, even with half the ground still coarse.
// Paint on until every tile in view has arrived, however slow the line is.
function keepGroundSharp(viewer) {
  const scale = () => { // draw at the screen's own resolution, up to about 4K of pixels
    const { clientWidth: w, clientHeight: h } = viewer.container;
    viewer.useBrowserRecommendedResolution = false;
    if (w && h) viewer.resolutionScale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8.3e6 / (w * h)))) / (window.devicePixelRatio || 1);
  };
  scale();
  window.addEventListener("resize", scale);
  setInterval(() => {
    if (state.dimension !== "3d" || document.hidden) return;
    const loading = !viewer.scene.globe.tilesLoaded;
    if (loading || Date.now() < (state.repaintUntil || 0)) viewer.scene.requestRender();
    regionalBuildings?.sharpening(loading);
  }, 150);
}

function initCesium() {
  if (state.cesiumViewer) return;
  const Cesium = window.Cesium;
  // Defensive — CESIUM_BASE_URL is also set at module load (see above) but
  // some bundler-rewriting patterns can drop window properties; set it
  // again here before constructing the Viewer.
  window.CESIUM_BASE_URL = CESIUM_BASE_URL_CDN;

  // Ion-free setup. NOTE: blanking the token alone is NOT enough — the
  // Viewer still constructs its default Ion (Bing Aerial, asset 2) base
  // layer and fires https://api.cesium.com/v1/assets/2/endpoint, which
  // 401s after a ~4 s stall and surfaces as opaque "[object Object]"
  // console errors. baseLayer:false stops that request from ever being
  // made; the ArcGIS provider below is the only imagery.
  Cesium.Ion.defaultAccessToken = "";
  // Credit the engine in words: the large logo names Cesium ion, a service this board does not use.
  Cesium.CreditDisplay.cesiumCredit = new Cesium.Credit('<a href="https://cesium.com/" target="_blank" rel="noopener">CesiumJS</a>', true);

  const viewer = new Cesium.Viewer("map3d", {
    baseLayer: false,
    // Our own height file at true scale; flat when it did not load.
    terrainProvider: state.ground ? terrainProvider(Cesium, state.ground) : new Cesium.EllipsoidTerrainProvider(),
    // Strip Cesium's own chrome — the dashboard already has its own HUD.
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    animation: false,
    timeline: false,
    fullscreenButton: false,
    infoBox: false,
    selectionIndicator: false,
    requestRenderMode: true,   // Only render on demand (perf for static data)
    maximumRenderTimeChange: Infinity,
  });
  // Provider credits stay visible alongside the building-layer attribution.

  // requestRenderMode only paints on an explicit requestRender() call. The
  // globe's tile quadtree needs many consecutive frames to walk from coarse
  // to fine tiles as they stream in — a handful of manual requestRender()
  // calls isn't enough to drive that traversal to completion, so the scene
  // freezes on the flat default globe colour with no basemap ever painted.
  // Force continuous rendering until the initial basemap has actually
  // finished loading, then drop back to on-demand rendering for perf.
  viewer.scene.requestRenderMode = false;
  const stopWatchingTiles = viewer.scene.globe.tileLoadProgressEvent.addEventListener(() => {
    if (viewer.scene.globe.tilesLoaded) {
      viewer.scene.requestRenderMode = true;
      stopWatchingTiles();
    }
  });

  // Tune the scene: enable depth + lighting so 3D extrusions read as solid
  // volumes. Atmosphere + sun are kept on for a true outdoor scene.
  viewer.scene.globe.enableLighting = false;
  // Fixed afternoon light. The real sun would leave the city black after 6 pm.
  const kuchingFrame = Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(110.35, 1.55));
  viewer.scene.light = new Cesium.DirectionalLight({
    direction: Cesium.Matrix4.multiplyByPointAsVector(kuchingFrame, new Cesium.Cartesian3(0.6, 0.35, -0.72), new Cesium.Cartesian3()),
    intensity: 1.25,
  });
  // A city board, not a globe: no starfield, sun or moon, and the horizon
  // meets a plain sky. The camera clamp below keeps it over Kuching.
  viewer.scene.skyAtmosphere.show = false;
  viewer.scene.skyBox.show = false;
  if (viewer.scene.sun) viewer.scene.sun.show = false;
  if (viewer.scene.moon) viewer.scene.moon.show = false;
  viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#c3d3de"); // a plain sky; paper colour read as a missing map
  viewer.scene.fog.enabled = true;
  viewer.scene.fog.density = 0.000025; // Santubong and Serapi stand 20 km out; thicker fog hid them

  // Wire ArcGIS World Imagery as the base layer via a direct tile-URL
  // template rather than ArcGisMapServerImageryProvider.fromUrl(). The
  // latter does an async MapServer capability-detection round-trip first
  // (metadata request, then mode selection) — an extra layer that was
  // silently starving the actual tile requests in some environments even
  // though the same tile URLs load fine directly. UrlTemplateImageryProvider
  // skips capability detection and requests tiles the same way a plain
  // image element would, which is what actually works. If this fails (network/
  // CORS), the scene falls back to the dark-blue ocean and our 3D entities
  // still render on top — the digital twin isn't image-dependent.
  viewer.imageryLayers.removeAll();
  setCesiumBase(viewer);
  keepGroundSharp(viewer);

  // Default camera: a low oblique over Kuching. flyCesiumToScope() will
  // refine this based on the active scope.
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(110.35, 1.53 - 18000 / Math.tan(Cesium.Math.toRadians(60)) / 111000, 18000),
    orientation: { heading: Cesium.Math.toRadians(0), pitch: Cesium.Math.toRadians(-60), roll: 0 },
  });

  clampCesiumCamera(viewer);

  // requestRenderMode only repaints on demand; without this the first switch
  // to 3D can sit on a black starfield until the user touches the scene.
  viewer.scene.globe.tileLoadProgressEvent.addEventListener(() => viewer.scene.requestRender());
  state.cesiumViewer = viewer;
  // Expose the viewer (and the state object) for headless tests +
  // browser dev-tools inspection. Harmless in production.
  if (typeof window !== "undefined") {
    window.__CESIUM_TEST_VIEWER = viewer;
    window.__IOC_TEST_STATE = state;
  }
}

function renderCesiumEntities(payload) {
  const viewer = state.cesiumViewer;
  if (!viewer || !window.Cesium) return;
  const Cesium = window.Cesium;
  // Wipe + rebuild — small dataset, cheap, and keeps the 3D scene honest
  // with the current payload (scope filter, refresh, etc.).
  viewer.entities.removeAll();

  const up = (lon, lat, m = 0) => Cesium.Cartesian3.fromDegrees(lon, lat, m + (state.ground?.heightAt(lon, lat) || 0));
  const isPadawan = isPadawanScope();
  // 1) Jurisdiction boundaries — flat hairlines on the ground.
  // Extruded "jelly" volumes were removed: they hid the satellite and
  // told Secretary Goh nothing he could act on. Outline = who owns what.
  const juris = (payload.jurisdictions?.items || [])
    .filter(j => isPadawan ? j.id === "mpp" : true);
  juris.forEach(item => {
    const flat = item.polygons.flat().map(([lon, lat]) => [lon, lat]);
    if (flat.length < 3) return;
    const accent = Cesium.Color.fromCssColorString(item.accent);
    viewer.entities.add({
      name: `jurisdiction-${item.id}`,
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray(flat.flat()),
        material: accent.withAlpha(0.08),
        outline: true,
        outlineColor: accent.withAlpha(0.95),
        outlineWidth: 2,
        height: 0,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        classificationType: Cesium.ClassificationType.BOTH,
      },
      description: `${item.code} — ${item.areaKm2} km²`,
    });
  });

  // 2) Sarawak River as a fat 3D polyline.
  if (payload.jurisdictions?.river) {
    const flat = payload.jurisdictions.river.flat();
    if (flat.length >= 2) {
      viewer.entities.add({
        name: "sarawak-river",
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(flat),
          width: 4,
          material: new Cesium.PolylineGlowMaterialProperty({
            color: Cesium.Color.fromCssColorString("#1e90ff"),
            glowPower: 0.25,
          }),
          clampToGround: true,
        },
      });
    }
  }

  // 3) Hydro stations as short pins — the only vertical marks on the twin.
  // Tall cylinders used to compete with the jelly molds; short pins keep
  // the satellite readable while still flagging Alert/Warning/Danger.
  const hydroBandColors = BAND_COLORS;
  const hydroBandHeight = { danger: 450, warning: 320, alert: 220, normal: 120, reference: 60 };
  const allHydro = payload.mapScene?.hydroStations || payload.infobanjir?.stations || [];
  const hydroStations = isPadawan
    ? allHydro.filter(s => s.focus === "padawan" || s.council === "MPP")
    : allHydro;
  hydroStations.forEach(s => {
    if (!isValidSarawakCoord(s.lat, s.lon)) return;
    const color = hydroBandColors[s.band] || "#8aa2c8";
    const height = hydroBandHeight[s.band] || 60;
    const elevated = ["alert", "warning", "danger"].includes(s.band);
    viewer.entities.add({
      name: `hydro-${s.id}`,
      position: up(s.lon, s.lat, height / 2),
      cylinder: {
        length: height,
        topRadius: elevated ? 45 : 28,
        bottomRadius: elevated ? 45 : 28,
        material: Cesium.Color.fromCssColorString(color).withAlpha(elevated ? 0.9 : 0.55),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString(color),
      },
      label: (elevated || s.waterLevelM != null) ? {
        text: `${s.name}${s.waterLevelM != null ? `\n${s.waterLevelM} m` : ""} · ${s.bandLabel || s.band || ""}`,
        font: "11px monospace",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 2,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString("#000").withAlpha(0.55),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(1500, 1.0, 80000, 0.45),
      } : undefined,
      description: s.humanBrief
        ? `${s.name}\n${s.humanBrief}`
        : `${s.name} — ${s.basin || ""} · ${s.council || ""}\nLevel: ${s.waterLevelM != null ? s.waterLevelM + " m" : "reference"}\n${s.bandLabel || "Reference"}`,
    });
  });

  // 4) MPP wards — ground outlines with the ward code and its councillor, so
  //    the 3D view answers "whose area is this?" the same way the 2D map does.
  (state.wardFeatures || []).forEach((f) => {
    const g = f.geometry;
    const rings = g?.type === "Polygon" ? [g.coordinates[0]] : g?.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : [];
    const code = f.properties?.wardCode;
    const color = Cesium.Color.WHITE; // same hairline rule as the 2D wards
    rings.forEach((ring) => {
      if (!ring || ring.length < 3) return;
      viewer.entities.add({
        name: `ward-${code}`,
        polyline: { positions: Cesium.Cartesian3.fromDegreesArray(ring.flat()), width: 2, material: color.withAlpha(0.9), clampToGround: true },
      });
    });
    const c = f.properties?.centroid;
    if (Array.isArray(c) && c.length === 2) {
      const w = (payload.mppCouncillors?.wards || []).find((x) => x.code === code || (x.codeGroup || []).includes(code));
      const who = w?.councillors?.[0] ? [w.councillors[0].title, w.councillors[0].name].filter(Boolean).join(" ") : "";
      viewer.entities.add({
        name: `ward-label-${code}`,
        position: up(c[0], c[1], 40),
        label: { text: `${w?.label || code} (${boardText("approx.", "anggaran", "大致")})${who ? "\n" + who : ""}`, font: "12px sans-serif", fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          showBackground: true, backgroundColor: Cesium.Color.fromCssColorString("#20242c").withAlpha(0.7), disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scaleByDistance: new Cesium.NearFarScalar(3000, 1.0, 90000, 0.4) },
      });
    }
  });

  // 5) JKM open relief centres and this browser's saved report pins.
  (payload.reliefCentres?.status === "live" ? payload.reliefCentres.items || [] : []).forEach((rc) => {
    if (!isValidSarawakCoord(rc.lat, rc.lon)) return;
    viewer.entities.add({ name: `pps-${rc.id}`, position: up(rc.lon, rc.lat, 30),
      point: { pixelSize: 14, color: Cesium.Color.fromCssColorString("#1f4e79"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: `JKM PPS · ${rc.name}`, font: "11px sans-serif", pixelOffset: new Cesium.Cartesian2(0, -18), showBackground: true, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  });
  loadPins().forEach((p) => {
    if (!isValidSarawakCoord(p.lat, p.lon, { allowBorneo: true })) return;
    viewer.entities.add({ name: `pin-${p.id}`, position: up(p.lon, p.lat, 20),
      point: { pixelSize: 11, color: Cesium.Color.WHITE, outlineColor: Cesium.Color.fromCssColorString("#b45309"), outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
  });

  // 6) Hills by name, from the same list as the 2D map.
  if (state.ground) PEAKS.forEach((p) => viewer.entities.add({ name: `peak-${p.node}`, position: up(p.lon, p.lat, 25),
    label: { text: `▲ ${p.name} · ${p.m} m`, font: "600 28px 'Helvetica Neue', Arial, sans-serif", fillColor: Cesium.Color.WHITE,
      showBackground: true, backgroundColor: Cesium.Color.fromCssColorString("#20242c").withAlpha(0.7), verticalOrigin: Cesium.VerticalOrigin.BOTTOM, scale: UI / 2, disableDepthTestDistance: 2000 } }));

  // Land-use extrusions intentionally omitted in 3D — they painted the
  // city as opaque candy and hid the ground truth the twin is for.

  // Force a render — requestRenderMode is on so the scene only repaints
  // when something changes.
  viewer.scene.requestRender();
}

// Greater Kuching, not the planet. Zoom distance is capped and the view is
// pulled back over SITE.mapMaxBounds whenever a pan or zoom ends outside it.
const CESIUM_MIN_RANGE_M = 120;
const CESIUM_MAX_RANGE_M = 35000;
const CESIUM_MAX_PITCH_DEG = -10; // flatter than this the horizon fills the frame
function clampCesiumCamera(viewer) {
  const Cesium = window.Cesium;
  const ctl = viewer.scene.screenSpaceCameraController;
  ctl.minimumZoomDistance = CESIUM_MIN_RANGE_M;
  ctl.maximumZoomDistance = CESIUM_MAX_RANGE_M;
  const [[south, west], [north, east]] = SITE.mapMaxBounds;
  viewer.camera.moveEnd.addEventListener(() => {
    const c = viewer.camera, p = c.positionCartographic;
    const lon = Cesium.Math.toDegrees(p.longitude), lat = Cesium.Math.toDegrees(p.latitude);
    const cl = Math.min(east, Math.max(west, lon)), ct = Math.min(north, Math.max(south, lat));
    const h = Math.min(p.height, CESIUM_MAX_RANGE_M);
    const pitch = Math.min(c.pitch, Cesium.Math.toRadians(CESIUM_MAX_PITCH_DEG));
    // Tolerances stop the corrective flight from re-triggering itself on float noise.
    if (Math.abs(cl - lon) < 1e-4 && Math.abs(ct - lat) < 1e-4 && p.height - h < 50 && c.pitch - pitch < 0.01) return;
    c.flyTo({ destination: Cesium.Cartesian3.fromDegrees(cl, ct, h), orientation: { heading: c.heading, pitch, roll: 0 }, duration: 0.4 });
  });
}

function flyCesiumToScope(scopeId) {
  const viewer = state.cesiumViewer;
  if (!viewer || !window.Cesium) return;
  const Cesium = window.Cesium;
  const cfg = SCOPES[scopeId || state.scope] || SCOPES.padawan;
  // Camera altitude scaled inversely with zoom: closer on Padawan, higher
  // for the wider Greater Kuching view.
  const altitudeM = cfg.mapZoom <= 11 ? 28000 : 16000;
  // Look down at -60° from a point south of the centre so the city, not the
  // sea beyond it, sits in the middle of the frame.
  const backDeg = (altitudeM / Math.tan(Cesium.Math.toRadians(60))) / 111000;
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(cfg.mapCenter[1], cfg.mapCenter[0] - backDeg, altitudeM),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-60),
      roll: 0,
    },
    duration: 1.5,
  });
}

function setupKeyboardShortcuts() {
  // Help-hint click → opens overlay.
  $("helpHint")?.addEventListener("click", showHelpOverlay);
  // Backdrop click also closes.
  $("helpOverlay")?.addEventListener("click", (e) => {
    if (e.target.id === "helpOverlay") hideHelpOverlay();
  });

  document.addEventListener("keydown", (e) => {
    if (isTypingTarget(e.target) || document.querySelector('dialog[open]')) return;
    // Modifier-aware: Shift used as a modifier; Ctrl/Cmd/Alt always pass through.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;

    // ESC: close the topmost open surface — help, then catchment story, then ward
    if (k === "Escape") {
      if (state.activeStation) { closeCatchmentStory(); e.preventDefault(); return; }
      if (state.activeWard) { setActiveWard(null); e.preventDefault(); return; }
      return;
    }

    // ? — toggle help overlay (Shift+/)
    if (k === "?" || (e.shiftKey && k === "/")) { toggleHelpOverlay(); e.preventDefault(); return; }

    // 1–9, 0 → ward jump (1=A, 2=B, ..., 0=NPQ)
    if (/^[0-9]$/.test(k)) {
      const idx = k === "0" ? 9 : (parseInt(k, 10) - 1);
      const ward = SHORTCUT_WARD_MAP[idx];
      if (ward) { setActiveWard(state.activeWard === ward ? null : ward); e.preventDefault(); }
      return;
    }

    // w / W — cycle wards
    if (k === "w" || k === "W") { cycleWard(e.shiftKey ? -1 : 1); e.preventDefault(); return; }

    // e / E — export
    if (k === "e" || k === "E") {
      if (e.shiftKey) { window.print(); }
      else { exportSitrepWhatsApp(); }
      e.preventDefault();
      return;
    }

    // t — theme toggle
    if (k === "t" || k === "T") { toggleTheme(); e.preventDefault(); return; }

    // r — force refresh
    if (k === "r" || k === "R") { boot(); showToast("▱ REFRESHING", "ok"); e.preventDefault(); return; }

    // g — toggle view mode
    if (k === "g" || k === "G") { toggleViewMode(); e.preventDefault(); return; }
  });
}

// --- Export (Pass 3.7: WhatsApp clipboard / Shift-click for print / Alt-click for .txt download) ---
function setupExport() {
  $("exportSitrep")?.addEventListener("click", (e) => {
    if (!state.payload) return;
    if (e.shiftKey) {
      // Print preview (browser → save as PDF).
      window.print();
      return;
    }
    if (e.altKey) {
      // Legacy: download as .txt
      const text = buildSitrepText(state.payload);
      const blob = new Blob([text], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `sitrep-kuching-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      return;
    }
    // Default: copy to clipboard for WhatsApp.
    exportSitrepWhatsApp();
  });
  // Tooltip hint on the button.
  const btn = $("exportSitrep");
  if (btn) btn.title = "Click → copy WhatsApp text · Shift-click → print · Alt-click → save .txt";
}

// --- Boot ---
async function boot() {
  document.documentElement.removeAttribute('data-board-ready');
  document.documentElement.setAttribute('data-board-state', 'pending');
  try {
    const payload = await loadDashboardPayload();
    renderDashboard(payload);
    // In 3D mode, re-render the Cesium entities with the freshest
    // payload so hydro cylinder levels / band colours track the
    // 60-second refresh.
    if (state.dimension === "3d" && state.cesiumInitialised) {
      renderCesiumEntities(payload);
    }
    // Pass 2: bring up ward + flood-zone polygon caches in parallel; if a #ward=X
    // hash is present, auto-open that ward's brief once data is available.
    await loadWardFeatures();
    // Ward boundaries just became available — fill in the gauge column of
    // the ward-risk join (rendered gaugeless on first paint).
    if (state.wardFeatures?.length) renderWardRisk(payload);
    const hash = (location.hash || "").match(/#ward=([A-Z]+)/i);
    if (hash && hash[1] && !state.activeWard) {
      setActiveWard(hash[1].toUpperCase());
    }
    // Insights render LAST: operational steps above must never depend on
    // an optional commentary panel succeeding (and renderInsights itself
    // catches internally).
    renderInsights(payload);
    if (!boardContentReady(document)) throw new Error('Critical board content did not render');
    document.documentElement.setAttribute('data-board-state', 'ready');
    document.documentElement.setAttribute('data-board-ready', '1');
  } catch (err) {
    document.documentElement.setAttribute('data-board-state', 'error');
    console.error("IOC SYNC FAILURE", err);
  }
}

// --- Pin a problem: map spot -> Talikhidmat-ready report --------------------
// No server, no account, no personal data leaves the browser. The board fills
// in what it knows about the spot (coordinates, ward, councillor, map link) and
// hands the text to the official channel. Saved pins live in localStorage only.
const PIN_KEY = "kch-ioc-pins-v1";
const PIN_CATEGORIES = ["drain", "flood", "tree", "refuse", "road", "light", "other"];

function loadPins() {
  try { const v = JSON.parse(localStorage.getItem(PIN_KEY) || "[]"); return Array.isArray(v) ? v.slice(0, 50) : []; }
  catch { return []; }
}
function savePins(pins) {
  try { localStorage.setItem(PIN_KEY, JSON.stringify(pins.slice(0, 50))); } catch { /* private mode: pins stay in memory */ }
}

// The outline under a dropped pin is hand-drawn, so the report says which ward it
// looks like and asks the council to confirm. It never names a councillor from it.
function spotContext(lat, lon) {
  const feat = (state.wardFeatures || []).find((f) => pointInRing([lon, lat], f.geometry));
  const code = feat?.properties?.wardCode || null;
  if (!code) return { ward: null };
  const w = (state.payload?.mppCouncillors?.wards || []).find((x) => x.code === code || (x.codeGroup || []).includes(code));
  const label = w?.label || feat.properties.wardLabel || code;
  return { ward: { code, label: boardText(`near ${label}, please confirm`, `berhampiran ${label}, sila sahkan`, `${label}附近，请确认`) } };
}

function spotReportText(lat, lon, category, note) {
  const ctx = spotContext(lat, lon);
  const L = state.lang;
  const cat = t("pinCat_" + category);
  const lines = [
    `${t("pinReportHead")}: ${cat}`,
    note ? `${t("pinNote")}: ${note}` : null,
    `${t("pinLocation")}: ${lat.toFixed(6)}, ${lon.toFixed(6)}`,
    `Google Maps: https://maps.google.com/?q=${lat.toFixed(6)},${lon.toFixed(6)}`,
    ctx.ward ? `${t("pinWard")}: ${ctx.ward.label}` : t("pinOutsideMpp"),
    `${t("pinTime")}: ${new Date().toLocaleString(L === "zh" ? "zh-CN" : L === "ms" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuching" })}`,
  ].filter(Boolean);
  return { text: lines.join("\n"), ctx };
}

function openSpotReport(lat, lon) {
  const frame = document.querySelector(".map-frame");
  if (!frame) return;
  let panel = document.getElementById("spotReport");
  if (!panel) {
    panel = document.createElement("aside");
    panel.id = "spotReport";
    panel.className = "spot-report";
    panel.setAttribute("role", "dialog");
    frame.appendChild(panel);
  }
  const ctx = spotContext(lat, lon);
  panel.hidden = false;
  panel.innerHTML = `
    <div class="sr-head"><strong>${escapeHtml(t("pinTitle"))}</strong><button type="button" class="sr-close" aria-label="${escapeHtml(t("csClose"))}">✕</button></div>
    <div class="sr-where">${lat.toFixed(6)}, ${lon.toFixed(6)} · ${ctx.ward ? escapeHtml(ctx.ward.label) : escapeHtml(t("pinOutsideMpp"))}</div>
    <label class="sr-field"><span>${escapeHtml(t("pinCategory"))}</span>
      <select class="sr-cat">${PIN_CATEGORIES.map((c) => `<option value="${c}">${escapeHtml(t("pinCat_" + c))}</option>`).join("")}</select></label>
    <label class="sr-field"><span>${escapeHtml(t("pinNote"))}</span><textarea class="sr-note" rows="2" maxlength="280" placeholder="${escapeHtml(t("pinNoteHint"))}"></textarea></label>
    <div class="sr-actions">
      <button type="button" class="sr-copy">${escapeHtml(t("pinCopy"))}</button>
      <a class="sr-open" href="https://talikhidmat.sarawak.gov.my/" target="_blank" rel="noopener noreferrer">Talikhidmat ↗︎</a>
      <button type="button" class="sr-save">${escapeHtml(t("pinSave"))}</button>
    </div>
    <p class="sr-privacy">${escapeHtml(t("pinPrivacy"))}</p>`;
  const cat = () => panel.querySelector(".sr-cat").value;
  const note = () => panel.querySelector(".sr-note").value.trim();
  panel.querySelector(".sr-close").addEventListener("click", () => { panel.hidden = true; });
  panel.querySelector(".sr-copy").addEventListener("click", async (ev) => {
    const { text } = spotReportText(lat, lon, cat(), note());
    try { await navigator.clipboard.writeText(text); ev.target.textContent = t("pinCopied"); }
    catch { window.prompt(t("pinCopy"), text); }
  });
  panel.querySelector(".sr-save").addEventListener("click", (ev) => {
    const pins = loadPins();
    pins.unshift({ id: Date.now(), lat, lon, category: cat(), note: note(), at: new Date().toISOString(), ward: ctx.ward?.code || null });
    savePins(pins);
    renderMyPins();
    ev.target.textContent = t("pinSaved");
  });
}

function renderMyPins() {
  if (!state.map || !window.L) return;
  if (!state.pinLayer) state.pinLayer = window.L.layerGroup().addTo(state.map);
  state.pinLayer.clearLayers();
  loadPins().forEach((p) => {
    if (!isValidSarawakCoord(p.lat, p.lon, { allowBorneo: true })) return;
    window.L.circleMarker([p.lat, p.lon], { radius: 7, color: "#b45309", weight: 2, fillColor: "#ffffff", fillOpacity: 0.9, dashArray: "3 2" })
      .bindTooltip(`<strong>${escapeHtml(t("pinCat_" + p.category))}</strong>${p.note ? "<br>" + escapeHtml(p.note) : ""}<br><em>${escapeHtml(t("pinMine"))}</em>`, { className: "marker-tooltip", direction: "top" })
      .on("click", () => openSpotReport(p.lat, p.lon))
      .addTo(state.pinLayer);
  });
  if (state.cesiumViewer) renderCesiumEntities(state.payload);
}

// --- Water supply context + JKM relief centres (rail) ------------------------
function intakeSpark(intake) {
  const pts = (intake?.points || []).filter((p) => p.v != null);
  if (pts.length < 2) return "";
  const th = intake.thresholds || {};
  const lo = Math.min(...pts.map((p) => p.v), th.normal ?? Infinity) - 0.1;
  const hi = Math.max(...pts.map((p) => p.v), th.alert ?? -Infinity) + 0.1;
  const W = 240, H = 44, x = (i) => (i / (pts.length - 1)) * W, y = (v) => H - ((v - lo) / (hi - lo)) * H;
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const ref = (v, cls) => v != null && v >= lo && v <= hi ? `<line class="${cls}" x1="0" x2="${W}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>` : "";
  return `<svg class="ws-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="7-day river level">${ref(th.alert, "ws-alert")}${ref(th.normal, "ws-normal")}<polyline points="${line}"/></svg>`;
}

function renderWaterSupply(payload) {
  const el = $("waterSupply");
  if (!el) return;
  const ws = payload.waterSupply, pps = payload.reliefCentres;
  const fmtT = (iso) => iso ? new Date(iso).toLocaleString("en-MY", { timeZone: "Asia/Kuching", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const parts = [];
  const intake = ws?.intake;
  if (intake?.latest) {
    const th = intake.thresholds || {};
    const band = th.danger != null && intake.latest.v >= th.danger ? "danger" : th.warning != null && intake.latest.v >= th.warning ? "warning" : th.alert != null && intake.latest.v >= th.alert ? "alert" : "normal";
    parts.push(`<div class="ws-block">
      <div class="ws-head"><span>${escapeHtml(t("intakeReach"))}</span><a href="${escapeHtml(intake.url)}" target="_blank" rel="noopener noreferrer">DID iHYDRO ↗︎</a></div>
      <div class="ws-value" data-band="${band}"><strong>${intake.latest.v.toFixed(2)} m</strong> · ${escapeHtml(fmtT(intake.latest.t))}</div>
      ${intakeSpark(intake)}
      <div class="ws-meta">7d ${intake.min?.toFixed(2)}–${intake.max?.toFixed(2)} m · ${["normal","alert","warning","danger"].filter((k) => th[k] != null).map((k) => `${escapeHtml(t("band_" + k))} ${th[k]} m`).join(" · ")}</div>
      <div class="ws-note">${escapeHtml(t("intakeNote"))}</div>
    </div>`);
  } else {
    parts.push(`<div class="ws-block"><div class="ws-head"><span>${escapeHtml(t("intakeReach"))}</span></div><div class="ws-note">${escapeHtml(t("feedUnavailable"))}</div></div>`);
  }
  const gauges = ws?.gauges?.items || [];
  if (gauges.length) {
    parts.push(`<div class="ws-block"><div class="ws-head"><span>${escapeHtml(t("igGauges"))}</span><a href="${escapeHtml(ws.gauges.url)}" target="_blank" rel="noopener noreferrer">DID ↗︎</a></div>
      ${gauges.map((g) => `<div class="ws-row"><span>${escapeHtml(g.name.replace(/^IG\s+/i, ""))}</span><strong>${g.levelM != null ? g.levelM.toFixed(2) + " m" : "—"}</strong></div>`).join("")}
      <div class="ws-note">${escapeHtml(t("igNote"))} · ${escapeHtml(gauges[0].updated || "")}</div></div>`);
  }
  parts.push(`<div class="ws-block"><div class="ws-head"><span>${escapeHtml(t("waterUtility"))}</span><a href="https://sarawakwater.com/" target="_blank" rel="noopener noreferrer">Sarawak Water ↗︎</a></div><div class="ws-note">${escapeHtml(t("utilityNotPublic"))}</div></div>`);
  const centres = pps?.items || [];
  parts.push(`<div class="ws-block"><div class="ws-head"><span>${escapeHtml(t("reliefCentres"))}</span><a href="${escapeHtml(pps?.url || "https://infobencanajkmv2.jkm.gov.my/")}" target="_blank" rel="noopener noreferrer">JKM InfoBencana ↗︎</a></div>
    ${pps?.status !== "live" ? `<div class="ws-note">${escapeHtml(boardText("Open centres could not be verified.", "Pusat yang dibuka belum dapat disahkan.", "暂无法核实开放的疏散中心。"))}</div>`
      : centres.length ? centres.map((c) => `<div class="ws-row"><span>${escapeHtml(c.name)} · ${escapeHtml(c.district)}</span><strong>${c.evacuees ?? "—"}${c.capacity ? "/" + c.capacity : ""}</strong></div>`).join("")
      : `<div class="ws-note">${escapeHtml(t("reliefNone"))}${pps.sarawakOpen ? ` (${pps.sarawakOpen} ${escapeHtml(t("reliefElsewhere"))})` : ""}</div>`}
  </div>`);
  el.innerHTML = parts.join("");
}

// --- Regional haze: fire detections + where today's air came from ------------
let airPathCache = null;
const AIR_PATH_KEY = "kch-ioc-air-path-v2";
async function computeAirPath() {
  if (__MEASURING__) throw new Error('Live wind completion disabled in measurement fixture');
  if (airPathCache && Date.now() - Date.parse(airPathCache.at) < 3600 * 1000) return airPathCache;
  // One hour cache survives reloads, so repeat visits don't re-bill Open-Meteo.
  try {
    const saved = JSON.parse(localStorage.getItem(AIR_PATH_KEY) || "null");
    if (saved?.at && Date.now() - Date.parse(saved.at) < 3600 * 1000 && Array.isArray(saved.path)) return (airPathCache = saved);
  } catch { /* private mode */ }
  const json = await fetch(gridUrl()).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const path = backTrajectory(json);
  airPathCache = { path, sector: originSector(path), at: new Date().toISOString() };
  try { localStorage.setItem(AIR_PATH_KEY, JSON.stringify(airPathCache)); } catch { /* private mode */ }
  return airPathCache;
}

// Leaflet's fly animations produce NaN when the 2D map is hidden (3D view on).
function fitIfVisible(bounds) {
  if (state.map && state.map.getSize().x > 0) state.map.fitBounds(bounds);
}

async function toggleHazeLayer(layer, btn) {
  const existing = state.urbanLayerGroups.get(layer.id);
  if (!layer.active) {
    if (existing) state.map.removeLayer(existing);
    // Back to the Kuching frame once no regional layer is showing.
    if (!URBAN_LAYERS.some((l) => (l.type === "fires" || l.type === "airpath") && l.active)) {
      state.map.setMinZoom(SITE.minZoom);
      state.map.setMaxBounds(SITE.mapMaxBounds);
      if (state.map.getSize().x > 0) state.map.setView([1.53, 110.35], 12 + BIG);
    }
    return;
  }
  try {
    let group;
    if (layer.type === "fires") {
      const pts = state.payload?.regionalFires?.status === "live" ? state.payload.regionalFires.points || [] : [];
      if (!pts.length) throw new Error("no fire data");
      group = window.L.layerGroup(pts.map((p) => window.L.circleMarker([p.lat, p.lon], {
        radius: p.frp >= 50 ? 5 : 3, weight: 0, fillColor: p.frp >= 50 ? "#b91c1c" : "#f97316", fillOpacity: 0.8,
      }).bindTooltip(`VIIRS ${escapeHtml(p.at)} UTC · FRP ${p.frp} MW`, { className: "marker-tooltip" })));
      // Fires sit over Kalimantan, beyond the Kuching map bounds — widen them while the layer is on.
      state.map.setMaxBounds(null);
      state.map.setMinZoom(5);
      fitIfVisible([[-3.5, 108.5], [3.5, 116]]);
    } else {
      const { path } = await computeAirPath();
      if (path.length < 2) throw new Error("no path");
      const line = window.L.polyline(path.map((p) => [p.lat, p.lon]), { color: "#c2557a", weight: 3, dashArray: "6 4" });
      const ticks = path.filter((p) => p.hoursAgo % 12 === 0 && p.hoursAgo > 0).map((p) =>
        window.L.circleMarker([p.lat, p.lon], { radius: 4, color: "#c2557a", fillColor: "#fff", fillOpacity: 1, weight: 2 })
          .bindTooltip(`−${p.hoursAgo} h`, { permanent: true, direction: "right", className: "marker-tooltip" }));
      group = window.L.layerGroup([line, ...ticks]);
      state.map.setMaxBounds(null);
      state.map.setMinZoom(5);
      fitIfVisible(line.getBounds().pad(0.2));
    }
    if (existing) state.map.removeLayer(existing);
    state.urbanLayerGroups.set(layer.id, group);
    group.addTo(state.map);
  } catch (err) {
    console.warn("haze layer unavailable", layer.id, err);
    layer.active = false; btn.classList.remove("active"); btn.title = "Unavailable right now — try again later";
  }
}

// --- Haze now: the city-frame haze picture -----------------------------------
// Official station readings in Malaysia's API colours (Unhealthy or worse
// breathe slowly), the last 18 h of the air's path drawn as a moving line
// flowing into Kuching, and one card that says what to do. It never widens
// the map: this is the Kuching frame, not a regional or global view.
function hazeMarker(s, ui) {
  const b = s.band;
  const html = `<span class="hz-st" data-level="${b.level}" style="--hz:${b.color}"><b>${s.api}</b></span><span class="hz-st-name">${escapeHtml(s.name.replace(" (MCAQM)", ""))}</span>`;
  return window.L.marker(s.coords, {
    icon: window.L.divIcon({ className: "hz-st-icon", html, iconSize: [40, 40], iconAnchor: [20, 20] }),
    keyboard: false, interactive: true, title: `NREB ${s.name}: API ${s.api}`,
  }).bindTooltip(`<strong>NREB · ${escapeHtml(s.name)}</strong><br>API ${s.api} · ${escapeHtml(hazeAdvice(b, state.lang).label)}<br>${escapeHtml(ui.approx)}`, { className: "marker-tooltip", direction: "top" });
}

async function toggleHazeNow(layer, btn) {
  const existing = state.urbanLayerGroups.get(layer.id);
  if (existing) { state.map.removeLayer(existing); state.urbanLayerGroups.delete(layer.id); }
  const card = document.getElementById("hazeCard");
  if (!layer.active) { if (card) card.hidden = true; return; }
  const haze = hazeState(state.payload, Date.now());
  if (!haze) {
    if (card) card.hidden = true;
    layer.active = false; btn?.classList.remove("active");
    if (btn) btn.title = "No air reading available right now";
    return;
  }
  const ui = hazeAdvice(haze.band || API_BANDS[0], state.lang).ui;
  state.hazeRenderer = state.hazeRenderer || window.L.svg({ padding: 0.5 });
  const parts = haze.local.filter((s) => s.coords && s.band).map((s) => hazeMarker(s, ui));
  const group = window.L.layerGroup(parts).addTo(state.map);
  state.urbanLayerGroups.set(layer.id, group);
  renderHazeCard(haze);
  try {
    const { path } = await computeAirPath();
    const flow = inflowPath(path, 18).map((p) => [p.lat, p.lon]);
    if (!layer.active || flow.length < 2) return;
    const color = haze.band?.color || "#d4a900";
    window.L.polyline(flow, { renderer: state.hazeRenderer, color, weight: 14, opacity: 0.18, lineCap: "round", interactive: false, className: "haze-flow-bed" }).addTo(group);
    window.L.polyline(flow, { renderer: state.hazeRenderer, color, weight: 3, opacity: 0.95, lineCap: "round", dashArray: "2 14", interactive: false, className: "haze-flow" })
      .bindTooltip(escapeHtml(ui.flow), { className: "marker-tooltip", sticky: true }).addTo(group);
  } catch { /* the stations and the card still stand without the wind model */ }
}

function renderHazeCard(haze) {
  const frame = document.querySelector(".map-frame");
  if (!frame || !haze) return;
  let card = document.getElementById("hazeCard");
  if (!card) {
    card = document.createElement("aside");
    card.id = "hazeCard";
    card.className = "haze-card";
    card.setAttribute("aria-live", "polite");
    frame.appendChild(card);
  }
  const a = hazeEvidence(haze, state.lang);
  if (!a) { card.hidden = true; return; }
  const ui = a.ui;
  const kind = haze.tier === "official" ? ui.official : haze.tier === "model"
    ? boardText("Model estimate", "Anggaran model", "模型估算")
    : boardText("WAQI station reading", "Bacaan stesen WAQI", "WAQI 测站读数");
  const when = haze.takenAt ? `<span class="hc-observation" title="${escapeHtml(haze.takenAt)}">${escapeHtml(compactNrebObservation(haze.takenAt, state.lang))}</span>` : "";
  const source = haze.url ? `<a href="${safeUrl(haze.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(haze.source)} ↗︎</a>` : escapeHtml(haze.source);
  const others = haze.local.filter((s) => s.name !== "KUCHING").map((s) => `${escapeHtml(s.name.replace(" (MCAQM)", ""))} <strong>${s.api}</strong>`).join(" · ");
  card.hidden = false;
  card.dataset.level = haze.band.level;
  card.style.setProperty("--hz", haze.band.color);
  card.innerHTML = `
    <div class="hc-head"><span class="hc-kicker">${escapeHtml(ui.title)}</span><button type="button" class="hc-close" aria-label="${escapeHtml(ui.hide)}">✕</button></div>
    <div class="hc-reading"><span class="hc-swatch" aria-hidden="true"></span><strong class="hc-api">${haze.api}</strong><span>${haze.index}</span><span class="hc-band">${escapeHtml(a.label)} · ${escapeHtml(haze.station)}</span></div>
    <div class="hc-source">${escapeHtml(kind)} · ${source}${when}</div>
    ${others ? `<div class="hc-others">${others}</div>` : ""}
    ${a.public.length ? `<details class="hc-more"><summary>${escapeHtml(a.publicHead)}</summary>
    <div class="hc-group"><span class="hc-label">${escapeHtml(a.publicHead)}</span><ul>${a.public.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></div>
    ${a.council.length ? `<details class="hc-group"><summary class="hc-label">${escapeHtml(a.councilHead)}</summary><ul>${a.council.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul></details>` : ""}
    <div class="hc-scale" aria-label="${escapeHtml(ui.scale)}">${API_BANDS.map((b) => `<span style="--hz:${b.color}" data-on="${b.level === haze.band.level}">${b.max === Infinity ? "300+" : b.max}</span>`).join("")}</div>
    </details>` : `<div class="hc-group"><a href="${safeUrl(a.scaleUrl)}" target="_blank" rel="noopener noreferrer">US AQI ↗︎</a> · <a href="${safeUrl(a.advisoryUrl)}" target="_blank" rel="noopener noreferrer">DOE APIMS ↗︎</a></div>`}`;
  card.querySelector(".hc-close").addEventListener("click", () => {
    card.hidden = true;
    const opener = document.querySelector(".haze-evidence-open");
    if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
    const layer = URBAN_LAYERS.find((l) => l.id === "haze_now");
    const btn = document.querySelector('#urbanLayerToggle button[data-id="haze_now"]');
    if (layer?.active) { layer.active = false; btn?.classList.remove("active"); state.hazeUserChoice = true; toggleHazeNow(layer, btn); }
  });
}

// Unhealthy official air turns the haze layer on by itself, once; after the
// operator chooses, the board stops deciding for them.
function refreshHazeLayer(payload) {
  const layer = URBAN_LAYERS.find(entry => entry.id === "haze_now");
  if (!layer?.active || !state.map) return;
  const haze = hazeState(payload, Date.now());
  if (haze) renderHazeCard(haze);
  else if ($("hazeCard")) $("hazeCard").hidden = true;
}

function renderHazeSource(payload) {
  const el = $("hazeSource");
  if (!el) return;
  const rf = payload.regionalFires;
  const aqi = payload.metrics?.find((m) => m.id === "aqi")?.value;
  const counts = rf?.status === "live"
    ? `<div class="hz-counts"><span><strong>${num(rf.kalimantan, 0)}</strong> ${escapeHtml(t("hazeKal"))}</span><span><strong>${num(rf.sarawak, 0)}</strong> ${escapeHtml(t("hazeSar"))}</span><a href="${escapeHtml(rf.url)}" target="_blank" rel="noopener noreferrer">NASA FIRMS ↗︎</a></div>`
    : `<div class="hz-note">${escapeHtml(t("feedUnavailable"))}</div>`;
  const paint = (inner) => {
    el.innerHTML = `<div class="rr-kicker">${escapeHtml(t("hazeSource"))}</div>${inner}${counts}
      <details class="rr-method"><summary>${escapeHtml(t("regimeMethod"))}</summary><p>${escapeHtml(t("hazeMethod"))} <a href="https://www.ready.noaa.gov/HYSPLIT.php" target="_blank" rel="noopener noreferrer">HYSPLIT ↗︎</a></p></details>`;
  };
  paint(`<div class="hz-note">${escapeHtml(t("hazeComputing"))}</div>`);
  computeAirPath().then(({ path, sector }) => {
    if (!sector) { paint(`<div class="hz-note">${escapeHtml(t("feedUnavailable"))}</div>`); return; }
    const n = rf?.status === "live" ? firesAlongPath(path, rf.cells || {}) : null;
    const likely = n != null && n >= 50 && /S|W/.test(sector);
    const verdict = n == null ? "" : `<div class="hz-verdict" data-likely="${likely}">${escapeHtml(likely ? t("hazeLikely") : t("hazeUnlikely"))}${likely && aqi != null ? ` · AQI ${escapeHtml(aqi)}` : ""}</div>`;
    paint(`${verdict}<div class="hz-line">${escapeHtml(t("hazeFrom"))} <strong>${escapeHtml(t("dir_" + sector))}</strong>${n != null ? ` · <strong>${num(n, 0)}</strong> ${escapeHtml(t("hazeFires"))}` : ""}</div>`);
  }).catch(() => paint(`<div class="hz-note">${escapeHtml(t("feedUnavailable"))}</div>`));
}

// Browser results are kept and reused: each 60 s refresh brings the bake's gap back.
let tideClientTried = 0, tideKept = null;
function renderTide(payload) {
  const el = $("tidePanel");
  if (!el) return;
  let tide = payload.tide;
  if (tideKept && Date.now() - tideKept.at > 3600000) tideKept = null; // refetch hourly
  if ((!tide || tide.status !== "live") && tideKept) tide = payload.tide = tideKept;
  if (!__MEASURING__ && (!tide || tide.status !== "live") && Date.now() - tideClientTried > RECOVERY_REUSE_MS) {
    tideClientTried = Date.now();
    fetch(TIDE_URL).then((r) => r.json()).then((json) => {
      const s2 = summariseTide(json);
      if (s2) { tideKept = { status: "live", computedIn: "browser", at: Date.now(), ...s2 }; renderTide(state.payload || payload); }
    }).catch(() => {});
  }
  if (!tide || tide.status !== "live") { el.innerHTML = `<div class="rr-kicker">${escapeHtml(t("tideTitle"))}</div><div class="hz-note">${escapeHtml(t("feedUnavailable"))}</div>`; return; }
  const pts = tide.points || [];
  const W = 240, H = 40, vals = pts.map((p) => p.v), lo = Math.min(...vals), hi = Math.max(...vals);
  const nowI = pts.findIndex((p) => Date.parse(p.t) > Date.now());
  const poly = pts.map((p, i) => `${(i / (pts.length - 1) * W).toFixed(1)},${(H - (p.v - lo) / (hi - lo || 1) * H).toFixed(1)}`).join(" ");
  const nowX = nowI > 0 ? (nowI / (pts.length - 1) * W).toFixed(1) : null;
  const fmt = (iso) => new Date(iso).toLocaleString(state.lang === "zh" ? "zh-CN" : state.lang === "ms" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuching", weekday: "short", hour: "2-digit", minute: "2-digit" });
  el.innerHTML = `<div class="rr-kicker">${escapeHtml(t("tideTitle"))}</div>
    <svg class="ws-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Sea level, 4 days">${nowX ? `<line class="ws-normal" x1="${nowX}" x2="${nowX}" y1="0" y2="${H}"/>` : ""}<polyline points="${poly}"/></svg>
    <div class="hz-line">${escapeHtml(t("tideNextHigh"))}: ${(tide.highs || []).filter((h) => Date.parse(h.t) > Date.now()).slice(0, 3).map((h) => `<strong>${escapeHtml(fmt(h.t))}</strong> ${h.v.toFixed(2)} m`).join(" · ") || "—"}</div>
    <div class="hz-note">${escapeHtml(t("tideNote"))} <a href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener noreferrer">Open-Meteo ↗︎</a></div>`;
}

// --- Rain regime (Outlook tray) -------------------------------------------------
// If the server bake could not reach Open-Meteo, compute the wind half in the
// browser with the same classifier, using the server's baked cyclone inputs.
let rainRegimeClientTried = 0, rainRegimeKept = null;
async function completeRainRegimeInBrowser(payload) {
  if (__MEASURING__) return;
  const rr = payload.rainRegime;
  if (!rr || rr.inputs?.kuching) return;
  if (rainRegimeKept && Date.now() - Date.parse(rainRegimeKept.updatedAt) < 6 * 3600000) { payload.rainRegime = rainRegimeKept; return; }
  if (Date.now() - rainRegimeClientTried < RECOVERY_REUSE_MS) return;
  rainRegimeClientTried = Date.now();
  try {
    const json = await fetch(RAIN_REGIME_OPEN_METEO_URL).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const [kuching, scs] = summariseOpenMeteo(json);
    if (!kuching || !scs) return;
    const month = Number(new Date(Date.now() + 8 * 3600000).toISOString().slice(5, 7));
    const res = classifyRainRegime({ month, cyclones: rr.inputs?.cyclones || [], mmdAdvisory: rr.inputs?.mmdAdvisory?.title || null, kuching, scs });
    rainRegimeKept = payload.rainRegime = { ...rr, ...res, status: "live", computedIn: "browser", updatedAt: new Date().toISOString(), inputs: { ...rr.inputs, kuching, scs } };
    renderRainRegime(payload);
  } catch { /* keep the server's honest "unknown" */ }
}

function renderRainRegime(payload) {
  const el = $("rainRegime");
  if (!el) return;
  completeRainRegimeInBrowser(payload);
  const rr = payload.rainRegime;
  const label = rr?.label || "unknown";
  const radarImg = "https://www.met.gov.my/data/radar_east.gif";
  el.dataset.regime = label;
  el.innerHTML = `
    <div class="rr-main">
      <div class="rr-kicker">${escapeHtml(t("rainRegime"))}${rr?.confidence ? ` · ${escapeHtml(t("conf_" + rr.confidence))}` : ""}</div>
      <div class="rr-label">${escapeHtml(t("regime_" + label))}</div>
      <ul class="rr-evidence">${(rr?.evidence || []).slice(0, 4).map((e) => `<li>${escapeHtml(phrase(e))}</li>`).join("") || `<li>${escapeHtml(t("feedUnavailable"))}</li>`}</ul>
      <details class="rr-method"><summary>${escapeHtml(t("regimeMethod"))}</summary><p>${escapeHtml(rr?.method || "")}</p>
        <p>${(rr?.sources || []).map((src) => `<a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.name)} ↗︎</a>`).join(" · ")}</p></details>
    </div>
    <a class="rr-radar" href="https://www.met.gov.my/pencerapan/radar-sabah-and-sarawak" target="_blank" rel="noopener noreferrer" title="MetMalaysia Sabah & Sarawak radar composite">
      <img src="${radarImg}?t=${Math.floor(Date.now() / 600000)}" alt="MetMalaysia radar composite, Sabah and Sarawak" loading="lazy" referrerpolicy="no-referrer">
      <span>${escapeHtml(t("metRadar"))} ↗︎</span>
    </a>`;
  // MetMalaysia's radar host is often unreachable outside Malaysia, and the
  // request can hang rather than fail. The card starts without its radar
  // column and only grows one when a real image has arrived; the link stays.
  el.classList.add("rr-no-radar");
  const img = el.querySelector(".rr-radar img");
  if (img) {
    img.loading = "eager";
    img.addEventListener("load", () => { if (img.naturalWidth > 0) el.classList.remove("rr-no-radar"); }, { once: true });
  }
}

// --- Who covers this place (tray) ---------------------------------------------
function capturedNote(iso) {
  const day = String(iso || "").slice(0, 10);
  return boardText(`MPP list as captured ${day}. The council site did not answer this time.`, `Senarai MPP seperti pada ${day}. Laman majlis tidak menjawab kali ini.`, `MPP 名单采集于 ${day}。本次未能连接市议会网站。`);
}
function renderCoverage(payload) {
  const el = $("coveragePanel");
  if (!el || el.contains(document.activeElement)) return; // don't steal focus mid-search on the 60 s refresh
  const cov = payload.mppCoverage;
  if (!cov || !["live", "retained"].includes(cov.status)) {
    el.innerHTML = `<div class="cov-note">${escapeHtml(t("feedUnavailable"))} <a href="https://mpp.sarawak.gov.my/web/subpage/webpage_view/258" target="_blank" rel="noopener noreferrer">MPP ↗︎</a></div>`;
    return;
  }
  const all = [...(cov.refuse?.items || []), ...(cov.drain?.items || []), ...(cov.trees?.items || [])];
  const svcLabel = { refuse: t("covRefuse"), "drains-grass-sweeping": t("covDrain"), "trees-landscape": t("covTrees") };
  const svcUrl = { refuse: cov.refuse?.url, "drains-grass-sweeping": cov.drain?.url, "trees-landscape": cov.trees?.url };
  const prev = el.querySelector("input")?.value || "";
  el.innerHTML = `
    <div class="cov-bar">
      <input type="search" class="cov-search" placeholder="${escapeHtml(t("covSearch"))}" aria-label="${escapeHtml(t("covSearch"))}" value="${escapeHtml(prev)}">
      <span class="cov-count">${cov.refuse?.items?.length || 0} ${escapeHtml(t("covRefuse"))} · ${cov.drain?.items?.length || 0} ${escapeHtml(t("covDrain"))} · ${cov.trees?.items?.length || 0} ${escapeHtml(t("covTrees"))}</span>
    </div>
    <div class="cov-results"></div>
    <div class="cov-note">${cov.status === "retained" ? `<strong>${escapeHtml(capturedNote(cov.updatedAt))}</strong> ` : ""}${escapeHtml(t("covNote"))}</div>`;
  const input = el.querySelector(".cov-search"), out = el.querySelector(".cov-results");
  const run = () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 3) { out.innerHTML = `<div class="cov-hint">${escapeHtml(t("covHint"))}</div>`; return; }
    const hits = all.filter((z) => z.zone.toLowerCase() === q || z.areas.some((a) => a.toLowerCase().includes(q))).slice(0, 12);
    out.innerHTML = hits.length ? hits.map((z) => {
      const match = z.areas.find((a) => a.toLowerCase().includes(q)) || z.areas[0] || "";
      const snippet = match.length > 160 ? (() => { const i = match.toLowerCase().indexOf(q); return "…" + match.slice(Math.max(0, i - 60), i + 90) + "…"; })() : match;
      return `<div class="cov-row" data-svc="${escapeHtml(z.service)}">
        <div class="cov-row-head"><span class="cov-svc">${escapeHtml(svcLabel[z.service] || z.service)}</span><strong>${escapeHtml(z.zone)}</strong>${z.days ? `<span class="cov-days">${escapeHtml(z.days)}</span>` : ""}</div>
        <div class="cov-who">${escapeHtml(z.contractor || "—")} · <a href="${escapeHtml(svcUrl[z.service] || "#")}" target="_blank" rel="noopener noreferrer">MPP ↗︎</a></div>
        <div class="cov-areas">${escapeHtml(snippet)}</div></div>`;
    }).join("") : `<div class="cov-hint">${escapeHtml(t("covNone"))}</div>`;
  };
  input.addEventListener("input", run);
  run();
}

// Evidence tray under the map: one pane at a time, so the board fits one screen.
// Other code opens a pane with el.dispatchEvent(new Event("tray:show", {bubbles:true})).
function setupDeepTray() {
  const tray = document.querySelector(".deep-tray");
  if (!tray) return;
  const show = (name) => {
    if (state.heroMapMode) toggleHeroMapMode(false);
    tray.querySelectorAll(".tray-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.pane === name)));
    tray.querySelectorAll(".tray-pane").forEach((pane) => { pane.hidden = pane.dataset.pane !== name; });
    if (name === "sources") tray.querySelector(".source-panel")?.classList.add("operator-revealed");
  };
  const tabs = [...tray.querySelectorAll(".tray-tab")];
  // A tab the reader picks opens tall; picking it again gives the height back to the map.
  const pick = (tab, byPointer) => {
    const again = byPointer && tab.getAttribute("aria-selected") === "true" && tray.classList.contains("tall") && !state.heroMapMode;
    show(tab.dataset.pane);
    tray.classList.toggle("tall", !again);
  };
  tabs.forEach((tab, i) => {
    const pane = tray.querySelector(`.tray-pane[data-pane="${tab.dataset.pane}"]`);
    if (pane) { pane.id ||= `pane-${tab.dataset.pane}`; tab.setAttribute("aria-controls", pane.id); }
    tab.addEventListener("click", (e) => pick(tab, e.detail > 0)); // Enter only opens; the arrow button closes
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      next.focus(); show(next.dataset.pane); tray.classList.add("tall"); e.preventDefault();
    });
  });
  tray.addEventListener("tray:show", (event) => {
    const pane = event.target.closest(".tray-pane");
    if (pane) { show(pane.dataset.pane); tray.classList.add("tall"); }
  });
}

// Init controls
setupDeepTray();
setupOperatorGuide(__ASSET_VER__);
setupExport();
setupKeyboardShortcuts();
$("themeToggle")?.addEventListener("click", toggleTheme);
renderTextScaleToggle();
$("themeToggle") && ($("themeToggle").textContent = state.theme === "dark" ? "LIGHT" : "DARK");
document.querySelectorAll(".lang-btn").forEach(btn => btn.addEventListener("click", () => setLang(btn.dataset.lang)));
renderScopeToggle();
renderDimensionToggle();

// A reader who left in 3D comes back to 3D, with the city in it. The frame flips
// now so 2D does not flash; the city itself opens once its loader exists, below.
const resumeIn3d = state.dimension === "3d";
if (resumeIn3d) {
  state.dimension = "2d";
  const mapFrame = document.querySelector(".map-frame");
  if (mapFrame) mapFrame.dataset.dim = "3d";
}


// --- Pass 4.1: Insights engine — computed connections from the payload ---
// All fields verified against the real payload: forecast.stations is a DICT
// keyed by station id (not an array), cumulative_p90_mm lives on each station,
// warning count is metWarnings.activeCount (floodAction has no activeCount),
// and ib.stations[].rainfallPastMm may be null when iHYDRO is stale.
function buildInsights(payload) {
  try {
  const ib = payload?.infobanjir || {};
  const fa = payload?.floodAction || {};
  const met = payload?.metWarnings || {};
  const summary = payload?.summary || {};
  const rawStations = payload?.forecast?.status === "live" ? payload.forecast.stations : null;
  const stations = Array.isArray(rawStations)
    ? rawStations
    : (rawStations && typeof rawStations === "object" ? Object.values(rawStations) : []);
  const insights = [];

  // 1. Rain → river arrival: measured upstream rain (when iHYDRO reports it),
  //    soil state, lag, 24h risk band and day-1 p90 forecast for focus gauge 1.
  const s = stations.find(x => x && x.id) || null;
  if (s) {
    const previous = stationModelRain(ib.stations?.find(x => x.id === s.id), "yesterday", Date.now());
    const past = previous?.mm;
    const hasRain = Number.isFinite(past);
    const amc = s.amc || {};
    // Soil-moisture class labelled per language — never mix English words
    // into the BM/ZH sentences.
    const AMC = {
      I:   { en: "dry",   ms: "kering",  zh: "干燥" },
      II:  { en: "moist", ms: "lembap",  zh: "湿润" },
      III: { en: "wet",   ms: "basah",   zh: "潮湿" },
    };
    const amcEn = AMC[amc.class]?.en || amc.class || "—";
    const amcMs = AMC[amc.class]?.ms || amc.class || "—";
    const amcZh = AMC[amc.class]?.zh || amc.class || "—";
    const lag = Number.isFinite(s.lag_h) ? s.lag_h : null;
    const risk = s?.risk_24h?.band || "normal";
    const p90 = s?.cumulative_p90_mm?.day1;
    const absorb = risk === "normal";
    const p90En = typeof p90 === "number"
      ? ` Forecast p90 ${p90}mm day1 ${absorb ? "keeps conditions stable" : "may escalate"}.` : "";
    const p90Ms = typeof p90 === "number"
      ? ` Ramalan p90 ${p90}mm hari1 ${absorb ? "kondisi stabil" : "mungkin naik"}.` : "";
    const p90Zh = typeof p90 === "number"
      ? `预测p90 ${p90}mm第1天${absorb ? "状况稳定" : "可能上升"}。` : "";
    insights.push({
      key: "rain",
      tag: { en: "RAIN", ms: "HUJAN", zh: "雨量" },
      en: `${hasRain ? `Open-Meteo estimated ${past} mm near ${s.name} on ${previous.date} (MYT)` : `Previous-day rain estimate unavailable at ${s.name}`}; ${amcEn} soil, ${lag == null ? "lag unavailable" : lag + "h modelled lag"} — ${absorb ? "absorbs slowly" : "watch for shedding"}.${p90En}`,
      ms: `${hasRain ? `Open-Meteo menganggar ${past} mm berhampiran ${s.name} pada ${previous.date} (MYT)` : `Anggaran hujan semalam tiada di ${s.name}`}; tanah ${amcMs}, ${lag == null ? "sela masa tiada" : "sela model " + lag + "j"} — ${absorb ? "penyerapan perlahan" : "waspada limpahan permukaan"}.${p90Ms}`,
      zh: `${hasRain ? `Open-Meteo 估算 ${s.name} 附近 ${previous.date}（马来西亚时间）降雨 ${past} 毫米` : `暂无 ${s.name} 附近前一日的降雨估算`}；${amcZh}土壤，${lag == null ? "暂无时滞" : lag + "小时模型时滞"}——${absorb ? "缓慢吸收" : "注意上涨"}。${p90Zh}`
    });
  }

  const warnings = warningHealth(met);
  if (warnings.activeCount > 0) {
    insights.push({
      key: "warn",
      tag: { en: "MET", ms: "MET", zh: "气象" },
      en: `${warnings.incomplete ? "At least " : ""}${warnings.activeCount} MET bulletins mention the region. Check the affected places and validity in the bulletin.`,
      ms: `${warnings.incomplete ? "Sekurang-kurangnya " : ""}${warnings.activeCount} buletin MET menyebut wilayah ini. Semak lokasi terjejas dan tempoh sah dalam buletin.`,
      zh: `${warnings.incomplete ? "至少 " : ""}${warnings.activeCount} 则气象局公告提及此区域。请核对公告中的受影响地点和有效期。`
    });
  }

  // 3. Conversation vs measurement
  if (summary?.headline) {
    const newsCount = fa?.realityCheck?.newsCount || 0;
    const raw = String(summary.headline).split('·')[0].trim();
    // First sentence only — the full headline is a paragraph.
    const firstStop = raw.indexOf('. ');
    const headline = (firstStop > 20 ? raw.slice(0, firstStop + 1) : raw.slice(0, 140)) || '—';
    const BAND_LABEL = {
      normal: { en: "normal", ms: "normal", zh: "正常" },
      alert: { en: "alert", ms: "waspada", zh: "警戒" },
      warning: { en: "warning", ms: "amaran", zh: "警告" },
      danger: { en: "danger", ms: "bahaya", zh: "危险" },
      reference: { en: "reference", ms: "rujukan", zh: "参考" },
    };
    const bandKey = ib.highestBand || "normal";
    const bandEn = BAND_LABEL[bandKey]?.en || bandKey;
    const bandMs = BAND_LABEL[bandKey]?.ms || bandKey;
    const bandZh = BAND_LABEL[bandKey]?.zh || bandKey;
    insights.push({
      key: 'conv',
      tag: { en: "INTEL", ms: "BERITA", zh: "舆情" },
      en: `${headline} · ${newsCount} flood-related · gauge bands ${bandEn} — compare the place and time before relating reports to readings.`,
      ms: `Liputan berita dan bacaan sungai · ${newsCount} berita banjir · bacaan tolok ${bandMs} — sahkan kesegaran data sebelum bertindak.`,
      zh: `新闻报道与河流水位 · ${newsCount} 条洪水相关 · 水位站读数 ${bandZh} — 行动前先核对数据时效。`
    });
  }

  return insights.slice(0, 3);
  } catch (err) {
    // An insight must never take the board down — boot() depends on this
    // call returning, not throwing.
    console.warn("INSIGHTS SKIPPED", err);
    return [];
  }
}

function renderInsights(payload) {
  try {
  const insights = buildInsights(payload);
  const bar = document.querySelector(".insights-bar-inner");
  if (!bar) return;
  if (insights.length === 0) { bar.style.display = 'none'; return; }
  bar.style.display = 'grid';
  bar.innerHTML = '';
  const lang = state.lang || 'en';
  insights.forEach(ins => {
    const div = document.createElement('div');
    div.className = 'insights-bar-text';
    const badge = document.createElement('span');
    badge.className = `lang-badge ${lang === 'ms' ? 'insights-bar-ms' : lang === 'zh' ? 'insights-bar-zh' : 'insights-bar-en'}`;
    badge.textContent = ins.tag?.[lang] || (lang === 'ms' ? 'MS' : lang === 'zh' ? 'ZH' : 'EN');
    const label = document.createElement('span');
    label.className = 'insights-bar-label';
    label.textContent = lang === 'ms' ? ins.ms : lang === 'zh' ? ins.zh : ins.en;
    div.appendChild(badge);
    div.appendChild(label);
    bar.appendChild(div);
  });
  } catch (err) {
    console.warn("INSIGHTS RENDER SKIPPED", err);
  }
}

// In boot(), render insights after dashboard render
const buildingLayer = setupBuildings3D({
  getViewer: () => state.cesiumViewer, getDimension: () => state.dimension,
  setDimension, getLang: () => state.lang, version: __ASSET_VER__, getGround: () => state.ground,
});
const regionalBuildings = setupRegionalBuildings({
  getViewer: () => state.cesiumViewer, getDimension: () => state.dimension,
  setDimension, getLang: () => state.lang, getGround: () => state.ground,
});
setupFloodView({
  getViewer: () => state.cesiumViewer, getMap: () => state.map, getDimension: () => state.dimension,
  getGround: () => state.ground, getLang: () => state.lang,
});
boot();
if (resumeIn3d) regionalBuildings.show({ keepScroll: true });
setInterval(boot, 60000);
