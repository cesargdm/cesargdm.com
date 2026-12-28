---
title: Signa
description: Type or speak and a 3D signer signs it in Mexican or American Sign Language. An experiment for web, iOS and Android.
date: 2026-12
url: https://signa.cesargdm.com
repository:
  url: https://github.com/cesargdm/signa
tags: [expo, react-native, threejs, webgpu, mediapipe, cloudflare-workers]
---

# Signa

![Signa app icon: a hand making the ILY sign](/images/signa--icon.webp)

[Signa](https://signa.cesargdm.com) turns typed or spoken text into sign language, performed by a 3D signer in Mexican Sign Language (LSM) or American Sign Language (ASL).

No sign has been reviewed by Deaf signers yet. It is experimental and does not replace a human interpreter.

![The Signa signer making the ASL sign for “thanks”](/images/signa--asl.webp)

## What it does

- Over 1,500 base signs in LSM and over 2,400 in ASL, plus the alphabet and numbers. Anything else is fingerspelled.
- Speech to sign, with the system recognizer on iOS and Android and the Web Speech API in browsers.
- Sign to text: it reads fingerspelling and some words from the camera, and can say them aloud. The video is processed on your device.
- Signing works offline, on the web after the first visit.

It does not do facial expression or sign language grammar yet: text is signed word by word.

## Signs are data

Each sign is a handshape, where the palm and fingers face, a place on the body and a movement, transcribed from cited dictionaries and datasets. The signer is rendered with three.js on WebGPU, falling back to WebGL 2.

One Expo app covers the web, iOS and Android. The [code and sources](https://github.com/cesargdm/signa) are public under a noncommercial license.
