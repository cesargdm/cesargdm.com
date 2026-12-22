import {
	AQUEDUCT_PATH,
	PRECINCT,
	random,
	TLATELOLCO_PRECINCT,
	TOP,
} from '@/lib/tenochtitlan/city'
import type { Vec2 } from '@/lib/tenochtitlan/geo'
import type { Feature, Ground, World } from '@/lib/tenochtitlan/world'

import { PAINT } from './kit'
import { Mesher } from './mesher'

type Point = [number, number, number]
type Box = typeof PRECINCT

const LIME = '#e9e1d0'
const LIME_WORN = '#d9ceb8'
const MASONRY = '#958a7a'
const RUBBLE = '#a08d6e'
const SOIL = '#7a6848'
const WATER = '#3f7f93'
const BEAMS = ['#7a5836', '#64472d']
const PILES = ['#5a4029', '#6b4a2f', '#4d3826']

// Proyecto Templo Mayor, "edificio J": a low, broad platform to climb over,
// stairs alternating with alfardas on both faces. Height and width estimated.
const PLATFORM = { half: 3.5, h: 1.6, tread: 0.35, steps: 5 }

/** One face of the platform, along local x, looking to local +z. */
function platformFace(m: Mesher, length: number) {
	const { half, h, tread, steps } = PLATFORM
	const rise = h / steps
	const core = half - (steps - 1) * tread
	const count = Math.max(1, Math.round(length / 5))
	const module = length / count
	const ALFARDA = 0.8
	const ramp = (x: number) => {
		const x0 = x - ALFARDA / 2
		const x1 = x + ALFARDA / 2
		const out = half + 0.1
		m.face(
			[
				[x0, 0, out],
				[x1, 0, out],
				[x1, h + 0.06, core],
				[x0, h + 0.06, core],
			],
			LIME,
		)
		m.face(
			[
				[x0, 0, out],
				[x0, h + 0.06, core],
				[x0, 0, core],
			],
			LIME_WORN,
		)
		m.face(
			[
				[x1, 0, out],
				[x1, 0, core],
				[x1, h + 0.06, core],
			],
			LIME_WORN,
		)
	}
	for (let i = 0; i < count; i++) {
		const x0 = -length / 2 + i * module
		const x1 = x0 + module
		// Now and then a plain upright stretch breaks the run of stairs.
		if (i % 7 === 3) {
			m.box(
				[(x0 + x1) / 2, 0, (core + half) / 2],
				[module, h, half - core],
				LIME,
			)
			continue
		}
		for (let s = 0; s < steps - 1; s++) {
			const z = half - s * tread
			const y = (s + 1) * rise
			m.face(
				[
					[x0, s * rise, z],
					[x1, s * rise, z],
					[x1, y, z],
					[x0, y, z],
				],
				LIME_WORN,
			)
			m.face(
				[
					[x0, y, z],
					[x1, y, z],
					[x1, y, z - tread],
					[x0, y, z - tread],
				],
				LIME,
			)
		}
		ramp(x0 + ALFARDA / 2)
	}
	ramp(length / 2 - ALFARDA / 2)
}

function platform(m: Mesher, from: Vec2, to: Vec2) {
	const length = Math.hypot(to[0] - from[0], to[1] - from[1])
	const angle = -Math.atan2(to[1] - from[1], to[0] - from[0])
	const core = PLATFORM.half - (PLATFORM.steps - 1) * PLATFORM.tread
	m.at((from[0] + to[0]) / 2, TOP.plaza, (from[1] + to[1]) / 2, angle, () => {
		m.box([0, 0, 0], [length, PLATFORM.h, core * 2], LIME)
		for (const turn of [0, Math.PI])
			m.at(0, 0, 0, turn, () => platformFace(m, length))
	})
}

/** A plain lime-and-stone wall with a coping. */
function cerca(m: Mesher, from: Vec2, to: Vec2) {
	const length = Math.hypot(to[0] - from[0], to[1] - from[1])
	const angle = -Math.atan2(to[1] - from[1], to[0] - from[0])
	m.at((from[0] + to[0]) / 2, TOP.plaza, (from[1] + to[1]) / 2, angle, () => {
		m.box([0, 0, 0], [length, 1.9, 0.9], LIME)
		m.box([0, 1.9, 0], [length + 0.1, 0.18, 1.15], LIME_WORN)
	})
}

/** Four sides with a gateway in each, `inset` metres inside `box`. */
function enclosure(
	box: Box,
	gate: Vec2,
	inset: number,
	half: number,
	side: (from: Vec2, to: Vec2) => void,
) {
	const x0 = box.x0 + inset
	const x1 = box.x1 - inset
	const z0 = box.z0 + inset
	const z1 = box.z1 - inset
	const GATE = 8
	// North and south run through the corners; east and west butt against them.
	for (const z of [z0, z1]) {
		side([x0 - half, z], [gate[0] - GATE, z])
		side([gate[0] + GATE, z], [x1 + half, z])
	}
	for (const x of [x0, x1]) {
		side([x, z0 + half], [x, gate[1] - GATE])
		side([x, gate[1] + GATE], [x, z1 - half])
	}
}

/** Bernal Díaz: the great court of Tlatelolco was paved with big white flags. */
function flagstones(m: Mesher, box: Box) {
	const SIDE = 4
	const rand = random(1473)
	const y = TOP.plaza + 0.035
	const shades = ['#e6dfd0', '#ded6c5', '#ebe5d8', '#d5ccba']
	m.made('stone', () => {
		for (let x = box.x0 + 2; x + SIDE <= box.x1 - 2; x += SIDE)
			for (let z = box.z0 + 2; z + SIDE <= box.z1 - 2; z += SIDE)
				m.face(
					[
						[x + 0.04, y, z + 0.04],
						[x + 0.04, y, z + SIDE - 0.04],
						[x + SIDE - 0.04, y, z + SIDE - 0.04],
						[x + SIDE - 0.04, y, z + 0.04],
					],
					shades[Math.floor(rand() * shades.length)]!,
				)
	})
}

// Cortés, second letter: two conduits of masonry, each two paces wide and a
// man's height, one running while the other is cleaned; canoes fill under the
// bridges where they cross the channels.
function aqueduct(m: Mesher) {
	const BASE = 1.2
	const WALL = 1.7
	const INNER = 1.5
	const THICK = 0.3
	const CONDUITS = [-1.45, 1.45]
	const CUT = 8
	const EVERY = 340
	const rand = random(1466)

	const conduit = (x: number, length: number, z: number, wet: boolean) => {
		for (const side of [-1, 1])
			m.box(
				[x, BASE, z + (side * (INNER + THICK)) / 2],
				[length, WALL, THICK],
				LIME,
			)
		const y = wet ? BASE + WALL * 0.7 : BASE + 0.04
		m.face(
			[
				[x - length / 2, y, z - INNER / 2],
				[x - length / 2, y, z + INNER / 2],
				[x + length / 2, y, z + INNER / 2],
				[x + length / 2, y, z - INNER / 2],
			],
			wet ? WATER : '#a89a80',
		)
	}
	const run = (from: number, to: number) => {
		const x = (from + to) / 2
		const length = to - from
		m.made('stone', () => {
			m.box([x, -0.6, 0], [length, 0.6 + BASE, 6], MASONRY, { top: LIME_WORN })
		})
		for (const [i, z] of CONDUITS.entries()) conduit(x, length, z, i === 1)
		for (let at = from + 6; at < to - 5; at += 24)
			m.made('earth', () => {
				m.round(
					[at + rand() * 3, -1, rand() - 0.5],
					6 + rand(),
					4.8 + rand(),
					1.35 + rand() * 0.15,
					SOIL,
					{ sides: 7, top: '#76743f' },
				)
			})
	}
	/** Hollowed trunks carrying the water over a canoe way. */
	const crossing = (x: number) => {
		m.made('timber', () => {
			for (const [i, z] of CONDUITS.entries()) {
				m.box([x, BASE - 0.35, z], [CUT + 1.4, 0.35, INNER + 0.3], BEAMS[1]!)
				for (const side of [-1, 1])
					m.box(
						[x, BASE, z + side * (INNER / 2 + 0.08)],
						[CUT + 1.4, 0.9, 0.22],
						BEAMS[0]!,
					)
				if (i === 1) m.box([x, BASE, z], [CUT + 1.3, 0.55, INNER - 0.1], WATER)
			}
			for (const side of [-1, 1])
				for (const z of [-2.8, 2.8])
					m.round(
						[x + side * (CUT / 2 - 0.4), -1, z],
						0.22,
						0.18,
						3.4,
						PILES[0]!,
						{ sides: 5 },
					)
		})
	}

	let travelled = 0
	let next = EVERY / 2
	for (let i = 1; i < AQUEDUCT_PATH.length; i++) {
		const [ax, az] = AQUEDUCT_PATH[i - 1]!
		const [bx, bz] = AQUEDUCT_PATH[i]!
		const length = Math.hypot(bx - ax, bz - az)
		m.at(
			(ax + bx) / 2,
			// Neighbouring runs overlap at the bends; unequal heights stop flicker.
			(i % 2) * 0.04,
			(az + bz) / 2,
			-Math.atan2(bz - az, bx - ax),
			() => {
				let from = -length / 2 - 1
				for (; next < travelled + length; next += EVERY) {
					const at = next - travelled - length / 2
					if (at - from < CUT || length / 2 - at < CUT) continue
					run(from, at - CUT / 2)
					crossing(at)
					from = at + CUT / 2
				}
				run(from, length / 2 + 1)
			},
		)
		travelled += length
	}
}

/** Precinct edges and the aqueduct: long things no single footprint describes. */
export function linesGeometry(features: ReadonlySet<Feature>) {
	const m = new Mesher()
	const edge = (from: Vec2, to: Vec2) => platform(m, from, to)
	if (features.has('precinct'))
		enclosure(PRECINCT, [0, 12], 6, PLATFORM.half, edge)
	if (features.has('tlatelolco')) {
		const tlatelolco: Vec2 = [-849, -1712]
		enclosure(TLATELOLCO_PRECINCT, tlatelolco, 6, PLATFORM.half, edge)
		// Bernal Díaz counted two enclosures before the great temple of Tlatelolco.
		enclosure(TLATELOLCO_PRECINCT, tlatelolco, 20, 0.45, (from, to) =>
			cerca(m, from, to),
		)
		flagstones(m, TLATELOLCO_PRECINCT)
	}
	if (features.has('aqueduct')) aqueduct(m)
	return m.build()
}

/** Calls `draw` once for each long side of a way, which is then at local +z. */
function bothSides(m: Mesher, draw: (side: number) => void) {
	for (const [side, turn] of [0, Math.PI].entries())
		m.at(0, 0, 0, turn, () => draw(side))
}

/** A sloped face from just under water at `foot` out to `head` at height `top`. */
function batter(
	m: Mesher,
	length: number,
	[foot, head]: readonly [number, number],
	top: number,
	color: string,
) {
	const x = length / 2
	m.face(
		[
			[-x, -0.5, foot],
			[x, -0.5, foot],
			[x, top, head],
			[-x, top, head],
		],
		color,
	)
	for (const end of [-x, x]) {
		const points: Point[] = [
			[end, -0.5, foot],
			[end, top, head],
			[end, -0.5, head - 0.3],
		]
		m.face(end < 0 ? points : points.reverse(), color)
	}
}

/** Posts driven along the foot of a bank, every `pitch` metres. */
function stakes(
	m: Mesher,
	length: number,
	z: number,
	{ pitch, offset, r, high, seed }: Record<string, number>,
) {
	const rand = random(seed!)
	for (let x = -length / 2 + offset!; x < length / 2; x += pitch!)
		m.round(
			[x, -0.6, z + (rand() - 0.5) * 0.15],
			r!,
			r! * 0.8,
			0.6 + high! * (0.8 + rand() * 0.4),
			PILES[Math.floor(rand() * PILES.length)]!,
			{ sides: 3 },
		)
}

function causewayPiece(m: Mesher, { w, d, id }: Ground) {
	const half = d / 2
	bothSides(m, (side) => {
		const seed = id * 2 + side
		m.made('stone', () => {
			batter(m, w, [half + 0.9, half + 0.04], TOP.causeway - 0.06, '#857865')
		})
		const z = half + 0.8
		stakes(m, w, z, { pitch: 4, offset: 1, r: 0.24, high: 1.45, seed })
		m.detail(() => {
			stakes(m, w, z, { pitch: 4, offset: 3, r: 0.18, high: 1.2, seed })
		})
	})
}

/** Two rows of thick stakes with stones and earth packed between them. */
function dikePiece(m: Mesher, { w, d, id }: Ground) {
	const half = d / 2
	bothSides(m, (side) => {
		m.made('stone', () => {
			batter(m, w, [half + 0.45, half + 0.04], TOP.dike - 0.05, RUBBLE)
		})
		stakes(m, w, half + 0.55, {
			pitch: 3.1,
			offset: 0.6 + side * 1.5,
			r: 0.26,
			high: TOP.dike + 0.35,
			seed: id * 2 + side,
		})
	})
	m.made('earth', () => {
		const y = TOP.dike + 0.04
		const z = half * 0.55
		m.face(
			[
				[-w / 2, y, -z],
				[-w / 2, y, z],
				[w / 2, y, z],
				[w / 2, y, -z],
			],
			SOIL,
		)
	})
}

/** A gap in the dike with timber gates that can be let down to shut it. */
function sluice(m: Mesher, gap: number, width: number) {
	m.made('stone', () => {
		for (const end of [-1, 1])
			m.frustum(
				[end * (gap / 2 + 0.5), -1, 0],
				[2, width + 2],
				[1.5, width + 1],
				TOP.dike + 1.15,
				MASONRY,
				{ top: LIME_WORN },
			)
	})
	m.made('timber', () => {
		const bays = 3
		const bay = (gap - 1) / bays
		for (let i = 0; i <= bays; i++) {
			const x = -(gap - 1) / 2 + i * bay
			m.box([x, -1, 0], [0.45, TOP.dike + 1.7, 0.45], PILES[2]!)
		}
		m.box([0, TOP.dike + 0.4, 0], [gap - 0.4, 0.3, 0.4], BEAMS[1]!)
		// Boards stand at different heights: some bays open, some shut.
		for (let i = 0; i < bays; i++) {
			const x = -(gap - 1) / 2 + (i + 0.5) * bay
			m.box(
				[x, [-0.4, 0.5, -0.1][i]!, 0],
				[bay - 0.5, 1.1, 0.18],
				BEAMS[i % 2]!,
			)
		}
	})
}

/** A span of squared beams that can be lifted away to open the causeway. */
function liftBridge(m: Mesher, gap: number, width: number, full: number) {
	m.made('stone', () => {
		for (const end of [-1, 1])
			m.box(
				[end * (gap / 2 + 0.7), -1.5, 0],
				[1.6, TOP.causeway + 1.46, full + 1.2],
				MASONRY,
				{ top: LIME_WORN },
			)
	})
	m.made('timber', () => {
		const count = Math.round(width / 0.6)
		const pitch = width / count
		for (let i = 0; i < count; i++)
			m.box(
				[
					((i % 3) - 1) * 0.12,
					TOP.bridge - 0.1,
					-width / 2 + (i + 0.5) * pitch,
				],
				[gap + 1.6, 0.17 + (i % 2) * 0.02, pitch - 0.08],
				BEAMS[i % 2]!,
			)
		for (const x of [-gap / 6, gap / 6])
			for (const z of [-width / 2 + 0.5, 0, width / 2 - 0.5])
				m.round([x, -1.5, z], 0.2, 0.18, TOP.bridge + 1.1, PILES[0]!, {
					sides: 5,
				})
	})
}

/** A small whitewashed lookout with merlons, on its own footing in the water. */
function guardPost(m: Mesher) {
	const floor = TOP.causeway
	m.made('stone', () => {
		m.frustum([0, -1.5, 0], [4.8, 4.8], [4.2, 4.2], floor + 1.5, MASONRY, {
			top: LIME_WORN,
		})
	})
	m.box([0, floor, 0], [3.4, 3, 3.4], LIME)
	m.box([0, floor + 3, 0], [3.9, 0.3, 3.9], '#96382a')
	for (let i = 0; i < 3; i++)
		for (let j = 0; j < 3; j++)
			if (i !== 1 || j !== 1)
				m.box(
					[(i - 1) * 1.45, floor + 3.3, (j - 1) * 1.45],
					[0.6, 0.7, 0.6],
					LIME,
				)
	// The door faces the roadway, at local -z.
	m.box([0, floor, -1.72], [1.1, 1.9, 0.06], PAINT.dark)
	m.made('timber', () => {
		m.box([0, floor + 1.9, -1.76], [1.6, 0.22, 0.1], PAINT.timber)
	})
}

/**
 * Edges of the causeways and the dike of Nezahualcóyotl, with their bridges,
 * sluices and guard posts, over ground pieces the city has laid.
 */
export function drawWorks(m: Mesher, world: World, pieces: Ground[]) {
	const drawn = { causeway: causewayPiece, dike: dikePiece }
	for (const ground of pieces) {
		const { id, kind, x, z, w, d, angle } = ground
		if (kind === 'causeway' || kind === 'dike')
			m.at(x, 0, z, angle, () => drawn[kind](m, ground))
		if (kind !== 'bridge') continue
		// Street crossings are bridges too; only those in a causeway or dike here.
		const reach = w / 2 + 2
		const [before, after] = [-reach, reach].map((t) =>
			world.groundAt(x + Math.cos(angle) * t, z - Math.sin(angle) * t),
		)
		const road = before?.kind
		if (road !== after?.kind || (road !== 'causeway' && road !== 'dike'))
			continue
		m.at(x, 0, z, angle, () => {
			if (road === 'dike') {
				sluice(m, w, before!.d)
				return
			}
			liftBridge(m, w, d, before!.d)
			if (id % 4 === 1)
				m.at(-w / 2 - 2.6, 0, before!.d / 2 + 2.2, 0, () => guardPost(m))
		})
	}
}
