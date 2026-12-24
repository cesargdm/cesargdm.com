"""Caso económico: ahorros, costo por línea, primera etapa que se paga, sensibilidad. Todo en pesos de 2026, sin IVA recuperable ni inflación."""

import json, pickle, importlib, multiprocessing, shapely, numpy as np
from concurrent.futures import ProcessPoolExecutor
from net import *
from troncales import corredor

PUB = HERE.parent / "public/data"
R = json.load(open(PUB / "resumen.json"))
L = json.load(open(PUB / "red.json"))["lines"]
C = R["costos"]
U = C["unit"]
B = R["base"]
D_ = D
D = R["dias"]
M = D["martes"]
DS = pickle.load(open(OUT / "design.pkl", "rb"))
NET = {l["id"]: l for l in DS["net"]}
NET = [NET[l["id"]] for l in L]
# — supuestos —
TASA = 0.10
VIDA = 15
OBRA = 30
DIESEL = 26.99
LKM = 0.33
CO2_L = 2.68
CO2_KWH = 0.444
IMPUESTO = 0.35  # IVA e IEPS en el precio del diésel
COSTO_HOY_KM = DIESEL * LKM + 500 / 180 + 3  # diésel, chofer (500 pesos y 180 km al día) y mantenimiento
an = lambda c, n, r=TASA: c * r / (1 - (1 + r) ** -n)
anual = C["km_anual"] / M["kmdia"]  # días equivalentes a un martes en un año
kmhoy_sim = B["km"] * anual
VIAJES_HOY = C["viajes"] * B["viajes"] / M["viajes"]  # hoy camina más gente, para no pagar
gasto_hoy = VIAJES_HOY * C["hoy_gasto"]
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
    horas=sum(
        (D[d]["viajes"] + D[d]["apie"]) * (h["min_todos"] - D[d]["min_todos"]) for d, h in zip(D, R["base_semana"])
    )
    * 52
    / 60
    / 1e6,
    operar=gasto_hoy / 1e6 - C["opex_total"],
    gasto_2400=[2400 * 180 * anual * COSTO_HOY_KM / 1e6, 2400 / (B["en_ruta_max"] * f) * gasto_hoy / 1e6],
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
chof = U["conductor"] * U["jornada"] * C["horas_anual"] / C["km_anual"]  # pesos de conducción por km
op = km * (chof + ener + mant) * (1 + U["admin"]) / 1e6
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
CARR = [corredor([l]) for l in NET]
SIT = [{i for g in l["g"] for i in g["sitio"]} for l in NET]
PAR = np.array([[0, x["mod"] * U["estacion"]] if x["t"] else [x["mod"] * U["parada"], 0] for x in DS["sitios"]])


def obra_de(ix):
    """km de carril y millones en paradas y en estaciones de las calles que de verdad usan estas líneas"""
    return shapely.union_all([CARR[i] for i in ix]).area / 90 / 1000, PAR[list(set().union(*(SIT[i] for i in ix)))].sum(
        0
    )


# alternativa con autobuses Euro VI o de gas en vez de eléctricos: compra más barata, energía más cara
FOS = dict(bus=dict(A18=10.0, E12=4.8, E9=3.2), lkm=dict(A18=0.62, E12=0.42, E9=0.27), mant=1.35)
opf = km * (chof + np.array([FOS["lkm"][x] for x in v]) * DIESEL + mant * FOS["mant"]) * (1 + U["admin"]) / 1e6
invf = flota * (np.array([FOS["bus"][x] for x in v]) + 0.3)


def etapa(ix, brt, r=TASA, dem=1.0, tv=1.0, bus=1.0, fosil=False, otro=0.0, cond=1.0, neto=False, ben=None, gasto=1.0):
    """`ben`: pasajes que ya no se pagan en la red de hoy, tiempo ahorrado y ascensos contra los de la red completa"""
    pasaje, tiempo, vol = ben or (gasto_hoy / 1e6, ah["tiempo_mdp"], 1.0)
    pasaje *= gasto
    ix = np.asarray(ix)
    lleva = float(asc[ix].sum() / asc.sum() * dem * vol)
    vol = max(1.0, vol)
    o = (opf if fosil else op) * vol
    b0 = (invf if fosil else inv) * bus * vol
    c, p = obra_de(ix)
    # los costos por km de Mexibús y Línea 6 ya traen sus estaciones; el carril ligero no
    obra = (
        c * brt + p[0] + (p[1] if 0 < brt < U["brt_km"] else 0) + C["capex"]["control"] * (max(0.35, len(ix) / len(L)))
    ) * PROY
    b = dem * (pasaje * (1 - IMPUESTO * DIESEL * LKM / COSTO_HOY_KM if neto else 1) + tiempo * tv)
    ca = (
        o[ix].sum()
        + (cond - 1) * chof * km[ix].sum() * (1 + U["admin"]) / 1e6
        + an(b0[ix].sum(), VIDA, r)
        + an(obra * (1 + otro), OBRA, r)
    )
    return dict(
        lineas=len(ix),
        asc=lleva,
        flota=int(round(flota[ix].sum() * vol)),
        buses=float(b0[ix].sum()),
        obra=float(obra),
        inversion=float(b0[ix].sum() + obra),
        operar=float(o[ix].sum()),
        beneficio=float(b),
        tiempo=float(dem * tiempo * tv),
        costo_anual=float(ca),
        bc=float(b / ca),
        # sin la red completa cada ascenso se cobra, igual que en `mide`
        ingreso=lleva * C["ingreso"] * (float(asc.sum()) / C["viajes"] if ben else 1),
        km=float(km[ix].sum() * vol / 1e6),
        corredor=float(c),
    )


todo = np.arange(len(L))
LIG = 15
NP, n1 = 10, 25  # piloto y primera etapa: tamaños fijados de antemano, no por su resultado
PK = 0.22 * D_["TRAB"] + 0.30 * D_["ESC"] + 0.05 * D_["OTRO"]
np.fill_diagonal(PK, 0)
hoy = importlib.import_module("05_baseline")
ANUAL = (C["viajes"] + sum(D[d]["apie"] for d in D) * 52) / PK.sum() / 1e6


ENCIMA = 0.7  # una ruta de hoy se retira si esa parte de sus paradas queda a 300 m de las líneas nuevas
PICO = [6, 7, 8, 13, 14, 17, 18, 19]
SPICO = sum(M["por_hora"][h] for h in PICO) / sum(M["por_hora"])


SINC = importlib.import_module("12_sensibilidad").tiempos  # tiempos de paso con otra velocidad en el carril


def mide(n, hora, carril=True, cada=hoy.HEAD):
    """agrega las primeras n líneas, con el intervalo de esa hora, y retira las rutas de hoy que se enciman; cada transbordo cuesta otro pasaje"""
    HOY = hoy.mk(hoy.SPEED, hoy.intervalos(hora, cada))
    ls = [
        Line(
            NET[i]["id"] + s,
            NET[i]["g"][d]["sxy"],
            SINC(NET[i]["g"][d], {} if carril else dict(vt=VB)),
            L[i]["interv"]["martes"][hora],
        )
        for i in orden[:n]
        for d, s in enumerate("><")
    ]
    sirve = shapely.multipoints(np.vstack([l.xy for l in ls])) if n else None
    quedan = [
        l for l in HOY[:-2] if not n or (shapely.distance(shapely.points(l.xy), sirve) <= 300).mean() < ENCIMA
    ] + HOY[-2:]
    o = assign(ls + quedan, PK, True, pago=PAGO)
    _, R = summarize(o, PK)
    bus = (o["line"] >= 2 * n) & (o["line"] < len(ls + quedan) - 2)
    return (
        float(o["board"][bus].sum()),
        float((np.nan_to_num(R[..., :3].sum(-1)) * PK).sum()),
        float(o["board"][o["line"] < 2 * n].sum()),
        sum(l.t[-1] / l.h for l in quedan[:-2]) / sum(l.t[-1] / l.h for l in HOY[:-2]),  # km que siguen circulando
    )


ETAPAS = [*range(5, 41, 5), 50, 60, 75]
with ProcessPoolExecutor(10, mp_context=multiprocessing.get_context("fork")) as p:
    casos = [(n, True, hoy.HEAD) for n in [0, *ETAPAS]] + [(n, False, hoy.HEAD) for n in (NP, n1)]
    casos += [(n, True, h) for h in (5, 15) for n in (0, NP, n1)]
    x = np.array([*p.map(mide, *zip(*[(n, h, *c) for h in (7, 11) for n, *c in casos]))]).reshape(2, len(casos), 4)
print("componentes pico y valle", x.round().tolist())
MD = dict(zip(casos, SPICO * x[0] + (1 - SPICO) * x[1]))


def gana(n, carril=True, cada=hoy.HEAD, recorte=False):
    """el gasto evitado son los km de las rutas que salen; con `recorte`, las demás también quitan salidas al perder pasajeros"""
    x, x0 = MD[n, carril, cada], MD[0, True, cada]
    return (
        (x0[0] - x[0]) * PASAJE * ANUAL if recorte else (1 - x[3]) * gasto_hoy / 1e6,
        (x0[1] - x[1]) / 60 * TIEMPO * ANUAL,
        x[2] * ANUAL * 1e6 / asc[orden[:n]].sum(),
    )


BEN = {n: gana(n) for n in ETAPAS}
curva = [
    dict(n=n, cod=L[orden[n - 1]]["code"], vol=BEN[n][2])
    | {k: e[k] for k in ("asc", "bc", "inversion", "beneficio", "costo_anual")}
    for n in ETAPAS
    for e in [etapa(orden[:n], LIG, ben=BEN[n])]
] + [
    dict(n=len(L), cod=L[orden[-1]]["code"], vol=1.0)
    | {k: e[k] for k in ("asc", "bc", "inversion", "beneficio", "costo_anual")}
    for e in [etapa(todo, LIG)]
]
for x in curva:
    print(
        {k: round(v, 2) if isinstance(v, float) else v for k, v in x.items()},
        [round(y, 1) for y in BEN.get(x["n"], ())],
    )
B0, B1 = BEN[NP], BEN[n1]
esc = dict(
    piloto=etapa(orden[:NP], LIG, ben=B0),
    primera=etapa(orden[:n1], LIG, ben=B1),
    completa=etapa(todo, 88),
    completa_l6=etapa(todo, 139),
    ligera=etapa(todo, LIG),
    mixta=etapa(todo, LIG, fosil=True),
    primera_mixta=etapa(orden[:n1], LIG, fosil=True, ben=B1),
    piloto_sin=etapa(orden[:NP], 0, ben=gana(NP, False)),
    primera_sin=etapa(orden[:n1], 0, ben=gana(n1, False)),
    piloto_mixto=etapa(orden[:NP], LIG, fosil=True, ben=B0),
)
MAL = dict(dem=0.8, r=0.12, bus=1.1, brt=30, cond=1.15)
BIEN = dict(dem=1.15, r=0.08, bus=0.9, brt=10)
rango = {
    k: [etapa(orden[:n], **{"brt": LIG, "ben": c, **x})["bc"] for x in (MAL, BIEN)]
    for k, n, c in (("piloto", NP, B0), ("primera", n1, B1))
}
sens = []
for n, a, b in [
    ("Hoy pasan cada 5 / 15 minutos", dict(ben=gana(NP, cada=5)), dict(ben=gana(NP, cada=15))),
    ("Las rutas que quedan recortan salidas", dict(), dict(ben=gana(NP, recorte=True))),
    ("Hoy circulan 2,400 unidades, no más", dict(gasto=2400 / ah["buses_hoy"]), dict()),
    ("Demanda −20 % / +20 %", dict(dem=0.8), dict(dem=1.2)),
    ("Tasa de descuento 12 % / 6 %", dict(r=0.12), dict(r=0.06)),
    ("Precio de los autobuses +20 % / −20 %", dict(bus=1.2), dict(bus=0.8)),
    ("Carril: 30 / 10 millones por km", dict(brt=30), dict(brt=10)),
    ("Valor del tiempo: nada / doble", dict(tv=0), dict(tv=2)),
    ("Ahorro de diésel sin contar impuestos", dict(neto=True), dict()),
]:
    f = lambda k: etapa(orden[:NP], **{"brt": LIG, "ben": B0, **k})["bc"]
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
    rango=rango,
    recorte1=etapa(orden[:n1], LIG, ben=gana(n1, recorte=True))["bc"],
    pocos={
        "primera": etapa(orden[:n1], LIG, ben=B1, gasto=2400 / ah["buses_hoy"])["bc"],
        "completa": etapa(todo, LIG, gasto=2400 / ah["buses_hoy"])["bc"],
    },
    transbordo=C["viajes"] * B["viajes"] / M["viajes"] * B["transb"] * 14 / 1e6,
    cada5=etapa(orden[:n1], LIG, ben=gana(n1, cada=5))["bc"],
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
