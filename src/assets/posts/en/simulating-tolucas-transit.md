---
title: I simulated all of Toluca Valley's transit
date: 2026-12-23
extract: A million trips a day, 622 bus routes and a new network of 109 electric lines. What gets better, what gets worse, and why I would start by counting.
technical: true
translationKey: toluca-transit-simulation
---

# I simulated all of Toluca Valley's transit

The Toluca Valley, west of Mexico City, has 622 bus routes run by 31 companies. On one stretch next to the bus terminal, 245 of them share the same street. There is no public count of how many buses are running, where they stop or when they come.

I wanted to know whether a different network would work better, with numbers instead of opinions. The result is [Matla](https://transportedetoluca.cesargdm.com) (in Spanish), a citizen proposal with 109 electric lines, one card and a 13-peso fare that includes transfers. It is not an official project.

![Night map of the Toluca Valley with today's 622 bus routes crowding toward downtown](/images/matla--hoy.webp)

## Where the trips come from

There is no recent public survey of where people in the Valley travel, so I rebuilt it:

- The **2020 Census** says how many people live in each area, how they get to work or school and how long it takes.
- **DENUE**, INEGI's business directory, says where the jobs, schools, markets and hospitals are.
- **OpenStreetMap** provides the streets.
- The **official route traces** say where today's buses go.

With that I simulate all seven days of the week. A Tuesday has 1.16 million trips, about 180,000 of them made entirely on foot. Each person walks, waits, boards if there is room and transfers if it pays off. The same people run through both networks.

## The first version was wrong

I published the project saying Matla saved 2.4 billion pesos a year and that its ten most efficient lines returned 1.16 per peso. Then I had seven AI agents critique it as specialists in demand, operations, economics, streets, equity, sources and code. Twice. They found serious mistakes, and almost all of them favored my proposal:

- Matla sent extra buses where people were left behind. Today's network wasn't allowed to.
- The model ignored that every transfer today costs another fare, so it sent people along paths nobody would pay for.
- I was comparing my travel times with a Census figure that included people who work outside the Valley.
- The pilot counted lost fares as savings on routes that would keep running and costing the same.

I fixed all of it and simulated both networks again under the same rules. The conclusions changed.

## What changes

- The average trip costs 13 pesos instead of 15.95. Across all riders that is about 1.51 billion pesos a year, and 640 million of it comes just from not charging for transfers.
- About 2,600 buses are enough at peak. It isn't clear how many run today: operators [report 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) and I estimate between 3,300 and 4,700.
- Waiting drops from 6.5 to 5.5 minutes.
- People who don't fit on the first bus go from 2.0% to 1.3%.

## What doesn't change, or gets worse

The door-to-door trip drops from 35.9 to 35.5 minutes. That's almost nothing, and it depends on something nobody has measured: I assumed each of today's routes comes every 12 minutes or less. If it's every 10, today's network is already faster. On weekends it is anyway.

People also transfer twice as often. At peak, 46% of trips would take longer than today. In Tenango del Valle the average would be 7 minutes longer. I added 15 lines to reduce those losses, even though they cost more, and published the ones that remain.

Matla is cheaper for riders if someone pays the subsidy. I can't claim it's faster. [The methodology](https://transportedetoluca.cesargdm.com/metodologia/) (in Spanish) has the formulas, the tests and my assumptions. [The code](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) is public too.

## The buses were stopping on bridges

In the first version I placed stops by distance along each line. Then I asked something I should have asked earlier: can a bus actually stop there?

Often it couldn't. In the current network, 397 of 9,703 positions placed that way would land on bridges, ramps or expressways with no pedestrian access. And local stops would be 420 meters apart, when the [Mexican standard](https://www.dof.gob.mx/nota_detalle.php?codigo=5723137) asks for 300 or less. I placed them all again and published the result.

That was wrong too. I asked two other AI models to audit the stops, checked what they found against the map, and they were right about the important parts:

- On some trunk lines, the two directions ran on different streets.
- Each line placed its own stops, sometimes a few meters from another line's.
- Some stops were getting too many buses.
- I had said the stretches without stops were empty highway. Most of them were inside the city.

I redid the trunk lines and every stop, and reran the simulation. There are now 5,938 stops, and 2,621 of them serve two or more lines. Local stops are 275 meters apart, almost the same as Guadalajara. There are still 155 stretches that are too long, sometimes because they cross an expressway or a bridge, and 209 stops that would get more buses at peak than they can hold. And what's left is something no map has: measuring each sidewalk.

## The train already does the hard part

El Insurgente, the interurban train, reaches Mexico City's Observatorio station and carries about [51,000 people a day](https://elvalle.com.mx/2026/11/17/enfrentan-usuarios-de-el-insurgente-15-dias-sin-escaleras-electricas/), but it has only four stations in the Valley. The missing piece is getting to them. In Matla the train is the express, and a trunk line follows the same axis with stops roughly every 445 meters.

This isn't perfect either. Zinacantepec depends on a single line, in Metepec the number of people who reach the station within half an hour barely grows, and the Toluca Centro terminal would have 839 departures an hour that I neither designed nor budgeted. Those are the first things I would adjust.

## Why I would start by counting

Building the whole network with light bus lanes costs about 44.8 billion pesos and returns 56 cents per peso. The ten-line pilot costs 3.8 billion and returns 38 cents. The first stage, with 25 lines, returns 73. None of them pays for itself, and if only 2,400 buses run today they all look worse.

That doesn't rule out a public service, but it does change the order:

1. Count riders and buses for six months.
2. Unify payment on today's routes. In the simulation, just dropping the second fare takes the peak trip from 35.5 to 34.6 minutes. That beats Matla's time without buying a single bus. Operators would have to be compensated with those 640 million a year.
3. Only then, test ten lines, with targets published before starting and permission to stop.

I didn't expect the most useful part of the project to be the one that doesn't need my network.

## Change it yourself

The full simulation runs offline. For the site I built a lighter version that simulates a million trips again in your browser in under a second. In [the lab](https://transportedetoluca.cesargdm.com/laboratorio/) you can remove the bus lanes, add traffic or close a line and see what happens.

![The Matla lab, with traffic, frequency and lane controls over a map of the Valley](/images/matla--laboratorio.webp)

## What I still don't know

- How many buses run today and how often they come. Almost everything else depends on that.
- How many trips to Mexico City would load these lines. I didn't simulate them.
- Whether today's operators would agree. Nothing starts without them.

The first two get answered by counting on the street. The third, by sitting down with the operators. If you work on this, or ride the bus every day and see something wrong, [write to me](/en/contact). [The Matla site](https://transportedetoluca.cesargdm.com/plan/#descargas) has everything to download, in Spanish, with versions for government, companies and riders.
