import {
	ALBARRADON,
	AQUEDUCT,
	CAUSEWAYS,
	ISLAND,
	LANDMARKS,
	TOWNS,
} from './data'
import type { Vec2 } from './geo'
import { inPolygon, project } from './geo'
import { LAKE_SHORE } from './lakes'
import type { District, GroundKind, Lanes, Rect } from './world'
import { World } from './world'

/** mulberry32: small, fast and the same on every machine. */
/* oxlint-disable no-bitwise -- the algorithm is 32-bit integer mixing */
export function random(seed: number) {
	let a = seed
	return () => {
		a = (a + 1831565813) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

/* oxlint-enable no-bitwise */

/** Heights above the lake, metres. */
export const TOP: Record<GroundKind, number> = {
	chinampa: 0.7,
	lot: 1.3,
	street: 1.5,
	causeway: 1.5,
	bridge: 1.5,
	plaza: 1.8,
	dike: 2.4,
}

export type Box = { x0: number; z0: number; x1: number; z1: number }

/** Walled or paved compounds the street grid stops at. */
export const PRECINCT: Box = { x0: -255, z0: -185, x1: 105, z1: 160 }
export const TLATELOLCO_PRECINCT: Box = {
	x0: -990,
	z0: -1860,
	x1: -690,
	z1: -1570,
}
const PLAZA_MAYOR: Box = { x0: -255, z0: 177, x1: -63, z1: 386 }

function footprint(id: string, margin: number): Box {
	const mark = LANDMARKS.find((item) => item.id === id)!
	return {
		x0: mark.x - mark.w / 2 - margin,
		z0: mark.z - mark.d / 2 - margin,
		x1: mark.x + mark.w / 2 + margin,
		z1: mark.z + mark.d / 2 + margin,
	}
}

/**
 * Sahagún lists 78 buildings in the precinct and few have been placed. These
 * stand in for the smaller ones, wherever the known ones leave room, clear of
 * the ways in from the gates and of the open court before the Templo Mayor.
 */
function precinctShrines() {
	const taken: Box[] = [
		...LANDMARKS.map(({ id }) => footprint(id, 5)),
		{ x0: -120, z0: -32, x1: -30, z1: 40 },
		{ x0: PRECINCT.x0, z0: 2, x1: PRECINCT.x1, z1: 22 },
		{ x0: -11, z0: PRECINCT.z0, x1: 11, z1: PRECINCT.z1 },
	]
	const rand = random(1521)
	const shrines: [x: number, z: number, size: number][] = []
	for (let i = 0; i < 400 && shrines.length < 22; i++) {
		const size = 9 + Math.floor(rand() ** 2 * 11)
		const reach = size / 2 + 12
		// In rows, as the excavated ones stand.
		const along = (from: number, to: number) =>
			Math.round((from + reach + rand() * (to - from - reach * 2)) / 6) * 6
		const x = along(PRECINCT.x0, PRECINCT.x1)
		const z = along(PRECINCT.z0, PRECINCT.z1)
		const half = size / 2
		const box = { x0: x - half, z0: z - half, x1: x + half, z1: z + half }
		if (taken.some((other) => touches(box, other))) continue
		shrines.push([x, z, size])
		taken.push({
			x0: box.x0 - 7,
			z0: box.z0 - 7,
			x1: box.x1 + 7,
			z1: box.z1 + 7,
		})
	}
	return shrines
}

const RESERVED: Box[] = [
	PRECINCT,
	TLATELOLCO_PRECINCT,
	PLAZA_MAYOR,
	footprint('moctezuma', 6),
	footprint('axayacatl', 6),
	footprint('totocalli', 6),
	footprint('market', 6),
]

/** The canal between Tenochtitlan and Tlatelolco, along today's Eje 1 Norte. */
const TEZONTLALLI = -1075

type Way = {
	/** Centre of the way on its axis. */
	at: number
	land: number
	water: number
}

const street = (at: number, land = 6): Way => ({ at, land, water: 0 })
const canal = (at: number, water = 7): Way => ({ at, land: 0, water })
const both = (at: number, land = 5, water = 7.5): Way => ({ at, land, water })

/**
 * Ways whose line is known, running north–south and east–west; the rest are
 * filled in at the pitch of the blocks that survive in the Centro Histórico.
 */
const KNOWN_X = [
	both(-1030, 5, 9), // San Juan de Letrán canal, today's Eje Central
	street(-264, 12),
	street(0, 15), // Argentina – Pino Suárez, the city's north–south divide
	street(114, 12),
	both(600), // Roldán canal
]
const KNOWN_Z = [
	canal(TEZONTLALLI, 16),
	canal(-640, 9),
	street(-194, 12),
	street(12, 14), // Tacuba – Guatemala, the east–west divide
	street(170, 14),
	both(396, 5, 7.5), // Acequia Real, today's Corregidora
]

function fillWays(
	known: Way[],
	from: number,
	to: number,
	pitch: number,
	rand: () => number,
) {
	const ways: Way[] = []
	const stops = [street(from), ...known, street(to)]
	for (let i = 1; i < stops.length; i++) {
		const a = stops[i - 1]!
		const b = stops[i]!
		const count = Math.max(1, Math.round((b.at - a.at) / pitch))
		ways.push(a)
		for (let k = 1; k < count; k++) {
			const jitter = (rand() - 0.5) * pitch * 0.16
			const at = a.at + ((b.at - a.at) * k) / count + jitter
			const pick = rand()
			ways.push(pick < 0.7 ? both(at) : pick < 0.85 ? canal(at, 5) : street(at))
		}
	}
	return [...ways, stops.at(-1)!]
}

/**
 * The north–south divide steps west below the precinct, as Argentina and Pino
 * Suárez still do, to pass in front of Moctezuma's palace.
 */
const divideAt = (z: number) => (z > PRECINCT.z1 ? -55.5 : 0)

const span = (way: Way) => way.land + way.water

/** Land lies on the low side of a way, water on the high side. */
function lanes(way: Way, axis: 'x' | 'z'): Lanes {
	const offset = (value: number): Vec2 =>
		axis === 'x' ? [value, 0] : [0, value]
	return {
		...(way.land && { walk: offset(-way.water / 2) }),
		...(way.water && { canoe: offset(way.land / 2) }),
	}
}

export const toRect = (box: Box): Rect => ({
	x: (box.x0 + box.x1) / 2,
	z: (box.z0 + box.z1) / 2,
	w: box.x1 - box.x0,
	d: box.z1 - box.z0,
	angle: 0,
})

export function touches(a: Box, b: Box) {
	return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0
}

export function districtAt(x: number, z: number): District {
	if (z < TEZONTLALLI) return 'tlatelolco'
	const west = x < divideAt(z)
	if (z < 12) return west ? 'cuepopan' : 'atzacoalco'
	return west ? 'moyotlan' : 'teopan'
}

/** 1 in the two centres, 0 where the city thins out into chinampas. */
function urbanity(x: number, z: number) {
	const core = 1 - (Math.hypot(x + 60, z - 100) - 450) / 900
	const north = 1 - (Math.hypot(x + 780, z + 1700) - 280) / 600
	return Math.max(0, Math.min(1, Math.max(core, north)))
}

/** Land between ways, or one of the walled compounds the ways stop at. */
export type Block = Box & { district: District; reserved: boolean }

export type City = {
	world: World
	island: Vec2[]
	blocks: Block[]
	/** Stretches of road, as pairs of nodes, by causeway. */
	roads: Record<string, [number, number][]>
}

export function buildCity(seed = 1325): City {
	const rand = random(seed)
	const world = new World()
	const island = ISLAND.map(project)
	const xs = fillWays(KNOWN_X, -2300, 2100, 176, rand)
	const zs = fillWays(KNOWN_Z, -2900, 2300, 92, rand)

	const wayAt = (i: number, j: number): Way => {
		const way = xs[i]!
		return way.at ? way : { ...way, at: divideAt(zs[j]!.at) }
	}

	const ground = (
		kind: GroundKind,
		x0: number,
		z0: number,
		x1: number,
		z1: number,
	) =>
		world.addGround({
			kind,
			x: (x0 + x1) / 2,
			z: (z0 + z1) / 2,
			w: x1 - x0,
			d: z1 - z0,
			angle: 0,
			top: TOP[kind],
		})

	for (const box of RESERVED) ground('plaza', box.x0, box.z0, box.x1, box.z1)

	const landmarkDistrict = (x: number, z: number) =>
		z > 3000 ? 'mainland' : districtAt(x, z)
	for (const { id, x, z, w, d } of LANDMARKS)
		world.addBuilding({
			kind: 'landmark',
			landmark: id,
			district: landmarkDistrict(x, z),
			x,
			z,
			w,
			d,
			angle: 0,
			base: id === 'acachinanco' ? TOP.street : TOP.plaza,
		})

	for (const [x, z, size] of precinctShrines())
		world.addBuilding({
			kind: 'temple',
			district: districtAt(x, z),
			x,
			z,
			w: size,
			d: size,
			angle: x < -150 ? Math.PI : 0,
			base: TOP.plaza,
		})

	// Ways: a node at each crossing, a strip of land and water between them.
	const reserved = (box: Box) => RESERVED.some((other) => touches(box, other))
	const inside = (x: number, z: number) => inPolygon([x, z], island)
	const nodeIds: number[][] = xs.map((_, i) =>
		zs.map((wz, j) => {
			const wx = wayAt(i, j)
			const open =
				inside(wx.at, wz.at) &&
				!reserved({ x0: wx.at, x1: wx.at, z0: wz.at, z1: wz.at })
			return open ? world.addNode(wx.at, wz.at) : -1
		}),
	)

	for (let i = 0; i < xs.length; i++)
		for (let j = 0; j < zs.length; j++) {
			const wx = wayAt(i, j)
			const wz = zs[j]!
			const id = nodeIds[i]![j]!
			const x0 = wx.at - span(wx) / 2
			const z0 = wz.at - span(wz) / 2
			const [x1, z1] = [x0 + span(wx), z0 + span(wz)]
			/** A canal between two walled grounds is paved over. */
			const flows =
				(wx.water &&
					!(
						reserved({ x0, x1, z0: z0 - 9, z1: z0 }) &&
						reserved({ x0, x1, z0: z1, z1: z1 + 9 })
					)) ||
				(wz.water &&
					!(
						reserved({ x0: x0 - 9, x1: x0, z0, z1 }) &&
						reserved({ x0: x1, x1: x1 + 9, z0, z1 })
					))
			if (id >= 0 && (wx.land || wz.land))
				ground(flows ? 'bridge' : 'street', x0, z0, x1, z1)

			const south = nodeIds[i]![j + 1]
			if (id >= 0 && south !== undefined && south >= 0) {
				const next = zs[j + 1]!
				const from = wz.at + span(wz) / 2
				const to = next.at - span(next) / 2
				if (!reserved({ x0, x1: x0 + span(wx), z0: from, z1: to })) {
					if (wx.land) ground('street', x0, from, x0 + wx.land, to)
					world.connect(id, south, lanes(wx, 'x'))
				}
			}
			const east = nodeIds[i + 1]?.[j]
			if (id >= 0 && east !== undefined && east >= 0) {
				const next = wayAt(i + 1, j)
				const from = wx.at + span(wx) / 2
				const to = next.at - span(next) / 2
				if (!reserved({ x0: from, x1: to, z0, z1: z0 + span(wz) })) {
					if (wz.land) ground('street', from, z0, to, z0 + wz.land)
					world.connect(id, east, lanes(wz, 'z'))
				}
			}
		}

	const roads = addCauseways(world)
	const blocks: Block[] = RESERVED.map((box) => ({
		...box,
		district: districtAt((box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2),
		reserved: true,
	}))

	for (let i = 0; i + 1 < xs.length; i++)
		for (let j = 0; j + 1 < zs.length; j++) {
			const [west, east] = [wayAt(i, j), wayAt(i + 1, j)]
			const block: Box = {
				x0: west.at + span(west) / 2,
				x1: east.at - span(east) / 2,
				z0: zs[j]!.at + span(zs[j]!) / 2,
				z1: zs[j + 1]!.at - span(zs[j + 1]!) / 2,
			}
			const [cx, cz] = [(block.x0 + block.x1) / 2, (block.z0 + block.z1) / 2]
			if (inside(cx, cz) && !reserved(block))
				blocks.push({ ...block, district: districtAt(cx, cz), reserved: false })
			fillBlock(world, block, inside, reserved, random(seed + i * 977 + j))
		}

	for (let i = 0; i + 1 < xs.length; i++)
		for (let j = 0; j + 1 < zs.length; j++) {
			const [west, north] = [wayAt(i, j), zs[j]!]
			const z = north.at + span(north) / 2
			const x = west.at + span(west) / 2
			const wide = wayAt(i + 1, j).at - x
			if (north.water)
				for (const at of [0.22, 0.7])
					addPlank(world, [x + wide * at, z], north.water, 'z', wide * 0.3)
			if (west.water)
				addPlank(world, [x, z + 6], west.water, 'x', zs[j + 1]!.at - z - 12)
		}

	layRoad(world, ALBARRADON.map(project), 7, 8, 'dike', 'dike')
	addTowns(world, random(seed + 7))
	addLake(world)
	for (const feature of ['precinct', 'tlatelolco', 'aqueduct'] as const)
		world.addFeature(feature)
	return { world, island, blocks, roads }
}

function fillBlock(
	world: World,
	block: Box,
	inside: (x: number, z: number) => boolean,
	reserved: (box: Box) => boolean,
	rand: () => number,
) {
	const cx = (block.x0 + block.x1) / 2
	const cz = (block.z0 + block.z1) / 2
	const urban = urbanity(cx, cz)
	const district = districtAt(cx, cz)
	const usable = (box: Box) =>
		!reserved(box) &&
		world.isWater(toRect(box)) &&
		inside(box.x0, box.z0) &&
		inside(box.x1, box.z0) &&
		inside(box.x0, box.z1) &&
		inside(box.x1, box.z1)

	// About one block in ten holds the temple and plaza of its tlaxilacalli.
	const PLAZA = 62
	const sacred = { ...block, x0: block.x1 - PLAZA }
	const hasTemple =
		rand() < 0.11 && block.x1 - block.x0 > PLAZA + 30 && usable(sacred)
	if (hasTemple) {
		world.addGround({ ...toRect(sacred), kind: 'plaza', top: TOP.lot + 0.1 })
		const size = 17 + rand() * 9
		world.addBuilding({
			kind: 'temple',
			district,
			x: sacred.x1 - 8 - size / 2,
			z: cz,
			w: size,
			d: size,
			angle: 0,
			base: TOP.lot + 0.1,
		})
	}
	const end = hasTemple ? sacred.x0 - 2 : block.x1

	const GAP = 1.6
	for (const row of [0, 1]) {
		const z0 = row ? cz + GAP / 2 : block.z0
		const z1 = row ? block.z1 : cz - GAP / 2
		// Fronts face the way; the second row looks south.
		const angle = row ? Math.PI : 0
		let x = block.x0
		while (end - x > 12) {
			const left = end - x
			if (rand() < urban * 1.15) {
				let w = 19 + rand() * 13
				if (left - w < 14) w = left
				const lot = { x0: x, x1: x + w - GAP, z0, z1 }
				x += w
				if (usable(lot) && lot.x1 - lot.x0 < 60)
					fillLot(world, lot, row, angle, urban, district, rand)
			} else {
				let w = 62 + rand() * 30
				if (left - w < 40) w = left
				fillChinampas(
					world,
					{ x0: x, x1: x + w - GAP, z0, z1 },
					row,
					angle,
					usable,
					district,
					rand,
				)
				x += w
			}
		}
	}
}

/**
 * Cortés and Díaz saw beams laid across the canals, to be drawn up at need.
 * Lays one towards lower `axis` from a point on a bank, or a little further on.
 */
function addPlank(
	world: World,
	[x, z]: Vec2,
	water: number,
	axis: 'x' | 'z',
	reach: number,
) {
	for (let aside = 0; aside < reach; aside += 3) {
		const at = (over: number): Vec2 =>
			axis === 'z' ? [x + aside, z + over] : [x + over, z + aside]
		const ends = [at(1), at(-water - 1)]
		if (
			!ends.every(([u, v]) => world.groundAt(u, v) && !world.buildingAt(u, v))
		)
			continue
		const [cx, cz] = at(-water / 2)
		if (world.groundAt(cx, cz)) continue
		const size = { w: 1.8, d: water + 1.2 }
		const plank = {
			x: cx,
			z: cz,
			w: axis === 'z' ? size.w : size.d,
			d: axis === 'z' ? size.d : size.w,
			angle: 0,
		}
		world.addGround({ ...plank, kind: 'bridge', top: TOP.bridge })
		return
	}
}

/** One household's walled site: rooms round a patio, a yard behind. */
function fillLot(
	world: World,
	lot: Box,
	row: number,
	angle: number,
	urban: number,
	district: District,
	rand: () => number,
) {
	const w = lot.x1 - lot.x0
	const d = lot.z1 - lot.z0
	const x = (lot.x0 + lot.x1) / 2
	world.addGround({
		kind: 'lot',
		x,
		z: (lot.z0 + lot.z1) / 2,
		w,
		d,
		angle: 0,
		top: TOP.lot,
	})
	const noble = urban > 0.75 && w > 24 && d > 26 && rand() < 0.35
	const depth = Math.min(d - 3, noble ? 26 : 15 + rand() * 5)
	const width = Math.min(w - 3, noble ? 30 : 23)
	world.addBuilding({
		kind: noble ? 'noble' : 'compound',
		district,
		x,
		z: row ? lot.z1 - 1.5 - depth / 2 : lot.z0 + 1.5 + depth / 2,
		w: width,
		d: depth,
		angle,
		base: TOP.lot,
	})
	// Kin built round the same yard, so most sites hold several houses.
	const back = d - depth - 4
	if (back < 9) return
	const rows = back > 17 ? 2 : 1
	for (let i = 0; i < rows; i++)
		for (const side of [-1, 1]) {
			if (w < 21 && side > 0) continue
			if (rand() > 0.3 + urban * 0.45) continue
			const off = 5 + i * 9
			world.addBuilding({
				kind: 'house',
				district,
				x: w < 21 ? x : x + side * (w / 2 - 6),
				z: row ? lot.z0 + off : lot.z1 - off,
				w: 9,
				d: 7,
				angle: i ? (side * Math.PI) / 2 : angle + Math.PI,
				base: TOP.lot,
			})
		}
}

/** A house site with its raised fields beside it, ditches in between. */
function fillChinampas(
	world: World,
	plot: Box,
	row: number,
	angle: number,
	usable: (box: Box) => boolean,
	district: District,
	rand: () => number,
) {
	const side = rand() < 0.5
	const site = 17 + rand() * 4
	const house: Box = {
		...plot,
		x0: side ? plot.x0 : plot.x1 - site,
		x1: side ? plot.x0 + site : plot.x1,
	}
	if (usable(house)) {
		const x = (house.x0 + house.x1) / 2
		const d = house.z1 - house.z0
		world.addGround({
			kind: 'lot',
			x,
			z: (house.z0 + house.z1) / 2,
			w: house.x1 - house.x0,
			d,
			angle: 0,
			top: TOP.lot,
		})
		const kind = rand() < 0.5 ? 'hut' : 'compound'
		const depth = Math.min(d - 3, kind === 'hut' ? 6 : 13)
		world.addBuilding({
			kind,
			district,
			x,
			z: row ? house.z1 - 1.5 - depth / 2 : house.z0 + 1.5 + depth / 2,
			w: kind === 'hut' ? 9 : 15,
			d: depth,
			angle,
			base: TOP.lot,
		})
	}
	const fields: Box = {
		...plot,
		x0: side ? plot.x0 + site + 2 : plot.x0,
		x1: side ? plot.x1 : plot.x1 - site - 2,
	}
	const count = Math.max(2, Math.round((plot.z1 - plot.z0) / 9.5))
	const pitch = (plot.z1 - plot.z0) / count
	for (let k = 0; k < count; k++) {
		const strip = {
			x0: fields.x0,
			x1: fields.x1,
			z0: fields.z0 + k * pitch,
			z1: fields.z0 + (k + 1) * pitch - 2,
		}
		if (strip.x1 - strip.x0 < 8 || !usable(strip)) continue
		world.addGround({
			kind: 'chinampa',
			x: (strip.x0 + strip.x1) / 2,
			z: (strip.z0 + strip.z1) / 2,
			w: strip.x1 - strip.x0,
			d: strip.z1 - strip.z0,
			angle: 0,
			top: TOP.chinampa,
		})
	}
}

const CUT = 9

/** Lays a road along a path, with evenly spaced cuts spanned by bridges. */
function layRoad(
	world: World,
	path: Vec2[],
	width: number,
	bridges: number,
	work: string,
	road: 'causeway' | 'dike' = 'causeway',
) {
	const lengths = path
		.slice(1)
		.map(([x, z], i) => Math.hypot(x - path[i]![0], z - path[i]![1]))
	const total = lengths.reduce((a, b) => a + b, 0)
	const cuts = Array.from(
		{ length: bridges },
		(_, i) => ((i + 0.6) / bridges) * total,
	)
	let start = 0
	for (let i = 1; i < path.length; i++) {
		const [ax, az] = path[i - 1]!
		const [bx, bz] = path[i]!
		const length = lengths[i - 1]!
		const piece = (kind: GroundKind, from: number, to: number) => {
			if (to <= from) return
			// Short pieces keep the spatial index tight around slanted roads.
			if (to - from > 90) {
				piece(kind, from, (from + to) / 2)
				piece(kind, (from + to) / 2, to)
				return
			}
			const mid = (from + to) / 2 / length
			world.addGround({
				kind,
				x: ax + (bx - ax) * mid,
				z: az + (bz - az) * mid,
				w: to - from,
				d: kind === 'bridge' ? width * 0.6 : width,
				angle: -Math.atan2(bz - az, bx - ax),
				top: TOP[kind],
				work,
			})
		}
		// Neighbouring pieces overlap a little so bends leave no notch.
		let from = i === 1 ? 0 : -width * 0.2
		for (const cut of cuts) {
			const at = cut - start
			if (at < CUT || at > length - CUT) continue
			piece(road, from, at - CUT / 2)
			piece('bridge', at - CUT / 2, at + CUT / 2)
			from = at + CUT / 2
		}
		piece(road, from, length)
		start += length
	}
}

function addCauseways(world: World) {
	const roads: City['roads'] = {}
	for (const route of CAUSEWAYS) {
		const path = route.path.map(project)
		const branch = route.id === 'mexicaltzingo'
		const [x, z] = path[0]!
		const start = branch
			? world.nodes.reduce((a, b) =>
					Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b,
				)
			: world.nodes[world.nearestNode(x, z, 'walk')]!
		const full: Vec2[] = [[start.x, start.z], ...path]
		layRoad(world, full, route.width, route.bridges, route.id)
		let previous = start.id
		const stretches: [number, number][] = []
		for (const [px, pz] of path) {
			const id = world.addNode(px, pz)
			world.connect(previous, id, { walk: [0, 0] })
			stretches.push([previous, id])
			previous = id
		}
		roads[route.id] = stretches
	}
	return roads
}

function addTowns(world: World, rand: () => number) {
	const lake = LAKE_SHORE.map(project)
	for (const town of TOWNS) {
		const [cx, cz] = project(town.at)
		world.addBuilding({
			kind: 'temple',
			district: 'mainland',
			x: cx,
			z: cz,
			w: 30,
			d: 30,
			angle: 0,
			// The renderer drops mainland buildings onto the relief.
			base: 0,
		})
		const pitch = 30
		const reach = Math.ceil(Math.sqrt(town.houses * 1.6))
		if (inPolygon([cx, cz], lake)) throw new Error(town.id)
		let left = town.houses
		for (let ring = 2; ring <= reach && left > 0; ring++)
			for (let i = -ring; i <= ring && left > 0; i++)
				for (let j = -ring; j <= ring && left > 0; j++) {
					if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue
					if (rand() < 0.35 + ring / reach / 3) continue
					const x = cx + i * pitch + (rand() - 0.5) * 9
					const z = cz + j * pitch + (rand() - 0.5) * 9
					if (inPolygon([x, z], lake)) continue
					world.addBuilding({
						kind: rand() < 0.5 ? 'hut' : 'compound',
						district: 'mainland',
						x,
						z,
						w: 14,
						d: 12,
						angle: (Math.floor(rand() * 4) * Math.PI) / 2,
						base: 0,
					})
					left--
				}
	}
}

/** Open water as a coarse net of nodes, joined to the mouths of the canals. */
function addLake(world: World) {
	const lake = LAKE_SHORE.map(project)
	const PITCH = 450
	const clear = (a: { x: number; z: number }, b: { x: number; z: number }) => {
		const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 6)
		for (let i = 0; i <= steps; i++) {
			const x = a.x + ((b.x - a.x) * i) / steps
			const z = a.z + ((b.z - a.z) * i) / steps
			const ground = world.groundAt(x, z)
			if (ground && ground.kind !== 'bridge') return false
			// The shore is coarse, so it needs far fewer samples than the streets.
			if (i % 12 === 0 && !inPolygon([x, z], lake)) return false
		}
		return true
	}
	const mouths = world.nodes.filter((node) =>
		world.edges[node.id]!.some((edge) => edge.lanes.canoe),
	)
	const grid = new Map<string, number>()
	const link = (a: number, b: number | undefined) => {
		if (b !== undefined && clear(world.nodes[a]!, world.nodes[b]!))
			world.connect(a, b, { canoe: [0, 0] })
	}
	for (let i = -12; i <= 14; i++)
		for (let j = -14; j <= 18; j++) {
			const x = i * PITCH
			const z = j * PITCH
			if (!inPolygon([x, z], lake) || world.groundAt(x, z)) continue
			const id = world.addNode(x, z)
			grid.set(`${i},${j}`, id)
			for (const [di, dj] of [
				[-1, 0],
				[0, -1],
				[-1, -1],
				[-1, 1],
			])
				link(id, grid.get(`${i + di!},${j + dj!}`))
			for (const mouth of mouths)
				if (Math.hypot(mouth.x - x, mouth.z - z) < PITCH * 1.5)
					link(id, mouth.id)
		}
}

export const AQUEDUCT_PATH = AQUEDUCT.map(project)
