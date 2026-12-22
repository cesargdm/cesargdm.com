import {
	IcosahedronGeometry,
	OctahedronGeometry,
	TetrahedronGeometry,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const TEZONTLE = '#874a3c'
const LEAF = '#4f6b35'
const FLOWERS = ['#b8342a', '#d9a21b', '#e9e1d0', '#a34a73']

/** Platform top, wall height of the ground storey. */
const BASE = 1.2
const H = 3.4

const leaf = new IcosahedronGeometry(1, 0)
const clump = new OctahedronGeometry(1)
const bloom = new TetrahedronGeometry(1)

/** Upright quad facing -z. */
function quad(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z: number,
	color: string,
) {
	m.face(
		[
			[x0, y0, z],
			[x0, y1, z],
			[x1, y1, z],
			[x1, y0, z],
		],
		color,
	)
}

/** Box with a timber underside, for what people walk under. */
function slab(
	m: Mesher,
	[x, y, z]: [number, number, number],
	[w, h, d]: [number, number, number],
) {
	m.box([x, y, z], [w, h, d], STUCCO, { top: PAINT.roof })
	const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
	m.face(
		[
			[a, y, c],
			[b, y, c],
			[b, y, e],
			[a, y, e],
		],
		PAINT.timber,
	)
}

/** Chalchihuitl frieze: a painted band with a row of jade discs, as on the palaces of the codices. */
function frieze(m: Mesher, width: number, y: number, z: number, band: string) {
	quad(m, -width / 2, width / 2, y, y + 0.62, z - 0.04, band)
	const count = Math.floor(width / 1.75)
	for (let i = 0; i < count; i++) {
		const x = ((i + 0.5) / count - 0.5) * width
		m.face(
			Array.from({ length: 6 }, (_, k) => {
				const a = (-k / 6) * Math.PI * 2
				return [
					x + Math.cos(a) * 0.25,
					y + 0.31 + Math.sin(a) * 0.25,
					z - 0.08,
				] as const
			}),
			STUCCO,
		)
		quad(m, x - 0.1, x + 0.1, y + 0.21, y + 0.41, z - 0.12, BLUE)
	}
}

type Range = {
	w: number
	d: number
	h?: number
	/** Centre and width of each opening in the front (-z) wall. */
	openings?: [number, number][]
	/** Depth of the shadow behind the front; deep for a portico. */
	recess?: number
	band?: string
}

/** A flat-roofed range with real doorways, painted dado, disc frieze and parapet. */
function range(
	m: Mesher,
	{ w, d, h = H, openings = [], recess = 0.6, band = RED }: Range,
) {
	const front = -d / 2
	const r = openings.length ? recess : 0
	const door = Math.min(2.3, h - 0.9)
	m.box([0, 0, r / 2], [w, h, d - r], STUCCO, { top: PAINT.roof })
	if (r) {
		slab(m, [0, door, front + r / 2], [w, h - door, r])
		let from = -w / 2
		for (const [x, width] of [...openings, [w / 2, 0] as const]) {
			const to = x - width / 2
			if (to > from + 0.05) {
				m.box(
					[(from + to) / 2, 0, front + 0.25],
					[to - from, door, 0.5],
					STUCCO,
				)
				quad(m, from, to, 0.02, 0.7, front - 0.04, band)
			}
			from = x + width / 2
			if (!width) continue
			// A portico shows its back wall: dado and a dark doorway. A plain door is just shadow.
			const porch = r > 1
			const back = front + r - 0.04
			quad(
				m,
				x - width / 2,
				x + width / 2,
				0.02,
				porch ? 0.7 : door,
				back,
				porch ? band : PAINT.dark,
			)
			if (porch)
				quad(m, x - 0.6, x + 0.6, 0.02, door - 0.3, back - 0.04, PAINT.dark)
			m.box([x, door - 0.18, front + 0.2], [width, 0.18, 0.3], PAINT.timber)
		}
	} else quad(m, -w / 2, w / 2, 0.02, 0.7, front - 0.04, band)
	for (const [angle, width, half] of [
		[Math.PI, w, d / 2],
		[Math.PI / 2, d, w / 2],
		[-Math.PI / 2, d, w / 2],
	] as const)
		m.at(0, 0, 0, angle, () =>
			quad(m, -width / 2, width / 2, 0.02, 0.7, -half - 0.04, band),
		)
	frieze(m, w, h - 0.82, front, band)
	for (const side of [-1, 1]) {
		m.box([0, h, side * (d / 2 - 0.14)], [w, 0.42, 0.28], STUCCO)
		m.box([side * (w / 2 - 0.14), h, 0], [0.28, 0.42, d - 0.56], STUCCO)
	}
	// Roof spout.
	m.box([w * 0.3, h - 0.1, d / 2 + 0.14], [0.18, 0.14, 0.3], PAINT.timber)
	// End walls, so a deep portico is not open at its sides.
	if (r > 0.6)
		for (const side of [-1, 1])
			m.box(
				[side * (w / 2 - 0.25), 0, front + r / 2],
				[0.5, door, r - 0.02],
				STUCCO,
			)
}

/** A flower bed or planter: stone kerb, shrubs and blooms. */
function bed(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	seed: number,
) {
	const next = random(seed + 11)
	m.box([x, y, z], [w, 0.3, d], PAINT.stone, { top: PAINT.earth })
	m.made('plant', () => {
		for (let i = 0; i < 2; i++) {
			const size = 0.34 + next() * 0.16
			m.add(
				clump,
				[
					x + (next() - 0.5) * (w - 0.8),
					y + 0.3 + size * 0.6,
					z + (next() - 0.5) * (d - 0.8),
				],
				LEAF,
				{
					scale: [size, size * 1.1, size],
				},
			)
		}
		for (let i = 0; i < 4; i++)
			m.add(
				bloom,
				[
					x + (next() - 0.5) * (w - 0.3),
					y + 0.55 + next() * 0.4,
					z + (next() - 0.5) * (d - 0.3),
				],
				FLOWERS[(seed + (i < 3 ? 0 : 1)) % FLOWERS.length]!,
				{
					scale: [0.18, 0.18, 0.18],
					turn: [next() * 3, next() * 3, 0],
				},
			)
	})
}

function tree(m: Mesher, x: number, y: number, z: number) {
	m.round([x, y, z], 0.16, 0.1, 2, PAINT.timber, { sides: 5 })
	m.made('plant', () => {
		m.add(leaf, [x, y + 2.5, z], LEAF, { scale: [1.05, 0.85, 1.05] })
		m.add(clump, [x + 0.3, y + 3.2, z - 0.2], '#62803f', {
			scale: [0.7, 0.6, 0.7],
		})
		for (const [dx, dy, dz] of [
			[0.9, 2.7, 0.3],
			[-0.8, 2.9, -0.4],
			[0.1, 3.8, 0.1],
		] as const)
			m.add(bloom, [x + dx, y + dy, z + dz], FLOWERS[0]!, {
				scale: [0.18, 0.18, 0.18],
			})
	})
}

/** Cotton awning from a wall at `z0` out to two poles at `z1`, with a dyed hem. */
function awning(
	m: Mesher,
	x: number,
	floor: number,
	z0: number,
	z1: number,
	width: number,
	hem: string,
) {
	const high = 2.54
	const low = 2.3
	const mid = z0 + (z1 - z0) * 0.8
	const midY = floor + high + (low - high) * 0.8
	const [x0, x1] = [x - width / 2, x + width / 2]
	for (const [a, b, ya, yb, color] of [
		[z0, mid, floor + high, midY, '#ded3bb'],
		[mid, z1, midY, floor + low, hem],
	] as const) {
		const [near, far, yn, yf] = a < b ? [a, b, ya, yb] : [b, a, yb, ya]
		const sheet: [number, number, number][] = [
			[x0, yn, near],
			[x0, yf, far],
			[x1, yf, far],
			[x1, yn, near],
		]
		m.face(sheet, color)
		m.face(sheet.toReversed(), color)
	}
	for (const px of [x0, x1])
		m.round([px, floor, z1], 0.07, 0.07, low + 0.1, PAINT.timber, { sides: 4 })
}

/** Stone-faced platform, street stair and the gate range on the north. */
function shell(m: Mesher, band: string) {
	m.made('stone', () => m.box([0, 0, 0.7], [27.6, 0.95, 22.2], TEZONTLE))
	m.box([0, 0.95, 0.7], [27.8, 0.25, 22.4], STUCCO, { top: SHADE })
	for (let i = 0; i < 4; i++)
		m.box(
			[0, 0, -11.15 + i * 0.15],
			[5, 0.3 * (i + 1), 1.2 - i * 0.3],
			i % 2 ? SHADE : STUCCO,
		)
	for (const side of [-1, 1]) {
		m.box([side * 2.85, 0, -11.05], [0.6, 1.28, 1.4], band)
		m.at(side * 7.55, BASE, -8, 0, () => range(m, { w: 11.9, d: 4.4, band }))
		// Painted jambs of the gate.
		m.box([side * 1.72, BASE, -10.16], [0.3, 2.6, 0.2], band)
	}
	// Court doors of the gate rooms.
	for (const x of [-9.5, -5, 5, 9.5])
		m.at(x, BASE, -8, Math.PI, () =>
			quad(m, -0.65, 0.65, 0.02, 2.1, -2.26, PAINT.dark),
		)
	slab(m, [0, BASE + 2.6, -8], [3.2, H - 2.6, 4.4])
	m.box([0, BASE + 2.4, -10.14], [3.7, 0.24, 0.3], PAINT.timber)
	m.at(0, BASE, -8, 0, () => frieze(m, 3.2, H - 0.73, -2.2, band))
	m.box([0, BASE + H, -10.06], [3.2, 0.42, 0.28], STUCCO)
}

/** East and west ranges, doors to the court. */
function wings(m: Mesher, band: string) {
	// Local +x is north on the east wing, south on the west one.
	for (const side of [-1, 1])
		m.at(side * 10.9, BASE, -0.4, (side * Math.PI) / 2, () =>
			range(m, {
				w: 10.8,
				d: 5.2,
				openings: [
					[Math.min(side * 0.2, side * 3.2), 1.4],
					[Math.max(side * 0.2, side * 3.2), 1.4],
				],
				band,
			}),
		)
}

/** The south range: portico of pillars and the dais where the lord hears people. */
function hall(m: Mesher, band: string) {
	m.at(0, BASE, 8.2, 0, () =>
		range(m, {
			w: 27,
			d: 6.4,
			openings: [
				[-9.5, 1.4],
				[-3.1, 2.6],
				[0, 2.6],
				[3.1, 2.6],
				[9.5, 1.4],
			],
			recess: 2.4,
			band,
		}),
	)
	// The band carries round the outer walls of the hall.
	for (const [angle, width, half] of [
		[Math.PI, 27, 3.2],
		[Math.PI / 2, 6.4, 13.5],
		[-Math.PI / 2, 6.4, 13.5],
	] as const)
		m.at(0, BASE + H - 0.82, 8.2, angle, () =>
			quad(m, -width / 2, width / 2, 0, 0.62, -half - 0.04, band),
		)
	// Dais, and the high-backed reed seat on it.
	m.box([0, BASE, 6.5], [3.4, 0.3, 1.2], STUCCO, { top: RED })
	m.box([0, BASE + 0.3, 6.6], [0.8, 0.3, 0.6], OCHRE)
	m.box([0, BASE + 0.6, 6.88], [0.8, 0.85, 0.14], OCHRE)
}

/** Open stair from the court to the roof, beside a wing. */
function stair(m: Mesher, x: number) {
	for (let i = 0; i < 9; i++)
		m.box(
			[x, BASE, 2.1 + i * 0.32],
			[1.1, (H / 9) * (i + 1), 0.32],
			i % 2 ? SHADE : STUCCO,
		)
}

function upper(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	openings: [number, number][],
	band: string,
) {
	m.at(x, BASE + H, z, 0, () =>
		range(m, { w, d: 4.4, h: 3, openings, recess: 1.4, band }),
	)
}

export const noble: HouseModel = {
	w: 28,
	d: 24,
	zones: [
		{
			x: 0,
			z: -0.4,
			w: 11,
			d: 7.6,
			y: BASE,
			people: 6,
			mix: { noble: 30, woman: 35, commoner: 25, warrior: 10 },
			still: 0.7,
		},
	],
	variants: [
		// Audience house: upper hall over the dais, as on Codex Mendoza f.69.
		(m) => {
			shell(m, RED)
			wings(m, RED)
			hall(m, RED)
			upper(
				m,
				0,
				9.1,
				13,
				[
					[-3.6, 1.6],
					[0, 2.6],
					[3.6, 1.6],
				],
				RED,
			)
			stair(m, 7.6)
			awning(m, 0, BASE, 5, 3.8, 9.4, RED)
			bed(m, -7.3, BASE, -4.6, 1.7, 1.7, 0)
			bed(m, 7.3, BASE, -4.6, 1.7, 1.7, 1)
			bed(m, -7.3, BASE, 3.6, 1.7, 2, 3)
			for (const side of [-1, 1])
				bed(m, side * 10.2, BASE + H, 6.6, 3.6, 1.2, side + 1)
		},
		// Garden house: two upper chambers and flowers on the roofs.
		(m) => {
			shell(m, OCHRE)
			wings(m, OCHRE)
			hall(m, OCHRE)
			for (const side of [-1, 1])
				upper(m, side * 9.8, 9.1, 7.4, [[0, 1.6]], OCHRE)
			stair(m, -7.6)
			for (const side of [-1, 1])
				bed(m, side * 2.6, BASE + H, 9.9, 4.2, 1.3, side + 2)
			awning(m, 0, BASE + H, 9.2, 6.2, 7, BLUE)
			for (const side of [-1, 1])
				bed(m, side * 11.3, BASE + H, -0.4, 1.6, 6, side + 3)
			tree(m, -7.2, BASE, -4.4)
			tree(m, 7.2, BASE, -4.4)
		},
		// Gate house: an upper room looks over the street, merlons crown the hall.
		(m) => {
			shell(m, RED)
			wings(m, BLUE)
			hall(m, RED)
			upper(
				m,
				0,
				-8,
				9,
				[
					[-2.2, 1.3],
					[2.2, 1.3],
				],
				BLUE,
			)
			for (let i = 0; i < 8; i++) {
				const x = -12.6 + i * (25.2 / 7)
				m.box([x, BASE + H + 0.42, 5.14], [0.7, 0.3, 0.24], STUCCO)
				m.box([x, BASE + H + 0.72, 5.14], [0.34, 0.3, 0.24], RED)
			}
			stair(m, 7.6)
			for (const side of [-1, 1])
				awning(m, side * 8, BASE + H, 11, 7, 6, side < 0 ? BLUE : OCHRE)
			tree(m, -7.2, BASE, 3.4)
			tree(m, -7.2, BASE, -4.4)
			bed(m, 7.3, BASE, -4.6, 1.7, 1.7, 0)
			bed(m, -10.9, BASE + H, -3, 2.8, 3, 1)
		},
	],
	plain(m) {
		m.box([0, 0, 0.7], [27.8, BASE, 22.4], TEZONTLE, { top: SHADE })
		m.box([0, BASE, -8], [27, H, 4.4], STUCCO, { top: PAINT.roof })
		for (const side of [-1, 1])
			m.box([side * 10.9, BASE, -0.4], [5.2, H, 10.8], STUCCO, {
				top: PAINT.roof,
			})
		m.box([0, BASE, 8.2], [27, H, 6.4], STUCCO, { top: PAINT.roof })
		m.box([0, BASE + H, 9.1], [13, 3, 4.4], STUCCO, { top: PAINT.roof })
	},
}
