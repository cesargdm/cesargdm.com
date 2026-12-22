import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const STUCCO = '#e9e1d0'
const FLOOR = '#d3c4a6'
const GRIME = '#c3b398'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const OBSIDIAN = '#1d2024'
const WOOD = '#8a6540'
const PALE = '#b99566'
const COTTON = '#e4ddc9'
const FEATHER = '#3e7a55'
const BASALT = '#6a6560'

/** Floor of the portico, top of the lower storey, floor above, roof. */
const BASE = 1.2
const CEIL = 4.5
const UP = 4.9
const ROOF = 7.7
/** Front of the walls (west), back, half length. */
const FRONT = -10.4
const BACK = 12.4
const END = 19.4
/** Wall behind the portico. */
const INNER = -6

type P = [number, number, number]

/** Box from its two extents in x, y and z. */
function block(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z0: number,
	z1: number,
	color: string,
	top?: string,
) {
	m.box(
		[(x0 + x1) / 2, y0, (z0 + z1) / 2],
		[x1 - x0, y1 - y0, z1 - z0],
		color,
		top ? { top } : undefined,
	)
}

/** Runs `draw` on a wall face: local +x along it, +z out of it. */
function face(
	m: Mesher,
	side: 'w' | 'e' | 'n' | 's',
	at: number,
	draw: () => void,
) {
	if (side === 'w') m.at(at, 0, 0, -Math.PI / 2, draw)
	else if (side === 'e') m.at(at, 0, 0, Math.PI / 2, draw)
	else if (side === 's') m.at(0, 0, at, 0, draw)
	else m.at(0, 0, at, Math.PI, draw)
}

/** Flat regular polygon facing local +z. */
function disc(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	color: string,
	sides = 10,
) {
	m.face(
		Array.from({ length: sides }, (_, i): P => {
			const a = (i / sides) * Math.PI * 2
			return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]
		}),
		color,
	)
}

/** Flat quad or triangle facing local +z, from [x, y] pairs listed anticlockwise. */
function plate(
	m: Mesher,
	z: number,
	points: [number, number][],
	color: string,
) {
	m.face(
		points.map(([x, y]): P => [x, y, z]),
		color,
	)
}

/** A dart from (x0, y0) to (x1, y1) with its point at the far end and fletching. */
function dart(
	m: Mesher,
	z: number,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
) {
	const length = Math.hypot(x1 - x0, y1 - y0)
	const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length]
	// `a` along the shaft, `b` to its left.
	const p = (a: number, b: number): [number, number] => [
		x0 + ux * a - uy * b,
		y0 + uy * a + ux * b,
	]
	plate(
		m,
		z,
		[p(0, -0.025), p(length, -0.025), p(length, 0.025), p(0, 0.025)],
		STUCCO,
	)
	plate(
		m,
		z + 0.004,
		[p(length - 0.04, -0.09), p(length + 0.22, 0), p(length - 0.04, 0.09)],
		OBSIDIAN,
	)
	plate(
		m,
		z + 0.004,
		[p(0.02, -0.1), p(0.26, -0.025), p(0.26, 0.025), p(0.02, 0.1)],
		OCHRE,
	)
}

const DEVICES = [
	[STUCCO, RED],
	[OCHRE, BLUE],
	[BLUE, STUCCO],
	[RED, OCHRE],
] as const

/** Round feather-fringed shield after the tribute shields of Codex Mendoza. */
function chimalli(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	kind: number,
	r = 0.42,
) {
	const [ground, device] = DEVICES[kind % DEVICES.length]!
	disc(m, x, y, z, r + 0.05, BLACK)
	disc(m, x, y, z + 0.015, r, ground)
	if (kind % 2) disc(m, x, y, z + 0.03, r * 0.45, device, 6)
	else
		for (const dy of [-0.35, 0.12])
			plate(
				m,
				z + 0.03,
				[
					[x - r * 0.65, y + dy * r],
					[x + r * 0.65, y + dy * r],
					[x + r * 0.65, y + (dy + 0.24) * r],
					[x - r * 0.65, y + (dy + 0.24) * r],
				],
				device,
			)
	for (let i = 0; i < 5; i++) {
		const fx = x + (i - 2) * r * 0.4
		const top = y - Math.sqrt(r * r - (fx - x) ** 2) * 0.92
		plate(
			m,
			z - 0.005,
			[
				[fx - 0.06, top - r * 0.6],
				[fx + 0.06, top - r * 0.6],
				[fx + 0.05, top],
				[fx - 0.05, top],
			],
			i % 2 ? device : FEATHER,
		)
	}
}

/** Frieze of the house of darts: shields over crossed darts, on a red ground. */
function frieze(m: Mesher, length: number) {
	block(m, -length / 2, length / 2, 6.05, 7.3, 0, 0.05, RED)
	for (const [y, h, color] of [
		[5.87, 0.18, STUCCO],
		[7.3, 0.14, BLUE],
		[7.44, 0.26, STUCCO],
	] as const)
		block(m, -length / 2 - 0.12, length / 2 + 0.12, y, y + h, 0, 0.16, color)
	const count = Math.round(length / 1.9)
	const step = length / count
	for (let i = 0; i < count; i++) {
		const x = -length / 2 + (i + 0.5) * step
		dart(m, 0.065, x - 0.68, 6.2, x + 0.52, 7.05)
		dart(m, 0.075, x + 0.68, 6.2, x - 0.52, 7.05)
		chimalli(m, x, 6.7, 0.095, i, 0.33)
	}
}

/** Merlons shaped as dart points, along local x. */
function merlons(m: Mesher, length: number) {
	const count = Math.floor(length / 1.25)
	const step = length / count
	for (let i = 0; i < count; i++) {
		const x = -length / 2 + (i + 0.5) * step
		m.box([x, ROOF, -0.2], [0.34, 0.36, 0.28], STUCCO)
		m.box([x, ROOF + 0.36, -0.2], [0.7, 0.16, 0.3], RED)
		m.frustum([x, ROOF + 0.52, -0.2], [0.56, 0.26], [0.03, 0.1], 0.7, STUCCO)
	}
}

/** Rack of long darts and spears leaning on a rail, along local x. */
function rack(m: Mesher, x: number, z: number, width: number, seed: number) {
	const rand = random(seed)
	m.made('timber', () => {
		for (const side of [-1, 1])
			m.box([x + (side * width) / 2, BASE, z], [0.12, 1.6, 0.3], PAINT.timber)
		for (const y of [0.45, 1.45])
			m.box([x, BASE + y, z], [width, 0.09, 0.09], PAINT.timber)
	})
	for (let k = 0.12; k < width - 0.1; k += 0.21) {
		const at = x - width / 2 + k
		const top = 2.15 + rand() * 0.45
		m.made('timber', () =>
			m.box([at, BASE, z + 0.09], [0.045, top, 0.045], PALE),
		)
		m.frustum(
			[at, BASE + top, z + 0.09],
			[0.13, 0.05],
			[0.01, 0.02],
			0.34,
			OBSIDIAN,
		)
		m.detail(() =>
			m.box([at, BASE + top - 0.16, z + 0.09], [0.1, 0.12, 0.06], RED),
		)
	}
}

/** Macuahuitl hung upright in a row. */
function clubs(m: Mesher, x: number, z: number, count: number) {
	const width = count * 0.32
	m.made('timber', () => {
		for (const side of [-1, 1])
			m.box(
				[x + side * (width / 2 + 0.06), BASE, z],
				[0.1, 1.75, 0.2],
				PAINT.timber,
			)
		m.box([x, BASE + 1.66, z], [width + 0.22, 0.09, 0.12], PAINT.timber)
	})
	for (let i = 0; i < count; i++) {
		const at = x - width / 2 + 0.16 + i * 0.32
		m.made('timber', () => {
			m.box([at, BASE + 0.66, z + 0.08], [0.1, 0.74, 0.07], WOOD)
			m.box([at, BASE + 1.4, z + 0.08], [0.06, 0.28, 0.06], PALE)
		})
		for (const side of [-1, 1])
			m.detail(() => {
				for (let k = 0; k < 5; k++)
					m.box(
						[at + side * 0.075, BASE + 0.7 + k * 0.14, z + 0.08],
						[0.05, 0.11, 0.035],
						OBSIDIAN,
					)
			})
		m.box([at, BASE + 0.68, z + 0.075], [0.17, 0.7, 0.03], OBSIDIAN)
	}
}

/** Ichcahuipilli, quilted cotton armour, on a pole. */
function armour(m: Mesher, x: number, z: number, trim: string) {
	m.made('timber', () => {
		m.box([x, BASE, z], [0.09, 1.7, 0.09], PAINT.timber)
		m.box([x, BASE, z], [0.5, 0.08, 0.4], PAINT.timber)
	})
	m.frustum([x, BASE + 0.62, z], [0.68, 0.24], [0.56, 0.24], 0.95, COTTON)
	for (const side of [-1, 1])
		m.box([x + side * 0.4, BASE + 1.17, z], [0.24, 0.4, 0.2], COTTON)
	m.box([x, BASE + 0.62, z], [0.72, 0.12, 0.28], trim)
	m.detail(() => {
		// Quilting seams.
		for (let k = -2; k <= 2; k++)
			m.box([x + k * 0.12, BASE + 0.76, z + 0.13], [0.02, 0.76, 0.02], GRIME)
		for (const y of [1, 1.28])
			m.box([x, BASE + y, z + 0.135], [0.6, 0.02, 0.02], GRIME)
	})
}

/** Banner with a feather crest. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	m.made('timber', () =>
		m.round([x, y, z], 0.07, 0.05, 3.4, PAINT.timber, { sides: 6 }),
	)
	block(m, x - 0.03, x + 0.03, y + 1.7, y + 3.1, z + 0.08, z + 0.8, color)
	block(m, x - 0.05, x + 0.05, y + 2.25, y + 2.5, z + 0.08, z + 0.8, STUCCO)
	m.made('plant', () => {
		m.round([x, y + 3.35, z], 0.1, 0.36, 0.3, FEATHER, { sides: 7 })
		m.round([x, y + 3.65, z], 0.36, 0, 0.55, FEATHER, { sides: 7 })
	})
}

/** A doorway wall on the plane x = `at`..`at + 0.7`, with openings at `doors`. */
function doorWall(
	m: Mesher,
	at: number,
	from: number,
	to: number,
	y0: number,
	y1: number,
	doors: number[],
	wide: number,
	high: number,
) {
	let z = from
	for (const door of doors) {
		block(m, at, at + 0.7, y0, y1, z, door - wide / 2, STUCCO)
		block(
			m,
			at,
			at + 0.7,
			y0 + high,
			y1,
			door - wide / 2,
			door + wide / 2,
			STUCCO,
		)
		m.made('timber', () => {
			block(
				m,
				at - 0.08,
				at + 0.5,
				y0 + high - 0.02,
				y0 + high + 0.24,
				door - wide / 2 - 0.3,
				door + wide / 2 + 0.3,
				WOOD,
			)
			for (const side of [-1, 1]) {
				const j = door + side * (wide / 2 - 0.08)
				block(m, at - 0.05, at + 0.3, y0, y0 + high, j - 0.11, j + 0.11, WOOD)
			}
		})
		z = door + wide / 2
	}
	block(m, at, at + 0.7, y0, y1, z, to, STUCCO)
}

export const tlacochcalco: LandmarkModel = {
	draw(m) {
		const rand = random(1519)

		// Platform and its broad western stair.
		m.made('stone', () =>
			block(m, -11.4, 12.9, 0, BASE - 0.16, -19.9, 19.9, '#b7a78d'),
		)
		block(m, -11.5, 13, BASE - 0.16, BASE, -20, 20, RED, FLOOR)
		for (let i = 0; i < 3; i++)
			block(m, -12.6 + i * 0.3, -11.4, i * 0.3, (i + 1) * 0.3, -9, 9, FLOOR)
		for (const side of [-1, 1]) {
			const z = side * 9.5
			m.frustum([-12, 0, z], [2, 1], [1.2, 1], BASE, STUCCO, { top: RED })
			block(m, -12, -11.1, BASE, BASE + 0.45, z - 0.55, z + 0.55, RED)
		}

		// Solid back of the lower storey, battered, with a red dado.
		m.frustum(
			[(-3 + BACK) / 2, BASE, 0],
			[BACK + 3, END * 2],
			[BACK + 2.7, END * 2 - 0.4],
			CEIL - BASE,
			STUCCO,
		)
		block(m, -3, BACK + 0.06, BASE, BASE + 1, -END - 0.06, END + 0.06, RED)

		// Portico: end walls, wall with three guarded doors, dim arms rooms behind.
		for (const side of [-1, 1]) {
			const [a, b] = [side * (END - 1.4), side * END].sort((p, q) => p - q) as [
				number,
				number,
			]
			block(m, FRONT, -3, BASE, CEIL, a, b, STUCCO)
			block(m, FRONT - 0.06, -3, BASE, BASE + 1, a - 0.06, b + 0.06, RED)
		}
		const doors = [-10.5, 0, 10.5]
		doorWall(m, INNER, -18, 18, BASE, CEIL, doors, 2.4, 2.7)
		for (const z of doors) {
			// Dark back of each room, with a rack glimpsed inside.
			m.face(
				[
					[-3.05, BASE, z - 3],
					[-3.05, BASE, z + 3],
					[-3.05, CEIL, z + 3],
					[-3.05, CEIL, z - 3],
				],
				PAINT.dark,
			)
			face(m, 'w', -3.7, () => rack(m, z, 0, 2.6, z + 20))
		}

		// Pillars and the great lintel.
		for (const z of [-15, -9, -3, 3, 9, 15]) {
			block(m, FRONT, FRONT + 0.9, BASE, CEIL - 0.35, z - 0.5, z + 0.5, STUCCO)
			block(
				m,
				FRONT - 0.06,
				FRONT + 0.96,
				BASE,
				BASE + 1,
				z - 0.56,
				z + 0.56,
				RED,
			)
			face(m, 'w', FRONT, () => chimalli(m, z, 3.15, 0.04, z + 16, 0.4))
		}
		m.made('timber', () => {
			block(m, FRONT, FRONT + 0.9, CEIL - 0.35, CEIL, -18, 18, WOOD)
			for (let z = -16.5; z <= 16.5; z += 1.5)
				block(
					m,
					FRONT - 0.3,
					INNER + 0.1,
					CEIL - 0.06,
					CEIL + 0.14,
					z - 0.1,
					z + 0.1,
					WOOD,
				)
		})

		// Middle cornice and the floor of the upper storey.
		block(
			m,
			FRONT - 0.3,
			BACK + 0.3,
			CEIL + 0.14,
			UP - 0.12,
			-END - 0.3,
			END + 0.3,
			STUCCO,
		)
		block(
			m,
			FRONT - 0.45,
			BACK + 0.4,
			UP - 0.12,
			UP + 0.1,
			-END - 0.45,
			END + 0.45,
			RED,
			FLOOR,
		)

		// Boxes have no underside, so ceilings are their own faces.
		for (const [x0, x1, y] of [
			[FRONT - 0.3, -3, CEIL + 0.135],
			[FRONT + 0.3, FRONT + 1.95, ROOF - 0.21],
		] as const)
			m.made('timber', () =>
				m.face(
					[
						[x0, y, -END],
						[x1, y, -END],
						[x1, y, END],
						[x0, y, END],
					],
					WOOD,
				),
			)

		// Upper storey: a loft with narrow lookout openings onto the gate street.
		const west = FRONT + 0.3
		doorWall(
			m,
			west,
			-END + 0.3,
			END - 0.3,
			UP + 0.1,
			ROOF - 0.2,
			[-12, -6, 0, 6, 12],
			1.3,
			0.85,
		)
		m.face(
			[
				[west + 1.6, UP, -15],
				[west + 1.6, UP, 15],
				[west + 1.6, ROOF - 1.2, 15],
				[west + 1.6, ROOF - 1.2, -15],
			],
			PAINT.dark,
		)
		block(
			m,
			west + 1.65,
			BACK - 0.3,
			UP,
			ROOF - 0.2,
			-END + 0.3,
			END - 0.3,
			STUCCO,
		)
		for (const side of [-1, 1]) {
			const [a, b] = [side * 15, side * (END - 0.3)].sort((p, q) => p - q) as [
				number,
				number,
			]
			block(m, west + 0.7, west + 1.65, UP, ROOF - 0.2, a, b, STUCCO)
		}
		block(
			m,
			west,
			BACK - 0.3,
			ROOF - 0.2,
			ROOF,
			-END + 0.3,
			END - 0.3,
			STUCCO,
			PAINT.roof,
		)

		// Frieze and merlons on all four sides.
		const length = BACK - 0.3 - west
		const middle = (BACK - 0.3 + west) / 2
		const faces = [
			['w', west, 0, (END - 0.3) * 2],
			['e', BACK - 0.3, 0, (END - 0.3) * 2],
			['s', END - 0.3, middle, length],
			['n', -(END - 0.3), -middle, length],
		] as const
		for (const [side, at, shift, long] of faces)
			face(m, side, at, () =>
				m.at(shift, 0, 0, 0, () => {
					// The west openings stay clear: the frieze begins above them.
					frieze(m, long)
					merlons(m, long)
				}),
			)

		// Banners on the roof corners.
		for (const z of [-17.6, -6, 6, 17.6])
			standard(m, -8.6, ROOF, z, Math.abs(z) > 10 ? RED : OCHRE)

		// Arms set out in the portico, against the back wall and the ends.
		for (const side of [-1, 1]) {
			face(m, 'w', INNER - 0.45, () => {
				rack(m, side * 5.2, 0, 4.2, 7 + side)
				clubs(m, side * 14.2, 0, 8)
				for (let i = 0; i < 6; i++)
					chimalli(m, side * (3.4 + i * 0.75), 3.75, -0.3, i, 0.34)
				for (let i = 0; i < 3; i++)
					chimalli(m, side * (13 + i * 1.1), 3.55, -0.3, i + 2, 0.45)
			})
			for (let i = 0; i < 3; i++)
				m.at(-9.2 + i * 1.05, 0, side * 17.3, side > 0 ? Math.PI : 0, () =>
					armour(m, 0, 0, [RED, BLUE, OCHRE][i]!),
				)
			// Braziers flanking the middle door.
			m.round([-8.4, BASE, side * 2.4], 0.34, 0.2, 0.45, RED, { sides: 8 })
			m.round([-8.4, BASE + 0.45, side * 2.4], 0.2, 0.46, 0.5, STUCCO, {
				sides: 8,
				top: BLACK,
			})
		}

		// The blank walls to the precinct and sides: pilasters carrying great shields.
		for (const [side, at, spots] of [
			['e', BACK - 0.15, [-15, -7.5, 0, 7.5, 15]],
			['s', END - 0.15, [2, 8]],
			['n', -(END - 0.15), [-8, -2]],
		] as const)
			face(m, side, at, () =>
				spots.forEach((x, i) => {
					block(m, x - 0.6, x + 0.6, BASE + 1, CEIL, 0, 0.25, STUCCO)
					block(m, x - 0.66, x + 0.66, BASE, BASE + 1, 0, 0.32, RED)
					chimalli(m, x, 3.3, 0.28, i + 1, 0.45)
				}),
			)

		// Roof: a low kerb round the walk, and arms laid out on mats to air.
		block(m, -8.4, -8.2, ROOF, ROOF + 0.12, -17.4, 17.4, FLOOR)
		block(m, 10.2, 10.4, ROOF, ROOF + 0.12, -17.4, 17.4, FLOOR)
		for (const [j, z] of [-12, -4, 4, 12].entries()) {
			m.made('thatch', () =>
				block(m, -3, 5, ROOF, ROOF + 0.05, z - 2.4, z + 2.4, PAINT.thatch),
			)
			for (let i = 0; i < 4; i++)
				if (j % 2)
					m.made('timber', () => {
						for (let k = 0; k < 7; k++)
							block(
								m,
								-2.4 + i * 2,
								-2.34 + i * 2 + k * 0.17,
								ROOF + 0.05,
								ROOF + 0.1 + k * 0.004,
								z - 1.9 + k * 0.2,
								z - 1.82 + k * 0.2,
								PALE,
							)
					})
				else
					for (const dz of [-1.1, 1.1]) {
						const [ground, device] = DEVICES[(i + j) % DEVICES.length]!
						m.round(
							[-1.8 + i * 1.9, ROOF + 0.05, z + dz],
							0.6,
							0.6,
							0.08,
							ground,
							{ sides: 8 },
						)
						m.round(
							[-1.8 + i * 1.9, ROOF + 0.13, z + dz],
							0.25,
							0.25,
							0.05,
							device,
							{ sides: 6 },
						)
					}
		}

		// Rain spouts, their stains, and grime along the foot.
		m.detail(() => {
			for (let z = -15; z <= 15; z += 7.5) {
				m.made('stone', () =>
					block(
						m,
						BACK - 0.4,
						BACK + 0.55,
						UP - 0.05,
						UP + 0.14,
						z - 0.15,
						z + 0.15,
						BASALT,
					),
				)
				block(m, BACK, BACK + 0.03, 2.3, CEIL, z - 0.1, z + 0.1, GRIME)
			}
			for (let z = -19; z < 19; z += 1.3)
				block(m, 13, 13.02, 0, 0.1 + rand() * 0.3, z, z + 1.2, GRIME)
			// Bundles of spare dart shafts and a basket of points at the portico ends.
			for (const side of [-1, 1]) {
				m.made('timber', () => {
					for (let k = 0; k < 18; k++)
						block(
							m,
							-9.4,
							-7.4,
							BASE + Math.floor(k / 6) * 0.08,
							BASE + Math.floor(k / 6) * 0.08 + 0.05,
							side * 15.7 + (k % 6) * 0.08,
							side * 15.7 + (k % 6) * 0.08 + 0.05,
							PALE,
						)
				})
				m.made('thatch', () =>
					m.round([-6.9, BASE, side * 16.6], 0.28, 0.38, 0.4, PAINT.thatch, {
						sides: 8,
						top: OBSIDIAN,
					}),
				)
			}
		})
	},
	// Guards and arms keepers in the portico, between the pillars and the racks.
	zones: [
		{
			x: -8.1,
			z: -9,
			w: 1.8,
			d: 10,
			y: BASE,
			people: 4,
			mix: { warrior: 80, priest: 10, porter: 10 },
			still: 0.6,
			facing: Math.PI,
		},
		{
			x: -8.1,
			z: 9,
			w: 1.8,
			d: 10,
			y: BASE,
			people: 4,
			mix: { warrior: 80, noble: 10, porter: 10 },
			still: 0.6,
			facing: Math.PI,
		},
		{
			x: -7.4,
			z: 0,
			w: 1.4,
			d: 2.6,
			y: BASE,
			people: 2,
			mix: { warrior: 100 },
			still: 1,
			facing: Math.PI,
		},
	],
}
