# Matla

El código de la simulación detrás de [Matla](https://transportedetoluca.cesargdm.com), una propuesta ciudadana de transporte público para el Valle de Toluca. No es un proyecto oficial. Las fórmulas, los parámetros, la literatura y los límites del modelo están explicados en [la metodología](https://transportedetoluca.cesargdm.com/metodologia/).

## Repetir los resultados

Necesitas [uv](https://docs.astral.sh/uv/), `curl`, `unzip` y espacio para 1.2 GB de datos comprimidos.

```bash
cd sim
./correr.sh
```

El cálculo tarda varios minutos en una Mac de 16 núcleos y 64 GB de memoria, además de la descarga. Los resultados quedan en `public/data/`. Para compararlos con los publicados:

```bash
curl -s https://transportedetoluca.cesargdm.com/data/resumen.json | diff - ../public/data/resumen.json && echo igual
curl -s https://transportedetoluca.cesargdm.com/data/economia.json | diff - ../public/data/economia.json && echo igual
```

Las fuentes se actualizan. El 23 de diciembre de 2026 solo había cambiado el GTFS de Santiago, que se usa para comparar paradas entre ciudades y no para diseñar ni simular la red. El mapa de calles es del 22 de diciembre de 2026, y Geofabrik borra esos extractos diarios a los pocos días. Cuando falte, el script usa el del 1 de enero de 2027 y los números cambiarán un poco. Si algo no coincide, revisa primero que los datos sean los mismos: `cd sim/data && shasum -a 256 -c ../datos.sha256`. Otro procesador puede cambiar los últimos decimales.

## Qué hace cada archivo

| Archivo                                  | Qué hace                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `00_fetch.sh`                            | Descarga las fuentes públicas                                                                             |
| `02_zones.py`                            | Zonas con población, empleo y escuelas                                                                    |
| `03_osm.py`, `roads.py`                  | Calles y grafo vial                                                                                       |
| `04_demand.py`                           | Viajes entre zonas: Censo más modelo de gravedad                                                          |
| `05_baseline.py`, `tmbase.py`            | La red de hoy, comparada con el Censo                                                                     |
| `net.py`                                 | Asignación: qué camino toma cada persona                                                                  |
| `trunks.py`, `troncales.py`, `routes.py` | Troncales trazadas a mano y recorridos sobre calles reales                                                |
| `06_design.py`                           | Selección de líneas e intervalos                                                                          |
| `06b_paradas.py`, `ciudades.py`          | Paradas según la NOM-004-SEDATU-2023 y comparación con otras ciudades                                     |
| `07_sim.py`, `pois.py`, `juntar.py`      | Simulación por eventos de siete días, con la red de hoy (`base`), con Matla y para el laboratorio (`lab`) |
| `08_export.py`, `10_economia.py`         | Indicadores, costos y beneficios                                                                          |
| `11_tren.py`                             | Acceso al tren El Insurgente                                                                              |
| `12_sensibilidad.py`                     | La misma comparación con otros parámetros                                                                 |
| `13_equidad.py`                          | Quién gana y quién pierde, por zona, municipio y escolaridad                                              |

## Lo que debes saber antes de usarlo

- Los tiempos medios están calibrados contra el Censo 2020. No hay aforos, velocidades ni frecuencias medidas, así que no es una validación independiente.
- Los viajes por compras, trámites y visitas, los horarios y los días de la semana son supuestos.
- La demanda es fija. No predice cuánta gente dejaría el coche.
- Supone que hoy cada ruta pasa cada 12 minutos o menos. Con 10 minutos, la red actual ya es más rápida que Matla.
- Ninguna etapa recupera todo su costo en el caso central.
- El diseño es voraz. No garantiza la mejor red posible.
- El sitio web no está en este repositorio.

¿Encontraste un error? [Abre un issue](https://github.com/cesargdm/cesargdm.com/issues).

## Datos y licencias

El código usa la licencia MIT de este repositorio. Los datos no se incluyen y conservan sus condiciones:

- Fuente: INEGI, Censo de Población y Vivienda 2020, DENUE y Marco Geoestadístico, bajo sus [términos de libre uso](https://www.inegi.org.mx/inegi/terminos.html). Los datos se transformaron y el INEGI no avala este trabajo.
- Calles © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL, desde Geofabrik.
- Derroteros del Valle de Toluca del Gobierno del Estado de México y GTFS de Guadalajara, Ciudad de México, Mérida, Santiago y Bogotá, desde [Mobility Database](https://mobilitydatabase.org). Consulta las condiciones de cada fuente.
