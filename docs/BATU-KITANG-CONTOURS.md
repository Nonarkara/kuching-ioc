# Surface contours around Batu Kitang

The 2D pilot shows how the surface rises around the Sungai Sarawak and the Batu Kitang Telemetry gauge. Lines connect places at the same modelled elevation. Adjacent contour levels differ by 10 m. The darker index lines occur every 50 m. Some short fragments are omitted, so visually adjacent lines can span more than one level. Read the line labels when comparing two locations.

The layer covers 110.258–110.306° E and 1.428–1.476° N, around 5.3 × 5.3 km. The rectangle is the display extent of the pilot. The dashboard’s full 1.29–1.74° N, 110.14–110.62° E extent sits inside the source tile, but the current release publishes contours for the pilot rectangle. The extent does not use approximate council boundaries. The [iHYDRO source](https://ihydro.sarawak.gov.my/iHydro/en/map/maps.jsp) locates the named gauge at approximately 110.282278° E, 1.452417° N.

## Source and accuracy

Copernicus GLO-30 is a digital surface model. The grid can include tree canopy, roofs and other features. Its original elevation model also flattens some water surfaces. The contour heights use metres above the EGM2008 geoid. The river gauge uses its own station reference. Comparing the two heights would require the surveyed gauge reference and a conversion. Use the lines for a regional reading of relief and the dated iHYDRO observation for river conditions. Street-level flood depth, drain capacity and safe access need additional local data. [Copernicus DEM specification](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)

The source is the N01/E110 tile from the 2021 AWS distribution. Its metadata identifies tile version 01 and acquisition dates of 13 December 2010 to 7 April 2014. The source grid is 1 arc-second in WGS 84 and about 30 metres here. The tile's accuracy mask reports 2.73 m at the 90th percentile from 398 ICESat points. This figure describes a one-degree tile. Local error in Batu Kitang remains unmeasured by a compatible survey benchmark. The 10 m interval exceeds both the product's published 4 m absolute LE90 specification and the tile-level figure. It is appropriate for the pilot's overview scale. [Distribution](https://registry.opendata.aws/copernicus-dem/) · [Tile metadata](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_E110_00_DEM/Copernicus_DSM_10_N01_00_E110_00.xml) · [Tile accuracy mask](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_E110_00_DEM/AUXFILES/Copernicus_DSM_10_N01_00_E110_00_ACM.kml)

## Reproduce the bake

The offline script uses Rasterio with GDAL to read the pinned tile. It retains a three-cell margin beyond the pilot extent to generate contours before clipping. ContourPy interpolates the elevations for each complete 2 × 2 cell. Missing or non-finite values exclude the affected cells from coverage. The pilot window had zero masked source pixels. The script drops fragments shorter than approximately 120 m and tries to simplify longer lines to within 6 m horizontally. It retains full detail where simplification breaches the 2 m raster residual budget. All retained lines must stay inside valid cells and pass crossing and duplicate checks.

The source window was checked around the gauge, nearby hills, the urban river corridor and the four edges of the board extent. The receipt lists those raster samples and the maximum line residual. The 551 published lines include 36 index lines. The GeoJSON is approximately 676 kB raw and 167 kB gzip. The dashboard requests it when someone switches on the contour layer.

The tools were run with Python 3.9.6, GDAL 3.9.3 and GEOS 3.11.4. The dependency file pins the four Python libraries used by the bake. From the repo root, with those dependencies installed:

```sh
elevation_dir=$(mktemp -d)
curl -fL --retry 2 --max-time 90 \
  https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_E110_00_DEM/Copernicus_DSM_COG_10_N01_00_E110_00_DEM.tif \
  -o "$elevation_dir/source.tif"
python3 scripts/contours/bake.py "$elevation_dir/source.tif" "$elevation_dir/derived"
cmp "$elevation_dir/derived/batu-kitang-v1.geojson" public/data/contours/batu-kitang-v1.geojson
cmp "$elevation_dir/derived/batu-kitang-v1.json" public/data/contours/batu-kitang-v1.json
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s scripts/contours -v
node --test tests/contours.test.mjs
```

The bake checks the source SHA-256 before reading the raster. The synthetic tests verify that a shifted line and a line bridging a missing-data hole fail validation. The release test checks the published hash, pin and coverage, contour intervals and source notices. This bake uses one source tile. Any expansion across tile boundaries needs a mosaic with overlap and a separate seam check.

[Release manifest](../public/data/contours/batu-kitang-v1.json) · [GeoJSON](../public/data/contours/batu-kitang-v1.geojson) · [Copernicus licence](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf)
