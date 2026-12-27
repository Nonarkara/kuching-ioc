Date: 2026-10-15
What: Expanded the regional building model beyond the609-footprint pilot and made the phone map precede controls and briefing panels. Release remains pending native-language review.
Why: The live phone masthead measured411px despite a30px shipping claim; a city model needs bounded visible geometry and traceable assumptions, not a larger upfront payload.
Diff: tasks/archive/GREATER-KUCHING-3D-RESULT.md; public/regional-buildings.js; scripts/arnis/bake-area.mjs; public/reading.css.
Tags: city-model · map-first · open-data · multilingual-review

Date: 2026-10-15
What: User confirmed native-language review, clearing the regional-model release gate.
Why: The public civic interface needed a human language check in addition to automated parity tests.
Diff: tasks/archive/GREATER-KUCHING-3D-RESULT.md; release verification in the associated Codex chat.
Tags: city-model · release · multilingual-review

Date: 2026-10-15
What: Audited MiniMax's regional-loader release and corrected cancellation, retry and control-ownership failures; added real deferred-response regression coverage.
Why: A passing suite did not prove users could leave3D during slow requests or prevent late activations from overriding their selected mode.
Diff: tasks/archive/REGIONAL-LOADER-REVIEW-RESULT.md; public/regional-buildings.js; tests/regional-loader.test.mjs.
Tags: city-model · audit · cancellation · regression-tests

Date: 2026-10-19
What: Fixed the Open-Meteo hourly anchor. Every weather and AQI loader located "now" with an exact-match lookup against a coarser-resolution series, so it returned -1 half the time, failed a single check, and discarded good readings in favour of the fallback stub. The board showed 30.8 °C during actual rain; the truth was 24.1 °C.
Why: The forecast endpoint reports `current` at 30-minute granularity while `hourly` is hourly. A single-entry `degradedFields` is the whole diagnosis: upstream answered fine, the anchor was wrong.
Diff: public/open-meteo-anchor.js; server.mjs; public/app.js; tests/open-meteo-anchor.test.mjs.
Tags: data-honesty · anchor · provenance

Date: 2026-10-19
What: Closed four release blockers from the CSO audit against a tree with 114/114 passing tests, then found and fixed two more defects my own repair introduced.
Why: `.slice(a,b).every()` is vacuously true on an empty slice; a recovery path that swaps a payload slice without recomputing its derived consumers leaves the board showing two readings; and a test asserting `payload.metrics = buildMetrics(` passes while the behaviour deletes seven metric cards.
Diff: public/climate-validate.js; public/app.js; server.mjs; tests/climate-validation.test.mjs; tests/release-hardening.test.mjs; tests/fixtures/; docs/security/; tasks/archive/RELEASE-HARDENING-2026-10-19-PLAN.md.
Tags: release · security · data-honesty · regression-tests

Date: 2026-10-20
What: Benchmarked the board against the Jakarta and Ho Chi Minh City atlases and added a Research tab: the public blueprint for people who want to change this board rather than only read it.
Why: Both siblings ship a research guide in the repository and neither has one on screen. Kuching had neither, and no data dictionary a reader could see beside the number it qualifies.
Diff: public/research-data.js; public/app.js renderResearch(); public/index.template.html; public/reading.css; public/styles.css; public/data.js; tests/research-tab.test.mjs.
Tags: research · blueprint · provenance · data-dictionary · trilingual

Date: 2026-10-20
What: Found that headless Chrome renders this board correctly while the in-app browser shows it as an empty shell — including on unmodified production.
Why: Two sessions were spent diagnosing an empty board that did not exist. `python3 -m http.server` deadlocks on parallel ES-module imports, and the in-app Browser in this environment does not capture or render the board. Neither is a defect in the product.
Diff: tasks/lessons.md.
Tags: harness · verification · false-alarm

Date: 2026-10-20
What: Removed the white plane at the bottom left of the board. The News digest printed three headlines out of fourteen already in the payload, inside a panel that never grew into the column the layout had reserved for it.
Why: The cap and the flex rule together, not a styling accident: 330px of panel in a 554px rail left 174px of empty warm paper. Measured with a geometry probe in headless Chrome at 2560x1440, and A/B'd against the pre-fix build at five viewport sizes.
Diff: public/app.js renderNewsIntake(); public/reading.css; public/data.js; tests/news-rail.test.mjs.
Tags: layout · data-honesty · measurement · regression-test

Date: 2026-10-20
What: Stopped the left column eating its own height. The News digest rendered fourteen headlines into a zero-height box on any laptop, because the brief strip was `flex: 0 0 auto` and refused to yield.
Why: flex-shrink: 0 on a content-sized block in a fixed-height column is a claim that the column is always tall enough. At 1440x900 the brief took 736px of an 813px column, the insights bar 69px, and the rail computed to 0px — with no page scroll that would ever reach it.
Diff: public/reading.css (.col-now .brief-strip / .col-now .news-rail); tests/news-rail.test.mjs.
Tags: layout · flex · measurement · regression-test

Date: 2026-10-22
What: Adopted the MSH spatial law on this board and massacred what it found. Thirteen unjustified decisions at 26 widths, then ten, then one. The instrument itself was broken and had to be fixed at its source first.
Why: The law's instrument had a `var band` inside `measure()` that hoisted over the outer `band(items)` helper, so the probe threw `band is not a function` on any page with a nested flex or grid container — which is every real page. It passed a trivial control page only because that page had no such container.
Diff: docs/MSH-LAW.md; scripts/spatial/; design/spatial-baseline.json; public/reading.css; public/app.js; tests/; .github/workflows/cloudflare-pages.yml.
Tags: MSH · spatial-hallucination · gate · measurement · regression-test

Date: 2026-10-22
What: The spatial gate cannot be made to enforce on this board yet, and CI therefore measures it rather than blocking on it.
Why: Two runs of the SAME build measure different geometry. The board renders wall-clock-relative strings — "10 min ago" becomes "12 min ago" — and completes weather live in the visitor's browser, so card heights and the whole page distribution move with the clock. A receipt that changes when nothing in the code changed is a receipt that lies, and a gate that blocks deploys on its own nondeterminism gets switched off.
Diff: .github/workflows/cloudflare-pages.yml.
Tags: MSH · determinism · honesty-in-tooling

Date: 2026-10-23
What: Added locality and metric evidence dialogs, a trilingual source-to-decision explanation and Taipei DOIT design references; retained all map and technical content.
Why: A place-name match is not a verified event, a regional model is not a locality reading, and an empty board must never pass the spatial instrument.
Diff: tasks/archive/COMMUNICATION-EVIDENCE-PLAN.md; public/evidence.js; public/measurement.js; scripts/spatial/check-portable.mjs; tests/evidence.test.mjs.
Tags: communication · locality · provenance · readiness · Taipei

Date: 2026-12-26
What: Moved work to the Mac Studio checkout and checked it there. The timer installer now runs a system-disk copy of the refresh script when the clone is on an external drive; the spatial gate keeps its temporary copy beside the clone; the move notes name the current folder.
Why: A scheduled run on the Studio was refused read access to the external drive, and the old notes pointed to the old folder and told the reader to hard-reset it.
Diff: scripts/install-refresh-timer.sh; scripts/refresh-pages.sh; scripts/spatial/measure-frozen.sh; tests/refresh-timer.test.mjs; context.md; tasks/todo.md; CLAUDE.md.
Tags: migration · launchd · docs

Date: 2026-12-26
What: Gave the 3D city roofs: mapped shapes where recorded, otherwise drawn from each footprint's outline and height, and labelled as drawn.
Why: The owner asked for roof types and building shapes; the map names a roof shape for only about 50 of 310,878 pieces.
Diff: public/roofs.js; public/city-overview.js; public/regional-buildings.js; public/glb.js; tests/roofs.test.mjs.
Tags: city-model · provenance · 3d

Date: 2026-12-26
What: Added "Flood what-if": rain, tide and river scenarios run in the browser on the terrain, shown in 2D and 3D with the hour water reaches named places.
Why: The owner asked to see where flooding would start. It is labelled a scenario and shows no depths, because the height data cannot support them.
Diff: public/flood-model.js; public/flood-worker.js; public/flood-view.js; tests/flood-model.test.mjs; public/app.js; public/index.template.html; public/reading.css.
Tags: flood · model · 3d · provenance

## 2026-12-27: radar flood maps checked, no test possible

- Fetched Copernicus GFM layers (stac.eodc.eu) for 26 Jan and 2 Feb 2025, 28 Dec 2025, 4 and 9 Jan 2026 into `tmp/flood-maps/` (not in git).
- Kuching is covered on 26 Jan, 28 Dec and 9 Jan only. Flooded area recorded: 0, 0.3 and 0.6 ha. No pass falls in either flood.
- The radar can judge 15% of the model window, 23% of ground below 10 m, 18-40% around the named places.
- The model was not scored or changed. Still wanted: the DID Sarawak flood record, opened in a browser by a person.
