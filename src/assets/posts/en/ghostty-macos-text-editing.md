---
title: Ghostty with macOS natural text editing
date: 2025-03-18
extract: A seven-line Ghostty config that sets SF Mono and restores Option/Command word and line deletion so the terminal behaves like the rest of macOS.
technical: true
translationKey: ghostty-macos-text-editing
---

# Ghostty with macOS natural text editing

When [Ghostty](https://ghostty.org) landed, the main draw for me was not themes or splits — it was a fast, native macOS terminal with sensible defaults out of the box. You can install it with Homebrew and start using it without writing a hundred-line config file:

```bash
brew install --cask ghostty
```

The one thing I missed immediately after switching from iTerm2 was its **Natural Text Editing** preset. Everywhere else on macOS — in an editor, a browser, or a chat box — `⌥⌫` deletes the previous word, `⌥⌦` deletes the next word, and `⌘⌦` clears to the end of the line. In a default terminal, those chords either print garbage characters or do nothing at all, and fighting muscle memory on every mistyped flag gets old fast.

## My entire `~/.config/ghostty/config`

Ghostty reads a plain key-value file at `~/.config/ghostty/config`. Mine is seven lines long:

```ini
font-family = SF Mono

# Natural text editing (macOS-style)
keybind = alt+backspace=text:\x17
keybind = shift+backspace=text:\x1b[3~
keybind = alt+delete=esc:d
keybind = super+delete=text:\x0b
```

![Ghostty showing its seven-line config and a passing validation check](/images/ghostty-config.webp)

### What each binding sends

Instead of trying to teach the shell custom escape codes, each keybind translates a macOS shortcut into the standard readline / zle control sequence the shell already understands:

- `alt+backspace=text:\x17` — sends `Ctrl+W` (`0x17`), deleting the word before the cursor.
- `shift+backspace=text:\x1b[3~` — sends forward delete (`ESC [ 3 ~`), handy on a MacBook keyboard where there is no dedicated forward-delete key without holding `fn`.
- `alt+delete=esc:d` — sends `Alt+D`, deleting the word ahead of the cursor.
- `super+delete=text:\x0b` — sends `Ctrl+K` (`0x0b`), killing everything from the cursor to the end of the line.

Combined with Ghostty's built-in `⌘⌫` (clear line) and `⌥←` / `⌥→` (jump by word), editing a long `curl` or `git` command feels identical to editing text anywhere else on the Mac.

## Validating changes

Ghostty ships a CLI action to check the config without restarting anything:

```bash
ghostty +validate-config
```

If it prints nothing and exits zero, the file is valid; hit `⌘⇧,` in Ghostty to reload it live. Keeping the file this small means I actually remember what every line does when I set up the next machine.
