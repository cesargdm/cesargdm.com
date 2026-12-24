"""Hora pico sin límite de cupo: ¿la comparación entre las dos redes aguanta otros parámetros de comportamiento?"""

import json, pickle, sys, importlib
from concurrent.futures import ProcessPoolExecutor
import net
from net import *

AM = 0.22 * D["TRAB"] + 0.30 * D["ESC"] + 0.05 * D["OTRO"]
CASOS = dict(
    base={},
    pen10=dict(pen=10),
    pen15=dict(pen=15),
    pen22=dict(pen=22),
    lit=dict(ww=1.5, wt=1.5),
    doble=dict(ww=2, wt=2),
    hoy5=dict(head=5),
    hoy12=dict(head=12),
    hoy16=dict(speed=16),
    hoy20=dict(speed=20),
)


def corre(a):
    red, c, k = a
    net.WW = k.get("ww", WW)
    net.WT = k.get("wt", WT)
    pen = k.get("pen", PT)
    if red == "hoy":
        b = importlib.import_module("05_baseline")
        L = b.mk(k.get("speed", b.SPEED), k.get("head", b.HEAD))
    else:
        L = [
            Line(l["id"] + s, l["g"][d]["sxy"], l["g"][d]["st"], l["h"])
            for l in pickle.load(open(OUT / "design.pkl", "rb"))["net"]
            for d, s in enumerate("><")
        ] + train()
    o = assign(L, AM, True, pen=pen)
    m, _ = summarize(o, AM)
    g = AM * (np.arange(N)[:, None] != np.arange(N)) * np.isfinite(o["tm"])
    return (
        red,
        c,
        dict(
            min=m["min"],
            transb=m["transb"],
            directo=m["directo"],
            gen=float((np.where(g > 0, o["tm"], 0) * g).sum() / g.sum()),
        ),
    )


if __name__ == "__main__":
    T = [(r, c, k) for c, k in CASOS.items() for r in ("hoy", "matla") if r == "hoy" or not c.startswith("hoy")]
    S = {}
    with ProcessPoolExecutor(6) as p:
        for r, c, m in p.map(corre, T):
            S.setdefault(c, {})[r] = m
            print(c, r, {a: round(b, 2) for a, b in m.items()}, flush=True)
    for c in S:
        S[c].setdefault("matla", S["base"]["matla"])
    json.dump(S, open(HERE.parent / "public/data/sensibilidad.json", "w"), default=float)
