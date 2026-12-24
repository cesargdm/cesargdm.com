"""Trazo de líneas sobre calles reales y colocación de paradas en cruces."""

import pickle, numpy as np, re, shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
import pandas as pd
from common import *
from roads import TR, INV

G = pickle.load(open(OUT / "roads.pkl", "rb"))
XY = G["XY"]
BEST = G["best"]
NAMES = G["names"]
CLS = G["cls"]
UNO = G["uno"]
_s = pd.read_csv(DATA / "x_gtfs/shapes.txt", usecols=["shape_pt_lat", "shape_pt_lon"])
_g = (
    np.unique(
        np.round(np.column_stack(TR.transform(_s.shape_pt_lon.values, _s.shape_pt_lat.values)) / 15).astype(int), axis=0
    )
    * 15.0
)
_d, _ = cKDTree(_g).query(XY, distance_upper_bound=60)
USED = _d < 45  # nodos por donde hoy ya circulan autobuses
A = G["A"].tocoo()
_c = A.data * np.where(USED[A.row] & USED[A.col], 1.0, 1.7)


def _centrales():
    """arcos de cuerpo central: vía 'trunk' con una lateral del mismo sentido a la derecha, donde no hay banqueta para parar"""
    k = [(e, v[4]) for e, v in BEST.items() if v[2] != "trunk" and v[2] != "motorway"]
    T = shapely.STRtree([shapely.LineString(g) for _, g in k])
    r = set()
    for e, v in BEST.items():
        g = v[4]
        u = g[-1] - g[0]
        L = np.hypot(*u)
        if v[2] != "trunk" or L < 1:
            continue
        u = u / L
        m = np.array(
            [np.interp(v[1] / 2, np.r_[0, np.cumsum(np.hypot(*np.diff(g, axis=0).T))], g[:, z]) for z in (0, 1)]
        )
        d = np.array([u[1], -u[0]])
        for i in T.query(shapely.LineString([m + d * 6, m + d * 45]), "intersects"):
            w = k[i][1]
            w = w[-1] - w[0]
            if (w @ u) > 0.9 * np.hypot(*w) and (k[i][0][1], k[i][0][0]) not in BEST:
                r.add(e)
                break
    return r


CENTRAL = _centrales()
_q = np.array([(i, j) in CENTRAL for i, j in zip(A.row, A.col)])
AB = csr_matrix((_c * np.where(_q, 1.8, 1.0), (A.row, A.col)), shape=A.shape)
ABT = AB.T.tocsr()
_ok = np.where(G["ok"] & USED & (CLS <= 3))[0]
_okall = np.where(G["ok"] & USED)[0]
T1 = cKDTree(XY[_ok])
T2 = cKDTree(XY[_okall])
KMH = {
    "trunk": 31,
    "primary": 23,
    "secondary": 21.5,
    "tertiary": 20,
    "unclassified": 18,
    "residential": 17,
    "living_street": 14,
    "motorway": 50,
}


def snap(p, main=True):
    q = np.array(TR.transform(*p)) if abs(p[0]) < 200 else np.array(p)
    d, i = T1.query(q)
    d2, i2 = T2.query(q)
    return _ok[i] if main and d < 450 else _okall[i2]


def path(nodes):
    out = [nodes[0]]
    for a, b in zip(nodes, nodes[1:]):
        if a == b:
            continue
        L = np.hypot(*(XY[a] - XY[b])) * 6 + 4000
        dist, pr = dijkstra(AB, indices=a, return_predecessors=True, limit=L)
        if not np.isfinite(dist[b]):
            return None
        q = [b]
        while q[-1] != a:
            q.append(pr[q[-1]])
        out += q[::-1][1:]
    # recorta colas ida-vuelta (u-turn) alrededor de puntos de paso
    ch = True
    while ch:
        ch = False
        for i in range(1, len(out) - 1):
            if out[i - 1] == out[i + 1]:
                del out[i : i + 2]
                ch = True
                break
    return out


def clean(s):
    return re.sub(
        r"\b(Calle|Avenida|Av\.|Boulevard|Bulevar|Vialidad|General|Licenciado|Presidente|Doctor|Carretera)\b\s*", "", s
    ).strip()


def geom(nodes, spacing, kmh=None, vb=None):
    """polilínea, tiempo acumulado (min) y paradas; `kmh` es la velocidad en carril exclusivo y `vb` donde no cabe"""
    ex = []
    xs = [XY[nodes[0]][None]]
    ts = [np.zeros(1)]
    cum = [0.0]
    t = 0
    d = 0
    dn = [0.0]
    st = []
    for a, b in zip(nodes, nodes[1:]):
        c, L, h, nm, g = BEST[(a, b)]
        v = (vb if (a, b) in UNO else kmh) if kmh else KMH.get(h, 17)
        ex += [bool(kmh) and (a, b) not in UNO] * (len(g) - 1)
        q = np.r_[0, np.cumsum(np.hypot(*np.diff(g, axis=0).T))]
        xs.append(g[1:])
        ts.append(t + q[1:] / 1000 / v * 60)
        cum += list(d + q[1:])
        t += L / 1000 / v * 60
        d += L
        dn.append(d)
        st.append(nm)
    X = np.vstack(xs)
    Tm = np.concatenate(ts)
    cum = np.array(cum)
    dn = np.array(dn)
    k = max(2, int(round(d / spacing)) + 1)
    stops = []
    for target in np.linspace(0, d, k):
        w = np.where(np.abs(dn - target) < spacing * 0.38)[0]
        if len(w):
            j = min(
                w,
                key=lambda j: (
                    abs(dn[j] - target)
                    + (0 if len(NAMES.get(nodes[j], ())) > 1 else 140)
                    - (60 if CLS[nodes[j]] <= 3 else 0)
                ),
            )
            s = dn[j]
            on = st[min(j, len(st) - 1)] if st else ""
            cross = [clean(n) for n in NAMES.get(nodes[j], ()) if clean(n) != clean(on)]
            nm = cross[0] if cross else clean(on)
        else:
            s = target
            nm = clean(st[min(np.searchsorted(dn, target), len(st) - 1)]) if st else ""
        if stops and s - stops[-1][0] < spacing * 0.4:
            continue
        stops.append((s, nm))
    if d - stops[-1][0] > 1:
        stops[-1] = (d, stops[-1][1])
    sd = np.array([s[0] for s in stops])
    return dict(
        xy=X,
        cum=cum,
        t=Tm,
        ex=np.array(ex),
        km=d / 1000,
        min=t,
        sd=sd,
        sxy=np.column_stack([np.interp(sd, cum, X[:, 0]), np.interp(sd, cum, X[:, 1])]),
        st=np.interp(sd, cum, Tm),
        names=[s[1] for s in stops],
    )


def make(way, spacing, main=True, **k):
    n = [snap(p, main) for p in way]
    a = path(n)
    b = path(n[::-1])
    if not a or not b or len(a) < 3 or len(b) < 3:
        return None
    return geom(a, spacing, **k), geom(b, spacing, **k)
