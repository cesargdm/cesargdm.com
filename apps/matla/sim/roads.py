"""Grafo vial ruteable para autobuses."""

import pickle, numpy as np, collections, geopandas as gpd
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from pyproj import Transformer
from common import *

TR = Transformer.from_crs(4326, 32614, always_xy=True)
INV = Transformer.from_crs(32614, 4326, always_xy=True)
PEN = {
    "trunk": 1,
    "primary": 1,
    "secondary": 1.05,
    "tertiary": 1.2,
    "trunk_link": 1.05,
    "primary_link": 1.05,
    "secondary_link": 1.1,
    "tertiary_link": 1.2,
    "unclassified": 1.55,
    "residential": 1.9,
    "living_street": 3,
    "motorway": 1.6,
    "motorway_link": 1.6,
}
KMH = {
    "trunk": 34,
    "primary": 27,
    "secondary": 24,
    "tertiary": 21,
    "unclassified": 18,
    "residential": 15,
    "living_street": 10,
    "motorway": 60,
}


def angosta(t, sentido_unico):
    """un solo carril por sentido: ahí no cabe un carril exclusivo. Sin dato, se supone angosta salvo en vías principales"""
    try:
        return float(str(t.get("lanes")).split(";")[0]) / (1 if sentido_unico else 2) < 2
    except ValueError:
        return t["highway"].replace("_link", "") not in ("motorway", "trunk", "primary")


def build():
    ways, *_ = pickle.load(open(OUT / "osm.pkl", "rb"))
    W = [
        w
        for w in ways
        if w[2]["highway"] in PEN
        and w[2].get("access") not in ("private", "no")
        and not (w[2]["highway"].startswith("motorway") and w[2].get("toll") == "yes")
    ]
    deg = collections.Counter(p[0] for _, c, _ in W for p in c)
    pos = {}
    E = []
    for _, c, t in W:
        h = t["highway"]
        ow = t.get("oneway")
        jr = t.get("junction") == "roundabout"
        ow = 1 if ow in ("yes", "1", "true") or jr or h.startswith("motorway") else -1 if ow == "-1" else 0
        i0 = 0
        for i in range(1, len(c)):
            if i == len(c) - 1 or deg[c[i][0]] > 1:
                seg = c[i0 : i + 1]
                i0 = i
                if seg[0][0] == seg[-1][0]:
                    continue
                for s in [seg] if ow == 1 else [seg[::-1]] if ow == -1 else [seg, seg[::-1]]:
                    E.append(
                        (
                            s[0][0],
                            s[-1][0],
                            h.replace("_link", ""),
                            t.get("name", ""),
                            [(q[1], q[2]) for q in s],
                            angosta(t, ow),
                        )
                    )
                for q in (seg[0], seg[-1]):
                    pos[q[0]] = q[1:]
    ids = {k: i for i, k in enumerate(pos)}
    lonlat = np.array(list(pos.values()))
    XY = np.column_stack(TR.transform(*lonlat.T))
    n = len(ids)
    best = {}
    uno = {}
    for a, b, h, nm, g, ang in E:
        xy = np.column_stack(TR.transform(*np.array(g).T))
        L = np.hypot(*np.diff(xy, axis=0).T).sum()
        k = (ids[a], ids[b])
        c = L * PEN.get(h, 1.1)
        if k not in best or c < best[k][0]:
            best[k] = (c, L, h, nm, xy)
            uno[k] = ang
    I, J = np.array(list(best)).T
    C = np.array([v[0] for v in best.values()])
    A = csr_matrix((C, (I, J)), shape=(n, n))
    _, lab = connected_components(A, connection="strong")
    big = np.argmax(np.bincount(lab))
    names = collections.defaultdict(set)
    cls = collections.defaultdict(lambda: 9)
    R = {"trunk": 0, "primary": 1, "secondary": 2, "tertiary": 3, "unclassified": 4, "residential": 5}
    for (i, j), v in best.items():
        for q in (i, j):
            if v[3]:
                names[q].add(v[3])
            cls[q] = min(cls[q], R.get(v[2], 6))
    pickle.dump(
        dict(
            A=A,
            XY=XY,
            best=best,
            names=dict(names),
            uno={k for k, v in uno.items() if v},
            cls=np.array([cls[i] for i in range(n)]),
            ok=lab == big,
        ),
        open(OUT / "roads.pkl", "wb"),
    )
    print("nodos", n, "arcos", len(best), "conexos", (lab == big).sum())


if __name__ == "__main__":
    build()
