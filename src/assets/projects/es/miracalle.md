---
title: Miracalle
description: Plataforma cívica para reportar servicios urbanos y comparar colonias en México — 91 áreas urbanas respaldadas por datos del INEGI ENSU, Locatel y obra pública.
date: 2026-12
url: https://miracalle.mx
tags: [civic-tech, sqlite, python, expo, react-native]
---

# Miracalle

[Miracalle](https://miracalle.mx) (_Tu calle cuenta_) es una plataforma cívica para reportar lo que pasa en tu calle y comparar cómo se vive realmente en distintas colonias de México. Responde dos preguntas cotidianas desde la misma base de evidencia: si un bache, corte de agua o luminaria ya fue reportado y atendido, y cómo se comparan dos colonias en banquetas, agua y servicios públicos antes de decidir dónde vivir.

La plataforma web ya está en línea cubriendo **91 áreas urbanas** de México, con la app de iOS disponible en la [App Store](https://apps.apple.com/mx/app/id6847357785).

## Datos públicos con procedencia verificable

En lugar de arrancar con un mapa vacío, Miracalle integra un catálogo auditable de datos urbanos públicos donde cada cifra registra fuente, cobertura y límites:

- **910 estimaciones de la ENSU del INEGI** sobre servicios en **91 áreas urbanas de México** (septiembre de 2026), con intervalos de confianza y nivel de precisión.
- **675,613 solicitudes públicas de Locatel en la CDMX** en ocho temas entre junio de 2019 y diciembre de 2022, incluidas **67,385 solicitudes de bacheo**.
- **66 obras de pavimentación en Toluca** del ejercicio 2024 ($207.5 millones de pesos pagados), estructuradas como punto de partida para recorridos de verificación en calle.

## Diseñada para dar seguimiento y posicionarse en búsqueda local

Cada caso público registra su historia completa: evidencia en foto o video, destino y respuesta municipal, y si alguien volvió a comprobar el arreglo. La información sensible o personal pasa por una revisión restringida para que la comunidad trabaje únicamente sobre material seguro. Las fichas públicas se pueden leer y compartir en web sin instalar la app, compitiendo directamente en búsqueda local junto a medios de noticias.

Técnicamente, el repositorio es un monorepo con Bun (`apps/api`, `apps/web`, `apps/mobile`, `apps/ingest`, más los paquetes compartidos `contracts` y `data`) con pipelines de ingesta en Python y esquemas SQLite que separan los casos públicos de las observaciones urbanas estructuradas.
