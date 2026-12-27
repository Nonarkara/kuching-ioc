# Greater Kuching Intelligent Operation Center (IOC)

> **Code playbook:** `BEST-PRACTICES.md` in this directory — 16 cross-project code rules every codebase follows. Read on first open.
>
> **Design law:** `docs/MSH-LAW.md` — MSH, Massacre Spatial Hallucination. Read before designing, building, or reviewing any interface here. **When you find SH, massacre.** The gate lives in `scripts/spatial/` and every spatial decision is recorded in `design/spatial-baseline.json` with a written reason.

Daniel Goh's municipal intelligence dashboard for Greater Kuching, Sarawak. Demo-grade civic software for one named secretary — every panel shows a live reading, a baked snapshot, or a sourced fallback. No placeholders, no theatre.

**Live:** https://kuching.nonarkara.org · **Repo:** Nonarkara/kuching-ioc · **Stack:** Node 20+ static + Leaflet 1.9.4 (2D) + CesiumJS 1.121 (3D, ArcGIS imagery, no Ion token).

---

## Modes of operation

| Mode | URL | Source |
|---|---|---|
| Static snapshot (production) | `kuching.nonarkara.org` | `public/` deployed to Cloudflare Pages |
| Live API (local) | `http://localhost:3000` | `node server.mjs` |
| Static preview | `http://localhost:9876` | `node build.mjs` then `npx serve public` |

Three-tier loader in `public/app.js → loadDashboardPayload()`:
1. `fetch /api/dashboard` — same-origin live server
2. `fetch ./api/dashboard.json` — baked snapshot (what Pages serves)
3. `buildFallbackDashboard()` — `public/data.js` constants + CORS APIs

**Add a field on the server → add it to `buildFallbackDashboard()` too**, or the panel silently skips on Pages when the snapshot is stale.

---

## Layout (map-first, 13 Dec 2026)

Desktop (>1040px) fills one viewport and the page does not scroll. Phones and tablets scroll.

```
HEADER  title · Brief & news · Tools · verdict verb + chips · headlines            (34px, one row)
┌ map column ────────────────────────────────────────────────┬ .situation-rail ┐
│ metric strip (6 KPIs)                                       │ flood action     │
│ MAP (takes the remaining height)                            │ gauges · wards   │
│ legend left · 3D city / Sarawak Assembly / Map layers right │ directives       │
│ .deep-tray: tab row only until a tab is opened              │                  │
└─────────────────────────────────────────────────────────────┴──────────────────┘
FOOTER  source heartbeat · disclaimer · KEYS · SHARE BRIEF                          (29px)
```

- `.col-now` (brief, insights, news) is closed by default on desktop; "Brief & news" opens it beside the map.
- Final layout rules live at the end of `public/reading.css`, not in `styles.css`.
- Large windows (2000px+): `--ui` at the end of `reading.css` enlarges the whole board in steps up to 2x. The two map
  surfaces are counter-zoomed to true scale, so pointer coordinates stay exact. Check 2560x1300 and 3345x1993 too.
- Phone: the map starts at ~77px; its controls dock under it.
- Open a tray pane from code with `el.dispatchEvent(new Event("tray:show", {bubbles:true}))`.

## Flood headline rule

`flood-action.mjs` (pure, replayable) decides the verb. Gauges, rain and the **main** river forecast can say
"Get ready". `worstCaseCms` is one ensemble member: it can keep the board at "Keep watching" and is always
shown under its own name. Never publish it as a peak. `tests/flood-action.test.mjs` replays two false alarms.

**River ladder** (`public/river-ladder.js`): each gauge is drawn on DID's own alert, warning and danger levels, with the gap
to the next one and the change since the reading published before it (`withPreviousReadings` in `hydro.mjs`, at most 6 h).
A kept or stale reading gets no bar and no name on the map. State news counts as local by headline only (`news-local.mjs`).

**Catchment Story** is the keystone computed view — click any gauge and one card states the chain: gauge → ground → exposed → next 72h → why → act → last time. Sits as a corner overlay inside the map, never a full-width bar.

---

## Renderers in `public/app.js` (~6800 lines, ~60 render/build fns)

| Renderer | Target | Reads from payload |
|---|---|---|
| `renderVerdict` / `renderInsights` | `#verdictStrip` / `.insights-bar` | `summary`, derived cross-domain insights |
| `renderMap` / `renderLayerToggle` / `renderUrbanLayerToggle` | `#mapCanvas` | `layers`, `infobanjir`, `airport`, `urbanGrowth` |
| `renderCatchmentStory` | `#catchmentStory` | `infobanjir.stations[].affectedEstimate,lastEvent` |
| `renderCesiumEntities` | `#map3d` | `jurisdictions`, `airport`, `infobanjir`, `state.ground` |
| `renderForecastRail` / `renderFloodForecast` | `#forecastRail` / `#floodForecast` (tray: outlook) | `forecast` |
| `renderGrowthStory` | `#growthStory` (tray: growth) | `urbanGrowth`, `alphaEarth` |
| `renderLocalityKpis` / `renderLocalitySummary` / `renderLocalityList` | `#localityExplorer` (tray: localities) | `localities` |
| `renderIntelPanel` / `renderGroundPulse` / `renderNewsIntake` / `renderNewsDigest` / `renderEconBand` / `renderTrendsBand` | tray: economy | `news`, `exchange`, `trends` |
| `renderSourceMatrix` / `renderSourceList` | `#sourceMatrix` / `#sourceList` (tray: sources) | `sources[]` |
| `renderResearch` | `#researchPanel` (tray: research) | `PIPELINE`/`DICTIONARY`/`RECIPES`/`OMISSIONS` + live `sources[]`, `climate` |
| `renderFloodAction` / `renderHydroGauges` / `renderFloodMatrix` | `.situation-rail` | `infobanjir` |
| `renderBriefStrip` / `renderOperations` / `renderPosture` | `.col-now` brief + rail | derived |
| `renderCitizenReports` / `renderOfficialPulse` / `renderMppCouncillors` | `.situation-rail` | `cityReports`, `govStats`, `councillors` |
| `renderAirportStats` / `renderEventsStack` / `renderTelemetryStrip` | rail + footer | `airport`, `events` |
| `renderBypassTracker` | intel | `bypass` |
| `renderWardBrief` / `wardProjectsHTML` | rail | `wards` (projects: link to MPP's tender page until a verified list exists) |
| `renderRuntimeMeta` / `renderScopeToggle` / `renderDimensionToggle` / `renderTextScaleToggle` | masthead | boot + state |

Helpers: `dataHealth()` in `public/data-health.js` (UI coverage check — not a flood model or agency freshness standard). `anchorHourIndex()` in `public/open-meteo-anchor.js` maps Open-Meteo's `current.time` (`:00`/`:30` on `/v1/forecast`, on the hour on `/v1/air-quality`) onto the always-hourly `hourly.time` series; all four weather/AQI loaders in `server.mjs` and `app.js` must use it, never `times.indexOf(current.time)`. `public/climate-validate.js` holds the shared window/continuity/observation-age rules — `windowComplete` needs an **exact** length because `slice(a,b).every()` is vacuously true on an empty slice and true on a short one. `completeClimateInBrowser()` in `app.js` finishes weather/AQI from the visitor's browser when the Pages bake could not reach Open-Meteo; it recomputes the four climate `metrics` cards and never touches `summary`/`operations` (the server weighs rivers, MET and haze; the browser builders do not), re-check payload identity after its `await`, and keep a bounded retry budget. Operator guide: `public/operator-guide.js` + `public/operator-guide.css` (native `<dialog>` with EN/BM/ZH instructions, opens via the "How to use" manual button; `?` opens the `#helpOverlay` keyboard shortcuts modal).

**Research tab** (tray: research) is the public blueprint — how a reading reaches the screen, a signal dictionary whose *limit* column is the point, "how to change it yourself" recipes, and what the board deliberately does not show. Authored prose lives in `public/research-data.js` (`PIPELINE`, `DICTIONARY`, `RECIPES`, `OMISSIONS`, `DICT_SOURCE_IDS`) in en/ms/zh; **never inline that content into `app.js`** and never hardcode a status there — `renderResearch()` reads status, age and tier from the live payload so a dictionary row cannot outlive the feed it describes. `tFill()` exists because `t()` has no interpolation; a visible `{placeholder}` means a missing key, not a silent gap. Its "Copy evidence record" button is the reproducibility answer to *a screenshot cannot be reproduced*: it copies asset version, snapshot build time, delivery mode, per-source status and observation times.

---

## Data sources (server.mjs ≈ 4400 lines, ~31 sources)

| Source | Role | CORS | TTL |
|---|---|---|---|
| Open-Meteo (forecast + air quality) | weather, AQI, PM | yes | live |
| OpenSky | KCH-area ADS-B | yes (rate-limited) | live |
| USGS | regional quakes | yes | 1h |
| NASA GIBS | satellite tiles | yes (image URLs) | daily |
| ExchangeRate API | MYR FX | yes | live |
| DID Sarawak iHYDRO | river gauges (15 MPP focus) | no | 15min |
| NASA FIRMS | fire hotspots | no | 30min |
| Google News / Trends RSS | press, trends | no | 15-30min |
| MBKS / MPP / DBKU sites | municipal scrape | no | 15min |
| MetMalaysia | warnings | no | 15min |
| DOSM + Sarawak CKAN | census / open stats | no | 6h |
| OSM Overpass | drainage/transit/land use | no | 6h |
| AQICN (APIMS) | ground AQI (token improves) | no | 15min |
| City Reporter Supabase | citizen reports (optional) | no | live |
| TimesFM | 14-day p10/p50/p90 forecast | local-only pipeline | by hand; last run 13 Jun 2026, so the board shows no outlook |
| AlphaEarth | satellite Δ 2017→latest | local-only pipeline | annual |

No-CORS sources exist on Pages only as baked JSON or `buildFallbackDashboard()` stubs. `public/api/` is committed and **must not** be gitignored.

Local-only pipelines (`scripts/forecast/.venv`, `scripts/alphaearth/.venv`, `scripts/alphaearth/raw/`) are gitignored — CI never runs them, only bakes their committed outputs.

---

## Map

- **Library**: Leaflet 1.9.4 (served from `public/vendor/`), bounds locked `[[1.15, 109.9], [1.85, 110.7]]`, zoom 10–18
- **Default view**: `[1.53, 110.35]` zoom 12
- **Base tiles**: Esri Satellite (default), Esri dark and light grey, OSM Street
- **Overlays**: 3 jurisdiction polygons, Sarawak River polyline, 10 local markers, hydro + airport + citizen-report markers
- **Urban layers** (toggleable): Land Use, Flood Risk, Drainage, Transit (GeoJSON in `public/api/layers/`)
- **3D**: CesiumJS 1.121, ArcGIS imagery — **no Cesium Ion token** required
- **Coordinate HUD**: hover shows lat/lng 6 d.p. bottom-left, click snaps (amber), COPY writes `"lat, lng"` to clipboard (green) — for field ops sharing via WhatsApp/Telegram
- **Catchment routing**: drainage layer active + gauge click → highlights upstream segments

### 3D buildings (Kota Padawan pilot)

- **Loader**: `public/buildings-3d.js` is loaded as an ES module after Cesium is ready; it adds a CustomDataSource to the existing viewer so operational markers stay intact on refresh.
- **Pilot data**: `public/data/buildings/padawan-pilot.geojson` + `manifest.json` + `world-manifest.json`. The pilot is a 1.2 km² rectangle around the MPP office (`bounds: south 1.4225 / west 110.3205 / north 1.4325 / east 110.3305`).
- **Source**: OpenStreetMap (way ids validated) + Overture Maps 2026-09-23.1 release, 4 vector tiles at z=14, supplemented via `scripts/arnis/supplement-overture.mjs`. Heights are Overture `height` when present, otherwise `min_height + 3m × levels`, otherwise a 6 m default — the source is recorded on every feature.
- **Minecraft world**: the Arnis v3.3.0 generator output is bundled as `data/buildings/kota-padawan-arnis.zip` and downloadable from the bottom bar. The world file is structurally checked (header, level.dat, region layout) but **not** game-play tested; the dashboard model is independent of the Minecraft blocks.
- **Limit**: the pilot covers 609 footprints. The secretary asked for the full Greater Kuching extent. The path to that is documented in §"3D coverage roadmap" below.

### 3D coverage roadmap (full Greater Kuching)

**15 October implementation:** the historical proposal below is superseded by
the regional extract and bounded loader described here. Do not build the proposed
984 km² single GeoJSON or treat cache age as source freshness.

- `scripts/arnis/bake-area.mjs` extracts the pinned Overture 2026-09-23.1 release
  through PMTiles range reads. Local dependencies are pinned in scripts/arnis;
  `npm ci --prefix scripts/arnis --ignore-scripts` then `node scripts/arnis/bake-area.mjs`.
- `public/data/buildings/greater-kuching/manifest.json` inventories 696 same-origin
  tiles over south1.14/west110.10/north1.75/east110.60, the union of the existing
  Padawan and Greater Kuching scope rectangles, **not an official council boundary**.
  307,684 distinct source building IDs; 310,878 polygon/part fragments. Few
  have a source height; see 24 December below. All tiles have source hashes, bounds and dates.
- `public/regional-buildings.js` uses native Cesium primitives sharing its depth
  buffer. It never clears operational entities. 4 concurrent requests, 25 visible
  tiles, 16MiB per-view input budget, 12,000 visible fragments, 12MiB/48-entry LRU.
  Pan end and viewport resize refresh geometry; stale results cannot render.
  Region/pilot toggles are mutually exclusive. 2D remains available on failure.
- DUN destination is based on the mapped Assembly footprint at110.34786/1.56173,
  OSM way1357531465. Its13 mapped parts replace the coarse parent; pyramidal roofs
  are drawn only with a valid tagged roof height. Roofs are schematic, heights
  source attributes or explicit estimates, not a surveyed architectural twin.
- The entire extract is ~181MB **on storage**, never one upfront download.
  Missing tiles and rejected geometry are recorded; this release has neither.
- `reading.css` owns final layout: Tools holds scope/language/manual/install;
  Map layers holds overlays and evidence; phone map comes before briefs/metrics.
  Do not infer final sizes from earlier styles.css rules or regex tests alone.

**24 December 2026: the whole city stands up.** Every way into 3D now opens it.

- `public/data/buildings/greater-kuching/city.bin` (3.1 MB, 10 bytes per footprint, layout in
  `scripts/arnis/bake-heights.py`) holds a box and a height for all 310,878 mapped pieces.
  `city.json` holds its hash, counts and licence. `public/city-overview.js` checks the hash, then draws it.
- Heights: 73 from the source, 220,873 estimated from Google Open Buildings 2.5D Temporal v1
  (2023, CC BY 4.0, already in the attribution line), 89,932 unknown. **Unknown stays flat; never give it a default.**
- Below 4 km the exact footprints replace the boxes, tile by tile. Phones skip flat pieces under 200 m2.
- `public/data/buildings/assembly.glb` is the State Assembly, written by `scripts/arnis/build-assembly.mjs`:
  footprint, bays and 83.39 m roof from OSM way 1357531465; arches, roof curve and mast from photographs.
  It is a drawing, not a survey, and the status line says so.
- Cesium caches models by `basePath`. Every model needs its own (`modelOptions`), or it comes back as another one.
- After re-baking the regional tiles, run `bake-heights.py`; the two files share record order.

**24 December 2026: hills, sharp ground, every base map in 3D.**

- `public/ground.js` reads `public/data/terrain/ground.bin` (1.4 MB, Copernicus DEM GLO-30, baked by
  `scripts/terrain/bake-ground.py`). 3D uses it as terrain at true scale; 2D shades relief from it. No file, flat maps.
- Heights are metres above mean sea level, and 3D treats sea level as 0. Anything placed in 3D goes through
  `state.ground.heightAt(lon, lat)` (`up()` in `renderCesiumEntities`), never a bare height, or it sinks into a hill.
- It is a surface model. Below 40 m trees and roofs are smoothed out. Never read a flood depth from it.
- `PEAKS` holds OpenStreetMap summits with their node ids. Add a hill only with its node.
- Terrain must keep the Web Mercator grid. On the geographic grid each patch needed several pictures and
  distant ground stayed blurred for minutes.
- Esri has no zoom 19 for about half the region: `?blankTile=false` turns its grey "not available" picture into a 404.
  Failed tiles retry four times, both Esri addresses are used, and `keepGroundSharp` repaints until all have come.
- Satellite, Street, Dark and Light work in both 2D and 3D (`setCesiumBase`).

**25 December 2026: the old shophouse rows.**

- `scripts/arnis/bake-heritage.py` cuts mapped rows into shop-width bays along nine streets that published
  sources name, and writes `public/data/buildings/heritage.json`. `public/heritage.js` draws them; "Old Bazaar" flies there.
- Mapped or measured: row outlines and heights. Drawn: shop divisions, fronts, colours. Say so wherever they are shown.
- A new street needs a source in the script's header. It is a choice by street, never "listed" or "heritage building".
- Colours are Sanzo Wada plate 246 from Palette, three walls and one roof. Add no fourth wall colour.
- The file holds record numbers of one Overture release. After re-baking the regional tiles, run `bake-heights.py`, then this.

**26 December 2026: roofs.** The owner asked for roof types and building shapes.

- `public/roofs.js` (pure) decides and builds every roof. A mapped `roofShape` wins (about 50 pieces). Otherwise the roof is
  drawn from outline and height: gable or hip for low buildings, one per wing on L/T/U outlines, a shallow gable on big low
  sheds, flat for tall ones, building parts, courtyards and ragged outlines. No roof rectangle may reach over 3 m past its walls. The known height stays the highest point.
- **No height, no roof.** Drawn roofs are labelled drawn: status line, tap note and "About this city model", in three languages
  (the Malay and Chinese wording awaits a native reader).
- Far view uses three box shapes (flat, gable, hip); phones keep flat boxes there for draw calls.
- Cesium stops rendering altogether on a triangle with no area or a zero normal. Node tests cannot see that: look at 3D in a
  real browser after changing geometry.

**26 December 2026: flood what-if.** The owner asked for a rain, tide and river simulation on the terrain.

- `public/flood-model.js` (pure): local inertial shallow water (Bates et al. 2010, damped per de Almeida et al. 2012) on
  a 3 arc-second grid, rain on every cell, mapped waterways cut in by assumed depths, the sea held at a drawn tide, the
  barrage as a one-way outlet. `flood-worker.js` runs it; `flood-view.js` draws it in 2D and 3D. About a minute for 24 h.
- It is a scenario. It never touches the verdict, and **no depth in metres is shown**: the terrain is a surface model.
- Tide heights, river flows, channel depths, roughness, soak-away (4 mm/h) and barrage opening are assumed, not surveyed.
  Drains smaller than the mapped ones and pumps are absent.
- Checked 26 Dec against places reported flooded 1–2 Jan 2026: 200 mm reaches Batu Kawa, Taman Malihah, Sg Maong, Desa
  Wira, Matang Jaya and not Stapok; it also reaches about half of lowland spots. That is weak skill, not a calibration.
- DeltaDTM v1.1 (CC BY 4.0, tile N01E110) was tried on 26 Dec and **not adopted**: averaged over each cell it reached
  5 of the 6 reported places at 200 mm but ranked them lower among lowland spots (0.55-0.61 against 0.67-0.71; 0.5 is
  chance), and reached none at 100 mm. Six places cannot settle it. A mapped flood extent at a flood peak, or DID records with
  coordinates, is what would. The tile is in `tmp/dtm/`, not in git.
- Radar flood maps (Copernicus GFM, `tmp/flood-maps/`) were checked on 27 Dec and **cannot test the model**. Passes over
  Kuching: 26 Jan 2025 (before the peak), 28 Dec 2025 (before) and 9 Jan 2026 (a week after), with under 1 ha marked flooded
  in each. The radar can judge only about 23% of ground below 10 m. Do not read its blank map as "no flood".
- The barrage must stay a wall plus a one-way gate. As a mere drain, the river above it followed the sea.
- Count the flood as the rise above an ordinary morning; never hide a cell because it started wet.
- Keep the damping: without it deep water sloshes cell to cell and invents floods before any rain.

**Historical proposal, retained for rationale:**

Greater Kuching bounds: south 1.30 / west 110.10 / north 1.75 / east 110.60 — about 2,750 km² of bounding rectangle (~1,415 km² of council area). One pre-baked GeoJSON of every building in that rectangle is too large to ship: Overture z=14 alone would be ~570 tiles, ~50-200 MB. The on-demand loader is the right architecture.

**Planned architecture (next pass):**

1. `public/buildings-3d.js` keeps the Cesium CustomDataSource pattern but **loads tiles by visible camera rectangle** instead of a single GeoJSON. Watch `viewer.camera.changed`, compute the visible bbox at the current zoom, and fetch only the Overture vector tiles that intersect it.
2. Tiles are cached in a `Map<zxy, { features, fetchedAt }>`. The 3D `World` primitive reuses cached features; a 24 h `freshness` is shown in the bottom-bar buildings status line.
3. A pre-baked `padawan-mpp.geojson` covers the secretary's jurisdiction (984 km²) at z=13 so the most-asked-for extent is in the first request, no network wait.
4. `scripts/arnis/supplement-overture.mjs` is generalised to `scripts/arnis/bake-area.mjs` taking a bbox + zoom; the manifest records total area, feature count by source, and the release hash.
5. Tests: `tests/buildings-3d.test.mjs` (already present) grows to cover the on-demand loader — bbox → tile math, cache eviction, freshness, and the failure path when the Overture CDN is offline.

**Do not** ship a single 50 MB buildings file as the answer; that re-introduces the "deploy on every urban change" cost that the Overture pipeline was designed to avoid.

---

## Design system

| Token | Value |
|---|---|
| Background (light default) | `#f6f5f2` warm paper |
| Background (dark muted) | `#0e1319` deep slate |
| Accent (light default) | `#1f4e79` civic navy — passes 4.5:1 AA |
| Accent (dark) | `#00f3ff` cyan / steel blue |
| Severity | red `#d00036` · amber `#e67700` · green `#00875a` · cyan `#00f3ff` |
| `--font-sans` / `--font-mono` | `"Helvetica Neue", Helvetica, Arial, "Noto Sans SC", "PingFang SC", "Microsoft YaHei"` |
| `--font-display` | `Georgia, "Times New Roman", "Noto Serif SC", "Songti SC", serif` |
| Min text size | 8px (was 7px — fails AA on light cards) |
| Min tap target (≤720px) | 44px |
| Corners | 0 — control room, not SaaS |
| Glow | key values get `text-shadow: 0 0 5px var(--cyan-glow)` |

The Lopburi pass (Sep 2026) replaced JetBrains Mono + Manrope with Helvetica + Georgia. The map and clear action text lead; chrome is quiet.

### Content rules

- Every number has a source — no made-up statistics
- Fallbacks realistic Kuching conditions, not invented drama
- News is real headlines from real publications
- Directives are verbs — "Sweep Penrissen drains" not "consider drainage"
- Three languages: EN / Bahasa Malaysia / Mandarin (`lang` attr on `<html>`, content lives in `data.js → TRANSLATIONS`)
- Partner logos always visible: PMUA, depa, Axiom, ReTL, Smart City Thailand, ASCN

### Hard rules — never do

- Add a left sidebar (killed for map dominance)
- Use placeholder text
- Use Tailwind default blue `#3B82F6`
- Round corners on panels or cards
- Make the map smaller
- Break the 3-tier loader
- Gitignore `public/api/`
- Ship the word "Loading" — use skeleton shimmer instead
- Render an illustrative constant as if it were a measured signal — add `*_ILLUSTRATIVE` flag and badge

---

## Where to edit

| You need to… | Edit |
|---|---|
| Add a data source | `server.mjs` (loader + `buildDashboard`) **and** `app.js` (`buildFallbackDashboard`) |
| Add a map layer | `server.mjs` Overpass query + `data.js` URBAN_LAYERS + `app.js` `renderUrbanLayerToggle` + `build.mjs` layer fetch |
| Add a KPI / directive | `server.mjs` `buildMetricCards` / `buildOperations` + `app.js` fallback builders |
| Change layout | `public/index.template.html` **never** `index.html` (it's generated) + `public/styles.css` |
| Add a locale string | `data.js` `TRANSLATIONS` (en/ms/zh keys must match) |
| Add a partner logo | `public/assets/` + `index.template.html` `partner-row` + `data.js` `SITE.partners` |
| Fix an empty panel on Pages | `app.js` `buildFallbackDashboard` — add the missing field |

---

## Deploy — cpdt

```bash
node build.mjs              # boots :9876, writes public/api/{dashboard,layers/*}.json
git add public/
git commit -m "..."
git push                     # .github/workflows/cloudflare-pages.yml → wrangler
```

Optional env (unset → documented fallback, never a crash): `AQICN_TOKEN`, `FIRMS_MAP_KEY`, `CITY_REPORTER_SUPABASE_URL`, `CITY_REPORTER_SUPABASE_KEY`, `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `GCP_PROJECT_ID`, `PADAWAN_ZONING_KML_URL`, `PAGES_PUBLIC_URL`, `LIVE_IOC_URL`. Secrets live in GitHub repo settings, never in source. Do not bake `FIRMS_MAP_KEY` into `public/api/`.

Local nightly refresh (TimesFM, AlphaEarth) runs by hand on one M5 Max, never CI. Runbook in `tasks/todo.md`; the Studio
checkout has no Python environments yet (`context.md`, "Home on the Mac Studio").

---

## People & place

- **Daniel Goh** — Secretary of Padawan Municipal Council. The primary user. MPP's staff directory lists him as Ir. Ts. Goh Thiam Ho; same person, confirmed by Dr Non on 24 Dec 2026.
- **Dr Non (Arkaraprasertkul)** — Creator. Anthropologist-architect at Thailand's depa.
- **Greater Kuching**: DBKU (369 km²) + MBKS (62 km²) + MPP (984 km²) = ~1,415 km², ~800k pop
- **Airport**: KCH / WBGG at `[1.4847, 110.347]`
- **River**: Sarawak divides North (DBKU) from South (MBKS); MPP wraps south and west
- **Focus**: MPP — the growth ring where the metro story changes

---

## See also

- `README.md` — public landing, ethical-use paragraph, fork guidance
- `context.md` — deployment cheat-sheet (URL, dev/build commands, env table)
- `docs/MSH-LAW.md` — **the owner's design law.** Verbatim; do not rewrite the body
- `design/spatial-baseline.json` — every measured spatial decision + the reason it exists
- `scripts/spatial/` — the spatial gate. `--report` to look, no baseline to enforce
- `tasks/lessons.md` — corrections log, read first each session
- `tasks/todo.md` — current work + shipped milestones (rolling)
- `ADMIN-AUDIT.md` — 25 Sep 2026 operator audit, scope + residual limits

<!-- non-slop:start -->
## Design quality: Non-Slop
@.non-slop/AGENTS.md
@STYLE.md
Before any UI, page, dashboard, deck or visual work, read `.non-slop/AGENTS.md` and follow it.
`STYLE.md` lists this repo's deliberate choices: it wins over every generic rule, and nothing listed there is stripped.
Check with `node .non-slop/bin/non-slop.mjs scan .` (and `render <url>` when Playwright is installed). A different agent or person reviews; never self-review.
<!-- non-slop:end -->
