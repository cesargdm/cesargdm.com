import { IcosahedronGeometry, OctahedronGeometry } from 'three'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const MAT = '#b89a5c'
const REED = '#8f7440'
const SKIN = '#8a5a3c'
const COTTON = '#e4dccb'

/** Hall floor, hall height, front of the hall platform, patio floor. */
const BASE = 1.2
const H = 3.2
const FRONT = 1.6
const FLOOR = 0.06

const head = new OctahedronGeometry(1, 0)
const crown = new IcosahedronGeometry(1, 0)

/** Upright quad facing -z. */
function quad(
	m: Mesher,
	[x0, x1]: readonly [number, number],
	[y0, y1]: readonly [number, number],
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

/** Flat quad lying on a floor. */
function flat(
	m: Mesher,
	[x, y, z]: readonly [number, number, number],
	w: number,
	d: number,
	color: string,
) {
	m.face(
		[
			[x - w / 2, y, z - d / 2],
			[x - w / 2, y, z + d / 2],
			[x + w / 2, y, z + d / 2],
			[x + w / 2, y, z - d / 2],
		],
		color,
	)
}

/** A woven petate with a darker border. */
function mat(m: Mesher, x: number, y: number, z: number, w: number, d: number) {
	m.made('thatch', () => {
		flat(m, [x, y + 0.03, z], w, d, REED)
		flat(m, [x, y + 0.06, z], w - 0.18, d - 0.18, MAT)
	})
}

/**
 * A seated or kneeling person facing local +z: folded legs, mantle, head.
 * Women kneel in a white huipil; men wear a knotted cloak.
 */
function sitter(
	m: Mesher,
	[x, y, z]: readonly [number, number, number],
	angle: number,
	cloak: string,
	woman = false,
) {
	m.at(x, y, z, angle, () => {
		m.box([0, 0, 0.1], [0.56, 0.2, 0.6], woman ? RED : SKIN)
		m.frustum([0, 0.18, -0.05], [0.6, 0.45], [0.36, 0.28], 0.6, cloak)
		m.add(head, [0, 0.95, 0], SKIN, { scale: [0.17, 0.2, 0.17] })
		m.box([0, 0.98, -0.05], [0.29, 0.17, 0.25], BLACK)
	})
}

/** A judge on a high-backed reed seat (tepotzoicpalli), with a turquoise diadem. */
function judge(m: Mesher, x: number, z: number) {
	m.made('thatch', () => {
		m.box([x, BASE, z], [0.75, 0.28, 0.65], MAT)
		m.box([x, BASE + 0.28, z + 0.36], [0.75, 1.15, 0.12], REED)
	})
	sitter(m, [x, BASE + 0.28, z], Math.PI, COTTON)
	m.box([x, BASE + 1.33, z - 0.05], [0.32, 0.08, 0.32], BLUE)
	// Red hem of the mantle.
	quad(m, [x - 0.3, x + 0.3], [BASE + 0.47, BASE + 0.57], z - 0.19, RED)
}

/** A constable standing with his staff. */
function constable(m: Mesher, x: number, y: number, z: number) {
	m.box([x, y, z], [0.3, 0.7, 0.18], SKIN)
	m.box([x, y + 0.65, z], [0.44, 0.2, 0.26], COTTON)
	m.frustum([x, y + 0.85, z], [0.4, 0.26], [0.5, 0.28], 0.6, BLACK)
	m.add(head, [x, y + 1.62, z], SKIN, { scale: [0.17, 0.2, 0.17] })
	m.box([x, y + 1.72, z], [0.22, 0.2, 0.22], BLACK)
	m.box([x + 0.38, y, z - 0.05], [0.08, 2.2, 0.08], PAINT.timber)
}

/** Painted screenfold opened on the ground: the record of the case. */
function book(m: Mesher, x: number, y: number, z: number) {
	for (let i = 0; i < 4; i++) {
		const px = x + (i - 1.5) * 0.4
		flat(m, [px, y, z], 0.37, 0.55, '#f4eedc')
		flat(
			m,
			[px, y + 0.03, z + (i % 2 ? 0.1 : -0.1)],
			0.22,
			0.18,
			i % 2 ? BLUE : RED,
		)
	}
}

/** Jade discs on a painted band, the frieze the codices give to lords' halls. */
function frieze(m: Mesher, width: number, y: number, z: number, band: string) {
	quad(m, [-width / 2, width / 2], [y, y + 0.66], z - 0.04, band)
	const count = Math.floor(width / 1.6)
	for (let i = 0; i < count; i++) {
		const x = ((i + 0.5) / count - 0.5) * width
		m.face(
			Array.from({ length: 6 }, (_, k) => {
				const a = (-k / 6) * Math.PI * 2
				return [
					x + Math.cos(a) * 0.27,
					y + 0.33 + Math.sin(a) * 0.27,
					z - 0.08,
				] as const
			}),
			STUCCO,
		)
		quad(m, [x - 0.1, x + 0.1], [y + 0.23, y + 0.43], z - 0.12, BLUE)
	}
}

/** Raised hall: open portico on pillars, dark rooms behind, flat roof. */
function hall(m: Mesher, band: string) {
	m.made('stone', () => m.box([0, 0, 5.2], [21.4, BASE - 0.14, 7.2], '#874a3c'))
	m.box([0, BASE - 0.14, 5.2], [21.6, 0.14, 7.4], STUCCO, { top: SHADE })
	// Stair up from the patio.
	for (let i = 0; i < 3; i++) {
		const run = 0.9 - i * 0.3
		m.box(
			[0, 0, FRONT - 0.1 - run / 2],
			[9, 0.3 * (i + 1), run],
			i % 2 ? SHADE : STUCCO,
		)
	}
	for (const side of [-1, 1])
		m.box([side * 4.8, 0, FRONT - 0.5], [0.6, BASE + 0.06, 1], band)
	// Back rooms, with three doors on the portico.
	m.box([0, BASE, 7.4], [20, H, 2.6], STUCCO)
	quad(m, [-10, 10], [BASE, BASE + 0.7], 6.06, band)
	for (const x of [-6, 0, 6]) {
		quad(m, [x - 0.8, x + 0.8], [BASE, BASE + 2.2], 6.02, BLACK)
		m.box([x, BASE + 2.2, 6], [2, 0.2, 0.16], PAINT.timber)
	}
	for (const side of [-1, 1])
		m.box([side * 9.7, BASE, 4.2], [0.6, H, 3.8], STUCCO)
	for (const x of [-7, -4.2, -1.45, 1.45, 4.2, 7]) {
		m.box([x, BASE, 2.55], [0.45, 2.3, 0.45], STUCCO)
		m.box([x, BASE, 2.55], [0.52, 0.6, 0.52], band)
	}
	// Lintel beam, then roof with its parapet.
	m.box([0, BASE + 2.3, 2.55], [20, 0.25, 0.55], PAINT.timber)
	m.box([0, BASE + 2.55, 5.5], [20, H - 2.55, 6.4], STUCCO, { top: PAINT.roof })
	frieze(m, 20, BASE + 2.54, 2.3, band)
	for (const z of [2.45, 8.55]) m.box([0, BASE + H, z], [20, 0.45, 0.3], STUCCO)
	for (const side of [-1, 1])
		m.box([side * 9.85, BASE + H, 5.5], [0.3, 0.45, 5.8], STUCCO)
	m.at(0, 0, 5.5, Math.PI, () =>
		quad(m, [-10, 10], [BASE + 2.54, BASE + 3.2], -3.24, band),
	)
	// Beam ends out of the back wall.
	for (let x = -8; x <= 8; x += 4)
		m.box([x, BASE + 2.35, 8.8], [0.2, 0.2, 0.3], PAINT.timber)
}

/** Four judges, as Codex Mendoza draws them, and the scribe beside them. */
function court(m: Mesher) {
	mat(m, 0, BASE, 3.5, 9.4, 1.7)
	for (const x of [-3, -1.05, 1.05, 3]) judge(m, x, 3.6)
	mat(m, 6, BASE, 3.6, 2, 1.8)
	sitter(m, [6, BASE + 0.06, 4], Math.PI, OCHRE)
	book(m, 5.8, BASE + 0.1, 3.15)
}

/** Parties kneeling on mats before the judges, their painting laid out. */
function litigants(m: Mesher, seats: readonly (readonly [number, number])[]) {
	for (const [i, [x, z]] of seats.entries()) {
		mat(m, x, FLOOR, z, 1.2, 1.3)
		const woman = i % 3 === 2
		sitter(
			m,
			[x, FLOOR + 0.06, z - 0.1],
			x * -0.06,
			woman ? COTTON : i % 2 ? '#cbb58a' : SHADE,
			woman,
		)
	}
	book(m, 0, FLOOR + 0.03, 0)
}

/** The wooden cage (cuauhcalli) where the accused waited. */
function cage(m: Mesher, x: number, z: number) {
	const [w, d, h] = [2.8, 2.4, 1.5]
	const bar = (bx: number, bz: number) =>
		m.box([x + bx, 0.2, z + bz], [0.13, h, 0.13], PAINT.timber)
	m.box([x, 0, z], [w + 0.3, 0.2, d + 0.3], PAINT.timber)
	for (const s of [-1, 1]) {
		for (let i = 0; i <= 5; i++) bar((i / 5 - 0.5) * w, (s * d) / 2)
		for (const t of [-d / 6, d / 6]) bar((s * w) / 2, t)
	}
	// Roof of planks with gaps, so the prisoner shows from above.
	for (let i = 0; i < 4; i++)
		m.box(
			[x, h + 0.2, z + (i - 1.5) * 0.72],
			[w + 0.4, 0.14, 0.34],
			PAINT.timber,
		)
	sitter(m, [x, 0.2, z], x > 0 ? -1.2 : 1.2, '#a89a80')
}

/** Patio floor and a low wall with its gate on the street. */
function patio(m: Mesher, band: string) {
	m.box([0, 0, -3.6], [21.8, FLOOR, 10.4], '#d5c6a8')
	const wall = (x: number, z: number, w: number, d: number) => {
		m.box([x, 0, z], [w, 1.5, d], STUCCO)
		m.box([x, 0, z], [w + 0.08, 0.5, d + 0.08], band)
		m.box([x, 1.5, z], [w + 0.14, 0.16, d + 0.14], band)
	}
	for (const s of [-1, 1]) {
		wall(s * 6.6, -8.55, 8.6, 0.5)
		wall(s * 10.65, -3.6, 0.5, 9.7)
		// Gate posts.
		m.box([s * 2.15, 0, -8.55], [0.6, 2.4, 0.7], STUCCO)
		m.box([s * 2.15, 2.4, -8.55], [0.75, 0.2, 0.85], band)
	}
}

/** Small side room of the constables, its door on the patio (side -1 west, 1 east). */
function lodge(m: Mesher, side: number, band: string) {
	m.at(side * 8.9, 0, -3.2, (-side * Math.PI) / 2, () => {
		m.box([0, 0, 0], [5.6, 2.8, 3], STUCCO, { top: PAINT.roof })
		quad(m, [-2.8, 2.8], [FLOOR, 0.7], -1.54, band)
		quad(m, [-0.7, 0.7], [FLOOR, 2.1], -1.58, BLACK)
		m.box([0, 2.1, -1.55], [1.9, 0.2, 0.2], PAINT.timber)
		quad(m, [-2.8, 2.8], [2.3, 2.6], -1.54, band)
		for (const z of [-1.38, 1.38]) m.box([0, 2.8, z], [5.6, 0.35, 0.24], STUCCO)
		for (const x of [-2.68, 2.68])
			m.box([x, 2.8, 0], [0.24, 0.35, 2.52], STUCCO)
	})
}

function tree(m: Mesher, x: number, z: number) {
	m.round([x, 0, z], 0.2, 0.12, 2.2, PAINT.timber, { sides: 5 })
	m.made('plant', () => {
		m.add(crown, [x, 2.9, z], '#4f6b35', { scale: [1.3, 1, 1.3] })
		m.add(crown, [x + 0.3, 3.7, z - 0.2], '#62803f', { scale: [0.8, 0.7, 0.8] })
	})
}

/** A standard by the gate: pole, cotton banner, feather tuft. */
function standard(m: Mesher, x: number, color: string) {
	m.box([x, 0, -8.2], [0.1, 4.6, 0.1], PAINT.timber)
	for (const dz of [-0.07, 0.07])
		m.at(x, 0, -8.2 + dz, dz > 0 ? Math.PI : 0, () =>
			quad(m, [-0.45, 0.45], [2.7, 4.3], 0, color),
		)
	m.add(head, [x, 4.8, -8.2], '#3f7a55', { scale: [0.25, 0.35, 0.25] })
}

/** Low stone brazier with embers. */
function brazier(m: Mesher, x: number, y: number, z: number) {
	m.round([x, y, z], 0.22, 0.42, 0.7, PAINT.stone, { sides: 6, top: BLACK })
	m.box([x, y + 0.7, z], [0.3, 0.1, 0.3], '#c2562a')
}

function shared(m: Mesher, band: string) {
	patio(m, band)
	hall(m, band)
	court(m)
	constable(m, -5.6, FLOOR, 0.1)
	constable(m, 2.9, FLOOR, -8)
}

const parties = [
	[-2.6, -1.1],
	[-1.2, -1.3],
	[1.2, -1.3],
	[2.6, -1.1],
	[-1.9, -2.8],
	[1.9, -2.8],
] as const

export const teccalli: HouseModel = {
	w: 22,
	d: 18,
	zones: [
		// Those waiting their turn, between the gate and the parties.
		{
			x: 0,
			z: -5.8,
			w: 9,
			d: 3.6,
			y: FLOOR,
			people: 9,
			mix: { commoner: 60, woman: 30, warrior: 10 },
			still: 0.85,
			facing: -Math.PI / 2,
		},
	],
	variants: [
		(m) => {
			shared(m, RED)
			litigants(m, parties)
			cage(m, 8.4, -5.6)
			constable(m, 6.3, FLOOR, -5)
			tree(m, -8.4, -5.8)
			for (const s of [-1, 1]) brazier(m, s * 8.4, BASE, 2.6)
		},
		// Constables' lodge on the west, standards at the gate.
		(m) => {
			shared(m, OCHRE)
			litigants(m, parties.slice(0, 5))
			lodge(m, -1, OCHRE)
			cage(m, 8.4, -5.6)
			constable(m, 6.3, FLOOR, -5)
			for (const s of [-1, 1]) standard(m, s * 3.2, s < 0 ? RED : COTTON)
		},
		// Lodge on the east, a tree by the cage, merlons on the hall.
		(m) => {
			shared(m, RED)
			litigants(m, parties.slice(0, 5))
			lodge(m, 1, BLUE)
			cage(m, -8.4, -5.6)
			tree(m, -8.6, -1.2)
			for (let i = 0; i < 6; i++) {
				const x = -9 + i * 3.6
				m.box([x, BASE + H + 0.45, 2.45], [0.8, 0.3, 0.26], STUCCO)
				m.box([x, BASE + H + 0.75, 2.45], [0.4, 0.3, 0.26], RED)
			}
		},
	],
	plain(m) {
		flat(m, [0, FLOOR, -3.6], 21.8, 10.4, '#d5c6a8')
		m.box([0, 0, 5.2], [21.6, BASE, 7.4], STUCCO, { top: SHADE })
		m.box([0, BASE, 5.5], [20, H, 6.4], STUCCO, { top: PAINT.roof })
		quad(m, [-10, 10], [BASE + 2.54, BASE + 3.2], 2.26, RED)
		quad(m, [-10, 10], [BASE, BASE + 2.3], 2.26, PAINT.dark)
		for (const s of [-1, 1]) {
			m.box([s * 10.65, 0, -3.6], [0.5, 1.6, 9.7], STUCCO, { top: RED })
			quad(m, [s * 6.6 - 4.3, s * 6.6 + 4.3], [0, 1.6], -8.8, STUCCO)
		}
	},
}
