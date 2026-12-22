import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const RED = '#96382a'
const STUCCO = '#e9e1d0'
const LOG = '#a27a4e'
const GAP = '#35271b'
const CORE = '#6e5133'
const MAIZE = '#d6a23c'
const CLAY = '#b9895f'
const COTTON = '#e4ddc9'
const REED = '#b69a5e'
const BEANS = '#4a2b22'

const BIN_Z = -3.1
const BIN_H = 3.2

/** Square crib of notched logs, ends crossing at the corners, as the Codex Mendoza draws tribute bins. */
function crib(m: Mesher, x: number, open: boolean) {
	const s = 2.3
	const base = 0.35
	m.at(x, 0, BIN_Z, 0, () => {
		m.made('stone', () => {
			for (const sz of [-1, 1])
				m.box([0, 0, sz * 0.85], [s, base, 0.45], PAINT.stone)
		})
		m.made('timber', () => {
			m.box([0, base, 0], [s - 0.32, BIN_H + 0.12, s - 0.32], CORE)
			for (let i = 0; i < 7; i++)
				for (const side of [-1, 1]) {
					const at = side * (s / 2 - 0.11)
					m.box(
						i % 2 ? [at, base + i * 0.46, 0] : [0, base + i * 0.46, at],
						i % 2 ? [0.22, 0.41, s + 0.36] : [s + 0.36, 0.41, 0.22],
						i % 3 ? LOG : '#86613d',
					)
				}
		})
		const top = base + BIN_H + 0.12
		if (open)
			m.made('plant', () =>
				m.frustum([0, top, 0], [s - 0.4, s - 0.4], [0.5, 0.4], 0.55, MAIZE),
			)
		else
			m.frustum([0, top, 0], [s + 0.55, s + 0.55], [0.3, 0.3], 1, PAINT.thatch)
	})
}

/** Cuezcomatl: a swelling wattle-and-clay jar on stones under a thatch cone. */
function cuezcomatl(m: Mesher, x: number, plastered: boolean, open: boolean) {
	const wall = plastered ? STUCCO : CLAY
	const profile = [
		[0.75, 0.4],
		[1.08, 1.5],
		[1.2, 2.6],
		[0.98, 3.5],
		[0.82, 3.8],
	] as const
	m.at(x, 0, BIN_Z, 0, () => {
		m.made('stone', () =>
			m.round([0, 0, 0], 1, 0.85, 0.4, PAINT.stone, { sides: 8 }),
		)
		m.made(plastered ? 'stucco' : 'earth', () => {
			for (let i = 1; i < profile.length; i++) {
				const [r0, y0] = profile[i - 1]!
				const [r1, y1] = profile[i]!
				m.round([0, y0, 0], r0, r1, y1 - y0, wall, { sides: 9, top: GAP })
			}
		})
		m.made('timber', () => {
			m.round([0, 2.55, 0], 1.23, 1.23, 0.12, PAINT.timber, { sides: 9 })
			// The hatch the ears are taken from.
			m.box([0, 1.5, -1.12], [0.55, 0.65, 0.16], GAP)
		})
		if (open)
			m.made('plant', () =>
				m.round([0, 3.8, 0], 0.76, 0.1, 0.45, MAIZE, { sides: 8 }),
			)
		else m.round([0, 3.75, 0], 1.3, 0.06, 1.15, PAINT.thatch, { sides: 9 })
	})
}

/** Petlacalli, the lidded reed coffer the storehouse is named for. */
function coffer(m: Mesher, x: number, y: number, z: number, angle = 0) {
	m.at(x, y, z, angle, () => {
		m.made('thatch', () => {
			m.box([0, 0, 0], [0.8, 0.45, 0.55], REED)
			m.box([0, 0.45, 0], [0.88, 0.14, 0.63], PAINT.thatch)
		})
	})
}

function basket(m: Mesher, x: number, z: number, fill: string) {
	m.made('thatch', () =>
		m.round([x, 0, z], 0.28, 0.42, 0.45, PAINT.thatch, {
			sides: 7,
			top: fill,
		}),
	)
}

/** Folded cotton mantles, tied in loads. */
function bundles(m: Mesher, x: number, y: number, z: number, count: number) {
	for (let i = 0; i < count; i++) {
		const by = y + i * 0.24
		m.box([x, by, z], [0.95 - i * 0.05, 0.21, 0.7], i % 3 === 2 ? RED : COTTON)
		m.made('timber', () => m.box([x, by, z], [0.08, 0.24, 0.76], PAINT.timber))
	}
}

/** The long range of store rooms along the back, doors to the yard. */
function range(m: Mesher, doors: number, seed: number) {
	const h = 3.3
	const front = 1.6
	const w = 15.6
	const pier = 1.15
	const bay = (w - pier) / doors
	m.made('stone', () =>
		m.box([0, 0, 3.6], [w + 0.2, 0.3, 4.2], PAINT.stone, {
			top: PAINT.earth,
		}),
	)
	m.box([0, 0.3, 4.45], [w, h - 0.3, 2.3], STUCCO)
	m.face(
		[
			[7.2, 0.33, 3.26],
			[-7.2, 0.33, 3.26],
			[-7.2, h, 3.26],
			[7.2, h, 3.26],
		],
		PAINT.dark,
	)
	for (const side of [-1, 1])
		m.box([side * (w / 2 - 0.25), 0.3, 2.75], [0.5, h - 0.3, 1.15], STUCCO)
	for (let i = 0; i <= doors; i++) {
		const x = -w / 2 + pier / 2 + i * bay
		m.box([x, 0.3, front + 0.3], [pier, h - 0.3, 0.55], STUCCO)
		m.box([x, 0.3, front + 0.28], [pier + 0.06, 0.8, 0.62], RED)
	}
	m.made('timber', () =>
		m.box([0, 2.45, front + 0.27], [w - 0.1, 0.24, 0.66], PAINT.timber),
	)
	m.box([0, 2.69, front + 0.3], [w, h - 2.69, 0.56], STUCCO)
	// Flat roof: beam ends, slab, parapet.
	m.made('timber', () => {
		for (let i = 0; i < 8; i++)
			m.box([-6.9 + i * 1.97, h - 0.26, 1.45], [0.2, 0.2, 0.5], PAINT.timber)
	})
	m.box([0, h, 3.63], [w + 0.2, 0.18, 4.2], PAINT.roof)
	for (const z of [1.66, 5.6])
		m.box([0, h + 0.18, z], [w + 0.24, 0.4, 0.26], STUCCO)
	for (const side of [-1, 1])
		m.box([side * (w / 2), h + 0.18, 3.63], [0.28, 0.36, 3.68], STUCCO)
	m.box([0, h + 0.58, 1.66], [w + 0.3, 0.1, 0.34], RED)

	// Ears drying on the roof, and goods just inside the doors.
	const r = random(seed)
	m.made('plant', () => {
		for (let i = 0; i < 6; i++)
			m.box(
				[-6 + i * 1.3 + r() * 0.3, h + 0.18, 3.3 + r() * 1.2],
				[0.9, 0.08 + r() * 0.05, 1],
				i % 4 === 3 ? '#8f4a2c' : MAIZE,
			)
	})
	for (let i = 0; i < doors; i++) {
		const x = -w / 2 + pier + i * bay + (bay - pier) / 2
		if (i % 2) coffer(m, x - 0.2, 0.3, 2.75)
		else bundles(m, x + 0.2, 0.3, 2.75, 3)
	}
}

/** The calpixqui's porch: timber posts, a mat, a seat with a back and painted account sheets. */
function porch(m: Mesher, side: 1 | -1) {
	m.at(side * 5.9, 0, -0.55, 0, () => {
		m.box([0, 0, 0], [3.7, 0.35, 4.3], STUCCO, { top: PAINT.paving })
		m.box([side * 1.65, 0.35, 0], [0.35, 2.4, 4.3], STUCCO)
		m.box([side * 1.63, 0.35, 0], [0.45, 0.8, 4.34], RED)
		m.made('timber', () => {
			for (const z of [-1.95, 0.1])
				m.box([-side * 1.6, 0.35, z], [0.28, 2.4, 0.28], PAINT.timber)
			m.box([-side * 1.6, 2.75, 0], [0.3, 0.22, 4.3], PAINT.timber)
			m.box([side * 1.6, 2.75, 0], [0.3, 0.22, 4.3], PAINT.timber)
		})
		m.box([0, 2.97, 0], [3.8, 0.16, 4.4], PAINT.roof)
		m.box([0, 3.13, -2.08], [3.84, 0.3, 0.22], STUCCO)
		m.box([-side * 1.8, 3.13, 0.1], [0.22, 0.26, 4.1], STUCCO)
		m.box([0, 3.43, -2.08], [3.9, 0.09, 0.3], RED)
		m.made('thatch', () => {
			m.box([0, 0.35, -0.4], [2.2, 0.05, 2], PAINT.thatch)
			m.box([side * 0.75, 0.4, -0.4], [0.6, 0.35, 0.65], REED)
			m.box([side * 1.02, 0.75, -0.4], [0.14, 0.65, 0.65], REED)
		})
		m.box([-side * 0.1, 0.4, -0.55], [0.75, 0.04, 0.55], COTTON)
		m.box([-side * 0.1, 0.44, -0.55], [0.5, 0.01, 0.1], RED)
		coffer(m, side * 0.9, 0.35, 1.1, Math.PI / 2)
		bundles(m, -side * 0.3, 0.35, 1.35, 5)
	})
}

function yard(m: Mesher) {
	m.made('earth', () => m.box([0, 0, -2.2], [15.9, 0.04, 7.5], '#97805f'))
	// A low street wall with a wide gate; the bins stand well over it.
	for (const side of [-1, 1]) {
		m.box([side * 5, 0, -5.82], [5.9, 0.75, 0.3], STUCCO)
		m.box([side * 5, 0.75, -5.82], [5.94, 0.12, 0.38], RED)
		m.box([side * 7.82, 0, -2.2], [0.28, 0.72, 6.9], STUCCO)
	}
}

/** A notched log leaning on the open bin, for the porters to climb. */
function ladder(m: Mesher, x: number) {
	const ring = (y: number, z: number): [number, number, number][] => [
		[x - 0.12, y, z - 0.1],
		[x + 0.12, y, z - 0.1],
		[x + 0.12, y, z + 0.1],
		[x - 0.12, y, z + 0.1],
	]
	m.made('timber', () => {
		m.loft(ring(0, -5.35), ring(3.9, -4.45), LOG)
		for (let i = 1; i < 5; i++)
			m.box([x, i * 0.7, -5.39 + i * 0.16], [0.42, 0.1, 0.22], LOG)
	})
}

export const granary: HouseModel = {
	w: 16,
	d: 12,
	variants: [
		// State storehouse: square log bins, the steward to the east.
		(m) => {
			yard(m)
			range(m, 5, 3)
			porch(m, 1)
			for (let i = 0; i < 4; i++) crib(m, -6.3 + i * 2.95, i === 2)
			ladder(m, -0.4)
			basket(m, -4.82, -2, MAIZE)
			basket(m, -1.87, -4.6, BEANS)
			basket(m, 4.4, -3.5, MAIZE)
			basket(m, 5.3, -3.9, BEANS)
		},
		// Ward store: clay-and-wattle cuezcomates, the steward to the west.
		(m) => {
			yard(m)
			range(m, 4, 11)
			porch(m, -1)
			for (let i = 0; i < 4; i++)
				cuezcomatl(m, -2.2 + i * 2.85, i % 2 === 0, i === 1)
			ladder(m, 0.65)
			basket(m, -0.75, -4.6, MAIZE)
			basket(m, -4.5, -3.6, BEANS)
			basket(m, -5.4, -4.1, MAIZE)
			bundles(m, -6.6, 0, -3.8, 4)
		},
	],
	plain(m) {
		m.box([0, 0, 3.6], [15.8, 3.9, 4.2], STUCCO, { top: PAINT.roof })
		m.box([5.9, 0, -0.55], [3.8, 3.4, 4.4], STUCCO, { top: PAINT.roof })
		m.made('timber', () => {
			for (let i = 0; i < 4; i++)
				m.box([-6.3 + i * 2.95, 0, BIN_Z], [2.5, 4.2, 2.5], LOG, {
					top: PAINT.thatch,
				})
		})
	},
	// Clear in both variants: the yard between bins and doors, and the gate.
	zones: [
		{
			x: 0,
			z: -0.1,
			w: 6.8,
			d: 2.2,
			y: 0.04,
			people: 4,
			mix: { porter: 70, commoner: 20, noble: 10 },
			still: 0.35,
			facing: -Math.PI / 2,
		},
		{
			x: -1.3,
			z: -5.3,
			w: 1.2,
			d: 0.6,
			y: 0.04,
			people: 1,
			mix: { warrior: 60, porter: 40 },
			still: 0.6,
			facing: Math.PI / 2,
		},
	],
}
