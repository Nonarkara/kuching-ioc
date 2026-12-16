import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { validContourProduct } from "../public/terrain-contours.js";

const directory = new URL("../public/data/contours/", import.meta.url);

test("the published Batu Kitang surface contours agree with their release manifest", async () => {
  const [manifestBytes, geometry] = await Promise.all([
    readFile(new URL("batu-kitang-v1.json", directory)),
    readFile(new URL("batu-kitang-v1.geojson", directory)),
  ]);
  const manifest = JSON.parse(manifestBytes);
  const contours = JSON.parse(geometry);
  const [west, south, east, north] = manifest.bounds;
  const inside = ([lon, lat]) =>
    Number.isFinite(lon) && Number.isFinite(lat) &&
    lon >= west && lon <= east && lat >= south && lat <= north;

  assert.equal(validContourProduct(manifest, contours), true);
  assert.equal(manifest.type, "digital-surface-model");
  assert.equal(manifest.horizontalCrs, "EPSG:4326");
  assert.equal(manifest.verticalCrs, "EPSG:3855");
  assert.ok(inside(manifest.point));
  assert.equal(manifest.coverage.type, "Polygon");
  assert.equal(manifest.coverage.coordinates.length, 1);
  assert.ok(manifest.coverage.coordinates[0].every(inside));
  assert.equal(manifest.bytes, geometry.length);
  assert.equal(manifest.sha256, createHash("sha256").update(geometry).digest("hex"));
  assert.equal(contours.type, "FeatureCollection");
  assert.equal(contours.attribution, manifest.attribution);
  assert.equal(contours.licenseNotice, manifest.licenseNotice);
  assert.equal(contours.licenseUrl, manifest.licenseUrl);
  assert.equal(contours.features.length, manifest.featureCount);
  assert.ok(manifest.featureCount > manifest.indexFeatureCount);
  assert.ok(manifest.indexFeatureCount > 0);
  assert.equal(contours.features.filter(({ properties }) => properties.index).length, manifest.indexFeatureCount);

  for (const { geometry: line, properties } of contours.features) {
    assert.equal(line.type, "LineString");
    assert.ok(line.coordinates.length > 1 && line.coordinates.every(inside));
    assert.ok(Number.isInteger(properties.elevationM));
    assert.equal(properties.elevationM % manifest.intervalM, 0);
    assert.equal(properties.index, properties.elevationM % manifest.indexIntervalM === 0);
  }
  contours.features[0].geometry.coordinates[0][0] = west - 0.01;
  assert.equal(validContourProduct(manifest, contours), false);
});
