"""Cut the old shophouse rows into shop-width bays for the 3D city.

Which streets: only those a published source names for old shophouses.
  Main Bazaar, Carpenter, India, Gambier      The Star, 21 Sep 2026 ("Old Kuching")
  Ewe Hai, Bishopgate, China, Upper China     The Star, 29 Mar 2024 (Old Bazaar)
  Padungan, rows of the 1920s and 1930s       Wikipedia, "Chinatown, Kuching"
Which buildings: mapped footprints fronting those streets, 5 to 12 m by satellite,
unnamed (hotels, halls, temples and the post office keep their plain shape).
No register of single listed shophouses was found, so this is by street, not by listing.

Drawn, not surveyed: where one shop ends and the next begins, the facades and the colours.
Mapped or measured: the outline of every row and its satellite height.

  uv run --no-project --with rasterio==1.4.4 --with shapely==2.1.2 scripts/arnis/bake-heritage.py
"""
import json, math
from collections import defaultdict
from pathlib import Path
from rasterio.warp import transform
from shapely import constrained_delaunay_triangles
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

HERE = Path(__file__).parent
ROOT = HERE.parents[1] / "public/data/buildings/greater-kuching"
W, S, E, N = 110.3385, 1.5535, 110.3605, 1.5610
BAY, REACH, DEEPEST, SHALLOWEST = 5.4, 16, 24, 7
STREETS = ["Jalan Main Bazaar", "Jalan Carpenter", "Jalan India", "Jalan Gambier", "Jalan Ewe Hai",
           "Jalan Bishopgate", "Jalan China", "Upper China Street", "Jalan Padungan"]
KEEP_NAMED = {"328 Gallery Sdn. Bhd."}  # a shop in a row, not a landmark

def utm(ring): return list(zip(*transform("EPSG:4326", "EPSG:32649", *zip(*[p[:2] for p in ring]))))
def lonlat(points):
    xs, ys = transform("EPSG:32649", "EPSG:4326", *zip(*points))
    return [[round(x, 7), round(y, 7)] for x, y in zip(xs, ys)]

manifest, city = json.loads((ROOT / "manifest.json").read_text()), (ROOT / "city.bin").read_bytes()
lines = json.loads((HERE / "inputs/heritage-streets.json").read_text())["streets"]
streets = {n: unary_union([LineString(utm(l)) for l in lines[n]]) for n in STREETS}

parts, start = defaultdict(list), 0
for t in manifest["tiles"]:
    b, n = t["bounds"], t["featureCount"]
    if n and b["east"] > W and b["west"] < E and b["north"] > S and b["south"] < N:
        for i, f in enumerate(json.loads((ROOT / f"{t['key']}.json").read_text())["features"]):
            x, y = f["geometry"]["coordinates"][0][0]
            if W < x < E and S < y < N:
                shell, *holes = f["geometry"]["coordinates"]
                parts[f["properties"]["buildingId"]].append((t["key"], i, Polygon(utm(shell), [utm(h) for h in holes]),
                                                             city[(start + i) * 10 + 9] / 2, f["properties"]["name"]))
    start += n

units, rest, pieces, rows = [], [], defaultdict(list), defaultdict(int)
blocks = {}
for bid, ps in parts.items():
    # A block cut by a tile edge comes back together; 0.3 m closes the seam.
    shape = unary_union([p[2].buffer(0.3, join_style="mitre") for p in ps]).buffer(-0.3, join_style="mitre").simplify(0.4)
    height = max(p[3] for p in ps)
    if shape.geom_type != "Polygon" or shape.area < 60 or not 5 <= height <= 12: continue
    if ps[0][4] and ps[0][4] not in KEEP_NAMED: continue
    blocks[bid] = (orient(shape), height, ps)

for bid, (shape, height, ps) in sorted(blocks.items()):
    ring, taken, mine = list(shape.exterior.coords), None, []
    fronts = []
    for a, b in zip(ring, ring[1:]):
        length = math.dist(a, b)
        if length < 3.5: continue
        u = ((b[0] - a[0]) / length, (b[1] - a[1]) / length); out = (u[1], -u[0])  # anticlockwise ring: outside is to the right
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        ray = LineString([(mid[0] + out[0] * .5, mid[1] + out[1] * .5), (mid[0] + out[0] * REACH, mid[1] + out[1] * REACH)])
        if ray.intersects(shape): continue  # faces its own courtyard
        name = next((n for n in STREETS if ray.intersects(streets[n])), None)
        if name: fronts.append((STREETS.index(name), -length, a, u, length, name))
    for _, _, a, u, length, name in sorted(fronts, key=lambda f: (f[0], f[1])):
        inward, n = (-u[1], u[0]), max(1, round(length / BAY)); w = length / n
        for k in range(n):
            p0 = (a[0] + u[0] * w * k, a[1] + u[1] * w * k); p1 = (p0[0] + u[0] * w, p0[1] + u[1] * w)
            c = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            through = LineString([(c[0] + inward[0] * .1, c[1] + inward[1] * .1), (c[0] + inward[0] * 80, c[1] + inward[1] * 80)]).intersection(shape)
            run = min(through.geoms, key=lambda g: g.distance(LineString([p0, p1]))) if through.geom_type == "MultiLineString" else through
            # Two rows back to back share a deep block.
            depth = run.length if run.length <= DEEPEST else max(DEEPEST / 2, min(DEEPEST, run.length / 2))
            while depth >= SHALLOWEST:
                quad = Polygon([p0, p1, (p1[0] + inward[0] * depth, p1[1] + inward[1] * depth), (p0[0] + inward[0] * depth, p0[1] + inward[1] * depth)])
                if quad.difference(shape).area < .06 * quad.area and (taken is None or quad.intersection(taken).area < .04 * quad.area): break
                depth -= 1
            else: continue
            taken = quad if taken is None else unary_union([taken, quad]); mine.append((c, w, depth, math.atan2(u[1], u[0]), name))
    if not mine: continue
    for key, i, *_ in ps: pieces[key].append(i)
    for c, w, depth, angle, name in mine:
        lon, lat = lonlat([c])[0]
        units.append([lon, lat, round(w, 2), round(depth, 2), round(math.degrees(angle), 2), height, STREETS.index(name)]); rows[name] += 1
    left = shape.buffer(-.05).difference(taken.buffer(.05)).buffer(-.6, join_style="mitre").buffer(.6, join_style="mitre")
    for g in getattr(left, "geoms", [left]):
        g = g.simplify(.3)
        if g.is_empty or g.area < 12: continue
        tris = [orient(t) for t in constrained_delaunay_triangles(g).geoms]
        rest.append({"height": height, "roof": [lonlat(t.exterior.coords[:3]) for t in tris],
                     "walls": [lonlat(r.coords) for r in (orient(g).exterior, *orient(g).interiors)]})

out = {"schema": 1, "release": manifest["release"], "streets": STREETS,
       "fields": ["lon", "lat", "width", "depth", "angle", "height", "street"],
       "note": "Row outlines and heights are mapped or measured. Shop divisions, facades and colours are drawn.",
       "sources": ["https://www.thestar.com.my/news/nation/2026/09/21/sarawak-govt-to-push-for-039old-kuching039-to-be-declared-heritage-site",
                   "https://thestar.com.my/lifestyle/travel/2024/03/29/the-kuching-old-bazaar-in-sarawak-is-full-of-history-and-life",
                   "https://en.wikipedia.org/wiki/Chinatown,_Kuching"],
       "pieces": pieces, "units": units, "rest": rest}
dest = ROOT.parent / "heritage.json"
dest.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(len(units), "bays;", dict(rows), len(rest), "remainders", dest.stat().st_size, "bytes")
