import test from "node:test";
import assert from "node:assert/strict";
import { reliefCentrePayload, reliefCentreSourceSummary } from "../relief-centres.mjs";
import { parseStationModelRain, stationModelRain } from "../public/station-rain.js";
import { buildWaterwayNetwork, connectedWaterways } from "../public/waterway-context.js";
import { buildHealthPayload } from "../public/data-health.js";

test("JKM distinguishes failure, valid empty and active centres without map coordinates", () => {
  const missing = reliefCentrePayload(null);
  assert.deepEqual([missing.localOpen, missing.sarawakOpen, missing.items.length], [null, null, 0]);
  assert.match(reliefCentreSourceSummary(missing), /count unavailable/);
  assert.doesNotMatch(reliefCentreSourceSummary(missing), /0/);
  const empty = reliefCentrePayload({ points: [] });
  assert.equal(empty.localOpen, 0);
  assert.match(reliefCentreSourceSummary(empty), /districts: 0/);
  const real = reliefCentrePayload({ points: [
    { id: "a", name: "Kuching Community Hall", daerah: "Kuching", latti: "1.48", longi: "110.34", mangsa: "0" },
    { id: "b", name: "Bau Hall", daerah: "Bau", latti: "", longi: null },
    { id: "c", name: "Miri Hall", daerah: "Miri" },
  ] });
  assert.equal(real.localOpen, 2);
  assert.equal(real.sarawakOpen, 3);
  assert.equal(real.items[0].evacuees, 0);
  assert.equal(real.items[1].evacuees, null);
  assert.equal(real.items[1].lat, null);
  assert.equal(reliefCentrePayload({ points: [null] }).localOpen, null);
});

test("station model matches dated fields through Kuching midnight and preserves genuine zero", () => {
  const fetchedAt = "2026-06-14T16:05:00Z";
  const input = { time: ["2026-06-13", "2026-06-15", "2026-06-16"], precipitation_sum: [99, 0, null] };
  const rainfallModel = parseStationModelRain(input, fetchedAt);
  assert.deepEqual(rainfallModel, { provider: "Open-Meteo", fetchedAt, yesterday: null, today: { date: "2026-06-15", mm: 0 }, tomorrow: null });
  assert.equal(stationModelRain({ rainfallModel }, "today", Date.parse(fetchedAt)).mm, 0);
  assert.equal(stationModelRain({ rainfallModel }, "today", Date.parse("2026-06-15T16:00:00Z")), null);
  assert.equal(parseStationModelRain({ time: input.time, precipitation_sum: [] }, fetchedAt), null);
});

const line = (id, coordinates, properties = {}) => ({ id, properties, geometry: { type: "LineString", coordinates } });
const station = { lon: 110.32, lat: 1.41 };
const fetchedAt = "2026-11-29T13:18:09.382Z";

test("waterway matching uses point-to-line distance and reversing coordinates preserves membership", () => {
  const features = [
    line("first", [[110.28, 1.41], [110.36, 1.41]], { name: "Test reach" }),
    line("second", [[110.36, 1.41], [110.36, 1.43]]),
    line("crosses", [[110.34, 1.385], [110.34, 1.445]]),
  ];
  const match = (lines) => connectedWaterways(station, buildWaterwayNetwork(lines), { fetchedAt });
  const forward = match(features);
  assert.deepEqual(forward.segmentIds, ["first", "second"]);
  assert.equal(forward.snapSegmentName, "Test reach");
  assert.equal(forward.snapDistanceKm, 0);
  assert.equal(forward.sourceFetchedAt, fetchedAt);
  const backward = match(features.map((f) => line(f.id, [...f.geometry.coordinates].reverse(), f.properties)));
  assert.deepEqual(backward, forward);
});

test("non-connected coincident nodes are ambiguous when OSM IDs disagree", () => {
  const features = [
    line("first", [[110.28, 1.41], [110.32, 1.41]], { osmNodeIds: [1, 2] }),
    line("second", [[110.32, 1.41], [110.32, 1.44]], { osmNodeIds: [3, 4] }),
  ];
  const match = () => connectedWaterways(station, buildWaterwayNetwork(features));
  assert.equal(match().status, "ambiguous");
  assert.equal(match().segmentIds, undefined);
  features[1].properties.osmNodeIds = [2, 4];
  assert.deepEqual(match().segmentIds, ["first", "second"]);
});

test("health uses typed partial, unavailable, retained and unconfigured source states", () => {
  const receipt = buildHealthPayload({
    apims: { status: "offline", tokenMode: "demo", updatedAt: fetchedAt },
    rainRegime: { status: "partial", updatedAt: fetchedAt },
    reliefCentres: { status: "unavailable" },
    mppCoverage: { status: "retained" },
    sources: [{ id: "rain-regime", status: "offline" }, { id: "mpp-coverage", status: "reference" }],
  });
  const sources = Object.fromEntries(receipt.sources.map((s) => [s.key, s]));
  assert.equal(sources["rain-regime"].status, "partial");
  assert.equal(sources["rain-regime"].fetched_at, fetchedAt);
  assert.equal(sources["doe-apims"].status, "unconfigured");
  assert.equal(sources["doe-apims"].fetched_at, null);
  assert.equal(sources["jkm-pps"].status, "unavailable");
  assert.equal(sources["mpp-coverage"].status, "retained");
});
