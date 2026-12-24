"""Caso económico: ahorros, costo por línea, primera etapa que se paga, sensibilidad. Todo en pesos de 2026, sin IVA recuperable ni inflación."""

import json, numpy as np
from common import HERE, OUT

PUB = HERE.parent / "public/data"
R = json.load(open(PUB / "resumen.json"))
L = json.load(open(PUB / "red.json"))["lines"]
C = R["costos"]
U = C["unit"]
B = R["base"]
D = R["dias"]
M = D["martes"]
S = json.load(open(OUT / "sim.json"))["dias"]
# — supuestos —
TASA = 0.10
VIDA = 15
OBRA = 30
TIEMPO = 315.04 / 8
DIESEL = 26.99
LKM = 0.33
CO2_L = 2.68
CO2_KWH = 0.444
COSTO_HOY_KM = DIESEL * LKM + 500 / 180 + 3
an = lambda c, n, r=TASA: c * r / (1 - (1 + r) ** -n)
anual = C["km_anual"] / M["kmdia"]  # días equivalentes a un martes en un año
kmhoy_sim = B["km"] * anual
gasto_hoy = C["viajes"] * C["hoy_gasto"]
kmhoy = gasto_hoy / COSTO_HOY_KM
f = kmhoy / kmhoy_sim
print(
    "km/año hoy: simulado",
    round(kmhoy_sim / 1e6),
    "pagable con pasajes",
    round(kmhoy / 1e6),
    "factor",
    round(f, 3),
    "costo/km",
    round(COSTO_HOY_KM, 2),
)
assert f < 1
kwh = C["opex"]["energia"] * 1e6 / U["energia"]
lt = kmhoy * LKM
ah = dict(
    por_viaje=C["hoy_gasto"] - 13,
    mes=(C["hoy_gasto"] - 13) * 44,
    anio=(C["hoy_gasto"] - 13) * 44 * 12,
    hogar=(C["hoy_gasto"] - 13) * 44 * 12 * 2,
    valle_general=C["viajes"] * (C["hoy_gasto"] - 13) / 1e6,
    valle=(gasto_hoy - C["ingreso"] * 1e6) / 1e6,
    gasto_hoy=gasto_hoy / 1e6,
    km_hoy=kmhoy / 1e6,
    km_hoy_max=kmhoy_sim / 1e6,
    km_matla=C["km_anual"] / 1e6,
    buses_hoy=round(B["en_ruta_max"] * f, -2),
    buses_hoy_max=B["en_ruta_max"],
    buses_matla=M["en_ruta_max"],
    litros=lt / 1e6,
    diesel_mdp=lt * DIESEL / 1e6,
    gwh=kwh / 1e6,
    energia_mdp=C["opex"]["energia"],
    co2_hoy=lt * CO2_L / 1e6,
    co2_matla=kwh * CO2_KWH / 1e6,
    horas=C["viajes"] * (B["min"] - M["min"]) / 60 / 1e6,
    operar=gasto_hoy / 1e6 - C["opex_total"],
)
ah["co2"] = ah["co2_hoy"] - ah["co2_matla"]
ah["tiempo_mdp"] = ah["horas"] * TIEMPO
# — por línea: el beneficio es lo que hoy se gasta en mover a esa gente, más el tiempo —
asc = np.array([sum(l["asc"][d][0] for d in D) * 52 for l in L], float)
km = np.zeros(len(L))
fl = np.array([max(l["flota"].values()) for l in L])
for k, l in enumerate(L):
    s = 0
    for d in D:
        iv = np.array(l["interv"][d])
        t = 285.0
        n = 0
        while t < 1415:
            n += 1
            t += iv[min(23, int(t / 60))]
        s += n * sum(l["km"])
    km[k] = s * 52
print("km por línea contra simulación", round(km.sum() / C["km_anual"], 4))
km *= C["km_anual"] / km.sum()
v = [l["veh"] for l in L]
bus = np.array([U["bus"][x] for x in v])
ener = np.array([U["kwh"][x] for x in v]) * U["energia"]
mant = np.array([U["mant"][x] for x in v])
op = km * ((U["conductor"] * 1.15 / U["vel"]) + ener + mant) * (1 + U["admin"]) / 1e6
flota = np.ceil(fl * (1 + U["reserva"]))
inv = flota * (bus + U["cargador_patio"])
esc_f = (C["capex"]["unidades"] + C["capex"]["patios"]) / inv.sum()
inv *= esc_f
flota = flota * sum(C["buses"].values()) / flota.sum()
PROY = 1 + C["capex"]["proyecto"] / sum(C["capex"][k] for k in ("corredores", "paradas", "control"))
util = (gasto_hoy / 1e6 + ah["tiempo_mdp"]) / (asc.sum() / 1e6)  # pesos de beneficio por ascenso
ben = asc / 1e6 * util
costo = op + an(inv, VIDA)
por = costo * 1e6 / asc
orden = np.argsort(por)
carr = np.array([l["lane"] * l["km"][0] for l in L])
tron = np.array([l["sector"] == "M" for l in L])

par = np.array([sum(map(len, l["si"])) for l in L], float)
# alternativa con autobuses Euro VI o de gas en vez de eléctricos: compra más barata, energía más cara
FOS = dict(bus=dict(A18=10.0, E12=4.8, E9=3.2), lkm=dict(A18=0.62, E12=0.42, E9=0.27), mant=1.35)
opf = (
    km
    * ((U["conductor"] * 1.15 / U["vel"]) + np.array([FOS["lkm"][x] for x in v]) * DIESEL + mant * FOS["mant"])
    * (1 + U["admin"])
    / 1e6
)
invf = flota * (np.array([FOS["bus"][x] for x in v]) + 0.3)


def etapa(ix, brt, r=TASA, dem=1.0, tv=1.0, bus=1.0, fosil=False, conserva=1.0):
    ix = np.asarray(ix)
    o = opf if fosil else op
    b0 = (invf if fosil else inv) * bus
    c = C["corredor_km"] * carr[ix].sum() / carr.sum()
    obra = (
        c * brt
        + C["capex"]["paradas"] * par[ix].sum() / par.sum()
        + C["capex"]["control"] * (max(0.35, len(ix) / len(L)))
    ) * PROY
    b = asc[ix].sum() / 1e6 * dem * conserva * (gasto_hoy / 1e6 + ah["tiempo_mdp"] * tv) / (asc.sum() / 1e6)
    ca = o[ix].sum() + an(b0[ix].sum(), VIDA, r) + an(obra, OBRA, r)
    return dict(
        lineas=len(ix),
        asc=float(asc[ix].sum() / asc.sum()),
        flota=int(round(flota[ix].sum())),
        buses=float(b0[ix].sum()),
        obra=float(obra),
        inversion=float(b0[ix].sum() + obra),
        operar=float(o[ix].sum()),
        beneficio=float(b),
        costo_anual=float(ca),
        bc=float(b / ca),
        ingreso=float(asc[ix].sum() / asc.sum() * C["ingreso"] * dem * conserva),
        km=float(km[ix].sum() / 1e6),
        corredor=float(c),
    )


todo = np.arange(len(L))
LIG = 15
curva = [
    dict(n=n, cod=L[orden[n - 1]]["code"], **{k: e[k] for k in ("asc", "bc", "inversion")})
    for n in range(1, 95)
    for e in [etapa(orden[:n], LIG)]
]
n1 = max(x["n"] for x in curva if x["n"] >= 5 and x["bc"] >= 1)
NP = 10
print("n1", n1)
esc = dict(
    piloto=etapa(orden[:NP], LIG),
    primera=etapa(orden[:n1], LIG),
    completa=etapa(todo, 88),
    completa_l6=etapa(todo, 154),
    ligera=etapa(todo, LIG),
    mixta=etapa(todo, LIG, fosil=True),
    primera_mixta=etapa(orden[:n1], LIG, fosil=True),
)
base = orden[:n1]
sens = []
for n, a, b in [
    ("Demanda −20 % / +20 %", dict(dem=0.8), dict(dem=1.2)),
    ("Tasa de descuento 12 % / 6 %", dict(r=0.12), dict(r=0.06)),
    ("Precio de los autobuses +20 % / −20 %", dict(bus=1.2), dict(bus=0.8)),
    ("Carril: 30 / 10 millones por km", dict(brt=30), dict(brt=10)),
    ("Valor del tiempo: nada / doble", dict(tv=0), dict(tv=2)),
    ("Pasajeros que no transbordan de otra línea: −10 %", dict(conserva=0.9), dict()),
]:
    f = lambda k: etapa(base, **{"brt": LIG, **k})["bc"]
    sens.append(dict(n=n, mal=f(a), bien=f(b)))
P = json.load(open(OUT / "paradas.json"))
CI = json.load(open(OUT / "ciudades.json"))
salida = dict(
    supuestos=dict(
        tasa=TASA,
        vida=VIDA,
        obra=OBRA,
        tiempo=TIEMPO,
        diesel=DIESEL,
        lkm=LKM,
        costo_km_hoy=COSTO_HOY_KM,
        co2_l=CO2_L,
        co2_kwh=CO2_KWH,
        ligero=LIG,
        fosil=FOS,
    ),
    ahorro=ah,
    escenarios=esc,
    curva=curva,
    sens=sens,
    lineas=[
        dict(
            cod=L[i]["code"],
            n=L[i]["name"],
            col=L[i]["color"],
            veh=v[i],
            asc=asc[i] / 1e6,
            costo=por[i],
            flota=int(round(flota[i])),
            inv=inv[i],
        )
        for i in orden
    ],
    opex=dict(asc=1 / 1),
    paradas=P,
    ciudades=CI,
)
assert abs(esc["completa"]["inversion"] - C["capex_total"]) < 1, esc["completa"]
json.dump(
    salida,
    open(PUB / "economia.json", "w"),
    ensure_ascii=False,
    default=lambda x: round(float(x), 5) if hasattr(x, "item") else x,
)
for k, e in esc.items():
    print(k, {a: round(b, 2) for a, b in e.items()})
print(sens)
print([l["cod"] for l in salida["lineas"][:n1]], [(l["cod"], round(l["costo"])) for l in salida["lineas"][-8:]])
print(round(float(asc.sum() / 1e6)))
