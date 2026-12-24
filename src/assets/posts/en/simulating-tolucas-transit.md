---
title: I simulated all of Toluca Valley's transit
date: 2026-12-23
extract: A million trips a day, 622 bus routes and a new network of 94 electric lines. What gets better, what gets worse, and why I would start with ten.
technical: true
translationKey: toluca-transit-simulation
---

# I simulated all of Toluca Valley's transit

The Toluca Valley, west of Mexico City, has 622 bus routes run by 31 companies. On one stretch next to the bus terminal, 245 of them share the same street. There is no public count of how many buses are running, where they stop or when they come.

I wanted to know whether a different network would work better, with numbers instead of opinions. The result is [Matla](https://transportedetoluca.cesargdm.com) (in Spanish), a citizen proposal with 94 electric lines, one card and a 13-peso fare that includes transfers. It is not an official project.

![Night map of the Toluca Valley with today's 622 bus routes crowding toward downtown](/images/matla--hoy.webp)

## Where the trips come from

There is no recent public survey of where people in the Valley travel, so I rebuilt it:

- The **2020 Census** says how many people live in each area, how they get to work or school and how long it takes.
- **DENUE**, INEGI's business directory, says where the jobs, schools, markets and hospitals are.
- **OpenStreetMap** provides the streets.
- The **official route traces** say where today's buses go.

With that I simulate all seven days of the week. A Tuesday has 1,061,761 trips. Each person walks, waits, boards if there is room and transfers if it pays off. The same people run through both networks.

## What changes

- The average trip costs 13 pesos instead of 19.81. Across all riders that is about **2.4 billion pesos a year**.
- About 3,000 buses are enough at peak. It isn't clear how many run today: operators [report 2,400](https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios) and I estimate between 4,800 and 7,200.
- Waiting drops from 9.2 to 7.1 minutes.
- People who don't fit on the first bus go from 6.8% to 3.3%.

## What doesn't change, or gets worse

The door-to-door trip drops from 52 to 50.6 minutes. That's it. People also transfer more, walk about two extra minutes at peak, and fewer of them have a stop within 500 meters.

The network isn't magic. Its advantage is making the same trips with far less money and diesel.

Once you count how much people dislike walking and transferring, the trip feels about 1% worse than today. [The methodology](https://transportedetoluca.cesargdm.com/metodologia/) (in Spanish) has the formulas, that test, the literature and my assumptions. [The code](https://github.com/cesargdm/cesargdm.com/tree/main/apps/matla) is public too.

## The buses were stopping on bridges

In the first version I placed stops by distance along each line. Then I asked something I should have asked earlier: can a bus actually stop there?

Often it couldn't. Out of 8,164 positions, 297 were on bridges, ramps or expressways with no pedestrian access. And local stops were 425 meters apart, when the [Mexican standard](https://www.dof.gob.mx/nota_detalle.php?codigo=5723137) asks for 300 or less. I placed them all again and published the result.

That was wrong too. I asked two other AI models to audit the stops, checked what they found against the map, and they were right about the important parts:

- On some trunk lines, the two directions ran on different streets.
- Each line placed its own stops, sometimes a few meters from another line's.
- A single stop was getting 163 buses an hour.
- I had said the stretches without stops were empty highway. Most of them were inside the city.

I redid the trunk lines and every stop, and reran the simulation. There are now 4,961 stops, and 2,212 of them serve two or more lines. Local stops are 280 meters apart, almost the same as Guadalajara. There are still 101 stretches that are too long, mostly because they cross an expressway or a bridge. And what's left is something no map has: measuring each sidewalk.

The fix cost money on paper. The full network went from 65 to 68 billion pesos, and the number of lines that pay for themselves together fell from 36 to 22.

## The train already does the hard part

El Insurgente, the interurban train, reaches Mexico City's Observatorio station and carries about [51,000 people a day](https://elvalle.com.mx/2026/11/17/enfrentan-usuarios-de-el-insurgente-15-dias-sin-escaleras-electricas/), but it has only four stations in the Valley. The missing piece is getting to them. In Matla the train is the express, and a trunk line follows the same axis with stops roughly every 445 meters.

This isn't perfect either: Zinacantepec depends on a single line, and in Metepec the number of people who reach the station within half an hour barely grows. Those are the first things I would adjust.

## Why I would start with ten lines

Building the whole network costs about 68 billion pesos and returns 61 cents per peso. The outlying lines make sense as a public service, not as a business.

The ten most efficient lines, on the other hand, cost 4.6 billion and return 1.16 per peso. With 22 lines it still breaks even, at 1.01. So the plan is a ten-line pilot, with targets published before it starts and permission to stop if they aren't met.

## Change it yourself

The full simulation runs offline. For the site I built a lighter version that reassigns the million trips in your browser in under a second. In [the lab](https://transportedetoluca.cesargdm.com/laboratorio/) you can remove the bus lanes, add traffic or close a line and see what happens.

![The Matla lab, with traffic, frequency and lane controls over a map of the Valley](/images/matla--laboratorio.webp)

## What I still don't know

- How many buses run today. If it's the 2,400 operators report, Matla wouldn't shrink the fleet and would save half the diesel I calculate.
- How many trips to Mexico City would load these lines. I didn't simulate them.
- Whether today's operators would agree. Nothing starts without them.

The first two get answered by counting on the street. The third, by sitting down with the operators. If you work on this, or ride the bus every day and see something wrong, [write to me](/en/contact). [The Matla site](https://transportedetoluca.cesargdm.com/plan/#descargas) has everything to download, in Spanish, with versions for government, companies and riders.
