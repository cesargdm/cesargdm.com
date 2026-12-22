---
title: Directorio de Café MX
description: Un directorio bilingüe y verificado de la cadena de valor del café en México — 1,210 empresas en 30 estados, con SSR en Cloudflare Workers sobre Firestore.
date: 2026-04
url: https://directoriodecafe.mx
tags: [react-router, cloudflare-workers, firebase, seo]
---

# Directorio de Café MX

[DirectoriodeCafe.mx](https://directoriodecafe.mx) es un directorio verificado de empresas en toda la cadena de valor del café en México — compradores, vendedores, exportadores, beneficiadores y almacenes. Nació en abril de 2026 para facilitar la búsqueda de negocios cafetaleros reales por estado y rol, en lugar de depender de hojas de cálculo dispersas o páginas abandonadas en redes sociales.

Hoy el directorio indexa **1,210 empresas verificadas** en **30 estados de México**, con fichas individuales por empresa, estado y rol tanto en español como en inglés.

## SSR bilingüe en el edge

El sitio corre en React Router v7 (modo framework, SSR) sobre Cloudflare Workers, respaldado por Firebase (Firestore, Auth y Storage). El español vive en rutas sin prefijo (`/empresas/...`, `/estados/...`) y el inglés bajo `/en/` con segmentos localizados (`/en/companies/...`, `/en/states/...`).

Operar Firebase desde `workerd` exigió una separación clara entre desarrollo y producción: el desarrollo local y las pruebas end-to-end en Playwright corren sobre Node SSR contra Firebase Emulator Suite, mientras que el bundle de producción corre en Cloudflare Workers sin las APIs exclusivas de Node de `firebase-admin`.

## Búsqueda, verificación y contacto sin sobrecarga

- **Sin motor de búsqueda externo.** La búsqueda consulta Firestore directamente mediante `searchKeywords` desnormalizados, evitando el costo y la desincronización de Algolia mientras mantiene tiempos rápidos para SSR.
- **Ingesta y moderación estructurada.** Las fichas nuevas pasan por un flujo de ingesta, verificación y publicación, garantizando metadatos consistentes por estado, rol y contacto.
- **Contacto protegido.** Los formularios de contacto envían vía Postmark y están protegidos con Cloudflare Turnstile, con PostHog y Sentry para analíticas y monitoreo de errores.
- **SEO programático.** Los sitemaps se dividen entre páginas estáticas, combinaciones de estado/rol y bloques paginados de empresas, con títulos que nombran proveedores activos por estado y categoría.
