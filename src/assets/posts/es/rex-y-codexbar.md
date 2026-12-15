---
title: 'Rex y CodexBar: una terminal pensada para agentes de código'
date: 2026-12-08
extract: Configurar Rex en Lua para prompts multilínea y atajos de edición de macOS, y seguir el consumo de Codex, Claude y Cursor desde la barra de menú con CodexBar.
technical: true
translationKey: rex-and-codexbar
---

# Rex y CodexBar: una terminal pensada para agentes de código

Pasar buena parte del día corriendo agentes de código en la terminal cambia lo que notas de tu entorno. Dos molestias pequeñas aparecen casi de inmediato: presionar `Shift+Enter` para escribir un prompt multilínea termina enviando el mensaje a medias, y alternar entre proveedores hace que no sepas qué tan cerca estás de un límite de uso hasta que una sesión se detiene a mitad de un refactor.

Dos herramientas poco comunes en macOS me resolvieron ambas cosas: **Rex** y **CodexBar**.

## Rex: atajos en Lua para pestañas y CLIs de agentes

Rex es un multiplexor de terminal que se configura con un archivo Lua en `~/.config/rex/init.lua`. Igual que en mi [configuración de Ghostty](/es/blog/ghostty-edicion-de-texto-macos), mantengo el archivo mínimo — ocho líneas que arreglan justo las teclas que presiono cientos de veces al día:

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

La primera línea se paga sola cada hora:

- `shift+enter` → `ctrl+j` inserta un salto de línea real en TUIs y CLIs de agentes en lugar de mandar `Return` y disparar un prompt incompleto.
- `shift+cmd+left` y `shift+cmd+right` reordenan pestañas al vuelo, muy útil cuando llevas una pestaña por worktree o sesión y quieres agrupar las activas.
- Las últimas cinco líneas traen la edición de texto natural de macOS (`⌘⌫`, `⌥⌫`, `⌘←`, `⌘→` y `delete` hacia adelante) a cualquier panel, traduciéndolas a teclas estándar de readline (`Ctrl+U`, `Ctrl+W`, `Ctrl+A`, `Ctrl+E`, `Ctrl+D`).

Como el mapeo ocurre en la capa de la terminal, cada shell, REPL o CLI dentro de Rex hereda los mismos atajos automáticamente.

## CodexBar: visibilidad de cuotas en la barra de menú

Cuando usas más de una herramienta de código durante la semana —en mi caso Codex, Claude y Cursor—, cada proveedor mide sus límites en una ventana distinta y esconde el medidor dentro de otro panel o dashboard.

CodexBar vive en la barra de menú de macOS y consulta únicamente los proveedores que activas en `~/.config/codexbar/config.json`:

```json
{
	"providers": [
		{ "id": "codex", "enabled": true },
		{ "id": "claude", "enabled": true, "source": "oauth" },
		{ "id": "cursor", "enabled": true }
	]
}
```

Todo lo demás queda desactivado para que el menú se mantenga limpio. De un vistazo sé cuánto margen de sesión y semanal queda antes de arrancar una migración larga o una revisión pesada, en vez de chocar con un límite veinte minutos después de empezar una rama.

## Por qué se quedan en mi flujo

Ninguna intenta reinventar cómo trabajo. Rex mantiene intacta la memoria muscular del teclado entre shells y agentes; CodexBar saca a la superficie un dato que de otro modo solo notas cuando ya te frenó. Ambas desaparecen en segundo plano hasta el segundo exacto en que las necesitas.
