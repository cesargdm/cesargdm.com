---
title: Simulé todo el transporte del Valle de Toluca
date: 2026-12-23
extract: Un millón de viajes al día, 622 derroteros y una red nueva de 109 líneas eléctricas. Qué mejora, qué empeora y por qué yo empezaría por contar.
technical: true
translationKey: toluca-transit-simulation
---

# Simulé todo el transporte del Valle de Toluca

El Valle de Toluca tiene 622 derroteros de autobús de 31 empresas. En un tramo junto a la Terminal pasan 244 de ellos. No hay un conteo público de cuántos camiones circulan, dónde paran ni a qué hora.

Quería saber si una red distinta funcionaría mejor, con números y no con opiniones. El resultado es [Matla](https://transportedetoluca.cesargdm.com), una propuesta ciudadana de 109 líneas eléctricas, una sola tarjeta y un pasaje de $13 que incluye transbordos. No es un proyecto oficial.

![Mapa nocturno del Valle de Toluca con los 622 derroteros actuales amontonados hacia el centro](/images/matla--hoy.webp)

## De dónde salen los viajes

No existe una encuesta pública reciente de a dónde va la gente en el Valle, así que la reconstruí:

- El **Censo 2020** dice cuánta gente vive en cada zona, cómo va al trabajo o a la escuela y cuánto tarda.
- El **DENUE** del INEGI dice dónde están los empleos, las escuelas, los mercados y los hospitales.
- **OpenStreetMap** pone las calles.
- Los **derroteros oficiales** dicen por dónde pasan los camiones de hoy.

Con eso se simulan los siete días de la semana. Un martes tiene 1.16 millones de viajes, y unos 180,000 se hacen completos a pie. Cada persona camina, espera, sube si cabe y transborda si le conviene. Corrí a la misma gente en las dos redes.

## La primera versión estaba mal

Publiqué el proyecto diciendo que Matla ahorraba 2,400 millones de pesos al año y que las diez líneas más eficientes devolvían $1.16 por cada peso. Luego puse a siete agentes de IA a criticarlo como especialistas en demanda, operación, economía, calles, equidad, fuentes y código. Dos veces. Encontraron errores serios, y casi todos favorecían a mi propuesta:

- Matla mandaba más autobuses donde se quedaba gente. La red de hoy no podía hacerlo.
- El modelo ignoraba que hoy cada transbordo cuesta otro pasaje, así que mandaba a la gente por caminos que nadie pagaría.
- Comparaba mis tiempos con un dato del Censo que incluía a quienes trabajan fuera del Valle.
- El piloto se anotaba como ahorro los pasajes perdidos por rutas que seguirían circulando y gastando lo mismo.

Corregí todo y volví a simular las dos redes con las mismas reglas. Las conclusiones cambiaron.

## Qué cambia

- El viaje promedio cuesta $13 en vez de $15.95. Entre todos son unos 1,510 millones de pesos al año. De ahí, 640 vienen solo de no cobrar el transbordo.
- Bastan unos 2,600 autobuses en hora pico. Cuántos hay hoy no está claro: los operadores [reportan 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) y yo estimo entre 3,300 y 4,700.
- La espera baja de 6.5 a 5.5 minutos.
- Quienes no caben en el primer autobús pasan de 2.0 % a 1.3 %.

## Qué no cambia, o empeora

El viaje de puerta a puerta baja de 35.9 a 35.5 minutos. Es casi nada, y depende de algo que nadie ha medido: supuse que hoy cada ruta pasa cada 12 minutos o menos. Si pasa cada 10, la red de hoy ya es más rápida. En fin de semana lo es de todos modos.

También se transborda el doble. En hora pico, 46 % de los viajes tardaría más que hoy. En Tenango del Valle serían 7 minutos más en promedio. Agregué 15 líneas para reducir esas pérdidas, aunque cuesten más, y publiqué las que quedan.

Matla es más barata para quien viaja si alguien paga el subsidio. No puedo decir que sea más rápida. [La metodología](https://transportedetoluca.cesargdm.com/metodologia/) trae las fórmulas, las pruebas y lo que supuse. [El código](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) también es público.

## Los autobuses paraban en puentes

En la primera versión puse las paradas por distancia, sobre el trazo de cada línea. Después me hice una pregunta que debí hacerme antes: ¿de verdad puede parar ahí un autobús?

Muchas veces no. En la red de ahora, de 9,703 posiciones puestas así, 397 caerían en puentes, rampas o vías rápidas sin acceso a pie. Y las paradas locales quedarían a 420 metros entre sí, cuando la [NOM-004-SEDATU-2023](https://www.dof.gob.mx/nota_detalle.php?codigo=5723137) pide 300 o menos. Las recoloqué todas y publiqué el resultado.

También estaba mal. Le pedí a otros dos modelos de IA que auditaran las paradas, revisé sobre el mapa lo que encontraron y tenían razón en lo importante:

- La ida y la vuelta de algunas troncales iban por calles distintas.
- Cada línea ponía sus propias paradas, a veces a pocos metros de las de otra.
- En algunas paradas coincidían demasiados autobuses.
- Dije que los tramos sin parada eran carretera vacía. La mayoría estaba dentro de la ciudad.

Rehíce las troncales y todas las paradas, y volví a simular. Ahora son 5,938, de las que 2,621 sirven a dos líneas o más. Las locales quedan a 275 metros, casi igual que en Guadalajara. Todavía hay 155 tramos demasiado largos, a veces porque cruzan una vía rápida o un puente, y 209 paradas que en hora pico recibirían más autobuses de los que les caben. Y falta lo que ningún mapa trae: medir cada banqueta.

## El tren ya hace lo difícil

El Insurgente llega hasta Observatorio y mueve a unas [51,000 personas al día](https://elvalle.com.mx/2026/11/17/enfrentan-usuarios-de-el-insurgente-15-dias-sin-escaleras-electricas/), pero solo tiene cuatro estaciones en el Valle. Lo que falta es llegar a ellas. En Matla, el tren es el expreso y una troncal sigue el mismo eje con paradas cada 445 metros, más o menos.

Tampoco quedó perfecto. Zinacantepec depende de una sola línea, en Metepec casi no crece la gente que llega en media hora y la terminal de Toluca Centro tendría 839 salidas por hora, que no diseñé ni presupuesté. Sería lo primero que ajustaría.

## Por qué empezaría por contar

Construir la red completa con carriles ligeros cuesta unos 44,800 millones de pesos y devuelve 56 centavos por cada peso. El piloto de diez líneas cuesta 3,800 millones y devuelve 38. La primera etapa, de 25 líneas, 73. Ninguna se paga sola, y si hoy circulan 2,400 autobuses salen todavía peor.

Eso no descarta un servicio público, pero cambia el orden:

1. Contar pasajeros y autobuses durante seis meses.
2. Unir el pago en las rutas de hoy. En la simulación, con solo dejar de cobrar el segundo pasaje el viaje en hora pico baja de 35.5 a 34.6 minutos. Es mejor tiempo que el de Matla, sin comprar un solo autobús. Hay que compensar a los operadores con esos 640 millones al año.
3. Entonces sí, probar diez líneas, con metas publicadas antes de empezar y permiso para detenerse.

No esperaba que la parte más útil del proyecto fuera la que no necesita mi red.

## Cámbiale tú

La simulación completa corre fuera de línea. Para el sitio hice una versión más ligera que vuelve a simular un millón de viajes en tu navegador, en menos de un segundo. En [el laboratorio](https://transportedetoluca.cesargdm.com/laboratorio/) puedes quitar los carriles, subir el tráfico o cerrar una línea y ver qué pasa.

![El laboratorio de Matla con controles de tráfico, salidas y carriles sobre el mapa del Valle](/images/matla--laboratorio.webp)

## Lo que todavía no sé

- Cuántos autobuses circulan hoy y cada cuánto pasan. De eso depende casi todo lo demás.
- Cuántos viajes a la Ciudad de México cargarían estas líneas. No los simulé.
- Si los operadores actuales aceptarían. Sin ellos no arranca nada.

Las dos primeras se responden contando en la calle. La tercera, sentándose a hablar con los operadores. Si trabajas en esto o tomas camión todos los días y ves algo mal, [escríbeme](/es/contact). En [la página de Matla](https://transportedetoluca.cesargdm.com/plan/#descargas) está todo para descargar, en versiones para gobierno, empresas y pasajeros.
