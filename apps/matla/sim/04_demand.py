"""Demanda de transporte público zona-a-zona: OD municipal observada (Censo 2020) + gravedad con empleo/escuelas DENUE."""

import sys

B = [float(x) for x in sys.argv[1:4]] or [0.6, 0.9, 0.6]
import pandas as pd, geopandas as gpd, numpy as np, json
from common import *

# beta de gravedad (1/km), calibradas para que la red actual (GTFS) reproduzca los tiempos medios del Censo; ver 05_baseline.py
c = [
    "MUN",
    "FACTOR",
    "EDAD",
    "ASISTEN",
    "MUN_ASI",
    "ENT_PAIS_ASI",
    "TIE_TRASLADO_ESCU",
    "MUN_TRAB",
    "ENT_PAIS_TRAB",
    "TIE_TRASLADO_TRAB",
] + [f"MED_TRASLADO_{k}{i}" for k in ("ESC", "TRAB") for i in (1, 2, 3)]
p = pd.read_csv(DATA / "x_micro/Personas15.CSV", usecols=c)
p = p[p.MUN.isin(MUNS)]
TM = {1: 7.5, 2: 23, 3: 45, 4: 90, 5: 150}


def mode(q, k):
    m = q[[f"MED_TRASLADO_{k}{i}" for i in (1, 2, 3)]]
    h = lambda *v: m.isin(v).any(axis=1)
    return np.select(
        [h(6, 3, 4, 5), h(7), h(11), h(10), h(8, 9), h(2), h(1)],
        ["publico", "personal", "auto", "moto", "taxi", "bici", "pie"],
        "otro",
    )


st = {}
od = {}
for k, t, mu, en in (
    ("TRAB", "TIE_TRASLADO_TRAB", "MUN_TRAB", "ENT_PAIS_TRAB"),
    ("ESC", "TIE_TRASLADO_ESCU", "MUN_ASI", "ENT_PAIS_ASI"),
):
    q = p[p[t].notna() & (p[t] != (7 if k == "TRAB" else 6))].copy()
    q["modo"] = mode(q, k)
    # el tiempo "no determinado" se conserva como viaje pero no entra al promedio
    q["tm"] = q[t].map(TM)
    q["w"] = q.FACTOR
    m = q.groupby("modo").w.sum()
    # tiempos solo de quien viaja dentro del Valle, que es lo que el modelo simula
    v = q[q.tm.notna() & q[en].fillna(15).eq(15) & q[mu].isin(MUNS)]
    tm = v.groupby("modo").apply(lambda g: np.average(g.tm, weights=g.w))
    pub = v[v.modo == "publico"]
    long = pub[pub.tm >= 45].w.sum() / pub.w.sum()
    st[k] = dict(
        personas=int(m.sum()),
        modo={a: int(b) for a, b in m.items()},
        min={a: round(b, 1) for a, b in tm.items()},
        publico_mas30=round(long, 3),
        publico_tiempos={int(a): round(b / pub.w.sum(), 3) for a, b in pub.groupby(t).w.sum().items()},
    )
    e = q[en].fillna(15)
    mm = q[mu]
    q["dst"] = np.where(
        (e == 15) & mm.isin(MUNS),
        mm,
        np.where(
            (e == 9) | ((e == 15) & mm.isin([57, 37, 39, 104, 33, 109, 121, 13, 20, 60, 24, 58, 81, 31, 29, 70, 122])),
            -9,
            -1,
        ),
    )
    od[k] = q.groupby(["MUN", "dst", "modo"]).w.sum().unstack(fill_value=0)
json.dump(st, open(OUT / "censo.json", "w"), indent=1)
print(json.dumps(st, indent=0))
Z = gpd.read_file(OUT / "zones.gpkg")
n = len(Z)
xy = Z[["x", "y"]].values / 1000
d = np.hypot(*(xy[:, None] - xy[None]).transpose(2, 0, 1))
car = np.clip((Z.VPH_AUTOM / Z.TVIVPARHAB.clip(lower=1)).fillna(0.4), 0, 1)
Z["auto"] = car
W = {
    "TRAB": (Z.POCUPADA * (1 - 0.55 * car), Z.emp + 1, B[0], 0.90),
    "ESC": (
        (Z.P_6A11 * 0.5 + Z.P_12A14 + Z.P15A17A * 1.3 + Z.P18A24A * 1.6) * (1 - 0.45 * car),
        Z.esc + Z["sup"] * 1.6 + 1,
        B[1],
        0.93,
    ),
}
walkoff = 1 / (1 + np.exp(-(d - 1.1) / 0.25))  # viajes cortos se hacen a pie
M = {}
ext = np.zeros(n)
for k, (O, D, b, att) in W.items():
    T = np.zeros((n, n))
    O = O.values
    D = D.values
    for (i, j), row in od[k].iterrows():
        tot = row["publico"] * att
        I = Z.index[Z.MUN == i]
        if j == -9:
            ext[I] += tot * O[I] / O[I].sum()
            continue
        if j < 0:
            continue
        J = Z.index[Z.MUN == j]
        f = O[I][:, None] * D[J][None] * np.exp(-b * d[np.ix_(I, J)]) * walkoff[np.ix_(I, J)]
        # restringe por origen: la población ocupada determina cuántos salen de cada zona
        f = f / np.maximum(f.sum(1, keepdims=True), 1e-12) * (O[I] / O[I].sum())[:, None]
        T[np.ix_(I, J)] += tot * f
    M[k] = T
    print(k, "viajes ida", T.sum(), "km medio (recta)", (T * d).sum() / T.sum())
# Otros propósitos: SUPUESTO 0.40 viajes por cada viaje de trabajo/escuela (EOD-ZMVM 2017 como referencia de orden)
O = (Z.POBTOT * (1 - 0.5 * car)).values
D = (Z.otro + 1).values
f = O[:, None] * D[None] * np.exp(-B[2] * d) * walkoff
M["OTRO"] = f / f.sum() * 0.40 * (M["TRAB"].sum() + M["ESC"].sum())
allm = {k: sum(float(od[k][m].sum()) for m in od[k].columns) for k in od}
autos = sum(float(od[k][m].sum()) for k in od for m in ("auto", "taxi", "personal") if m in od[k])
print(
    "ext CDMX",
    ext.sum(),
    "total viajes/dia pub",
    2 * sum(m.sum() for m in M.values()) + 2 * ext.sum(),
    "viajeros auto/taxi",
    autos,
)
np.savez_compressed(
    OUT / "demand.npz", **{k: m.astype("f4") for k, m in M.items()}, ext=ext, d=d.astype("f4"), autotaxi=autos
)
