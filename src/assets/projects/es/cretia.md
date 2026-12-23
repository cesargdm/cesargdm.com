---
title: Cretia
date: 2017
description: Plataforma ERP y de operaciones en campo para pymes en México — CRM, cotizaciones, inventario, pagos, punto de venta y facturación CFDI 4.0.
url: https://www.cretia.app
highlight:
  logoUrl: 'https://cretia.app/assets/maskable-icon.png'
  color: '#dddddd'
tags: [react-native, expo, graphql, mongodb, cloudflare, fly.io]
---

# Cretia

![Página principal de Cretia](/images/cretia--screenshot_home.webp)

[Cretia](https://www.cretia.app) es mi proyecto más longevo — y del que más he aprendido.

## De herramienta interna a plataforma para pymes

Comenzó alrededor de 2016 como una pequeña utilidad en AngularJS para la empresa de control de plagas de mi papá (Fucesa). Con los años se convirtió en mi laboratorio para Redux, Angular 2, Svelte, Swift con CoreData, WatermelonDB y, finalmente, un monorepo completo en TypeScript que abarca app móvil, web y servicios backend.

Hoy Cretia es una plataforma SaaS con más de 16 módulos pensada para pymes mexicanas y empresas de servicios en campo: CRM, órdenes de servicio, cotizaciones, ligas de pago, inventario, flotilla, punto de venta (reemplazando gradualmente a Poster POS en [TOLO](/es/projects/tolo)) y **facturación electrónica CFDI 4.0** (a través de un PAC autorizado).

![Página de inicio de sesión](/images/cretia--screenshot_signin.webp)

> Página de inicio de sesión

Algunos de sus puntos destacados:

- Autenticación propia con soporte para Apple, Google, Magic Link y WebAuthn — sin depender de terceros
- App móvil lista para trabajar sin conexión, pensada para técnicos en campo que sincronizan servicios, evidencias y reportes al recuperar señal
- Cumplimiento fiscal mexicano integrado en el núcleo: timbrado CFDI 4.0, complementos de pago, nómina y validaciones SAT
- Soporte multilenguaje y extensión de Chrome para flujos en navegador

![Vista del panel de control](/images/cretia--screenshot_dashboard.webp)

> Vista del panel de control

## Arquitectura

La plataforma vive en un monorepo con Bun con más de 3,200 PRs integrados entre aplicaciones web, app móvil en Expo / React Native, extensión de Chrome, APIs GraphQL privadas y públicas (Apollo Server), servicios en Hono, workers de webhooks y crons, y generadores de PDFs y correos en React.

- **Aplicación Móvil** — Desarrollada con Expo, Expo Router y React Native (v2.262 publicada en [App Store](https://apps.apple.com/app/cretia/id1587428597) y [Google Play](https://play.google.com/store/apps/details?id=app.cretia.android), con más de 230 builds de iOS). Reemplazó la versión original en Swift + CoreData para compartir un solo código entre iOS y Android, manteniendo modo offline y sincronización Peer-to-Peer en iOS para cuadrillas en campo.
- **APIs e Infraestructura** — Servicios en GraphQL (Apollo Server) y Hono sobre MongoDB y Valkey, corriendo entre Fly.io, Cloudflare Workers y AWS, con monitoreo en Sentry.

## Uso y Tracción

Cretia opera diariamente procesos de campo y administración para negocios reales como Fucesa y TOLO. En una muestra de 30 días en PostHog (septiembre de 2026), el sitio registró **2,319 visitantes** y **2,654 vistas de página** (~39% en la página de precios), mientras que la actividad de producto sumó **403 servicios creados** y **41 facturas** timbradas en un mes.

Puedes conocer más en [cretia.app](https://www.cretia.app/).
