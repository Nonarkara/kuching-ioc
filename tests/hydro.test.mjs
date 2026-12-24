import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyHydroBand, findCuratedHydro, keepLastReadings, mergeHydro, parseIhydroMapMarkers } from "../hydro.mjs";

// The page DID published on 13 Dec 2026, marker rows only.
const page = readFileSync(new URL("./fixtures/ihydro-map-2026-12-13.html", import.meta.url), "utf8");
const server = readFileSync(new URL("../server.mjs", import.meta.url), "utf8");
const a = server.indexOf("const SARAWAK_HYDRO_STATIONS = ["), CURATED = new Function(`${server.slice(a, server.indexOf("\n];", a) + 3)}; return SARAWAK_HYDRO_STATIONS;`)();
const load = (html = page) => new Map(mergeHydro(parseIhydroMapMarkers(html), CURATED).map((s) => [s.id, s]));
const row = (name) => page.split("\n").find((l) => l.includes(`'${name}-`));
const withRow = (name, from, to) => { const old = row(name); assert.match(old, from); return page.replace(old, old.replace(from, to)); };

test("each gauge carries its own reading and marks, as DID published them", () => {
  for (const [id, name] of [["kuala-maong", "Kuala Maong"], ["maong-tengah", "Maong Tengah Kiri"], ["batu-kitang", "Batu Kitang Telemetry"], ["desa-wira", "Desa Wira"], ["satok", "Satok B"]]) {
    const raw = page.split("\n").find((l) => l.includes(`'${name}`)), s = load().get(id);
    assert.ok(raw, name);
    assert.equal(s.waterLevelM, Number(/Latest WL : (-?[\d.]+)/.exec(raw)[1]), name);
    assert.equal(s.thresholds.danger, Number(/Danger Level: ([\d.]+)/.exec(raw)[1]), name);
    assert.equal(s.basin, "Sungai Sarawak");
  }
  assert.notEqual(load().get("kuala-maong").thresholds.danger, load().get("maong-tengah").thresholds.danger);
});
test("Kuala Maong at its own Danger mark reads Danger under its own name", () => {
  const m = load(withRow("Kuala Maong", /Latest WL : [-\d.]+/, "Latest WL : 2.95"));
  assert.deepEqual([m.get("kuala-maong").band, m.get("kuala-maong").waterLevelM, m.get("maong-tengah").band], ["danger", 2.95, "normal"]);
});
test("all eight Padawan gauges are found, and no gauge appears twice", () => {
  const all = [...load().values()];
  assert.equal(all.filter((s) => s.focus === "padawan" && s.waterLevelM != null).length, 8);
  assert.equal(new Set(all.map((s) => s.name)).size, all.length);
  assert.equal(findCuratedHydro("Ulu Maong", CURATED), null); assert.equal(findCuratedHydro("RTB Bau", CURATED), null);
});
test("sensor faults are no reading, never Normal and never an alarm", () => {
  for (const bad of ["-999.00", "99.99"]) {
    const s = load(withRow("Batu Kitang Telemetry", /Latest WL : [-\d.]+/, `Latest WL : ${bad}`)).get("batu-kitang");
    assert.deepEqual([s.band, s.waterLevelM, s.suspectLevelM], ["reference", null, Number(bad)]);
  }
});
test("unreadable, zero or mistyped marks fall back to the ones on record", () => {
  const known = CURATED.find((s) => s.id === "batu-kitang").thresholds;
  for (const [from, to] of [[/(Alert|Warning|Danger) Level: [\d.]+/g, "$1 Level: -"], [/(Alert|Warning|Danger) Level: [\d.]+/g, "$1 Level: 0.00"], [/Alert Level: [\d.]+/, "Alert Level: 0.30"]]) {
    const s = load(withRow("Batu Kitang Telemetry", from, to)).get("batu-kitang");
    assert.deepEqual([s.thresholds.alert, s.thresholds.danger, s.band], [known.alert, known.danger, "normal"]);
    assert.equal(load(withRow("Batu Kitang Telemetry", from, to).replace(/(Batu Kitang[^\n]*Latest WL : )[-\d.]+/, "$16.20")).get("batu-kitang").band, "danger");
  }
});
test("bands change exactly at the published marks", () => {
  const t = { normal: 1, alert: 3, warning: 4.5, danger: 5 };
  assert.deepEqual([2.99, 3, 4.49, 4.5, 4.99, 5].map((l) => classifyHydroBand(l, t)), ["normal", "alert", "alert", "warning", "warning", "danger"]);
  for (const bad of [null, undefined, NaN]) assert.equal(classifyHydroBand(bad, t), "reference");
  assert.equal(classifyHydroBand(6, { alert: null, danger: null }), "reference");
});
test("recorded rain is read from the page", () => {
  const s = load(withRow("Batu Kitang Telemetry", /Daily RF : [-\d.]+/, "Daily RF : 92.5")).get("batu-kitang"); assert.equal(s.rainfallTodayMm, 92.5);
});
test("two published gauges can never share one record", () => {
  const known = [{ id: "a", name: "River A", matchKeys: ["river a"], thresholds: { alert: 3, warning: 4, danger: 5 } }];
  const marks = { normal: 0, alert: 1, warning: 2, danger: 3 }, out = mergeHydro([{ name: "River A", waterLevelM: 2.5, thresholds: { ...marks } }, { name: "River A Upper", waterLevelM: 0.1, thresholds: { ...marks } }], known);
  assert.deepEqual(out.map((s) => [s.id, s.waterLevelM]), [["a", 2.5], ["river-a-upper", 0.1]]);
});

test("when the river site is down, readings under a day old stay with their own time", () => {
  const now = Date.parse("2026-12-24T12:30:00+08:00");
  const blank = [{ id: "a", waterLevelM: null, observedAt: null }, { id: "b", waterLevelM: null, observedAt: null }];
  const out = keepLastReadings(blank, [
    { id: "a", waterLevelM: 2.4, band: "normal", observedAt: "24-12-2026 09:45", rainfallTodayMm: 60 },
    { id: "b", waterLevelM: 9, band: "danger", observedAt: "23-12-2026 09:45" },
    { id: "c", waterLevelM: 1, band: "normal", observedAt: "24-12-2026 13:45" },
  ], now);
  assert.deepEqual(out.map((s) => [s.id, s.waterLevelM, s.observedAt, s.rainfallTodayMm]), [["a", 2.4, "24-12-2026 09:45", null], ["b", null, null, undefined]]);
});
