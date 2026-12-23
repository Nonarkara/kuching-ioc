import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PHRASES, LAYER_NAMES, URBAN_LAYERS, HELP_KEYS, HELP_MARKS } from "../public/data.js";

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
