---
title: Simulé todo el transporte del Valle de Toluca
date: 2026-12-23
extract: Un millón de viajes al día, 622 derroteros y una red nueva de 94 líneas eléctricas. Qué mejora, qué empeora y por qué yo empezaría con diez.
technical: true
translationKey: toluca-transit-simulation
---

# Simulé todo el transporte del Valle de Toluca

El Valle de Toluca tiene 622 derroteros de autobús de 31 empresas. En un tramo junto a la Terminal pasan 245 de ellos. No hay un conteo público de cuántos camiones circulan, dónde paran ni a qué hora.

Quería saber si una red distinta funcionaría mejor, con números y no con opiniones. El resultado es [Matla](https://transportedetoluca.cesargdm.com), una propuesta ciudadana de 94 líneas eléctricas, una sola tarjeta y un pasaje de $13 que incluye transbordos. No es un proyecto oficial.

![Mapa nocturno del Valle de Toluca con los 622 derroteros actuales amontonados hacia el centro](/images/matla--hoy.webp)

## De dónde salen los viajes

No existe una encuesta pública reciente de a dónde va la gente en el Valle, así que la reconstruí:

- El **Censo 2020** dice cuánta gente vive en cada zona, cómo va al trabajo o a la escuela y cuánto tarda.
- El **DENUE** del INEGI dice dónde están los empleos, las escuelas, los mercados y los hospitales.
- **OpenStreetMap** pone las calles.
- Los **derroteros oficiales** dicen por dónde pasan los camiones de hoy.

Con eso se simulan los siete días de la semana. Un martes tiene 1,061,761 viajes. Cada persona camina, espera, sube si cabe y transborda si le conviene. Corrí a la misma gente en las dos redes.

## Qué cambia

- El viaje promedio cuesta $13 en vez de $19.81. Entre todos son unos **2,400 millones de pesos al año**.
- Bastan unos 3,000 autobuses en hora pico. Cuántos hay hoy no está claro: los operadores [reportan 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) y yo estimo entre 4,800 y 7,200.
- La espera baja de 9.2 a 7.1 minutos.
- Quienes no caben en el primer autobús pasan de 6.8 % a 3.3 %.

## Qué no cambia, o empeora

El viaje de puerta a puerta baja de 52 a 50.6 minutos. Nada más. También se transborda más, se caminan unos dos minutos extra en hora pico y menos gente tiene una parada a 500 metros.

La red no es mágica. Su ventaja es hacer los mismos viajes con mucho menos dinero y diésel.

Si sumas lo que pesa caminar y transbordar, el viaje se siente alrededor de 1 % peor que hoy. [La metodología](https://transportedetoluca.cesargdm.com/metodologia/) trae las fórmulas, esa prueba, la literatura y lo que supuse. [El código](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) también es público.

## Los autobuses paraban en puentes

En la primera versión puse las paradas por distancia, sobre el trazo de cada línea. Después me hice una pregunta que debí hacerme antes: ¿de verdad puede parar ahí un autobús?

Muchas veces no. De 8,164 posiciones, 297 caían en puentes, rampas o vías rápidas sin acceso a pie. Y las paradas locales quedaban a 425 metros entre sí, cuando la [NOM-004-SEDATU-2023](https://www.dof.gob.mx/nota_detalle.php?codigo=5723137) pide 300 o menos. Las recoloqué todas y publiqué el resultado.

También estaba mal. Le pedí a otros dos modelos de IA que auditaran las paradas, revisé sobre el mapa lo que encontraron y tenían razón en lo importante:

- La ida y la vuelta de algunas troncales iban por calles distintas.
- Cada línea ponía sus propias paradas, a veces a pocos metros de las de otra.
- En una sola parada coincidían 163 autobuses por hora.
- Dije que los tramos sin parada eran carretera vacía. La mayoría estaba dentro de la ciudad.

Rehíce las troncales y todas las paradas, y volví a simular. Ahora son 4,961, de las que 2,212 sirven a dos líneas o más. Las locales quedan a 280 metros, casi igual que en Guadalajara. Todavía hay 101 tramos demasiado largos, casi siempre porque cruzan una vía rápida o un puente. Y falta lo que ningún mapa trae: medir cada banqueta.

El arreglo salió caro en papel. La red completa subió de 65,000 a 68,000 millones, y las líneas que juntas recuperan su costo bajaron de 36 a 22.

## El tren ya hace lo difícil

El Insurgente llega hasta Observatorio y mueve a unas [51,000 personas al día](https://elvalle.com.mx/2026/11/17/enfrentan-usuarios-de-el-insurgente-15-dias-sin-escaleras-electricas/), pero solo tiene cuatro estaciones en el Valle. Lo que falta es llegar a ellas. En Matla, el tren es el expreso y una troncal sigue el mismo eje con paradas cada 445 metros, más o menos.

Tampoco quedó perfecto: Zinacantepec depende de una sola línea, y en Metepec y Lerma baja un poco la gente que llega en media hora. Sería lo primero que ajustaría.

## Por qué empezaría con diez líneas

Construir la red completa cuesta unos 68,000 millones de pesos y devuelve 61 centavos por cada peso. Las líneas alejadas valen como servicio público, no como negocio.

En cambio, las diez líneas más eficientes cuestan 4,600 millones y devuelven $1.16 por peso. Con 22 líneas todavía queda a mano, en 1.01. Por eso el plan es un piloto de diez, metas publicadas antes de empezar y permiso para detenerlo si no se cumplen.

## Cámbiale tú

La simulación completa corre fuera de línea. Para el sitio hice una versión más ligera que vuelve a repartir el millón de viajes en tu navegador, en menos de un segundo. En [el laboratorio](https://transportedetoluca.cesargdm.com/laboratorio/) puedes quitar los carriles, subir el tráfico o cerrar una línea y ver qué pasa.

![El laboratorio de Matla con controles de tráfico, salidas y carriles sobre el mapa del Valle](/images/matla--laboratorio.webp)

## Lo que todavía no sé

- Cuántos autobuses circulan hoy. Si son los 2,400 que dicen los operadores, Matla no reduciría la flota y ahorraría la mitad del diésel que calculo.
- Cuántos viajes a la Ciudad de México cargarían estas líneas. No los simulé.
- Si los operadores actuales aceptarían. Sin ellos no arranca nada.

Las dos primeras se responden contando en la calle. La tercera, sentándose a hablar con los operadores. Si trabajas en esto o tomas camión todos los días y ves algo mal, [escríbeme](/es/contact). En [la página de Matla](https://transportedetoluca.cesargdm.com/plan/#descargas) está todo para descargar, en versiones para gobierno, empresas y pasajeros.
