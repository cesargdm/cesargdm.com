---
title: Signa
description: Escribe o habla y un intérprete en 3D lo dice en Lengua de Señas Mexicana o en la estadounidense. Un experimento para web, iOS y Android.
date: 2026-12
url: https://signa.cesargdm.com
repository:
  url: https://github.com/cesargdm/signa
tags: [expo, react-native, threejs, webgpu, mediapipe, cloudflare-workers]
---

# Signa

![Icono de Signa: una mano haciendo la seña ILY](/images/signa--icon.webp)

[Signa](https://signa.cesargdm.com) convierte texto o voz en señas, con una figura en 3D, en Lengua de Señas Mexicana (LSM) o en Lengua de Señas Americana (ASL).

Ninguna seña ha sido revisada todavía por personas sordas. Es un experimento y no sustituye a una persona intérprete.

![La figura de Signa haciendo la seña de «gracias» en LSM](/images/signa--lsm.webp)

## Qué hace

- Más de 1,500 señas base en LSM y más de 2,400 en ASL, además del alfabeto y los números. Lo demás se deletrea.
- Voz a señas, con el reconocimiento del sistema en iOS y Android y la Web Speech API en navegadores.
- Señas a texto: lee con la cámara el deletreo y algunas palabras, y puede decirlas en voz alta. El video se procesa en tu dispositivo.
- Funciona sin conexión para pasar texto a señas; en la web, después de la primera visita.

Todavía no hace expresiones faciales ni la gramática de la lengua de señas: el texto se seña palabra por palabra.

## Las señas son datos

Cada seña es una configuración de la mano, hacia dónde miran la palma y los dedos, un lugar en el cuerpo y un movimiento, transcritos de diccionarios y bases de datos citados. La figura se dibuja con three.js sobre WebGPU, o WebGL 2 si no está disponible.

Una sola app de Expo cubre web, iOS y Android. El [código y las fuentes](https://github.com/cesargdm/signa) son públicos, con una licencia no comercial.
