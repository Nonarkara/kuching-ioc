# Padawan renewal verification

The approved Astra plan covers the duty officer, resident and returning operator. The release starts from ec90126. The work uses the existing Pages app, Node bake and upstream sources.

| Entry | Data and state | Degraded behavior checked |
|---|---|---|
| Map, gauge, water path | DID observations, OSM drainage, ward directory and source dates | An incomplete or old gauge observation prompts verification. A drainage connection conveys mapped topology. Travel time is labelled as a model result when supplied. |
| MET bulletin, KPI and brief | Government weather adapter, bulletin validity windows, regional text matches, retrieval timestamp | Null confirmed count for partial, stale and offline states. Valid empty response stays distinct. An older weather directive remains available in supporting evidence and leaves the actionable list. |
| Haze and environment | NREB station time, other official readings and labelled Open-Meteo estimates | APIMS uses the station observation. Its retrieval time remains a separate field. |
| Flood history and gauge evidence | Historical named records with original source notes and current point observations | No artificial flood boundaries are painted. Ten named historical records remain available in the evidence dialog. |
| Localities, authority and export | MPP directory links, evidence and selected locality or gauge | An unverified position stays unpinned. The copied brief names the selected locality or gauge and includes source and time. |
| Today's actions | First interactive task, stable task key and browser storage | Open Tools, activate Today's actions, press Enter, reload and check that the same directive remains active. No council task was submitted. |
| 3D, Assembly and Arnis | Source dimensions and footprints, bounded regional tiles, source manifests, separate Arnis download | Missing dimensions remain flat. Roof figures remain inspectable. A fabricated apex and estimated building mass are excluded. |
| Outlook, sources, research and manual | Existing panels, authored methods, locale setting and browser text size | Desktop tray opens on request. Same charts and source links are available from the tabs. |
| Pages, native server and offline entry | HTML, generated CSP, health, build manifest, dashboard JSON, layer digests, service worker and 404 | The bake records retained layers and their original timestamps. The public board shows a scheduled four-hour target, while observed CI runs can be farther apart. |

## Evidence before release

- Live baseline ec90126 reported 41 sources and an unavailable official-warning feed. Public MET responded during the follow-up check.
- Independent source inspection verified the warning logic and 3D code. Focused tests included real Assembly input and all 696 regional tile hashes.
- The isolated build succeeded in 104.6 seconds. It retained 668 drainage features after a retrieval failure. Dashboard, health, manifest, all six layer hashes, HTML version and CSP agreed.
- The full generated-public scan identified one benign browser storage identifier. The generated bake receipts and HTML had zero secret findings. npm audit reported zero vulnerabilities in the root and Arnis locks. The audit covered installed packages and observed delivery configuration.
- The phone baseline measured map top 77 px and height 734 px at 390 × 844 with no document horizontal overflow. Native staged testing confirmed direct task focus and persistence, plus the flood history dialog and its ten records.
- Initial independent screenshots exposed a translucent Tools panel at 320, 390 and 1024 px and a desktop map limited to about 821 × 496 by the open outlook and side rails. The revised Tools surface is opaque. The desktop tray opens from its tabs and toggle. Use the independent retest and final spatial receipt for verification.
- The clean design scan exits successfully under the existing baseline. Advisory findings remain in legacy CSS and accessibility. The browser-profile noise is gone. Existing findings have not been marked as newly approved.

Deployment uses the existing main workflow. The previous public revision is ec90126. If a launch fails, restore that exact Cloudflare Pages deployment while keeping the evidence from the failed release.

The final independent review measured 61.66% map coverage at 1440 × 900, up from 31.4%. Enter opens the complete Brief & news rail and closes it again while keeping focus. The 390 × 844 map starts at 77 px and fills 83.22% of the viewport, with its controls visible. Across 320, 390, 1024 and 1440 px, expanded Tools and map-layer controls fit their widths. The long verdict was replaced with a complete action and keeps its detailed qualification with the gauge reading. The two browser comparisons falsify the original Tools overlap and undersized desktop map.

The independent resident check opened Pangkalan Empat from Localities, found the MPP and Talikhidmat links, and verified that both Escape and Close return keyboard focus to the same evidence control after the list redraws. An empty task list offers a direct link to the official bulletin. The real Assembly asset and all 696 regional tile hashes passed their loader tests. Software WebGL did not complete the separate interactive Assembly round trip within its time limit.
