"""Zonas (AGEB urbanas + localidades rurales) con población (Censo 2020) y empleo/escuelas (DENUE)."""

import pandas as pd, geopandas as gpd, numpy as np, warnings

warnings.filterwarnings("ignore")
from common import *

MG = DATA / "x_mg/conjunto_de_datos"
num = lambda s: pd.to_numeric(s, errors="coerce").fillna(0)
mun = gpd.read_file(MG / "15mun.shp")
mun["MUN"] = mun.CVE_MUN.astype(int)
mun = mun[mun.MUN.isin(MUNS)]
mun.to_crs(4326)[["MUN", "NOMGEO", "geometry"]].to_file(OUT / "mun.gpkg")
print("bbox", mun.to_crs(4326).total_bounds)
C = [
    "POBTOT",
    "PEA",
    "POCUPADA",
    "P_3A5",
    "P_6A11",
    "P_12A14",
    "P_15A17",
    "P_18A24",
    "P_60YMAS",
    "PCON_DISC",
    "TVIVPARHAB",
    "VPH_AUTOM",
    "VPH_MOTO",
    "VPH_BICI",
    "P15A17A",
    "P18A24A",
]
a = pd.read_csv(next(DATA.glob("x_ageb/*/conjunto_de_datos/*.csv")), dtype=str, encoding="utf-8-sig")
a = a[(a.MZA == "000") & (a.AGEB != "0000") & (a.LOC != "0000")]
a["MUN"] = a.MUN.astype(int)
a = a[a.MUN.isin(MUNS)]
a["CVEGEO"] = "15" + a.MUN.map("{:03d}".format) + a["LOC"].str.zfill(4) + a.AGEB
for c in C:
    a[c] = num(a[c])
g = gpd.read_file(MG / "15a.shp")[["CVEGEO", "geometry"]]
z = g.merge(a[["CVEGEO", "MUN", "NOM_LOC"] + C], on="CVEGEO")
print("AGEB urbanas", len(z), z.POBTOT.sum(), "sin geom", len(a) - len(z))
it = pd.read_csv(next(DATA.glob("x_iter/*/conjunto_de_datos/*.csv")), dtype=str, encoding="utf-8-sig")
it["MUN"] = it.MUN.astype(int)
it = it[it.MUN.isin(MUNS) & ~it["LOC"].isin(["0000", "9998", "9999"])]
tot = pd.read_csv(next(DATA.glob("x_iter/*/conjunto_de_datos/*.csv")), dtype=str, encoding="utf-8-sig")
tot["MUN"] = tot.MUN.astype(int)
munpop = tot[tot.MUN.isin(MUNS) & (tot["LOC"] == "0000")].set_index("MUN").POBTOT.astype(int)
print("poblacion total 16 municipios", munpop.sum())
munpop.to_csv(OUT / "munpop.csv")
urb = set(z.CVEGEO.str[:9])
it["CVEGEO"] = "15" + it.MUN.map("{:03d}".format) + it["LOC"].str.zfill(4)
r = it[~it.CVEGEO.isin(urb)].copy()
for c in C:
    r[c] = num(r[c])


def dms(s):
    import re

    d, m, x = re.findall(r"[\d.]+", s)[:3]
    v = float(d) + float(m) / 60 + float(x) / 3600
    return -v if "W" in s or "O" in s else v


r["geometry"] = gpd.points_from_xy(r.LONGITUD.map(dms), r.LATITUD.map(dms), crs=4326).to_crs(mun.crs)
r = gpd.GeoDataFrame(r, crs=mun.crs)
r = r[r.POBTOT > 0]
r["geometry"] = r.buffer(300)
print("rurales", len(r), r.POBTOT.sum())
z["tipo"] = "urbana"
r["tipo"] = "rural"
z = pd.concat([z, r[["CVEGEO", "MUN", "NOM_LOC", "tipo", "geometry"] + C]], ignore_index=True)
z = gpd.GeoDataFrame(z, crs=mun.crs)
# DENUE
d = pd.concat(
    [pd.read_csv(f, encoding="latin1", dtype=str) for f in sorted(DATA.glob("x_denue*/conjunto_de_datos/*.csv"))]
)
d["MUN"] = num(d.CVE_MUN).astype(int)
d = d[d.MUN.isin(MUNS)].reset_index(drop=True)
mid = {
    "0 a 5 personas": 2.3,
    "6 a 10 personas": 7.5,
    "11 a 30 personas": 18,
    "31 a 50 personas": 39,
    "51 a 100 personas": 71,
    "101 a 250 personas": 157,
    "251 y más personas": 480,
}
print(d.PER_OCU.value_counts())
d["emp"] = d.PER_OCU.map(mid)
assert d.emp.notna().all(), d[d.emp.isna()].PER_OCU.unique()
s = d.CODIGO_ACT
d["esc"] = np.where(s.str.startswith("6111"), d.emp * 18, 0)
d["sup"] = np.where(s.str.startswith("6113") | s.str.startswith("6112"), d.emp * 12, 0)
d["otro"] = np.where(
    s.str[:2].isin(["46"]), d.emp * 2, np.where(s.str[:2].isin(["62", "71", "72", "81", "93"]), d.emp, 0)
)
dg = gpd.GeoDataFrame(d, geometry=gpd.points_from_xy(num(d.LONGITUD), num(d.LATITUD)), crs=4326).to_crs(mun.crs)
j = gpd.sjoin_nearest(dg[["emp", "esc", "sup", "otro", "geometry"]], z[["geometry"]], max_distance=1500)
j = j[~j.index.duplicated()]
s = j.groupby("index_right")[["emp", "esc", "sup", "otro"]].sum()
z = z.join(s).fillna({k: 0 for k in ["emp", "esc", "sup", "otro"]})
print("establecimientos", len(d), "empleo", d.emp.sum(), "asignado", z.emp.sum())
big = dg[d.emp.values >= 157][["NOM_ESTAB", "CODIGO_ACT", "NOMBRE_ACT", "emp", "MUNICIPIO", "geometry"]]
big.to_crs(4326).to_file(OUT / "big.gpkg")
c = z.centroid
z["x"] = c.x
z["y"] = c.y
z["area"] = z.area / 1e6
z.to_file(OUT / "zones.gpkg")
print(len(z))
print(z.groupby("MUN")[["POBTOT", "POCUPADA", "emp", "esc", "sup", "otro"]].sum())
assert abs(z.POBTOT.sum() / munpop.sum() - 1) < 0.01, z.POBTOT.sum()
