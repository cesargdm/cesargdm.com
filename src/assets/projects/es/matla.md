---
title: Matla
description: Propuesta ciudadana de transporte para el Valle de Toluca, con 109 líneas eléctricas probadas en una simulación de un millón de viajes al día.
date: 2026-12
url: https://transportedetoluca.cesargdm.com
tags: [civic-tech, simulation, python, typescript, maplibre, threejs]
---

# Matla

[Matla](https://transportedetoluca.cesargdm.com) es una propuesta para rehacer el transporte público del Valle de Toluca: 109 líneas eléctricas en 16 municipios, una tarjeta y un pasaje de $13 con transbordos. Es un proyecto ciudadano, no oficial.

![Mapa de las 109 líneas de Matla, con las cinco troncales en color](/images/matla--red.webp)

## Una simulación, no un dibujo

Los viajes se reconstruyen con el Censo 2020 y el DENUE del INEGI, las calles de OpenStreetMap y los derroteros oficiales. Un martes son 1.16 millones de viajes, y la misma gente recorre la red de hoy y la propuesta.

- El gasto promedio por viaje baja de $15.95 a $13, con subsidio.
- La hora pico se cubre con unos 2,600 autobuses. La flota de hoy no está contada: los operadores [reportan 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) y la simulación estima de 3,300 a 4,700.
- El tiempo de viaje casi no cambia y se transborda más. Si hoy los camiones pasan cada 10 minutos, la red actual ya es más rápida.
- Ninguna etapa recupera todo lo que cuesta: el piloto devuelve $0.38 por peso y la red completa, $0.56. Por eso el plan empieza por contar pasajeros y unir el pago en las rutas de hoy.

## Qué incluye

- [Un laboratorio](https://transportedetoluca.cesargdm.com/laboratorio/) que vuelve a simular la red en el navegador, en un Web Worker, cada vez que mueves un control.
- [El caso económico](https://transportedetoluca.cesargdm.com/caso/), con costos, ahorro y sensibilidad.
- [El diseño](https://transportedetoluca.cesargdm.com/diseno/) de calles, estaciones, autobuses y tarjeta.
- [Una app](https://transportedetoluca.cesargdm.com/app/) de muestra que calcula rutas con los datos de la red.
- [El plan](https://transportedetoluca.cesargdm.com/plan/), que cuenta, une el pago y luego prueba diez líneas, con metas para seguir o detenerse.
- [La metodología](https://transportedetoluca.cesargdm.com/metodologia/) y [el código](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) para repetir la simulación.

![El laboratorio de Matla con controles de tráfico, salidas y carriles sobre el mapa del Valle](/images/matla--laboratorio.webp)

La historia completa está en [el blog](/es/blog/simular-el-transporte-de-toluca).
