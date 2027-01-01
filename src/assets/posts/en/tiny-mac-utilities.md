---
title: Two tiny Mac utilities I install on every machine
date: 2024-09-12
extract: KeyboardCleanTool and Amphetamine do one small job each, stay out of the way, and solve annoyances macOS still leaves alone.
technical: true
translationKey: tiny-mac-utilities
---

# Two tiny Mac utilities I install on every machine

Most macOS setup lists cover the same big pieces — package manager, terminal, launcher, editor. Once those are in place, the things that quietly make a Mac nicer to live with are usually tiny utilities that do one specific job and never ask for an account.

Two have followed me across machines for years: **KeyboardCleanTool** and **Amphetamine**.

## KeyboardCleanTool

If you have ever tried to wipe dust or coffee splashes off a MacBook keyboard while the laptop is on, you already know what happens: you open three apps, send half a message in Slack, and somehow toggle VoiceOver. Turning the machine off just to clean the keys takes longer than the cleaning itself — and on modern MacBooks, pressing almost any key wakes the laptop right back up anyway.

[KeyboardCleanTool](https://folivora.ai/keyboardcleantool) is a free, single-window utility from the maker of BetterTouchTool. It does one thing: it intercepts every key press until you click the button to unlock it.

![KeyboardCleanTool window with cleaning mode active](/images/keyboardcleantool.webp)

The only setting I turn on is **Start cleaning mode immediately after starting this app**. With that checked, the whole routine becomes:

1. Open KeyboardCleanTool from Raycast.
2. Wipe the keyboard and trackpad edge without hitting a single shortcut.
3. Click the unlock button (or quit the app) and keep working.

There is no menu bar icon, no background daemon, and nothing running when you do not need it.

## Amphetamine

macOS power management is good for battery life, right up until you start a long build, upload a large archive, run a local server for a mobile device, or share your screen on a call — and the display dims or the Mac goes to sleep mid-task.

You can run `caffeinate` in a terminal, and for a quick one-off command that works fine:

```bash
caffeinate -i bun run build
```

When I want to keep the machine awake across multiple windows without keeping a dedicated terminal tab open, I reach for [Amphetamine](https://apps.apple.com/app/amphetamine/id937984704). It sits in the menu bar as a single pill icon: one click starts an indefinite or timed session, and another ends it.

What makes it more useful than changing System Settings is that it is temporary by default — you never forget to turn sleep back on — and you can tie sessions to triggers:

- Keep awake while a specific app (like an emulator, a screen recorder, or a 3D slicer) is running.
- Keep awake while connected to power and an external display.
- End the session automatically when battery drops below a threshold.

## Small tools age well

Neither of these apps tries to be a suite. They solve two minor, recurring friction points with zero ceremony, and because their scope is so narrow, they behave the exact same way years later.
