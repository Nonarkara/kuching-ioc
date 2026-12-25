# Greater Kuching IOC — Secretary Goh's Super Dashboard

> **Code playbook:** `BEST-PRACTICES.md` in this directory — 16 cross-project code rules every codebase follows. Read on first open.

## Live URL
- Production: https://kuching.nonarkara.org (Cloudflare Pages — sole host)
- Local dev: http://localhost:3000

## Repo
GitHub: Nonarkara/kuching-ioc

## Stack
Node.js 20+ (server.mjs — used locally + in CI `build.mjs` to bake JSON)
Pure HTML/CSS/JS frontend — no framework, no bundler
Leaflet 1.9.4 (map), Helvetica stack from the system (no web fonts)
No frontend bundler — `build.mjs` boots an ephemeral server and writes `public/api/*.json`

## Dev (live API mode — local only)
```bash
node server.mjs      # Starts on port 3000
# open http://localhost:3000
```

## Static Build (for Cloudflare Pages)
```bash
npm run build:static  # node build.mjs → public/api/*.json
# Boots ephemeral server on :9876, fetches all data, writes JSON to public/api/
```

## Deploy — Cloudflare Pages (production)
Automated via GitHub Actions on push to main.
Custom domain: `kuching.nonarkara.org` on project `kuching-ioc`.
```bash
gh workflow run "Deploy to Cloudflare Pages" -R Nonarkara/kuching-ioc
gh run list -R Nonarkara/kuching-ioc --limit 3
```
CI: `npm ci → node build.mjs → wrangler pages deploy public --project-name=kuching-ioc`

Fly.io was retired — do not redeploy there.

## Google Sheets Archive
```bash
npm run archive:sheets   # node scripts/sheets-archive.mjs
```

## Data Architecture (3-Tier Loader — never break this)
1. `fetch("/api/dashboard")` → live Node server
2. `fetch("./api/dashboard.json")` → static snapshot (public/api/)
3. `buildFallbackDashboard()` → data.js constants (last resort)

## Key Files
| File | Purpose |
|------|---------|
| server.mjs | HTTP server and every upstream loader |
| flood-action.mjs, hydro.mjs, relief-centres.mjs | Pure rules: flood headline, gauge parsing, relief centres |
| public/index.template.html | Page shell. `index.html` is generated from it |
| public/app.js, public/data.js | 3-tier loader and renderers; constants and EN/BM/ZH text |
| public/styles.css, public/reading.css | Base styles; type tokens and final layout |
| build.mjs, site-build.mjs | Static build |

## Map Config
Leaflet 1.9.4, center [1.53, 110.35], default zoom 12
Bounds locked: [[1.15, 109.9], [1.85, 110.7]], zoom 10–18
Layers: Esri satellite (default), Esri dark/light grey, OSM street, Land Use, Flood Risk, Drainage, Transit

## Notes
- **15 October 2026 map-first design:** Civic register; variance 3, motion 2,
  density 5. A municipal map workbench with the city visible before controls,
  following Vignelli's transit-map hierarchy. Map dominates; 2px structural
  boundaries, 1px separators, readable Helvetica. Preserve the source ledger,
  all maps and panels; collapse tools rather than shrinking phone targets.
- **25 September 2026 typography decision:** Secretary Goh explicitly requested Helvetica-style reading text. Both legacy font tokens now resolve to Helvetica Neue / Helvetica / Arial, with named Simplified Chinese fallbacks. This supersedes the former mono/display pairing. Design read: a municipal workbench whose map and clear action text lead, following the typographic clarity of the MPP staff directory and Vignelli's information hierarchy. Preserve every map, data panel and interaction; no decorative restyling.
- See CLAUDE.md for full data sources, design rules, DO/DON'Ts.
- 3 languages: EN / Bahasa Malaysia / Chinese.
- Partner logos must stay visible: PMUA, depa, Axiom, ReTL, Smart City Thailand, ASCN.
- KCH airport reference: [1.4847, 110.347].
- public/api/ must NOT be in .gitignore — baked JSON is part of the static deploy.

---

## IOC 2.0 — Foundation-Model Intelligence (added 2026-05-28)

The board now predicts and detects change, not just reports the present.

### TimesFM Forecast Engine (LIVE)
- **What:** Google TimesFM-2.0-500m zero-shot probabilistic forecasts (p10/p50/p90, 14-day) for river discharge, rainfall, AQI, PM2.5. p90 = worst case, always shown.
- **Pipeline:** `scripts/forecast/forecast_runner.py` (py3.11 venv at `scripts/forecast/.venv`, gitignored). Pulls ~90d history from Open-Meteo (keyless: flood/archive/air-quality APIs), runs TimesFM locally on the M5 Max (CPU, model cached ~2GB after first run), writes `public/api/forecast.json` (committed).
- **Served via:** server `loadForecast()` → `payload.forecast` → baked into `dashboard.json` by `build.mjs` → client `renderForecastRail()` (situation rail, above DIRECTIVES). Forecast also drives auto-directives in `buildOperations` (p90 river ≥1.2× now, or p90 AQI ≥100).
- **Runbook (nightly, local — NOT in CI):**
  ```bash
  scripts/forecast/.venv/bin/python scripts/forecast/forecast_runner.py
  git add public/api/forecast.json && git commit -m "data: refresh forecast" && git push
  ```
  First-time setup: `cd scripts/forecast && uv venv --python 3.11 .venv && .venv/bin/python -m pip install -r requirements.txt` (or `uv pip install`).
- **Gotchas:** Open-Meteo 429s on bursts → runner has backoff + stagger. The `/v1/forecast past_days` endpoint truncates precip history → rainfall uses `archive-api/v1/archive` (lags ~5d). CI cannot run TimesFM (no GPU/2GB model) — forecast.json is committed and CI just bakes it.

### AlphaEarth Growth-Ring Change Detection (PIPELINE READY — needs EE auth)
- **What:** Google DeepMind satellite-embedding L2 change 2017→latest over the Kota Padawan growth ring → amber overlay on the map ("Growth 2017→24" urban-layer toggle).
- **Pipeline:** `scripts/alphaearth/{fetch_embeddings.py,compute_change.py}` (py3.11 venv, gitignored). AOI `kuching_padawan` = bbox (110.27, 1.39, 110.40, 1.49), scale 30 m.
- **Served via:** server `loadAlphaEarth()` reads newest `public/data/alphaearth/growth-*.json` sidecar → `payload.alphaEarth` → client `toggleAlphaEarthOverlay()` (Leaflet imageOverlay). Degrades to "Growth (pending)" until the raster exists.
- **ONE-TIME HANDOFF (Dr Non — interactive Google login required):**
  ```bash
  cd /Volumes/Data/Projects/Studio-Operations/Kuching
  scripts/alphaearth/.venv/bin/python -m ee.cli.eecli authenticate   # browser OAuth
  export EE_PROJECT=<your-earth-engine-project-id>                   # an EE-enabled GCP project
  scripts/alphaearth/.venv/bin/python scripts/alphaearth/fetch_embeddings.py --aoi kuching_padawan --years 2017 2024
  scripts/alphaearth/.venv/bin/python scripts/alphaearth/compute_change.py \
    --year-a scripts/alphaearth/raw/alphaearth-kuching_padawan-2017.tif \
    --year-b scripts/alphaearth/raw/alphaearth-kuching_padawan-2024.tif \
    --out public/data/alphaearth/growth-padawan-2017-2024.png
  node build.mjs && git add public/data/alphaearth && git commit -m "data: AlphaEarth growth overlay" && git push
  ```
  (If EE rejects the download as >50MB, bump `--scale 40`.)

### Deferred (next increment)
- JPS Infobanjir **rainfall** station scrape (state=SRK) alongside water level.
- DOSM **district-level** population/income (Kuching/Padawan/Samarahan) in `loadGovStats`.

### Evidence communication — 23 October 2026
- Localities open a native evidence dialog, using directory ward codes only; no fabricated coordinates, nearest-gauge joins or citizen verification. Metrics have keyboard-accessible Why this actions.
- Research retains the original technical material in disclosures and adds five source-to-decision stages with Taipei/W3C citations. Read method reuses the existing dialog so desktop prose is not trapped in the short tray. EN/BM/ZH new text awaits native review.
- `measurement.js` supplies a module-local frozen clock; critical DOM structures, not text length or finally completion, control readiness. Linux CI enforces `check-portable.mjs`; font-dependent geometry remains advisory pending a reviewed Linux baseline.
- Verification and remaining limits: `tasks/archive/COMMUNICATION-EVIDENCE-PLAN.md`. Maps, Helvetica, source content and previous-agent attribution remain intact.

## Refresh cadence
GitHub's cron (`13 */4 * * *`) fires about twice a day, with 9-15 h gaps. A launchd timer,
`com.kuching.refresh`, runs `scripts/refresh-pages.sh` every 2 h and starts the Pages workflow when the
live `/health.json` bake is over 100 min old and no run is in flight. It uses the Mac's `gh` login and
stores no secret. Log: `~/Library/Logs/kuching-refresh.log`.

## Home on the Mac Studio (26 Dec 2026)
The one checkout for work is `/Volumes/Data/Projects/Studio-Operations/Kuching`. The public site is on
Cloudflare Pages and does not depend on any Mac.

```bash
npm run check                              # slop scan + all tests; there are no packages to install
bash scripts/spatial/measure-frozen.sh     # spatial gate; needs Google Chrome
PORT=3010 node server.mjs                  # live server, only if wanted; binds to 127.0.0.1
```

**Refresh timer: installed on the Studio on 26 December 2026** (log: `~/Library/Logs/kuching-refresh.log`).
After changing `scripts/refresh-pages.sh`, re-run `bash scripts/install-refresh-timer.sh`. Once the log shows a
`re-bake triggered` line from the Studio, stop the MacBook's copy: `launchctl bootout gui/$(id -u)/com.kuching.refresh`.

**The older folder `/Volumes/Data/Projects/Padawan Municipality Kuching Dashboard` is not for work, and not
yet safe to delete.** Its history predates the rewrite of 25 December 2026, so never push from it. It still
holds files that git does not: `_private/` and `scripts/alphaearth/raw/`.

Neither folder has the Python environments for the TimesFM and AlphaEarth pipelines. The board runs without
them; build them from each `requirements.txt` before refreshing a forecast or satellite layer. All keys are
optional (see Deploy in CLAUDE.md).
