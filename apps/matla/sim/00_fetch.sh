#!/bin/bash
# Descarga las fuentes públicas. El mapa de calles (650 MB) solo si se pasa --osm.
# datos.sha256 guarda la huella de los archivos con los que se calculó lo publicado.
set -e; mkdir -p "$(dirname "$0")/data"; cd "$(dirname "$0")/data"; I=https://www.inegi.org.mx/contenidos
get(){ [ -s "$1" ] || { curl -sfL -A 'Mozilla/5.0' -o "$1.part" "$2" && mv "$1.part" "$1"; }; }
get iter.zip $I/programas/ccpv/2020/datosabiertos/iter/iter_15_cpv2020_csv.zip
get ageb.zip $I/programas/ccpv/2020/datosabiertos/ageb_manzana/ageb_mza_urbana_15_cpv2020_csv.zip
get micro.zip $I/programas/ccpv/2020/microdatos/Censo2020_CA_mex_csv.zip
get denue1.zip $I/masiva/denue/denue_15_1_csv.zip
get denue2.zip $I/masiva/denue/denue_15_2_csv.zip
get mg.zip $I/productos/prod_serv/contenidos/espanol/bvinegi/productos/geografia/marcogeo/889463807469/15_mexico.zip
get gtfs.zip https://files.mobilitydatabase.org/mdb-2865/latest.zip
for z in iter ageb micro denue1 denue2 gtfs; do mkdir -p x_$z; unzip -qo $z.zip -d x_$z; done
mkdir -p x_mg; unzip -qo mg.zip 'conjunto_de_datos/15a.*' 'conjunto_de_datos/15mun.*' -d x_mg
for c in gdl:3632 cdmx:1830 mid:3650 scl:3127 bog:3358; do d=ref/${c%:*}; mkdir -p $d; get $d/f.zip https://files.mobilitydatabase.org/mdb-${c#*:}/latest.zip; unzip -qo $d/f.zip -d $d; done
if [ "$1" = --osm ]; then
  G=https://download.geofabrik.de/north-america/mexico
  # Geofabrik borra los extractos diarios en unos días y conserva los del 1 de enero
  get mexico.osm.pbf $G/mexico-261222.osm.pbf || { echo 'El mapa original ya no está. Uso el del 1 de enero de 2027: los resultados cambian un poco.' >&2; get mexico.osm.pbf $G/mexico-270101.osm.pbf; }
fi
