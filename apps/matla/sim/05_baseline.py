"""Red actual: 622 derroteros del GTFS oficial, calibrada contra los tiempos de traslado del Censo 2020."""

import pandas as pd, json, time
from net import *
from roads import TR

G = DATA / "x_gtfs"
r = pd.read_csv(G / "routes.txt")
s = pd.read_csv(G / "shapes.txt")
st = pd.read_csv(G / "stop_times.txt")
tr = pd.read_csv(G / "trips.txt")
sec = lambda x: x.str.split(":").map(lambda a: int(a[0]) * 3600 + int(a[1]) * 60 + int(a[2]))
end = st.sort_values("stop_sequence").groupby("trip_id").arrival_time.last()
end = sec(end)
raw = []
for rid, g in s.groupby("shape_id"):
    xy = np.column_stack(TR.transform(g.shape_pt_lon.values, g.shape_pt_lat.values))
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    if d[-1] < 500:
        continue
    raw.append((rid, xy, d, end[tr.set_index("shape_id").trip_id[rid]]))
km = sum(x[2][-1] for x in raw) / 1000
hrs = sum(x[3] for x in raw) / 3600
print("rutas", len(raw), "km", km, "vel GTFS", km / hrs)


def mk(speed, h):
    """h: un intervalo para todas las rutas o uno por ruta"""
    L = []
    for (rid, xy, d, _), h in zip(raw, np.broadcast_to(h, len(raw))):
        q = np.linspace(0, d[-1], max(2, int(d[-1] / 330) + 1))
        p = np.column_stack([np.interp(q, d, xy[:, 0]), np.interp(q, d, xy[:, 1])])
        L.append(Line(rid, p, q / 1000 / speed * 60, h))
    return L + train()


SPEED, HEAD = VB, 12


def intervalos(hora, cada=HEAD):
    """los de la simulación: `cada` minutos, o menos donde la ruta se llena"""
    return np.load(OUT / f"interv_hoy_{cada}.npy")[:-2, hora]


if __name__ == "__main__":
    import sys

    L = mk(SPEED, HEAD)
    o = assign(L, D["TRAB"] + D["ESC"] + D["OTRO"], True, pago=PAGO)
    out = {}
    for k in ("TRAB", "ESC", "OTRO"):
        out[k], _ = summarize(o, D[k])
        print(k, {a: round(v, 3) for a, v in out[k].items()})
    tot = D["TRAB"] + D["ESC"] + D["OTRO"]
    out["TOTAL"], R = summarize(o, tot)
    print({a: round(v, 3) for a, v in out["TOTAL"].items()})
    out["rutas"] = len(raw)
    out["km"] = km
    json.dump(out, open(OUT / "baseline.json", "w"))
    np.savez_compressed(OUT / "baseline.npz", R=R, load=o["load"], board=o["board"], line=o["line"])
