import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { floodActionRule, isLocalFloodNews, summariseDischarge } from "../flood-action.mjs";

const cases = JSON.parse(readFileSync(new URL("./fixtures/flood-false-alarms.json", import.meta.url)));
const replay = (c, change = {}) => floodActionRule({
  infobanjir: { status: "live", stations: structuredClone(change.stations || c.stations) },
  weather: change.weather || c.weather,
  floodForecast: summariseDischarge(change.forecast || c.forecast),
  metWarnings: null, news: { items: change.news || c.news },
}, new Date(c.generatedAt));
const RAISE = /raise valuables/i;

for (const [day, c] of Object.entries(cases)) {
  test(`${day}: a calm basin no longer says "${c.shippedVerb}"`, () => {
    assert.equal(c.shippedVerb, "Get ready", "fixture must be a real false alarm");
    const r = replay(c);
    assert.equal(r.band, "watch");
    assert.ok(!r.checklist.some((x) => RAISE.test(x)));
    assert.match(r.reason, /Main river forecast peaks at .* wettest model run/i, "the possibility stays visible, under its own name");
  });
  test(`${day}: one real gauge at Alert raises the headline; Warning and Danger raise it further`, () => {
    const at = (band) => replay(c, { stations: c.stations.map((s, i) => i ? s : { ...s, band, bandLabel: band }) });
    assert.equal(at("alert").band, "prepare");
    assert.ok(at("alert").checklist.some((x) => RAISE.test(x)));
    assert.equal(at("warning").band, "act");
    assert.equal(at("danger").band, "act");
  });
}

const calm = cases["2026-12-12"];
test("the main forecast and heavy rain can still raise the headline, without telling residents to move belongings", () => {
  const high = replay(calm, { forecast: calm.forecast.map((d, i) => i === 3 ? { ...d, dischargeCms: 260 } : d) });
  const wet = replay(calm, { weather: { status: "live", nextHours: [], daily: { rainTotalMm: 60 } } });
  for (const r of [high, wet]) { assert.equal(r.band, "prepare"); assert.ok(!r.checklist.some((x) => RAISE.test(x))); }
});
test("missing gauges are described as missing, never as below Alert", () => {
  const r = replay(calm, { stations: [], weather: { status: "live", nextHours: [], daily: { rainTotalMm: 60 } } });
  assert.match(r.checklist[0], /No recent reading has reached/);
});
test("peak is the main forecast; the ensemble maximum keeps its own field", () => {
  const s = summariseDischarge(calm.forecast);
  assert.deepEqual([s.todayCms, s.peakCms, s.worstCaseCms], [115.1, 122.9, 301.7]);
  assert.deepEqual(summariseDischarge([]), { todayCms: null, peakCms: null, peakDate: null, worstCaseCms: null, worstCaseDate: null });
});
test("news elsewhere, or a crowd, is not local flood evidence", () => {
  assert.ok(!isLocalFloodNews("Enam rumah panjang, sekolah dan gereja terjejas akibat banjir di Miri"));
  assert.ok(!isLocalFloodNews("Lebih 30,000 banjiri SKS Serian, bukti pendekatan Kerajaan Sarawak"));
  assert.ok(isLocalFloodNews("Flash floods hit Batu Kawa after heavy rain"));
  assert.ok(isLocalFloodNews("Banjir kilat di Kuching"));
});
