---
title: 'Rex and CodexBar: a terminal setup for AI coding agents'
date: 2026-12-08
extract: Configuring Rex in Lua for multi-line agent prompts and macOS editing shortcuts, plus tracking Codex, Claude, and Cursor usage from the menu bar with CodexBar.
technical: true
translationKey: rex-and-codexbar
---

# Rex and CodexBar: a terminal setup for AI coding agents

Spending most of the day running coding agents in the terminal changes what you notice about your setup. Two small annoyances show up almost immediately: hitting `Shift+Enter` to write a multi-line prompt submits the message half the time, and switching between providers means you have no idea how close you are to a rate limit until a session stalls mid-refactor.

Two uncommon macOS tools solved both for me: **Rex** and **CodexBar**.

## Rex: Lua keybinds for tabs and agent CLIs

Rex is a terminal multiplexer configured with a plain Lua file at `~/.config/rex/init.lua`. Just like my [Ghostty setup](/en/blog/ghostty-macos-text-editing), I keep the config tiny — eight lines that fix the exact keys I hit hundreds of times a day:

```lua
-- ~/.config/rex/init.lua
rex.bind("shift+enter", "pane.send_key", { key = "ctrl+j" })
rex.bind("shift+cmd+left", "client.tab.move", { direction = "backward" })
rex.bind("shift+cmd+right", "client.tab.move", { direction = "forward" })
rex.bind("cmd+backspace", "pane.send_key", { key = "ctrl+u" })
rex.bind("alt+backspace", "pane.send_key", { key = "ctrl+w" })
rex.bind("cmd+left", "pane.send_key", { key = "ctrl+a" })
rex.bind("cmd+right", "pane.send_key", { key = "ctrl+e" })
rex.bind("delete", "pane.send_key", { key = "ctrl+d" })
```

The first line is the one that pays for itself every hour:

- `shift+enter` → `ctrl+j` inserts a literal newline in terminal TUIs and agent CLIs instead of sending `Return` and firing off an unfinished prompt.
- `shift+cmd+left` and `shift+cmd+right` reorder tabs directly, which matters when you keep one tab per worktree or agent session and want the active ones grouped together.
- The last five lines bring macOS natural text editing (`⌘⌫`, `⌥⌫`, `⌘←`, `⌘→`, and forward `delete`) into every pane by translating them to standard readline control keys (`Ctrl+U`, `Ctrl+W`, `Ctrl+A`, `Ctrl+E`, `Ctrl+D`).

Because the mapping happens at the terminal layer, every shell, REPL, and CLI inside Rex gets the same shortcuts automatically.

## CodexBar: quota visibility in the menu bar

When you use more than one coding tool during the week — in my case Codex, Claude, and Cursor — every provider tracks limits on its own rolling window and hides the meter inside a different dashboard or settings pane.

CodexBar sits in the macOS menu bar and polls only the providers you turn on in `~/.config/codexbar/config.json`:

```json
{
	"providers": [
		{ "id": "codex", "enabled": true },
		{ "id": "claude", "enabled": true, "source": "oauth" },
		{ "id": "cursor", "enabled": true }
	]
}
```

Everything else stays disabled so the dropdown stays clean. At a glance I can see remaining session and weekly headroom before kicking off a long migration or review pass, instead of discovering a quota wall twenty minutes into a branch.

## Why these two stick

Neither tool tries to reinvent the workflow. Rex keeps keyboard muscle memory intact across shells and agent TUIs; CodexBar surfaces a piece of state you otherwise only notice when it breaks. Both disappear into the background until the exact second you need them.
