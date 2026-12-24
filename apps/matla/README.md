# Matla

El sitio, los documentos y la simulación de [Matla](https://transportedetoluca.cesargdm.com), una propuesta ciudadana de transporte público para el Valle de Toluca. No es un proyecto oficial. Las fórmulas, los parámetros, la literatura y los límites del modelo están explicados en [la metodología](https://transportedetoluca.cesargdm.com/metodologia/).

## El sitio

Necesitas [Bun](https://bun.sh). La app tiene su propia instalación, aparte de la de cesargdm.com.

```bash
cd apps/matla
bun install
bun run dev          # vista previa
bun run build        # tipos y dist/
bun test             # lee dist/, así que primero corre el build
bun run documentos   # vuelve a crear los PDF y PPTX de public/descargas/ (usa Chrome)
```

Al unir cambios a `main`, `.github/workflows/deploy-matla.yml` publica el sitio.

| Ruta                         | Qué hay                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `index.html`, `*/index.html` | Las páginas. `{{…}}` se calcula en el build con `cifras.ts`                            |
| `cifras.ts`, `graficas.ts`   | Los números y las gráficas que comparten las páginas y los documentos                  |
| `src/`                       | Simulador, laboratorio, buscador de rutas, renders 3D y el Worker que sirve los videos |
| `docs/`                      | Los documentos para gobierno, iniciativa privada y pasajeros                           |
| `tools/`                     | Imágenes de las tarjetas, escenas y video. Se corren a mano                            |
| `public/data/`               | Resultados de la simulación                                                            |
| `sim/`                       | La simulación                                                                          |

Los números de las páginas y los documentos salen de `public/data/`. Si cambia la simulación, corre `bun run documentos` y revisa los textos que explican las cifras.

## Repetir los resultados

Necesitas [uv](https://docs.astral.sh/uv/), `curl`, `unzip` y espacio para 1.2 GB de datos comprimidos.

```bash
cd apps/matla/sim
./correr.sh
```

El cálculo tarda varios minutos en una Mac de 16 núcleos y 64 GB de memoria, además de la descarga. Los resultados reemplazan los de `public/data/`. Para compararlos con los publicados:

```bash
git diff --stat -- ../public/data
```

Las fuentes se actualizan. El 23 de diciembre de 2026 solo había cambiado el GTFS de Santiago, que se usa para comparar paradas entre ciudades y no para diseñar ni simular la red. El mapa de calles es del 22 de diciembre de 2026, y Geofabrik borra esos extractos diarios a los pocos días. Cuando falte, el script usa el del 1 de enero de 2027 y los números cambiarán un poco. Si algo no coincide, revisa primero que los datos sean los mismos: `cd sim/data && shasum -a 256 -c ../datos.sha256`. Otro procesador puede cambiar los últimos decimales.

## Qué hace cada archivo

| Archivo                                  | Qué hace                                                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `00_fetch.sh`                            | Descarga las fuentes públicas                                                                             |
| `01_commute.py`                          | Tiempos y medios de traslado del Censo. Es una consulta aparte, no entra en `correr.sh`                   |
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
| `09_imagenes.py`                         | Mapas de la portada. Se corre a mano                                                                      |

## Lo que debes saber antes de usarlo

- Los tiempos medios están calibrados contra el Censo 2020. No hay aforos, velocidades ni frecuencias medidas, así que no es una validación independiente.
- Los viajes por compras, trámites y visitas, los horarios y los días de la semana son supuestos.
- La demanda es fija. No predice cuánta gente dejaría el coche.
- Supone que hoy cada ruta pasa cada 12 minutos o menos. Con 10 minutos, la red actual ya es más rápida que Matla.
- Ninguna etapa recupera todo su costo en el caso central.
- El diseño es voraz. No garantiza la mejor red posible.
- La versión corregida se corrió por pasos. Falta repetirla completa desde cero.

¿Encontraste un error? [Abre un issue](https://github.com/cesargdm/cesargdm.com/issues).

## Datos y licencias

El código usa la licencia MIT de este repositorio. Los datos originales no se incluyen. Las fuentes, y lo que se derivó de ellas en `public/`, conservan sus condiciones:

- Fuente: INEGI, Censo de Población y Vivienda 2020, DENUE y Marco Geoestadístico, bajo sus [términos de libre uso](https://www.inegi.org.mx/inegi/terminos.html). Los datos se transformaron y el INEGI no avala este trabajo.
- Calles © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL, desde Geofabrik.
- Derroteros del Valle de Toluca del Gobierno del Estado de México y GTFS de Guadalajara, Ciudad de México, Mérida, Santiago y Bogotá, desde [Mobility Database](https://mobilitydatabase.org). Consulta las condiciones de cada fuente.
- Fotos de calles y sus renders (`public/img/calle-*.webp`, `render-*.webp`): Wikimedia Commons. El autor y la licencia de cada una están en `public/img/renders.json`.
