# TODO — Greater Kuching IOC (updated 2026-06-14)

IOC 2.0, 2.1, and 2.2 are SHIPPED. Latest commit: a6b3136.

## ✅ COMPLETED — IOC 2.0 (2026-06-02)

### Pipelines (foundation models)
- [x] TimesFM venv + install (`scripts/forecast/.venv`, py3.11)
- [x] AlphaEarth venv + install (`scripts/alphaearth/.venv`, py3.11)
- [x] `forecast_runner.py` — 4 basin series (river discharge, rainfall, AQI, PM2.5), p10/p50/p90, 7-day
- [x] `public/api/forecast.json` generated (all 4 series live)
- [x] `fetch_embeddings_gcs.py` — GCS-native, bypasses EE registration wall entirely
- [x] `compute_change.py` — WGS84 bounds, amber→red L2 ramp
- [x] `public/data/alphaearth/growth-padawan-2017-2024.png` + sidecar generated

### Server
- [x] `loadForecast()` — reads static forecast.json, exposes payload.forecast
- [x] `loadAlphaEarth()` — reads sidecar JSON, exposes payload.alphaEarth
- [x] `loadStationRainfall()` — per-station rainfall via Open-Meteo at each hydro-station coord
- [x] Infobanjir stations enriched with rainfallPastMm/Today/Tomorrow
- [x] DOSM district granularity in `loadGovStats()` — Kuching 625k, Samarahan 135k, Serian 87k
- [x] `govStats.districts[]` in payload
- [x] Forecast-driven directives in `buildOperations`

### Client
- [x] `renderForecastRail()` — 4-card sparkline rail with p10–p90 band + TIMESFM badge
- [x] i18n: forecast labels in EN/BM/ZH, `setLang()` re-renders rail
- [x] `forecastBand()` — SVG with history → forecast transition at "now" divider
- [x] `toggleAlphaEarthOverlay()` — Leaflet imageOverlay, correct WGS84 bounds
- [x] Growth 2017→24 toggle in URBAN_LAYERS (type="image")
- [x] DOSM district chips in `renderOfficialPulse()`
- [x] `buildFallbackDashboard()` stubs for forecast/alphaEarth/districts
- [x] Audit pass: null-safety, NaN guard, stuck-toggle fix

## ✅ COMPLETED — IOC 2.1 (2026-06-14)

### TimesFM flood pipeline
- [x] `forecast_runner.py` rewritten — 14-day horizon, 6 hydro stations
      (batu-kitang, buntal, siniawan, kpg-git, maong, bedup)
- [x] Per-station Open-Meteo archive rainfall at each station's lat/lon
- [x] AMC 14-day accumulation: tropical thresholds (I <100mm, II 100–200mm, III >200mm/14d)
- [x] Flood load index: 0.60×AMC + 0.40×p90_rain → normal/watch/alert/warning
- [x] `forecast.json` now carries 10 series (4 basin + 6 station) + `stations{}` + `basin_amc{}`

### AlphaEarth impervious surface
- [x] `compute_impervious.py` — cosine-similarity to urban vs forest reference pixels
- [x] `impervious-2024.png` (RGBA, transparent→amber→red) + `impervious.json`
- [x] 4 zones: maong 45%, batu-kawa 43%, padawan-core 41%, kota-padawan 36%
- [x] Drainage stress flag: impervious_fraction >0.50 + elevated risk → "high"

### Server
- [x] `loadImperviousData()` — reads impervious.json with 1h cache
- [x] `buildFloodRiskMatrix(forecast, imperviousData)` — per-station risk rows
- [x] `loadForecast()` — passthrough for new `stations{}` + `basin_amc{}` fields
- [x] `buildDashboard()` — adds `floodMatrix` to payload
- [x] `buildOperations()` — AMC Class III directive, per-station alert/warning directives,
      AlphaEarth drainage stress directive

### Client
- [x] `renderFloodMatrix(payload)` — AMC basin badge, 6-row station table,
      6h/24h/72h band cells (NRM/WTCH/ALRT/WARN), impervious %, AMC class, stress icon
- [x] `buildFallbackDashboard()` stub for `floodMatrix` and updated `forecast`
- [x] i18n: `floodMatrix` key (EN/BM/ZH), `forecastSub` updated to "14-day"
- [x] `#floodMatrix` div in index.template.html (→ index.html via build.mjs)
- [x] Flood matrix CSS (styles.css): `.fm-amc`, `.fm-header`, `.fm-row`, `.fm-band` etc.
- [x] `board-grid min-height: 480px; flex: 1 0 480px` — map-dominance fix
      (was collapsing to 0–136px on viewports <1440×1080 due to lower sections stealing flex space)

## ✅ COMPLETED — IOC 2.2 (2026-06-14)

### City Reporter integration
- [x] `buildCityReportsDemoData()` — 6 realistic Kuching complaints (flooding, drain, road, dumping, light, pipe)
      across Jalan Penrissen, Kota Padawan, Batu Kawa, Siburan, Jalan Matang, Petra Jaya
- [x] `loadCityReports()` — queries City Reporter Supabase with lat/lon Kuching bbox filter;
      falls back to demo data when env vars absent or 0 results
- [x] `cityReports` added to `buildDashboard()` Promise.all and return object
- [x] `cityReports` stub in `buildFallbackDashboard()` (3-tier safety)
- [x] `renderCitizenReports(payload)` — DEMO/LIVE badge, open/resolved counts,
      5-row compact list with left urgency bar (red=high, amber=medium, green=resolved),
      problem type, location, ticket number, relative timestamp
- [x] `renderCitizenReports()` called in main render dispatch
- [x] Citizen report markers on Leaflet map — circleMarker colored by urgency,
      bindTooltip with problem type, urgency, status, ticket number
- [x] `#citizenReports` div + section label in index.template.html (situation rail, after DIRECTIVES)
- [x] CSS: `.citizen-reports`, `.cr-summary`, `.cr-row`, `.cr-urgency-bar`, `.cr-body`, `.cr-status`, etc.
- [x] i18n: `citizenReports` key in EN/BM/ZH
- [x] Env vars for live mode: `CITY_REPORTER_SUPABASE_URL` + `CITY_REPORTER_SUPABASE_KEY`
      (when Kuching City Reporter deployment exists, set these to go live)

## 🔲 DEFERRED (next increment)
- [ ] Add `impervious-2024.png` as second AlphaEarth Leaflet image overlay toggle
      (currently used in JSON for flood matrix only, not as map layer)
- [ ] Multi-year AlphaEarth progression (2017→2020→2024 animation / time-slider)
- [ ] JPS Infobanjir rainfall HTML scrape (replaced by Open-Meteo per-station for now)
- [ ] Replace MBKS/MPP/DBKU HTML scrapes with proper APIs when available
- [ ] Sentinel-1 SAR flood extent (when available from PLANMalaysia/LGMS)
- [ ] Redis persistent cache (survive server restarts)
- [ ] Register the Earth Engine project in the EE web console for future EE-native workflows
- [ ] Delete orphaned refactor files: `geo.mjs`, `api-client.mjs`, `constants.mjs`
      (other agent's abandoned modular refactor, never imported by server.mjs)

## NIGHTLY RUNBOOK

```bash
# Refresh TimesFM forecast (nightly, local M5 Max):
cd /Volumes/Data/Projects/Studio-Operations/Kuching   # venv not built here yet: see context.md
scripts/forecast/.venv/bin/python scripts/forecast/forecast_runner.py
node build.mjs
git add public/api/forecast.json public/api/dashboard.json public/api/build-manifest.json
git commit -m "data: refresh forecast $(date +%Y-%m-%d)" && git push

# Refresh AlphaEarth change ring (annual):
export GOOGLE_APPLICATION_CREDENTIALS=~/.config/gcloud/application_default_credentials.json
export GS_USER_PROJECT=airdnd-488809
scripts/alphaearth/.venv/bin/python scripts/alphaearth/fetch_embeddings_gcs.py \
  --aoi kuching_padawan --years 2025 --user-project airdnd-488809
scripts/alphaearth/.venv/bin/python scripts/alphaearth/compute_change.py \
  --year-a scripts/alphaearth/raw/alphaearth-kuching_padawan-2017.tif \
  --year-b scripts/alphaearth/raw/alphaearth-kuching_padawan-2025.tif \
  --out public/data/alphaearth/growth-padawan-2017-2025.png
# Also refresh impervious surface:
scripts/alphaearth/.venv/bin/python scripts/alphaearth/compute_impervious.py
node build.mjs
git add public/data/alphaearth/ public/api/ && git commit -m "data: AlphaEarth 2025 refresh" && git push
```

## ✅ COMPLETED — FloodDash-grade hydro (2026-07-21)

- [x] Replace dead JPS Infobanjir SWK scrape with DID Sarawak iHYDRO (live map markers)
- [x] Official DID thresholds (fixes false tropical alerts from old hand-coded levels)
- [x] FloodDash action card: ALL CLEAR / STAY INFORMED / PREPARE / ACT NOW
- [x] Reality check (news vs gauges), shelters/PPS, hotlines
- [x] Multi-point GloFAS (Kuching + Batu Kitang + Batu Kawa)
- [x] Padawan-focus gauge panel + map fly-to

## ✅ COMPLETED — Retire Fly.io (2026-07-21)
- [x] Cloudflare Pages sole production host (kuching.nonarkara.org)
- [x] Remove fly.toml / Dockerfile / .dockerignore
- [x] Point site-build defaults at kuching.nonarkara.org

## ✅ COMPLETED — Ward-tension honesty (2026-07-21)
- [x] WARD_TENSION marked ILLUSTRATIVE in data.js with explicit badge
  in renderWardBrief so operator never mistakes hand-curated value for
  measured signal
- [x] Removed hard-coded "Public Tension Critical: Ward I (Batu Kawa)
  · 92/100" item from buildOperations — the "92/100" came from the
  fake WARD_TENSION map; the operation claimed "public sentiment
  telemetry" that does not exist. Deletion > soft-label.

## IOC 3.0 — Command Brief redesign (2026-08-25)

Direction approved by Dr Non: keep Console register (dark HUD), restructure into a
strict decision hierarchy for urban-management users, add computed views that
tell what the data already knows.

Five zones, each headed by the question it answers:
1. DO I NEED TO ACT? — verdict strip (NEW) + delta + decision metrics + brief strip
2. WHAT'S COMING? — rain→river cascade (NEW) + 14-day rail + river flow forecast
3. WHERE, AND WHO'S EXPOSED? — map (unchanged) + rail; ward risk matrix (NEW) joins
   gauge bands × locality property counts × councillor contacts via pointInRing
4. WHAT ARE PEOPLE SAYING? — ground pulse / news lanes / citizen reports framing
5. IS THE CITY OUTRUNNING ITS DRAINS? — growth story (NEW): AlphaEarth Δ +
   impervious-by-zone (each zone maps to its gauge) + locality totals

- [x] index.template.html + index.html — zone restructure, all ids preserved
- [x] styles.css — zone heads, verdict, cascade, ward-risk, growth styles
- [x] app.js — renderVerdict / renderCascade / renderWardRisk / renderGrowthStory,
      curated metric order, re-render ward risk after wardFeatures load
- [x] i18n keys for zone heads (en/ms/zh)
- [x] Local verify → CDPT — live at d8b5c70, all 5 zones + 4 computed views verified in production

## IOC 3.1 — learned from the Phuket dashboard (2026-09-01)

Studied `phuket/dashboard` (Next.js 16, ~453 TS files) — Dr Non's most mature board —
via three parallel Explore agents (IA / data honesty / visual system).

**The lesson that mattered**, from `docs/SLOPE-STORY.md`: Phuket had built powerful but
*disconnected* layers — terrain, hillshade, blackspots, AlphaEarth, TimesFM — each a
toggle. "A judge clicking around saw materials, not an argument." The fix was one
card, `CorridorRiskReveal.tsx`, that fires on map click and states the chain plainly:
slope → toll → tonight → why → act. Kuching had exactly the same disease.

- [x] **The Catchment Story** — Kuching's equivalent keystone. Click any gauge:
      gauge → ground → exposed → next 72h → why → act → last time.
      Joins JPS telemetry + AlphaEarth impervious + TimesFM catchment forecast +
      MPP locality register + ward roster (point-in-polygon → councillor phone).
      Surfaces `affectedEstimate` and `lastEvent` — 15 stations carried them and the
      client rendered them NOWHERE (0 references before this change).
      Degrades honestly: 3/35 gauges carry the full six-source join; the rest say so
      and the source line shrinks to what actually contributed.
- [x] **Skeleton shimmer** — Phuket rule: never ship the word "Loading". Replaced
      "Synchronising…", "Scanning sectors…", "Waiting for payload…".
- [x] Card is a corner overlay INSIDE the map, never a bar cutting across it
      (Phuket's explicit anti-regression rule).
- [x] Esc / ✕ / scope-change close it; the 60s refresh keeps an open card live.

Deliberately NOT copied: Phuket uses Inter (violates workspace §11.11 banned fonts);
Kuching's JetBrains Mono + Manrope is already more compliant. framer-motion is a dead
dependency there — no imports anywhere in src.

## IOC 3.1.1 — polish pass "until perfect" (2026-09-03)

Measured, not guessed — probes at 1440×900 and 375×812 on a fresh asset stamp.
- [x] Rail regression (mine, from the 100vh fix): ~3,600px of Zone 3 clipped behind
      `.panel { overflow: hidden }`. Rail now scrolls inside the board row beside the
      map (Phuket operations-panel pattern); board fills the viewport when reached.
- [x] Tier-1 `/api/dashboard` probe 404'd every 60s on Pages — gated by `boardModeFromBoot()`.
- [x] Type floor: 46 rules at 7/7.5px → 8px. Zero text under 8px on the page.
- [x] Light `--cyan` #0077b6 → #005f94: `.metric-label` contrast 3.69 → 5.18.
- [x] Phone tap targets: 64 controls under 44px → 0 (map canvas markers excluded by design).
- [x] Print stylesheet covers the five zones; overlays and decorative subtitles don't print.
- [x] Ward-risk rows keyboard-operable (Enter/Space); story dialog focuses ✕ and returns
      focus to the map on close; story labels + kicker in EN/BM/ZH, re-render on lang switch.
- [x] Retired `renderFocusToggle` no-op and its two call sites.
- [ ] Not touched: ipapi.co 401 in the shared visitor tracker (external, fire-and-forget).

## ✅ COMPLETED — Lopburi grid + reading-surface session (2026-09-22/23)

Six commits, 3121f9a → bacd40e, all deployed to Cloudflare Pages by CI:
- [x] `a34df3d` (09-08) Board reads like Lopburi: map-first war room, quieter chrome.
- [x] `3121f9a` Align IOC layout to shared grid
- [x] `60f86a4` Flood water paths explorable
- [x] `04a758f` Focus the operational reading surface
- [x] `240be93` Retain compact rail in Pages build
- [x] `6e2ab04` Clarify water watch and reading scale
- [x] `bacd40e` (09-23, 00:52 MYT) Restore readable phone command view — Dr Non's field
      preview showed a fragmented masthead and one-word-wide verdict at ≤720px; fixed
      with explicit phone rows (masthead single-column, controls 2-up grid, verdict
      single-column, 44px toggles) in styles.css.
- [x] CDPT verified live (2026-09-23): boot payload on kuching.nonarkara.org carries
      assetVersion `bacd40e00d9...`; live styles.css contains the phone-layout rules.
      Commit+push+deploy+live-test all green — session closed.

## ✅ COMPLETED — Research-driven improvements (2026-10-15)

- [x] `b499991` Auto-retry transient manifest/tile failures + activation busy guard +
      sticky error state in 2D. 4 new tests. 63/63 → 74/74 after Codex's bc30c11 audit.
- [x] GLOFAS ensemble band (`river_discharge_min/max/mean`) on the existing 10-day
      flood forecast. The 3-point coverage expanded to 6 reaches on the Sarawak River
      basin: Kuching (primary), Batu Kitang, Batu Kawa, Sg. Maong, Jln Astana,
      and the upper-basin Kpg. Git canary. New SVG sparkline draws the band as a
      faint fill under the deterministic line, with a today-marker.
- [x] Wide-band warning: any reach whose day-1 ensemble spread exceeds 50 m³/s
      flips to amber on the reaches rail. Confirms the user's "loading timeout
      recovered on retry" feedback is now automatic on both the manifest and the
      tile fetch.
- [x] Tests: `GloFAS flood forecast carries the ensemble band across the Sarawak
      River basin` + `flood sparkline data shape supports an honest ensemble band`.
      Full suite still green.

## 🔭 BACKLOG — research findings, queued for next rounds

### A. New data sources confirmed available (free, CORS-friendly, real Sarawak)
- [ ] **BAS.MY Kuching live buses** — `https://api.data.gov.my/gtfs-realtime/vehicle-position/mybas-kuching`
  returns GTFS-RT protobuf updated every 30s. Decoding is small (gtfs-realtime-bindings npm).
  Wire as moving markers on the 2D map and a follow-camera view in 3D. This is the
  single most "impressive" thing missing from the digital twin — a live city in motion.
- [ ] **Biaramas Express GTFS static** — 13 bus routes in Kuching (Q01–Q16 plus
  City Public Link S19 cross-border to Tebedu). 50+ named stops. Wire as the route
  polylines under the bus markers, so the chief can see the network, not just dots.
- [ ] **DID Sarawak rainfall station catalog** — `data.sarawak.gov.my` publishes
  347 rainfall stations and 153 water level stations (Kuching division alone has
  15+). Currently we read 15 live iHYDRO stations. The static catalog gives
  documented coverage of every station in the basin, not just the live ones, with
  lat/lon we can drop on the map as a layered rainfall / water-level grid.
- [ ] **APIMS Sarawak expansion** — add Sibu, Bintulu, Miri, Limbang, ILP Miri
  ground stations (currently 2: Kuching + Samarahan). Lets the haze story read
  Sarawak-wide, not just Kuching.
- [ ] **Sentinel-5P atmospheric composition** — NO2, SO2, CO, AOD (aerosol
  optical depth = the satellite's direct view of haze). Free, CORS via NASA GIBS
  tiles. Would add a 7-day satellite haze track overlay alongside the FIRMS fires.
- [ ] **Open-Meteo Marine** (already have) — add wave height/period as a coastal
  panel for the Bako/Santubong/Muara Tebas littoral.

### B. 3D city / digital twin — make it impressive
- [ ] **Terrain DEM** — SRTM 30m via Open-Meteo Elevation API; the current 3D
  sits on a flat ellipsoid. Real terrain behind the 307,684 buildings makes
  flood story spatially honest (Sg. Sarawak actually goes downhill).
- [ ] **3D road network** — render the OSM `roads` GeoJSON as 3D polylines on
  the existing ellipsoid, with the main arterials (Jln Kuching-Serian, Jln
  Penrissen, Jln Batu Kawa) at a wider stroke.
- [ ] **Time-of-day sun** — Cesium clock-driven sun position. The map at dawn
  vs midnight tells a different story; secretary can use this to brief
  community groups.
- [ ] **Live buses in 3D** — once BAS.MY is wired, project the bus markers
  into the 3D camera so a flythrough shows a moving city.
- [ ] **Haze layer in 3D** — translucent AQI band tinted amber/red over the
  affected footprint. Today the haze story lives in a panel; in 3D it lives
  in space.

### C. Visualization upgrades (no new data)
- [ ] **Haze wind trajectory animation** — `computeAirPath()` already exists;
  add a moving arrow overlay on the regional fires layer so the direction
  of arrival is visually obvious.
- [ ] **AQI heatmap** — current renderHazeSource shows one number. Plot the
  multi-station APIMS as a heatmap overlay with cell counts per AQI band.
- [ ] **Catchment drainage flow arrows** — the OSM drainage layer is a static
  network; arrows on the segments at gauge time show where the water actually
  goes. Useful for the chief briefing the public during a flood event.
- [ ] **Cumulative rainfall last 24h** — sum the iHYDRO / Open-Meteo hourly
  rainfall into a single number with a colored bar (0–10mm green, 10–30 yellow,
  30+ amber). Already in the data; not surfaced.
