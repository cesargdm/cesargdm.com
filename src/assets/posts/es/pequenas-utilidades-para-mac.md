---
title: Dos pequeñas utilidades de Mac que instalo en cada máquina
date: 2024-09-12
extract: KeyboardCleanTool y Amphetamine hacen una sola tarea pequeña cada una, no estorban y resuelven molestias que macOS sigue sin atender.
technical: true
translationKey: tiny-mac-utilities
---

# Dos pequeñas utilidades de Mac que instalo en cada máquina

La mayoría de las listas de configuración de macOS cubren las mismas piezas grandes: gestor de paquetes, terminal, lanzador, editor. Una vez que eso está listo, lo que en silencio hace más agradable usar una Mac suelen ser utilidades diminutas que cumplen un solo propósito y nunca te piden crear una cuenta.

Hay dos que me han acompañado entre máquinas durante años: **KeyboardCleanTool** y **Amphetamine**.

## KeyboardCleanTool

Si alguna vez intentaste limpiar polvo o salpicaduras de café del teclado de una MacBook encendida, ya sabes lo que pasa: abres tres aplicaciones, envías medio mensaje en Slack y de alguna forma activas VoiceOver. Apagar la computadora solo para pasar un paño tarda más que la limpieza misma — y en las MacBook modernas, presionar casi cualquier tecla la vuelve a encender de todos modos.

[KeyboardCleanTool](https://folivora.ai/keyboardcleantool) es una utilidad gratuita de una sola ventana hecha por el creador de BetterTouchTool. Hace una sola cosa: bloquea todas las pulsaciones del teclado hasta que haces clic en el botón para desbloquearlo.

![Ventana de KeyboardCleanTool con el modo de limpieza activo](/images/keyboardcleantool.webp)

El único ajuste que activo es **Start cleaning mode immediately after starting this app**. Con eso marcado, toda la rutina se reduce a tres pasos:

1. Abrir KeyboardCleanTool desde Raycast.
2. Limpiar el teclado sin disparar ni un solo atajo.
3. Hacer clic en el botón de desbloqueo (o cerrar la app) y seguir trabajando.

No deja ícono en la barra de menú, no corre un daemon en segundo plano y no consume nada cuando no la necesitas.

## Amphetamine

La gestión de energía de macOS es buena para la batería, justo hasta que lanzas un build largo, subes un archivo pesado, levantas un servidor local para probar en un teléfono o compartes pantalla — y la Mac decide atenuarse o suspenderse a mitad de camino.

Puedes usar `caffeinate` desde la terminal, y para un comando puntual funciona muy bien:

```bash
caffeinate -i bun run build
```

Cuando quiero mantener la máquina despierta entre varias ventanas sin dejar una pestaña de terminal abierta solo para eso, uso [Amphetamine](https://apps.apple.com/app/amphetamine/id937984704). Vive en la barra de menú como un pequeño ícono: un clic inicia una sesión indefinida o con temporizador, y otro la termina.

Lo que la hace mejor que cambiar los Ajustes del Sistema es que es temporal por defecto — nunca se te olvida volver a activar el reposo — y puedes ligar sesiones a condiciones concretas:

- Mantener la Mac despierta mientras cierta app (como un emulador, un grabador de pantalla o un laminador 3D) esté abierta.
- Mantenerla despierta cuando esté conectada a corriente y a un monitor externo.
- Terminar la sesión automáticamente si la batería baja de cierto porcentaje.

## Las herramientas pequeñas envejecen bien

Ninguna de estas dos apps intenta ser una suite completa. Resuelven dos fricciones menores y repetitivas sin ceremonia, y justo porque su alcance es tan acotado, se comportan exactamente igual años después.
