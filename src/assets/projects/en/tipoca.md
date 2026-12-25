---
title: Tipoca
description: A voice-first dream journal and memory log — Expo + Skia on mobile, a Cloudflare Workers batch AI pipeline in D1 and R2, and weekly pattern summaries.
date: 2026-12
url: https://www.tipoca.app
highlight:
  logoUrl: /images/tipoca--icon.webp
  color: '#53427E'
tags: [expo, react-native, cloudflare-workers, trpc, d1, r2]
---

# Tipoca

![Tipoca’s recording screen, a transcribed dream and the journal](/images/tipoca--screenshot_app.webp)

[Tipoca](https://www.tipoca.app) is a voice-first dream journal and memory log. Instead of typing half-asleep, you record a voice note the moment you wake up and let a background pipeline transcribe it, extract people, places, and emotions, and surface recurring patterns over time. It is available on the [App Store](https://apps.apple.com/app/id6759012121) and [Google Play](https://play.google.com/store/apps/details?id=app.tipoca.android).

## One monorepo, three surfaces

Tipoca is a Bun workspaces monorepo with three apps:

- **Mobile App** — Built with Expo, Expo Router, React Native, and a Skia shader that makes the welcome whale swim. Uses `react-native-unistyles` for styling, Zustand and TanStack Query for state, MMKV for local storage, RevenueCat for subscriptions, and Lingui for English and Spanish.
- **Workers API** — A single Hono + tRPC Cloudflare Worker backed by D1, R2 (`AUDIO_BUCKET`), KV, and Workers AI. Binary audio upload and download deliberately bypass tRPC through plain authenticated Hono routes, while structured queries and mutations share end-to-end types via a types-only export to the mobile app.
- **Website** — Astro and Vanilla Extract on Cloudflare Workers, with a dream dictionary and journal guides in English and Spanish.

## A cron-driven batch AI pipeline

Rather than making the user wait on synchronous AI calls right after waking up, every dream moves through a `processing_status` state machine in D1 driven by five Cloudflare Cron Triggers:

- **Every 15 minutes** — Transcribes new audio recordings from R2 with Whisper on Workers AI and retries failed jobs.
- **Every 5 minutes** — Submits pending transcripts to OpenAI's batch API for structured summary, emotion, and entity extraction.
- **Every 10 minutes** — Polls completed batches and writes parsed results back to D1.
- **Weekly & daily** — Generates Monday pattern summaries across the week's entries and sends morning reminder pushes.

Batching keeps per-dream AI costs low while making the app feel instant: you record, lock your phone, and read the structured entry later.
