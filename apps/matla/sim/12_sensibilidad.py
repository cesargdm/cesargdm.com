"""Hora pico sin límite de cupo: ¿la comparación entre las dos redes aguanta otros parámetros de comportamiento?"""

import json, pickle, importlib
from concurrent.futures import ProcessPoolExecutor
import net
from net import *

VT = 24  # como en 06_design.py
AM = 0.22 * D["TRAB"] + 0.30 * D["ESC"] + 0.05 * D["OTRO"]
CASOS = dict(
    base={},
    pen5=dict(pen=5),
    pen10=dict(pen=10),
    pen22=dict(pen=22),
    lit=dict(ww=1.5, wt=1.5),
    doble=dict(ww=2, wt=2),
    sinpago=dict(pago=0),
    hoy5=dict(head=5),
    hoy8=dict(head=8),
    hoy15=dict(head=15),
    vel18=dict(vb=18),
    vel20=dict(vb=20),
    carril20=dict(vt=20),
    carril18=dict(vt=18),
)


def tiempos(g, k):
    """tiempos de paso con otra velocidad en el carril o fuera de él"""
    v = np.where(g["ex"], VT / k.get("vt", VT), VB / k.get("vb", VB))
    return np.interp(g["sd"], g["cum"], np.r_[0, np.cumsum(np.diff(g["t"]) * v)])


def corre(a):
    red, c, k = a
    net.WW = k.get("ww", WW)
    net.WT = k.get("wt", WT)
    pen = k.get("pen", PT)
    if red == "hoy":
        b = importlib.import_module("05_baseline")
        L = b.mk(k.get("vb", VB), b.intervalos(7, k.get("head", b.HEAD)))
    else:
        red_json = json.load(open(HERE.parent / "public/data/red.json"))
        iv = {l["id"]: l["interv"]["martes"][7] for l in red_json["lines"]}
        L = [
            Line(l["id"] + s, l["g"][d]["sxy"], tiempos(l["g"][d], k), iv[l["id"]])
            for l in pickle.load(open(OUT / "design.pkl", "rb"))["net"]
            for d, s in enumerate("><")
        ] + train()
    o = assign(L, AM, True, pen=pen, pago=k.get("pago", PAGO) if red == "hoy" else 0)
    m, R = summarize(o, AM)
    R = R[..., :3].sum(-1)
    g = AM * (np.arange(N)[:, None] != np.arange(N)) * np.isfinite(o["tm"]) * np.isfinite(R)
    return (
        red,
        c,
        dict(
            min=float((np.nan_to_num(R) * g).sum() / g.sum()),  # todas las personas, también quien camina
            transb=m["transb"],
            directo=m["directo"],
            gen=float((np.where(g > 0, o["tm"], 0) * g).sum() / g.sum()),
        ),
    )


if __name__ == "__main__":
    T = [
        (r, c, k)
        for c, k in CASOS.items()
        for r in ("hoy", "matla")
        if not c.startswith(dict(hoy=("carril",), matla=("hoy", "sinpago"))[r])
    ]
    S = {}
    with ProcessPoolExecutor(6) as p:
        for r, c, m in p.map(corre, T):
            S.setdefault(c, {})[r] = m
            print(c, r, {a: round(b, 2) for a, b in m.items()}, flush=True)
    for c in S:
        S[c] = S["base"] | S[c]
    json.dump(S, open(HERE.parent / "public/data/sensibilidad.json", "w"), default=float)
