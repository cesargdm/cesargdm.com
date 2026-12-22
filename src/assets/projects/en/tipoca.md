---
title: Tipoca
description: A voice-first dream journal and memory log — Expo + Skia on mobile, a Cloudflare Workers batch AI pipeline in D1 and R2, and weekly pattern summaries.
date: 2026-12
url: https://www.tipoca.app
tags: [expo, react-native, cloudflare-workers, trpc, d1, r2]
---

# Tipoca

[Tipoca](https://www.tipoca.app) is a voice-first dream journal and memory log. Instead of typing half-asleep, you record a voice note the moment you wake up and let a background pipeline transcribe it, extract people, places, and emotions, and surface recurring patterns over time. It is live on the web and [Google Play](https://play.google.com/store/apps/details?id=app.tipoca.android), with the iOS release in App Store review.

## One monorepo, three surfaces

Tipoca is a Bun workspaces monorepo with three apps:

- **Mobile App** — Built with Expo, Expo Router, React Native, and Skia for its obsidian palette and animated aurora/cloud visuals. Uses `react-native-unistyles` for styling, Zustand and TanStack Query for state, MMKV for local storage, RevenueCat for subscriptions, and Lingui for English and Spanish.
- **Workers API** — A single Hono + tRPC Cloudflare Worker backed by D1, R2 (`AUDIO_BUCKET`), KV, and Workers AI. Binary audio upload and download deliberately bypass tRPC through plain authenticated Hono routes, while structured queries and mutations share end-to-end types via a types-only export to the mobile app.
- **Website** — Marketing site built with React Router 7 (SSR on Cloudflare Workers) and Vanilla Extract, with locale-prefixed routes for English and Spanish.

## A cron-driven batch AI pipeline

Rather than making the user wait on synchronous AI calls right after waking up, every dream moves through a `processing_status` state machine in D1 driven by five Cloudflare Cron Triggers:

- **Every 15 minutes** — Transcribes new audio recordings from R2 and retries failed jobs.
- **Every 2 hours** — Submits pending transcripts to OpenAI's batch API for structured summary, emotion, and entity extraction.
- **Every 30 minutes** — Polls completed batches and writes parsed results back to D1.
- **Weekly & daily** — Generates Monday pattern summaries across the week's entries and sends morning reminder pushes.

Batching keeps per-dream AI costs low while making the app feel instant: you record, lock your phone, and read the structured entry later.
