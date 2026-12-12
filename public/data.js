// data.js — Constants, fallback data, and helper functions
// Daniel's Goh Greater Kuching Intelligent Operation Center (IOC)

export const SITE = {
  title: "Greater Kuching Intelligent Operation Center",
  titleShort: "Greater Kuching IOC",
  subtitle: "In collaboration with depa, PMUA, Axiom, ReTL, Thailand Smart City Office & ASEAN Smart Cities Network",
  timezone: "Asia/Kuala_Lumpur",
  region: "Kuching, Sarawak, Malaysia",
  airport: { code: "KCH", icao: "WBGG", name: "Kuching International Airport", lat: 1.4847, lon: 110.347 },
  focus: { name: "Padawan", lat: 1.4475, lon: 110.3305 },
  mapCenter: [1.53, 110.35],
  mapZoom: 12,
  mapBounds: { minLat: 1.29, maxLat: 1.74, minLon: 110.14, maxLon: 110.62 },
  mapMaxBounds: [[1.15, 109.9], [1.85, 110.7]],
  minZoom: 10,
  maxZoom: 18,
  partners: [
    { name: "PMUA", asset: "./assets/pmua.jpeg" },
    { name: "depa", asset: "./assets/depa.jpg" },
    { name: "Axiom", asset: "./assets/axiom.png" },
    { name: "ReTL", asset: "./assets/retl.png" },
    { name: "Smart City Thailand", asset: "./assets/smart-city-thailand.jpg" },
    { name: "ASCN", asset: "./assets/ascn.png" },
  ],
};

export const JURISDICTIONS = [
  {
    id: "dbku", code: "DBKU", name: "Kuching North",
    officialName: "Dewan Bandaraya Kuching Utara",
    accent: "#0d6efd", areaKm2: 369.48, population: 235966, properties: 43575,
    fallbackPolygons: [[[110.168,1.583],[110.213,1.651],[110.308,1.71],[110.421,1.72],[110.535,1.672],[110.59,1.605],[110.575,1.565],[110.496,1.542],[110.417,1.55],[110.34,1.565],[110.272,1.57],[110.215,1.565]]],
  },
  {
    id: "mbks", code: "MBKS", name: "Kuching South",
    officialName: "Majlis Bandaraya Kuching Selatan",
    accent: "#6c757d", areaKm2: 61.53, population: null, properties: null,
    fallbackPolygons: [[[110.307,1.53],[110.339,1.561],[110.372,1.564],[110.405,1.553],[110.409,1.518],[110.392,1.491],[110.346,1.485],[110.313,1.503]]],
  },
  {
    id: "mpp", code: "MPP", name: "Padawan",
    officialName: "Padawan Municipal Council",
    accent: "#b48a00", areaKm2: 984.34, population: 260058, properties: 83744,
    fallbackPolygons: [[[110.15,1.45],[110.215,1.51],[110.254,1.555],[110.305,1.54],[110.352,1.515],[110.39,1.49],[110.43,1.478],[110.487,1.49],[110.544,1.465],[110.603,1.416],[110.6,1.342],[110.532,1.305],[110.447,1.298],[110.361,1.322],[110.293,1.34],[110.224,1.387],[110.171,1.41]]],
  },
];

export const LOCAL_MARKERS = [
  { id: "waterfront", name: "Kuching Waterfront", category: "civic", lat: 1.5584, lon: 110.3445 },
  { id: "satok", name: "Satok Market", category: "market", lat: 1.5621, lon: 110.3224 },
  { id: "padungan", name: "Padungan", category: "urban-core", lat: 1.5496, lon: 110.3599 },
  { id: "petra-jaya", name: "Petra Jaya", category: "north-bank", lat: 1.5843, lon: 110.3527 },
  { id: "batu-kawa", name: "Batu Kawa", category: "growth-corridor", lat: 1.5115, lon: 110.2872 },
  { id: "kota-padawan", name: "Kota Padawan", category: "padawan-core", lat: 1.4475, lon: 110.3305 },
  { id: "siburan", name: "Siburan", category: "southern-edge", lat: 1.3962, lon: 110.3608 },
  { id: "airport", name: "KCH Airport", category: "airport", lat: 1.4847, lon: 110.347 },
  { id: "samarahan", name: "Samarahan", category: "education", lat: 1.4621, lon: 110.4321 },
  { id: "tabuan-jaya", name: "Tabuan Jaya", category: "residential", lat: 1.5280, lon: 110.3650 },
];

export const SARAWAK_RIVER = [
  [110.275,1.565],[110.298,1.57],[110.322,1.577],[110.347,1.572],
  [110.366,1.566],[110.391,1.568],[110.418,1.579],[110.444,1.585],
];

export const ASEAN_CLOCKS = [
  { id: "brunei", city: "Bandar Seri Begawan", timezone: "Asia/Brunei", offset: "UTC+8" },
  { id: "cambodia", city: "Phnom Penh", timezone: "Asia/Phnom_Penh", offset: "UTC+7" },
  { id: "indonesia", city: "Jakarta", timezone: "Asia/Jakarta", offset: "UTC+7" },
  { id: "laos", city: "Vientiane", timezone: "Asia/Vientiane", offset: "UTC+7" },
  { id: "malaysia", city: "Kuala Lumpur", timezone: "Asia/Kuala_Lumpur", offset: "UTC+8" },
  { id: "myanmar", city: "Yangon", timezone: "Asia/Yangon", offset: "UTC+6:30" },
  { id: "philippines", city: "Manila", timezone: "Asia/Manila", offset: "UTC+8" },
  { id: "singapore", city: "Singapore", timezone: "Asia/Singapore", offset: "UTC+8" },
  { id: "thailand", city: "Bangkok", timezone: "Asia/Bangkok", offset: "UTC+7" },
  { id: "vietnam", city: "Ho Chi Minh City", timezone: "Asia/Ho_Chi_Minh", offset: "UTC+7" },
];

export const MAP_WATCHPOINTS = [
  "Waterfront","Petra Jaya","Satok","3rd Mile","Stutong",
  "Batu Kawa","Penrissen","Kota Padawan","Siburan","KCH Airport",
];

export const AIRPORT_FALLBACK_ROUTES = [
  { callsign: "AK5202", origin: "Kuala Lumpur", type: "arrival", etaMinutes: 19, distanceKm: 62, altitudeM: 3100 },
  { callsign: "MH2522", origin: "Kuala Lumpur", type: "arrival", etaMinutes: 33, distanceKm: 88, altitudeM: 4200 },
  { callsign: "FY5354", origin: "Kuala Lumpur", type: "arrival", etaMinutes: 47, distanceKm: 111, altitudeM: 5100 },
  { callsign: "OD1602", origin: "Johor Bahru", type: "arrival", etaMinutes: 56, distanceKm: 124, altitudeM: 6200 },
  { callsign: "AK5433", destination: "Kuala Lumpur", type: "departure", etaMinutes: 8, distanceKm: 18, altitudeM: 1800 },
  { callsign: "MH2804", destination: "Sibu", type: "departure", etaMinutes: 14, distanceKm: 29, altitudeM: 2600 },
];

export const FALLBACK_NEWS = [
  { title: "MBKS rodding works clear Jalan Pecky drains while securing funds for full upgrade", source: "MBKS / DayakDaily", publishedAt: "2026-03-27T00:00:00.000Z", lane: "Drainage", isOfficial: true, language: "en", languageBadge: "OFF" },
  { title: "DBKU conducts emergency drill for traffic wardens across Kuching North", source: "DBKU", publishedAt: "2026-02-11T00:00:00.000Z", lane: "Traffic", isOfficial: true, language: "en", languageBadge: "OFF" },
  { title: "MBKS and DBKU asked to find an ideal spot for a night market", source: "Borneo Post", publishedAt: "2026-02-12T00:00:00.000Z", lane: "Public realm", isOfficial: false, language: "en", languageBadge: "EN" },
  { title: "Padawan infrastructure upgrade tenders issued for Kampung Telaga Air and Desa Wira", source: "MPP", publishedAt: "2026-03-10T00:00:00.000Z", lane: "Infrastructure", isOfficial: true, language: "en", languageBadge: "OFF" },
  { title: "Sarawak to build integrated waste management facility in Kuching", source: "Borneo Post", publishedAt: "2026-03-15T00:00:00.000Z", lane: "Environment", isOfficial: false, language: "en", languageBadge: "EN" },
  { title: "Banjir kilat melanda kawasan rendah berhampiran Batu Kawa selepas hujan lebat", source: "DayakDaily", publishedAt: "2026-03-22T00:00:00.000Z", lane: "Flooding", isOfficial: false, language: "ms", languageBadge: "BM" },
  { title: "MPP launches community composting programme across 6 wards", source: "MPP", publishedAt: "2026-03-20T00:00:00.000Z", lane: "Sustainability", isOfficial: true, language: "en", languageBadge: "OFF" },
  { title: "Tourism arrivals to Kuching up 12% in Q1 compared to last year", source: "Bernama", publishedAt: "2026-04-01T00:00:00.000Z", lane: "Tourism", isOfficial: false, language: "en", languageBadge: "EN" },
];

export const FALLBACK_TRENDS = [
  { id: "sarawak-day", title: "Sarawak Day 2026", trafficLabel: "200K+", trafficValue: 200000, locality: { label: "Local", tone: "focus", score: 2 } },
  { id: "ringgit-usd", title: "Ringgit USD", trafficLabel: "100K+", trafficValue: 100000, locality: { label: "Malaysia", tone: "neutral", score: 1 } },
  { id: "kuching-flood", title: "Kuching flood warning", trafficLabel: "50K+", trafficValue: 50000, locality: { label: "Local", tone: "focus", score: 2 } },
  { id: "borneo-haze", title: "Borneo haze index", trafficLabel: "20K+", trafficValue: 20000, locality: { label: "Local", tone: "focus", score: 2 } },
  { id: "malaysia-budget", title: "Malaysia Budget 2027", trafficLabel: "200K+", trafficValue: 200000, locality: { label: "Malaysia", tone: "neutral", score: 1 } },
  { id: "epl-results", title: "EPL Results", trafficLabel: "500K+", trafficValue: 500000, locality: { label: "Global", tone: "muted", score: 0 } },
];

export const ECONOMY_FALLBACK = {
  status: "fallback",
  base: "MYR",
  pairs: [
    { code: "USD", rate: 0.2174, label: "US Dollar" },
    { code: "SGD", rate: 0.2891, label: "Singapore Dollar" },
    { code: "GBP", rate: 0.1720, label: "British Pound" },
    { code: "EUR", rate: 0.1990, label: "Euro" },
    { code: "CNY", rate: 1.5800, label: "Chinese Yuan" },
    { code: "THB", rate: 7.4200, label: "Thai Baht" },
    { code: "IDR", rate: 3380,   label: "Indonesian Rupiah" },
    { code: "JPY", rate: 32.80,  label: "Japanese Yen" },
  ],
  macro: {
    gdpGrowthPct: 4.4,
    sarawakGdpBnMyr: 138.2,
    cpiInflationPct: 1.8,
    unemploymentPct: 3.3,
  },
};

export const WEATHER_FALLBACK = {
  status: "fallback",
  current: { temperatureC: 30.8, apparentTemperatureC: 36.1, humidity: 74, windKph: 12.2, precipitationMm: 0.8, cloudCover: 64, weatherLabel: "Heat with convective rain risk", pressureHpa: 1008.4 },
  nextHours: [
    { time: "13:00", precipitationMm: 0.6, rainChance: 38, temperatureC: 31.1 },
    { time: "14:00", precipitationMm: 0.8, rainChance: 44, temperatureC: 31.4 },
    { time: "15:00", precipitationMm: 1.3, rainChance: 56, temperatureC: 30.7 },
    { time: "16:00", precipitationMm: 2.4, rainChance: 61, temperatureC: 29.6 },
    { time: "17:00", precipitationMm: 2.1, rainChance: 58, temperatureC: 28.9 },
    { time: "18:00", precipitationMm: 0.9, rainChance: 40, temperatureC: 28.2 },
  ],
  daily: { maxC: 32.2, minC: 24.7, rainTotalMm: 11.5, uvIndexMax: 9.4, sunrise: "06:24", sunset: "18:35" },
  history: [30.1,30.5,30.8,31.2,31.5,31.1,30.7,30.2,29.8,29.5,29.2,28.9,28.5,28.2,27.8,27.5,27.2,26.9,26.5,26.2,25.8,25.5,25.2,24.8],
};

export const AIR_FALLBACK = {
  status: "fallback",
  current: { aqi: 78, pm25: 24.4, pm10: 41.1, ozone: 71, no2: 12.0 },
  nextHours: [
    { time: "13:00", aqi: 74, pm25: 23.1 }, { time: "14:00", aqi: 76, pm25: 24.0 },
    { time: "15:00", aqi: 79, pm25: 24.8 }, { time: "16:00", aqi: 82, pm25: 25.6 },
    { time: "17:00", aqi: 77, pm25: 23.9 }, { time: "18:00", aqi: 71, pm25: 21.7 },
  ],
  history: [68,70,72,75,78,80,82,85,88,85,82,79,76,73,70,67,65,63,62,65,68,70,72,75],
};

// Kuching city demographics (trusted sources: Department of Statistics Malaysia, local council data)
export const CITY_DEMOGRAPHICS = {
  greaterKuchingPopulation: 800000,
  populationGrowthRate: 2.1,
  birthRate: 15.8, // per 1000 population (Sarawak avg)
  medianAge: 29.4,
  householdSize: 4.1,
  urbanizationRate: 78.2,
  greenCoverPct: 62.5, // percentage of land area with green cover
  parkAreaHa: 1240, // hectares of public parks
  waterBodiesPct: 8.3,
  literacyRate: 96.2,
  gdpPerCapitaUsd: 14200,
  unemploymentPct: 3.2,
  // Immigration Dept Malaysia (Sarawak) via data.sarawak.gov.my, "Sarawak Visitor Arrivals (2024)".
  // Sarawak-wide entry-point arrivals (2,962,820 international + 1,868,830 Malaysian). Annual; refresh each March.
  touristArrivals2024: 4831650,
  touristArrivals2025: 4831650,
  dailyWaterConsumptionMld: 580, // megalitres per day
  solidWasteTpd: 1200, // tonnes per day
  drainageNetworkKm: 485,
  roadNetworkKm: 2340,
};

// Which MPP ward a river gauge stands in, only where MPP's own directory names the
// place. The drawn ward outlines were made by hand (commit 8ee9db7) and cannot
// answer this. Checked against the directory by tests/approximate-outlines.test.mjs.
export const GAUGE_WARD = {
  "batu-kitang": "I",  // ward area text: "Kota Sentosa & Batu Kitang"
  "desa-wira": "JL",   // locality: "TMN DESA WIRA, JLN DESA WIRA"
};

export const URBAN_LAYERS = [
  { id: "land_use", label: "Land Use (CKAN)", type: "geojson", url: "/api/layers/land_use", color: "#4ade80", active: false },
  { id: "flood_risk", label: "Flood gauge evidence", type: "geojson", url: "/api/layers/flood_risk", color: "#f87171", active: false },
  { id: "drainage", label: "Drainage (OSM)", type: "geojson", url: "/api/layers/drainage", color: "#60a5fa", active: false },
  { id: "transit", label: "Transit Network", type: "geojson", url: "/api/layers/transit", color: "#fbbf24", active: false },
  { id: "flood_zones", label: "Flood history", type: "geojson", url: "/api/layers/flood_zones", color: "#ef4444", active: false },
  { id: "mpp_wards", label: "MPP Wards (Governance)", type: "geojson", url: "/api/layers/mpp_wards", color: "#a78bfa", active: false },
  { id: "growth", label: "Growth 2017→24 (AlphaEarth)", type: "image", color: "#f59e0b", active: false },
  { id: "impervious", label: "Impervious Surface 2024 (AlphaEarth)", type: "image", color: "#f59e0b", active: false },
  // Live weather tiles, fetched by the browser (both are keyless and CORS-open).
  // RainViewer requires the visible credit; GIBS Himawari lags ~40 min.
  { id: "rain_radar", label: "Rain radar (RainViewer)", type: "tile", color: "#38bdf8", active: false },
  { id: "himawari_ir", label: "Himawari-9 infrared", type: "tile", color: "#e5e7eb", active: false },
  // Regional haze: FIRMS VIIRS detections (24 h) and the browser back-trajectory.
  { id: "haze_now", label: "Haze now (NREB + air flow)", type: "haze", color: "#d4a900", active: false },
  { id: "fires_viirs", label: "Fire detections 24 h (VIIRS)", type: "fires", color: "#ef4444", active: false },
  { id: "air_path", label: "Air path 48 h", type: "airpath", color: "#7c3aed", active: false },
];

// --- MPP Ward Categorization (Operational Clustering for Secretary Goh) ---
// Groups the 10 MPP resident councillor wards into 4 functional civic clusters:
// 1. Urban Core & Commercial Hubs (Batu Kawah Township, Kota Sentosa, 10th Mile)
// 2. Suburban & Rapid Growth Ring (Matang, Batu Kawah corridor, 3rd Mile / Sg. Maong)
// 3. Riverine & Catchment Corridor (Bengoh Dam water supply, Biperoh, Telaga Air estuary)
// 4. Rural Foothills & Hinterland (Upper Padawan highland spine, Annah Rais, Mambong)
export const MPP_WARD_CATEGORIES = {
  urban_core: {
    id: "urban_core",
    code: "CORE",
    icon: "●",
    name: {
      en: "Urban Core & Commercial",
      ms: "Pusat Bandar & Komersial",
      zh: "城市核心与商圈",
    },
    shortLabel: {
      en: "Urban Core",
      ms: "Pusat Bandar",
      zh: "商圈核心",
    },
    description: {
      en: "High-density commercial hubs, major markets, trade corridors & municipal services",
      ms: "Hab komersial berkepadatan tinggi, pasar utama, koridor perdagangan & perkhidmatan perbandaran",
      zh: "高密度商业枢纽、主要市镇集市、商贸走廊与市政服务核心",
    },
    color: "#0284c7",
    wardCodes: ["M", "I", "FG"],
  },
  suburban_growth: {
    id: "suburban_growth",
    code: "GROWTH",
    icon: "●",
    name: {
      en: "Suburban & Growth Ring",
      ms: "Pinggir Bandar & Lingkaran Pertumbuhan",
      zh: "郊区与增长环圈",
    },
    shortLabel: {
      en: "Suburban & Growth",
      ms: "Pinggir Bandar",
      zh: "郊区与增长",
    },
    description: {
      en: "Rapid residential expansion, housing developments & dense suburban corridors",
      ms: "Peluasan kediaman pesat, skim perumahan & koridor pinggir bandar padat",
      zh: "快速住宅扩张区、新建住宅区与密集郊区走廊",
    },
    color: "#f59e0b",
    wardCodes: ["JL", "H", "K"],
  },
  riverine_catchment: {
    id: "riverine_catchment",
    code: "WATER",
    icon: "●",
    name: {
      en: "Riverine & Catchment Corridor",
      ms: "Lembangan & Koridor Sungai",
      zh: "水系流域与河岸走廊",
    },
    shortLabel: {
      en: "Riverine Catchment",
      ms: "Lembangan Sungai",
      zh: "水系流域",
    },
    description: {
      en: "Bengoh Dam water supply catchment, Sarawak River tributaries & coastal estuary delta",
      ms: "Tadahan bekalan air Empangan Bengoh, cawangan Sungai Sarawak & delta muara pantai",
      zh: "本哥水坝水源集水区、砂拉越河支流与沿海入海三角洲",
    },
    color: "#0d9488",
    wardCodes: ["B", "NPQ"],
  },
  rural_foothills: {
    id: "rural_foothills",
    code: "HINTERLAND",
    icon: "●",
    name: {
      en: "Rural Foothills & Hinterland",
      ms: "Pedalaman & Kaki Bukit",
      zh: "高地乡村与生态腹地",
    },
    shortLabel: {
      en: "Rural Foothills",
      ms: "Pedalaman",
      zh: "高地乡村",
    },
    description: {
      en: "Borneo highland spine, eco-tourism villages, cultural heritage & agro-forestry",
      ms: "Kaki bukit Borneo, perkampungan eko-pelancongan, warisan budaya & perhutanan tani",
      zh: "婆罗洲高原丘陵、生态旅游村落、文化遗产与农林地带",
    },
    color: "#8b5cf6",
    wardCodes: ["A", "D"],
  },
};

export const WARD_TO_CATEGORY = {
  M: "urban_core",
  I: "urban_core",
  FG: "urban_core",
  JL: "suburban_growth",
  H: "suburban_growth",
  K: "suburban_growth",
  B: "riverine_catchment",
  NPQ: "riverine_catchment",
  A: "rural_foothills",
  D: "rural_foothills",
};


// ILLUSTRATIVE — NOT A COUNCIL RECORD. Audit 29 Sep 2026: none of these
// entries traces to a published MPP tender, and several wards/places are
// outside MPP (Tebedu → Serian, Siniawan → Bau). Real contractor names appear
// against invented projects, so the ward brief does NOT render these rows
// (see MPP_WARD_PROJECTS_ILLUSTRATIVE in app.js renderWardProjectsHTML).
// Replace with MPP's published tender list before showing any project ledger.
export const MPP_WARD_PROJECTS_ILLUSTRATIVE = true;
// Original header (kept for history): "Per-ward operational projects —
// hand-encoded from public Padawan council tender notices, GCAP plan items,
// and Sarawak DID Sungai Maong / Sg. Batu Kawa mitigation programmes." Each entry has a category, RM cost, lead
// contractor (where public), status, completion %, and a one-line note. The
// status values map to glow tones used in the ward-brief renderer.
//
// Categories: drainage · road · pond · slope · streetlight · landscape ·
//             public-toilet · refuse · field-ops
//
// To add or correct: append/edit per ward; the renderer is purely composition.
export const MPP_WARD_PROJECTS = {
  A: [ // Upper Padawan — Mambong, Bunan Gega, Pangkalan Empat
    { id: "A-2025-01", category: "drainage",   title: "Sg. Krokong tributary widening, Mambong",                 rmK: 2_400, status: "in-progress", pct: 62, contractor: "Syarikat Bina Padawan Sdn Bhd",  note: "Phase 2 of 3, completion Q3-2026" },
    { id: "A-2025-02", category: "road",       title: "Resurfacing Jln Mambong–Bunan Gega 4.2 km",               rmK: 1_850, status: "in-progress", pct: 41, contractor: "JKR Sarawak (concession)",        note: "Premix layer underway, base intact" },
    { id: "A-2025-03", category: "streetlight",title: "LED retrofit, Pangkalan Empat (412 poles)",                rmK:   780, status: "queued",      pct:  0, contractor: "Sarawak Energy",                   note: "Awaiting tender close 2026-05-12" },
  ],
  B: [ // Padawan town core, Jln Puncak Borneo
    { id: "B-2025-01", category: "pond",       title: "Tasik Padawan retention pond expansion",                   rmK: 14_000,status: "in-progress", pct: 28, contractor: "DID Sarawak / contractor TBA",     note: "Part of RM 58.5M Batu Kawa basin programme" },
    { id: "B-2025-02", category: "drainage",   title: "Jln Puncak Borneo culvert reinforcement (km 5–7)",         rmK:   620, status: "complete",    pct:100, contractor: "Hock Seng Lee",                    note: "Handed over 2026-03-19" },
    { id: "B-2025-03", category: "landscape",  title: "Padawan Heritage Plaza shade-tree planting",               rmK:   145, status: "in-progress", pct: 78, contractor: "Trienekens Sarawak (NGO partner)", note: "210 of 268 saplings planted" },
  ],
  D: [ // Siburan, Tarat
    { id: "D-2025-01", category: "drainage",   title: "Siburan lowlands monsoon drain upgrade",                   rmK: 3_200, status: "in-progress", pct: 55, contractor: "PPES Works",                       note: "After Jan 2025 multi-district event" },
    { id: "D-2025-02", category: "field-ops",  title: "Refuse-collection re-route, Tarat 17 RT",                  rmK:    72, status: "complete",    pct:100, contractor: "MPP Refuse Unit",                  note: "Twice-weekly cycle since 2026-02-01" },
    { id: "D-2025-03", category: "slope",      title: "Slope stabilisation, Bukit Berumbun",                      rmK:   910, status: "queued",      pct:  0, contractor: "tender open",                      note: "Risk-rated MEDIUM by JMG 2025" },
  ],
  FG: [ // Tebedu, Tepoi, Daha (border area)
    { id: "FG-2025-01",category: "road",       title: "Jln Tebedu–Daha shoulder reconstruction (8.6 km)",         rmK: 5_400, status: "in-progress", pct: 33, contractor: "Naim Engineering",                 note: "ASEAN-Indonesia border traffic priority" },
    { id: "FG-2025-02",category: "public-toilet",title: "Tebedu market block public-toilet refit",                 rmK:    95, status: "in-progress", pct: 88, contractor: "MPP in-house",                     note: "Reopens 2026-05" },
  ],
  H: [ // Stutong, Kota Padawan, Sungai Maong corridor
    { id: "H-2025-01", category: "drainage",   title: "Sg. Maong / Stutong junction backflow gates",              rmK: 8_700, status: "in-progress", pct: 47, contractor: "DID Sarawak / WCT Holdings",       note: "Will reduce 12,000-resident flood risk" },
    { id: "H-2025-02", category: "pond",       title: "Kota Padawan growth-corridor retention pond",              rmK: 12_300,status: "in-progress", pct: 18, contractor: "Hock Seng Lee",                    note: "Phase 1 of GCAP target 58 ha" },
    { id: "H-2025-03", category: "road",       title: "Jln Penrissen–7th Mile widening to 4 lanes",               rmK: 27_500,status: "in-progress", pct: 9,  contractor: "JKR Sarawak / Construct Joint",   note: "Land acquisition Phase 1 closing Jun 2026" },
    { id: "H-2025-04", category: "streetlight",title: "Stutong solar streetlight pilot (60 poles)",               rmK:   210, status: "complete",    pct:100, contractor: "Sarawak Energy R&D",               note: "92% uptime over 6 months" },
  ],
  I: [ // Batu Kawa, Matang Jaya
    { id: "I-2025-01", category: "pond",       title: "Taman Desa Wira retention pond (4-pond array)",            rmK: 58_500,status: "in-progress", pct: 14, contractor: "DID Sarawak / contractor TBA",     note: "Anchor of RM 58.5M Batu Kawa programme, 2027" },
    { id: "I-2025-02", category: "drainage",   title: "Matang Jaya peatland drainage capacity audit",             rmK:   340, status: "in-progress", pct: 92, contractor: "consultant: Perunding Tegas",      note: "Final report due 2026-05-30" },
    { id: "I-2025-03", category: "field-ops",  title: "Kg. Sinar Budi Baru sandbag pre-positioning station",      rmK:    48, status: "complete",    pct:100, contractor: "MPP Disaster Unit",                note: "200 bags pre-staged, monsoon-ready" },
  ],
  JL: [ // Siniawan, Singai (Bau-adjacent ward)
    { id: "JL-2025-01",category: "road",       title: "Jln Singai shoulder-line restoration 3.4 km",              rmK:   780, status: "complete",    pct:100, contractor: "PPES Works",                       note: "Includes new edge-line reflectors" },
    { id: "JL-2025-02",category: "landscape",  title: "Siniawan heritage street facade cleaning",                 rmK:   165, status: "in-progress", pct: 60, contractor: "MPP heritage unit",                note: "Tourism multiplier project with STB" },
  ],
  K: [ // Kuap, Beratok
    { id: "K-2025-01", category: "drainage",   title: "Beratok longkang upgrade (1.2 km)",                        rmK:   460, status: "in-progress", pct: 71, contractor: "Sarawak Plantation Eng.",         note: "Concrete-lined replacement" },
    { id: "K-2025-02", category: "field-ops",  title: "Kuap stray-dog catchment programme",                       rmK:    36, status: "in-progress", pct: 25, contractor: "MPP Vet Unit",                     note: "Coordinated with SSPCA" },
  ],
  M: [ // Bengoh, Krokong (upper catchment)
    { id: "M-2025-01", category: "slope",      title: "Bengoh dam access-road slope repair",                       rmK: 1_240, status: "queued",      pct:  0, contractor: "tender open",                      note: "After Apr 2026 minor slip" },
    { id: "M-2025-02", category: "field-ops",  title: "Krokong weather-station maintenance",                       rmK:    18, status: "complete",    pct:100, contractor: "MET Sarawak",                      note: "Critical upstream sentinel" },
  ],
  NPQ: [ // Lower Padawan / Sungai Moyan transition
    { id: "NPQ-2025-01",category:"drainage",   title: "Sg. Moyan tidal-flap valve replacement",                    rmK: 1_900, status: "in-progress", pct: 38, contractor: "DID Sarawak",                      note: "Reduces tidal back-up at high water" },
    { id: "NPQ-2025-02",category:"refuse",     title: "Lower-Padawan transfer station upgrade",                    rmK:   720, status: "in-progress", pct: 52, contractor: "Trienekens Sarawak",               note: "Doubles compaction capacity" },
  ],
};

// ILLUSTRATIVE / hand-curated. These are plausible municipal-ward pressure points
// used to seed the ward-brief "Tension Index" row, not real public-sentiment
// telemetry. Rendered with an explicit ILLUSTRATIVE badge in renderWardBrief()
// so the operator never mistakes the value for a measured signal. Replace with
// a real feed (e.g. 311 calls + Google Trends locality) when one is wired in.
export const WARD_TENSION_ILLUSTRATIVE = true;

export const WARD_TENSION = {
  A: { score: 42, topIssue: "Streetlight outages", trend: "stable", tone: "neutral" },
  B: { score: 65, topIssue: "Drainage blockage", trend: "rising", tone: "watch" },
  D: { score: 30, topIssue: "Stray dogs", trend: "falling", tone: "neutral" },
  FG: { score: 20, topIssue: "Road shoulder wear", trend: "stable", tone: "good" },
  H: { score: 88, topIssue: "Traffic congestion / Flash flood risk", trend: "rising", tone: "alert" },
  I: { score: 92, topIssue: "Peatland fire risk / Water ponding", trend: "critical", tone: "alert" },
  JL: { score: 15, topIssue: "Heritage maintenance", trend: "stable", tone: "good" },
  K: { score: 45, topIssue: "Illegal dumping", trend: "rising", tone: "neutral" },
  M: { score: 25, topIssue: "Slope stability", trend: "falling", tone: "good" },
  NPQ: { score: 60, topIssue: "Tidal backflow", trend: "stable", tone: "watch" },
};

export const CCTV_FEEDS = [
  { id: "cam-batu-kawa", label: "Batu Kawa Bridge", feedUrl: "https://cctv.sarawak.gov.my/feed/bk1", status: "live", condition: "Heavy traffic, no ponding" },
  { id: "cam-satok", label: "Satok Market", feedUrl: "https://cctv.sarawak.gov.my/feed/stk", status: "live", condition: "Clear" },
  { id: "cam-river", label: "Sarawak River (Barrage)", feedUrl: "https://cctv.sarawak.gov.my/feed/brg", status: "live", condition: "Water level rising, gates open" },
  { id: "cam-airport", label: "KCH Airport Road", feedUrl: "https://cctv.sarawak.gov.my/feed/kch", status: "degraded", condition: "Intermittent feed" }
];

// Sourced 13 Oct 2026. Only what the cited reporting states — no year-by-year
// phase split (none is published) and no route detail beyond the stated ends.
export const RIVER_BYPASS_PROJECT = {
  name: "Sungai Sarawak Bypass (Rancangan Tebatan Banjir Bandaraya Kuching Fasa 2)",
  budget: "RM 2.48 billion federal approval",
  anchor: "Batu Kawa → Sungai Salak",
  lengthKm: "6–8",
  phases: [
    { id: 1, label: "Phase 1 · 2 km at the Salak end", period: "built", status: "done" },
    { id: 2, label: "Next phase · design, tender pending", period: "DID 2027–2033", status: "active" },
  ],
  benefit: "Up to 60% of Sungai Sarawak flood flow diverted, per Deputy Premier Dr Sim (Feb 2026). Length reported as 8 km (Jan 2026) and 6 km (Feb 2026).",
  sources: [
    { name: "DayakDaily, 12 Jan 2026", url: "https://dayakdaily.com/sarawak-river-bypass-crucial-to-long-term-flood-mitigation-for-batu-kawa-surrounding-areas/" },
    { name: "Borneo Post, 22 Feb 2026", url: "https://www.theborneopost.com/2026/02/22/batu-kawa-flood-mitigation-projects-to-be-completed-by-next-year-says-dr-sim/" },
  ],
};

// i18n translations
export const TRANSLATIONS = {
  en: {
    title: "Greater Kuching Intelligent Operation Center",
    subtitle: "In collaboration with depa, PMUA, Axiom, ReTL, Thailand Smart City Office & ASCN",
    intelRail: "Headlines", atomicSync: "Atomic Sync", aseanDesks: "ASEAN Desks",
    radar: "Map · Greater Kuching", telemetry: "Telemetry", envSignals: "Environment",
    intelligence: "Intelligence", searchPulse: "Search Pulse", tactical: "Tactical",
    directives: "What to do", orbitalView: "Orbital View", satelliteOptic: "Satellite Optic",
    groundTruth: "Ground Truth", sourceStack: "Where this data comes from", assetMap: "Asset Map",
    jurisdictions: "Jurisdictions", allSectors: "All Sectors", padawan: "Padawan",
    commandExport: "SHARE BRIEF", sysOperational: "BOARD READY",
    bottomDisclaimer: "Decision support, not dispatch · task marks stay in this browser",
    exchange: "Exchange // MYR", cityPulse: "City Pulse", demographics: "Demographics",
    airport: "Airport // KCH", flightTracker: "Flights near KCH",
    landUse: "Land Use", floodRisk: "Flood gauge evidence", drainage: "Drainage", officialStats: "Official Stats",
    growthRing: "Growth Ring", urbanSprawl: "Urban Sprawl",
    transit: "Transit Network", mpp_wards: "MPP Wards (Governance)", flood_zones: "Flood history",
    growth: "Growth 2017→24 (AlphaEarth)", impervious: "Impervious Surface 2024 (AlphaEarth)",
    governance: "Municipal Governance", councillors: "Who to call · MPP councillors",
    chairman: "Chairman", deputy: "Deputy Chairman", ward: "Ward", portfolio: "Portfolio",
    phone: "Contact", allZones: "All Zones",
    localityExplorer: "Locality Explorer // Padawan", locality: "Locality", code: "Code",
    stateConstituency: "State Seat", parliamentConstituency: "Parliament Seat",
    residential: "Residential", commercial: "Commercial", industrial: "Industrial", exempted: "Exempted",
    totalLocalities: "Total Localities", stateSeats: "State Seats", parliamentSeats: "Parliament Seats",
    filterBy: "Filter by", searchLocality: "Search locality or code…",
    allWards: "All Wards", allConstituencies: "All Constituencies", allPropertyTypes: "All Types",
    showingResults: "Showing", of: "of",
    forecast: "Next 14 days", forecastSub: "Best guess with a high–low range",
    forecastBaseline: "BASELINE", forecastStale: "STALE",
    forecastIdle: "14-day outlook not loaded yet — open the live board after the next data refresh.",
    forecastSeries_river_discharge: "River flow",
    forecastSeries_rainfall: "Rainfall",
    forecastSeries_aqi: "Air quality",
    forecastSeries_pm25: "PM2.5",
    floodMatrix: "Flood outlook by station",
    floodAction: "Flood watch // Padawan basin",
    hydroGauges: "River gauges // what they mean",
    citizenReports: "Citizen reports",
    briefNow: "Do this today",
    buildingsEvidence: "Buildings · coverage & sources", buildingsManifest: "Building data manifest", arnisManifest: "Arnis world manifest",
    buildingsCoverage: "Pilot only, not all Padawan. Footprints may be incomplete; footprints stay flat where source dimensions are missing. No flood-depth simulation.",
    briefEvidence: "Supporting directives · original language", briefInsights: "Connections · supporting evidence",
    observationUnknown: "Observation time unknown", observationFuture: "Time is in the future",
    minutesAgo: "minutes ago", verifyReading: "Verify reading", weatherUnknown: "Weather warnings: verify data",
    weatherWarnings: "weather warnings", weatherChecked: "No active regional warning at last check",
    weatherUnverified: "Warnings unverified", weatherClear: "No active warning",
    gaugeNormal: "Normal", gaugeAlert: "Alert", gaugeWarning: "Warning", gaugeDanger: "Danger",
    briefNext: "Watch next 6 hours",
    briefBlind: "Gaps in the picture",
    wards: "wards",
    haze_now: "Haze now", fires_viirs: "Fires 24 h", air_path: "Air path 48 h",
    hazeSource: "Where did today's air come from?", hazeFrom: "Air arrived from the", hazeFires: "fire detections near its path in the last 24 h",
    hazeLikely: "Transboundary smoke likely", hazeUnlikely: "Little fire activity upwind", hazeKal: "Kalimantan detections (24 h)", hazeSar: "Sarawak",
    hazeMethod: "Kinematic 925 hPa back-trajectory from Kuching, 2° winds (Open-Meteo), 48 h. An estimate for orientation — not HYSPLIT/FLEXPART. For official attribution run NOAA HYSPLIT.",
    hazeComputing: "Computing the air path…", tideTitle: "Tide · Sarawak River mouth (model)", tideNextHigh: "Next highs", tideNote: "Open-Meteo marine sea level offshore Santubong — a model, not the JUPEM gauge.",
    dir_N: "north", dir_NE: "north-east", dir_E: "east", dir_SE: "south-east", dir_S: "south", dir_SW: "south-west", dir_W: "west", dir_NW: "north-west",
    pinTitle: "Report this spot", pinCategory: "What is the problem?", pinNote: "Note", pinNoteHint: "Optional — what you can see",
    pinCat_drain: "Blocked drain", pinCat_flood: "Flooding / ponding", pinCat_tree: "Fallen tree", pinCat_refuse: "Missed rubbish collection", pinCat_road: "Road damage / pothole", pinCat_light: "Streetlight out", pinCat_other: "Other",
    pinCopy: "Copy report", pinCopied: "Copied — paste into Talikhidmat", pinSave: "Save pin on this device", pinSaved: "Saved on this device",
    pinPrivacy: "Nothing is sent from this board. Copy the text into Talikhidmat (MPP's official channel). Saved pins stay in this browser only.",
    pinReportHead: "Problem", pinLocation: "Location", pinWard: "MPP ward", pinOutsideMpp: "Ward not confirmed", pinTime: "Reported", pinMine: "Your pin · this browser only",
    trayCoverage: "Who covers", waterRelief: "Water supply & relief centres", waterReliefSub: "Batu Kitang intake · DID gauges · JKM",
    intakeReach: "Batu Kitang intake reach · Sg. Sarawak", intakeNote: "River level where the Batu Kitang plant draws water (DID gauge). Not a supply or treatment reading.",
    band_normal: "Normal", band_alert: "Alert", band_warning: "Warning", band_danger: "Danger", feedUnavailable: "Source unreachable right now — no reading shown.",
    igGauges: "Kuching urban flash-flood gauges", igNote: "0.00 m = dry", waterUtility: "Sarawak Water notices",
    utilityNotPublic: "Supply interruptions and dam levels are not published in a machine-readable form. Check Sarawak Water directly.",
    reliefCentres: "Relief centres open (JKM PPS)", reliefNone: "No relief centre open in Greater Kuching.", reliefElsewhere: "open elsewhere in Sarawak",
    rainRegime: "What kind of rain?", conf_high: "high confidence", conf_medium: "medium confidence", conf_low: "low confidence",
    regime_depression: "Tropical system nearby", regime_monsoon_ne: "Northeast monsoon pattern", regime_monsoon_sw: "Southwest monsoon pattern",
    regime_local: "Local convection — afternoon storms", regime_unknown: "Can't tell from today's data", regimeMethod: "How this is decided", metRadar: "MetMalaysia Borneo radar",
    covRefuse: "refuse zones", covDrain: "drain & grass zones", covTrees: "tree & landscape zones", covSearch: "Type a taman, kampung, jalan or zone code",
    covNote: "MPP's own 2026 zones and the Trienekens schedule. Not ward-aligned; contact numbers withheld — call MPP 082-615566 or use Talikhidmat.",
    covHint: "Type at least 3 letters to see refuse days and the responsible contractor.", covNone: "No published zone lists that name. Try a shorter spelling.",
    crNotConnected: "No citizen report feed is connected yet. MPP complaints go through",
    rain_radar: "Rain radar", himawari_ir: "Himawari IR",
    newsSaying: "What people are saying", newsDigestSub: "headlines & language lanes", groundPulse: "Ground pulse", groundPulseSub: "what the field is reporting",
    citizenReportsSub: "field reports & work orders", environmentSub: "weather, air & ground signals", officialDataPulse: "Official data pulse", officialDataPulseSub: "agency updates & provenance", moreDetail: "More detail · councillors, stations, flights",
    posture_stable: "Calm", "posture_steady-watch": "Keep watching", posture_watch: "Stay alert", posture_stretched: "Under pressure",
    m_rain6h: "Rain next 6h", "m_flood-watch": "Flood watch", m_aqi: "AQI", m_pm25: "PM2.5", m_heat: "Heat index", m_airport: "KCH tracked",
    trayOutlook: "Outlook · 14 days", trayGrowth: "Growth vs drains", trayLocalities: "525 localities", trayEconomy: "Economy · pulse", traySources: "Sources",
    trayResearch: "Research", researchKicker: "Blueprint", researchTitle: "How this board is built",
    researchBuilt: "built {at}", researchSourcesLive: "feeds answering", researchCopyRecord: "Copy evidence record", researchCopied: "Copied", researchCopyFailed: "Copy blocked",
    researchBlueprint: "System Architecture Blueprint",
    researchBlueprintDesc: "Four operational pillars: from raw physical telemetry to municipal action without spatial hallucination.",
    researchPillarsTitle: "Four Operational Pillars",
    researchLawsTitle: "Anti-Hallucination Laws",
    researchSchematicTitle: "Architecture Flow Schematic",
    researchHowItWorks: "How a reading reaches this screen", researchDictionary: "Signal dictionary",
    researchColSignal: "Signal", researchColIs: "What it is", researchColLimit: "Main limitation", researchColState: "State",
    researchRecipes: "How to change it yourself", researchOmissions: "What this board does not show",
    riverDischarge: "River flow forecast",
    zone1: "Do I need to act?", zone1Sub: "Verdict · today's numbers · directives",
    zone2: "What's coming?", zone2Sub: "14-day outlook · rain-to-river cascade",
    zone3: "Where, and who's exposed?", zone3Sub: "Live map · gauges · wards · councillors",
    zone4: "What are people saying?", zone4Sub: "Press in 3 languages · ground pulse · economy",
    zone5: "Is the city outrunning its drains?", zone5Sub: "Satellite growth 2017–2024 · impervious surface · 525 localities",
    wardRisk: "Wards most exposed",
    csKicker: "Catchment risk", csGauge: "The gauge", csGround: "The ground", csPath: "Path", csExposed: "Exposed", csNext: "Next 72h", csWhy: "Why", csAct: "Act", csLast: "Last time", csClose: "Close catchment risk",
    mppServices: "MPP Council Services", mppServicesSub: "contractors, refuse, Talikhidmat",
    viewInExplorer: "View localities in Explorer ↗",
    officialPulse: "Population snapshot",
    pulsePeople: "People in Sarawak", pulseDatasets: "Sarawak open datasets",
    mppLedger: "MPP service ledger", ledgerCharter: "Client charter", ledgerTenders: "Active tenders", ledgerNextClose: "next closes", ledgerFood: "Grade-A food premises", ledgerRefuse: "Refuse zones", ledgerParks: "Public parks", ledgerMarkets: "Night markets", ledgerWeakest: "Below 95%", ledgerMissing: "Not in this snapshot. Check the MPP website.",
    environment: "Environment right now",
    newsDigest: "News digest", newsMoreInWindow: "Showing {n} more in the current watch window.",
    events24h: "What changed in 24h",
    kchAirspace: "Flights near KCH",
    scopePadawan: "PADAWAN FOCUS",
    scopeGreater: "GREATER KUCHING",
    scopeMyWards: "My Wards (Padawan)",
    briefRail: "Brief & news",
    scopeWholeKuching: "Whole Kuching",
    radarPadawan: "Map · Padawan Municipal Council (10 Wards)",
    radarGreater: "Map · Greater Kuching (All Councils)",
    wardCategoryAll: "All Wards (10)",
    cat_urban_core: "Urban Core & Commercial",
    cat_suburban_growth: "Suburban & Growth Ring",
    cat_riverine_catchment: "Riverine & Catchment Corridor",
    cat_rural_foothills: "Rural Foothills & Hinterland",
    heroMapToggle: "Hero Map",
    deepTrayToggle: "Evidence Tray",
    scopeToggleHint: "Geographic scope: click to toggle between MPP focus and 3-council Greater Kuching.",
    dim2d: "2D",
    dim3d: "3D",
    dimToggleHint: "Map dimension: switch between Leaflet (2D) and CesiumJS digital twin (3D).",
  },
  ms: {
    title: "Pusat Operasi Pintar Greater Kuching",
    subtitle: "Kerjasama bersama depa, PMUA, Axiom, ReTL, Pejabat Bandar Pintar Thailand & ASCN",
    intelRail: "Tajuk berita", atomicSync: "Sinkronisasi", aseanDesks: "Meja ASEAN",
    radar: "Peta · Greater Kuching", telemetry: "Telemetri", envSignals: "Alam sekitar",
    intelligence: "Perisikan", searchPulse: "Denyut Carian", tactical: "Taktikal",
    directives: "Apa perlu dibuat", orbitalView: "Pandangan Orbital", satelliteOptic: "Optik Satelit",
    groundTruth: "Kebenaran Lapangan", sourceStack: "Sumber data", assetMap: "Peta Aset",
    jurisdictions: "Bidang Kuasa", allSectors: "Semua Sektor", padawan: "Padawan",
    commandExport: "KONGSI RINGKASAN", sysOperational: "PAPAN SEDIA",
    bottomDisclaimer: "Sokongan keputusan, bukan penghantaran · tanda tugas kekal dalam pelayar",
    exchange: "Tukaran // MYR", cityPulse: "Denyut Bandar", demographics: "Demografi",
    airport: "Lapangan Terbang // KCH", flightTracker: "Penerbangan berhampiran KCH",
    landUse: "Guna Tanah", floodRisk: "Bukti tolok banjir", drainage: "Saliran", officialStats: "Statistik Rasmi",
    growthRing: "Gelang Pertumbuhan", urbanSprawl: "Serakan Bandar",
    transit: "Rangkaian Transit", mpp_wards: "Zon MPP (Tadbir Urus)", flood_zones: "Sejarah banjir",
    growth: "Gelang Pertumbuhan 2017→24 (AlphaEarth)", impervious: "Permukaan Kalis Air 2024 (AlphaEarth)",
    governance: "Tadbir Urus Perbandaran", councillors: "Siapa dihubungi · Ahli Majlis MPP",
    chairman: "Pengerusi", deputy: "Timbalan Pengerusi", ward: "Zon", portfolio: "Portfolio",
    phone: "Hubungan", allZones: "Semua Zon",
    localityExplorer: "Penjelajah Kawasan // Padawan", locality: "Kawasan", code: "Kod",
    stateConstituency: "DUN", parliamentConstituency: "Parlimen",
    residential: "Kediaman", commercial: "Komersial", industrial: "Perindustrian", exempted: "Dikecualikan",
    totalLocalities: "Jumlah Kawasan", stateSeats: "Kerusi DUN", parliamentSeats: "Kerusi Parlimen",
    filterBy: "Tapis mengikut", searchLocality: "Cari kawasan atau kod…",
    allWards: "Semua Zon", allConstituencies: "Semua Kawasan", allPropertyTypes: "Semua Jenis",
    showingResults: "Menunjukkan", of: "daripada",
    forecast: "14 hari akan datang", forecastSub: "Anggaran dengan julat tinggi–rendah",
    forecastBaseline: "ASAS", forecastStale: "LAPUK",
    forecastIdle: "Ramalan 14 hari belum dimuat — buka semula selepas kemas kini data.",
    forecastSeries_river_discharge: "Aliran sungai",
    forecastSeries_rainfall: "Hujan",
    forecastSeries_aqi: "Kualiti udara",
    forecastSeries_pm25: "PM2.5",
    floodMatrix: "Prospek banjir mengikut stesen",
    floodAction: "Kawalan banjir // Lembangan Padawan",
    hydroGauges: "Stesen sungai // maksudnya",
    citizenReports: "Laporan awam",
    briefNow: "Buat hari ini",
    buildingsEvidence: "Bangunan · liputan & sumber", buildingsManifest: "Manifest data bangunan", arnisManifest: "Manifest dunia Arnis",
    buildingsCoverage: "Rintis sahaja, bukan seluruh Padawan. Tapak bangunan mungkin tidak lengkap; tapak kekal rata jika ukuran sumber tiada. Bukan simulasi kedalaman banjir.",
    briefEvidence: "Arahan sokongan · bahasa asal", briefInsights: "Hubungan · bukti sokongan",
    observationUnknown: "Masa pemerhatian tidak diketahui", observationFuture: "Masa pada masa hadapan",
    minutesAgo: "minit lalu", verifyReading: "Sahkan bacaan", weatherUnknown: "Amaran cuaca: sahkan data",
    weatherWarnings: "amaran cuaca", weatherChecked: "Tiada amaran wilayah aktif pada semakan terakhir",
    weatherUnverified: "Amaran belum disahkan", weatherClear: "Tiada amaran aktif",
    gaugeNormal: "Normal", gaugeAlert: "Waspada", gaugeWarning: "Amaran", gaugeDanger: "Bahaya",
    briefNext: "Perhatikan 6 jam akan datang",
    briefBlind: "Kekurangan maklumat",
    wards: "wad",
    haze_now: "Jerebu kini", fires_viirs: "Kebakaran 24 j", air_path: "Laluan udara 48 j",
    hazeSource: "Dari mana udara hari ini datang?", hazeFrom: "Udara datang dari arah", hazeFires: "titik panas berhampiran laluannya dalam 24 jam lalu",
    hazeLikely: "Jerebu rentas sempadan berkemungkinan", hazeUnlikely: "Sedikit aktiviti kebakaran di arah angin", hazeKal: "Titik panas Kalimantan (24 j)", hazeSar: "Sarawak",
    hazeMethod: "Trajektori balik kinematik 925 hPa dari Kuching, angin 2° (Open-Meteo), 48 jam. Anggaran untuk orientasi — bukan HYSPLIT/FLEXPART. Untuk atribusi rasmi gunakan NOAA HYSPLIT.",
    hazeComputing: "Mengira laluan udara…", tideTitle: "Pasang surut · muara Sungai Sarawak (model)", tideNextHigh: "Air pasang seterusnya", tideNote: "Paras laut marin Open-Meteo di luar Santubong — model, bukan tolok JUPEM.",
    dir_N: "utara", dir_NE: "timur laut", dir_E: "timur", dir_SE: "tenggara", dir_S: "selatan", dir_SW: "barat daya", dir_W: "barat", dir_NW: "barat laut",
    pinTitle: "Lapor lokasi ini", pinCategory: "Apakah masalahnya?", pinNote: "Catatan", pinNoteHint: "Pilihan — apa yang anda lihat",
    pinCat_drain: "Longkang tersumbat", pinCat_flood: "Banjir / air bertakung", pinCat_tree: "Pokok tumbang", pinCat_refuse: "Sampah tidak dikutip", pinCat_road: "Jalan rosak / berlubang", pinCat_light: "Lampu jalan padam", pinCat_other: "Lain-lain",
    pinCopy: "Salin laporan", pinCopied: "Disalin — tampal ke Talikhidmat", pinSave: "Simpan pin pada peranti ini", pinSaved: "Disimpan pada peranti ini",
    pinPrivacy: "Tiada apa yang dihantar dari papan ini. Salin teks ke Talikhidmat (saluran rasmi MPP). Pin yang disimpan kekal dalam pelayar ini sahaja.",
    pinReportHead: "Masalah", pinLocation: "Lokasi", pinWard: "Wad MPP", pinOutsideMpp: "Wad belum disahkan", pinTime: "Dilaporkan", pinMine: "Pin anda · pelayar ini sahaja",
    trayCoverage: "Siapa urus", waterRelief: "Bekalan air & pusat pemindahan", waterReliefSub: "Muka sauk Batu Kitang · tolok JPS · JKM",
    intakeReach: "Muka sauk Batu Kitang · Sg. Sarawak", intakeNote: "Paras sungai di tempat loji Batu Kitang mengambil air (tolok JPS). Bukan bacaan bekalan atau rawatan.",
    band_normal: "Normal", band_alert: "Waspada", band_warning: "Amaran", band_danger: "Bahaya", feedUnavailable: "Sumber tidak dapat dicapai sekarang — tiada bacaan ditunjukkan.",
    igGauges: "Tolok banjir kilat bandar Kuching", igNote: "0.00 m = kering", waterUtility: "Notis Sarawak Water",
    utilityNotPublic: "Gangguan bekalan dan paras empangan tidak diterbitkan dalam bentuk boleh baca mesin. Semak terus dengan Sarawak Water.",
    reliefCentres: "Pusat pemindahan dibuka (PPS JKM)", reliefNone: "Tiada pusat pemindahan dibuka di Kuching Raya.", reliefElsewhere: "dibuka di tempat lain di Sarawak",
    rainRegime: "Jenis hujan apa?", conf_high: "keyakinan tinggi", conf_medium: "keyakinan sederhana", conf_low: "keyakinan rendah",
    regime_depression: "Sistem tropika berhampiran", regime_monsoon_ne: "Corak monsun timur laut", regime_monsoon_sw: "Corak monsun barat daya",
    regime_local: "Perolakan setempat — ribut petang", regime_unknown: "Tidak dapat dipastikan dari data hari ini", regimeMethod: "Cara ini ditentukan", metRadar: "Radar Borneo MetMalaysia",
    covRefuse: "zon sampah", covDrain: "zon longkang & rumput", covTrees: "zon pokok & landskap", covSearch: "Taip nama taman, kampung, jalan atau kod zon",
    covNote: "Zon 2026 MPP sendiri dan jadual Trienekens. Tidak sejajar dengan wad; nombor telefon tidak dipaparkan — hubungi MPP 082-615566 atau Talikhidmat.",
    covHint: "Taip sekurang-kurangnya 3 huruf untuk melihat hari kutipan sampah dan kontraktor bertanggungjawab.", covNone: "Tiada senarai zon yang menyebut nama itu. Cuba ejaan lebih pendek.",
    crNotConnected: "Belum ada suapan laporan rakyat disambungkan. Aduan MPP melalui",
    rain_radar: "Radar hujan", himawari_ir: "Himawari IR",
    newsSaying: "Apa kata orang ramai", newsDigestSub: "tajuk berita & lorong bahasa", groundPulse: "Denyut lapangan", groundPulseSub: "apa yang dilaporkan di lapangan",
    citizenReportsSub: "laporan lapangan & arahan kerja", environmentSub: "cuaca, udara & isyarat tanah", officialDataPulse: "Denyut data rasmi", officialDataPulseSub: "kemas kini agensi & sumber", moreDetail: "Butiran lanjut · ahli majlis, stesen, penerbangan",
    posture_stable: "Tenang", "posture_steady-watch": "Terus pantau", posture_watch: "Berjaga-jaga", posture_stretched: "Di bawah tekanan",
    m_rain6h: "Hujan 6 jam", "m_flood-watch": "Pantauan banjir", m_aqi: "IKU", m_pm25: "PM2.5", m_heat: "Indeks haba", m_airport: "Dijejak KCH",
    trayOutlook: "Tinjauan · 14 hari", trayGrowth: "Pertumbuhan vs longkang", trayLocalities: "525 lokaliti", trayEconomy: "Ekonomi · denyut", traySources: "Sumber",
    trayResearch: "Penyelidikan", researchKicker: "Pelancqara", researchTitle: "Bagaimana papan ini dibina",
    researchBuilt: "dibina {at}", researchSourcesLive: "suapan menjawab", researchCopyRecord: "Salin rekod bukti", researchCopied: "Disalin", researchCopyFailed: "Salin Disekat",
    researchBlueprint: "Cetak Biru Seni Bina Sistem",
    researchBlueprintDesc: "Empat tonggak operasi: daripada telemetri fizikal mentah ke tindakan perbandaran tanpa ilusi ruang.",
    researchPillarsTitle: "Empat Tonggak Operasi",
    researchLawsTitle: "Hukum Anti-Ilusi Sistem",
    researchSchematicTitle: "Skematik Aliran Seni Bina",
    researchHowItWorks: "Bagaimana bacaan sampai ke skrin ini", researchDictionary: "Kamus isyarat",
    researchColSignal: "Isyarat", researchColIs: "Apa itu", researchColLimit: "Had utama", researchColState: "Keadaan",
    researchRecipes: "Bagaimana mengubahnya sendiri", researchOmissions: "Apa yang tidak dipaparkan papan ini",
    riverDischarge: "Ramalan aliran sungai",
    zone1: "Perlu bertindak sekarang?", zone1Sub: "Keputusan · angka hari ini · arahan",
    zone2: "Apa yang akan datang?", zone2Sub: "Tinjauan 14 hari · lata hujan-ke-sungai",
    zone3: "Di mana, siapa terdedah?", zone3Sub: "Peta langsung · tolok · wad · ahli majlis",
    zone4: "Apa kata orang ramai?", zone4Sub: "Akhbar 3 bahasa · denyut lapangan · ekonomi",
    zone5: "Adakah bandar mendahului longkangnya?", zone5Sub: "Pertumbuhan satelit 2017–2024 · permukaan kedap · 525 lokaliti",
    wardRisk: "Dedahan wad // tolok × pegangan",
    csKicker: "Risiko tadahan", csGauge: "Tolok", csGround: "Tanah", csPath: "Laluan", csExposed: "Terdedah", csNext: "72 jam depan", csWhy: "Mengapa", csAct: "Tindakan", csLast: "Kali terakhir", csClose: "Tutup risiko tadahan",
    mppServices: "Perkhidmatan Majlis MPP", mppServicesSub: "kontraktor, sampah, Talikhidmat",
    viewInExplorer: "Lihat lokaliti dalam Peneroka ↗",
    officialPulse: "Snapshot penduduk",
    pulsePeople: "Penduduk Sarawak", pulseDatasets: "Set data terbuka Sarawak",
    mppLedger: "Lejar perkhidmatan MPP", ledgerCharter: "Piagam pelanggan", ledgerTenders: "Tender aktif", ledgerNextClose: "tutup seterusnya", ledgerFood: "Premis makanan Gred A", ledgerRefuse: "Zon kutipan sampah", ledgerParks: "Taman awam", ledgerMarkets: "Pasar malam", ledgerWeakest: "Bawah 95%", ledgerMissing: "Tiada dalam snapshot ini. Semak laman web MPP.",
    environment: "Alam sekitar sekarang",
    newsDigest: "Ringkasan berita", newsMoreInWindow: "{n} lagi dalam tempoh pemerhatan semasa.",
    events24h: "Apa berubah dalam 24 jam",
    kchAirspace: "Penerbangan berhampiran KCH",
    scopePadawan: "FOKUS PADAWAN",
    scopeGreater: "GREATER KUCHING",
    scopeMyWards: "Zon Saya (Padawan)",
    briefRail: "Ringkasan & berita",
    scopeWholeKuching: "Seluruh Kuching",
    radarPadawan: "Peta · Majlis Perbandaran Padawan (10 Zon)",
    radarGreater: "Peta · Greater Kuching (Semua Majlis)",
    wardCategoryAll: "Semua Zon (10)",
    cat_urban_core: "Pusat Bandar & Komersial",
    cat_suburban_growth: "Pinggir Bandar & Lingkaran Pertumbuhan",
    cat_riverine_catchment: "Lembangan & Koridor Sungai",
    cat_rural_foothills: "Pedalaman & Kaki Bukit",
    heroMapToggle: "Peta Utama",
    deepTrayToggle: "Talam Bukti",
    scopeToggleHint: "Skop geografi: klik untuk tukar antara fokus MPP dan Greater Kuching 3 majlis.",
    dim2d: "2D",
    dim3d: "3D",
    dimToggleHint: "Dimensi peta: tukar antara Leaflet (2D) dan kembar digital CesiumJS (3D).",
  },
  zh: {
    title: "大古晋智能运营中心",
    subtitle: "与depa、PMUA、Axiom、ReTL、泰国智慧城市办公室及东盟智慧城市网络合作",
    intelRail: "新闻头条", atomicSync: "原子同步", aseanDesks: "东盟时区",
    radar: "地图 · 大古晋", telemetry: "遥测", envSignals: "环境",
    intelligence: "情报", searchPulse: "搜索脉搏", tactical: "战术",
    directives: "该做什么", orbitalView: "轨道视图", satelliteOptic: "卫星光学",
    groundTruth: "地面实况", sourceStack: "数据来源", assetMap: "资产地图",
    jurisdictions: "管辖区", allSectors: "全部区域", padawan: "巴达旺",
    commandExport: "分享简报", sysOperational: "看板就绪",
    bottomDisclaimer: "决策支持，非调度系统 · 任务标记仅存于本浏览器",
    exchange: "汇率 // MYR", cityPulse: "城市脉搏", demographics: "人口统计",
    airport: "机场 // KCH", flightTracker: "古晋机场附近航班",
    landUse: "土地利用", floodRisk: "水位观测依据", drainage: "排水系统", officialStats: "官方统计",
    growthRing: "增长环", urbanSprawl: "城市扩张",
    transit: "过境网络", mpp_wards: "巴达旺选区 (治理)", flood_zones: "历史洪水记录",
    growth: "增长环 2017→24 (AlphaEarth)", impervious: "不透水表面 2024 (AlphaEarth)",
    governance: "市政治理", councillors: "联系谁 · MPP 议员",
    chairman: "主席", deputy: "副主席", ward: "选区", portfolio: "职务",
    phone: "联络", allZones: "全部选区",
    localityExplorer: "地点浏览 // 巴达旺", locality: "地点", code: "代码",
    stateConstituency: "州议席", parliamentConstituency: "国会议席",
    residential: "住宅", commercial: "商业", industrial: "工业", exempted: "豁免",
    totalLocalities: "地点总数", stateSeats: "州议席", parliamentSeats: "国会议席",
    filterBy: "筛选", searchLocality: "搜索地点或代码…",
    allWards: "全部选区", allConstituencies: "全部选区", allPropertyTypes: "全部类型",
    showingResults: "显示", of: "共",
    forecast: "未来14天", forecastSub: "含高低区间的估计",
    forecastBaseline: "基线", forecastStale: "过时",
    forecastIdle: "14日展望尚未加载 — 下次数据刷新后重新打开。",
    forecastSeries_river_discharge: "河道流量",
    forecastSeries_rainfall: "降雨量",
    forecastSeries_aqi: "空气质量",
    forecastSeries_pm25: "PM2.5",
    floodMatrix: "各站点洪水展望",
    floodAction: "洪水监视 // 巴达旺流域",
    hydroGauges: "河道水位 // 含义",
    citizenReports: "市民报告",
    briefNow: "今天要做的",
    buildingsEvidence: "建筑 · 覆盖范围与来源", buildingsManifest: "建筑数据清单", arnisManifest: "Arnis世界清单",
    buildingsCoverage: "仅覆盖试点，并非整个百大万。建筑轮廓可能不完整；缺少来源尺寸的建筑仅显示平面轮廓。并非洪水深度模拟。",
    briefEvidence: "支持指令 · 原文", briefInsights: "数据关联 · 支持证据",
    observationUnknown: "观测时间未知", observationFuture: "时间在未来",
    minutesAgo: "分钟前", verifyReading: "请核实读数", weatherUnknown: "天气警报：请核实数据",
    weatherWarnings: "天气警报", weatherChecked: "上次查询未返回有效区域警报",
    weatherUnverified: "警报未核实", weatherClear: "无有效警报",
    gaugeNormal: "正常", gaugeAlert: "警戒", gaugeWarning: "警告", gaugeDanger: "危险",
    briefNext: "未来6小时留意",
    briefBlind: "信息缺口",
    wards: "个选区",
    haze_now: "当前烟霾", fires_viirs: "24小时火点", air_path: "48小时气流路径",
    hazeSource: "今天的空气从哪里来？", hazeFrom: "空气来自", hazeFires: "个火点位于其路径附近（过去24小时）",
    hazeLikely: "很可能是跨境烟霾", hazeUnlikely: "上风方向火点很少", hazeKal: "加里曼丹火点（24小时）", hazeSar: "砂拉越",
    hazeMethod: "从古晋出发的 925 hPa 运动学后向轨迹，2° 风场（Open-Meteo），48 小时。仅供方向参考——不是 HYSPLIT/FLEXPART。正式溯源请使用 NOAA HYSPLIT。",
    hazeComputing: "正在计算气流路径…", tideTitle: "潮汐 · 砂拉越河口（模型）", tideNextHigh: "下次高潮", tideNote: "Open-Meteo 海洋模型在 Santubong 外海的海平面——是模型，不是 JUPEM 潮位站。",
    dir_N: "北方", dir_NE: "东北方", dir_E: "东方", dir_SE: "东南方", dir_S: "南方", dir_SW: "西南方", dir_W: "西方", dir_NW: "西北方",
    pinTitle: "报告此地点", pinCategory: "是什么问题？", pinNote: "备注", pinNoteHint: "选填——您看到的情况",
    pinCat_drain: "排水渠堵塞", pinCat_flood: "淹水 / 积水", pinCat_tree: "树木倒塌", pinCat_refuse: "垃圾未收", pinCat_road: "路面损坏 / 坑洞", pinCat_light: "路灯不亮", pinCat_other: "其他",
    pinCopy: "复制报告", pinCopied: "已复制——请粘贴到 Talikhidmat", pinSave: "在此设备保存标记", pinSaved: "已保存在此设备",
    pinPrivacy: "本看板不会发送任何内容。请将文字复制到 Talikhidmat（MPP 官方渠道）。保存的标记只留在此浏览器中。",
    pinReportHead: "问题", pinLocation: "位置", pinWard: "MPP 选区", pinOutsideMpp: "选区未确认", pinTime: "报告时间", pinMine: "您的标记 · 仅此浏览器",
    trayCoverage: "谁负责", waterRelief: "供水与疏散中心", waterReliefSub: "Batu Kitang 取水口 · 水利灌溉局水位站 · 福利局",
    intakeReach: "Batu Kitang 取水河段 · 砂拉越河", intakeNote: "Batu Kitang 水厂取水处的河流水位（水利灌溉局水位站）。不是供水或净水读数。",
    band_normal: "正常", band_alert: "警戒", band_warning: "警告", band_danger: "危险", feedUnavailable: "暂时无法连接数据源——不显示读数。",
    igGauges: "古晋市区暴洪水位计", igNote: "0.00 m = 无积水", waterUtility: "砂拉越水务公告",
    utilityNotPublic: "停水通知与水坝水位没有以机器可读形式公开。请直接查询砂拉越水务。",
    reliefCentres: "已开放的疏散中心（福利局 PPS）", reliefNone: "大古晋目前没有开放疏散中心。", reliefElsewhere: "个在砂拉越其他地区开放",
    rainRegime: "这是什么类型的雨？", conf_high: "高可信度", conf_medium: "中等可信度", conf_low: "低可信度",
    regime_depression: "附近有热带气旋系统", regime_monsoon_ne: "东北季风型", regime_monsoon_sw: "西南季风型",
    regime_local: "局部对流——午后雷雨", regime_unknown: "今天的数据无法判断", regimeMethod: "判断方法", metRadar: "大马气象局婆罗洲雷达",
    covRefuse: "垃圾收集区", covDrain: "排水与割草区", covTrees: "树木与园林区", covSearch: "输入花园、甘榜、路名或区号",
    covNote: "MPP 自己的 2026 年分区与 Trienekens 收集时间表。与选区不对应；不显示联系电话——请致电 MPP 082-615566 或使用 Talikhidmat。",
    covHint: "至少输入 3 个字母，查看垃圾收集日和负责承包商。", covNone: "没有分区名单提到这个地名。请尝试更短的拼写。",
    crNotConnected: "尚未接入市民投诉数据。MPP 投诉请通过",
    rain_radar: "降雨雷达", himawari_ir: "向日葵卫星红外",
    newsSaying: "民众在说什么", newsDigestSub: "头条与语言频道", groundPulse: "基层脉搏", groundPulseSub: "现场正在报告的情况",
    citizenReportsSub: "现场报告与工单", environmentSub: "天气、空气与地面信号", officialDataPulse: "官方数据动态", officialDataPulseSub: "机构更新与数据来源", moreDetail: "更多详情 · 议员、测站、航班",
    posture_stable: "平稳", "posture_steady-watch": "持续留意", posture_watch: "保持警惕", posture_stretched: "承受压力",
    m_rain6h: "未来6小时雨量", "m_flood-watch": "洪水监测", m_aqi: "空气质量指数", m_pm25: "PM2.5", m_heat: "体感温度", m_airport: "KCH 追踪航班",
    trayOutlook: "展望 · 14天", trayGrowth: "扩张与排水", trayLocalities: "525 个地方", trayEconomy: "经济 · 脉搏", traySources: "数据来源",
    trayResearch: "研究", researchKicker: "蓝图", researchTitle: "本面板如何构建",
    researchBuilt: "构建于 {at}", researchSourcesLive: "个馈送正常", researchCopyRecord: "复制证据记录", researchCopied: "已复制", researchCopyFailed: "复制被阻止",
    researchBlueprint: "系统架构蓝图",
    researchBlueprintDesc: "四大运作支柱：从原始物理遥测到市政实战行动，彻底杜绝空间幻觉。",
    researchPillarsTitle: "四大核心运作支柱",
    researchLawsTitle: "系统反幻觉三大法则",
    researchSchematicTitle: "架构流向示意图",
    researchHowItWorks: "读数如何到达屏幕", researchDictionary: "信号词典",
    researchColSignal: "信号", researchColIs: "这是什么", researchColLimit: "主要局限", researchColState: "状态",
    researchRecipes: "如何自行修改", researchOmissions: "本面板不展示的内容",
    riverDischarge: "河流流量预报",
    zone1: "需要立即行动吗？", zone1Sub: "判定 · 今日数据 · 指令",
    zone2: "接下来会怎样？", zone2Sub: "14天展望 · 雨水入河时序",
    zone3: "在哪里？谁受影响？", zone3Sub: "实时地图 · 水位站 · 选区 · 议员",
    zone4: "民众在说什么？", zone4Sub: "三语媒体 · 舆情脉搏 · 经济",
    zone5: "城市扩张是否超过排水能力？", zone5Sub: "卫星增长 2017–2024 · 不透水面 · 525 个地方",
    wardRisk: "选区暴露 // 水位 × 物业",
    csKicker: "集水区风险", csGauge: "水位站", csGround: "地面", csPath: "水流路径", csExposed: "受影响", csNext: "未来72小时", csWhy: "原因", csAct: "行动", csLast: "上次", csClose: "关闭集水区风险",
    mppServices: "MPP 市议会服务", mppServicesSub: "承包商、垃圾清运、Talikhidmat",
    viewInExplorer: "在探索器中查看地方 ↗",
    officialPulse: "人口快照",
    pulsePeople: "砂拉越人口", pulseDatasets: "砂拉越开放数据集",
    mppLedger: "MPP 服务记录", ledgerCharter: "客户服务承诺", ledgerTenders: "进行中的招标", ledgerNextClose: "最近截止", ledgerFood: "A级食品业者", ledgerRefuse: "垃圾收集区", ledgerParks: "公共公园", ledgerMarkets: "夜市", ledgerWeakest: "低于95%", ledgerMissing: "本次快照未包含。请查阅 MPP 官网。",
    environment: "当前环境",
    newsDigest: "新闻摘要", newsMoreInWindow: "当前观察窗口另有 {n} 条。",
    events24h: "24小时内变化",
    kchAirspace: "古晋机场附近航班",
    scopePadawan: "巴达旺焦点",
    scopeGreater: "古晋大都会",
    scopeMyWards: "我的辖区 (巴达旺)",
    briefRail: "简报与新闻",
    scopeWholeKuching: "全古晋大都会",
    radarPadawan: "地图 · 巴达旺市议会管辖区 (10个选区)",
    radarGreater: "地图 · 大古晋都会区 (全部议会)",
    wardCategoryAll: "全部选区 (10)",
    cat_urban_core: "城市核心与商圈",
    cat_suburban_growth: "郊区与增长环圈",
    cat_riverine_catchment: "水系流域与河岸走廊",
    cat_rural_foothills: "高地乡村与生态腹地",
    heroMapToggle: "主焦全屏",
    deepTrayToggle: "数据托盘",
    scopeToggleHint: "地理范围：点击切换 MPP 焦点与 3 议会古晋大都会。",
    dim2d: "2D",
    dim3d: "3D",
    dimToggleHint: "地图维度：切换 Leaflet 2D 与 CesiumJS 数字孪生 3D 视图。",
  },
};

// --- Helper functions ---
export function round(value, digits = 0) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

export function aqiBand(aqi) {
  if (aqi <= 50) return { label: "Good", tone: "good" };
  if (aqi <= 100) return { label: "Moderate", tone: "watch" };
  if (aqi <= 150) return { label: "Sensitive", tone: "warn" };
  if (aqi <= 200) return { label: "Unhealthy", tone: "alert" };
  return { label: "Hazardous", tone: "critical" };
}

export function weatherCodeLabel(code) {
  const labels = { 0:"Clear",1:"Mostly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",51:"Drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",80:"Showers",81:"Heavy showers",95:"Thunderstorm" };
  return labels[code] ?? "Mixed conditions";
}

export function kmBetween(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad, dLon = (lon2 - lon1) * toRad;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*toRad)*Math.cos(lat2*toRad)*Math.sin(dLon/2)**2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function bearingBetween(lat1, lon1, lat2, lon2) {
  const toRad = Math.PI/180, toDeg = 180/Math.PI;
  const phi1 = lat1*toRad, phi2 = lat2*toRad, l1 = lon1*toRad, l2 = lon2*toRad;
  const y = Math.sin(l2-l1)*Math.cos(phi2);
  const x = Math.cos(phi1)*Math.sin(phi2) - Math.sin(phi1)*Math.cos(phi2)*Math.cos(l2-l1);
  return (Math.atan2(y, x)*toDeg + 360) % 360;
}

function angularDiff(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }

export function classifyAircraft(lat, lon, heading, vr, alt) {
  const ab = bearingBetween(lat, lon, SITE.airport.lat, SITE.airport.lon);
  const ob = bearingBetween(SITE.airport.lat, SITE.airport.lon, lat, lon);
  if (vr < -1 || (angularDiff(heading, ab) <= 70 && alt < 4200)) return "arrival";
  if (vr > 1 || (angularDiff(heading, ob) <= 70 && alt < 3500)) return "departure";
  return "holding";
}

export function sourceRecord(id, name, status, detail, url, t) { return { id, name, status, detail, url, generatedAt: t }; }

function satDate(off = 1) { const d = new Date(); d.setUTCDate(d.getUTCDate() - off); return d.toISOString().slice(0, 10); }

function gibsUrl(layer, opts = {}) {
  const u = new URL("https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi");
  const b = opts.bbox ?? SITE.mapBounds, fmt = opts.format ?? "image/png";
  u.searchParams.set("service","WMS"); u.searchParams.set("request","GetMap");
  u.searchParams.set("version","1.3.0"); u.searchParams.set("layers",layer);
  u.searchParams.set("styles",""); u.searchParams.set("format",fmt);
  u.searchParams.set("transparent", fmt === "image/jpeg" ? "false" : "true");
  u.searchParams.set("height", String(opts.height ?? 640));
  u.searchParams.set("width", String(opts.width ?? 960));
  u.searchParams.set("crs","EPSG:4326");
  u.searchParams.set("bbox", [round(b.minLat,4),round(b.minLon,4),round(b.maxLat,4),round(b.maxLon,4)].join(","));
  if (opts.time) u.searchParams.set("time", opts.time);
  return u.toString();
}

export function buildSatelliteCards() {
  const y = satDate(1), y2 = satDate(2);
  return [
    { id: "true-color", title: "VIIRS True Color", source: "NASA GIBS", updatedAt: y, imageUrl: gibsUrl("VIIRS_SNPP_CorrectedReflectance_TrueColor",{format:"image/jpeg",time:y}) },
    { id: "terra", title: "Terra MODIS", source: "NASA GIBS", updatedAt: y, imageUrl: gibsUrl("MODIS_Terra_CorrectedReflectance_TrueColor",{format:"image/jpeg",time:y}) },
    { id: "precipitation", title: "Precipitation", source: "NASA GIBS / IMERG", updatedAt: y, imageUrl: gibsUrl("IMERG_Precipitation_Rate",{time:y}) },
    { id: "aerosol", title: "Aerosol Density", source: "NASA GIBS / MODIS", updatedAt: y, imageUrl: gibsUrl("MODIS_Combined_Value_Added_AOD",{time:y}) },
    { id: "night-lights", title: "Night Lights", source: "NASA GIBS / VIIRS", updatedAt: y2, imageUrl: gibsUrl("VIIRS_SNPP_DayNightBand_At_Sensor_Radiance",{time:y2}) },
    { id: "vegetation", title: "Vegetation Index", source: "NASA GIBS / MODIS", updatedAt: y2, imageUrl: gibsUrl("MODIS_Terra_NDVI_8Day",{time:y2}) },
  ];
}

export function buildMapLayers() {
  return [
    // Esri canvas tiles — no API key. CartoCDN now watermarks "API KEY REQUIRED"
    // which made the map unreadable for humans (the opposite of a map).
    { id: "dark", label: "Dark", url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", active: false },
    { id: "light", label: "Light", url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", active: false },
    { id: "street", label: "Street", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", active: false },
    { id: "imagery", label: "Satellite", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", active: true },
  ];
}

// MPP official service channels, verified against mpp.sarawak.gov.my
export const MPP_OFFICIAL_SERVICES = [
  {
    id: "complaints",
    category: "civic",
    url: "https://talikhidmat.sarawak.gov.my/",
    en: { title: "Talikhidmat Public Complaints", desc: "Sarawak state-wide citizen complaints & case tracking system." },
    ms: { title: "Aduan Awam Talikhidmat", desc: "Sistem aduan awam dan pemantauan kes peringkat negeri Sarawak." },
    zh: { title: "Talikhidmat 公共投诉平台", desc: "砂拉越全州公共服务投诉与案件跟进系统。" },
  },
  {
    id: "drains",
    category: "maintenance",
    url: "https://mpp.sarawak.gov.my/web/subpage/webpage_view/258",
    en: { title: "Drain Clearing Contractors (2026)", desc: "Appointed contractors and MPP supervisors by maintenance zone." },
    ms: { title: "Kontraktor Pembersihan Longkang (2026)", desc: "Senarai kontraktor dilantik dan penyelia MPP mengikut zon." },
    zh: { title: "排水沟清理承包商 (2026)", desc: "各养护片区指定承包商及 MPP 主管名单。" },
  },
  {
    id: "roads",
    category: "maintenance",
    url: "https://mpp.sarawak.gov.my/web/subpage/webpage_view/259",
    en: { title: "Road & Minor Civil Works (2026)", desc: "Council road maintenance teams, patching, and minor culverts." },
    ms: { title: "Kerja Jalan & Awam Kecil (2026)", desc: "Pasukan penyelenggaraan jalan majlis, tampalan, dan pembetung." },
    zh: { title: "道路及小型市政工程 (2026)", desc: "道路维修、路面修补及小型涵洞负责团队名单。" },
  },
  {
    id: "trees",
    category: "landscape",
    url: "https://mpp.sarawak.gov.my/web/subpage/webpage_view/257",
    en: { title: "Trees, Parks & Landscaping", desc: "Fallen tree response, hazard trimming, and park maintenance teams." },
    ms: { title: "Pokok, Taman & Landskap", desc: "Tindakan pokok tumbang, cantasan bahaya, dan selenggara taman." },
    zh: { title: "树木、公园与绿化养护", desc: "倒树处置、危险枝桠修剪及公园绿地养护队伍。" },
  },
  {
    id: "refuse",
    category: "sanitation",
    url: "https://mpp.sarawak.gov.my/web/subpage/webpage_view/245",
    en: { title: "Refuse Collection Schedule", desc: "Street-by-street municipal solid waste collection days and zones." },
    ms: { title: "Jadual Kutipan Sampah", desc: "Zon dan hari kutipan sisa pepejal perbandaran mengikut jalan." },
    zh: { title: "垃圾清运时间表", desc: "按街道划分的市政生活垃圾清运区域及周期表。" },
  },
  {
    id: "service-sarawak",
    category: "portal",
    url: "https://service.sarawak.gov.my/web/",
    en: { title: "Service Sarawak Portal", desc: "Official state portal for rates, licensing, and council e-services." },
    ms: { title: "Portal Service Sarawak", desc: "Portal rasmi negeri untuk cukai pintu, lesen, dan e-perkhidmatan." },
    zh: { title: "Service Sarawak 政务门户", desc: "州政府官方服务门户，办理门牌税、营业牌照及电子市政。" },
  },
  {
    id: "payments",
    category: "portal",
    url: "https://paybills.sarawak.gov.my/",
    en: { title: "PayBills Sarawak (Assessment Tax)", desc: "Online assessment bill payment and e-receipt verification." },
    ms: { title: "PayBills Sarawak (Cukai Pintu)", desc: "Pembayaran bil taksiran dalam talian dan semakan resit." },
    zh: { title: "PayBills Sarawak (门牌税缴费)", desc: "在线缴纳门牌税账单及电子收据验证平台。" },
  },
  {
    id: "infobencana",
    category: "emergency",
    url: "https://infobencanajkmv2.jkm.gov.my/",
    en: { title: "JKM InfoBencana (Flood Relief)", desc: "Official JKM relief centres (PPS) and evacuee counts, including Sarawak." },
    ms: { title: "InfoBencana JKM (Pusat Pemindahan)", desc: "Portal rasmi pusat pemindahan sementara (PPS) dan statistik mangsa." },
    zh: { title: "福利局 InfoBencana (灾害疏散)", desc: "官方临时疏散中心 (PPS) 启用状态与灾民统计平台。" },
  },
];
