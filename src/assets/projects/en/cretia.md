---
title: Cretia
date: 2017
description: All-in-one ERP and field operations platform for Mexican SMEs — CRM, quotes, inventory, payments, POS, and CFDI 4.0 invoicing.
url: https://www.cretia.app
highlight:
  logoUrl: 'https://cretia.app/assets/maskable-icon.png'
  color: '#dddddd'
tags: [react-native, expo, graphql, mongodb, cloudflare, fly.io]
---

# Cretia

![Cretia website landing page](/images/cretia--screenshot_home.webp)

[Cretia](https://www.cretia.app) is my longest-running project — and the one I have learned the most from.

## From internal utility to SME platform

It started around 2016 as a small AngularJS utility for my dad's pest control company (Fucesa). Over the years it became my proving ground for Redux, Angular 2, Svelte, Swift with CoreData, WatermelonDB, and eventually a full TypeScript monorepo spanning mobile, web, and backend services.

Today Cretia is a SaaS platform with over 16 modules built for Mexican SMEs and field-service companies: CRM, field jobs, quotes, payment links, inventory, fleet management, point of sale (progressively replacing Poster POS at [TOLO](/en/projects/tolo)), and **CFDI 4.0 electronic invoicing** (issued through an authorized PAC provider).

![Sign in page](/images/cretia--screenshot_signin.webp)

> Sign in page

Some of its highlights:

- Custom authentication supporting Apple, Google, Magic Link, and WebAuthn — without third-party auth lock-in
- Offline-ready mobile app for field technicians that syncs jobs, evidence, and reports once back online
- Mexican fiscal compliance built into the core: CFDI 4.0 stamping, payment complements, payroll, and SAT validations
- Multi-language support and a Chrome extension for browser workflows

![Dashboard view](/images/cretia--screenshot_dashboard.webp)

> Dashboard view

## Architecture

The platform lives in a Bun monorepo with over 3,200 merged PRs across web apps, an Expo / React Native mobile app, a Chrome extension, private and public Apollo GraphQL APIs, Hono services, webhook and cron workers, and React-based PDF and email generators.

- **Mobile App** — Built with Expo, Expo Router, and React Native (v2.262 live on the [App Store](https://apps.apple.com/app/cretia/id1587428597) and [Google Play](https://play.google.com/store/apps/details?id=app.cretia.android), with over 230 iOS builds shipped). It replaced the original Swift + CoreData app so iOS and Android share one codebase, with offline support and peer-to-peer sync on iOS for field crews.
- **APIs & Infrastructure** — GraphQL (Apollo Server) and Hono services backed by MongoDB and Valkey, running across Fly.io, Cloudflare Workers, and AWS, with Sentry monitoring across services.

## Usage & Traction

Cretia powers daily field and administrative operations for real businesses like Fucesa and TOLO. In a 30-day PostHog snapshot (September 2026), the marketing site recorded **2,319 visitors** and **2,654 pageviews** (~39% on the pricing page), while product activity logged **403 service-creation events** and **41 invoices** stamped in a single month.

You can learn more at [cretia.app](https://www.cretia.app/).
