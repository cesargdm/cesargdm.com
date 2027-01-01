---
title: Ghostty con edición de texto natural de macOS
date: 2025-03-18
extract: Una configuración de siete líneas para Ghostty con SF Mono y los atajos de Option y Command para borrar palabras y líneas como en el resto de macOS.
technical: true
translationKey: ghostty-macos-text-editing
---

# Ghostty con edición de texto natural de macOS

Cuando salió [Ghostty](https://ghostty.org), lo que más me llamó la atención no fueron los temas ni los paneles divididos, sino tener una terminal nativa y rápida en macOS con buenos valores por defecto. Se instala con Homebrew y puedes empezar a usarla sin escribir cien líneas de configuración:

```bash
brew install --cask ghostty
```

Lo único que extrañé al instante al dejar iTerm2 fue su preset de **Natural Text Editing**. En cualquier otro lugar de macOS —en el editor, en el navegador o en un chat— `⌥⌫` borra la palabra anterior, `⌥⌦` borra la siguiente y `⌘⌦` limpia hasta el final de la línea. En una terminal por defecto esos atajos o imprimen caracteres raros o no hacen nada, y pelear contra la memoria muscular cada vez que te equivocas en una bandera cansa rápido.

## Todo mi `~/.config/ghostty/config`

Ghostty lee un archivo plano de clave-valor en `~/.config/ghostty/config`. El mío tiene siete líneas:

```ini
font-family = SF Mono

# Natural text editing (macOS-style)
keybind = alt+backspace=text:\x17
keybind = shift+backspace=text:\x1b[3~
keybind = alt+delete=esc:d
keybind = super+delete=text:\x0b
```

![Ghostty mostrando su configuración de siete líneas y una validación exitosa](/images/ghostty-config.webp)

### Qué envía cada atajo

En lugar de enseñarle secuencias raras al shell, cada línea traduce un atajo de macOS a la secuencia estándar de readline / zle que el shell ya entiende:

- `alt+backspace=text:\x17` — envía `Ctrl+W` (`0x17`) para borrar la palabra anterior al cursor.
- `shift+backspace=text:\x1b[3~` — envía borrado hacia adelante (`ESC [ 3 ~`), muy práctico en el teclado de una MacBook donde no hay tecla `Del` sin mantener `fn`.
- `alt+delete=esc:d` — envía `Alt+D` para borrar la palabra siguiente al cursor.
- `super+delete=text:\x0b` — envía `Ctrl+K` (`0x0b`) para borrar desde el cursor hasta el final de la línea.

Sumado a lo que Ghostty ya maneja de serie con `⌘⌫` (limpiar línea) y `⌥←` / `⌥→` (saltar por palabra), editar un comando largo de `curl` o `git` se siente igual que editar texto en cualquier otra app de la Mac.

## Validar cambios

Ghostty incluye una acción de CLI para revisar el archivo sin reiniciar la terminal:

```bash
ghostty +validate-config
```

Si termina sin errores, basta presionar `⌘⇧,` dentro de Ghostty para recargar la configuración en vivo. Mantener el archivo así de corto hace que realmente recuerde para qué sirve cada línea cuando configuro otra máquina.
