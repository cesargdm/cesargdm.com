"""Imágenes de la portada: los 622 derroteros de hoy y las líneas de Matla, mismo encuadre."""

import json, pandas as pd, numpy as np
from PIL import Image, ImageDraw
from common import *

PUB = HERE.parent / "public"
W, H, S = 1800, 1125, 2
C = (-99.625, 19.300)
K = W * S / 0.42
asp = 1 / np.cos(np.radians(19.3))
P = lambda lo, la: list(
    zip(((np.asarray(lo) - C[0]) * K + W * S / 2).tolist(), (H * S / 2 - (np.asarray(la) - C[1]) * K * asp).tolist())
)
import pickle

ways = pickle.load(open(OUT / "osm.pkl", "rb"))[0]
base = Image.new("RGB", (W * S, H * S), "#0B1322")
d = ImageDraw.Draw(base)
for _, n, t in ways:
    h = t.get("highway", "")
    if h in ("service", "footway", "path", "track", "steps", "cycleway"):
        continue
    d.line(
        P([a[-2] for a in n], [a[-1] for a in n]),
        fill="#1B2942" if h in ("residential", "unclassified", "living_street") else "#26375A",
        width=2 if h in ("residential", "unclassified", "living_street") else 4,
    )
base.resize((W, H), Image.LANCZOS).save(PUB / "img/calles.webp", quality=80)
s = pd.read_csv(DATA / "x_gtfs/shapes.txt").sort_values(["shape_id", "shape_pt_sequence"])
acc = np.zeros((H * S, W * S), np.float32)
tr = pd.read_csv(DATA / "x_gtfs/trips.txt").drop_duplicates("route_id")
for sid in tr.shape_id:
    q = s[s.shape_id == sid]
    m = Image.new("L", (W * S, H * S))
    ImageDraw.Draw(m).line(P(q.shape_pt_lon, q.shape_pt_lat), fill=255, width=5, joint="curve")
    acc += np.asarray(m, np.float32) / 255
u = np.clip(np.log1p(acc) / np.log(200), 0, 1)[..., None]
b = np.asarray(base, np.float32)
lo = np.array([176, 128, 84], np.float32)
hi = np.array([255, 196, 92], np.float32)
o = np.where(u > 0, b * (1 - np.clip(0.3 + u, 0, 1)) + (lo * (1 - u) + hi * u) * np.clip(0.3 + u, 0, 1), b).astype(
    np.uint8
)
im = Image.fromarray(o).resize((W, H), Image.LANCZOS)
im.save(PUB / "img/hoy.webp", quality=80)
print("max derroteros por punto", acc.max())
red = json.load(open(PUB / "data/red.json"))
d = ImageDraw.Draw(base)
claro = lambda h, k: tuple(int(int(h[i : i + 2], 16) * (1 - k) + 255 * k) for i in (1, 3, 5))
for l in sorted(red["lines"], key=lambda l: l["sector"] == "M"):
    M = l["sector"] == "M"
    for g in l["geo"]:
        a = np.cumsum(np.array(g).reshape(-1, 2), 0) / 1e5
        d.line(P(a[:, 0], a[:, 1]), fill=claro(l["color"], 0.08 if M else 0.22), width=15 if M else 5, joint="curve")
base.resize((W, H), Image.LANCZOS).save(PUB / "img/matla.webp", quality=82)
