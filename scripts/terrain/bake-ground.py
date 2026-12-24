"""Bake the ground heights both maps use: hills in 3D, relief shading in 2D.

Source: Copernicus DEM GLO-30 (2021 release, EGM2008), read from the public AWS bucket.
It is a surface model, so trees and roofs count as ground. In the lowlands that would stand
every building on top of itself, so below 40 m a 150 m opening removes them, fading out by 80 m.
Hills are left as published.

Download the 1-degree tiles whole first (N00-N02, E109-E111; N02 E110 is open sea and has none):
https://copernicus-dem-30m.s3.amazonaws.com/<name>/<name>.tif, name = Copernicus_DSM_COG_10_N01_00_E110_00_DEM

  uv run --no-project --with rasterio==1.4.4 --with numpy --with scipy scripts/terrain/bake-ground.py <folder>

ground.bin is gzip. Inside, for each grid in ground.json, row by row from the north:
heights in half metres, minus the value to the west (row start: minus the one above),
as int16 split into all low bytes then all high bytes.
"""
import gzip, hashlib, json, sys
from pathlib import Path
import numpy as np, rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.warp import reproject
from scipy.ndimage import grey_opening, gaussian_filter

DEM = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "public/data/terrain"
# The map's own bounds in detail, and south as far as Gunung Penrissen; everything the 3D horizon can show, coarser.
GRIDS = [dict(west=109.9, south=1.05, east=110.7, north=1.85, step=2 / 3600),
         dict(west=109.2, south=0.5, east=111.4, north=2.5, step=12 / 3600)]


def read(g):
    w, h = round((g["east"] - g["west"]) / g["step"]) + 1, round((g["north"] - g["south"]) / g["step"]) + 1
    half = g["step"] / 2  # posts sit on the bounds
    t = from_bounds(g["west"] - half, g["south"] - half, g["east"] + half, g["north"] + half, w, h)
    out = np.zeros((h, w), np.float32)
    for lat in range(int(g["south"]), int(np.ceil(g["north"]))):
        for lon in range(int(g["west"]), int(np.ceil(g["east"]))):
            name = f"Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM"
            if not (DEM / f"{name}.tif").exists():
                print("sea, no tile:", name); continue
            src = rasterio.open(DEM / f"{name}.tif")
            part = np.full((h, w), np.nan, np.float32)
            reproject(rasterio.band(src, 1), part, dst_transform=t, dst_crs="EPSG:4326", dst_nodata=np.nan,
                      resampling=Resampling.average if g["step"] > 1.5 / 3600 else Resampling.bilinear)
            out = np.where(np.isnan(part), out, part)
    size = max(3, round(150 / (g["step"] * 111000)) | 1)
    low = gaussian_filter(grey_opening(out, size=(size, size)), 1)
    k = np.clip((out - 40) / 40, 0, 1)
    return np.maximum(low * (1 - k) + out * k, 0)


blob, meta = b"", []
for g in GRIDS:
    z = read(g)
    q = np.round(z * 2).astype(np.int16)
    d = q.copy(); d[:, 1:] -= q[:, :-1]; d[1:, 0] -= q[:-1, 0]
    u = d.view(np.uint16)
    blob += (u & 255).astype(np.uint8).tobytes() + (u >> 8).astype(np.uint8).tobytes()
    meta.append({k: g[k] for k in ("west", "south", "east", "north")} | dict(width=z.shape[1], height=z.shape[0], maxM=float(z.max())))
    print(meta[-1])
packed = gzip.compress(blob, 9, mtime=0)
(OUT / "ground.bin").write_bytes(packed)
(OUT / "ground.json").write_text(json.dumps(dict(
    id="ground-v1", source="Copernicus DEM GLO-30, 2021 release", sourceUrl="https://registry.opendata.aws/copernicus-dem/",
    verticalDatum="EGM2008", unitM=0.5, sha256=hashlib.sha256(packed).hexdigest(), bytes=len(packed),
    note="Surface model. Below 40 m, buildings and trees are smoothed out over 150 m, fading out by 80 m.",
    attribution="Terrain: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved",
    grids=meta), indent=1) + "\n")
print(len(packed), "bytes")
