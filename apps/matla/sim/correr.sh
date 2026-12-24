#!/bin/bash
# De los datos públicos a los resultados del sitio. Uso: ./correr.sh   (descarga unos 1.3 GB; el cálculo tarda varios minutos)
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p data out
./00_fetch.sh --osm
py(){ echo "== $*"; uv run --frozen python "$@"; }
py 02_zones.py            # zonas, población y empleo
py 03_osm.py              # calles
py roads.py               # grafo vial
py 04_demand.py           # viajes entre zonas
py 05_baseline.py         # red actual contra el Censo
py tmbase.py              # tiempos de hoy en hora pico
py 06_design.py           # líneas
py 06b_paradas.py         # paradas
py 07_sim.py base         # la semana con la red actual
for c in 5 8 10 15; do py 07_sim.py base 1 cada$c; done   # el martes, si hoy pasaran cada 5, 8, 10 o 15 minutos
py 07_sim.py base lab; py 07_sim.py lab   # datos del laboratorio
for d in 0 1 2 3 4 5 6; do py 07_sim.py $d > out/dia$d.log 2>&1 & p[$d]=$!; done; for d in 0 1 2 3 4 5 6; do wait ${p[$d]}; done
py juntar.py
py ciudades.py            # paradas de otras ciudades
py 08_export.py           # resultados
py 10_economia.py         # costos y beneficios
py 11_tren.py base; py 11_tren.py matla; py 11_tren.py   # El Insurgente
py 12_sensibilidad.py     # otros parámetros de comportamiento
py 13_equidad.py          # quién gana y quién pierde
