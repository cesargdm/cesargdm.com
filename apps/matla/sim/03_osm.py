"""Calles, edificios relevantes y lugares del valle desde OpenStreetMap (extracto Geofabrik)."""

import osmium, geopandas as gpd, json, pickle, shapely
from shapely.geometry import LineString, Polygon
from common import *

mun = gpd.read_file(OUT / "mun.gpkg")
x0, y0, x1, y1 = mun.total_bounds
area = mun.to_crs(6372).union_all().buffer(1500)
area = gpd.GeoSeries([area], crs=6372).to_crs(4326).iloc[0]
shapely.prepare(area)
HW = {
    "motorway",
    "trunk",
    "primary",
    "secondary",
    "tertiary",
    "unclassified",
    "residential",
    "living_street",
    "service",
    "pedestrian",
    "motorway_link",
    "trunk_link",
    "primary_link",
    "secondary_link",
    "tertiary_link",
    "footway",
    "path",
    "track",
    "cycleway",
    "steps",
}
ways = []
polys = []
pts = []
rails = []


class H(osmium.SimpleHandler):
    def node(s, n):
        if len(n.tags) and x0 < n.location.lon < x1 and y0 < n.location.lat < y1:
            t = dict(n.tags)
            if any(
                k in t
                for k in (
                    "place",
                    "amenity",
                    "shop",
                    "tourism",
                    "railway",
                    "aeroway",
                    "leisure",
                    "highway",
                    "public_transport",
                )
            ):
                pts.append((n.location.lon, n.location.lat, t))

    def way(s, w):
        t = w.tags
        if not any(
            k in t
            for k in (
                "highway",
                "railway",
                "building",
                "leisure",
                "amenity",
                "landuse",
                "natural",
                "waterway",
                "aeroway",
                "shop",
            )
        ):
            return
        try:
            c = [(n.ref, n.location.lon, n.location.lat) for n in w.nodes]
        except osmium.InvalidLocationError:
            return
        a, b = c[0][1:]
        if not (x0 - 0.02 < a < x1 + 0.02 and y0 - 0.02 < b < y1 + 0.02) or len(c) < 2:
            return
        d = dict(t)
        if d.get("highway") in HW:
            ways.append((w.id, c, d))
        elif "railway" in d:
            rails.append((c, d))
        else:
            polys.append((c, d))


H().apply_file(
    str(DATA / "mexico.osm.pbf"), locations=True, idx="sparse_mem_array", filters=[]
) if False else H().apply_file(str(DATA / "mexico.osm.pbf"), locations=True)
ways = [w for w in ways if any(area.contains(shapely.Point(p[1], p[2])) for p in (w[1][0], w[1][-1]))]
print(len(ways), len(polys), len(pts), len(rails))
pickle.dump((ways, polys, pts, rails), open(OUT / "osm.pkl", "wb"))
