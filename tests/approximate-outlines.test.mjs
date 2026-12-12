import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GAUGE_WARD } from "../public/data.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("public/app.js"), server = read("server.mjs");
const payload = JSON.parse(read("public/api/dashboard.json"));
const NAME = { "batu-kitang": "BATU KITANG", "desa-wira": "TMN DESA WIRA" };

test("every gauge-to-ward link is stated by MPP's own directory", () => {
  for (const [gauge, code] of Object.entries(GAUGE_WARD)) {
    const name = NAME[gauge];
    assert.ok(name, `${gauge} has no directory name to check`);
    const byArea = payload.mppCouncillors.wards.filter((w) => w.area.toUpperCase().includes(name)).map((w) => w.code);
    const byLocality = payload.mppLocalities.items.filter((l) => l.name.toUpperCase().startsWith(name)).map((l) => l.wardCode);
    assert.deepEqual([...new Set([...byArea, ...byLocality])], [code], `${gauge} is not uniquely in ward ${code}`);
    assert.ok(payload.infobanjir.stations.some((s) => s.id === gauge), `${gauge} is not a gauge id`);
  }
});
test("hand-drawn ward shapes answer clicks, never who is responsible for a gauge", () => {
  const uses = app.split("\n").filter((l) => /pointInRing\(/.test(l) && !/function pointInRing/.test(l));
  assert.equal(uses.length, 1, `ward shapes are used for ${uses.length} lookups`);
  assert.match(uses[0], /\[lon, lat\]/);
  assert.doesNotMatch(app, /official MPP ward boundar/i);
});
test("the map calls its outlines approximate, and shelters ship without guessed coordinates", () => {
  assert.match(app, /approximate outline/); assert.match(app, /MPP wards \(approximate\)/);
  const block = server.slice(server.indexOf("const FLOOD_SHELTERS"), server.indexOf("];", server.indexOf("const FLOOD_SHELTERS")));
  assert.doesNotMatch(block, /\b(lat|lon)\b/);
});
