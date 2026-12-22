import {
	BoxGeometry,
	ConeGeometry,
	CylinderGeometry,
	ExtrudeGeometry,
	IcosahedronGeometry,
	Shape,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Front faces south (+z): INAH, the rooms were entered from an open plaza to the south.
// Massing follows the museum's polychrome model at Centro Cultural de España.
const C = {
	stucco: '#e9e1d0',
	roof: '#ded5c2',
	floor: '#cfc3aa',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	dark: '#2b211b',
	timber: '#6b4a2f',
	basalt: '#6f6a63',
	andesite: '#a8877c',
	clay: '#8f5a42',
	clayLight: '#c9b59a',
	leaf: '#55663a',
	maguey: '#6f8466',
	straw: '#b59a58',
	soil: '#5c4630',
}

type Rect = readonly [x0: number, x1: number, z0: number, z1: number]

/** Floor of the platform the ranges stand on. */
const BASE = 0.9
/** Underside of the main roof. */
const EAVE = 5.1
const ROOF = 5.4
const CORNICE = 5.75

const COURT: Rect = [-12, 12, -17, 8]
const PATIOS = [-22, 22].flatMap((x) => [-8.5, 4.5].map((z) => [x, z] as const))
/** Opening of each small courtyard and the depth of the porches round it. */
const PW = 9
const PD = 7
const PORCH = 1.8
const DOORS = [-22, 22]

const patioHoles = PATIOS.map(([x, z]): Rect => [
	x - PW / 2,
	x + PW / 2,
	z - PD / 2,
	z + PD / 2,
])

const wallVoids: Rect[] = [
	COURT,
	[-9, 9, 8, 13],
	[-14.2, -12, -10, 7],
	[12, 14.2, -10, 7],
	...patioHoles.flatMap(([x0, x1, z0, z1]): Rect[] => [
		[x0 - PORCH, x1 + PORCH, z0, z1],
		[x0, x1, z0 - PORCH, z1 + PORCH],
	]),
	...DOORS.map((x): Rect => [x - 1.2, x + 1.2, 11, 13]),
]

/** A solid filling `area` except the voids. */
function mass(
	m: Mesher,
	[ax, bx, az, bz]: Rect,
	voids: Rect[],
	y0: number,
	y1: number,
	color: string,
) {
	const cuts = (a: number, b: number, i: 0 | 2) =>
		[...new Set([a, b, ...voids.flatMap((v) => [v[i], v[i === 0 ? 1 : 3]])])]
			.filter((n) => n >= a && n <= b)
			.toSorted((p, q) => p - q)
	const xs = cuts(ax, bx, 0)
	const zs = cuts(az, bz, 2)
	for (let j = 1; j < zs.length; j++) {
		const z = (zs[j - 1]! + zs[j]!) / 2
		let from: number | undefined
		for (let i = 1; i <= xs.length; i++) {
			const x = i < xs.length ? (xs[i - 1]! + xs[i]!) / 2 : 0
			const solid =
				i < xs.length &&
				!voids.some((v) => x > v[0] && x < v[1] && z > v[2] && z < v[3])
			if (solid) from ??= xs[i - 1]!
			else if (from !== undefined) {
				const to = xs[i - 1]!
				m.box(
					[(from + to) / 2, y0, z],
					[to - from, y1 - y0, zs[j]! - zs[j - 1]!],
					color,
				)
				from = undefined
			}
		}
	}
}

/** Painted dado and frieze on a wall face; local +z looks out of the wall. */
function paint(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	length: number,
	y = BASE,
	high = EAVE - BASE,
) {
	m.at(x, y, z, angle, () => {
		const band = (from: number, h: number, color: string, proud: number) =>
			m.box([0, from, proud / 2], [length, h, proud], color)
		band(0.22, 0.85, C.red, 0.06)
		band(1.17, 0.28, C.ochre, 0.06)
		band(high - 0.85, 0.3, C.blue, 0.06)
		band(high - 0.45, 0.45, C.red, 0.12)
		m.detail(() => {
			band(0, 0.22, C.dark, 0.1)
			band(1.07, 0.1, C.stucco, 0.1)
			band(high - 0.55, 0.1, C.stucco, 0.1)
		})
	})
}

/**
 * A porch cut into a wall: local +z looks out, the back wall stands at -depth.
 * Square masonry pillars carry a timber lintel.
 */
function porch(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	length: number,
	depth: number,
	{ y = BASE, high = EAVE - BASE, back = true, doors = 1 } = {},
) {
	m.at(x, y, z, angle, () => {
		const lintel = high - 0.95
		const bays = Math.max(2, Math.round(length / 2.7))
		for (let i = 0; i <= bays; i++) {
			const px = (i / bays - 0.5) * (length - 0.6)
			m.box([px, 0, -0.35], [0.55, lintel, 0.55], C.stucco)
			m.box([px, 0, -0.35], [0.62, 1, 0.62], C.red)
			m.detail(() =>
				m.box([px, lintel - 0.18, -0.35], [0.85, 0.16, 0.7], C.timber),
			)
		}
		m.made('timber', () =>
			m.box([0, lintel, -0.35], [length, 0.3, 0.6], C.timber),
		)
		m.box([0, lintel + 0.3, -0.35], [length, 0.65, 0.5], C.stucco)
		m.box([0, lintel + 0.42, -0.07], [length, 0.4, 0.08], C.red)
		m.box([0, 0, -depth / 2], [length, 0.04, depth], C.floor)
		if (!back) return
		m.detail(() => {
			for (const [from, h, color] of [
				[0, 0.9, C.red],
				[0.9, 0.2, C.ochre],
				[lintel - 0.35, 0.3, C.blue],
			] as const)
				m.box([0, from, -depth + 0.035], [length, h, 0.07], color)
		})
		for (let i = 0; i < doors; i++) {
			const px = ((i + 0.5) / doors - 0.5) * length
			m.box([px, 0.04, -depth + 0.06], [1.5, 2.3, 0.12], C.dark)
			m.detail(() => {
				for (const side of [-1, 1])
					m.box([px + side * 0.87, 0, -depth + 0.1], [0.24, 2.4, 0.2], C.stucco)
				m.made('timber', () =>
					m.box([px, 2.4, -depth + 0.12], [2.3, 0.25, 0.24], C.timber),
				)
			})
		}
		m.detail(() => {
			// Roof beam ends over the lintel.
			for (let t = -length / 2 + 0.5; t < length / 2; t += 0.9)
				m.made('timber', () =>
					m.box([t, lintel + 0.9, -0.02], [0.2, 0.2, 0.3], C.timber),
				)
		})
	})
}

/** Red cornice running round a rectangle of roof edge. */
function cornice(
	m: Mesher,
	[x0, x1, z0, z1]: Rect,
	outward: 1 | -1,
	sides: string,
) {
	const o = 0.12 * outward
	const put = (x: number, z: number, w: number, d: number) => {
		m.detail(() => m.box([x, EAVE, z], [w, 0.14, d], C.stucco))
		m.box(
			[x, EAVE + 0.14, z],
			[w + 0.08, CORNICE - EAVE - 0.14, d + 0.08],
			C.red,
		)
	}
	const w = x1 - x0 + outward * 0.84
	const d = z1 - z0 - outward * 0.44
	if (sides.includes('n')) put((x0 + x1) / 2, z0 - o, w, 0.6)
	if (sides.includes('s')) put((x0 + x1) / 2, z1 + o, w, 0.6)
	if (sides.includes('w')) put(x0 - o, (z0 + z1) / 2, 0.6, d)
	if (sides.includes('e')) put(x1 + o, (z0 + z1) / 2, 0.6, d)
}

// Outline of an excavated clay merlon (cut conch), traced in pixels of the museum photo.
const PX = 1 / 320
const at = (px: number, py: number) =>
	[(px - 280) * PX, (640 - py) * PX] as const

const merlonShape = new Shape()
;(
	[
		[215, 700],
		[215, 575],
		[100, 545],
		[118, 470],
		[112, 390],
		[85, 325],
		[150, 342],
		[190, 297],
		[268, 295],
		[228, 205],
		[232, 115],
		[275, 62],
		[328, 40],
		[336, 68],
		[285, 112],
		[278, 185],
		[322, 295],
		[375, 318],
		[443, 310],
		[430, 350],
		[478, 350],
		[440, 415],
		[484, 450],
		[428, 505],
		[440, 562],
		[345, 560],
		[345, 700],
	] as const
).forEach(([px, py], i) => {
	const [x, y] = at(px, py)
	if (i) merlonShape.lineTo(x, y)
	else merlonShape.moveTo(x, y)
})
const merlonGeometry = new ExtrudeGeometry(merlonShape, {
	depth: 0.16,
	bevelEnabled: false,
}).translate(0, 0, -0.08)

type XY = readonly [number, number]

const coil = (turns: number, steps: number, radius: (t: number) => number) =>
	Array.from({ length: steps + 1 }, (_, i): XY => {
		const a = (i / steps) * turns * Math.PI * 2
		const r = radius(i / steps) * PX
		const [x, y] = at(290, 432)
		return [x + Math.cos(a) * r, y + Math.sin(a) * r]
	})
/** Ridges of the carved face: spiral, ring and the rising tip. */
const RIDGES: [XY[], number][] = [
	[coil(2.25, 16, (t) => 12 + t * 72), 0.04],
	[coil(1, 12, () => 112), 0.035],
	[[at(270, 315), at(252, 190), at(262, 110), at(322, 55)], 0.035],
]
const KNOBS: XY[] = [
	...coil(1, 11, () => 135),
	...coil(1, 7, () => 52),
	at(258, 250),
	at(250, 190),
	at(258, 130),
	at(105, 330),
	at(92, 420),
	at(108, 535),
	at(440, 330),
	at(458, 430),
	at(428, 545),
	at(245, 590),
	at(315, 590),
	at(245, 640),
	at(315, 640),
]

function relief(m: Mesher) {
	for (const [points, wide] of RIDGES)
		for (let i = 1; i < points.length; i++) {
			const [ax, ay] = points[i - 1]!
			const [bx, by] = points[i]!
			m.add(
				new BoxGeometry(Math.hypot(bx - ax, by - ay) + wide, wide, 0.07),
				[(ax + bx) / 2, (ay + by) / 2, 0.1],
				C.clayLight,
				{ turn: [0, 0, Math.atan2(by - ay, bx - ax)] },
			)
		}
	for (const [x, y] of KNOBS)
		m.add(new ConeGeometry(0.055, 0.1, 4, 1, true), [x, y, 0.12], C.clayLight, {
			turn: [Math.PI / 2, 0, 0],
		})
}

/** Merlons along a roof edge, their carved face turned to `angle`. */
function crest(
	m: Mesher,
	[ax, az]: XY,
	[bx, bz]: XY,
	angle: number,
	carved: boolean,
) {
	const count = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3.5))
	for (let i = 0; i < count; i++) {
		const t = (i + 0.5) / count
		m.at(ax + (bx - ax) * t, CORNICE, az + (bz - az) * t, angle, () => {
			m.made('earth', () => {
				m.add(merlonGeometry, [0, 0, 0], C.clay)
				if (carved) m.detail(() => relief(m))
			})
		})
	}
}

/** Hourglass stone brazier with a fire kept burning. */
function brazier(m: Mesher, x: number, y: number, z: number) {
	m.round([x, y, z], 0.55, 0.34, 0.55, C.stucco, { sides: 10 })
	m.round([x, y + 0.55, z], 0.34, 0.66, 0.6, C.stucco, { sides: 10 })
	m.round([x, y + 0.5, z], 0.42, 0.42, 0.14, C.red, { sides: 10 })
	m.round([x, y + 1.15, z], 0.7, 0.7, 0.12, C.red, { sides: 10, top: C.dark })
	m.detail(() => {
		for (const [dx, dz, h] of [
			[0, 0, 0.55],
			[0.22, 0.12, 0.35],
			[-0.18, -0.16, 0.4],
		] as const)
			m.round([x + dx, y + 1.27, z + dz], 0.16, 0, h, '#e8862c', { sides: 5 })
	})
}

function shrub(m: Mesher, x: number, z: number, size: number) {
	m.box([x, 0, z], [1.5, 0.35, 1.5], C.stucco, { top: C.soil })
	m.made('timber', () =>
		m.round([x, 0.35, z], 0.14, 0.09, size * 1.1, C.timber, { sides: 6 }),
	)
	m.made('plant', () => {
		for (const [dx, dy, dz, r] of [
			[0, 1.35, 0, 0.62],
			[0.35, 1, 0.2, 0.45],
			[-0.3, 1.05, -0.25, 0.42],
		] as const)
			m.add(
				new IcosahedronGeometry(r * size, 0),
				[x + dx * size, 0.35 + dy * size, z + dz * size],
				C.leaf,
				{ scale: [1, 0.85, 1] },
			)
	})
}

function maguey(m: Mesher, x: number, y: number, z: number, seed: number) {
	const rand = random(seed)
	m.made('plant', () => {
		for (let i = 0; i < 11; i++) {
			const a = i * 2.4
			const lean = 0.25 + rand() * 0.8
			const len = 0.7 + rand() * 0.5
			const out = (Math.sin(lean) * len) / 2
			m.add(
				new ConeGeometry(0.1, len, 4),
				[
					x + Math.sin(a) * out,
					y + (Math.cos(lean) * len) / 2,
					z + Math.cos(a) * out,
				],
				C.maguey,
				{ turn: [Math.cos(a) * lean, 0, -Math.sin(a) * lean] },
			)
		}
	})
}

function jar(m: Mesher, x: number, y: number, z: number) {
	m.made('earth', () => {
		m.round([x, y, z], 0.18, 0.34, 0.28, C.clay, { sides: 8 })
		m.round([x, y + 0.28, z], 0.34, 0.14, 0.25, C.clay, { sides: 8 })
		m.round([x, y + 0.53, z], 0.14, 0.19, 0.14, C.clay, {
			sides: 8,
			top: C.dark,
		})
	})
}

/** Grass ball stuck with the maguey thorns of the pupils' penance. */
function thornBall(m: Mesher, x: number, y: number, z: number) {
	m.made('thatch', () =>
		m.add(new IcosahedronGeometry(0.28, 1), [x, y + 0.2, z], C.straw, {
			scale: [1, 0.8, 1],
		}),
	)
	for (let i = 0; i < 6; i++) {
		const a = i * 1.05
		m.add(
			new CylinderGeometry(0.008, 0.02, 0.34, 3),
			[x + Math.cos(a) * 0.16, y + 0.5, z + Math.sin(a) * 0.16],
			i % 2 ? C.red : C.dark,
			{ turn: [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45] },
		)
	}
}

/** Grass broom leaning on a wall: sweeping was the pupils' daily task. */
function broom(m: Mesher, x: number, y: number, z: number, lean: number) {
	m.made('timber', () =>
		m.add(
			new CylinderGeometry(0.025, 0.025, 1.3, 5),
			[x, y + 0.85, z],
			C.timber,
			{ turn: [0, 0, lean] },
		),
	)
	m.made('thatch', () =>
		m.add(
			new ConeGeometry(0.17, 0.55, 7),
			[x + Math.sin(lean) * 0.6, y + 0.27, z],
			C.straw,
			{ turn: [0, 0, lean] },
		),
	)
}

/** A stair climbing north (-z) from z, with sloped side ramps. */
function stair(
	m: Mesher,
	[x, y, z]: readonly [number, number, number],
	width: number,
	steps: number,
	[rise, tread]: XY,
	color: string,
	rails: boolean,
) {
	const run = steps * tread
	for (let i = 0; i < steps; i++)
		m.box(
			[x, y + i * rise, z - (i * tread + run) / 2],
			[width, rise, run - i * tread],
			color,
		)
	if (!rails) return
	const h = steps * rise
	for (const side of [-1, 1]) {
		const a = x + side * (width / 2 + 0.3) - 0.3
		const b = a + 0.6
		m.loft(
			[
				[a, y, z - run],
				[b, y, z - run],
				[b, y, z + 0.15],
				[a, y, z + 0.15],
			],
			[
				[a, y + h + 0.3, z - run],
				[b, y + h + 0.3, z - run],
				[b, y + 0.3, z + 0.15],
				[a, y + 0.3, z + 0.15],
			],
			C.stucco,
		)
		m.box([a + 0.3, y + h + 0.3, z - run + 0.25], [0.7, 0.45, 0.5], C.red)
	}
}

export const calmecac: LandmarkModel = {
	draw(m) {
		const rand = random(1486)

		// Plaza of basalt slabs to the south (INAH).
		m.made('stone', () => {
			m.box([0, 0, 18.5], [69, 0.03, 7], C.basalt)
			m.detail(() => {
				for (let row = 0; row < 4; row++)
					for (let i = 0; i < 30; i++)
						m.box(
							[-33.4 + i * 2.29 + (row % 2) * 0.5, 0, 15.9 + row * 1.72],
							[2.18, 0.06 + rand() * 0.02, 1.62],
							['#77726a', '#6a655e', '#807970'][Math.floor(rand() * 3)]!,
						)
			})
		})

		// Platform, its andesite stair and the carved bench at its foot.
		m.box([0, 0, -2], [68, BASE, 34], C.stucco, { top: C.floor })
		m.made('stone', () => {
			stair(m, [0, 0, 16], 18, 3, [0.3, 0.33], C.andesite, false)
			for (const side of [-1, 1]) {
				m.box([side * 21.5, 0, 15.35], [24, 0.42, 0.7], C.andesite)
				m.box([side * 21.5, 0.42, 15.35], [24.2, 0.1, 0.82], C.basalt)
			}
		})
		for (const side of [-1, 1])
			m.box([side * 21.5, 0.6, 15.04], [24, 0.2, 0.08], C.red)

		// Ranges, porches and doorways.
		mass(m, [-32, 32, -17, 13], wallVoids, BASE, EAVE, C.stucco)
		mass(m, [-32, 32, -17, 13], [COURT, ...patioHoles], EAVE, ROOF, C.roof)

		for (const side of [-1, 1]) {
			const inward = (-side * Math.PI) / 2
			// South front, either side of the entrance and the two side doors.
			paint(m, side * 14.9, 13, 0, 11.8)
			paint(m, side * 27.6, 13, 0, 8.8)
			paint(m, side * 32, -2, -inward, 30)
			paint(m, side * 22, -17, Math.PI, 20)
			// Court walls north and south of the side porches.
			paint(m, side * 12, -13.5, inward, 7)
			paint(m, side * 12, 7.5, inward, 1)
			paint(m, side * 10.5, 8, Math.PI, 3)
			porch(m, side * 12, -1.5, inward, 17, 2.2, { doors: 3 })
			// Inner faces of the entrance hall.
			paint(m, side * 9, 10.5, inward, 5)
		}

		for (const x of DOORS) {
			m.box([x, BASE, 11.06], [2.4, 2.4, 0.12], C.dark)
			m.made('timber', () =>
				m.box([x, BASE + 2.4, 12.85], [2.9, 0.3, 0.4], C.timber),
			)
			m.box([x, BASE + 2.7, 12], [2.4, EAVE - BASE - 2.7, 1.96], C.stucco)
			m.box([x, EAVE - 0.45, 13.04], [2.4, 0.45, 0.12], C.red)
			m.box([x, EAVE - 0.85, 13.02], [2.4, 0.3, 0.08], C.blue)
			// Cloth tied back in the doorway.
			m.box([x - 0.75, BASE + 0.5, 12.7], [0.7, 1.9, 0.08], C.ochre)
			m.box([x - 0.75, BASE + 0.8, 12.72], [0.72, 0.25, 0.1], C.red)
		}

		// Entrance hall: pillars on both faces and down the middle.
		porch(m, 0, 13, 0, 18, 5, { back: false })
		porch(m, 0, 8, Math.PI, 18, 0.7, { back: false })
		for (let i = 1; i < 6; i++) {
			const x = (i / 6 - 0.5) * 17.4
			m.box([x, BASE, 10.5], [0.5, EAVE - BASE, 0.5], C.stucco)
			m.box([x, BASE, 10.5], [0.6, 0.9, 0.6], C.red)
		}

		PATIOS.forEach(([x, z], i) => {
			for (const [px, pz, angle, length] of [
				[x, z - PD / 2, 0, PW],
				[x, z + PD / 2, Math.PI, PW],
				[x - PW / 2, z, Math.PI / 2, PD],
				[x + PW / 2, z, -Math.PI / 2, PD],
			] as const)
				porch(m, px, pz, angle, length, PORCH)
			cornice(m, [x - PW / 2, x + PW / 2, z - PD / 2, z + PD / 2], -1, 'nswe')
			m.box([x, BASE, z], [PW - 1.4, 0.06, PD - 1.4], C.floor)
			if (i % 2) {
				// Garden bed.
				m.box([x, BASE, z], [4.6, 0.2, 3], C.stucco, { top: C.soil })
				for (let k = 0; k < 4; k++)
					maguey(
						m,
						x - 1.5 + k,
						BASE + 0.2,
						z + (k % 2 ? 0.6 : -0.6),
						i * 9 + k,
					)
			} else {
				// Basin under the roof opening, as in the House of the Eagles.
				m.box([x, BASE, z], [4, 0.14, 3], C.red)
				m.box([x, BASE, z], [3.4, 0.18, 2.4], '#8c9c94')
			}
			m.detail(() => {
				jar(m, x - 3.3, BASE + 0.04, z - 2.3)
				jar(m, x - 2.6, BASE + 0.04, z - 2.6)
				broom(m, x + 3.6, BASE, z + 2.6, -0.2)
				m.made('thatch', () =>
					m.box([x + 2.6, BASE + 0.06, z - 2.4], [2, 0.05, 1], C.straw),
				)
			})
		})

		// Roof edges and their crest of shell merlons.
		cornice(m, [-32, 32, -17, 13], 1, 'swe')
		cornice(m, [-32, -12.9, -17, 13], 1, 'n')
		cornice(m, [12.9, 32, -17, 13], 1, 'n')
		cornice(m, COURT, -1, 'swe')
		crest(m, [-31.8, 13.1], [31.8, 13.1], 0, true)
		crest(m, [-11.8, 8.1], [11.8, 8.1], Math.PI, true)
		for (const side of [-1, 1]) {
			const inward = (-side * Math.PI) / 2
			crest(m, [side * 32.1, -16.5], [side * 32.1, 12], -inward, false)
			crest(m, [side * 12.1, -12.5], [side * 12.1, 7], inward, true)
			crest(m, [side * 13, -17.1], [side * 31, -17.1], Math.PI, false)
		}

		// The raised hall closing the court on the north, with its broad stair.
		const top = 3
		const roof = 6.6
		m.box([0, 0, -17.5], [24, top, 9], C.stucco, { top: C.floor })
		stair(m, [0, BASE, -11], 14, 7, [0.3, 0.29], C.stucco, true)
		for (const side of [-1, 1]) {
			paint(m, side * 9.9, -13, 0, 4.1, BASE, top - BASE)
			m.box([side * 11, top, -15.6], [2, roof - top, 4.8], C.stucco)
			paint(m, side * 11, -13.2, 0, 2, top, roof - top)
			paint(m, side * 12, -17.6, (side * Math.PI) / 2, 8.8, top, roof - top)
		}
		m.box([0, top, -20], [24, roof - top, 4], C.stucco)
		paint(m, 0, -22, Math.PI, 24, top, roof - top)
		paint(m, 0, -22, Math.PI, 24, 0, top)
		porch(m, 0, -13.2, 0, 20, 4.8, { y: top, high: roof - top, doors: 3 })
		m.box([0, roof, -17.6], [24, 0.3, 8.7], C.roof)
		let y = roof
		for (const [h, grow, color] of [
			[0.22, 0.3, C.ochre],
			[0.22, 0.4, C.blue],
			[0.14, 0.5, C.stucco],
			[0.55, 0.62, C.red],
		] as const) {
			m.box([0, y, -13.3], [24 + grow * 2, h, 0.6], color)
			m.box([0, y, -21.7], [24 + grow * 2, h, 0.6], color)
			for (const side of [-1, 1])
				m.box([side * (11.7 + grow / 2), y, -17.5], [0.6 + grow, h, 7.8], color)
			y += h
		}

		// Small platform with its own stair in the middle of the court.
		m.box([0, BASE, -3], [8, 0.95, 5], C.stucco, { top: C.floor })
		m.box([0, BASE + 0.95, -3], [8.3, 0.25, 5.3], C.red, { top: C.floor })
		stair(m, [0, BASE, 0.7], 3, 4, [0.3, 0.3], C.stucco, true)
		brazier(m, 0, BASE + 1.2, -3.6)

		for (const side of [-1, 1]) {
			brazier(m, side * 8.5, BASE, -10.2)
			brazier(m, side * 10.3, 0.06, 16.3)
			shrub(m, side * 12.5, 17.4, 1.15)
			shrub(m, side * 16.5, 17.4, 0.95)
			// Paper banners before the upper hall.
			m.made('timber', () =>
				m.round([side * 8.6, top, -13.1], 0.07, 0.05, 4.2, C.timber, {
					sides: 6,
				}),
			)
			m.box([side * 8.6 + 0.45, top + 2.2, -13.05], [0.75, 1.8, 0.05], C.stucco)
			m.box([side * 8.6 + 0.45, top + 2.9, -13.05], [0.77, 0.3, 0.12], C.blue)
		}

		m.detail(() => {
			for (const side of [-1, 1]) {
				thornBall(m, side * 2.6, BASE + 1.2, -1.8)
				broom(m, side * 9.6, BASE, 7.6, side * 0.18)
				broom(m, side * 10.3, BASE, 7.5, side * 0.25)
				jar(m, side * 11.2, BASE, -10.4)
				for (let k = 0; k < 3; k++)
					maguey(m, side * (28 + k * 2), 0.05, 16.6, k + side + 5)
				// Firewood brought for the braziers.
				m.made('timber', () => {
					for (let k = 0; k < 14; k++)
						m.add(
							new CylinderGeometry(0.09, 0.11, 1.3, 5),
							[
								side * 27 + (k % 5) * 0.22 + Math.floor(k / 5) * 0.11,
								0.62 + Math.floor(k / 5) * 0.19,
								15.35,
							],
							C.timber,
							{ turn: [Math.PI / 2, 0, 0] },
						)
				})
				// Rain spouts and the water stains beneath them.
				for (const z of [-11, -2, 7]) {
					m.made('stone', () =>
						m.box([side * 32.4, EAVE - 0.2, z], [0.8, 0.18, 0.32], C.basalt),
					)
					m.box([side * 32.02, 2.45, z], [0.03, 1.8, 0.22], '#b9ac93')
				}
				// Rain and hand grime low on the front and side walls.
				for (let i = 0; i < 9; i++) {
					m.box(
						[side * (10 + rand() * 9), BASE + 1.45, 13.01],
						[0.5 + rand(), 0.15 + rand() * 0.5, 0.02],
						'#dcd2bd',
					)
					m.box(
						[side * 32.01, BASE + 1.45, -15 + i * 3 + rand()],
						[0.02, 0.15 + rand() * 0.6, 0.4 + rand()],
						'#dcd2bd',
					)
				}
				// Carved slabs let into the bench.
				for (let x = 10.6; x < 33; x += 1.4) {
					m.box([side * x, 0.08, 15.72], [0.95, 0.28, 0.05], '#8d6f66')
					m.box([side * x, 0.14, 15.76], [0.35, 0.16, 0.04], C.andesite)
				}
			}
		})
	},
	zones: [
		{
			x: -23,
			z: 18.8,
			w: 9,
			d: 3.6,
			people: 6,
			mix: { noble: 4, porter: 2, priest: 1 },
			still: 0.4,
		},
		{
			x: 23,
			z: 18.8,
			w: 9,
			d: 3.6,
			people: 4,
			mix: { noble: 4, priest: 1 },
			still: 0.5,
		},
		{
			x: -8,
			z: -2,
			w: 4.5,
			d: 12,
			y: BASE,
			people: 9,
			mix: { noble: 7, priest: 2 },
			still: 0.4,
		},
		{
			x: 8,
			z: -2,
			w: 4.5,
			d: 12,
			y: BASE,
			people: 7,
			mix: { noble: 5, priest: 2 },
			still: 0.6,
		},
		{
			x: 0,
			z: -15.6,
			w: 14,
			d: 2,
			y: 3.04,
			people: 3,
			mix: { priest: 1 },
			still: 0.9,
			facing: -Math.PI / 2,
		},
	],
}
