# Lessons · Greater Kuching IOC (kuching.nonarkara.org)

Corrections log. Updated after every mistake. **Read at the start of every session.**
Per §13: the same mistake never happens twice.

---

## 2026-05-26 · Bootstrap: §13 adopted

- **What went wrong:** n/a — first entry
- **Correct behaviour:** Log every correction here. Read before each session.
- **How to recognise:** Any time you repeat a fix you've already made.

---

## 2026-05-26 · Never break the 3-tier data loader

- **What went wrong:** n/a — reminder
- **Correct behaviour:** Data always flows: (1) fetch("/api/dashboard") → live server; (2) fetch("./api/dashboard.json") → static snapshot; (3) buildFallbackDashboard() → data.js constants. All three tiers must remain functional. Breaking tier 1 is OK if tier 2 works. Breaking all three = dashboard dark.
- **How to recognise:** Dashboard shows "Loading..." indefinitely = tier 3 (data.js) is broken.

---

## 2026-05-26 · public/api/ must NOT be in .gitignore

- **What went wrong:** n/a — reminder
- **Correct behaviour:** `public/api/*.json` are the baked static snapshot files. They MUST be committed. If they're in .gitignore, the Cloudflare Pages static deploy serves empty data.
- **How to recognise:** kuching.nonarkara.org shows stale/empty data after deploy = check .gitignore.

---

## 2026-05-26 · Static build command is npm run build:static, not npm run build

- **What went wrong:** n/a — reminder
- **Correct behaviour:** `npm run build:static` runs `node build.mjs` which boots an ephemeral server on :9876, fetches all API data, and writes JSON to `public/api/`. Use this for Cloudflare Pages. `npm run build` may not exist.
- **How to recognise:** `public/api/*.json` empty after running `npm run build`.

---

<!-- FORMAT for future entries:
## YYYY-MM-DD · [short title of the mistake]
- **What went wrong:** ...
- **Correct behaviour:** ...
- **How to recognise this pattern:** ...
-->

## 2026-05-28 · build.mjs regenerates index.html from index.template.html

- **What went wrong:** Edited `public/index.html` directly (added #cctvGrid / #forecastRail); `node build.mjs` overwrote it from `public/index.template.html`, silently reverting the edits.
- **Correct behaviour:** `public/index.html` is GENERATED. Always edit `public/index.template.html`. The build (`site-build.mjs renderIndexHtml`) reads the template, stamps the asset version, writes index.html.
- **How to recognise:** An HTML element you added is missing after running build, or grep finds it in index.html but it vanishes post-build.

## 2026-05-28 · Open-Meteo 429s + past_days precip truncation (TimesFM ingestion)

- **What went wrong:** Forecast runner hit `429 Too Many Requests` on burst calls; `/v1/forecast?past_days=92&daily=precipitation_sum` returned only 20 daily points.
- **Correct behaviour:** Backoff + stagger between Open-Meteo calls. For long daily history use `archive-api.open-meteo.com/v1/archive` with explicit start/end dates (lags ~5d) instead of the forecast endpoint's `past_days`.
- **How to recognise:** "skip <metric>: only N points (<24)" or 429 in forecast_runner output.

## 2026-05-28 · "Thai FM" = TimesFM; foundation-model jobs are local-only, never CI

- **What went wrong:** n/a — clarification. Dr Non's "Thai FM" meant Google **TimesFM**.
- **Correct behaviour:** TimesFM (2GB model, CPU/GPU) and AlphaEarth (Earth Engine auth) run LOCALLY on the M5 Max and commit static artifacts (`public/api/forecast.json`, `public/data/alphaearth/*`). GitHub CI only bakes the committed artifacts into dashboard.json — it must never try to regenerate them. Keep `scripts/*/.venv` gitignored.
- **How to recognise:** CI failing on a missing python/timesfm/earthengine dependency = something tried to run a model in CI.

## 2026-06-02 · Earth Engine project registration blocks GCS access — bypass via parquet index

- **What went wrong:** The Earth Engine project exists and the EE API is enabled, but registration (accept ToS in the web console) was needed. Can't register programmatically.
- **Correct behaviour:** Use the AlphaEarth public GCS bucket `gs://alphaearth_foundations` directly. Download `aef_index.parquet` (66MB), find the UTM tile via bbox intersection, range-read with rasterio /vsigs/ + ADC + requester-pays billing on a billing-linked project. No EE needed.
- **How to recognise:** `EEException: Project X is not registered to use Earth Engine` during `ee.Initialize()`. Fall back to GCS immediately.

## 2026-06-02 · AlphaEarth COG — 64-band full read times out; chunk by 8 bands; rasterio UTM bounds need reprojection

- **What went wrong:** `src.read(window=win)` on the full 64-band COG fails with RasterioIOError (HTTP timeout). Also `rasterio.windows.from_bounds` raises WindowError with inverted-Y transform. Also sidecar bounds were in UTM not WGS84 — Leaflet imageOverlay would have placed raster at wrong position.
- **Correct behaviour:** Read in chunks of 8 bands (`range(1, 65, 8)`), concatenate with numpy. Compute pixel window via inverse affine instead of `from_bounds`. Reproject bounds via `rasterio.warp.transform_bounds(src.crs, "EPSG:4326", ...)` before writing sidecar JSON.
- **How to recognise:** `RasterioIOError: Read failed` on a COG = try band chunking. WindowError on `from_bounds` = affine direction mismatch, use `~src.transform` directly.

## 2026-06-14 · Other agent's Codex Incident — detect by line-count collapse

- **What went wrong:** A Gemini agent attempted a modular refactor of server.mjs, gutting it from 3430 → 462 lines. The orphaned files (geo.mjs, api-client.mjs, constants.mjs) were left untracked but NOT imported.
- **Correct behaviour:** Before any session touching server.mjs, run `wc -l server.mjs`. Expect ~3400+ lines. A >30% line-count drop is the Codex Incident — restore immediately via `git checkout HEAD -- server.mjs`.
- **How to recognise:** `git diff HEAD --stat` shows "-3000 lines" on server.mjs, or the server starts with 462 lines. Also: untracked orphan files with names that look like modular extracts (geo.mjs, api-client.mjs, constants.mjs) that don't appear in import statements.

## 2026-06-14 · Other agent early-return bug froze aircraft markers

- **What went wrong:** Agent added `if (state.hasInitialMapFit) { queueMapResize(); return; }` before `clearLayers()` in app.js, causing aircraft marker positions to freeze after first render (the early return skipped the full re-render on every 60s refresh).
- **Correct behaviour:** Never add early returns before clearLayers/re-render paths in the map update loop. `preferCanvas: true` is a legitimate performance optimization; the 120ms double `invalidateSize` call is intentional Leaflet pattern — keep both.
- **How to recognise:** Aircraft markers are static even when new ADS-B data arrives. Live server shows different aircraft count than the frozen display.

## 2026-06-14 · board-grid collapses to 0–136px on <1440×1080 viewports

- **What went wrong:** `.board-grid { flex: 1 1 auto; min-height: 0 }` allowed the board-grid to collapse entirely. The locality-panel (150px, flex-shrink:0) + lower-grid (260px, flex-shrink:0) + fixed strips (44px) = 454px of non-shrinkable content competed with the map for 100svh space.
- **Correct behaviour:** `.board-grid { flex: 1 0 480px; min-height: 480px }`. With flex-shrink:0 and a 480px basis, the board-grid can never shrink. Lower sections overflow the shell (clipped by overflow:hidden, scrollable via page scroll). Map always gets at least 480px.
- **How to recognise:** `boardGrid.getBoundingClientRect().height < 200` on desktop. Map canvas is a sliver. Situation rail panel-inner.clientHeight is 0 or near-0.

## 2026-06-14 · Tropical AMC thresholds differ from US CN-method

- **What went wrong:** Standard US CN-method AMC thresholds (36mm/14d for Class I, 53mm/14d for Class II) are calibrated for temperate climates. Kuching averages 77mm/week (300+mm/month). At US thresholds, Kuching would always be in Class III (saturated) even in dry spells.
- **Correct behaviour:** Tropical Kuching AMC thresholds: Class I <100mm/14d (dry), Class II 100–200mm (normal), Class III >200mm (saturated). These are roughly 2.7× the US values and match local hydrology.
- **How to recognise:** Every station shows Class III in the flood matrix even in sunny weather = thresholds too low for tropics.

## 2026-07-05 · Verify a work-order's claims before relaying; never hand Dr Non a decision-menu

- **What went wrong:** Given Fable 5's `kuching-ioc.md` work order, I summarized its F1/F2/F3 claims (CI broken, Fly tier dead, dual-copy risk) back as a 3-row "needs you" table asking Dr Non to hand me a token / say "go" — before verifying them. He replied "no such things." Two were phantom-to-him (Fly app genuinely doesn't exist; dual-copy is a workspace note, not a defect); the table itself violated §0's "no technical menus — make the call, state it, execute."
- **Correct behaviour:** A work order is claims to VERIFY (§13.4), not findings to relay. Run the proving command (`gh run list`, `fly status`, `gh secret list`) first. Act on what's real, drop what isn't, never present a chore-menu. A genuinely-blocked item (CI needs a CF API token OAuth can't mint) is stated once as a standing fact, not re-asked every turn.
- **How to recognise:** You're about to write "needs you:" with >1 item, or repeating a subagent/work-order assertion without having run the command that proves it.

## 2026-07-21 · Never render hand-curated demo constants as if they were measured signals

- **What went wrong:** The `WARD_TENSION` map in `public/data.js` is hand-curated demo data (plausible municipal-ward pressure points), but the per-ward brief in `public/app.js` rendered it as a measured "Tension Index" with score+trend+glyph, no source attribution. Worse, `server.mjs → buildOperations()` had a hard-coded high-severity item `Public Tension Critical: Ward I (Batu Kawa)` with detail `"Public sentiment telemetry shows a critical spike (92/100)"` — the entire sentence fabricated a "telemetry" source that does not exist. Both violate the dashboard's own rule (CLAUDE.md): *"Every number must be sourced — no made-up statistics."*
- **Correct behaviour:** Any constant that is *not* backed by a live source must carry a provenance flag (e.g. `WARD_TENSION_ILLUSTRATIVE = true`) and the renderer must show an explicit "ILLUSTRATIVE" badge inline next to the value with a tooltip pointing back to the data file. Operations built from a non-existent feed (hard-coded `items.push` blocks that say "telemetry shows..." when no telemetry exists) must be deleted, not soft-labelled — a fake "act now" directive is worse than no directive.
- **How to recognise:** A `WARD_TENSION`, `CCTV_FEEDS`, or any constant in `data.js` that uses real-looking labels ("score", "band", "alert", "watch") without an `__source` / `*_ILLUSTRATIVE` flag. Any `items.push` in `buildOperations()` whose `detail` field claims a source the server does not actually call. `grep -n "telemetry shows\|public sentiment" server.mjs` is the canary — if it returns hits, the content rule is being violated.

## 2026-06-14 · uv venvs have no pip binary — use `uv pip install --python path/to/python`

## 2026-09-08 · Lopburi pass — chrome is not the product

- **What went wrong:** The HUD aesthetic (JetBrains Mono everywhere, glow-on-data, scan-line vignette) was loud enough to compete with the data Secretary Goh was trying to read. The masthead rendered as a paragraph; the verdict collapsed to one-word-wide fragments on phone. The banner art and the running software disagreed about what the board was.
- **Correct behaviour:** Lopburi rule: the map and the action text lead; chrome is quiet. Helvetica + Georgia replace JetBrains Mono + Manrope. Glow stays only on key values. Vignette, scan-grid, reticle all stay but lose saturation. Five-zone Command Brief replaces the masthead-led 2-column — every zone headed by the question it answers, every renderer earns its place by what it lets the operator *decide*. The banner's CCTV wall is illustration only — the README carries the disclaimer so a fork cannot accidentally claim camera coverage.
- **How to recognise:** A "glow" applied to non-key text, a JetBrains Mono token still on the page, or a panel whose header explains what the panel *is* instead of *what to do about it*. The board reads for a tired secretary at 06:00 SGT, not for a demo audience.

## 2026-09-23 · Reading scale and recorded-vs-live are different truths

- **What went wrong:** "Rivers OK · 0 gauges" when the upstream feed had no readings at all — same string as "all gauges normal". The interface said `SYS: OPERATIONAL` unconditionally. The action card accepted unescaped feed text and missed keyboard operation.
- **Correct behaviour:** `dataHealth()` in `public/data-health.js` computes coverage from actual numeric readings and explicitly flags missing / partial / offline / unclassified / old-payload as `uncertain: true`. The interface surfaces that flag — operators check source times, do not assume a "normal" reading means conditions are normal. Action cards escape feed text and become keyboard-operable (Enter/Space cycles queued → active → done in browser-localStorage only — never a shared work-order system). Every forecast rainfall in the catchment narrative is labelled forecast rainfall, not observed. The native `<dialog>` operator guide carries EN/BM/ZH instructions for shift handover.
- **How to recognise:** A "0 readings" status that still reads as green/normal. An interface string that says "operational" without naming a freshness source. A missing-warning item array that breaks the export. `grep -n "SYS: OPERATIONAL\|Rivers OK" public/app.js` is the canary — if the string exists, the audit has regressed.


## 2026-09-28 · "Loose" was a desktop reading-scale layer, and two bugs hid behind the drawer

- **What went wrong:** At 1920×1080 the page was 1,648px tall and the map started 769px down. The cause was the "meeting-safe reading scale" layer (16px base, 128px brief cards, 34px title, 16px paddings) applied to every width, plus a below-the-fold drawer for outlook, growth, localities and sources. Two bugs were also hidden: in Padawan scope the Sources renderer was skipped, so the operator guide's "Data sources" shortcut opened an empty panel; and on phones a later `max-width:1240px` rule left the board with three column tracks, so map, rail and news were 260px wide on a 375px screen.
- **Correct behaviour:** Desktop is one grid frame of 100svh, with three internally scrolling columns and a tabbed evidence tray under the map (see the CLAUDE.md Layout section). Every panel that a shortcut or tab can open must render in every scope. Phone board grids set `grid-template-columns: minmax(0,1fr)` explicitly.
- **How to recognise:** `document.documentElement.scrollHeight > innerHeight` at ≥1041px wide, `#sourceList` with zero children in Padawan scope, or `.map-panel` narrower than the viewport on a phone.

## 2026-09-29 · Ship audit: invented "council records" were the real embarrassment risk

- **What went wrong:** The board showed hand-made ward projects (real contractor names, RM costs, % complete, places outside MPP) as a council "Ledger", plus directives citing things that don't exist ("compliance audit pending for Ward G", "gridlock within 20 minutes", "Sentinel-2 NDVI telemetry"), permanent fake GDP/CPI figures, and CCTV cards marked LIVE with invented conditions. The data.js comment even claimed the projects came from tender notices.
- **Correct behaviour:** Before any demo, grep rendered text for specific numbers, company names and "telemetry/live" claims, and trace each to a fetch. Anything that can't be traced is deleted (directives) or flagged *_ILLUSTRATIVE and not rendered as a record (ledgers, feeds). A provenance comment is a claim to verify, not evidence.
- **How to recognise:** `grep -n "Hock Seng\|WCT\|gridlock\|telemetry\|● LIVE\|FY20" public/*.js server.mjs`; a `feedUrl` that no code reads; a "fallback" object that the server never overrides.

## 2026-10-14 · Local bake green, CI bake empty: concurrency, not blocking

- **What went wrong:** Five new loaders (iHYDRO intake, rain regime, MPP coverage, JKM PPS, DOSM districts) were live locally but all came back unavailable on the CI bake, at the same instant ~10 s in, while older loaders on the same hosts succeeded.
- **Correct behaviour:** ~30 loaders in one Promise.all saturate the runner; latecomers hit undici's 10 s connect timeout. New loaders run as a second wave after the main batch and retry once with the cache key deleted. Always read the *production* payload after a deploy — a local bake proves nothing about the runner.
- **How to recognise:** several sources share an identical failure timestamp ≈ bake start + 10 s; `fetch failed` lines in the CI log; hosts that other loaders reached fine.

## 2026-10-14 · Demo fallbacks leak onto the map

- **What went wrong:** `buildCityReportsDemoData()` returned six invented complaints when no Supabase env was set; the list badged them DEMO but the map pinned them unlabelled. The river-flow fallback also invented a discharge curve labelled "Seasonal estimate".
- **Correct behaviour:** a missing feed returns `status: "not-connected"` with no rows; renderers draw pins and curves only from `status: "live"`. "No data" is a valid, honest state.
- **How to recognise:** `grep -n "Demo\|demo\|fallback" server.mjs` near any function that returns arrays of plausible records.

## 2026-10-14 · api.open-meteo.com refuses the CI runner; the browser is not refused

- **What went wrong:** The baked rain-regime label stayed "unknown" (and the main weather feed showed "degraded") because api.open-meteo.com refused GitHub's shared runner IPs; retries with backoff did not help. air-quality-api and flood-api subdomains still answered.
- **Correct behaviour:** For CORS-open sources, keep the computation in a shared module (public/rain-regime.js) and let the browser finish it when the bake lacks inputs. Never let a bake failure become a confident-looking label.
- **How to recognise:** `rainRegime.inputs.kuching === null` or `climate.weather.status === "degraded"` in production while a local probe returns 200.

## 2026-10-19 · `indexOf(current.time)` returned -1 and the board printed the fallback as weather

- **What went wrong:** Every Open-Meteo loader anchored its "next 6h" / "past 24h" windows with `hourly.time.indexOf(current.time)`. Open-Meteo reports `current` at **30-minute** granularity on `/v1/forecast` (derived from the location offset) but **on the hour** on `/v1/air-quality`, while `hourly` is always hourly. So the exact match returned -1 half of all wall-clock time. The one failing check was `nowIdx >= 24`, so `degradedFields` held exactly one entry — `["hourly.time[now-24]"]` — and the loader threw away a good observation and returned `buildWeatherFallback()`. Production showed a real-looking 30.8 °C / 74 % humidity during actual rain; the true reading was 24.3 °C / 99 %. Air quality stayed `live` purely because its endpoint reports on the hour, which hid the bug for AQI and made it look like a weather-only fault.
- **Correct behaviour:** Anchor to the newest hourly bucket at or before the observation (`anchorHourIndex` in `public/open-meteo-anchor.js`, shared by the server bake and the browser). **Before trusting a single-entry `degradedFields`, ask whether the other fields parsed** — if `current.*` is absent too, the fetch failed; if only `hourly.time[...]` is listed, upstream answered fine and the defect is in the anchor. That distinction is the whole diagnosis.
- **How to recognise:** `(payload.climate?.weather?.degradedFields || []).length === 1` while `current` looks plausible. `times.indexOf(current.time)` anywhere in a loader is the smell. `node -e` a probe: print `current.time`, `hourly.time[0]` and `indexOf` before touching any loader.

## 2026-10-19 · A test that pinned the buggy string stayed green while the defect shipped

- **What went wrong:** `tests/audit-fixes.test.mjs` asserted `/times\.indexOf\(c\.time\)/` under the title "loaders anchor windows to current.time". The expression *reads* like the invariant and *is* the bug. It passed for weeks because it tested a substring, not the behaviour — the same failure mode as the Indonesian isobars parity guard. Rewriting it to assert `anchorHourIndex(times, c.time)` fixed the test, not the product.
- **Correct behaviour:** When a test asserts an expression, ask what two *wrong* values would still pass. Assert the outcome (windows anchored to the observation, `:30` snapped to `:00`), not the literal call. Keep the structural guards for real regressions, but bind them to behaviour.
- **How to recognise:** Any assertion of the form `assert.match(src, /literal-code/)` standing in for "this behaviour is correct".

## 2026-10-19 · Verify the harness before blaming the code; static-serve with threads

- **What went wrong:** Two false alarms in one session. `python3 -m http.server` is single-threaded — it deadlocked on `app.js`'s parallel top-level module imports, so the board rendered empty and I read it as a regression from my own edit. Then the in-app Browser showed the same empty board for the *unmodified production site*, which is what finally located the fault in the harness.
- **Correct behaviour:** When a board looks broken, reproduce against a known-good artifact before editing. Serve with a threaded Node static server (the `npm run build:static` preview path is fine). The in-app Browser in this environment does not reliably capture console/network, and it renders production's committed bundle as an empty shell too — so it cannot certify a layout change; fall back to `curl` on the deployed payload plus the test suite, and say plainly that visual verification was not achieved.
- **How to recognise:** `document.documentElement` looks right but every data panel is empty *and* the same happens on the unmodified site. Empty-panel-plus-fresh-title usually means the page reloaded between calls, not that a renderer threw.

## 2026-10-19 · `.slice(a,b).every()` accepts an empty AND a short window

- **What went wrong:** Every climate loader validated its next-6h / past-24h windows with `.slice(nowIdx, nowIdx+6).every(Number.isFinite)`. That expression is vacuously true on an **empty** slice and also true for a **short** one. Both produced empty history and NaN forecast values — JSON-serialised downstream as `null` — while the loader still returned `status: "live"`. The validator looked rigorous because it was derived from the 2026-05 Audit #11 work; it was only ever tested against the bug it was written for.
- **Correct behaviour:** Validate **length and values**, not values alone. `public/climate-validate.js` `windowComplete(values, start, length)` requires the array to hold the full requested window and every element to be finite, and is shared by all four loaders so the bake and the browser cannot disagree. Pair it with `seriesContinuous` (an hourly array with a hole or a repeat is not hourly) and `observationWindow` (a feed stuck on an old stamp must not be relabelled live).
- **How to recognise:** `.every(` on a slice. Ask what a **zero-length** input returns — if the answer is "passes", the check is decorative. The same trap applies to `.filter(x).length >= 0`, `.every()` on a possibly-undefined-derived array, and any "all N are valid" assertion that never checks that there are N.

## 2026-10-19 · Fixing a data source without fixing its derived consumers splits the board in two

- **What went wrong:** I added `completeClimateInBrowser()` on 19 Oct morning to recover live climate when the CI bake could not reach Open-Meteo. It replaced `payload.climate` and stopped. But `payload.metrics`, `payload.summary` and `payload.operations` were computed by the **bake** from the fallback reading — the panel showed a live 24 °C beside a metric strip still reading the fallback 30 °C. The audit found it; I had verified the status flag and the chip, and never asked what else reads `climate`.
- **Correct behaviour:** When a source is swapped at runtime, recompute **everything derived from it**, using the same builders the bake used — never relabel a stale derived value as live. `applyClimateToPayload()` re-runs `buildSummary`/`buildMetrics`/`buildOperations`. The same pass fixed two neighbours: a module-level `climateClientTried` latched forever (blocking every later snapshot, and no retry after a failure), and the awaited result was applied without re-checking that its payload was still current.
- **How to recognise:** After mutating a payload slice, `grep` for every reader of the slice and of its derived fields before shipping. Async work must re-check ownership **after** the `await`, not only before. A one-shot flag on a 60 s refresh loop is a bug wearing a cache's clothes.

## 2026-10-19 · A literal freshness caption is a claim about time

- **What went wrong:** Climate metric cards printed a hardcoded `fresh: "60 s"` — the *local loader's* cadence — while the Pages snapshot beside it could be hours old, because the bake runs every 4 h. The caption was true of the server and false of the board.
- **Correct behaviour:** Print the age of the observation and the tier that produced it. `metricFreshness()` reads `observedAt` (source time, now recorded separately from `updatedAt` retrieval time), falls back to the declared cadence when there is no usable timestamp, and marks `· baked` / `· browser-completed`. Never invent an age; never label a retrieval as an observation.
- **How to recognise:** Any literal number+unit describing freshness in a UI string (`"60 s"`, `"live"`, `"15 min"`) on a card that can be served from a cache. `grep -n 'fresh: "' public/app.js` is the canary.

## 2026-10-19 · A local dev server should not die on a header it does not use

- **What went wrong:** `server.mjs` built its request URL with `new URL(req.url, \`http://${req.headers.host}\`)` at the top of an **async** callback with no try/catch. A `Host` header that is not a valid URL authority makes that constructor throw `ERR_INVALID_URL` — an unhandled rejection, which terminates the process. One odd request could take the whole board down. It also bound `0.0.0.0` by default while every doc says `localhost`.
- **Correct behaviour:** Parse against a fixed base and never interpolate an untrusted host into a URL you only use for `pathname`. Default the bind to `127.0.0.1` and keep `HOST` as the explicit override. `tests/fixtures/malformed-host-child.mjs` boots the **real** server and asserts it answers and keeps serving afterwards.
- **How to recognise:** Any `new URL(` fed by `req.headers` inside an async callback. Note the scope honestly: this is the local Node server; Cloudflare Pages never runs it and was unaffected.

## 2026-10-20 · Verify with a tool that actually renders; two "broken board" alarms were harness faults

- **What went wrong:** Twice I read an empty board as a defect in my own edit. First `python3 -m http.server` deadlocked on `app.js`'s parallel top-level module imports — it is single-threaded. Then the in-app Browser rendered **unmodified production** the same empty way, which is what finally located the fault in the harness rather than the code. Meanwhile `node --check`, the unit suite and `curl` on the payload were all green throughout.
- **Correct behaviour:** Drive visual verification with a tool that demonstrably renders: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --headless --dump-dom` for DOM assertions, and `--screenshot --window-size=W,H` for layout. `--virtual-time-budget=20000` lets the async module chain finish first. Serve with a threaded Node static server, never `python3 -m http.server`.
- **How to recognise:** every data panel empty while the shell renders correctly **and** the deployed site behaves the same; or one network entry stuck at `pending` on a local server. A tool that has already failed twice is evidence about the tool, not the artifact.

## 2026-10-20 · A prose table beside a live number is only honest if the number is fetched at render time

- **What went wrong:** The temptation when writing the research tab was to author the signal dictionary as literal markup. Then a row saying "a gauge that reports nothing is not a gauge that is fine" would sit beside a board showing last Tuesday's readings, and the row would still read as current.
- **Correct behaviour:** Author only the *prose* (`research-data.js`); read status, age and tier from the live payload at render time. Map each row to the feeds it depends on and show the **worst** of them — a row resting on two sources is only as good as its weaker one. The test asserts every mapped source id still exists in the committed snapshot, because a typo there is invisible: the glyph just goes quiet forever.
- **How to recognise:** any documented caveat rendered as static text next to dynamic data. Test it by moving the clock or letting a feed fail — if the caveat still reads as true, it was never bound to the number.

## 2026-10-20 · An empty region is a measurement question, not a styling guess

- **What went wrong:** "There is a white plane on the left-hand side" invites a CSS guess. The real fault was a `slice(0, 3)` on real data plus a panel that never grew into space the grid had already reserved for it. Reading the CSS produced three plausible suspects and no evidence; a `getBoundingClientRect()` probe answered it in one run — 330px of panel inside a 554px rail, three headlines out of fourteen in the payload.
- **Correct behaviour:** Before editing, measure the box and the data. A geometry probe in a same-origin iframe, read back through `--dump-dom`, reports element rects, the gap below the last child, sibling overlap and whether a container actually scrolls. Then **A/B it against the pre-fix build at several viewport sizes** — that is the step that separates "my fix worked" from "this was always broken". It is also what proved the `gp-lane-count` horizontal spill was pre-existing and, separately, that the whole rail collapses to 0px at 1440x900.
- **How to recognise:** any layout report phrased as a shape ("white plane", "gap", "too big"). Get numbers first. And when a second defect appears beside the one you were sent to fix, fix the sent one, then report the other with its measurement — do not silently rebalance a column the owner has not agreed to change.

## 2026-10-20 · A 2× Retina screenshot is a CSS-pixel lie; and `flex-shrink: 0` is a claim, not a default

- **What went wrong:** The report was "the width of this left bar could be shrunk by half — look at all the spaces you wasted." Measuring first killed it: the rail is **250–340px** (13–23% of the viewport) and **92% full horizontally** — 18–21px of slack. The screenshot *looked* like a 600px bar because macOS captures at 2× device pixels. Halving it was not available, and narrowing the column would wrap the brief taller and starve the rail further.
- **But the waste was real, on the other axis.** `.brief-strip` shipped as `flex: 0 0 auto`. `flex-shrink: 0` in a fixed-height column is not a default, it is a claim that the column is always tall enough. At 1440×900 it took 736px of an 813px column and the news rail computed to **0px** — fourteen real headlines, no visible window, and no page scroll to reach them.
- **Correct behaviour:** measure the axis before agreeing to the fix. Convert retina pixels to CSS pixels (`img.width / devicePixelRatio`) before treating a screenshot as evidence about layout. Then check both axes: horizontal slack (`content_max_right` vs container right) and vertical distribution (each child's height vs the column's).
- **How to recognise:** `flex: 0 0 auto` or `flex-shrink: 0` anywhere inside a fixed-height column — especially on a block whose content grows with the payload. And any screenshot used to argue about size: get the DPR before believing it.

## 2026-10-22 · A gate that measures hidden content still costs you; check the open state

- **What went wrong:** The spatial gate reported "clip" findings on elements inside collapsed `<details>`. Reading them as-is would have meant blessing real defects: with every disclosure opened, a ground-pulse headline was **6 CSS pixels wide** and hiding 636px of itself, and a news headline was hiding 393px with no tooltip. The gate measures geometry; it does not know a panel is closed.
- **Correct behaviour:** For every finding inside a disclosure, re-measure with `details[open] = true` on all of them before deciding. A finding in a collapsed panel is a *question about the expanded state*, not a fact about it. The converse also bit: a probe that measured `.map-head` at 108x585 with a 1948px control inside it reported a catastrophe that a screenshot proved did not exist — that probe had queried a hidden duplicate, not the visible map.
- **How to recognise:** any finding whose selector is inside `details:not([open])`; and any single measurement that looks too dramatic to be real. Screenshot it before you act on it.

## 2026-10-22 · A gate over a moving target gets switched off; measure the clock first

- **What went wrong:** The spatial gate passed on one run of a fixed build and failed on the next with no code change — 39 problems that were all "this finding was there and now it isn't" or vice versa. The cause is not the layout: the board prints observation ages as wall-clock-relative strings, so a ten-minute gap between two runs changes the width of a KPI qualifier, which changes a card's height, which changes the page. It also completes weather live in the browser, so two runs can render different numbers.
- **Correct behaviour:** Before wiring any geometry gate into a release path, prove the artifact is deterministic: run it twice on the same commit and require identical numbers. A board that renders the current time cannot have a stable geometry receipt until it has a frozen measurement mode. Until then, run the gate with `--report`, upload the receipt as an artifact, and say plainly that it is not enforcing.
- **How to recognise:** a gate whose failures are all "measured but the baseline records no numbers" or "GONE" on an unchanged commit. That pattern is the instrument correctly refusing to bless a moving target — read it as a determinism problem, not as a layout regression.

## 2026-11-29 · Bottom strips two thirds empty while every gate passed
- **What went wrong:** a blanket 44px min-height made the tray tabs and footer slabs, a fixed 150px tray left a 105px window, and the spatial gate measures overlap/overflow/target size, never emptiness.
- **Correct behaviour:** look at rendered screenshots at the owner's window sizes (1920 too) before calling a board healthy.
- **How to recognise:** a bar much taller than its one line of text. Open: add a footer<=32px / tab row<=30px check to check-portable.mjs.

## 2026-12-01 · Desktop Tools menu invisible for ~6 weeks
- **What went wrong:** a 34px row cap used overflow:hidden on the masthead, which also clipped the absolutely positioned Tools dropdown. Every gate measured the closed board only, so the open menu was never rendered.
- **Correct behaviour:** when a container gets overflow:hidden, check every absolutely positioned descendant (dropdowns, popovers) in its open state.
- **How to recognise:** a control that toggles open state but nothing appears; elementFromPoint over the panel returns something else.

## 2026-12-13 · An extreme model run drove the flood headline
- **What went wrong:** `peakCms` held the maximum of a 50-member ensemble and was labelled "peak". A calm board said "Get ready" (29 Nov, 12 Dec). The same rule also let real danger read as calm: ageing readings softened "Act now", `[-\\d.]` in a regex literal never matched digits so gauge rain was never read, and `round(null)` published a missing forecast as 0.
- **Correct behaviour:** give each statistic its own name and field; keep an alert rule pure and replay real past payloads through it; test both directions, false alarm and missed danger.
- **How to recognise:** the headline disagrees with the gauges beside it; a field that is null on every record; an arrow joining two different statistics.

## 2026-12-13 · Six invented aircraft in all 84 stored snapshots
- **What went wrong:** a failed feed returned plausible constants (named flights with map positions, 30.8 °C, AQI 78, exchange rates). They rendered like readings and fed the city posture. Three audits, mine included, saw "KCH TRACKED 6" and did not ask.
- **Correct behaviour:** a failed feed has the live shape and no numbers (`public/no-reading.js`). Last-known data may stand in only under status `retained` with its own date, and only if it does not expire.
- **How to recognise:** a reading that never changes between bakes; a fallback constant that looks realistic; `x * 7 || 42`. Check: list each metric's value across every stored bake.

## 2026-12-13 · One gauge shown under another gauge's name
- **What went wrong:** the bare key "maong" matched both Maong gauges, and the later match overwrote the first. Kuala Maong, the urban canary, showed Maong Tengah's level and a Danger mark of 4.40 m instead of 2.80 m.
- **Correct behaviour:** match whole words, longest key first, one record per published gauge (`hydro.mjs`), and replay a saved agency page in a test.
- **How to recognise:** two rows with identical thresholds; a neighbour that always reads "no data"; our marks differ from the agency's own page.

## 2026-12-21 · A flag that hides invented data still ships it

- **What went wrong:** `MPP_WARD_PROJECTS` (invented projects and budgets beside real contractor names), `WARD_TENSION` and `CCTV_FEEDS` were switched off with an `ILLUSTRATIVE` flag, but `public/data.js` still sent them to every visitor.
- **Correct behaviour:** Delete invented data. `tests/no-invented-readings.test.mjs` fails if it returns.
- **How to recognise:** Any `*_ILLUSTRATIVE` flag in a file under `public/`.

## 2026-12-21 · A stray brace switched off the global box model

- **What went wrong:** Orphaned declarations after the dark theme block swallowed `* { box-sizing: border-box }`. A regex test for `--font-display` passed by matching the broken text.
- **Correct behaviour:** Check computed style in a browser. `tests/typography.test.mjs` now checks brace balance.
- **How to recognise:** `getComputedStyle(el).boxSizing` says `content-box`.

## 2026-12-21 · The loudest number was not the answer (the boarding-pass fault)

- **What went wrong:** Every metric and gauge level was set at headline size, so "0 aircraft" outranked "Get ready". The reason named Batu Kitang while "River now" showed 8th Mile.
- **Correct behaviour:** Rank first, then size. Put the fact beside the reason it supports. The gate fails when unranked text is as loud as a ranked answer.
- **How to recognise:** Cover all but the three largest things on the screen. If a stranger cannot say what to do, the hierarchy is wrong.

## 2026-12-21 · A hierarchy gate that skipped invisible text passed an invisible headline

- **What went wrong:** The first gate ignored zero-width text and never required ranks 2 and 3, so with large text at 1200-1279 px the headline was 0 px wide and the check stayed green.
- **Correct behaviour:** The gate requires ranks 1, 2 and 3 on the first screen and fails a clipped headline. Test text size and language together, not one at a time.
- **How to recognise:** A check that filters out hidden elements before asking whether the important one is there.

## 2026-12-21 · Test the days that are not today

- **What went wrong:** Every render used today's flood state. On a warning day the reason only repeated the headline ("1 regional MET bulletin") and the same link appeared three times.
- **Correct behaviour:** Render each headline source (river, stale data, act, haze, MET warning), built from a real past record, before shipping.
- **How to recognise:** A conditional headline whose other branches have only been read, never rendered.

## 2026-12-22 · Rewriting public history: what it does not reach
- **What went wrong:** invented ward projects beside real contractor names stayed in public git history after the code removed them.
- **Correct behaviour:** back up (`git clone --mirror` + bundle in `~/Projects/_backups/`), rewrite a mirror copy with `git filter-repo --replace-text/--replace-message`, check branch tips keep identical trees, push with `--force-with-lease` per ref. Pull request refs (`refs/pull/*`) cannot be rewritten by anyone but GitHub Support; they still hold the old commits.
- **How to recognise:** any fabricated record that ever reached a public repo. Fix it in code the same day, and decide about history before other clones multiply.

## 2026-12-22 · Whole-system audit: what was wrong and what is left
- **What went wrong:** MET's undated "No Advisory" row marked every warning "unverified"; a missed refresh replaced real readings with invented forecast numbers; recovered weather replaced the server's flood tasks; a June forecast showed green "OK" in December.
- **Correct behaviour:** show a dated warning that is in force even if another row is unreadable; keep the last good board on a failed refresh; an old model run gets one line with its date, never its bands.
- **How to recognise:** ask of every value "what does this show when its feed is six months old?"
- **Kept values need an expiry too:** a reading held over from a failed refresh must age out (tide 1 h, climate 15 min), and an undated item is never "now".
- **Checked 23 Dec 2026:** Safari on an iPhone 18 Pro simulator (one finger scrolls past the map), all tabs in EN/BM/ZH at 390 and 1440, layout gate, 3D under the narrower script policy, independent code review.
- **Closed 24 Dec 2026:** BM/ZH in the ward, growth, sources, news and councillor panels (no fluent reader has checked them). To find gaps, list the text that is identical in EN and ZH; do not read the source.
- **Still open:** councillors' phone numbers in the public git history (needs the owner's yes).

## 2026-12-24 · A tidier sentence hid a dead feed
- **What went wrong:** Replacing the server's news summary with a translated count dropped its "feeds failed, stored headlines" case, so old flood headlines read as current. The count also added official notices twice.
- **Correct behaviour:** Before replacing a server sentence, list every state it can say and keep each one. Test the failed and the stormy payload, not only today's.
- **How to recognise:** A translated line built from numbers alone, with no branch for "nothing answered".

---

## 2026-12-24 · Every city block came back as the State Assembly

- **What went wrong:** 55 city models and one landmark were passed to Cesium as bytes. Cesium caches by `basePath`, not by content, so all 55 rendered as copies of the first one. The close view hid it, because exact footprints had replaced the boxes there. Only the high view showed an empty city.
- **Correct behaviour:** Give every byte-loaded model its own `basePath` (`modelOptions` in `public/city-overview.js`). A test checks the names are unique.
- **How to recognise:** `new Set(models.map(m => m._statistics.trianglesLength))` has one value, or a layer is right up close and missing from above.

## 2026-12-24 · A slow test pane looked like a slow site

- **What went wrong:** The app's browser pane took 4 to 50 seconds to start the board. A clean headless Chrome took 1.2 s locally and 3.9 s live.
- **Correct behaviour:** Before chasing startup speed, time it in a second browser.
- **How to recognise:** `performance` shows small, fast files but a long gap before the first import.

## 2026-12-24 · Board unreadable on a large window
- **What went wrong:** every check stopped at 1501px wide. In the owner's 3,300px window the text was still 14px, and one long label squeezed gauge names to a word per line. Four of twelve bakes also showed no river readings because the loader asked DID once.
- **Correct behaviour:** `--ui` scales the board; the river loader asks both DID pages twice, then keeps the last readings (under 24 h) with their own observation times.
- **How to recognise:** a screenshot far wider than any width in the layout gate; "0 of 8 recent" while iHYDRO opens normally.

## 2026-12-24 · 3D ground blurred in patches
- **What went wrong:** The terrain grid (geographic) did not line up with the picture grid (Web Mercator), so each patch needed several tiles. Esri also sends a grey picture, status 200, where it has no zoom 19, one failed tile was never asked for again, and repainting stopped after 40 seconds.
- **Correct behaviour:** Terrain uses `WebMercatorTilingScheme`, imagery uses `blankTile=false`, `errorEvent` sets `retry`, and the scene repaints until `globe.tilesLoaded`.
- **How to recognise:** Sharp and blurred squares side by side with a hard edge. Log `globe._surface._tilesToRender` levels and `tilesLoaded`.

## 2026-12-24 · A live check on a clean browser missed what a returning visitor sees
- **What went wrong:** The board remembers 3D. Reopened in 3D, the hidden 2D map was fitted at zero size, so going back to 2D showed it zoomed all the way out. Thirty modules loaded in turn also left the map blank for minutes on a weak line.
- **Correct behaviour:** Count a fit only when the map has a size, and fit again when 2D is shown. `boardModules()` in `site-build.mjs` preloads every module at once.
- **How to recognise:** Test with a browser profile that was last left in 3D, and with a slow network, not only a fresh local load.
