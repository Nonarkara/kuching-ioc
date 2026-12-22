# Independent audit of 4aac618 and improvement plan (13 Dec 2026)

Auditor: Claude (did not build this release). URL: kuching.nonarkara.org, build 4aac618e, bake 2026-12-12T17:37Z.
Rendered at 1920, 1440, 1280, 1041, 768, 390, 320. Verdict: **REVISE** (layout sound; the headline warning is not).

## Confirmed from the builder's report
Live build 4aac618; CI green; 210/210 tests; map 61.7% at 1440x900; phone map starts at 77px; zero horizontal
overflow at every width; zero console errors; Tools menu opaque and on top at 1440 and 390.
Not re-tested: 508-piece Assembly view, keyboard focus paths, task persistence.

## Findings
| ID | Sev | Evidence |
|---|---|---|
| F1 False alarm | S0 | server.mjs:3894 `peakCms` = max of `river_discharge_max` (wettest ensemble member, 10 days). server.mjs:2470 scores 50 = "Get ready" when >= 250. Live: main forecast 106-123, worst-member 301.7, 8/8 gauges normal, 0 mm rain. Checklist then says "Raise valuables / electrics in Desa Wira". 29 Nov bake: main 152.5, shown 439.6. The 250 threshold cites no source. |
| F2 Mislabelled number | S0 | app.js:4754 chip "Flow 115->302", tooltip "River flow now to today's peak". It is today's main run -> a 10-day worst member. Two different statistics joined by an arrow. Same value: app.js:2472, 3638. |
| F3 CLAUDE.md reverted | S1 | cd7d059 / merge 9169729 restored the June file. It says Fly.io, GitHub Pages, edit index.html (generated), JetBrains Mono, rounded "Liquid Glass" HUD. Good copy: `git show 1a60e9e:CLAUDE.md`. |
| F4 Unsourced boundaries | S1 (GSH) | Council outlines are 8-16 hand-typed points (data.js:33-45, "fallbackPolygons"). mpp_wards.json: 10 wards, 8-11 points each, empty meta, no source. app.js:4865 calls them "official". They decide which ward a gauge "belongs" to. The builder's "fabricated boundaries are gone" is true for flood history only. |
| F5 Shelter coordinates | S1 (GSH) | server.mjs:2069 "Coords approximate": 1.42,110.30 / 1.55,110.35 / 1.42,110.15, two for shelters with no named building. UI links by name, so no pin is drawn; the numbers still ship in the public JSON. |
| F6 River layer frozen | S1 | Drainage retrieved 29 Nov. overpass-api.de answers this Mac "permanently banned". Transit and land use still refreshed from CI on 12 Dec. |
| F7 Feeds down | S2 | Offline/unavailable: rain-regime, mpp-coverage, jkm-pps, nasa-firms, doe-apims, service ledger. "Who covers" opens to one line. "Economy" opens to 4 FX boxes in a 207px pane. |
| F8 Map below 60% | S2 | 56.0% at 1280x800, 50.6% at 1041x800 (verdict bar wraps to 57px). 768: verdict block 115px for one line and four chips. |
| F9 Phone length | S2 | 7,193px at 390x844 = 8.5 screens; situation rail 3,054, tray 1,925. The reason for "Get ready" is below the first screen. |
| F10 Jargon / trust | S2 | "01 OBSERVATION IN PAYLOAD", "readings in payload", "Warnings unverified", two "Get ready" on one screen; date breaks as "13- / 12-2026". |

Dismissed: 27 SP-13 "covered control" hits from slop-check are controls inside the closed Map layers menu (10/10 invisible).
MP-01 and the dialog LG-01 hits are the checker misreading the map element and a dialog that holds a logo.

## Plan
**Phase 1 - stop the false alarm (first, alone).**
1. Headline rises only on gauges, observed/forecast rain, or the main forecast. Never on one ensemble member.
2. Show the worst case separately, named: "Main forecast 123. Wettest of the model runs 302, by 14 Dec."
3. "Raise valuables" requires a gauge at Alert or above. 4. Replace the uncited 250 with a sourced threshold, or state that none exists.
Guard: replay the 29 Nov and 12 Dec payloads; both must not say "Get ready". A gauge at Alert must still raise it. Mutate to prove the test fails.

**Phase 2 - restore the agents' map.** Restore CLAUDE.md from 1a60e9e, re-add the Non-Slop block, update for 4aac618. Guard: test fails if CLAUDE.md names Fly.io or github.io as the live host.

**Phase 3 - honest places.** Label outlines "approximate" in legend and popup; stop assigning gauges to wards by these shapes; drop shelter lat/lon; keep names and phone numbers. Swap in official GIS when MPP supplies it. River lines: one dated static extract, no routine Overpass calls.

**Phase 4 - feeds.** Find the cause of each dead feed; repair or remove its tab. A tab with nothing in it does not appear.

**Phase 5 - layout and words.** Tray height follows content. Verdict bar one line at 1041-1280; compact at 768. Map >= 60% at 1280. Phone: one-line reason under the verb; rail and tray as closed sections, target <= 4 screens. Plain words for F10 in EN/BM/ZH.

Each phase: tests, 26-width gate, deploy, live check, and a reviewer who did not build it.

## Unverified
Full keyboard traversal, 200% browser zoom, screen reader, a real phone, BM/ZH by a fluent reader.

## Status (13 Dec 2026, evening)
All five phases live at 3d114b5. Added on the way: invented fallback readings removed (phase 4).
Measured live: phone 8.5 -> 4.0 screens at 390; 768 verdict 115 -> 68px; map 57.5% at 1280 and 50.6% at 1041 (target 60% missed).
Open: second review of the flood rule; per-reach flow marks; 200/250 m3/s uncalibrated; official MPP boundaries;
JKM relief centres unreachable (source may refuse foreign addresses); BM and Chinese not read by a fluent speaker.
