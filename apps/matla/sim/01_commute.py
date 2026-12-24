"""Hábitos de viaje observados: microdatos del Cuestionario Ampliado, Censo 2020 (INEGI)."""

import pandas as pd, json
from common import *

c = [
    "ENT",
    "MUN",
    "FACTOR",
    "EDAD",
    "CONACT",
    "ASISTEN",
    "MUN_ASI",
    "ENT_PAIS_ASI",
    "TIE_TRASLADO_ESCU",
    "MED_TRASLADO_ESC1",
    "MED_TRASLADO_ESC2",
    "MED_TRASLADO_ESC3",
    "MUN_TRAB",
    "ENT_PAIS_TRAB",
    "TIE_TRASLADO_TRAB",
    "MED_TRASLADO_TRAB1",
    "MED_TRASLADO_TRAB2",
    "MED_TRASLADO_TRAB3",
]
p = pd.read_csv(DATA / "x_micro/Personas15.CSV", usecols=c)
p = p[p.MUN.isin(MUNS)]
print("personas", p.FACTOR.sum(), len(p))
for k in ["TRAB", "ESC"]:
    t = "TIE_TRASLADO_TRAB" if k == "TRAB" else "TIE_TRASLADO_ESCU"
    q = p[p[t].notna()]
    print(k, q.FACTOR.sum())
    print(q.groupby(t).FACTOR.sum() / q.FACTOR.sum())
    print(q.groupby(f"MED_TRASLADO_{k}1").FACTOR.sum() / q.FACTOR.sum())
print(p[p.MUN_TRAB.notna()].groupby(["ENT_PAIS_TRAB", "MUN_TRAB"]).FACTOR.sum().sort_values(ascending=False).head(40))
