import { ConeGeometry, OctahedronGeometry } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const OBSIDIAN = '#1d2024'
const WOOD = '#8a6540'
const PALE = '#b99566'
const COTTON = '#e4ddc9'
const YARD = '#a08866'
const FEATHER = '#3e7a55'
const TEZONTLE = '#874a3c'

/** Hall floor, wall height, front and back of the hall. */
const BASE = 0.5
const H = 3
const FRONT = 1.6
const BACK = 7

type P = [number, number, number]

const core = new OctahedronGeometry(1)
const heap = new ConeGeometry(1, 1, 6, 1, true)

/** Thin sheet seen from both sides. */
function sheet(m: Mesher, points: P[], color: string) {
	m.face(points, color)
	m.face(points.toReversed(), color)
}

/** Three-sided pole from `a` up to `b`. */
function rod(m: Mesher, a: P, b: P, color: string, r = 0.045) {
	const ring = ([x, y, z]: P): P[] => [
		[x - r, y, z - r],
		[x + r, y, z - r],
		[x, y, z + r],
	]
	m.made('timber', () => m.loft(ring(a), ring(b), color))
}

/** Flat polygon facing -z; `from` and `to` are fractions of a turn, anticlockwise from east. */
function disc(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	color: string,
	sides = 10,
	from = 0,
	to = 1,
) {
	const whole = to - from === 1
	m.face(
		Array.from({ length: whole ? sides : sides + 1 }, (_, i) => {
			const a = -(from + ((to - from) * i) / sides) * Math.PI * 2
			return [x + Math.cos(a) * r, y + Math.sin(a) * r, z] as P
		}),
		color,
	)
}

const DEVICES = [
	[RED, STUCCO],
	[OCHRE, BLUE],
	[STUCCO, RED],
	[BLUE, OCHRE],
	[OCHRE, BLACK],
] as const

/** Round feather-fringed shield, facing -z, after the tribute shields of Codex Mendoza. */
function chimalli(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	kind: number,
	r = 0.42,
) {
	const [ground, device] = DEVICES[kind % DEVICES.length]!
	disc(m, x, y, z, r, ground)
	if (kind % 3 === 0) disc(m, x, y, z - 0.035, r * 0.45, device, 6)
	else if (kind % 3 === 1) disc(m, x, y, z - 0.035, r * 0.82, device, 5, 0.5, 1)
	else
		for (const dx of [-0.4, 0.05]) {
			const [a, b] = [x + dx * r, x + (dx + 0.32) * r]
			m.face(
				[
					[a, y - r * 0.7, z - 0.035],
					[a, y + r * 0.7, z - 0.035],
					[b, y + r * 0.7, z - 0.035],
					[b, y - r * 0.7, z - 0.035],
				],
				device,
			)
		}
	// Hanging feathers along the lower rim.
	for (let i = 0; i < 6; i++) {
		const fx = x - r * 0.9 + i * r * 0.36
		const top = y - Math.sqrt(Math.max(0, r * r - (fx - x) ** 2)) * 0.9
		m.face(
			[
				[fx - 0.07, top - r * 0.7, z + 0.01],
				[fx - 0.06, top, z + 0.01],
				[fx + 0.06, top, z + 0.01],
				[fx + 0.07, top - r * 0.7, z + 0.01],
			],
			i % 3 === 1 ? device : FEATHER,
		)
	}
}

/** Tepoztopilli: thrusting spear, wooden head edged with obsidian blades. */
function spear(m: Mesher, x: number, y: number, z: number, lean = 0.3) {
	const top: P = [x, y + 2.2, z + lean]
	rod(m, [x, y, z], top, WOOD)
	m.frustum([x, top[1], top[2]], [0.24, 0.05], [0.06, 0.05], 0.5, OBSIDIAN)
	m.box([x, top[1], top[2]], [0.07, 0.56, 0.09], PALE)
}

/** A-frame rack of spears, running along x. */
function rack(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	width: number,
	count: number,
) {
	for (const side of [-1, 1])
		m.made('timber', () =>
			m.box(
				[x + side * (width / 2), y, z + 0.25],
				[0.14, 1.7, 0.14],
				PAINT.timber,
			),
		)
	m.made('timber', () =>
		m.box([x, y + 1.5, z + 0.25], [width, 0.1, 0.1], PAINT.timber),
	)
	for (let i = 0; i < count; i++)
		spear(m, x - width / 2 + ((i + 0.5) * width) / count, y, z - 0.05)
}

/** Macuahuitl hung upright by the grip. */
function macuahuitl(m: Mesher, x: number, y: number, z: number) {
	m.box([x, y, z], [0.19, 0.75, 0.04], OBSIDIAN)
	m.made('timber', () => {
		m.box([x, y - 0.02, z], [0.11, 0.8, 0.08], PALE)
		m.box([x, y + 0.75, z], [0.07, 0.3, 0.07], WOOD)
	})
}

/** Ichcahuipilli, the quilted cotton armour, on a pole frame. */
function armour(m: Mesher, x: number, y: number, z: number, trim: string) {
	rod(m, [x, y, z + 0.06], [x, y + 1.85, z + 0.06], PAINT.timber)
	const outline: [number, number][] = [
		[-0.3, 0.6],
		[-0.3, 1.45],
		[-0.55, 1.4],
		[-0.55, 1.75],
		[0.55, 1.75],
		[0.55, 1.4],
		[0.3, 1.45],
		[0.3, 0.6],
	]
	const at = ([dx, dy]: [number, number]): P => [x + dx, y + dy, z]
	sheet(
		m,
		[0, 1, 6, 7].map((i) => at(outline[i]!)),
		COTTON,
	)
	sheet(
		m,
		[1, 2, 3, 4, 5, 6].map((i) => at(outline[i]!)),
		COTTON,
	)
	for (const [dy, color] of [
		[0.62, trim],
		[0.95, SHADE],
		[1.22, SHADE],
	] as const)
		m.face(
			[
				[x - 0.3, y + dy, z - 0.035],
				[x - 0.3, y + dy + 0.08, z - 0.035],
				[x + 0.3, y + dy + 0.08, z - 0.035],
				[x + 0.3, y + dy, z - 0.035],
			],
			color,
		)
}

/** Basket of atlatl darts, fletched end up. */
function darts(m: Mesher, x: number, y: number, z: number, seed: number) {
	const r = random(seed)
	m.made('thatch', () =>
		m.round([x, y, z], 0.22, 0.3, 0.5, PAINT.thatch, { sides: 6, top: BLACK }),
	)
	for (let i = 0; i < 6; i++) {
		const a = i * 1.05
		const top: P = [
			x + Math.cos(a) * (0.2 + r() * 0.15),
			y + 1.55 + r() * 0.25,
			z + Math.sin(a) * (0.2 + r() * 0.15),
		]
		rod(m, [x, y + 0.4, z], top, PALE, 0.025)
		sheet(
			m,
			[
				[top[0] - 0.07, top[1] - 0.25, top[2]],
				[top[0], top[1] + 0.05, top[2]],
				[top[0] + 0.07, top[1] - 0.25, top[2]],
			],
			i % 2 ? RED : COTTON,
		)
	}
}

/** Obsidian knapper's place: mat, anvil, cores, a row of struck blades and a waste heap. */
function knapper(m: Mesher, x: number, z: number, seed: number) {
	const r = random(seed)
	m.made('thatch', () => m.box([x, 0.04, z], [1.3, 0.05, 1], PAINT.thatch))
	m.made('stone', () =>
		m.box([x - 0.35, 0.09, z], [0.35, 0.22, 0.3], PAINT.stone),
	)
	for (let i = 0; i < 6; i++)
		m.box([x + 0.05 + i * 0.09, 0.09, z - 0.2], [0.045, 0.03, 0.3], OBSIDIAN)
	m.made('stone', () => {
		for (let i = 0; i < 4; i++) {
			const s = 0.11 + r() * 0.08
			m.add(
				core,
				[x + r() * 0.6 - 0.1, 0.09 + s, z + 0.1 + r() * 0.3],
				OBSIDIAN,
				{
					scale: [s, s * 1.3, s],
					turn: [r(), r() * 3, r()],
				},
			)
		}
		m.add(heap, [x + 0.95, 0.13, z + 0.35], '#4a4d50', {
			scale: [0.55, 0.2, 0.5],
		})
	})
}

/** Shade roof on posts, pitched down to the yard. */
function ramada(m: Mesher, x: number, z: number, w: number, d: number) {
	for (const sx of [-1, 1])
		for (const sz of [-1, 1])
			m.made('timber', () =>
				m.box(
					[x + sx * (w / 2 - 0.15), 0, z + sz * (d / 2 - 0.15)],
					[0.18, 2.45, 0.18],
					PAINT.timber,
				),
			)
	const ring = (lift: number): P[] => [
		[x - w / 2 - 0.2, 2.4 + lift, z - d / 2 - 0.2],
		[x + w / 2 + 0.2, 2.4 + lift, z - d / 2 - 0.2],
		[x + w / 2 + 0.2, 2.9 + lift, z + d / 2 + 0.2],
		[x - w / 2 - 0.2, 2.9 + lift, z + d / 2 + 0.2],
	]
	m.made('thatch', () => {
		m.loft(ring(0), ring(0.18), PAINT.thatch)
		m.face(ring(0), PAINT.timber)
	})
}

/** Banner on a pole with a feather tuft. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	rod(m, [x, y, z], [x, y + 3.6, z], PAINT.timber, 0.06)
	sheet(
		m,
		[
			[x + 0.05, y + 2.3, z],
			[x + 0.05, y + 3.4, z],
			[x + 0.65, y + 3.4, z],
			[x + 0.65, y + 2.3, z],
		],
		color,
	)
	m.made('plant', () =>
		m.round([x, y + 3.6, z], 0.22, 0, 0.55, FEATHER, { sides: 5 }),
	)
}

/** High sloping roof over a `w` by `d` room; `ridge` short of `w` makes it hipped. */
function roof(
	m: Mesher,
	y: number,
	z: number,
	w: number,
	d: number,
	rise: number,
	ridge: number,
	color: string,
	surface: 'thatch' | 'stucco',
) {
	const [ew, ed] = [w + 1, d + 0.9]
	m.made('timber', () =>
		m.box([0, y, z], [ew - 0.2, 0.16, ed - 0.2], PAINT.timber),
	)
	m.made(surface, () => {
		m.frustum([0, y + 0.16, z], [ew, ed], [ew - 0.35, ed - 0.35], 0.28, color)
		m.frustum(
			[0, y + 0.44, z],
			[ew - 0.6, ed - 0.6],
			[ridge, 0.25],
			rise,
			color,
		)
	})
	m.made('timber', () =>
		m.box([0, y + 0.4 + rise, z], [ridge + 0.3, 0.22, 0.34], WOOD),
	)
}

/** The storehouse: plinth, three wide doors onto dim racks, painted piers hung with shields. */
function hall(m: Mesher, band: string) {
	const d = BACK - FRONT
	const mid = (FRONT + BACK) / 2
	const w = 15.6
	m.made('stone', () =>
		m.box([0, 0, mid - 0.2], [16.4, BASE - 0.08, d + 0.8], TEZONTLE),
	)
	m.box([0, BASE - 0.08, mid - 0.2], [16.5, 0.08, d + 0.9], SHADE)
	for (let i = 0; i < 2; i++)
		m.box(
			[0, 0, FRONT - 0.95 + i * 0.15],
			[11, 0.17 * (i + 1), 0.6 - i * 0.3],
			SHADE,
		)
	// Back and end walls, then the dark room.
	m.box([0, BASE, BACK - 0.3], [w, H, 0.6], STUCCO)
	m.box([0, BASE, BACK - 0.02], [w + 0.04, 0.75, 0.08], band)
	for (const side of [-1, 1])
		m.box([side * (w / 2 - 0.3), BASE, mid - 0.3], [0.6, H, d - 0.6], STUCCO)
	const inside = FRONT + 2.2
	m.face(
		[
			[7.2, BASE, inside],
			[-7.2, BASE, inside],
			[-7.2, BASE + H, inside],
			[7.2, BASE + H, inside],
		],
		PAINT.dark,
	)
	const piers = [-7.2, -2.7, 2.7, 7.2]
	for (const [i, x] of piers.entries()) {
		const width = i % 3 ? 1.6 : 1.2
		m.box([x, BASE, FRONT + 0.3], [width, H, 0.6], STUCCO)
		m.box([x, BASE, FRONT + 0.28], [width + 0.08, 0.75, 0.68], band)
		chimalli(m, x, BASE + 1.85, FRONT - 0.06, i * 2 + 1, 0.46)
	}
	m.made('timber', () =>
		m.box([0, BASE + 2.5, FRONT + 0.28], [w, 0.24, 0.7], PAINT.timber),
	)
	m.box([0, BASE + 2.74, FRONT + 0.3], [w - 0.02, H - 2.74, 0.58], band)
	// What shows through the doors.
	for (const x of [-4.95, 0, 4.95]) {
		for (let i = 0; i < 5; i++)
			rod(
				m,
				[x - 1.1 + i * 0.55, BASE, inside - 0.5],
				[x - 1.1 + i * 0.55, BASE + 2.1, inside - 0.15],
				PALE,
				0.035,
			)
		chimalli(m, x, BASE + 1.7, inside - 0.6, x > 0 ? 4 : x < 0 ? 2 : 0, 0.36)
	}
}

/** Packed-earth yard, low street wall with a gate, side walls. */
function yard(m: Mesher, band: string, gate: boolean) {
	m.made('earth', () => m.box([0, 0, -3.3], [17.6, 0.04, 9.4], YARD))
	for (const side of [-1, 1]) {
		m.box([side * 5.45, 0, -7.82], [6.7, 0.8, 0.3], STUCCO)
		m.box([side * 5.45, 0.8, -7.82], [6.74, 0.14, 0.38], band)
		m.box([side * 8.8, 0, -3.3], [0.3, 0.8, 9], STUCCO)
		m.box([side * 8.8, 0.8, -3.3], [0.38, 0.14, 9], band)
		if (gate) {
			m.box([side * 1.85, 0, -7.7], [0.55, 1.5, 0.55], STUCCO)
			m.box([side * 1.85, 1.5, -7.7], [0.66, 0.2, 0.66], band)
		}
	}
}

/** Shields set out on a rail, to dry or to be counted. */
function shieldRail(
	m: Mesher,
	x: number,
	z: number,
	count: number,
	from: number,
) {
	const width = count * 0.95
	m.made('timber', () => {
		for (const side of [-1, 1])
			m.box([x + side * (width / 2), 0, z], [0.12, 1.45, 0.12], PAINT.timber)
		m.box([x, 1.35, z], [width, 0.09, 0.09], PAINT.timber)
	})
	for (let i = 0; i < count; i++)
		chimalli(m, x - width / 2 + 0.475 + i * 0.95, 1.05, z - 0.1, from + i)
}

/** Macuahuitl hung in a row from a beam. */
function clubs(m: Mesher, x: number, z: number, count: number) {
	const width = count * 0.36
	m.made('timber', () => {
		for (const side of [-1, 1])
			m.box(
				[x + side * (width / 2 + 0.1), 0, z],
				[0.12, 1.9, 0.12],
				PAINT.timber,
			)
		m.box([x, 1.8, z], [width + 0.3, 0.1, 0.12], PAINT.timber)
	})
	for (let i = 0; i < count; i++)
		macuahuitl(m, x - width / 2 + 0.18 + i * 0.36, 0.7, z)
}

export const armoury: HouseModel = {
	w: 18,
	d: 16,
	variants: [
		// Ward tlacochcalco: hipped thatch, spear racks, knappers under a shade.
		(m) => {
			yard(m, RED, true)
			hall(m, RED)
			roof(m, BASE + H, 4.3, 15.6, 5.4, 2.9, 10.5, PAINT.thatch, 'thatch')
			rack(m, -6, 0, -0.6, 3.8, 9)
			shieldRail(m, -6, -3.4, 3, 0)
			for (let i = 0; i < 2; i++)
				armour(m, -7.2 + i * 1.5, 0, -5.9, i ? BLUE : RED)
			darts(m, -4, 0, -5.8, 1)
			ramada(m, 6.3, -3.2, 4.2, 4.6)
			knapper(m, 5.4, -4.4, 4)
			knapper(m, 6.6, -2, 9)
			clubs(m, 6.2, -6.8, 6)
			// New shields laid out flat, so the trade reads from above.
			for (const [i, x] of [4.3, 5.7, 7.1].entries()) {
				const [ground, device] = DEVICES[i]!
				m.round([x, 0.04, 0], 0.55, 0.55, 0.08, ground, { sides: 8 })
				m.round([x, 0.12, 0], 0.22, 0.22, 0.05, device, { sides: 6 })
			}
			for (const side of [-1, 1])
				standard(m, side * 1.85, 1.7, -7.7, side < 0 ? RED : OCHRE)
		},
		// Workshop: gabled roof, shafts drying, shield and dart makers.
		(m) => {
			yard(m, OCHRE, false)
			hall(m, OCHRE)
			roof(m, BASE + H, 4.3, 15.6, 5.4, 2.5, 15.6, PAINT.thatch, 'thatch')
			ramada(m, -6.3, -3.2, 4.2, 4.6)
			knapper(m, -6.9, -4.5, 2)
			knapper(m, -5.8, -2, 6)
			// Shafts leaning on a rail to season straight.
			m.made('timber', () => {
				for (const x of [4, 8.2])
					m.box([x, 0, -0.5], [0.14, 1.8, 0.14], PAINT.timber)
				m.box([6.1, 1.7, -0.5], [4.4, 0.1, 0.12], PAINT.timber)
			})
			for (let i = 0; i < 14; i++)
				rod(
					m,
					[4.3 + i * 0.28, 0, -1.2],
					[4.3 + i * 0.28, 2.5, -0.2],
					PALE,
					0.035,
				)
			shieldRail(m, 6.2, -3.5, 3, 2)
			for (let i = 0; i < 3; i++) darts(m, 5 + i * 1.3, 0, -5.9, i + 3)
			clubs(m, -6.3, -6.8, 5)
			armour(m, -8, 0, -0.2, OCHRE)
		},
		// Armoury at a gate: an upper arms room over the entrance, plastered sloping roof.
		(m) => {
			yard(m, RED, false)
			hall(m, BLUE)
			roof(m, BASE + H, 4.3, 15.6, 5.4, 2.4, 10.5, RED, 'stucco')
			for (const side of [-1, 1]) {
				m.box([side * 2.75, 0, -6.7], [1.7, 2.9, 2.2], STUCCO)
				m.box([side * 2.75, 0, -6.7], [1.8, 0.75, 2.3], RED)
			}
			m.made('timber', () =>
				m.box([0, 2.9, -6.7], [7.3, 0.3, 2.4], PAINT.timber),
			)
			m.box([0, 3.2, -6.3], [7, 2, 1.4], STUCCO)
			for (const x of [-3.25, -1.1, 1.1, 3.25])
				m.box([x, 3.2, -7.45], [0.5, 2, 0.9], STUCCO)
			m.box([0, 4.85, -7.45], [7, 0.35, 0.92], RED)
			m.face(
				[
					[3.2, 3.2, -7.02],
					[-3.2, 3.2, -7.02],
					[-3.2, 4.85, -7.02],
					[3.2, 4.85, -7.02],
				],
				PAINT.dark,
			)
			for (const [i, x] of [-2.2, 0, 2.2].entries())
				chimalli(m, x, 3.95, -7.15, i + 1, 0.45)
			roof(m, 5.2, -6.7, 6.8, 1.7, 1.5, 4.6, RED, 'stucco')
			rack(m, -6, 0, -0.6, 3.8, 9)
			rack(m, 6, 0, -0.6, 3.8, 9)
			clubs(m, -6.3, -4, 6)
			for (let i = 0; i < 3; i++)
				armour(m, 4.8 + i * 1.4, 0, -4, i % 2 ? BLUE : RED)
			darts(m, -5, 0, -6.4, 7)
			darts(m, -6.5, 0, -6.4, 8)
		},
	],
	plain(m) {
		m.made('stone', () => m.box([0, 0, 4.1], [16.4, BASE, 6.2], TEZONTLE))
		m.box([0, BASE, 4.3], [15.6, H, 5.4], STUCCO)
		m.made('thatch', () =>
			m.frustum(
				[0, BASE + H, 4.3],
				[16.6, 6.3],
				[10.5, 0.3],
				3.2,
				PAINT.thatch,
			),
		)
		m.made('earth', () => m.box([0, 0, -3.3], [17.6, 0.04, 9.4], YARD))
		for (const side of [-1, 1])
			m.box([side * 5.45, 0, -7.82], [6.7, 0.9, 0.3], STUCCO)
	},
	// Clear in all variants: the middle of the yard and the gate passage.
	zones: [
		{
			x: 0,
			z: -2.4,
			w: 6.6,
			d: 4.6,
			y: 0.04,
			people: 5,
			mix: { warrior: 45, commoner: 30, porter: 15, noble: 10 },
			still: 0.55,
		},
		{
			x: 0,
			z: -6.7,
			w: 2.4,
			d: 1.2,
			y: 0.04,
			people: 1,
			mix: { warrior: 100 },
			still: 0.9,
			facing: Math.PI / 2,
		},
	],
}
