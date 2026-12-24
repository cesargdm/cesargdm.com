---
title: Matla
description: Citizen transit proposal for the Toluca Valley in Mexico, with 94 electric bus lines tested in a simulation of a million trips a day.
date: 2026-12
url: https://transportedetoluca.cesargdm.com
tags: [civic-tech, simulation, python, typescript, maplibre, threejs]
---

# Matla

[Matla](https://transportedetoluca.cesargdm.com) is a proposal to rebuild public transit in the Toluca Valley, Mexico: 94 electric lines across 16 municipalities, one card and a 13-peso fare that includes transfers. It is a citizen project, not an official one. The site is in Spanish.

![Map of Matla's 94 lines, with the five trunk lines in color](/images/matla--red.webp)

## A simulation, not a drawing

Trips are rebuilt from INEGI's 2020 Census and business directory, OpenStreetMap streets and the official route traces. A Tuesday has 1,061,761 trips, and the same people travel through both today's network and the proposed one.

- Average spending per trip drops from 19.81 to 13 pesos.
- Peak hour needs about 3,000 buses. Nobody has counted today's fleet: operators [report 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) and the simulation estimates 4,800 to 7,200.
- Travel time barely changes and people transfer more. The site says so just as clearly.

## What's in it

- [A lab](https://transportedetoluca.cesargdm.com/laboratorio/) that simulates the network again in the browser, in a Web Worker, every time you move a control.
- [The economic case](https://transportedetoluca.cesargdm.com/caso/), with costs, savings and sensitivity.
- [The design](https://transportedetoluca.cesargdm.com/diseno/) of streets, stations, buses and card.
- [A sample app](https://transportedetoluca.cesargdm.com/app/) that plans routes with the network's data.
- [The plan](https://transportedetoluca.cesargdm.com/plan/), which starts with ten lines and targets to continue or stop.
- [The methodology](https://transportedetoluca.cesargdm.com/metodologia/) and [the code](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) to repeat the simulation.

![The Matla lab, with traffic, frequency and lane controls over a map of the Valley](/images/matla--laboratorio.webp)

The full story is on [the blog](/en/blog/simulating-tolucas-transit).
