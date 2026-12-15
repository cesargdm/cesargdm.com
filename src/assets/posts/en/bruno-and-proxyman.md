---
title: Replacing Postman and Charles with Bruno and Proxyman
date: 2025-10-14
extract: Moving API collections into plain-text git files with Bruno, and inspecting mobile and web traffic natively on macOS with Proxyman.
technical: true
translationKey: bruno-and-proxyman
---

# Replacing Postman and Charles with Bruno and Proxyman

For years, inspecting HTTP traffic and testing endpoints on a Mac meant installing two heavyweights: Postman for requests and Charles Proxy for sniffing traffic. Both still work, but Postman pushed harder into mandatory accounts and cloud-synced workspaces, and Charles always felt like a Java app pretending to be a Mac app.

I replaced both with **Bruno** and **Proxyman**, and the combination is faster, quieter, and fits how I already use git.

## Bruno: API collections as plain text

[Bruno](https://www.usebruno.com) is an offline-first API client that stores every request as a readable `.bru` file in a normal folder on disk. There is no account to sign into and no proprietary cloud format — you open a directory, and Bruno reads the files inside it.

A single request looks like this:

```text
meta {
  name: List Posts
  type: http
  seq: 1
}

get {
  url: {{baseUrl}}/api/posts
  body: none
  auth: bearer
}

auth:bearer {
  token: {{apiToken}}
}

headers {
  Accept: application/json
}

assert {
  res.status: eq 200
}
```

Because each endpoint is its own small text file, two things immediately get better:

- **Collections live in git.** You can keep a `bruno/` folder right next to your backend code (or in a dedicated local collections folder) and review endpoint changes in the same PR that changed the handler.
- **Secrets stay out of the repo.** Environment files hold `baseUrl` and non-sensitive defaults, while tokens go into Bruno's secret variables or `.env` files that stay gitignored.

When I am bouncing between half a dozen APIs — Stripe, Strava, Railway, or an internal service — opening a collection is instant, and grepping across all my saved requests is just `rg` in the terminal.

## Proxyman: native HTTP/HTTPS debugging

Testing endpoints you call yourself is only half the story. When a React Native app or a third-party SDK misbehaves, you need to see what is actually leaving the device over the wire.

[Proxyman](https://proxyman.io) is a native macOS HTTP/HTTPS debugging proxy. Compared to Charles, the biggest quality-of-life jump is setup friction:

- **One-click Simulator and Emulator setup.** Installing and trusting the local SSL certificate on an iOS Simulator or Android Emulator takes a menu click instead of manually dragging `.pem` files into Settings.
- **Readable filtering.** Pinning a single domain or app process keeps noisy background macOS telemetry out of the request list.
- **Map Local and Breakpoints.** When I want to test how a UI handles an empty state, a 500 error, or a slightly different payload, I map that single endpoint to a local JSON file in Proxyman instead of hacking temporary responses into the backend.

## Keeping the boundary clear

I use **Bruno** when I am authoring or replaying requests intentionally, and **Proxyman** when I need to observe or intercept traffic from a browser, simulator, or physical phone. Both stay local, start quickly, and do not get in the way when I only need them for five minutes.
