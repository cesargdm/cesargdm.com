"""Cómo colocan sus paradas otras ciudades: GTFS oficiales de cinco redes y calles de OSM para las mexicanas."""

import pandas as pd, numpy as np, json, osmium, collections, shapely
from pyproj import Transformer
from scipy.spatial import cKDTree
from common import *

R = DATA / "ref"
WGS = {"gdl": 32613, "cdmx": 32614, "mid": 32616, "scl": 32719, "bog": 32618}
GR = {
    "gdl": [
        ("Guadalajara, barrio", lambda r: r.agency_id.isin(["BUS"])),
        ("Mi Macro (BRT)", lambda r: r.agency_id.isin(["MM", "MMP"])),
    ],
    "cdmx": [
        ("Ciudad de México, RTP", lambda r: r.agency_id == "RTP"),
        ("Metrobús (BRT)", lambda r: r.agency_id == "MB"),
    ],
    "mid": [("Mérida, Va y Ven", lambda r: r.agency_id == "MID")],
    "scl": [("Santiago, Red", lambda r: (r.agency_id == "RM") & (r.route_type == 3))],
    "bog": [
        ("Bogotá, SITP", lambda r: r.agency_id.astype(str).isin(["3", "4"])),
        ("TransMilenio (BRT)", lambda r: r.agency_id.astype(str) == "1"),
    ],
}
HW = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street"}
ok = lambda h: h.replace("_link", "") in HW
BB = {
    "gdl": (-103.55, 20.5, -103.15, 20.82),
    "cdmx": (-99.37, 19.05, -98.94, 19.6),
    "mid": (-89.8, 20.8, -89.45, 21.12),
}


def calles():
    W = {k: [] for k in BB}

    class H(osmium.SimpleHandler):
        def way(s, w):
            h = w.tags.get("highway")
            if not h or not ok(h):
                return
            try:
                a = w.nodes[0].location
                x, y = a.lon, a.lat
            except osmium.InvalidLocationError:
                return
            for k, (x0, y0, x1, y1) in BB.items():
                if x0 < x < x1 and y0 < y < y1:
                    try:
                        W[k].append(
                            (
                                [(n.ref, n.location.lon, n.location.lat) for n in w.nodes],
                                h,
                                "bridge" in w.tags or "tunnel" in w.tags,
                            )
                        )
                    except osmium.InvalidLocationError:
                        pass

    H().apply_file(str(DATA / "mexico.osm.pbf"), locations=True)
    return W


W = calles()
out = []
for c, gs in GR.items():
    d = R / c
    ro = pd.read_csv(d / "routes.txt")
    tr = pd.read_csv(
        d / "trips.txt", usecols=["trip_id", "route_id", "shape_id"], dtype={"trip_id": str, "shape_id": str}
    )
    st = pd.read_csv(d / "stops.txt", dtype={"stop_id": str})
    T = Transformer.from_crs(4326, WGS[c], always_xy=True)
    st["x"], st["y"] = T.transform(st.stop_lon.values, st.stop_lat.values)
    s_t = pd.read_csv(
        d / "stop_times.txt", usecols=["trip_id", "stop_id", "stop_sequence"], dtype={"trip_id": str, "stop_id": str}
    )
    sh = pd.read_csv(d / "shapes.txt", dtype={"shape_id": str}).sort_values(["shape_id", "shape_pt_sequence"])
    sh["x"], sh["y"] = T.transform(sh.shape_pt_lon.values, sh.shape_pt_lat.values)
    SH = {k: v for k, v in sh.groupby("shape_id")}
    if c in W:
        deg = collections.Counter(
            n[0] for w, _, _ in W[c] for i, n in enumerate(w) for _ in range(1 if i in (0, len(w) - 1) else 2)
        )
        po = {n[0]: n[1:] for w, _, _ in W[c] for n in w}
        J = np.column_stack(T.transform(*np.array([po[k] for k, v in deg.items() if v >= 3]).T))
        KJ = cKDTree(J)
        L = [shapely.LineString(np.column_stack(T.transform([n[1] for n in w], [n[2] for n in w]))) for w, _, _ in W[c]]
        TT = shapely.STRtree(L)
        cl = np.array([h for _, h, _ in W[c]])
        br = np.array([b for *_, b in W[c]])
    for nm, f in gs:
        rr = ro[f(ro)]
        t = tr[tr.route_id.isin(rr.route_id)].drop_duplicates("shape_id")
        q = (
            s_t[s_t.trip_id.isin(t.trip_id)]
            .sort_values(["trip_id", "stop_sequence"])
            .merge(st[["stop_id", "x", "y"]], on="stop_id")
        )
        gaps = []
        side = []
        for tid, g in q.sort_values(["trip_id", "stop_sequence"]).groupby("trip_id"):
            z = SH.get(t.set_index("trip_id").shape_id[tid])
            if z is None or len(z) < 2:
                continue
            ln = shapely.LineString(z[["x", "y"]].values)
            p = shapely.points(g[["x", "y"]].values)
            u = shapely.line_locate_point(ln, p)
            dd = np.diff(u)
            gaps += dd[(dd > 40) & (dd < 5000)].tolist()
            if c in W and "BRT" not in nm:
                j = (
                    np.unique(np.concatenate(KJ.query_ball_point(z[["x", "y"]].values, 60)).astype(int))
                    if len(z)
                    else []
                )
                j = J[j]
                jp = shapely.points(j)
                m = shapely.distance(ln, jp) < 14
                v = np.sort(shapely.line_locate_point(ln, jp[m]))
                if len(v) < 3:
                    continue
                i = np.searchsorted(v, u)
                a = u - v[np.clip(i - 1, 0, None)]
                b = v[np.clip(i, None, len(v) - 1)] - u
                side += [(x, y) for x, y in zip(a, b) if x >= 0 and y >= 0]
        g = np.array(gaps)
        r = dict(
            red=nm,
            rutas=int(len(rr)),
            paradas=int(q.stop_id.nunique()),
            p25=float(np.percentile(g, 25)),
            mediana=float(np.median(g)),
            p75=float(np.percentile(g, 75)),
            hasta300=float((g <= 300).mean()),
        )
        if side:
            s = np.array(side)
            mn = s.min(1)
            r.update(
                despues=float(((s[:, 0] <= s[:, 1]) & (mn < 45)).mean()),
                antes=float(((s[:, 0] > s[:, 1]) & (mn < 45)).mean()),
                media=float((mn >= 45).mean()),
                dist=float(np.median(mn)),
            )
            u = q.drop_duplicates("stop_id")
            near = TT.nearest(shapely.points(u[["x", "y"]].values))
            h = pd.Series(cl[near]).str.replace("_link", "")
            r.update(clase=h.value_counts(normalize=True).round(3).to_dict(), puente=float(br[near].mean()))
        out.append(r)
        print(r, flush=True)
json.dump(out, open(OUT / "ciudades.json", "w"), ensure_ascii=False)
