---
title: Matla
description: Citizen transit proposal for the Toluca Valley in Mexico, with 109 electric bus lines tested in a simulation of a million trips a day.
date: 2026-12
url: https://transportedetoluca.cesargdm.com
tags: [civic-tech, simulation, python, typescript, maplibre, threejs]
---

# Matla

[Matla](https://transportedetoluca.cesargdm.com) is a proposal to rebuild public transit in the Toluca Valley, Mexico: 109 electric lines across 16 municipalities, one card and a 13-peso fare that includes transfers. It is a citizen project, not an official one. The site is in Spanish.

![Map of Matla's 109 lines, with the five trunk lines in color](/images/matla--red.webp)

## A simulation, not a drawing

Trips are rebuilt from INEGI's 2020 Census and business directory, OpenStreetMap streets and the official route traces. A Tuesday has 1.16 million trips, and the same people travel through both today's network and the proposed one.

- Average spending per trip drops from 15.95 to 13 pesos, with a subsidy.
- Peak hour needs about 2,600 buses. Nobody has counted today's fleet: operators [report 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) and the simulation estimates 3,300 to 4,700.
- Travel time barely changes and people transfer more. If today's buses come every 10 minutes, the current network is already faster.
- No stage pays for itself: the pilot returns 0.38 per peso and the full network 0.56. That's why the plan starts by counting riders and unifying payment on today's routes.

## What's in it

- [A lab](https://transportedetoluca.cesargdm.com/laboratorio/) that simulates the network again in the browser, in a Web Worker, every time you move a control.
- [The economic case](https://transportedetoluca.cesargdm.com/caso/), with costs, savings and sensitivity.
- [The design](https://transportedetoluca.cesargdm.com/diseno/) of streets, stations, buses and card.
- [A sample app](https://transportedetoluca.cesargdm.com/app/) that plans routes with the network's data.
- [The plan](https://transportedetoluca.cesargdm.com/plan/), which counts, unifies payment and then tests ten lines, with targets to continue or stop.
- [The methodology](https://transportedetoluca.cesargdm.com/metodologia/) and [the code](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) to repeat the simulation.

![The Matla lab, with traffic, frequency and lane controls over a map of the Valley](/images/matla--laboratorio.webp)

The full story is on [the blog](/en/blog/simulating-tolucas-transit).
