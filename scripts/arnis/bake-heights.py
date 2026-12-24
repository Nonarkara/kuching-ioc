"""Pack every mapped building into one city file with a satellite height.

Heights: Google Open Buildings 2.5D Temporal v1 (2023), CC BY 4.0, read straight
from Google's public bucket over HTTP ranges. Footprints: the committed regional
tiles. Nothing is guessed: a footprint the raster sees as empty is stored as 0.

  uv run --no-project --with rasterio==1.4.4 --with shapely --with numpy scripts/arnis/bake-heights.py

Record, 10 bytes little endian, in manifest tile order then feature order:
  u16 x, u16 y   centre, as a fraction of the tile (y grows north)
  u16 w, u16 l   box sides in decimetres, scaled to the footprint's own area
  u8  angle      direction of l, 256 steps over 180 degrees, anticlockwise from east
  u8  height     half metres, 0 = no height known
"""
import hashlib, json, math, os, struct, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import transform, transform_bounds
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parents[2] / "public/data/buildings/greater-kuching"
GOB = "https://storage.googleapis.com/open-buildings-temporal-data/v1/"
YEAR, PX = 2023, 2.0
MIN_M = 2.0  # under this the raster is seeing ground, not a building
os.environ["GDAL_DISABLE_READDIR_ON_OPEN"] = "EMPTY_DIR"

manifest = json.loads((ROOT / "manifest.json").read_text())
b = manifest["bounds"]
W, S, E, N = transform_bounds("EPSG:4326", "EPSG:32649", b["west"], b["south"], b["east"], b["north"])
W, S, E, N = (math.floor(W / 100) * 100 - 3000, math.floor(S / 100) * 100 - 3000,
              math.ceil(E / 100) * 100 + 3000, math.ceil(N / 100) * 100 + 3000)
grid = np.zeros((int((N - S) / PX), int((E - W) / PX)), np.float32)

index = json.load(urllib.request.urlopen(f"{GOB}manifests/31_EPSG_32649_{YEAR}_06_30.json", timeout=60))
band = 1 + [x["id"] for x in index["bands"]].index("building_height")
sources = []
for t in index["tilesets"]:
    for s in t["sources"]:
        a, d = s["affineTransform"], s["dimensions"]
        x0, y1 = a["translateX"], a["translateY"]
        x1, y0 = x0 + d["width"] * a["scaleX"], y1 + d["height"] * a["scaleY"]
        if x0 < E and x1 > W and y0 < N and y1 > S:
            sources.append((x0, y1, x1, y0, s["uris"][0]))

def read(src):
    x0, y1, x1, y0, uri = src
    with rasterio.open(f"{GOB}geotiffs/31{uri}") as d:
        assert d.crs.to_epsg() == 32649
        a = d.read(band, out_shape=(int((y1 - y0) / PX), int((x1 - x0) / PX)))
    return x0, y1, np.where(np.isfinite(a) & (a > 0) & (a < 120), a, 0)

with ThreadPoolExecutor(12) as pool:
    for x0, y1, a in pool.map(read, sources):
        c0, r0 = round((x0 - W) / PX), round((N - y1) / PX)
        r, c = slice(max(r0, 0), min(r0 + a.shape[0], grid.shape[0])), slice(max(c0, 0), min(c0 + a.shape[1], grid.shape[1]))
        if r.stop <= r.start or c.stop <= c.start: continue
        part = a[r.start - r0:r.stop - r0, c.start - c0:c.stop - c0]
        np.maximum(grid[r, c], part, out=grid[r, c])
print(f"{len(sources)} height rasters read, {100 * (grid > MIN_M).mean():.1f}% of the grid built")

out, stats = bytearray(), {"source": 0, "satellite": 0, "unknown": 0}
all_h = []
for tile in manifest["tiles"]:
    feats = json.loads((ROOT / f"{tile['key']}.json").read_text())["features"]
    assert len(feats) == tile["featureCount"], tile["key"]
    if not feats: continue
    tb = tile["bounds"]
    # One projection call per tile; one per polygon took minutes.
    rings = [r for f in feats for r in f["geometry"]["coordinates"]]
    xs, ys = transform("EPSG:4326", "EPSG:32649", [p[0] for r in rings for p in r], [p[1] for r in rings for p in r])
    xy = iter(zip(xs, ys))
    polys = []
    for f in feats:
        shell, *holes = [[next(xy) for _ in r] for r in f["geometry"]["coordinates"]]
        polys.append(Polygon(shell, holes))
    lons, lats = transform("EPSG:32649", "EPSG:4326", [p.centroid.x for p in polys], [p.centroid.y for p in polys])
    x0 = min(p.bounds[0] for p in polys) - PX; y1 = max(p.bounds[3] for p in polys) + PX
    x1 = max(p.bounds[2] for p in polys) + PX; y0 = min(p.bounds[1] for p in polys) - PX
    c0, r0, c1, r1 = int((x0 - W) / PX), int((N - y1) / PX), int((x1 - W) / PX) + 1, int((N - y0) / PX) + 1
    window = grid[r0:r1, c0:c1]
    ids = rasterize([(p, i + 1) for i, p in enumerate(polys)], out_shape=window.shape, all_touched=True,
                    transform=from_origin(W + c0 * PX, N - r0 * PX, PX, PX), dtype="int32")
    order = np.argsort(ids, axis=None, kind="stable")
    flat, vals = ids.ravel()[order], window.ravel()[order]
    lo, hi = np.searchsorted(flat, np.arange(1, len(polys) + 1)), np.searchsorted(flat, np.arange(1, len(polys) + 1), "right")
    for i, (f, p) in enumerate(zip(feats, polys)):
        props = f["properties"]
        if props["heightSource"] == "overture-height":
            h = props["height"]; stats["source"] += 1
        else:
            # Edge pixels blend into the ground, so small roofs take the upper quartile.
            # Large ones take the median, or a hotel tower would lift its whole mall.
            h = float(np.percentile(vals[lo[i]:hi[i]], 50 if p.area > 2000 else 75)) if hi[i] > lo[i] else 0.0
            if h < MIN_M: h = 0.0
            stats["satellite" if h else "unknown"] += 1
        all_h.append(h)
        rect = p.minimum_rotated_rectangle
        if rect.geom_type == "Polygon" and rect.area > 0:
            q = list(rect.exterior.coords)
            e1, e2 = (q[1][0] - q[0][0], q[1][1] - q[0][1]), (q[2][0] - q[1][0], q[2][1] - q[1][1])
            w, l, ax = math.hypot(*e1), math.hypot(*e2), e2
            if w > l: w, l, ax = l, w, e1
            k = math.sqrt(min(1, p.area / rect.area)); w *= k; l *= k
        else: w = l = math.sqrt(max(p.area, 1)); ax = (1, 0)
        u = lambda v: max(0, min(65535, round(v)))
        out += struct.pack("<4H2B", u((lons[i] - tb["west"]) / (tb["east"] - tb["west"]) * 65535),
                           u((lats[i] - tb["south"]) / (tb["north"] - tb["south"]) * 65535), u(w * 10), u(l * 10),
                           round(math.degrees(math.atan2(ax[1], ax[0])) % 180 / 180 * 256) % 256, min(255, round(h * 2)))

assert len(out) == 10 * manifest["fragmentCount"]
(ROOT / "city.bin").write_bytes(out)
(ROOT / "city.json").write_text(json.dumps({
    "schema": 1, "records": manifest["fragmentCount"], "bytes": len(out), "sha256": hashlib.sha256(out).hexdigest(),
    "release": manifest["release"], "heights": stats, "heightYear": YEAR,
    "heightSource": "Google Open Buildings 2.5D Temporal v1", "heightLicence": "CC BY 4.0",
    "heightUrl": "https://sites.research.google/gr/open-buildings/temporal/",
}, indent=1) + "\n")
print(stats, "percentiles", np.percentile([h for h in all_h if h], [5, 25, 50, 75, 95, 99, 100]).round(1))
