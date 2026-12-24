"""Diseño de red: 5 troncales + selección voraz de líneas desde un banco de candidatas + ajuste iterativo de intervalos."""

import pickle, json, time, sys
from net import *
from routes import *
from trunks import *
from troncales import troncal, carriles
from multiprocessing import get_context

rng = np.random.default_rng(7)
t00 = time.time()
AM = {"TRAB": 0.22, "ESC": 0.30, "OTRO": 0.05}
TOT = sum(D.values())
PK = sum(D[k] * AM[k] for k in D)
CZ = np.column_stack([Z.geometry.centroid.x, Z.geometry.centroid.y])
POP = Z.POBTOT.values.astype(float)


def served(g, lim=650):
    q = np.vstack([x["sxy"] for x in g])
    pts = cKDTree(q)
    d, _ = pts.query(CZ)
    r = np.where(d < lim + RAD * 1.6)[0]
    mp = shapely.multipoints(q)
    return r[shapely.distance(Z.geometry.values[r], mp) < lim]


cache = OUT / "pool.pkl"
MAPA = None


def _una(x):
    return MAPA(x)


def reparte(xs):
    with get_context("fork").Pool(12) as p:
        return p.map(_una, list(xs), chunksize=1)


if not cache.exists():
    import osmium

    _, _, pts, _ = pickle.load(open(OUT / "osm.pkl", "rb"))
    mun = gpd.read_file(OUT / "mun.gpkg").to_crs(32614).union_all()
    pl = [
        (t.get("name"), a, b)
        for a, b, t in pts
        if t.get("place") in ("city", "town", "village", "suburb", "hamlet", "neighbourhood") and t.get("name")
    ]
    xy = np.column_stack(TR.transform([p[1] for p in pl], [p[2] for p in pl]))
    tr = cKDTree(CZ)
    w = np.array([POP[tr.query_ball_point(q, 1300)].sum() for q in xy])
    ins = shapely.contains(mun, shapely.points(xy))
    o = np.argsort(-w)
    keep = []
    pri = {"city": 0, "town": 0, "suburb": 1, "village": 1}
    for i in o:
        if ins[i] and w[i] > 1500 and all(np.hypot(*(xy[i] - xy[j])) > 1300 for j in keep):
            keep.append(i)
    keep = keep[:170]
    print("polos", len(keep))
    hubs = [
        "portales",
        "terminal",
        "metepec",
        "galerias",
        "zina",
        "lerma_t",
        "abasto",
        "cu",
        "issemym",
        "metepec_t",
        "imss251",
        "xona",
    ]

    def ramales(i):
        r = []
        s = (pl[i][1], pl[i][2])
        dh = sorted(hubs, key=lambda h: np.hypot(*(xy[i] - np.array(TR.transform(*P[h])))))
        for h in dict.fromkeys(dh[:4] + ["portales", "terminal"]):
            L = np.hypot(*(xy[i] - np.array(TR.transform(*P[h]))))
            if L < 1800 or L > 27000:
                continue
            g = make([s, P[h]], 430)
            if g and g[0]["km"] < 2.2 * L / 1000 + 1:
                r.append(dict(a=pl[i][0], b=h, g=g, src=i))
        return r

    MAPA = ramales
    pool = [p for r in reparte(keep) for p in r]
    print("ramales", len(pool), round(time.time() - t00), flush=True)
    # diametrales: unir dos ramales que comparten centro
    cen = [p for p in pool if p["b"] in ("portales", "terminal") and p["g"][0]["km"] < 16]
    dia = []
    par = []
    for _ in range(420):
        p, q = rng.choice(len(cen), 2, replace=False)
        p, q = cen[p], cen[q]
        if p["b"] != q["b"]:
            continue
        u = p["g"][0]["xy"][0] - np.array(TR.transform(*P[p["b"]]))
        v = q["g"][0]["xy"][0] - np.array(TR.transform(*P[q["b"]]))
        if u @ v > -0.3 * np.linalg.norm(u) * np.linalg.norm(v):
            continue
        par.append((p, q))

    def diametral(k):
        p, q = par[k]
        g = make([p["g"][0]["xy"][0], P[p["b"]], q["g"][0]["xy"][0]], 430)
        return dict(a=p["a"], b=q["a"], g=g, src=-1) if g else None

    MAPA = diametral
    dia = [x for x in reparte(range(len(par))) if x]
    raw = pd.read_csv(DATA / "x_gtfs/shapes.txt")
    rn = pd.read_csv(DATA / "x_gtfs/routes.txt").set_index("route_id").route_long_name
    der = list(raw.groupby("shape_id"))

    def derrotero(k):
        rid, q = der[k]
        xy = np.column_stack(TR.transform(q.shape_pt_lon.values, q.shape_pt_lat.values))
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
        if d[-1] < 3500 or d[-1] > 48000:
            return
        k = np.linspace(0, d[-1], max(3, int(d[-1] / 2300) + 1))
        w = np.column_stack([np.interp(k, d, xy[:, 0]), np.interp(k, d, xy[:, 1])])
        g = make(list(w), 400, main=False)
        if g and g[0]["km"] < 1.35 * d[-1] / 1000:
            nm = str(rn.get(rid, "")).split(":", 1)[-1].split("→")
            return dict(a=nm[0].strip(), b=nm[-1].strip(), g=g, src=int(rid))

    MAPA = derrotero
    do = [x for x in reparte(range(len(der))) if x]
    dia += do
    print("derroteros oficiales utilizables", len(do), round(time.time() - t00), flush=True)
    pool += dia
    print("candidatas", len(pool))
    for p in pool:
        p["z"] = served(p["g"])
    pickle.dump(pool, open(cache, "wb"))
pool = pickle.load(open(cache, "rb"))
VT = 24  # km/h en carril exclusivo, con prepago y prioridad semafórica; sin carril, VB, igual que la red actual
trunk = [dict(id=i, a=w[0], b=w[-1], g=[geom(s, 600, VT, VB) for s in troncal(w)]) for i, w in TRUNK]
en_carril = carriles([g for t in trunk for g in t["g"]], True)


def speed(p):
    """BRT abierto: las líneas de barrio usan el carril exclusivo donde coinciden con una troncal"""
    for g in p["g"]:
        mid = (g["xy"][1:] + g["xy"][:-1]) / 2
        L = np.diff(g["cum"])
        lane = en_carril(mid, np.diff(g["xy"], axis=0) / np.maximum(L, 1e-9)[:, None])
        g["lane"] = float(L[lane].sum() / L.sum())
        g["ex"] = lane
        g["t"] = np.r_[0, np.cumsum(L / 1000 / np.where(lane, VT, VB) * 60)]
        g["st"] = np.interp(g["sd"], g["cum"], g["t"])
        g["min"] = g["t"][-1]


for p in pool:
    speed(p)
for t in trunk:
    t["z"] = served(t["g"], 800)
    for g in t["g"]:
        g["lane"] = float(np.diff(g["cum"])[g["ex"]].sum() / g["cum"][-1])

TB = np.load(OUT / "tmbase.npz")["tm"]
CAP = {"A18": 160, "E12": 90, "E9": 60}
NICE = np.array([1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7.5, 10, 12, 15])


def lines(net):
    return [
        Line(l["id"] + s, l["g"][d]["sxy"], l["g"][d]["st"], l["h"], d=d) for l in net for d, s in enumerate("><")
    ] + train()


def retime(net, o, final):
    nl = 2 * len(net)
    mx = np.array([o["load"][o["line"] == i].max() for i in range(nl)]).reshape(-1, 2).max(1)
    bd = np.bincount(o["line"], o["board"])[:nl].reshape(-1, 2).sum(1)
    for l, x, b in zip(net, mx, bd):
        l["pk"] = float(x)
        l["bpk"] = float(b)
        T = l["g"][0]["min"] + l["g"][1]["min"] + 10
        l["ciclo"] = T
        l["veh"] = (
            "A18"
            if l["id"][0] == "M" or 60 * 90 * 0.85 / max(x, 1) < 3
            else "E12"
            if 60 * 60 * 0.85 / max(x, 1) < 6
            else "E9"
        )
        h = min(60 * CAP[l["veh"]] * 0.85 / max(x, 1), 5 if l["id"][0] == "M" else 10)
        nh = NICE[NICE <= h + 0.01]
        nh = nh[-1] if len(nh) else 1.5
        l["h"] = float(nh if final else (nh + l["h"]) / 2)
        l["fleet"] = int(np.ceil(T / l["h"]))


hist = []


def run(net, tag, final=False):
    o = assign(lines(net), PK, True)
    m, R = summarize(o, PK)
    retime(net, o, final)
    f = sum(l["fleet"] for l in net)
    hist.append(dict(tag=tag, flota=f, lineas=len(net), **m))
    print(tag, len(net), f, {k: round(v, 3) for k, v in m.items()}, round(time.time() - t00), flush=True)
    return o


net = [dict(t, id=t["id"], h=3.0) for t in trunk]
used = set()
nb = 0
key = lambda p: p["src"] if p["src"] >= 0 and "z" in p else None


SOCIAL = 4.0  # peso, por habitante, de no dejar una zona sin la parada que hoy tiene


def add(W, n, covgain, sin=None):
    """agrega n líneas que más reducen el rezago frente a la red actual; `sin` son las zonas que hoy tienen parada y la perderían"""
    global nb
    W = W.copy()
    cov = np.zeros(N, bool)
    for l in net:
        cov[l["z"]] = True
    tz = np.zeros(N, bool)
    for l in net[:5]:
        tz[l["z"]] = True
    tz = np.where(tz)[0]
    for _ in range(n):
        best = (0, None)
        rowt = W[:, tz].sum(1) + W[tz, :].sum(0)
        for k, p in enumerate(pool):
            if k in used:
                continue
            z = p["z"]
            c = p["g"][0]["min"] + p["g"][1]["min"] + 25
            v = (W[np.ix_(z, z)].sum() + 0.22 * rowt[z].sum() + covgain * POP[z][~cov[z]].sum()) / c
            if sin is not None:
                v += SOCIAL * POP[z][sin[z] & ~cov[z]].sum() / c
            if v > best[0]:
                best = (v, k)
        k = best[1]
        if k is None:
            break
        p = pool[k]
        z = p["z"]
        W[np.ix_(z, z)] *= 0.12
        W[np.ix_(z, tz)] *= 0.7
        W[np.ix_(tz, z)] *= 0.7
        cov[z] = True
        used.add(k)
        nb += 1
        net.append(dict(p, id=f"B{nb}", h=6.0))


NMAX = int(sys.argv[1]) if len(sys.argv) > 1 else 100
add(PK * 40, 36, 3.0)
o = run(net, "semilla")
while len(net) < NMAX + 5:
    gap = PK * np.clip(o["tm"] - 0.85 * TB, 0, 60)
    add(gap, 8, 2.5)
    o = run(net, "expansion")
for r in range(7):
    o = run(net, "ajuste")
    if r < 5:

        def value(l):
            return l["bpk"] / l["fleet"]

        w = sorted([l for l in net if l["id"][0] == "B"], key=value)[:7]
        w = [l for l in w if value(l) < 30]
        net = [l for l in net if not any(l is x for x in w)]
        gap = PK * np.clip(o["tm"] - 0.8 * TB, 0, 60)
        add(gap, len(w), 2.0)
net = (
    net[:5] + sorted([l for l in net[5:] if l["bpk"] > 160], key=lambda l: -l["bpk"])[:89]
)  # las 89 locales con más ascensos
# líneas sociales: se agregan solo por quien tardaría más que hoy o se quedaría sin parada a 800 m, y ya no se quitan
TC = np.load(OUT / "tmbase.npz")
for r in range(3):
    o = run(net, "social")
    add(PK * np.clip(o["tm"] - TC["tm"], 0, 60), 5, 0.0, (TC["cov"] <= 800) & (o["cov"] > 800))
for r in range(4):
    o = run(net, "final", True)
pickle.dump(dict(net=net, hist=hist), open(OUT / "design_v1.pkl", "wb"))
for l in net:
    print(
        l["id"],
        l["a"],
        "–",
        l["b"],
        round(l["g"][0]["km"], 1),
        "km",
        l["veh"],
        l["h"],
        "min",
        l["fleet"],
        "u",
        round(l["pk"]),
        "pax/h",
        round(l["bpk"]),
    )
