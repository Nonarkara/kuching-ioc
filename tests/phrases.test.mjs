import test from "node:test";
import { classifyRainRegime } from "../public/rain-regime.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PHRASES, sayPhrase, LAYER_NAMES, URBAN_LAYERS, HELP_KEYS, HELP_MARKS } from "../public/data.js";

test("every fixed phrase has Malay and Chinese, and still matches what the server sends", () => {
  const source = readFileSync("server.mjs", "utf8") + readFileSync("public/data.js", "utf8").split("export const PHRASES")[0]
    + readFileSync("public/app.js", "utf8");
  for (const [en, said] of Object.entries(PHRASES)) {
    assert.equal(said.filter(Boolean).length, 2, en);
    assert.ok(source.includes(`"${en}"`), `"${en}" is no longer sent; its translation is dead`);
  }
  for (const layer of URBAN_LAYERS) for (const lang of ["ms", "zh"]) assert.ok(LAYER_NAMES[lang][layer.id], `${layer.id} ${lang}`);
  for (const row of [...HELP_KEYS, ...HELP_MARKS]) assert.ok(row.every(Boolean), row[0]);
});

test("active-storm and wind evidence is said in Malay and Chinese, numbers intact", () => {
  const wind850 = { speedMean: 9.1, dirMean: 40 };
  const storm = classifyRainRegime({ month: 12, mmdAdvisory: "Tropical storm near Sarawak", kuching: { mslMean24: 1004.2, mslChange24: -3.4 },
    cyclones: [{ name: "TEST", category: "TS", distanceKm: 600, lon: 112, lat: 6 }] }).evidence;
  const wind = classifyRainRegime({ month: 12, kuching: { wind850 }, scs: { wind850 } }).evidence;
  assert.equal(storm.length + wind.length, 5);
  for (const en of [...storm, ...wind]) for (const said of sayPhrase(en)) {
    assert.notEqual(said, en);
    for (const n of en.match(/-?\d+(\.\d+)?/g) || []) assert.ok(said.includes(n), `${said} lost ${n}`);
  }
});

test("app.js imports from data.js exactly what it uses", async () => {
  const app = readFileSync("public/app.js", "utf8");
  const [block, names] = app.match(/const \{([^}]+)\} = await import\(__dataUrl__\)/);
  const data = await import("../public/data.js"), rest = app.replace(block, "");
  const wanted = names.split(",").map((n) => n.trim()).filter(Boolean);
  for (const n of wanted) assert.ok(n in data, `${n} is not exported`);
  for (const n of Object.keys(data)) if (new RegExp(`(?<!\\w)${n}\\(`).test(rest)) assert.ok(wanted.includes(n) || new RegExp(`function ${n}\\b|const ${n}\\b`).test(rest), `${n} is called but not imported`);
});
