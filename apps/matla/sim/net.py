"""Asignación de demanda a una red de transporte público (camino mínimo de tiempo generalizado, todas las zonas)."""

import numpy as np, geopandas as gpd, shapely, pickle
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from numba import njit
from common import *

Z = gpd.read_file(OUT / "zones.gpkg").to_crs(32614)
N = len(Z)
_z = np.load(OUT / "demand.npz")
D = {k: _z[k].astype(float) for k in ("TRAB", "ESC", "OTRO")}
EXT = _z["ext"]
RAD = np.minimum(np.sqrt(Z.area.values / np.pi), 600)
WALK = 4.6 / 60 * 1000 / 1.25  # m rectos por minuto (rodeo 1.25)
WW, WT, PT = 1.8, 1.6, 15.0  # pesos: caminar, esperar, penalización por transbordo (min)
VB = 22.2  # km/h sin carril exclusivo, en las dos redes
TIEMPO = 315.04 / 8  # pesos por hora: salario mínimo general de 2026
PASAJE = 14  # lo que hoy se paga en cada autobús
PAGO = PASAJE / TIEMPO * 60  # y su equivalente en minutos: hoy cada transbordo cuesta otro pasaje
STATIONS = {
    "Zinacantepec": (-99.6947, 19.2801),
    "Toluca Centro": (-99.6411, 19.2703),
    "Metepec": (-99.5745, 19.2775),
    "Lerma": (-99.5148, 19.2786),
}


class Line:
    """una dirección de una línea: paradas (xy m), minutos acumulados, intervalo (min)"""

    def __init__(s, id, xy, t, h, **k):
        s.id = id
        s.xy = np.asarray(xy)
        s.t = np.asarray(t)
        s.h = h
        s.__dict__.update(k)


def access(xy, lim=1100, far=6000):
    tree = cKDTree(xy)
    cen = Z.geometry.centroid
    c = np.column_stack([cen.x, cen.y])
    r = []
    cov = np.zeros(N)
    pts = shapely.points(xy)
    for i in range(N):
        q = np.array(tree.query_ball_point(c[i], lim + RAD[i] * 2.2), int)
        if len(q):
            dd = shapely.distance(Z.geometry.values[i], pts[q]) + 0.5 * RAD[i]
            m = dd <= lim
            q, dd = q[m], dd[m]
        if not len(q):
            d0, q0 = tree.query(c[i], k=3)
            dd = np.asarray(d0, float)
            q = np.asarray(q0)
        cov[i] = dd.min()
        o = np.argsort(dd)[:60]
        r += [(i, int(q[k]), float(dd[k])) for k in o]
    return np.array(r), cov


@njit(cache=True)
def load(order, pred, w):
    # acumula demanda desde las hojas hacia el origen
    for k in range(len(order) - 1, -1, -1):
        v = order[k]
        p = pred[v]
        if p >= 0:
            w[p] += w[v]
    return w


def grid(allxy, cell=130):
    """agrupa postes cercanos en paradas físicas"""
    key = np.round(allxy / cell).astype(int)
    u, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.ravel()
    c = np.zeros((len(u), 2))
    np.add.at(c, inv, allxy)
    return c / np.bincount(inv)[:, None], inv


def assign(lines, dem, want_paths=False, pen=PT, pago=0.0, cell=130):
    """dem: matriz zona-zona. Cada transbordo cuesta `pen` más `pago` minutos. Devuelve métricas y cargas por línea."""
    allxy = np.vstack([l.xy for l in lines])
    S, inv = grid(allxy, cell)
    nS = len(S)
    nL = len(allxy)
    acc, cov = access(S)
    # nodos: 0..N origen | N..2N destino | +S poste antes de subir | +S poste después de bajar | +L a bordo
    oS = 2 * N
    oL = oS + 2 * nS
    tot = oL + nL
    I = []
    J = []
    C = []
    zi, si, dd = acc[:, 0].astype(int), acc[:, 1].astype(int), acc[:, 2]
    w = dd / WALK * WW
    I += [zi, si + oS, si + oS + nS]
    J += [si + oS, zi + N, zi + N]
    C += [w, w, w]
    k = 0
    H = np.zeros(nL)
    line = np.zeros(nL, int)
    T = np.zeros(nL)
    for n, l in enumerate(lines):
        m = len(l.xy)
        r = np.arange(k, k + m)
        H[r] = l.h
        line[r] = n
        T[r] = l.t
        I.append(r[:-1] + oL)
        J.append(r[1:] + oL)
        C.append(np.maximum(np.diff(l.t), 0.05))
        k += m
    r = np.arange(nL)
    esp = np.minimum(H / 2, 15) * WT
    I += [inv + oS, inv + oS + nS, r + oL]
    J += [r + oL, r + oL, inv + oS + nS]
    C += [esp, esp + pen + pago, np.full(nL, 0.1)]
    pr = np.array(list(cKDTree(S).query_pairs(300)))
    if len(pr):
        ww = np.hypot(*(S[pr[:, 0]] - S[pr[:, 1]]).T) / WALK * WW + 0.2
        for k in (oS, oS + nS):
            I += [pr[:, 0] + k, pr[:, 1] + k]
            J += [pr[:, 1] + k, pr[:, 0] + k]
            C += [ww, ww]
    A = csr_matrix((np.concatenate(C), (np.concatenate(I), np.concatenate(J))), shape=(tot, tot))
    tm = np.zeros((N, N), "f4")
    flow = np.zeros(tot)
    board = np.zeros(nL)
    alight = np.zeros(nL)
    P = []
    for i0 in range(0, N, 128):
        idx = np.arange(i0, min(N, i0 + 128))
        dist, pred = dijkstra(A, indices=idx, return_predecessors=True)
        for a, i in enumerate(idx):
            tm[i] = dist[a, N : 2 * N]
            w = np.zeros(tot)
            w[N : 2 * N] = dem[i]
            w[i + N] = 0
            o = np.argsort(dist[a], kind="stable")
            pd = pred[a]
            load(o, pd, w)
            flow += w
            q = np.arange(nL) + oL
            b = pd[q]
            m = (b >= oS) & (b < oL)
            board[m] += w[q[m]]
            if want_paths:
                P.append(pd.astype("i4"))
    out = dict(
        tm=tm,
        cov=cov,
        load=flow[oL:],
        board=board,
        line=line,
        S=np.vstack([S, S]),
        inv=inv,
        oS=oS,
        oL=oL,
        H=H,
        T=T,
        acc=acc,
    )
    if want_paths:
        out["pred"] = np.array(P)
    return out


def real_time(o, dem):
    """minutos reales puerta a puerta (sin pesos), desglosados, por par con demanda; requiere pred"""
    return times(
        o["pred"],
        dem.astype("f8"),
        N,
        o["oS"],
        o["oL"],
        o["S"],
        o["T"],
        o["H"],
        o["cent"] if "cent" in o else np.zeros((N, 2)),
        o["accd"],
        WALK,
    )


@njit(cache=True)
def times(pred, dem, N, oS, oL, S, T, H, cent, accd, WALK):
    R = np.full((N, N, 4), np.nan, np.float32)  # caminar, esperar, a bordo, transbordos
    for i in range(N):
        for j in range(N):
            if i == j or dem[i, j] <= 0:
                continue
            v = j + N
            p = pred[i, v]
            if p < 0:
                continue
            wk = accd[j, p - oS]
            wt = 0.0
            iv = 0.0
            nb = 0
            v = p
            while v != i:
                p = pred[i, v]
                if p < 0:
                    break
                if v >= oL:
                    if p >= oL:
                        iv += T[v - oL] - T[p - oL]
                    else:
                        wt += min(H[v - oL] / 2, 15.0)
                        nb += 1
                elif p >= oS and p < oL:
                    wk += np.sqrt((S[v - oS, 0] - S[p - oS, 0]) ** 2 + (S[v - oS, 1] - S[p - oS, 1]) ** 2) / WALK
                elif p == i:
                    wk += accd[i, v - oS]
                v = p
            R[i, j, 0] = wk
            R[i, j, 1] = wt
            R[i, j, 2] = iv
            R[i, j, 3] = nb - 1
    return R


def summarize(o, dem):
    acc = o["acc"]
    accd = np.full((N, len(o["S"])), 99, "f4")
    for k in (0, len(o["S"]) // 2):
        accd[acc[:, 0].astype(int), acc[:, 1].astype(int) + k] = acc[:, 2] / WALK
    o["accd"] = accd
    R = real_time(o, dem)
    m = R[..., 3] >= 0  # solo quien sube a algo
    w = dem[m]
    r = R[m]
    t = r[:, :3].sum(1)
    av = lambda x: float((x * w).sum() / w.sum())
    pop = Z.POBTOT.values
    return dict(
        min=av(t),
        caminar=av(r[:, 0]),
        esperar=av(r[:, 1]),
        abordo=av(r[:, 2]),
        transb=av(r[:, 3]),
        mas60=av(t > 60),
        mas30=av(t > 30),
        directo=av(r[:, 3] == 0),
        apie=float(dem[R[..., 3] < 0].sum() / dem.sum()),
        cob500=float(pop[o["cov"] <= 500].sum() / pop.sum()),
        cob800=float(pop[o["cov"] <= 800].sum() / pop.sum()),
    ), R


def train(h=15):
    from roads import TR

    s = np.column_stack(TR.transform(*np.array(list(STATIONS.values())).T))
    t = np.array([0, 5.5, 11, 16.5])
    return [Line("TREN>", s, t, h), Line("TREN<", s[::-1], t, h)]
