"""Quién gana y quién pierde en la hora pico: por escolaridad de la zona, municipio y tipo de localidad."""

import glob, importlib, pickle, json, pandas as pd
from net import *

b = importlib.import_module("05_baseline")
PK = 0.22 * D["TRAB"] + 0.30 * D["ESC"] + 0.05 * D["OTRO"]
np.fill_diagonal(PK, 0)
nets = pickle.load(open(OUT / "design.pkl", "rb"))["net"]
E = json.load(open(HERE.parent / "public/data/economia.json"))
RJ = json.load(open(HERE.parent / "public/data/red.json"))["lines"]
red = {l["code"]: l["id"] for l in RJ}
iv = {l["id"]: l["interv"]["martes"][7] for l in RJ}
csv = lambda d: pd.read_csv(glob.glob(str(DATA / d / "*/conjunto_de_datos/*.csv"))[0], dtype=str, encoding="utf-8-sig")
a = csv("x_ageb")
a = a[(a.MZA == "000") & (a.AGEB != "0000") & (a.LOC != "0000")]
a = a.assign(CVEGEO="15" + a.MUN.str.zfill(3) + a["LOC"].str.zfill(4) + a.AGEB)
i = csv("x_iter")
i = i.assign(CVEGEO="15" + i.MUN.str.zfill(3) + i["LOC"].str.zfill(4))
V = ["GRAPROES", "PHOG_IND"]
c = pd.concat([a[["CVEGEO"] + V], i[["CVEGEO"] + V]]).drop_duplicates("CVEGEO").set_index("CVEGEO")
z = Z[["CVEGEO", "MUN", "tipo"]].join(c.apply(pd.to_numeric, errors="coerce"), on="CVEGEO").reset_index(drop=True)
pop = Z.POBTOT.values.astype(float)


def mide(L, pago):
    o = assign(L, PK, True, pago=pago)
    _, R = summarize(o, PK)
    return R[..., :3].sum(-1), np.nan_to_num(R[..., 3] + 1), o["cov"]


HOY = b.mk(b.SPEED, b.intervalos(7))
th, ah, ch = mide(HOY, PAGO)
tm, am, cm = mide(
    [Line(l["id"] + s, l["g"][d]["sxy"], l["g"][d]["st"], iv[l["id"]]) for l in nets for d, s in enumerate("><")]
    + train(),
    0,
)
_, au, _ = mide(HOY, 0)  # las rutas de hoy con un solo pago
ok = np.isfinite(th) & np.isfinite(tm)
W = np.where(ok, PK, 0)
dt = np.where(ok, tm - th, 0)
dp = 13 * (am > 0) - PASAJE * ah
du = PASAJE * (au > 0) - PASAJE * ah
neto = dt / 60 * TIEMPO + dp  # pesos por viaje: tiempo más pasaje; negativo es ganar
o = np.argsort(z.GRAPROES.fillna(z.GRAPROES.median()).values, kind="stable")
q = np.empty(N, int)
q[o] = np.minimum((np.cumsum(pop[o]) / pop.sum() * 5).astype(int), 4)
xy = [np.vstack([l["g"][d]["sxy"] for d in (0, 1)]) for l in nets]
ids = {l["id"]: k for k, l in enumerate(nets)}
cod = [x["cod"] for x in E["lineas"]]
cerca = lambda n: (
    shapely.distance(Z.geometry.values, shapely.multipoints(np.vstack([xy[ids[red[x]]] for x in cod[:n]]))) <= 500
)
CE = {k: cerca(E["escenarios"][k]["lineas"]) for k in ("piloto", "primera")}


def fila(n, m):
    w = W[m]
    s = w.sum()
    p = pop[m]
    return dict(
        n=n,
        pob=int(p.sum()),
        min=float((dt[m] * w).sum() / s),
        pesos=float((dp[m] * w).sum() / s),
        pesos_unir=float((du[m] * w).sum() / s),
        neto=float((neto[m] * w).sum() / s),
        pierden=float(w[neto[m] > 0].sum() / s),
        cob_hoy=float(p[ch[m] <= 800].sum() / p.sum()),
        cob=float(p[cm[m] <= 800].sum() / p.sum()),
        **{k: float(p[v[m]].sum() / p.sum()) for k, v in CE.items()},
    )


mu = z.MUN.astype(int).values
s = W.sum()
sal = dict(
    total=fila("Todo el Valle", np.ones(N, bool)),
    escolaridad=[fila(str(k + 1), q == k) for k in range(5)],
    municipios=[fila(MUNS[k], mu == k) for k in sorted(set(mu), key=lambda k: MUNS[k])],
    rural=fila("Localidades rurales", z.tipo.values == "rural"),
    indigena=fila("Más de 40 % en hogares indígenas", (z.PHOG_IND.fillna(0).values / np.maximum(pop, 1)) > 0.4),
    mas_lento=float(W[dt > 0].sum() / s),
    mas_lento5=float(W[dt > 5].sum() / s),
    mas_rapido5=float(W[dt < -5].sum() / s),
    un_pasaje=float(W[ah == 1].sum() / W[ah >= 1].sum()),
    sin_parada=int(pop[(ch <= 800) & (cm > 800)].sum()),
    con_parada=int(pop[(ch > 800) & (cm <= 800)].sum()),
)
json.dump(sal, open(HERE.parent / "public/data/equidad.json", "w"), ensure_ascii=False)
for x in [sal["total"], *sal["escolaridad"], sal["rural"], sal["indigena"], *sal["municipios"]]:
    print({k: v if isinstance(v, (str, int)) else round(v, 2) for k, v in x.items()})
print({k: v for k, v in sal.items() if isinstance(v, (int, float))})
