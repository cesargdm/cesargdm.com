---
title: Miracalle
description: Civic platform for reporting urban-service issues and comparing neighborhoods in Mexico — 91 urban areas backed by INEGI ENSU, Locatel, and municipal data.
date: 2026-12
url: https://miracalle.mx
tags: [civic-tech, sqlite, python, expo, react-native]
---

# Miracalle

[Miracalle](https://miracalle.mx) (_Tu calle cuenta_) is a civic platform for reporting what happens on your street and comparing what daily life is actually like across neighborhoods in Mexico. It answers two everyday questions from the same evidence base: whether a pothole, water outage, or broken streetlight has already been reported and resolved, and how two neighborhoods actually compare on sidewalks, water, and public services before you decide where to live.

The web platform is live across **91 urban areas** in Mexico, with an iOS companion app on the [App Store](https://apps.apple.com/mx/app/id6847357785).

## Public data with provenance

Rather than launching with an empty map, Miracalle ships with an auditable catalog of public urban data where every figure records its source, coverage, and limits:

- **910 INEGI ENSU service estimates** across **91 Mexican urban areas** (September 2026), including confidence intervals and precision levels.
- **675,613 Mexico City Locatel public service requests** spanning eight categories between June 2019 and December 2022, including **67,385 pothole reports**.
- **66 Toluca paving works** from fiscal year 2024 ($207.5M MXN paid), structured as a verifiable baseline for on-the-ground neighborhood walks.

## Built for accountability and local search

Every public case tracks its full timeline: photo or video evidence, municipal destination and response, and whether someone returned to verify the fix. Sensitive or personal material is separated into a restricted review queue so community moderation only touches safe records. Public case pages are designed to be read and shared on the web without installing the app, competing directly in local search alongside news reports.

Under the hood, the repository is structured as a Bun monorepo (`apps/api`, `apps/web`, `apps/mobile`, `apps/ingest`, plus shared `contracts` and `data` packages) with Python ingestion pipelines and SQLite schemas that separate case publication from structured urban observations.
