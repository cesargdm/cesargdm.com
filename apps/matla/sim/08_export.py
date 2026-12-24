"""Datos estáticos de la web: líneas, zonas, indicadores, costos y capas para teselas."""

from scipy.spatial import cKDTree
import pickle, json, re, sys
from collections import Counter
from net import *
from trunks import P
from pois import POI
from roads import TR, INV

PUB = HERE.parent / "public/data"
sim = json.load(open(OUT / "sim.json"))
hoy = lambda cada, d: json.load(open(OUT / f"hoy_{cada}_{d}.json"))
base = hoy(12, 1)
censo = json.load(open(OUT / "censo.json"))
bl = json.load(open(OUT / "baseline.json"))
DS = pickle.load(open(OUT / "design.pkl", "rb"))
net, sitios = DS["net"], DS["sitios"]
par = np.load(OUT / "paradas.npz")["1"]
HUB = dict(
    zina="Zinacantepec",
    portales="Centro",
    terminal="Terminal Toluca",
    lerma_t="Lerma, tren",
    metepec="Metepec",
    metepec_t="Metepec, tren",
    imss251="Hospital IMSS 251",
    xona="Xonacatlán",
    abasto="Central de Abasto",
    cu="Ciudad Universitaria",
    issemym="Hospital ISSEMyM",
    galerias="Galerías",
    autopan="San Pablo Autopan",
    tec="Tec de Monterrey",
    lerma="Lerma",
)


def nm(s):
    if s in HUB:
        return HUB[s]
    s = (
        re.split(r" por | \(|, ", s)[0]
        .replace("Predo", "Pedro")
        .replace(" Seccion 1", "")
        .replace("Coexcotitlan", "Cuexcontitlán")
        .replace("San Andres", "San Andrés")
        .replace("Cacalomacan", "Cacalomacán")
        .replace("Delegacion De ", "")
        .replace("San Jose ", "San José ")
        .replace("Fraccionamiento ", "")
        .replace("Colonia ", "")
        .replace("Col. ", "")
        .replace("Barrio de ", "")
        .replace("Plaza Principal Benito Juárez en ", "")
        .replace("de Díaz González", "")
        .replace("de Las", "de las")
        .replace("Oxtotitlan", "Oxtotitlán")
        .strip(" )")
    )
    return {
        "C.U.": "Ciudad Universitaria",
        "Centro Cultural": "Centro Cultural Mexiquense",
        "Tlacotepec": "Santiago Tlacotepec",
        "Terminal temoaya": "Terminal Temoaya",
        "Terminal": "Terminal Toluca",
        "Toluca Centro": "Centro",
        "Ciudad Universitaria": "Ciudad Universitaria",
        "Acahualco": "San Antonio Acahualco",
        "Tlachaloya Segunda Sección": "Tlachaloya 2ª Sección",
    }.get(s, s)


TN = {
    "M1": ("Nevado", "#1769E0"),
    "M2": ("Árbol de la Vida", "#DB1F7F"),
    "M3": ("Axolote", "#F4604C"),
    "M4": ("Cosmovitral", "#F2A100"),
    "M5": ("Tapiz", "#7A3FE0"),
}
SEC = {
    "N": ("Norte", "#0E8F92"),
    "O": ("Oriente", "#B4532A"),
    "S": ("Sur", "#5C8F1E"),
    "P": ("Poniente", "#3E6B9E"),
    "C": ("Ciudad", "#5E6472"),
}
c0 = np.array(TR.transform(-99.6540, 19.2850))
day = sim["dias"]["martes"]
cnt = Counter()
L = []


def sector(l):
    e = max((l["g"][0]["xy"][0], l["g"][0]["xy"][-1]), key=lambda q: np.hypot(*(q - c0))) - c0
    if np.hypot(*e) < 6200:
        return "C"
    a = np.degrees(np.arctan2(e[1], e[0]))
    return "O" if -38 < a <= 38 else "N" if 38 < a <= 135 else "S" if -140 < a <= -38 else "P"


order = sorted(
    range(len(net)),
    key=lambda i: (
        net[i]["id"][0] != "M",
        net[i]["id"] if net[i]["id"][0] == "M" else -day["ascensos_linea"][net[i]["id"]][0],
    ),
)
start = np.r_[0, np.cumsum([len(l["g"][d]["sxy"]) for l in net for d in (0, 1)])]


def pack(g):
    """polilínea simplificada tramo a tramo: cada parada queda como vértice"""
    out = []
    idx = []
    for a, b in zip(g["sd"], g["sd"][1:]):
        m = (g["cum"] > a + 0.5) & (g["cum"] < b - 0.5)
        q = np.vstack(
            [
                [np.interp(a, g["cum"], g["xy"][:, k]) for k in (0, 1)],
                g["xy"][m],
                [np.interp(b, g["cum"], g["xy"][:, k]) for k in (0, 1)],
            ]
        )
        s = np.array(shapely.LineString(q).simplify(4).coords)
        idx.append(len(out))
        out += s[:-1].tolist()
    idx.append(len(out))
    out.append(s[-1].tolist())
    lo, la = INV.transform(*np.array(out).T)
    z = np.round(np.column_stack([lo, la]) * 1e5).astype(int)
    return np.diff(z, axis=0, prepend=0).ravel().tolist(), idx


def tidy(ns):
    """los nombres vienen por parada física; aquí solo se distingue la que una línea toca dos veces"""
    out = []
    for n in ns:
        k = 2
        m = n
        while m in out:
            m = f"{n} {k}"
            k += 1
        out.append(m)
    return out


for i in order:
    l = net[i]
    M = l["id"][0] == "M"
    s = sector(l)
    if not M:
        cnt[s] += 1
    code = l["id"] if M else f"{s}{cnt[s]}"
    g = l["g"]
    ga, ia = pack(g[0])
    gb, ib = pack(g[1])
    a, b = nm(l["a"]), nm(l["b"])
    if a == b:
        b = "La Pilita"
    if l["id"] == "M4":
        a, b = "Terminal Toluca", "anillo"
    D_ = [tidy(x["names"]) for x in g]
    for k, x in enumerate(D_):
        x[0], x[-1] = (a, b if b != "anillo" else a) if k == 0 else (b if b != "anillo" else a, a)
    L.append(
        dict(
            id=l["id"],
            code=code,
            name=TN[code][0] if M else f"{a} – {b}",
            a=a,
            b=b,
            color=TN[code][1] if M else SEC[s][1],
            sector="M" if M else s,
            veh=l["veh"],
            i=i,
            km=[round(x["km"], 1) for x in g],
            min=[round(x["min"]) for x in g],
            lane=round(g[0].get("lane", 1), 2),
            geo=[ga, gb],
            si=[ia, ib],
            stops=D_,
            sb=[par[start[2 * i + d] : start[2 * i + d + 1]].tolist() for d in (0, 1)],
            flota={d: v["flota_linea"][l["id"]] for d, v in sim["dias"].items()},
            asc={d: v["ascensos_linea"][l["id"]] for d, v in sim["dias"].items()},
            interv={d: v["interv"][l["id"]] for d, v in sim["dias"].items()},
        )
    )
tr = [STATIONS[k] for k in STATIONS]
rail = None
_b = sim["bb"]
esq = [
    [float(v) for v in INV.transform(x, y)] for x, y in ((_b[0], _b[1]), (_b[2], _b[1]), (_b[0], _b[3]), (_b[2], _b[3]))
]
json.dump(
    dict(bb=_b, esq=esq, lines=L, tren=dict(names=list(STATIONS), xy=tr)),
    open(PUB / "red.json", "w"),
    ensure_ascii=False,
    separators=(",", ":"),
)
# costos (MXN). Supuestos unitarios documentados en la web.
days = sim["dias"]
wk = [days[d] for d in days]
fl = max(wk, key=lambda x: x["flota"])["flota_tipo"]
sumkm = {v: sum(x["km"][v] for x in wk) for v in ("A18", "E12", "E9")}
U = dict(
    bus=dict(A18=18.0, E12=9.0, E9=7.5),
    kwh=dict(A18=1.9, E12=1.25, E9=0.95),
    mant=dict(A18=9, E12=6, E9=5),
    energia=2.6,
    conductor=130,
    admin=0.15,
    reserva=0.15,
    jornada=1.4,
    brt_km=88,
    parada=0.12,
    estacion=1.5,
    cargador_patio=1.1,
)
from troncales import corredor

ckm = corredor(net).area / 90 / 1000
ANGOSTO = sum(np.diff(g["cum"])[~g["ex"]].sum() for l in net[:5] for g in l["g"])
ANGOSTO = float(ANGOSTO / sum(g["cum"][-1] for l in net[:5] for g in l["g"]))
# posiciones de atraque con los intervalos simulados: 30 s por autobús en estación prepagada, 40 s en la acera, saturación de 40 %
bh = np.zeros((len(sitios), 24))
for l in net:
    f = 60 / np.array(sim["dias"]["martes"]["interv"][l["id"]])
    for g in l["g"]:
        np.add.at(bh, g["sitio"], f)
bh = bh[:, 5:22].max(1)
tr_ = np.array([x["t"] for x in sitios])
mod = np.maximum(1, np.ceil(bh * np.where(tr_, 30, 40) / 3600 / 0.4)).astype(int)
for x, m in zip(sitios, mod):
    x["mod"] = int(m)
pickle.dump(DS, open(OUT / "design.pkl", "wb"))
PA = json.load(open(OUT / "paradas.json"))
PA.update(
    modulos=int(mod[~tr_].sum()),
    mod_est=int(mod[tr_].sum()),
    dobles=int((mod > 1).sum()),
    triples=int((mod > 2).sum()),
    excedidas=int((mod > 3).sum()),
    max_bh=float(bh.max()),
    max_mod=int(mod.max()),
)
json.dump(PA, open(OUT / "paradas.json", "w"))
stops = PA["modulos"]
buses = {v: int(np.ceil(fl[v] * (1 + U["reserva"]))) for v in fl}
cap_ = dict(
    unidades=sum(buses[v] * U["bus"][v] for v in buses),
    corredores=ckm * U["brt_km"],
    paradas=stops * U["parada"],  # las estaciones van dentro del costo por km de carril
    patios=sum(buses.values()) * U["cargador_patio"],
    control=1500.0,
)
cap_["proyecto"] = 0.08 * sum(cap_[k] for k in ("corredores", "paradas", "patios", "control"))
W = 52 * 1e-6
kmT = sum(sumkm.values())
op = dict(
    conductores=sum(x["horas"] for x in wk) * U["jornada"] * U["conductor"] * W,
    energia=sum(sumkm[v] * U["kwh"][v] for v in sumkm) * U["energia"] * W,
    mantenimiento=sum(sumkm[v] * U["mant"][v] for v in sumkm) * W,
)
op["administracion"] = U["admin"] * sum(op.values())
viajes = sum(x["viajes"] for x in wk) * 52
opx = sum(op.values())
fleetann = (cap_["unidades"] + cap_["patios"]) * 0.10 / (1 - 1.10**-15)
tarifa = 13
half = 0.31
ing = viajes * tarifa * (1 - half / 2) / 1e6
co = dict(
    unit=U,
    buses=buses,
    capex=cap_,
    capex_total=sum(cap_.values()),
    opex=op,
    opex_total=opx,
    viajes=viajes,
    corredor_km=ckm,
    angosto=ANGOSTO,
    horas_anual=sum(x["horas"] for x in wk) * 52,
    paradas=stops,
    costo_op_viaje=opx * 1e6 / viajes,
    costo_total_viaje=(opx + fleetann) * 1e6 / viajes,
    flota_anual=fleetann,
    tarifa=tarifa,
    ingreso=ing,
    hoy_ascensos=1 + base["transb"],
    hoy_gasto=14 * (1 + base["transb"]),
    km_anual=kmT * 52,
)


def fase(ls):
    f = {
        v: int(np.ceil((1 + U["reserva"]) * max(sum(x["flota"][d] for x in ls if x["veh"] == v) for d in days)))
        for v in cap_unit
    }
    return dict(
        lineas=len(ls), buses=f, unidades=sum(f[v] * U["bus"][v] for v in f), asc=sum(x["asc"]["martes"][0] for x in ls)
    )


cap_unit = U["bus"]
B_ = [x for x in L if x["sector"] != "M"]
co["fases"] = [fase([x for x in L if x["sector"] == "M"] + B_[:20]), fase(B_[20:45]), fase(B_[45:])]
print(co["fases"])
print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in co.items() if k not in ("unit", "fases")})
mun = gpd.read_file(OUT / "mun.gpkg").to_crs(4326)
mm = Z.MUN.astype(int).values
mu = sorted(set(mm))
T = sum(D.values())
od = [[int(T[np.ix_(mm == a, mm == b)].sum()) for b in mu] for a in mu]
pop = {int(k): int(v) for k, v in Z.groupby(Z.MUN.astype(int)).POBTOT.sum().items()}
cen = Z.copy()
cc = np.column_stack(INV.transform(cen.geometry.centroid.x.values, cen.geometry.centroid.y.values))
mc = [[round(float(np.average(cc[mm == a, k], weights=Z.POBTOT.values[mm == a] + 1)), 4) for k in (0, 1)] for a in mu]
from common import MUNS

keep = (
    "viajes",
    "ascensos",
    "min",
    "min_todos",
    "min_franja",
    "horas",
    "mediana",
    "espera",
    "transb",
    "mas60",
    "dejados",
    "salidas",
    "flota",
    "en_ruta_max",
    "flota_tipo",
    "por_hora",
    "ocup",
    "poi",
    "mun",
    "sin_completar",
    "apie",
)
json.dump(
    dict(
        dias={
            d: dict({k: v[k] for k in keep}, kmdia=sum(v["km"].values()), tren=v["ascensos_linea"]["TREN"][0])
            for d, v in days.items()
        },
        base=base,
        base_semana=[{k: x[k] for k in ("viajes", "apie", "min_todos")} for x in (hoy(12, d) for d in range(7))],
        base_cada={
            c: dict(min_todos=x["min_todos"], TRAB=x["motivo"]["TRAB"]["min"], ESC=x["motivo"]["ESC"]["min"])
            for c in (5, 8, 10)
            for x in [hoy(c, 1)]
        },
        pico=sim["pico"],
        censo=censo,
        actual=dict(
            rutas=bl["rutas"],
            km=bl["km"],
            modelo={k: {m: bl[k][m] for m in ("min", "mas30", "mas60")} for k in ("TRAB", "ESC")},
        ),
        costos=co,
        mun=[
            dict(id=a, n=MUNS[a] if a in MUNS else MUNS.get(str(a), str(a)), pob=pop[a], c=mc[k])
            for k, a in enumerate(mu)
        ],
        od=od,
        poi=[dict(id=q[0], n=q[1], t=q[2], c=[q[3], q[4]], r=q[5]) for q in POI],
        red=dict(
            lineas=len(net), km=sum(l["g"][0]["km"] for l in net), kmdir=sum(g["km"] for l in net for g in l["g"])
        ),
        sectores=SEC,
        zonas=N,
        poblacion=int(Z.POBTOT.sum()),
    ),
    open(PUB / "resumen.json", "w"),
    ensure_ascii=False,
    separators=(",", ":"),
    default=float,
)
print(cnt)
for l in L:
    print(l["code"], l["name"], l["veh"], l["km"][0], l["asc"]["martes"][0], l["flota"]["martes"])
if "tiles" in sys.argv:
    ways, polys, pts, rails = pickle.load(open(OUT / "osm.pkl", "rb"))
    W_ = HERE.parent / ".tmp"
    W_.mkdir(exist_ok=True)
    f = lambda g, p, z=None: (
        json.dumps(
            dict(type="Feature", geometry=g, properties=p, **({"tippecanoe": {"minzoom": z}} if z else {})),
            ensure_ascii=False,
        )
        + "\n"
    )
    Zm = dict(
        motorway=8,
        trunk=8,
        primary=9,
        secondary=10,
        tertiary=11,
        motorway_link=11,
        trunk_link=11,
        primary_link=12,
        secondary_link=12,
        unclassified=12,
        residential=12,
        living_street=13,
        road=13,
    )
    with open(W_ / "calles.json", "w") as o:
        for _, n, t in ways:
            h = t.get("highway")
            if h:
                o.write(
                    f(
                        dict(type="LineString", coordinates=[[round(a[-2], 6), round(a[-1], 6)] for a in n]),
                        dict(c=h.replace("_link", ""), **({"n": t["name"]} if t.get("name") else {})),
                        Zm.get(h, 14),
                    )
                )
        for r in rails:
            pass
    kinds = Counter()
    with open(W_ / "poligonos.json", "w") as o, open(W_ / "edificios.json", "w") as e:
        for c, t in polys:
            if c[0][0] != c[-1][0] or len(c) < 4:
                if t.get("waterway") in ("river", "canal"):
                    o.write(
                        f(
                            dict(type="LineString", coordinates=[[round(a, 6), round(b, 6)] for *_, a, b in c]),
                            dict(k="rio"),
                            10,
                        )
                    )
                continue
            g = dict(type="Polygon", coordinates=[[[round(a, 6), round(b, 6)] for *_, a, b in c]])
            if t.get("building"):
                try:
                    hh = float(t.get("building:levels") or 0) * 3.2 or float(t.get("height") or 0)
                except ValueError:
                    hh = 0
                e.write(f(g, dict(h=round(hh or 5 + (hash(str(c[0])) % 30) / 10, 1))))
                kinds["edificio"] += 1
                continue
            k = (
                "agua"
                if t.get("natural") == "water" or t.get("waterway") or t.get("water")
                else "parque"
                if t.get("leisure")
                or t.get("landuse") in ("forest", "grass", "recreation_ground", "cemetery")
                or t.get("natural") in ("wood", "scrub")
                else "industria"
                if t.get("landuse") == "industrial"
                else "campus"
                if t.get("amenity")
                else "otro"
            )
            kinds[k] += 1
            if k != "otro":
                o.write(f(g, dict(k=k)))
    with open(W_ / "lugares.json", "w") as o:
        for a, b, t in pts:
            if t.get("place") and t.get("name"):
                o.write(
                    f(
                        dict(type="Point", coordinates=[a, b]),
                        dict(n=t["name"].title() if t["name"].isupper() else t["name"], p=t["place"]),
                        {"city": 6, "town": 8, "village": 10, "suburb": 11}.get(t["place"], 13),
                    )
                )
    mun.assign(geometry=mun.simplify(0.0004))[["geometry"]].to_file(W_ / "mun.json", driver="GeoJSON")
    print(kinds, Counter(t.get("highway") for _, _, t in ways).most_common(20))
