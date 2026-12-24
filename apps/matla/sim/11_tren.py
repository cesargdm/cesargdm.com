"""Qué tan cerca queda El Insurgente: minutos en autobús a la estación más próxima, hoy y con Matla."""

import sys, json, pickle, importlib
from net import *
from roads import TR

if len(sys.argv) > 1:
    if sys.argv[1] == "base":
        b = importlib.import_module("05_baseline")
        L = [l for l in b.mk(b.SPEED, b.intervalos(7)) if not str(l.id).startswith("TREN")]
    else:
        red = json.load(open(HERE.parent / "public/data/red.json"))
        iv = {l["id"]: l["interv"]["martes"][7] for l in red["lines"]}
        L = [
            Line(l["id"] + s, l["g"][d]["sxy"], l["g"][d]["st"], iv[l["id"]])
            for l in pickle.load(open(OUT / "design.pkl", "rb"))["net"]
            for d, s in enumerate("><")
        ]
    SX = np.column_stack(TR.transform(*np.array(list(STATIONS.values())).T))
    CZ = np.column_stack([Z.geometry.centroid.x, Z.geometry.centroid.y])
    est = [int(np.hypot(*(CZ - s).T).argmin()) for s in SX]
    dem = np.zeros((N, N))
    dem[:, est] = 1
    o = assign(L, dem, True, pago=PAGO if sys.argv[1] == "base" else 0)
    _, R = summarize(o, dem)
    t = np.nan_to_num(R[..., :3].sum(-1)[:, est], nan=999)
    pie = np.array([np.hypot(*(CZ - s).T) for s in SX]).T / WALK
    t = np.minimum(t, pie)
    np.savez(OUT / f"tren_{sys.argv[1]}.npz", t=t, tr=np.nan_to_num(R[..., 3][:, est]))
else:
    red = json.load(open(HERE.parent / "public/data/red.json"))
    pop = Z.POBTOT.values.astype(float)
    out = {"gente": {}, "est": []}
    SX = np.column_stack(TR.transform(*np.array(list(STATIONS.values())).T))
    ln = pickle.load(open(OUT / "design.pkl", "rb"))["net"]
    b = importlib.import_module("05_baseline")
    T = {k: np.load(OUT / f"tren_{k}.npz")["t"] for k in ("base", "matla")}
    for k, t in T.items():
        out["gente"][k] = {str(m): float(pop[t.min(1) <= m].sum() / pop.sum()) for m in (20, 30, 45, 60)} | {
            "media": float((np.minimum(t.min(1), 180) * pop).sum() / pop.sum())
        }
    for q, (n, s) in enumerate(zip(STATIONS, SX)):
        L = [l for l in ln if min(np.hypot(*(np.asarray(l["g"][d]["sxy"]) - s).T).min() for d in (0, 1)) <= 400]
        hoy = sum(np.hypot(*(x[1] - s).T).min() <= 400 for x in b.raw)
        cod = [r["code"] for r in red["lines"] if r["id"] in {l["id"] for l in L}]
        out["est"].append(
            dict(
                n=n,
                lineas=cod,
                hoy=int(hoy),
                autobuses_h=max(
                    round(sum(120 / r["interv"]["martes"][h] for r in red["lines"] if r["code"] in cod)) for h in (6, 7)
                ),
                pob30={k: float(pop[t[:, q] <= 30].sum()) for k, t in T.items()},
            )
        )
    json.dump(out, open(HERE.parent / "public/data/tren.json", "w"), ensure_ascii=False)
    print(json.dumps(out, ensure_ascii=False, indent=1))
