---
title: Directorio de Café MX
description: A bilingual, verified directory of Mexico's coffee value chain — 1,210 companies across 30 states, SSR on Cloudflare Workers over Firestore.
date: 2026-04
url: https://directoriodecafe.mx
tags: [react-router, cloudflare-workers, firebase, seo]
---

# Directorio de Café MX

[DirectoriodeCafe.mx](https://directoriodecafe.mx) is a verified directory of companies across Mexico's coffee value chain — buyers, sellers, exporters, mills (`beneficiadores`), and warehouses. It launched in April 2026 to make it easier to find real, active coffee businesses by state and role instead of digging through scattered spreadsheets and dead Facebook pages.

Today the directory indexes **1,210 verified companies** across **30 Mexican states**, with dedicated pages per company, state, and role in both Spanish and English.

## Bilingual SSR at the edge

The site runs React Router v7 (framework mode, SSR) on Cloudflare Workers, backed by Firebase (Firestore, Auth, and Storage). Spanish lives on unprefixed URLs (`/empresas/...`, `/estados/...`) while English lives under `/en/` with localized route segments (`/en/companies/...`, `/en/states/...`).

Running Firebase from `workerd` required a deliberate dev/prod split: local development and Playwright end-to-end tests run on plain Node SSR against the Firebase Emulator Suite, while production bundles for Cloudflare Workers without `firebase-admin`'s Node-only APIs.

## Search, verification, and leads without bloat

- **No external search service.** Search runs directly against Firestore using denormalized `searchKeywords`, avoiding Algolia costs and sync drift while keeping queries fast enough for SSR.
- **Structured ingestion and moderation.** New listings go through an ingestion, verification, and moderation pipeline before publishing, so company profiles carry consistent state, role, and contact metadata rather than unverified user dumps.
- **Protected lead capture.** Contact forms are wired through Postmark and guarded with Cloudflare Turnstile, while PostHog and Sentry handle analytics and error tracking.
- **Programmatic SEO.** Sitemaps split cleanly across static pages, state/role combinations, and paginated company shards, with structured titles that name active suppliers per state and role.
