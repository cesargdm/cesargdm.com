---
title: Reemplazando Postman y Charles con Bruno y Proxyman
date: 2025-10-14
extract: Llevar las colecciones de API a archivos de texto plano en git con Bruno, e inspeccionar tráfico móvil y web de forma nativa en macOS con Proxyman.
technical: true
translationKey: bruno-and-proxyman
---

# Reemplazando Postman y Charles con Bruno y Proxyman

Durante años, probar endpoints e inspeccionar tráfico HTTP en una Mac significaba instalar dos clásicos: Postman para las peticiones y Charles Proxy para interceptar tráfico. Ambos siguen funcionando, pero Postman empujó cada vez más hacia cuentas obligatorias y espacios sincronizados en la nube, y Charles siempre se sintió como una app de Java tratando de pasar por una app de Mac.

Reemplacé ambos por **Bruno** y **Proxyman**, y la combinación es más rápida, menos ruidosa y encaja mejor con la forma en la que ya uso git.

## Bruno: colecciones de API en texto plano

[Bruno](https://www.usebruno.com) es un cliente de API offline-first que guarda cada petición como un archivo `.bru` legible dentro de una carpeta normal en disco. No hay cuentas ni formatos cerrados en la nube: abres un directorio y Bruno lee los archivos que hay ahí.

Una petición sencilla se ve así:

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

Como cada endpoint es su propio archivo de texto pequeño, dos cosas mejoran de inmediato:

- **Las colecciones viven en git.** Puedes mantener una carpeta `bruno/` junto al código del backend (o en un directorio local de colecciones) y revisar los cambios de un endpoint en el mismo PR donde cambió el handler.
- **Los secretos se quedan fuera del repo.** Los archivos de entorno guardan `baseUrl` y valores por defecto, mientras que los tokens van en variables secretas de Bruno o en un `.env` ignorado por git.

Cuando salto entre media docena de APIs —Stripe, Strava, Railway o algún servicio interno—, abrir una colección es instantáneo, y buscar en todas mis peticiones guardadas es simplemente correr `rg` en la terminal.

## Proxyman: depuración HTTP/HTTPS nativa

Probar las peticiones que lanzas a mano es solo la mitad del trabajo. Cuando una app de React Native o un SDK de terceros falla, necesitas ver qué está saliendo realmente por la red.

[Proxyman](https://proxyman.io) es un proxy nativo de macOS para depurar HTTP/HTTPS. Frente a Charles, la diferencia más grande está en la fricción inicial:

- **Configuración en un clic para simuladores y emuladores.** Instalar y confiar el certificado SSL local en el simulador de iOS o en el emulador de Android toma un clic en el menú, en vez de arrastrar archivos `.pem` manualmente a Ajustes.
- **Filtros claros.** Fijar un solo dominio o proceso saca del listado todo el ruido de telemetría en segundo plano de macOS.
- **Map Local y Breakpoints.** Cuando quiero probar cómo responde una pantalla ante un estado vacío, un error 500 o un payload distinto, mapeo ese endpoint a un JSON local en Proxyman en lugar de meter respuestas temporales en el backend.

## Separar bien cada herramienta

Uso **Bruno** cuando quiero construir o repetir peticiones a propósito, y **Proxyman** cuando necesito observar o interceptar tráfico desde un navegador, un simulador o un teléfono físico. Ambos son locales, abren rápido y no estorban cuando solo los necesitas cinco minutos.
