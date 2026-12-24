"""Une los siete días simulados en sim.json y paradas.npz."""

import pickle, json, numpy as np
from common import OUT

DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
r = [pickle.load(open(OUT / f"dia{k}.pkl", "rb")) for k in range(7)]
assert all(x[2] == r[0][2] for x in r), "los días vienen de redes distintas"
np.savez(OUT / "paradas.npz", **{str(k): x[1] for k, x in enumerate(r)})
json.dump(dict(dias={d: x[0] for d, x in zip(DAYS, r)}, pico=r[0][2], bb=r[0][3]), open(OUT / "sim.json", "w"))
