"""Bake the Batu Kitang surface contours from the pinned GLO-30 tile."""
import argparse
import gzip
import hashlib
import json
import math
from pathlib import Path

import contourpy
import numpy as np
import rasterio
from rasterio.features import shapes
from rasterio.transform import Affine
from rasterio.windows import from_bounds
from shapely.geometry import LineString, box, mapping, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely.strtree import STRtree

TILE = "Copernicus_DSM_COG_10_N01_00_E110_00_DEM"
TILE_DIR = f"https://copernicus-dem-30m.s3.amazonaws.com/{TILE}"
SOURCE_URL = f"{TILE_DIR}/{TILE}.tif"
SOURCE_SHA256 = "a84ca168f5269e8f7c130afba9514a13d02d3c40ab9ea8661c11f11a370958f9"
PRODUCT_URL = "https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM"
LICENSE_URL = "https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf"
ATTRIBUTION = (
    "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence "
    "and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; "
    "all rights reserved"
)
LICENSE_NOTICE = (
    "The organisations in charge of the Copernicus programme by law or by delegation "
    "do not incur any liability for any use of the Copernicus WorldDEM-30"
)
VERIFY_POINTS = {
    "Surface grid at Batu Kitang gauge coordinates": (110.2822778, 1.452416667),
    "Pilot southwest hills": (110.272, 1.432),
    "Pilot southeast hills": (110.3, 1.44),
    "Sarawak River urban corridor": (110.3592, 1.5533),
    "Board southwest": (110.14, 1.29),
    "Board southeast": (110.62, 1.29),
    "Board northwest": (110.14, 1.74),
    "Board northeast": (110.62, 1.74),
}
BOUNDS = (110.258, 1.428, 110.306, 1.476)
INTERVAL_M = 10
INDEX_INTERVAL_M = 50
MIN_LENGTH_DEG = 120 / 111_000  # Equatorial pilot. About four source cells.
SAMPLE_ERROR_LIMIT_M = 2


def sampled_elevations(coordinates, raster, transform):
    """Evaluate the four linear triangles used by ContourPy's quad_as_tri."""
    col = (coordinates[:, 0] - transform.c) / transform.a - 0.5
    row = (coordinates[:, 1] - transform.f) / transform.e - 0.5
    c = np.floor(col).astype(int).clip(0, raster.shape[1] - 2)
    r = np.floor(row).astype(int).clip(0, raster.shape[0] - 2)
    x, y = col - c, row - r
    tl, tr, bl, br = (raster[r, c], raster[r, c + 1], raster[r + 1, c], raster[r + 1, c + 1])
    center = (tl + tr + bl + br) / 4
    top = tl + x * (tr - tl) + 2 * y * (center - (tl + tr) / 2)
    bottom = bl + x * (br - bl) + 2 * (1 - y) * (center - (bl + br) / 2)
    left = tl + y * (bl - tl) + 2 * x * (center - (tl + bl) / 2)
    right = tr + y * (br - tr) + 2 * (1 - x) * (center - (tr + br) / 2)
    return np.select(
        [(y <= x) & (y <= 1 - x), (y >= x) & (y >= 1 - x), x <= 0.5],
        [top, bottom, left],
        default=right,
    )


def line_residual(line, elevation_m, raster, transform):
    interval = abs(transform.a) / 4
    coordinates = np.array(line.coords)
    starts, ends = coordinates[:-1], coordinates[1:]
    steps = np.maximum(1, np.ceil(np.linalg.norm(ends - starts, axis=1) / interval).astype(int))
    samples = np.vstack([
        start + (end - start) * np.linspace(0, 1, count + 1)[:, None]
        for start, end, count in zip(starts, ends, steps)
    ])
    elevations = sampled_elevations(samples, raster, transform)
    return float(np.max(np.abs(elevations - elevation_m)))


def valid_area(raster, transform, bounds):
    valid = ~np.ma.getmaskarray(raster)
    # A quad is drawable only when all four samples exist. Anchor its upper
    # left edge at the centre of the upper left pixel, not the pixel corner.
    quads = valid[:-1, :-1] & valid[:-1, 1:] & valid[1:, :-1] & valid[1:, 1:]
    quad_transform = transform * Affine.translation(0.5, 0.5)
    cells = [
        shape(geometry)
        for geometry, _ in shapes(quads.astype("uint8"), mask=quads, transform=quad_transform)
    ]
    return unary_union(cells).intersection(bounds)


def validate_line(line, elevation_m, raster, transform, coverage):
    if line.is_empty or not line.is_simple or not coverage.buffer(1e-7).covers(line):
        raise ValueError("Contour leaves valid source coverage or is self-intersecting")
    residual = line_residual(line, elevation_m, np.ma.getdata(raster), transform)
    if not math.isfinite(residual) or residual > SAMPLE_ERROR_LIMIT_M:
        raise ValueError(f"{elevation_m} m contour departs from the source raster by {residual:.3f} m")
    return residual


def validate_topology(lines):
    if len({line.normalize().wkb for _, line in lines}) != len(lines):
        raise ValueError("Duplicate contour")
    tree = STRtree([line for _, line in lines])
    for index, (elevation, line) in enumerate(lines):
        for other_index in tree.query(line, predicate="intersects"):
            if other_index <= index:
                continue
            other_elevation, other_line = lines[other_index]
            if elevation != other_elevation or not line.touches(other_line):
                raise ValueError("Distinct contours cross or overlap")


def extract_lines(raster, transform, coverage):
    x = transform.c + transform.a * (np.arange(raster.shape[1]) + 0.5)
    y = transform.f + transform.e * (np.arange(raster.shape[0]) + 0.5)
    generator = contourpy.contour_generator(
        x=x, y=y, z=raster, name="serial", corner_mask=False, quad_as_tri=True,
    )
    first = math.ceil(float(raster.min()) / INTERVAL_M) * INTERVAL_M
    last = math.floor(float(raster.max()) / INTERVAL_M) * INTERVAL_M
    for elevation in range(first, last + 1, INTERVAL_M):
        for coordinates in generator.lines(elevation):
            clipped = LineString(coordinates).intersection(coverage)
            for line in getattr(clipped, "geoms", [clipped]):
                if line.geom_type == "LineString" and line.length >= MIN_LENGTH_DEG:
                    yield elevation, line


def quantize_line(line):
    # Round to about one centimetre and omit consecutive duplicates.
    rounded = np.round(np.array(line.coords), 7)
    distinct = np.r_[True, (rounded[1:] != rounded[:-1]).any(axis=1)]
    return LineString(rounded[distinct])


def plot_lines(raster, transform, coverage):
    raw = list(extract_lines(raster, transform, coverage))
    for tolerance_m in (6, 3, 0):
        lines = []
        max_residual = 0
        for elevation, raw_line in raw:
            reduced = raw_line.simplify(tolerance_m / 111_000) if tolerance_m else raw_line
            line = quantize_line(reduced)
            try:
                residual = validate_line(line, elevation, raster, transform, coverage)
            except ValueError:
                line = quantize_line(raw_line)
                residual = validate_line(line, elevation, raster, transform, coverage)
            max_residual = max(max_residual, residual)
            lines.append((elevation, line))
        try:
            validate_topology(lines)
        except ValueError:
            if tolerance_m:
                continue
            raise
        return lines, tolerance_m, max_residual
    raise ValueError("No contours passed the topology check")


def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def bake(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_SHA256:
        raise ValueError("Unexpected source tile bytes. Audit the new tile before changing its hash.")
    input_bounds = box(*BOUNDS)
    with rasterio.open(source) as tile:
        transform = tile.transform
        if tile.crs.to_epsg() != 4326 or tile.count != 1 or not math.isclose(transform.a, 1 / 3600) or not math.isclose(transform.e, -1 / 3600):
            raise ValueError("Unexpected source grid")
        # Overlap lets contours intersect the pilot boundary without artificial
        # closing segments. The checked window sits inside one source tile.
        padded = input_bounds.buffer(3 / 3600)
        if not box(*tile.bounds).contains(padded):
            raise ValueError("Pilot window lacks source overlap")
        window = from_bounds(*padded.bounds, transform).round_offsets().round_lengths()
        raster = np.ma.masked_invalid(tile.read(1, window=window, masked=True))
        transform = tile.window_transform(window)
        check_samples = {
            name: round(float(sample[0]), 2)
            for name, sample in zip(VERIFY_POINTS, tile.sample(VERIFY_POINTS.values(), masked=True))
        }
    coverage = valid_area(raster, transform, input_bounds)
    if coverage.is_empty:
        raise ValueError("No valid pilot area")
    lines, tolerance_m, residual = plot_lines(raster, transform, coverage)
    if not lines:
        raise ValueError("No usable elevation contours")
    features = [
        {
            "type": "Feature",
            "properties": {"elevationM": elevation, "index": elevation % INDEX_INTERVAL_M == 0},
            "geometry": mapping(line),
        }
        for elevation, line in lines
    ]
    payload = encode({
        "type": "FeatureCollection",
        "attribution": ATTRIBUTION,
        "licenseNotice": LICENSE_NOTICE,
        "licenseUrl": LICENSE_URL,
        "features": features,
    })
    manifest = {
        "id": "batu-kitang-v1",
        "type": "digital-surface-model",
        "bounds": BOUNDS,
        "coverage": mapping(orient(coverage) if coverage.geom_type == "Polygon" else coverage),
        "point": VERIFY_POINTS["Surface grid at Batu Kitang gauge coordinates"],
        "horizontalCrs": "EPSG:4326",
        "verticalCrs": "EPSG:3855",
        "verticalDatum": "EGM2008",
        "heightUnit": "m",
        "resolutionM": 30,
        "intervalM": INTERVAL_M,
        "indexIntervalM": INDEX_INTERVAL_M,
        "source": "Copernicus DEM GLO-30 Public",
        "edition": "AWS 2021 release, source tile version 01",
        "sourceTile": TILE,
        "sourceUrl": SOURCE_URL,
        "sourceSha256": SOURCE_SHA256,
        "sourceMetadataUrl": f"{TILE_DIR}/Copernicus_DSM_10_N01_00_E110_00.xml",
        "sourceProductUrl": PRODUCT_URL,
        "acquiredFrom": "2010-12-13",
        "acquiredTo": "2014-04-07",
        "attribution": ATTRIBUTION,
        "licenseUrl": LICENSE_URL,
        "licenseNotice": LICENSE_NOTICE,
        "validation": {
            "sourceAccuracyUrl": f"{TILE_DIR}/AUXFILES/Copernicus_DSM_10_N01_00_E110_00_ACM.kml",
            "tileLe90M": 2.73,
            "tileIcesatPoints": 398,
            "sampledElevationsM": check_samples,
            "maxContourResidualM": round(residual, 3),
            "maskedSourcePixelsInPaddedWindow": int(np.ma.count_masked(raster)),
            "simplificationLimitM": tolerance_m,
        },
        "featureCount": len(features),
        "indexFeatureCount": sum(feature["properties"]["index"] for feature in features),
        "bytes": len(payload),
        "gzipBytes": len(gzip.compress(payload, mtime=0)),
        "sha256": hashlib.sha256(payload).hexdigest(),
    }
    output.mkdir(parents=True, exist_ok=True)
    (output / "batu-kitang-v1.geojson").write_bytes(payload)
    (output / "batu-kitang-v1.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    bake(args.source, args.output)
