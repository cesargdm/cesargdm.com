"""Simulación de agentes, 7 días: ~1.2 M viajes por día laborable, colas FIFO, capacidad, tiempos de ascenso. Salida binaria para la web."""

import pickle, json, gzip, sys, heapq, time
from numba import njit
from net import *
from trunks import P
from roads import TR, INV

PUB = HERE.parent / "public/data"
PUB.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(2020)
net = pickle.load(open(OUT / "design.pkl", "rb"))["net"]
CAP = {"A18": 160, "E12": 90, "E9": 60}
TRAINCAP = 719


def exclusivo(g):
    """parte de cada tramo entre paradas que va por carril exclusivo"""
    c = np.r_[0, np.cumsum(np.diff(g["cum"]) * g["ex"])]
    return np.diff(np.interp(g["sd"], g["cum"], c)) / np.diff(g["sd"])


LN = [
    Line(l["id"] + s, l["g"][d]["sxy"], l["g"][d]["st"], l["h"], d=d) for l in net for d, s in enumerate("><")
] + train()
nLD = len(LN)
start = np.r_[0, np.cumsum([len(l.xy) for l in LN])]
cap = np.array([CAP[l["veh"]] for l in net for _ in "ab"] + [TRAINCAP] * 2)
trunkld = np.array([l["id"][0] == "M" for l in net for _ in "ab"] + [True] * 2)
BASE = "base" in sys.argv
REGULA = 5  # min en la terminal al final de cada vuelta, en las dos redes
SENT = 1 if BASE else 2  # Matla programa las dos direcciones juntas; de hoy cada derrotero es una dirección
args = [int(x) for x in sys.argv[1:] if x.isdigit()]
if (
    BASE
):  # la red actual (GTFS estatal) con el mismo motor, demanda y calles; 50 plazas por unidad e intervalo calibrado
    import importlib

    b = importlib.import_module("05_baseline")
    b.HEAD = next((int(x[4:]) for x in sys.argv if x.startswith("cada")), b.HEAD)
    LN = b.mk(b.SPEED, b.HEAD)
    nLD = len(LN)
    start = np.r_[0, np.cumsum([len(l.xy) for l in LN])]
    cap = np.array([50] * (nLD - 2) + [TRAINCAP] * 2)
    trunkld = np.array([False] * (nLD - 2) + [True] * 2)
    EX = np.r_[np.zeros(start[-1] - 8), np.ones(8)]
else:
    EX = np.concatenate([np.r_[exclusivo(g), 0] for l in net for g in l["g"]] + [np.ones(8)])
AMK = 0.22 * D["TRAB"] + 0.30 * D["ESC"] + 0.05 * D["OTRO"]
o = assign(LN, AMK, True, pago=PAGO if BASE else 0)
m, _ = summarize(o, AMK)
print(m)
pred = o["pred"]
accd = o["accd"]
S = o["S"]
cell = o["inv"]
oS, oL = o["oS"], o["oL"]
line = o["line"]
POP = Z.POBTOT.values.astype(float)
CZ = np.column_stack([Z.geometry.centroid.x, Z.geometry.centroid.y])
near = lambda p: int(np.hypot(*(CZ - np.array(TR.transform(*p))).T).argmin())


@njit(cache=True)
def legs(O, De, pred, accd, S, oS, oL, line, N, WALK):
    n = len(O)
    ptr = np.zeros(n + 1, np.int64)
    B = np.empty(n * 5, np.int32)
    Al = np.empty(n * 5, np.int32)
    W = np.empty(n * 5, np.float32)
    last = np.zeros(n, np.float32)
    k = 0
    path = np.empty(4000, np.int32)
    for a in range(n):
        i = O[a]
        v = De[a] + N
        m = 0
        path[0] = v
        m = 1
        while v != i and m < 3999:
            v = pred[i, v]
            if v < 0:
                break
            path[m] = v
            m += 1
        wk = 0.0
        on = -1
        k0 = k
        if v == i:
            for q in range(m - 2, -1, -1):
                v = path[q]
                p = path[q + 1]
                if v >= oL:
                    if p < oL:
                        on = v - oL
                elif v >= oS:
                    if p >= oL:
                        if k - k0 < 5:
                            B[k] = on
                            Al[k] = p - oL
                            W[k] = wk
                            k += 1
                        wk = 0.0
                    elif p >= oS:
                        wk += np.sqrt((S[v - oS, 0] - S[p - oS, 0]) ** 2 + (S[v - oS, 1] - S[p - oS, 1]) ** 2) / WALK
                    elif p == i:
                        wk += accd[i, v - oS]
                else:
                    wk += accd[v - N, p - oS]
        last[a] = wk
        ptr[a + 1] = k
    return ptr, B[:k], Al[:k], W[:k], last


@njit(cache=True)
def simulate(rld, rt0, start, cap, trunk, EX, T, ptr, B, Al, W, last, t0, fac, seed, cell):
    """la gente aborda el primer autobús que pase por su parada y la deje en su bajada sin tardar mucho más que su línea"""
    B = B.copy()
    Al = Al.copy()
    mark = np.full(cell.max() + 1, -1, np.int64)
    np.random.seed(seed)
    nR = len(rld)
    nA = len(t0)
    nS = start[-1]
    off = np.zeros(nR + 1, np.int64)
    for r in range(nR):
        off[r + 1] = off[r] + start[rld[r] + 1] - start[rld[r]]
    arr = np.zeros(off[-1], np.float32)
    ld = np.zeros(off[-1], np.int16)
    bd = np.zeros(off[-1], np.int16)
    h = [(0.0, 0, 0)]
    heapq.heappop(h)
    leg = ptr[:-1].copy()
    lrun = np.full(len(B), -1, np.int32)
    qh = np.full(nS, -1, np.int64)
    qt = np.full(nS, -1, np.int64)
    nx = np.full(nA, -1, np.int64)
    head = np.full(off[-1], -1, np.int64)
    onb = np.zeros(nR, np.int64)
    ready = np.zeros(nA, np.float32)
    end = np.full(nA, -1.0, np.float32)
    wait = np.zeros(nA, np.float32)
    den = np.zeros(nA, np.int16)
    for r in range(nR):
        heapq.heappush(h, (float(rt0[r]), 1, r))
    for a in range(nA):
        if ptr[a + 1] > ptr[a]:
            heapq.heappush(h, (float(t0[a] + W[ptr[a]]), 0, a))
    pos = np.zeros(nR, np.int64)
    bias = np.empty(nR)
    for r in range(nR):
        bias[r] = 1 + 0.05 * np.random.randn()
    while len(h):
        t, ty, x = heapq.heappop(h)
        if ty == 0:
            p = cell[B[leg[x]]]
            ready[x] = t
            nx[x] = -1
            if qh[p] < 0:
                qh[p] = x
            else:
                nx[qt[p]] = x
            qt[p] = x
            continue
        r = x
        k = pos[r]
        l = rld[r]
        p = start[l] + k
        q = off[r] + k
        arr[q] = t
        a = head[q]
        nal = 0
        while a >= 0:
            nn = nx[a]
            nal += 1
            leg[a] += 1
            if leg[a] < ptr[a + 1]:
                heapq.heappush(h, (t + W[leg[a]], 0, a))
            else:
                end[a] = t + last[a]
            a = nn
        onb[r] -= nal
        nb = 0
        lastst = p == start[l + 1] - 1
        if not lastst:
            c = cell[p]
            for z in range(start[l + 1] - 1, p, -1):
                mark[cell[z]] = z
            pv = -1
            a = qh[c]
            while a >= 0:
                nn = nx[a]
                g = leg[a]
                z = Al[g] if B[g] == p else mark[cell[Al[g]]]
                sirve = z > p and T[z] - T[p] <= 1.2 * (T[Al[g]] - T[B[g]]) + 2
                if sirve and onb[r] < cap[l]:
                    if pv < 0:
                        qh[c] = nn
                    else:
                        nx[pv] = nn
                    if qt[c] == a:
                        qt[c] = pv
                    B[g] = p
                    Al[g] = z
                    y = off[r] + z - start[l]
                    nx[a] = head[y]
                    head[y] = a
                    onb[r] += 1
                    nb += 1
                    wait[a] += t - ready[a]
                    lrun[g] = r
                else:
                    if sirve:
                        den[a] += 1
                    pv = a
                a = nn
            for z in range(start[l + 1] - 1, p, -1):
                mark[cell[z]] = -1
        ld[q] = onb[r]
        bd[q] = nb
        if not lastst:
            dw = max(0.0, (nb - (18.0 if trunk[l] else 8.0)) * (0.35 if trunk[l] else 1.4)) / 60
            f = 1 + (fac[min(29, int(t / 60))] - 1) * (1 - EX[p])
            pos[r] = k + 1
            heapq.heappush(h, (t + dw + (T[p + 1] - T[p]) * f * bias[r] * (1 + 0.06 * np.random.randn()), 1, r))
    return off, arr, ld, bd, end, wait, den, lrun, B, Al


def mix(n, comp):
    w = np.array([c[0] for c in comp])
    k = rng.choice(len(w), n, p=w / w.sum())
    return np.clip(
        rng.normal(np.array([c[1] for c in comp])[k] * 60, np.array([c[2] for c in comp])[k] * 60), 262, 1405
    ), k


DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
F = dict(
    TRAB=[1, 1, 1, 1, 1, 0.55, 0.28], ESC=[1, 1, 1, 1, 1, 0.08, 0], OTRO=[1.02, 0.92, 0.95, 0.95, 1.12, 1.45, 1.25]
)  # supuestos
EV = {
    0: [("Tianguis de Metepec", (-99.6050, 19.2530), 9000, 9.5, 1.6, 2.2)],
    4: [("Mercado Juárez", (-99.6415, 19.2785), 11000, 9.5, 1.9, 2.2)],
    6: [
        ("Feria del mueble, San Mateo Atenco", (-99.5310, 19.2640), 6500, 11.5, 1.6, 2.5),
        ("Futbol en el Nemesio Díez", (-99.6669, 19.2865), 8000, 10.6, 0.35, 3.4),
    ],
}


def trips(day):
    O = []
    Q = []
    T0 = []
    U = []
    for u, (k, M) in enumerate(D.items()):
        n = int(M.sum() * F[k][day])
        if not n:
            continue
        c = rng.choice(N * N, n, p=(M / M.sum()).ravel())
        i, j = c // N, c % N
        if k == "TRAB":
            a, g = mix(n, [(0.60, 6.25, 0.95), (0.25, 7.9, 0.9), (0.15, 12.8, 1.4)])
            b, _ = mix(n, [(1, 17.9, 1.35)])
            b = np.where(g == 2, np.clip(rng.normal(21.6 * 60, 45, n), 0, 1400), b)
            b = np.where((g == 0) & (rng.random(n) < 0.35), rng.normal(15.2 * 60, 60, n), b)
        elif k == "ESC":
            a, g = mix(n, [(0.66, 6.5, 0.55), (0.34, 12.9, 0.5)])
            b = np.where(g == 0, rng.normal(13.6 * 60, 45, n), rng.normal(19.2 * 60, 45, n))
        else:
            a, _ = mix(n, [(0.55, 10.4, 1.8), (0.45, 15.5, 2.2)])
            b = a + rng.gamma(4, 38, n) + 25
        b = np.clip(np.maximum(b, a + 40), 270, 1400)
        O += [i, j]
        Q += [j, i]
        T0 += [a, b]
        U += [np.full(2 * n, u)]
    for nm, p, n, h, sd, dur in EV.get(day, []):
        z = near(p)
        d = np.hypot(*(CZ - CZ[z]).T) / 1000
        w = POP * np.exp(-0.16 * d)
        w[z] = 0
        i = rng.choice(N, n, p=w / w.sum())
        a = np.clip(rng.normal(h * 60, sd * 60, n), 300, 1300)
        b = a + dur * 60 + rng.normal(0, 18, n)
        zz = np.full(n, z)
        O += [i, zz]
        Q += [zz, i]
        T0 += [a, b]
        U += [np.full(2 * n, 2)]
    return [np.concatenate(x) for x in (O, Q, T0, U)]


fac = np.array(
    [0.88] * 6 + [1.05, 1.15, 1.12, 1.03] + [0.98] * 3 + [1.08, 1.1, 1.0, 1.0, 1.08, 1.15, 1.1, 1.0, 0.92] + [0.88] * 8
)


def headways(ptr, B, Al, W, t0):
    """intervalo por línea y hora según la carga máxima simulada"""
    a = np.repeat(np.arange(len(t0)), np.diff(ptr))
    hr = np.minimum(((t0[a] + 15) // 60).astype(int), 23)
    L = np.zeros((start[-1] + 1, 24))
    np.add.at(L, (B, hr), 1)
    np.add.at(L, (Al, hr), -1)
    H = np.zeros((nLD, 24))
    for l in range(nLD):
        H[l] = np.maximum(np.cumsum(L[start[l] : start[l + 1]], axis=0).max(0), 0)
    if BASE:
        out = np.clip(60 * cap[:, None] * 0.80 / np.maximum(H, 1), 1.5, b.HEAD)
        out[-2:] = 15
        return out, H
    H = np.maximum(H[0::2], H[1::2])
    out = np.zeros_like(H)
    hh = np.arange(24)
    pico = np.isin(hh, [6, 7, 8, 13, 14, 17, 18, 19])
    for l in range(len(H)):
        if l == len(H) - 1:
            out[l] = 15
            continue
        mxh = np.where(pico, 5, 8) if net[l]["id"][0] == "M" else np.where(pico, 10, 15)
        mxh = np.where((hh < 6) | (hh >= 21), mxh * 1.4, mxh)
        out[l] = np.clip(60 * cap[2 * l] * 0.80 / np.maximum(H[l], 1), 1.5, mxh)
    return out, H


def runs(H):
    r = []
    for l in range(nLD):
        t = 285.0 + rng.random() * (b.HEAD if BASE else 4)
        while t < 1415:
            r.append((t, l))
            t += H[l // SENT][min(23, int(t / 60))]
    r.sort()
    return np.array([x[1] for x in r]), np.array([x[0] for x in r])


def vehicles(rld, t0, tend):
    """encadena salidas en unidades físicas: regreso con 5 min de regulación"""
    pool = {}
    cnt = {}
    v = np.zeros(len(rld), int)
    km = {}
    for r in np.argsort(t0):
        l = rld[r] // 2
        d = rld[r] % 2
        q = pool.setdefault((l, d), [])
        if q and q[0][0] <= t0[r]:
            _, u = heapq.heappop(q)
        else:
            u = cnt.get(l, 0)
            cnt[l] = u + 1
        v[r] = u
        heapq.heappush(pool.setdefault((l, 1 - d), []), (tend[r] + 5, u))
    return v, cnt


BB = np.r_[S.min(0) - 3000, S.max(0) + 3000]
q16 = lambda x, k: np.clip((x - BB[k]) / (BB[k + 2] - BB[k]) * 65535, 0, 65535).astype("<u2")
STEP = 10
metrics = {}
paradas = {}
from pois import POI

PZ = []
for q in POI:
    dq = np.hypot(*(CZ - np.array(TR.transform(q[3], q[4]))).T)
    w = np.where(dq < q[5])[0]
    PZ.append(w if len(w) else np.array([dq.argmin()]))
MU = Z.MUN.astype(int).values


def zpoint(z):
    r = RAD[z] * np.sqrt(rng.random(len(z))) * 0.9
    a = rng.random(len(z)) * 6.2832
    return CZ[z, 0] + r * np.cos(a), CZ[z, 1] + r * np.sin(a)


T = o["T"]


def laboratorio(H, O, Q, t0, ptr, B, Al, W, last):
    """insumos del laboratorio web: una de cada 10 personas de un martes, con los intervalos ya reforzados"""
    s = np.sort(np.random.default_rng(1).choice(len(t0), len(t0) // STEP, replace=False))
    s = s[np.argsort(t0[s], kind="stable")]
    s = s[np.diff(ptr)[s] > 0]
    ix = np.concatenate([np.arange(ptr[a], ptr[a + 1]) for a in s])
    B, Al = B[ix], Al[ix]
    ld = line[B]
    assert cell.max() < 65536 and H.max() <= 25.5
    t12 = lambda x: np.round(x * 12).astype("<u2").tobytes()
    raw = b"".join(
        [
            np.array([0x4C41424E, nLD, start[-1], len(s), len(B)], "<u4").tobytes(),
            t12(t0[s]),
            ld.astype("<u2").tobytes(),
            t12(T),
            t12(last[s]),
            t12(W[ix]),
            cell.astype("<u2").tobytes(),
            np.diff(start).astype("<u2").tobytes(),
            (B - start[ld]).astype("<u2").tobytes(),
            (Al - start[ld]).astype("<u2").tobytes(),
            np.round(np.repeat(H, SENT, 0) * 10).astype("u1").tobytes(),
            np.round(EX * 255).astype("u1").tobytes(),
            np.diff(ptr)[s].astype("u1").tobytes(),
        ]
    )
    n = "hoy" if BASE else "matla"
    (PUB / f"lab-{n}.bin").write_bytes(gzip.compress(raw, 9))
    print(n, "personas", len(s), "tramos", len(B), "MB", len(raw) / 1e6)
    if not BASE:
        return
    geo = []
    si = []
    for _, xy, d, _ in b.raw:
        sd = np.linspace(0, d[-1], max(2, int(d[-1] / 330) + 1))
        out = []
        idx = []
        for u, v in zip(sd, sd[1:]):
            m = (d > u + 0.5) & (d < v - 0.5)
            q = np.vstack(
                [[np.interp(u, d, xy[:, k]) for k in (0, 1)], xy[m], [np.interp(v, d, xy[:, k]) for k in (0, 1)]]
            )
            q = np.array(shapely.LineString(q).simplify(6).coords)
            idx.append(len(out))
            out += q[:-1].tolist()
        idx.append(len(out))
        out.append(q[-1].tolist())
        lo, la = INV.transform(*np.array(out).T)
        geo.append(np.diff(np.round(np.column_stack([lo, la]) * 1e5).astype(int), axis=0, prepend=0).ravel().tolist())
        si.append(idx)
    json.dump(dict(geo=geo, si=si), open(PUB / "hoy.json", "w"), separators=(",", ":"))


for day in [1] if "lab" in sys.argv else args or range(7):
    rng = np.random.default_rng([2020, day])
    tt = time.time()
    O, Q, t0, U = trips(day)
    ptr, B, Al, W, last = legs(O, Q, pred, accd, S, oS, oL, line, N, WALK)
    ok = np.diff(ptr) > 0
    H, Lh = headways(ptr, B, Al, W, t0)
    plan = B, Al
    for it in range(3):
        rld, rt = runs(H)
        off, arr, ld, bd, end, wait, den, lrun, B, Al = simulate(
            rld, rt, start, cap, trunkld, EX, T, ptr, *plan, W, last, t0, fac, day, cell
        )
        # refuerza las líneas y horas donde queda gente en el andén, con la misma regla en las dos redes
        mxl = np.maximum.reduceat(ld, off[:-1])
        hr = np.minimum((rt / 60).astype(int), 23)
        full = np.zeros((nLD, 24))
        nr = np.zeros((nLD, 24))
        np.add.at(full, (rld, hr), mxl >= cap[rld])
        np.add.at(nr, (rld, hr), 1)
        sh = (full / np.maximum(nr, 1)).reshape(-1, SENT, 24).max(1)
        print(
            "  it",
            it,
            "llenos",
            round(float((mxl >= cap[rld]).mean()), 3),
            "espera",
            round(float(wait[ok].mean()), 2),
            flush=True,
        )
        if it < 2:
            k = -2 // SENT
            H[:k] = np.maximum(H * np.where(sh > 0.05, 1 - 0.45 * np.minimum(sh, 0.6), 1), 1.5)[:k]
    if "lab" in sys.argv:
        laboratorio(H, O, Q, t0, ptr, *plan, W, last)
        sys.exit()
    done = ok & (end > 0)
    dur = end - t0
    todos, tt_ = np.where(ok, dur, last), done | ~ok  # quien camina todo el viaje también cuenta
    comun = dict(
        viajes=int(ok.sum()),
        apie=int((~ok).sum()),
        sin_completar=int((ok & ~done).sum()),
        min=float(dur[done].mean()),
        min_todos=float(todos[tt_].mean()),
        min_franja=[
            float(todos[tt_ & (t0 >= a * 60) & (t0 < z * 60)].mean()) for a, z in ((6, 9), (9, 13), (13, 20), (20, 25))
        ],
        mediana=float(np.median(dur[done])),
        espera=float(wait[done].mean()),
        transb=float((np.diff(ptr)[done] - 1).mean()),
        mas60=float((dur[done] > 60).mean()),
        dejados=float((den[ok] > 0).mean()),
        motivo={
            k: dict(
                min=float(dur[q].mean()),
                mas30=float((dur[q] > 30).mean()),
                mas60=float((dur[q] > 60).mean()),
            )
            for u, k in enumerate(D)
            for q in [done & (U == u)]
            if q.any()
        },
    )
    tend = arr[off[1:] - 1]
    bus = rld < nLD - 2
    comun["horas"] = float((tend - rt + REGULA)[bus].sum() / 60)
    if BASE:
        km = np.array([l.t[-1] / 60 * b.SPEED for l in LN])
        r = comun | dict(
            en_ruta_max=int(max(((rt <= x) & (tend >= x) & (rld < nLD - 2)).sum() for x in range(300, 1440, 20))),
            km=float(km[rld][rld < nLD - 2].sum()),
            pico=m,
        )
        print(r)
        json.dump(r, open(OUT / f"hoy_{b.HEAD}_{day}.json", "w"))
        if day == 1:
            np.save(OUT / f"interv_hoy_{b.HEAD}.npy", H)
        continue
    veh, cnt = vehicles(rld, rt, tend)
    km = np.array([l["g"][d]["km"] for l in net for d in (0, 1)] + [21.0] * 2)
    act = np.array(
        [[((rt <= x) & (tend >= x) & (rld // 2 == l)).sum() for x in range(300, 1440, 30)] for l in range(len(net))]
    )
    fl = {net[l]["id"]: cnt.get(l, 0) for l in range(len(net))}
    vkm = {
        v: float(km[rld][[i for i, x in enumerate(rld) if x < nLD - 2 and net[x // 2]["veh"] == v]].sum()) for v in CAP
    }
    metrics[DAYS[day]] = comun | dict(
        ascensos=int((lrun >= 0).sum()),
        salidas=int((rld < nLD - 2).sum()),
        flota=int(sum(fl.values())),
        en_ruta_max=int(act.sum(0).max()),
        km=vkm,
        flota_linea=fl,
        flota_tipo={v: sum(fl[l["id"]] for l in net if l["veh"] == v) for v in CAP},
        por_hora=np.bincount((t0[ok] // 60).astype(int), minlength=25)[:25].tolist(),
        ascensos_linea={},
        ocup=float(np.mean(mxl[rld < nLD - 2] / cap[rld][rld < nLD - 2])),
    )
    lb = line[B] // 2
    lr = lrun >= 0
    bl = np.bincount(lb[lr], minlength=nLD // 2)
    hrs = np.zeros((nLD // 2, 24), int)
    np.add.at(hrs, (lb[lr], np.minimum((arr[off[lrun[lr]] + B[lr] - start[line[B[lr]]]] / 60).astype(int), 23)), 1)
    metrics[DAYS[day]]["ascensos_linea"] = {
        (net[l]["id"] if l < len(net) else "TREN"): [int(bl[l])] + hrs[l].tolist() for l in range(nLD // 2)
    }
    metrics[DAYS[day]]["interv"] = {net[l]["id"]: np.round(H[l], 1).tolist() for l in range(len(net))}
    x = metrics[DAYS[day]]
    hs = np.minimum((end / 60).astype(int), 23)
    x["poi"] = {}
    for q, w in zip(POI, PZ):
        x["poi"][q[0]] = dict(
            llegan=np.bincount(hs[done & np.isin(Q, w)], minlength=24).tolist(),
            salen=np.bincount((t0[done & np.isin(O, w)] // 60).astype(int), minlength=24)[:24].tolist(),
        )
    x["mun"] = {int(k): int(((MU[O] == k) & done).sum()) for k in np.unique(MU)}
    paradas[day] = np.bincount(B[lrun >= 0], minlength=start[-1])
    # binario: corridas + agentes muestreados 1:10
    dt = np.diff(arr, prepend=0)
    dt[off[:-1]] = 0
    cum = np.round((arr - np.repeat(arr[off[:-1]], np.diff(off))) * 12)
    d8 = np.diff(cum, prepend=0)
    d8[off[:-1]] = 0
    d8 = np.clip(d8, 0, 255).astype("u1")
    s = np.where(done)[0]
    s = rng.choice(s, len(s) // STEP, replace=False)
    s = s[np.argsort(t0[s])]
    ox, oy = zpoint(O[s])
    dx, dy = zpoint(Q[s])
    nl = np.diff(ptr)[s]
    ix = np.concatenate([np.arange(ptr[a], ptr[a + 1]) for a in s])
    lr = lrun[ix]
    sb = start[rld[lr]]
    parts = [
        np.array([0x4D41544C, len(rld), off[-1], len(s), len(ix)], "<u4").tobytes(),
        rld.astype("<u2").tobytes(),
        veh.astype("<u2").tobytes(),
        np.round(rt * 12).astype("<u2").tobytes(),
        np.round(t0[s] * 12).astype("<u2").tobytes(),
        np.round(end[s] * 12).clip(0, 65535).astype("<u2").tobytes(),
        q16(ox, 0).tobytes(),
        q16(oy, 1).tobytes(),
        q16(dx, 0).tobytes(),
        q16(dy, 1).tobytes(),
        lr.astype("<u2").tobytes(),
    ]
    parts += [
        d8.tobytes(),
        (ld if True else 0).clip(0, 255).astype("u1").tobytes(),
        bd.clip(0, 255).astype("u1").tobytes(),
        nl.astype("u1").tobytes(),
        U[s].astype("u1").tobytes(),
        (B[ix] - sb).astype("u1").tobytes(),
        (Al[ix] - sb).astype("u1").tobytes(),
    ]
    raw = b"".join(parts)
    assert np.diff(start).max() <= 256 and len(rld) < 65536 and max(cnt.values()) < 65536
    (PUB / f"dia{day}.bin").write_bytes(gzip.compress(raw, 9))
    x = metrics[DAYS[day]]
    print(
        DAYS[day],
        {
            k: (round(v, 3) if isinstance(v, float) else v)
            for k, v in x.items()
            if not isinstance(v, (list,)) and k not in ("ascensos_linea", "interv", "flota_linea")
        },
        "MB",
        round((PUB / f"dia{day}.bin").stat().st_size / 1e6, 2),
        round(time.time() - tt),
        "s",
        flush=True,
    )
if not BASE:  # cada día puede correr en su propio proceso; `juntar.py` une los siete
    for day in args or range(7):
        pickle.dump((metrics[DAYS[day]], paradas[day], m, BB.tolist()), open(OUT / f"dia{day}.pkl", "wb"))
