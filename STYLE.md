# STYLE.md: deliberate choices. Do not strip.

Owner: Non Arkaraprasertkul. Checked against the dashboard styles on 2026-12-12.

Everything here was chosen on purpose. Agents and reviewers read this before any design review, never remove or "fix" what it lists, and ask the owner if a choice seems to cause a real problem (contrast, legibility, a broken layout). This file beats every generic rule, including Non-Slop's.

## Type

- Helvetica Neue, Helvetica and Arial for numbers, reading and controls. Use PingFang SC and Microsoft YaHei for Chinese. Retain the Georgia stack where the display treatment calls for it.
- TEXT + raises reading sizes. Labels and source qualifications may wrap.

## Colour

- Warm paper #f6f5f2, ink #20242c and civic navy #1f4e79 for links and map controls.
- Night mode uses slate #0e1319 and steel blue #8fb8d6.
- Red, amber and green communicate severity. Pair each with a word or an index band.

- 3D shophouse rows alone use Sanzo Wada plate 246 (owner, 25 Dec 2026): Sulphur Yellow, Cinnamon Buff and Corinthian Pink walls, Brick Red roofs. Never in the interface, where red and amber mean severity.

## Devices

- Square edges, hairline separators and restrained controls. Keep partner marks and source credits.
- Preserve the legend, ticker and decision charts as operating instruments.

## Layout

- **Bento: space follows rank (owner, 21 Dec 2026).** The board answers three questions in order: do I act, why, what first. On a wide screen the flood tile holds that answer at display size, once; the header keeps its headline only when it says something different. Every other number is body size. Rain and warnings get the widest metric tiles, aircraft the narrowest. The gauge under the reason is the gauge the reason names. Marked with `data-rank` and measured by `scripts/spatial/measure-frozen.sh`. Law: `COMMUNICATION-HIERARCHY.md`.
- Column grid around the map. Enter through the map, read the nearby condition and time, then reach the evidence or official bulletin.
- Longer readings belong in named disclosures. Keep controls and the data they change on the same edge.

## Voice

- English, Bahasa Malaysia and Simplified Chinese. Keep official titles and source records available in their original language. Name a place, the observation and its time before advising an action.

## Protected voice
<!-- Machine-readable: the scanner does not flag these. Historical lines, quotations,
     unusual metaphors, and the story of this project. One per line.
     A phrase under ## Allow is protected the same way.
     - phrase "exact sentence or fragment": why it stays
     - marker "distinctive fragment": why it marks this voice -->
<!-- - phrase "the water came up the soi at four": opening of the field note -->
<!-- - marker "Sanzo Wada": this page is about his colour book -->

## Allow
<!-- Machine-readable: the scanner reports these as ALLOWED. One per line: kind, target, reason.
     Rule ids: `node .non-slop/bin/non-slop.mjs rules`. Access rules can't be allowed away.
     A ## Signature section in AGENTS.md is read too, even while these lines stay commented out.
     Style.md in any case, and a STYLE.md in a subfolder, count. -->
<!-- - rule void: essay pages are a reading column with deliberate margins -->
<!-- - rule cream-terracotta: warm paper and brick red are the house colours -->
<!-- - rule emoji-icons in src/kids/**: playful register for children -->
<!-- - font "Source Serif 4": display face, chosen -->
<!-- - colour #fbf7ef: warm paper ground -->
<!-- - phrase "unlock a vibrant world of colour": the poster line, kept on purpose -->
- rule heavy-image in public/data/alphaearth/**: scientific AlphaEarth satellite rasters
- rule heavy-image in docs/hero-banner.png: README editorial illustration
- rule z-index-guess in scripts/spatial/spatial-falsify.mjs: synthetic fault injector used only in spatial self-tests
- rule hype-copy in server.mjs: "seamless_v4" is the published name of the GloFAS river model, not a claim
