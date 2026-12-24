"""Catálogo de paradas físicas: primero se decide dónde hay parada en la calle y después qué líneas la usan.

Norma: NOM-004-SEDATU-2023, 8.5 y tabla 65, y guía de WRI México. Fuera de puentes, túneles, rampas, vías de acceso controlado y cuerpos
centrales con lateral; tramo de detención recto (20 m articulado, 12 m los demás); pegada a la esquina y fuera del cruce peatonal; a media
cuadra solo si la cuadra mide 250 m o más. Máximo 300 m entre paradas locales, 600 m entre estaciones centrales y 450 m entre estaciones
laterales. Las estaciones troncales se eligen por pares, una por sentido. Una línea local usa la parada que ya existe antes de abrir otra."""

import pickle, collections, json, re, numpy as np, shapely
from common import *
from roads import TR
from routes import NAMES, XY as NXY, CENTRAL, BEST, clean
from troncales import carriles, muestras
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components

HW = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street"}
CRUCE = {"trunk": 14, "primary": 11, "secondary": 8, "tertiary": 7}  # media sección de la calle que se cruza, m
ways, _, _, _ = pickle.load(open(OUT / "osm.pkl", "rb"))
W = [(c, t) for _, c, t in ways if t["highway"].replace("_link", "") in HW]
deg = collections.Counter()
pos = {}
lados = collections.defaultdict(list)
for c, t in W:
    for i, n in enumerate(c):
        deg[n[0]] += 1 if i in (0, len(c) - 1) else 2
        pos[n[0]] = n[1:]
        lados[n[0]].append(CRUCE.get(t["highway"].replace("_link", ""), 5))
J = [k for k, v in deg.items() if v >= 3]
JX = np.column_stack(TR.transform(*np.array([pos[k] for k in J]).T))
JW = np.array([sorted(lados[k])[-2] if len(lados[k]) > 1 else lados[k][0] for k in J], float)
KJ = cKDTree(JX)
G = [shapely.LineString(np.column_stack(TR.transform([n[1] for n in c], [n[2] for n in c]))) for c, _ in W]
TT = shapely.STRtree(G)
MALA = np.array(
    [
        bool({"bridge", "tunnel"} & {k for k, v in t.items() if v != "no"})
        or t["highway"].startswith("motorway")
        or t["highway"].endswith("_link")
        or t.get("motorroad") == "yes"
        or t.get("junction") == "roundabout"
        for _, t in W
    ]
)
CL = np.array([t["highway"].replace("_link", "") for _, t in W])
KN = cKDTree(NXY)
PASO = 5.0
CEN = shapely.STRtree([shapely.LineString(BEST[e][4]) for e in CENTRAL])


S = []  # paradas físicas: dict(p, u rumbo, L tramo, t en carril troncal, bh autobuses por hora)
EN_CARRIL = None  # ¿el punto va por un carril troncal de su mismo sentido?
en = lambda g, s: np.column_stack([np.interp(s, g["cum"], g["xy"][:, k]) for k in (0, 1)])


def rumbos(g, s):
    v = en(g, np.clip(s + 15, 0, g["cum"][-1])) - en(g, np.clip(s - 15, 0, g["cum"][-1]))
    return v / np.maximum(np.hypot(*v.T), 1e-9)[:, None]


MAX = 3  # posiciones de atraque por parada: la tabla 65 llega a "más de dos autobuses"


def cupo(x, b):
    return np.ceil((x["bh"] + b) * (30 if x["t"] else 40) / 3600 / 0.4) <= MAX


def existentes(g, tr, L):
    """paradas ya abiertas por donde pasa la línea, en su sentido: (posición, índice)"""
    if not S:
        return []
    q, u = muestras(g, 5)
    t = cKDTree(q)
    r = []
    for i, x in enumerate(S):
        k = np.array(t.query_ball_point(x["p"], 22 if x["t"] else 14), int)
        if x["L"] < L or not len(k):
            continue
        k = k[u[k] @ x["u"] > 0.85]
        for c in np.split(np.sort(k), np.where(np.diff(np.sort(k)) > 20)[0] + 1) if len(k) else []:
            r.append((float(c[np.hypot(*(q[c] - x["p"]).T).argmin()] * 5), i))
    return r


def candidatas(g, L, tr, reusa=True, b=0.0):
    """posiciones del frente del autobús: (metros, costo, parada existente o -1)"""
    xy, cum = g["xy"], g["cum"]
    D = cum[-1]
    q = np.arange(0, D + PASO, PASO).clip(0, D)
    P = en(g, q)
    U = rumbos(g, q)
    w = TT.nearest(shapely.points(P))
    mala = MALA[w]
    clase = CL[w]
    if not tr:
        k = np.where(clase == "trunk")[0]
        if len(k):
            mala[k] |= np.isin(np.arange(len(k)), CEN.query(shapely.points(P[k]), "dwithin", 4)[0])
    d, i = KJ.query(xy)
    v = np.where(d < 0.6)[0]
    js, ix = np.unique(np.round(cum[v], 1), return_index=True)
    jw = JW[i[v]][ix]
    n = max(1, int(np.ceil(L / PASO)))
    recta = np.zeros(len(q), bool)
    limpia = np.zeros(len(q), bool)
    for k in range(n, len(q)):  # la distancia entre la cuerda y el arco delata curvas dentro del tramo de detención
        c = P[k] - P[k - n]
        s = np.hypot(*c)
        seg = P[k - n : k + 1] - P[k - n]
        recta[k] = s > 0 and np.abs(seg @ np.array([-c[1], c[0]]) / s).max() < 0.6
        limpia[k] = not mala[k - n : k + 1].any()
    car = np.zeros(len(q), bool) if tr else EN_CARRIL(P, U)
    g["car"] = (q, car)
    out = []
    ya = existentes(g, tr, L) if reusa else []
    ya = [
        (z, j)
        for z, j in ya
        if (
            tr or car[max(0, int(z / PASO) - 6) : int(z / PASO) + 7].any()
            if S[j]["t"]
            else not tr and not car[min(int(z / PASO), len(q) - 1)]
        )
    ]
    lleno = [(z, j) for z, j in ya if not cupo(S[j], b)]
    ya = [y for y in ya if y not in lleno]
    zl = np.array([z for z, _ in lleno])
    zs = np.array([z for z, _ in ya])
    out = [(z, -25.0, j) for z, j in ya]
    E = np.array([x["p"] for x in S if x["t"]]) if S and reusa else np.zeros((0, 2))
    de = cKDTree(E).query(P)[0] if len(E) else np.full(len(P), 1e9)
    X = [x for x in S if x["t"] == tr] if reusa else []
    dop = np.full(len(P), 1e9)
    if X:
        t = cKDTree([x["p"] for x in X])
        XU = np.array([x["u"] for x in X])
        for k, c in enumerate(t.query_ball_point(P, 90)):
            if c and (XU[c] @ U[k]).min() < -0.8:
                dop[k] = 0
    for k in range(n, len(q)):
        s = q[k]
        dl = (
            np.abs(zl - s).min() if len(zl) else 1e9
        )  # junto a una parada llena se abre otra, a 50 m o más para que no se estorben
        if (car[k] and reusa and dl > 150) or dl < 50 or not (recta[k] and limpia[k]):
            continue
        b = np.searchsorted(js, s)
        a0, wa = (js[b - 1], jw[b - 1]) if b else (0.0, 0.0)
        a1, wb = (js[b], jw[b]) if b < len(js) else (D, 0.0)
        if s - L < a0 + wa + 5 or s > a1 - wb - 6:
            continue  # cruce peatonal de 3 m más 2 m de margen (3 m antes de la esquina)
        if len(zs) and np.abs(zs - s).min() < (250 if tr else 150):
            continue
        tras, ante = s - L - a0 - wa - 5, a1 - wb - 6 - s
        lejos = min(tras, ante)
        if lejos > 15 and a1 - a0 < 250:
            continue
        out.append(
            (
                s,
                (lejos if lejos < 15 else 60)
                + (6 if ante < tras else 0)
                + {"residential": 12, "living_street": 40}.get(clase[k], 0)
                - 45 * max(0, 1 - de[k] / 120)
                - (15 if dop[k] == 0 else 0),
                -1,
            )
        )
    return sorted(out), D


def elige(c, D, mx, car=None, piso=0.5):
    """programación dinámica: separación cercana al máximo permitido, en las mejores posiciones; un exceso solo donde no hay otra. mx: máximo por metro de línea"""
    s = np.array([x[0] for x in c])
    w = np.array([x[1] for x in c])
    F = np.r_[0, np.cumsum(mx)] * PASO
    I = np.interp(s, np.arange(len(F)) * PASO, F)
    if len(s) < 2:
        return None
    C = np.full(len(s), 1e12)
    R = np.full(len(s), -1)
    C[:] = w + s * 0.3 + np.where(s > 180, (s - 180) * 8, 0)
    for j in range(1, len(s)):
        dd = s[j] - s[:j]
        M = (I[j] - I[:j]) / np.maximum(dd, 1e-9)
        k = np.where(dd >= M * piso)[0]
        if not len(k):
            continue
        x = dd[k]
        M = M[k]
        cost = C[k] + w[j] + 60 + np.abs(x - 0.93 * M) * 0.25 + np.where(x > M, 300 + (x - M) * 8, 0)
        b = cost.argmin()
        if cost[b] < C[j]:
            C[j] = cost[b]
            R[j] = k[b]
    f = D - s
    j = (C + f * 0.3 + np.where(f > 180, (f - 180) * 8, 0)).argmin()
    o = []
    while j >= 0:
        o.append(j)
        j = R[j]
    o = o[::-1]
    return o, np.diff(I[o]) / np.diff(s[o])


def abre(g, s, L, tr):
    p, u = en(g, np.array([s]))[0], rumbos(g, np.array([s]))[0]
    S.append(dict(p=p, u=u, L=L, t=tr, bh=0.0))
    return len(S) - 1


def fija(g, c, o, L, tr):
    return [
        c[k][2]
        if c[k][2] >= 0
        else abre(g, c[k][0], L, tr if tr is True else bool(tr[min(int(c[k][0] / PASO), len(tr) - 1)]))
        for k in o
    ]


def extremos(c, D, L):
    """si el final de la línea no tiene un tramo válido cerca, la terminal necesita su propio espacio fuera del arroyo"""
    if not c or c[0][0] > 180:
        c = [(float(L), 100.0, -1)] + c
    if c[-1][0] < D - 180:
        c = c + [(D, 100.0, -1)]
    return c


def separacion(a, b):
    """para cada muestra de a (cada 5 m), distancia a la dirección contraria"""
    q = np.arange(0, a["cum"][-1] + PASO, PASO)
    p, u = muestras(b)
    return cKDTree(np.column_stack([p, -u * 30])).query(np.column_stack([en(a, q), rumbos(a, q) * 30]))[0]


def estaciones(l):
    """las dos direcciones a la vez: cada estación de ida trae la mejor pareja de vuelta"""
    a, b = l["g"]
    ca, Da = candidatas(a, 20, True)
    cb, Db = candidatas(b, 20, True)
    ca, cb = extremos(ca, Da, 20), extremos(cb, Db, 20)
    sb = np.array([x[0] for x in cb])
    pb, ub = en(b, sb), rumbos(b, sb)
    t = cKDTree(pb)
    sa = np.array([x[0] for x in ca])
    pa, ua = en(a, sa), rumbos(a, sa)
    par = {}
    c2 = []
    for k, (s, w, i) in enumerate(ca):
        o = [
            (cb[m][1] + 0.8 * max(0, np.hypot(*(pb[m] - pa[k])) - 30), m)
            for m in t.query_ball_point(pa[k], 280)
            if ub[m] @ ua[k] < -0.5
        ]
        if o:
            par[k] = min(o)[1]
        c2.append((s, w + (min(200, min(o)[0]) if o else 200), i))
    mx = lambda x, y: np.where(separacion(x, y) <= 40, 600.0, 450.0)
    oa, la = elige(c2, Da, mx(a, b))
    q = {par[k] for k in oa if k in par}
    ob, lb = elige([(s, w - 200 if m in q else w + 150, i) for m, (s, w, i) in enumerate(cb)], Db, mx(b, a), piso=0.35)
    return [
        (fija(a, ca, oa, 20, True), [ca[k][0] for k in oa], la),
        (fija(b, cb, ob, 20, True), [cb[k][0] for k in ob], lb),
    ]


TIPO = re.compile(r"^(Privada|Andador|Cerrada|Callejón|Retorno|Sin Nombre|\d+$)", re.I)


def texto(s):
    try:
        s = s.encode("latin1").decode("utf8") if "Ã" in s else s
    except UnicodeError:
        pass
    s = re.sub(r"\s+", " ", re.sub(r"^(de |del )", "", clean(s))).strip()
    s = s[:1].upper() + s[1:]
    return (
        re.sub(r"\bDe (La|Las|Los|El|Mayo)\b", lambda m: "de " + (m[1] if m[1] == "Mayo" else m[1].lower()), s)
        .replace("HIdalgo", "Hidalgo")
        .replace("Atamirano", "Altamirano")
        .replace(" Pasando", "")
    )


def nombra():
    """un nombre por parada física, el mismo para las dos aceras y para todas las líneas"""
    via = [(q[1], q[2], t["name"]) for c, t in W if t.get("name") for q in c]
    T = cKDTree(np.column_stack(TR.transform([v[0] for v in via], [v[1] for v in via])))
    P = np.array([x["p"] for x in S])
    op = []
    for x in S:
        calle = texto(W[TT.nearest(shapely.Point(x["p"]))][1].get("name", ""))
        o = []
        for r in (90, 250, 700):
            for j in sorted(T.query_ball_point(x["p"], r), key=lambda j: np.hypot(*(T.data[j] - x["p"]))):
                n = texto(via[j][2])
                if (
                    n
                    and len(n) < 34
                    and n not in o
                    and n.lower() not in calle.lower()
                    and calle.lower() not in n.lower()
                ):
                    o.append(n)
            if any(not TIPO.match(n) for n in o):
                break
        o.sort(key=lambda n: bool(TIPO.match(n)))
        op.append((o[0] if o else calle or "Parada", calle, o[1] if len(o) > 1 else ""))

    def grupos(ns):
        d = collections.defaultdict(list)
        r = []
        for i, n in enumerate(ns):
            d[n].append(i)
        for n, ix in d.items():
            z = connected_components(cKDTree(P[ix]).sparse_distance_matrix(cKDTree(P[ix]), 160), directed=False)[1]
            r.append((n, [[ix[k] for k in np.where(z == c)[0]] for c in range(z.max() + 1)]))
        return r

    ns = [o[0] for o in op]
    for campo in (1, 2):
        for n, gs in grupos(ns):
            if len(gs) > 1:
                for g in gs:
                    e = collections.Counter(
                        op[i][campo] for i in g if op[i][campo] and op[i][campo] not in n
                    ).most_common(1)
                    if e:
                        for i in g:
                            ns[i] = f"{n} y {e[0][0]}" if campo == 1 else f"{n.split(' y ')[0]} y {e[0][0]}"
    for n, gs in grupos(ns):
        for k, g in enumerate(gs[1:], 2):
            for i in g:
                ns[i] = f"{n} {k}"
    return ns


if __name__ == "__main__":
    d = pickle.load(open(OUT / "design_v1.pkl", "rb"))
    net = d["net"]
    EN_CARRIL = carriles([g for l in net[:5] for g in l["g"]])
    A = dict(paradas=0, antes_viables=0)
    antes = {"M": [], "B": []}
    ahora = {"M": [], "B": []}
    pte = 0
    est = 0
    uso = collections.defaultdict(list)
    larga = []
    for l in sorted(net, key=lambda l: (l["id"][0] != "M", l["veh"] != "A18", l["h"])):
        tr = l["id"][0] == "M"
        L = 20 if l["veh"] == "A18" else 12
        T_ = "M" if tr else "B"
        res = []
        for g in l["g"]:
            A["paradas"] += len(g["sd"])
            ok = np.array([x[0] for x in candidatas(g, L, tr, False)[0]])
            A["antes_viables"] += int(sum(np.abs(ok - s).min() <= PASO / 2 for s in g["sd"]))
            antes[T_] += np.diff(g["sd"]).tolist()
            pte += int(MALA[TT.nearest(shapely.points(g["sxy"]))].sum())
        if tr:
            res = estaciones(l)
        else:
            for g in l["g"]:
                c, D = candidatas(g, L, False, b=60 / l["h"])
                c = extremos(c, D, L)
                car = g["car"][1]
                o, lim = elige(c, D, np.where(car, 600.0, 300.0))
                res.append((fija(g, c, o, L, car), [c[k][0] for k in o], lim))
        for dr, (g, (ix, sd, lim)) in enumerate(zip(l["g"], res)):
            sd = np.array(sd)
            assert (np.diff(sd) > 0).all() and len(sd) > 1, l["id"]
            gap = np.diff(sd)
            ahora[T_] += list(zip(gap.tolist(), lim.tolist()))
            est += 0 if tr else sum(S[i]["t"] for i in ix)
            for i in ix:
                uso[i].append((l["id"], 60 / l["h"], L))
                S[i]["bh"] += 60 / l["h"]
            larga += [(float(x), l["id"], dr, float(s)) for x, m, s in zip(gap, lim, sd) if x > m + 100]
            p = np.array([S[i]["p"] for i in ix])
            g.update(sd=sd, sxy=p, st=np.interp(sd, g["cum"], g["t"]), sitio=ix)
            del g["car"]
    # los 24 km/h del carril suponen una estación cada 600 m: cada parada adicional cuesta 20 s
    # también se cobra en la avenida troncal sin carril, donde VB ya incluye paradas: perjudica a Matla en 0.2 % del recorrido y 4 autobuses de 2,014
    for l in net:
        for g in l["g"]:
            c = EN_CARRIL(en(g, g["sd"]), rumbos(g, g["sd"]))
            x = np.r_[0, np.cumsum(np.where(c[1:] & c[:-1], np.clip(1 - np.diff(g["sd"]) / 600, 0, None), 0) * 20 / 60)]
            g["t"] = g["t"] + np.interp(g["cum"], g["sd"], x)
            g["st"] = g["st"] + x
            g["min"] = g["t"][-1]
        l["ciclo"] = l["g"][0]["min"] + l["g"][1]["min"] + 10
        l["fleet"] = int(np.ceil(l["ciclo"] / l["h"]))
    A["flota"] = sum(l["fleet"] for l in net)
    ns = nombra()
    P = np.array([x["p"] for x in S])
    U = np.array([x["u"] for x in S])
    t = np.array([x["t"] for x in S])
    assert set(uso) == set(range(len(S)))
    for l in net:
        for g in l["g"]:
            g["names"] = [ns[i] for i in g["sitio"]]
    # posiciones de atraque: 30 s por autobús en estación prepagada, 40 s en la acera, con saturación de 40 % (guía BRT de ITDP)
    bh = np.array([sum(x[1] for x in uso[i]) for i in range(len(S))])
    assert np.allclose(bh, [x["bh"] for x in S])
    mod = np.ceil(bh * np.where(t, 30, 40) / 3600 / 0.4).astype(int)
    lat = []
    dist = np.full(len(S), 1e9)
    for i in range(len(S)):
        m = (
            [k for k in cKDTree(P).query_ball_point(P[i], 280) if t[k] == t[i] and U[k] @ U[i] < -0.5]
            if i == 0
            else [k for k in KP.query_ball_point(P[i], 280) if t[k] == t[i] and U[k] @ U[i] < -0.5]
        )
        if i == 0:
            KP = cKDTree(P)
        if m:
            k = min(m, key=lambda k: np.hypot(*(P[k] - P[i])))
            dist[i] = np.hypot(*(P[k] - P[i]))
            lat.append(abs(U[i][0] * (P[k] - P[i])[1] - U[i][1] * (P[k] - P[i])[0]))
        else:
            lat.append(1e9)
    lat = np.array(lat)
    isla = t & (lat <= 25) & (dist <= 60) & carriles([g for l in net[:5] for g in l["g"]], True)(P, U)
    for i, x in enumerate(S):
        x.update(n=ns[i], mod=int(mod[i]), isla=bool(isla[i]), lineas=sorted({y[0] for y in uso[i]}))
    for k, mx in (("M", 600), ("B", 300)):
        x = np.array(ahora[k])
        y = np.array(antes[k])
        loc = x[x[:, 1] <= mx + 1] if k == "M" else x[x[:, 1] <= 301]
        A[k] = dict(
            antes=float(np.median(y)),
            ahora=float(np.median(loc[:, 0])),
            antes_cumple=float((y <= mx + 1).mean()),
            cumple=float((loc[:, 0] <= loc[:, 1] + 1).mean()),
            max=float(x[:, 0].max()),
            largos=int((x[:, 0] > x[:, 1] + 100).sum()),
            n=len(x),
        )
    sh = np.array([len(x["lineas"]) > 1 for x in S])
    A.update(
        nuevas=sum(len(g["sd"]) for l in net for g in l["g"]),
        sitios=len(S),
        estaciones=int(t.sum()),
        locales=int((~t).sum()),
        compartidas=int(sh.sum()),
        en_puente_o_rampa=pte,
        en_estaciones=est,
        isla=int(isla.sum()),
        par=int((t & ~isla & (dist <= 280)).sum()),
        sola=int((t & (dist > 280)).sum()),
        cruce_par=float(np.median(dist[t & ~isla & (dist < 1e8)])),
        local_enfrente=float((dist[~t] <= 100).mean()),
        modulos=int(mod[~t].sum()),
        dobles=int((mod > 1).sum()),
        triples=int((mod > 2).sum()),
        excedidas=int((mod > MAX).sum()),
        max_bh=float(bh.max()),
        max_mod=int(mod.max()),
        mod_est=int(mod[t].sum()),
        nombres=len(set(ns)),
    )
    pickle.dump(dict(d, sitios=S), open(OUT / "design.pkl", "wb"))
    json.dump(A, open(OUT / "paradas.json", "w"))
    print(json.dumps(A, indent=1))
    print(sorted(larga, reverse=True)[:25])
