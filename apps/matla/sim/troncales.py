"""Trazo de las troncales: las dos direcciones comparten corredor y las paradas de una sirven de pareja a las de la otra."""

from scipy.sparse import coo_matrix
from routes import *
from trunks import P

KL = {
    "trunk": 1.4,
    "primary": 1,
    "secondary": 1.05,
    "tertiary": 1.8,
    "unclassified": 4,
    "residential": 5,
    "living_street": 9,
    "motorway": 6,
}
TOPE = {
    "issemym": 700,
    "abasto": 400,
    "smateo": 400,
    "aero": 600,
    "townsq": 600,
}  # destinos que la troncal no puede dejar lejos aunque le cueste un desvío, m
n = len(XY)


def giros(r=75):
    """vueltas propias del autobús entre los dos cuerpos de una misma avenida, a nivel"""
    alto = {
        (round(q[1], 7), round(q[2], 7))
        for _, c, t in pickle.load(open(OUT / "osm.pkl", "rb"))[0]
        if t["highway"].endswith("_link") or {"bridge", "tunnel"} & {k for k, v in t.items() if v != "no"}
        for q in c
    }
    LL = np.column_stack(INV.transform(XY[:, 0], XY[:, 1]))
    piso = np.array([(round(a, 7), round(b, 7)) not in alto for a, b in LL])
    k = np.where(G["ok"] & (CLS <= 2) & piso)[0]
    for a, b in cKDTree(XY[k]).query_pairs(r):
        a, b = int(k[a]), int(k[b])
        d = float(np.hypot(*(XY[a] - XY[b])))
        if d > 1:
            for i, j in ((a, b), (b, a)):
                BEST.setdefault((i, j), (d, d, "giro", "", np.array([XY[i], XY[j]])))


giros()
_e = [
    (
        i,
        j,
        v[1] * (4 if v[2] == "giro" else KL.get(v[2], 3) * (1 if USED[i] and USED[j] else 1.5))
        + (60 if v[2] == "giro" else 0),
    )
    for (i, j), v in BEST.items()
]
_i, _j, _c0 = [np.array(x) for x in zip(*_e)]
_i = _i.astype(int)
_j = _j.astype(int)
_mid = (XY[_i] + XY[_j]) / 2
_n3 = np.where(G["ok"] & (CLS <= 3))[0]
_t3 = cKDTree(XY[_n3])
_nt = np.where(G["ok"])[0]
_tt = cKDTree(XY[_nt])


def ruta(way, w, rad):
    """camino mínimo que pasa cerca de cada punto, en orden: una capa del grafo por punto"""
    m = len(way)
    A = coo_matrix((_c0 * w, (_i, _j)), shape=(n, n))
    f = [A.row + n * k for k in range(m - 1)]
    t = [A.col + n * k for k in range(m - 1)]
    c = [A.data] * (m - 1)
    N0 = n * (m - 1)
    for k, p in enumerate(way):
        q = np.array(TR.transform(*p))
        e = _n3[_t3.query_ball_point(q, rad[k])]
        if not len(e):
            e = _nt[[_tt.query(q)[1]]] if k in (0, m - 1) else _n3[[_t3.query(q)[1]]]
        f.append(np.full(len(e), N0) if k == 0 else e + n * (k - 1))
        t.append(e + n * k if k < m - 1 else np.full(len(e), N0 + 1))
        c.append(np.hypot(*(XY[e] - q).T) * 0.25 + 1)
    A = csr_matrix((np.concatenate(c), (np.concatenate(f), np.concatenate(t))), shape=(N0 + 2, N0 + 2))
    D, pr = dijkstra(A, indices=N0, return_predecessors=True)
    v = pr[N0 + 1]
    s = []
    while v != N0:
        s.append((int(v % n), int(v // n)))
        v = pr[v]
    r = []
    for x, k in s[::-1]:
        if r and r[-1][0] == x:
            r[-1] = (x, k)
        else:
            r.append((x, k))
    return [x for x, _ in r], float(D[N0 + 1]), [k for _, k in r]


def junto(seq):
    """abarata las calles a menos de 40 m de la otra dirección y encarece las que están a más de 260 m"""
    xy = np.vstack([BEST[e][4] for e in zip(seq, seq[1:])])
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    q = np.arange(0, d[-1], 15)
    x = cKDTree(np.column_stack([np.interp(q, d, xy[:, k]) for k in (0, 1)])).query(_mid)[0]
    return np.where(x < 40, 0.7, np.where(x < 260, 1.0, 2.5))


def pico(seq):
    """el tramo más largo que se recorre de ida y vuelta por la misma calle"""
    p = XY[seq]
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    o = [(d[j] - d[i], i, j) for i, j in (sorted(x) for x in cKDTree(p).query_pairs(60)) if 250 < d[j] - d[i] < 6000]
    return max(o) if o else None


def troncal(way):
    """nodos de ida y de vuelta; afloja los puntos de paso que obligan a entrar y salir por la misma calle"""
    tope = [TOPE.get(q, 1e4) for q in way]
    way = [P[q] if isinstance(q, str) else q for q in way]
    m = len(way)
    rad = [200] + [500] * (m - 2) + [200]
    for _ in range(9):
        a = ruta(way, 1.0, rad)[0]
        best = None
        for _ in range(3):
            b, cb, kb = ruta(way[::-1], junto(a), rad[::-1])
            a, ca, ka = ruta(way, junto(b), rad)
            if best and ca + cb >= best[0] - 1:
                break
            best = (ca + cb, a, b, ka, kb)
        sube = set()
        for s, k, vuelta in ((best[1], best[3], 0), (best[2], best[4], 1)):
            if z := pico(s):
                sube |= {(m - 2 - v if vuelta else v + 1) for v in range(k[z[1]], k[z[2]] + 1)}
        nr = [
            min(tope[u], 1e4 if r > 1100 else r + 350) if u in sube and 0 < u < m - 1 else r for u, r in enumerate(rad)
        ]
        if nr == rad:
            break
        rad = nr
    return best[1], best[2]


def muestras(g, paso=10):
    q = np.arange(0, g["cum"][-1], paso)
    f = lambda s: np.column_stack([np.interp(s.clip(0, g["cum"][-1]), g["cum"], g["xy"][:, k]) for k in (0, 1)])
    u = f(q + 15) - f(q - 15)
    return f(q), u / np.maximum(np.hypot(*u.T), 1e-9)[:, None]


def carriles(gs, exclusivo=False):
    """función que dice si un punto con cierto rumbo va por una troncal del mismo sentido, o solo por su carril exclusivo"""
    p, u = map(np.vstack, zip(*(muestras(g) for g in gs)))
    if exclusivo:
        e = np.concatenate(
            [g["ex"][np.searchsorted(g["cum"], np.arange(0, g["cum"][-1], 10), "right") - 1] for g in gs]
        )
        p, u = p[e], u[e]
    T = cKDTree(np.column_stack([p, u * 30]))
    return lambda p, u: T.query(np.column_stack([p, u * 30]))[0] < 20


def corredor(ls):
    """superficie de los carriles exclusivos que usan estas líneas, con 90 m de ancho para contar una vez los dos sentidos"""
    return shapely.union_all(
        [
            shapely.LineString(g["xy"][k : k + 2]).buffer(45, quad_segs=4)
            for l in ls
            for g in l["g"]
            for k in np.where(g["ex"])[0]
        ]
    )


if __name__ == "__main__":
    from net import VB
    from trunks import TRUNK

    for i, w in TRUNK:
        g = [geom(s, 600, 24, VB) for s in troncal(w)]
        a, b = muestras(g[0])[0], muestras(g[1])[0]
        d = cKDTree(b).query(a)[0]
        print(
            i,
            [round(float(x["km"]), 1) for x in g],
            "ida y vuelta a 40 m o menos",
            round(float((d <= 40).mean()), 2),
            "a 260 m o menos",
            round(float((d <= 260).mean()), 2),
        )
        assert (d <= 260).mean() > 0.8, i
        k = cKDTree(np.vstack([a, b]))
        assert all(k.query(TR.transform(*P[q]))[0] <= TOPE[q] for q in w if q in TOPE), i
