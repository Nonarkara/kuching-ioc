# Padawan dashboard renewal — plan for approval

Prepared by GPT‑6.2 Astra on 12 December 2026. Proposed implementer: GPT‑6.2 Sol. Base: main at ec90126. This document is the approval deliverable. Approval would authorize the staged implementation and verified release below.

## What should work at the end

A duty officer can open the board on a phone, identify the selected jurisdiction, find the gauge or agency bulletin behind the first priority, and share a brief that preserves its place, time and uncertainty. A resident can select a locality, read the same evidence in Bahasa Malaysia, English or Chinese, and reach the appropriate official guidance. A new shift can distinguish a personal checklist mark from a report actually sent to the council.

Use the existing column grid with the map as the first visual entry. Reading order is place → condition and time → evidence or next action. Keep the status and source link together at the map edge. Put the longer explanation, other checks and methodology behind named disclosures. Keep the current map, gauges, charts, ticker, historical outlook, research, 3D controls, partner credits and export capabilities. Preserve the requested Helvetica family, intentional project typography, square controls and civic palette. Populate the style record with verified decisions.

## What Astra checked

| Evidence | Implication for implementation |
|---|---|
| Fast-forwarded the checkout to ec90126. The live health document reported that same build and 41 sources. At the sampled bake, DID gauges and NREB reported live, official warnings reported offline, and eight sources in total reported offline. | Use this mixed state as a test case. Investigate outages individually against their provider contract and last successful retrieval. A successful deployment only proves that the dashboard was published. |
| The full Node suite passed 206/206. The ordinary npm check runs the static design scan. The Pages workflow separately runs tests and its spatial check. | Retain the existing gates and prove critical behavior through visible workflows, including failure and recovery. Record which checks actually ran. |
| The scan included extension files under local tmp browser profiles as well as findings in shipped reading.css. The latest merge removed ignore entries. STYLE.md still contains template fields. The repository renderer reported that it needs Playwright. | Establish a clean, production-equivalent inspection target. Treat scan output as leads and verify each visible defect in a rendered state. Current pixel measurements are still needed. |
| The regional manifest counts 307,684 distinct building IDs and 310,878 fragments, of which 310,518 carry default estimates, 287 level-derived estimates and 73 explicit Overture heights. Pilot and regional renderers both pass a stored height into extrusion. | The stated geographic rule conflicts with the legacy rendering path. Preserve all footprint coverage and render vertical geometry only from traceable explicit heights. These are fragment counts, not counts of surveyed buildings. |
| server.mjs builds the dashboard, summary, metrics and operations. public/app.js also builds fallback data, completes climate retrieval in the browser and separately derives a verdict. The client already checks payload identity after asynchronous retrieval. | Follow the same observation through all producers, displays and exports before refactoring. Keep the existing race protection and older snapshots working. |
| The client has a literal English CCTV unavailable message, English drainage-reach text and some English panel headings. In haze.js the APIMS fallback uses updatedAt for takenAt. | Check authored and dynamic strings through all three locales. Trace APIMS timestamps back to the loader before presenting one as an observation. |

An independent source review also found a concrete operator handoff to reproduce. The manual promises Enter on an action, but the Today’s actions shortcut focuses the plain-text brief in #briefNow. Keyboard-operable task cards live in #operationList. In stage 4, follow this path with the keyboard, align the destination and instructions, change one named directive to active, reload, and verify its label and local state. Source references are public/operator-guide.js lines 11, 65 and 81 and public/app.js lines 2632, 2672 and 2731. The actual tab distance still needs measurement.

## Implementation sequence for Sol

Each stage should be independently reviewable. Keep changes on a working branch through staging. Only advance a stage once its acceptance cases pass. Indicative effort is relative. Stages 2–4 carry most of the implementation and field-verification work.

### 1. Establish a reproducible baseline and task inventory

Use a fresh worktree from the approved revision. Compare any later commits before editing. Inventory routes and controls in index.template.html, public/app.js, server.mjs and build.mjs. For each user-facing feature record its entry point, selection state, upstream source, browser/server/static execution path, update rule, persistence and degraded state. Include the tray, research, manual, council contacts, exports, installation and offline navigation. Identify any orphaned control with an actual click path.

Capture the deployed build ID and a frozen public fixture. Run the design scan in a clean checkout and compare its findings with the current noisy worktree. Restore narrow exclusions for private and temporary paths where appropriate. Demonstrate with git check-ignore and the scan file list. Keep historical public data and earned assets intact. Document the intentional styles from the actual computed styles and project decisions. Use existing Chromium spatial tooling or an isolated browser-test environment. Production dependencies need no change to collect this evidence.

**Exit evidence:** source-to-screen inventory, baseline captures on a populated board, repeatable test commands, known failures, and a list of items deliberately preserved. Score a task by whether the person finds the right evidence and completes the action.

### 2. Repair data trust from acquisition to decision

Start with MET warnings, DID/iHYDRO, NREB/API and modelled weather and air. Then cover forecasts, tide, imagery, news, council notices and citizen reports using the same inventory. Trace transport errors, parse failures, empty successful responses, expired records, missing credentials and partially successful batches. For each source document its identifiers, coverage, units, source time zone, observation or issue time, retrieval time, expected cadence where published, and last-known-good policy. Preserve unknowns. A successful empty warning bulletin and a failed fetch must yield different board states.

Use the existing public/data-health.js, public/met-weather.js, public/haze.js and climate validators. Start with small shared decisions where server and browser demonstrably disagree. Carry the same interpretation into the header, map, KPI evidence, flood action panel, source matrix and exported brief. Check agency scale, model scale, jurisdiction and timestamp before assigning a band or action. Retain original notices alongside labelled translated summaries. Preserve publication times on news and visibly distinguish unverified reports from instrument readings.

Check the bake as a transaction across dashboard JSON, layer files, health, manifest and HTML. Reuse build.mjs, site-build.mjs and their existing hash/receipt rules. Record exactly which version and source age a retained layer represents. Validate the fallback into an old committed snapshot and a returning browser after an update. Expose the board's four-hour scheduled refresh alongside individual observation times. Optional services can stay unavailable with a truthful status and working official link.

**Exit evidence:** replay fresh, stale, partial, offline, valid zero, malformed time, cross-midnight MYT, failed then recovered, and overlapping-request fixtures through server response, baked Pages and browser recovery. Changing scope or refreshing during a slow request must never paint the prior selection. An unavailable warning source cannot produce an all-clear or an unqualified count of active local warnings anywhere, including copied text.

### 3. Make map and digital-twin claims inspectable

Follow a gauge click through the selected station, its recorded coordinates, drainage join, highlighted reach and evidence panel. State the matching method and limitations. A connected reach permits a topology claim. Direction, travel time, depth and walkable routes require independent supporting evidence. Leave unmatched localities searchable and unpinned. Give observed levels, forecasts, historical zones, land-cover change, infrared imagery and basemap imagery distinct labels and dates. Where acquisition time or cloud coverage is unknown, say so.

Inspect public/building-geometry.js, public/building-tiles.js, public/buildings-3d.js, public/regional-buildings.js and scripts/arnis. Apply one shared explicit-height eligibility rule across tile validation, render, selection text, legends and regenerated artifacts. Read existing heightSource tags so previously baked estimated numbers cannot regain authority on an older client path. Retain floor counts as attributes. For Assembly parts and roofs allow only explicit geometry and compatible measured units. Explain this convention in all three languages.

**Exit evidence:** a default-height footprint and a levels-only footprint remain flat and selectable, while an explicitly dimensioned feature renders at its stated height. Test the real pilot, a regional tile and Assembly selection. Compare 2D/3D place identity, tile failure, hash mismatch, failed satellite request, zoom limits, rapid toggle, resize and return to 2D. Record downloaded bytes and retained tiles against the loader's existing budgets. The map remains usable after an optional layer fails.

### 4. Recompose the board around three complete journeys

1. **Duty officer.** Start at Padawan, inspect the highest-priority condition, select its station or bulletin, verify age and scope, then copy a shift brief. Put an urgent verified condition and an unavailable critical source where an officer can distinguish them without opening the full source list.
2. **Resident.** Find a locality or ward, see which evidence applies there, switch language and open official guidance. Keep the original source one action away. Verify both a locality with source coordinates and a directory-only locality.
3. **Returning operator.** Restore a saved language and text size, switch jurisdictions or 2D/3D, reopen Tools or a tray, and dismiss it with keyboard or touch. Preserve selected place and focus. Sharing or copying should export the place the operator actually chose.

Modify index.template.html, reading.css, affected rules in styles.css and the responsible render functions. Use the template renderer for generated HTML/headers. Consolidate a contradictory rule only after reproducing its effect. Put details beside their source reading, show meaningful risk once per decision point, and size controls to complete labels. Translate controls, evidence, missing-data explanations, the manual and sharing flows together. Back out a UI change that hides a warning, disconnects an action, loses a map or makes the operator reduce text to finish.

**Exit evidence:** compare 320, 390, 768, 1024, 1440 and wide desktop views, plus changed breakpoint neighbors, in EN/BM/ZH. Include enlarged text, 200% browser zoom, keyboard, visible focus, reduced motion and touch. Inspect opened Tools, layers, haze guidance, long headlines, 3D failure, the evidence tray and the share flow. For each defect, record the before/after dimensions, selector, and action. Use 390×844 map start at about 77px as a historical reference, then set a current budget from the same content. Keep each ordinary chrome bar within the project’s 56px target and aim for at least 60% usable first-screen map area on desktop. Long urgent text may expand in full. For expanded layers require label scroll width within its control, every button reachable and zero page-level horizontal overflow. Restore the old fault on a throwaway fixture and show that the new check fails. An independent reviewer signs off on screenshots and task completion.

### 5. Harden and release the complete system

Review external feed fields into HTML, map popups and copied text, link scheme validation, third-party script integrity, generated CSP, static file boundaries and public artifact contents. Audit root and separately locked tool dependencies. Scan the actual deploy directory with credentials redacted. Verify that optional ingestion or archival credentials remain server-side. Test a returning service worker, offline navigation, an unknown URL, unavailable tiles, bounded retries and simultaneous refreshes. Check payload size and time to first useful map action on a throttled phone against the baseline. Keep archive and satellite processing outside the interactive request path.

Run the full Node suite, the project design scan, the frozen enforcing spatial gate and portable floor. Run a full bake in an isolated checkout and confirm the dashboard, health and manifest agree. Open the exact staged build and repeat all three journeys. Preserve the previous known-good deployment and practice restoring it in preview. Publish through the existing main/Pages workflow after independent review. On the public domain verify the asset ID, loaded board, actual geometry, one source timestamp end to end, fresh and returning clients, HTTPS headers and real 404. If verification fails, restore the previous compatible release and record the failed acceptance case.

**Deliverables:** small linked commits, source/feature inventory, reviewed before/after evidence, fixture and browser results, release ID and rollback target. Record remaining upstream outages by source and time. Separate these from product defects so the municipal team knows who can act.

## Approval requested

Approve staged repair of the existing dashboard, the explicit-height-only 3D rule and one shared interpretation of source status across UI and exports. The main visible trade-off is that most regional buildings will appear as flat footprints. Source geometry and known dimensions remain available. Scope covers the existing Padawan system and its current integrations. New paid feeds, provider accounts, a backend migration or a change from local task marks to municipal dispatch would require a separate decision.

After approval, GPT‑6.2 Sol can implement these stages. The first deliverable is the frozen baseline and source inventory. The final release requires the independent review and production checks above.
