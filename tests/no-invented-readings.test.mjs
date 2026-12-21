import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { noAir, noAircraft, noRates, noWeather, rainNext6h } from "../public/no-reading.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const numbers = (v) => (typeof v === "number" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(numbers) : []);

test("a failed feed carries no number at all", () => {
  for (const f of [noWeather(), noAir(), noAircraft(), noRates(), noWeather("degraded")]) { assert.deepEqual(numbers(f), []); assert.notEqual(f.status, "live"); }
});
test("no forecast is not a dry forecast", () => {
  assert.equal(rainNext6h(noWeather()), null); assert.equal(rainNext6h(null), null);
  assert.equal(rainNext6h({ nextHours: [{ precipitationMm: 0 }, { precipitationMm: 1.25 }] }), 1.3);
});
test("the invented aircraft, weather, air and rates are gone from both tiers", () => {
  const code = read("server.mjs") + read("public/app.js") + read("public/data.js");
  for (const x of ["AK5202", "MH2522", "FY5354", "arrivals24h", "Heat with convective rain risk", "0.2174", "airport spillover"]) assert.ok(!code.includes(x), x);
});
test("the stored snapshot shows no aircraft unless the feed was live", () => {
  const p = JSON.parse(read("public/api/dashboard.json"));
  if (p.airport.status !== "live") { assert.equal(p.airport.liveFlights.length, 0); assert.equal(p.airport.movements.totalTracked, null); }
  for (const k of ["weather", "air"]) if (p.climate[k].status !== "live") assert.deepEqual(numbers(p.climate[k]), []);
});
test("MPP's stored zones are complete, dated, and carry no personal phone numbers", () => {
  const c = JSON.parse(read("data/retained/mpp-coverage.json")), s = JSON.parse(read("data/retained/mpp-service.json"));
  assert.deepEqual([c.drain.items.length, c.trees.items.length, c.refuse.items.length], [31, 8, 67]);
  for (const d of [c, s]) { assert.equal(d.status, "retained"); assert.match(d.updatedAt, /^2026-10-21T/); }
  assert.deepEqual([...new Set((JSON.stringify([c, s]).match(/0\d{1,2}[-\s]?\d{6,8}/g) || []))], ["082-615566"]);
  assert.equal(s.tenders.status, "unavailable", "tenders expire");
});
test("nothing invented ships to the browser, even switched off", () => {
  const shipped = read("public/data.js") + read("public/app.js");
  for (const gone of ["WARD_PROJECTS", "WARD_TENSION", "CCTV_FEEDS", "ILLUSTRATIVE", "contractor: \""]) assert.ok(!shipped.includes(gone), gone);
});
test("an old reading is never counted as read in the last 2 hours", () => {
  const app = read("public/app.js");
  assert.ok(app.includes("${health.count - health.outdatedReadings} of ${health.total} gauges read in the last 2 hours"));
  assert.match(app, /const recent = .*Number\.isFinite\(s\.waterLevelM\) && !observationHealth\(s\)\.uncertain\)\.length/);
  assert.ok(app.includes('data-short="${recent < stations.length}"')); // short of a full set is amber, not green
  assert.match(app, /m < 120\) return/); // past two hours an age is told in hours or days
});
