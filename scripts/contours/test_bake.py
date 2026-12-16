"""Exercise the terrain geometry checks with deterministic synthetic rasters."""
import unittest

import numpy as np
from rasterio.transform import Affine
from shapely.affinity import translate
from shapely.geometry import LineString, box

from bake import plot_lines, validate_line, valid_area


class ContourValidationTest(unittest.TestCase):
    def setUp(self):
        step = 1 / 3600
        self.transform = Affine(step, 0, 110, 0, -step, 1.5)
        self.raster = np.ma.array(
            np.tile(np.arange(14.0) * 10 + 5, (14, 1)),
            mask=np.zeros((14, 14), dtype=bool),
        )
        self.bounds = box(110, 1.49, 110.01, 1.5)

    def test_shifted_line_is_rejected(self):
        coverage = valid_area(self.raster, self.transform, self.bounds)
        lines, _, residual = plot_lines(self.raster, self.transform, coverage)
        self.assertGreater(len(lines), 2)
        self.assertLess(residual, 0.02)
        elevation, line = lines[2]
        shifted = translate(line, xoff=self.transform.a * 0.5)
        self.assertTrue(coverage.covers(shifted))
        with self.assertRaisesRegex(ValueError, "departs from the source raster"):
            validate_line(shifted, elevation, self.raster, self.transform, coverage)

    def test_line_across_nodata_is_rejected(self):
        self.raster.mask[5:9, 5:9] = True
        coverage = valid_area(self.raster, self.transform, self.bounds)
        self.assertEqual(len(coverage.interiors), 1)
        lines, _, _ = plot_lines(self.raster, self.transform, coverage)
        parts = sorted(
            (line for level, line in lines if level == 70),
            key=lambda line: line.bounds[1],
        )
        self.assertEqual(len(parts), 2)
        bridged = LineString([parts[0].centroid, parts[1].centroid])
        with self.assertRaisesRegex(ValueError, "leaves valid source coverage"):
            validate_line(bridged, 70, self.raster, self.transform, coverage)


if __name__ == "__main__":
    unittest.main()
