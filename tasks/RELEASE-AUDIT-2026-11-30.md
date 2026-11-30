# Padawan release audit — 30 November 2026

Scope: verify the agents' health/deployment/404/phone work at `0258c01`, repair confirmed defects, and publish through the existing Pages workflow. Existing maps, forecast graphics, source limitations and operational actions remain present.

## Confirmed fixes

- GIS digests still hashed per-fetch `meta.fetchedAt`, defeating the scheduled skip. Hash parsed layer content using the same stamp exclusion as dashboard data. A regression uses the real drainage artifact: timestamp-only changes compare equal; geometry changes differ.
- Bound skips to identical snapshots baked less than one hour ago. An unchanged reading does not justify keeping old warning retrieval receipts indefinitely. At the ordinary four-hour schedule, a fresh bake publishes. Push/manual deployments always publish.
- NREB has a real `takenAt`, contrary to the report's claim that only three sources carry observation times. Health now exports that observation in UTC separately from `fetched_at`.
- Haze source becomes one linked source line followed by a compact localized observation with MYT. Original source timestamp stays in its tooltip. No observation is replaced by fetch time. Source text uses body type and enlarged-text tokens.
- Phone verdict can wrap fully, rather than clipping after two lines; its type now responds to TEXT +.
- Expanded Map layers had a 969px intrinsic width inside a 390px viewport. Constrain the details flex item and allow groups to wrap. Independent review then found shrinking ward-filter labels overlapping; those now wrap as complete content-sized buttons. Dense text controls keep 32px targets with gaps; the isolated haze close control remains 44px.
- The strict spatial probe counted retained rectangles inside closed disclosures as painted content. A marked local visibility patch excludes closed-details content while retaining the first summary and its descendants. Two executable predicate regressions plus independent additional cases cover nested/second summaries. Existing readiness and evidence-overlap patches remain intact; no baseline exception was added.

## Spatial contract and evidence

Column grid; map is the initial entry, with verdict and source as adjacent edge instruments. No decorative motion added. Preserve full qualifications and actions rather than shrinking labels to fit.

Real browser checks: 390×844, 1024×768 and 1440×900. Phone top bands approximately 76px; map starts at 77px. Expanded controls and ward-filter track client/scroll width both 369px. All five ward buttons have matching client/scroll widths. Haze panel approximately 369×179px without internal overflow. Budgets: no expanded-control/ward-label horizontal overflow; haze closed guidance under 220px at default 390px; no verdict clipping. The original expanded controls fail the width budget (969px); the shrinking ward buttons fail the label budget.

Native flows exercised: expand Map layers, enable Haze now, collapse layers, expand public advice, close haze; language switches Bahasa/Chinese; TEXT + (headline measured 17px, full text). Original long unhealthy sentence is no longer subject to a CSS clamp. This is not a claim of every live data branch, 200% browser zoom or full keyboard traversal.

Independent reviewers: `release_review` reproduced and closed the GIS fingerprint defect with executable tests; `msh_release_review` inspected phone/tablet/desktop captures, found the ward overlap and passed the corrected screenshots. Captures are local ignored evidence under `tmp/release-audit/`.

## Cyber hygiene

Recent six-commit Gitleaks scan: no leaks. Full public artifact scan: one finding, verified false positive on the literal localStorage key `DIM_STORAGE_KEY`, not a credential. No suppression added. `npm audit --omit=dev --audit-level=high`: zero installed dependency vulnerabilities (package has no third-party npm runtime dependencies). CDN dependencies are outside that npm result.

Verified live security headers: CSP with hashed inline scripts, frame-ancestors/object-src restrictions, nosniff, referrer policy and permissions policy. Existing security tests cover feed escaping, NREB validation, static directory traversal boundaries, generated CSP and CDN integrity. This bounded audit is not a penetration test or a blanket security clearance.

## Validation and release

206/206 Node tests pass. The measurement tool re-recorded all 26 widths and retained eight existing justified finding types; it dropped three stale reasons for hidden language badges, ground-pulse totals and map-header content. No new exception was added. Portable floor: 26 populated boards, no overflow/overlap. Baseline is not hand-edited. Existing sweep covers the closed board; expanded controls and haze receive the separate browser checks above.

First production verification: CI run `46344900148` passed and live build/health both reported `232fb58c74f82cb6d7e5899573dbfcce`. NREB reported observation `2026-11-30T00:00:00.000Z` independently of retrieval `2026-11-30T03:10:08.260Z`; 41 source records. Final instrument/baseline release is verified in the completion handoff.

PR #10 is already represented on main. No other agent branch is force-pushed or deleted; logo PR #7 remains outside this repair.
