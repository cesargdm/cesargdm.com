import importlib

b = importlib.import_module("05_baseline")
from net import *

PK = 0.22 * D["TRAB"] + 0.30 * D["ESC"] + 0.05 * D["OTRO"]
o = assign(b.mk(b.SPEED, b.HEAD), PK, True, pago=PAGO)
m, R = summarize(o, PK)
print(m)
np.savez_compressed(OUT / "tmbase.npz", tm=o["tm"], cov=o["cov"])
json = __import__("json")
json.dump(m, open(OUT / "base_pk.json", "w"))
