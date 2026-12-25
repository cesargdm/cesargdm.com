---
title: Tipoca
description: Diario de sueños y memoria por voz — app móvil en Expo + Skia, pipeline batch de IA en Cloudflare Workers con D1 y R2, y resúmenes semanales de patrones.
date: 2026-12
url: https://www.tipoca.app
highlight:
  logoUrl: /images/tipoca--icon.webp
  color: '#53427E'
tags: [expo, react-native, cloudflare-workers, trpc, d1, r2]
---

# Tipoca

![Pantalla de grabación de Tipoca, un sueño transcrito y el diario](/images/tipoca--screenshot_app.webp)

[Tipoca](https://www.tipoca.app) es un diario de sueños y registro de memoria centrado en la voz. En lugar de escribir medio dormido, grabas una nota de voz al despertar y un pipeline en segundo plano la transcribe, extrae personas, lugares y emociones, y detecta patrones recurrentes con el tiempo. Ya está disponible en el [App Store](https://apps.apple.com/app/id6759012121) y en [Google Play](https://play.google.com/store/apps/details?id=app.tipoca.android).

## Un monorepo, tres superficies

Tipoca vive en un monorepo con Bun workspaces y tres aplicaciones:

- **App Móvil** — Construida con Expo, Expo Router, React Native y un shader de Skia que hace nadar a la ballena de bienvenida. Usa `react-native-unistyles`, Zustand y TanStack Query para estado, MMKV para almacenamiento local, RevenueCat para suscripciones y Lingui para inglés y español.
- **Workers API** — Un solo Cloudflare Worker con Hono + tRPC respaldado por D1, R2 (`AUDIO_BUCKET`), KV y Workers AI. La carga y descarga de audio binario evita tRPC deliberadamente mediante rutas Hono autenticadas, mientras que las consultas estructuradas comparten tipos de extremo a extremo con la app móvil.
- **Sitio Web** — Astro y Vanilla Extract en Cloudflare Workers, con un diccionario de sueños y guías para llevar un diario en inglés y español.

## Pipeline de IA por lotes con crons

En lugar de hacer esperar al usuario por llamadas síncronas de IA recién despierto, cada sueño avanza por una máquina de estados `processing_status` en D1 impulsada por cinco Cron Triggers de Cloudflare:

- **Cada 15 minutos** — Transcribe nuevas grabaciones de audio desde R2 con Whisper en Workers AI y reintenta trabajos fallidos.
- **Cada 5 minutos** — Envía transcripciones pendientes a la API batch de OpenAI para extraer resumen, emociones y entidades.
- **Cada 10 minutos** — Consulta lotes terminados y guarda los resultados estructurados en D1.
- **Semanal y diario** — Genera resúmenes de patrones cada lunes y envía recordatorios matutinos.

Procesar por lotes mantiene bajo el costo de IA por grabación mientras la app se siente instantánea: grabas, bloqueas el teléfono y revisas la entrada estructurada después.
