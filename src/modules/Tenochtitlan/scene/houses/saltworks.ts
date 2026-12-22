import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	yard: '#a8967a',
	lime: '#e9e1d0',
	adobe: '#b09272',
	red: '#96382a',
	// Soil sorted by colour: raw salty earth, wet charge, grey spent waste.
	soil: '#8a7256',
	wet: '#574431',
	spent: '#9b9283',
	spentDark: '#7f776a',
	crust: '#d8d1c0',
	salt: '#f1ede3',
	brine: '#6e6a4e',
	clay: '#a65f3f',
	soot: '#3d332c',
	ember: '#d2691e',
	reed: '#7f8a4a',
}

/**
 * A surface of revolution from a profile of [radius, height] pairs, run from the
 * outer foot up over the lip and down inside; the last ring is closed by `fill`.
 */
function turned(
	m: Mesher,
	x: number,
	z: number,
	profile: [number, number][],
	color: string,
	fill = color,
	sides = 7,
) {
	const rings = profile.map(([r, y]) =>
		Array.from({ length: sides }, (_, i): P => {
			const a = (i / sides) * Math.PI * 2
			return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
		}),
	)
	for (let k = 1; k < rings.length; k++)
		for (let i = 0; i < sides; i++) {
			const j = (i + 1) % sides
			const low = rings[k - 1]!
			const high = rings[k]!
			m.face([low[j]!, low[i]!, high[i]!, high[j]!], color)
		}
	m.face([...rings.at(-1)!].reverse(), fill)
}

/** A big open-mouthed jar of brine or water, `s` times a metre across. */
function jar(m: Mesher, x: number, z: number, s: number, y = 0) {
	m.made('earth', () =>
		turned(
			m,
			x,
			z,
			[
				[0.24 * s, y],
				[0.5 * s, y + 0.42 * s],
				[0.3 * s, y + 0.8 * s],
				[0.36 * s, y + 0.9 * s],
				[0.26 * s, y + 0.9 * s],
				[0.24 * s, y + 0.76 * s],
			],
			C.clay,
			C.brine,
			6,
		),
	)
}

/**
 * A leaching filter: an earthen drum with a hollow top holding salty soil, and a
 * cane spout dripping brine into a jar (Parsons, Nexquipayac).
 */
function filter(m: Mesher, x: number, z: number, side: 1 | -1) {
	m.made('earth', () =>
		turned(
			m,
			x,
			z,
			[
				[1.05, 0],
				[0.85, 0.8],
				[0.66, 0.84],
				[0.42, 0.55],
			],
			C.soil,
			C.wet,
			7,
		),
	)
	m.box([x, 0.2, z + side * 1.1], [0.07, 0.07, 0.5], PAINT.thatch)
	jar(m, x, z + side * 1.5, 0.75)
}

/** A tlatel: the mound of spent earth that marks a salt yard from far off. */
function heap(m: Mesher, x: number, z: number, r: number, h: number) {
	m.made('earth', () => {
		m.round([x, 0, z], r, r * 0.6, h * 0.55, C.spentDark, { sides: 8 })
		m.round([x + r * 0.08, h * 0.55, z], r * 0.6, r * 0.12, h * 0.45, C.spent, {
			sides: 8,
		})
		m.round([x - r * 0.7, 0, z + r * 0.35], r * 0.4, 0, h * 0.4, C.spent, {
			sides: 6,
		})
	})
}

/** Scraped salty soil waiting to be charged into the filters. */
function raw(m: Mesher, x: number, z: number) {
	m.made('earth', () => {
		m.round([x, 0, z], 0.8, 0.12, 0.65, C.soil, { sides: 6 })
		m.round([x + 0.6, 0, z + 0.35], 0.5, 0.08, 0.38, C.wet, { sides: 5 })
	})
}

/** A shallow solar pan: clay kerb, brine, and the white crust drying at one end. */
function pan(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	dry: number,
) {
	m.made('earth', () => {
		for (const s of [-1, 1]) {
			m.box([x, 0, z + (s * d) / 2], [w + 0.2, 0.2, 0.2], C.soil)
			m.box([x + (s * w) / 2, 0, z], [0.2, 0.17, d - 0.2], C.soil)
		}
	})
	const sheet = (x0: number, x1: number, color: string) =>
		m.face(
			[
				[x0, 0.09, z - d / 2],
				[x0, 0.09, z + d / 2],
				[x1, 0.09, z + d / 2],
				[x1, 0.09, z - d / 2],
			],
			color,
		)
	const edge = x - w / 2 + w * (1 - dry)
	sheet(x - w / 2, edge, C.brine)
	sheet(edge, x + w / 2, C.crust)
}

/** Loaves of salt, moulded and set out on a petate. */
function loaves(
	m: Mesher,
	x: number,
	z: number,
	columns: number,
	rows: number,
) {
	m.made('thatch', () =>
		m.box(
			[x, 0.03, z],
			[columns * 0.4 + 0.2, 0.05, rows * 0.4 + 0.2],
			PAINT.thatch,
		),
	)
	for (let i = 0; i < columns; i++)
		for (let j = 0; j < rows; j++)
			m.round(
				[
					x + (i - (columns - 1) / 2) * 0.4,
					0.08,
					z + (j - (rows - 1) / 2) * 0.4,
				],
				0.16,
				0.09,
				0.2 + ((i + j) % 2) * 0.06,
				C.salt,
				{ sides: 5 },
			)
}

/**
 * A boiling hearth along x: clay walls, a stoke hole to the street with embers,
 * and wide pots of brine set into the top.
 */
function hearth(m: Mesher, x: number, z: number, pots: number) {
	const w = pots * 1.15 + 0.2
	m.made('earth', () => {
		m.frustum([x, 0, z], [w + 0.2, 1.5], [w, 1.25], 0.6, C.adobe, {
			top: C.soot,
		})
		for (let i = 0; i < pots; i++) {
			const px = x + (i - (pots - 1) / 2) * 1.15
			m.box([px, 0.04, z - 0.73], [0.46, 0.38, 0.08], C.soot)
			m.box([px, 0.05, z - 0.775], [0.3, 0.14, 0.04], C.ember)
			turned(
				m,
				px,
				z,
				[
					[0.36, 0.58],
					[0.54, 0.86],
					[0.46, 0.86],
					[0.42, 0.78],
				],
				C.soot,
				i % 2 ? C.crust : C.brine,
				8,
			)
		}
	})
}

/** A grass lean-to on forked posts, high at the front, low at the back. */
function shed(m: Mesher, x: number, z: number, w: number, d: number) {
	const x0 = x - w / 2
	const x1 = x + w / 2
	const z0 = z - d / 2
	const z1 = z + d / 2
	for (const px of [x0 + 0.2, x, x1 - 0.2]) {
		m.box([px, 0, z0 + 0.2], [0.18, 2.45, 0.18], PAINT.timber)
		m.box([px, 0, z1 - 0.2], [0.18, 1.85, 0.18], PAINT.timber)
	}
	const top: P[] = [
		[x0 - 0.3, 2.62, z0 - 0.2],
		[x1 + 0.3, 2.62, z0 - 0.2],
		[x1 + 0.3, 2, z1 + 0.2],
		[x0 - 0.3, 2, z1 + 0.2],
	]
	m.made('thatch', () =>
		m.loft(
			top.map(([a, b, c]): P => [a, b - 0.2, c]),
			top,
			PAINT.thatch,
		),
	)
}

/** Split firewood stacked between two stakes. */
function wood(m: Mesher, x: number, z: number, length: number) {
	m.made('timber', () => {
		for (let row = 0; row < 3; row++)
			m.box(
				[x + (row % 2) * 0.1, row * 0.24, z],
				[length - row * 0.35, 0.2, 0.7 - row * 0.1],
				row % 2 ? PAINT.timber : '#83603f',
			)
	})
	for (const s of [-1, 1])
		m.box(
			[x + (s * length) / 2 + s * 0.12, 0, z],
			[0.12, 0.9, 0.12],
			PAINT.dark,
		)
}

/** The family's room and salt store: adobe, a real doorway, flat roof or thatch. */
function hut(
	m: Mesher,
	x: number,
	z: number,
	wall: string,
	roof: 'flat' | 'thatch',
) {
	const w = 5.2
	const d = 3.4
	const h = 2.3
	m.at(x, 0, z, 0, () => {
		for (const s of [-1, 1]) {
			m.box([(s * (w - 0.3)) / 2, 0, 0], [0.3, h, d], wall)
			m.box([s * 1.575, 0, -d / 2 + 0.15], [1.45, h, 0.3], wall)
			m.box([s * 0.91, 0, -d / 2 - 0.02], [0.14, 1.8, 0.12], PAINT.timber)
			if (wall === C.lime)
				m.box([s * 1.72, 0.2, -d / 2 - 0.02], [1.6, 0.45, 0.07], C.red)
		}
		m.box([0, 0, d / 2 - 0.15], [w - 0.6, h, 0.3], wall)
		m.box([0, 1.8, -d / 2 + 0.15], [1.7, h - 1.8, 0.24], wall)
		m.box([0, 1.8, -d / 2], [2.2, 0.16, 0.14], PAINT.timber)
		m.box([0, 0, 0.3], [w - 0.62, h - 0.05, 0.08], PAINT.dark)
		m.box([0, 0, 0], [w + 0.12, 0.2, d + 0.12], PAINT.stone, {
			top: PAINT.dark,
		})
		if (roof === 'flat') {
			m.made('earth', () =>
				m.box([0, h, 0], [w + 0.1, 0.16, d + 0.1], PAINT.roof),
			)
			for (const s of [-1, 1]) {
				m.box([0, h + 0.16, s * (d / 2 - 0.08)], [w + 0.18, 0.3, 0.26], wall)
				m.box([s * (w / 2 - 0.08), h + 0.16, 0], [0.26, 0.3, d - 0.4], wall)
			}
			for (let i = 0; i < 4; i++)
				m.box(
					[(i - 1.5) * 1.4, h - 0.22, -d / 2 - 0.08],
					[0.14, 0.14, 0.26],
					PAINT.timber,
				)
			return
		}
		m.made('thatch', () => {
			m.frustum(
				[0, h - 0.1, 0],
				[w + 0.9, d + 0.9],
				[w - 0.2, d * 0.5],
				0.85,
				PAINT.thatch,
			)
			m.frustum(
				[0, h + 0.7, 0],
				[w + 0.1, d * 0.6],
				[w - 0.8, 0.2],
				0.8,
				'#987942',
			)
		})
	})
}

/** A wooden rake or digging stick leaning on something. */
function tool(m: Mesher, x: number, z: number) {
	m.box([x, 0, z], [0.07, 1.6, 0.07], PAINT.timber)
	m.box([x, 1.55, z], [0.5, 0.12, 0.08], PAINT.timber)
}

/** Trodden earth bleached with salt, and the reeds of the lake margin. */
function lot(m: Mesher, seed: number) {
	const rnd = random(seed)
	m.made('earth', () => m.box([0, 0, 0], [18, 0.04, 14], C.yard))
	for (let i = 0; i < 10; i++) {
		const x = (rnd() - 0.5) * 14
		const z = (rnd() - 0.5) * 11
		const r = 0.4 + rnd() * 0.8
		m.made('earth', () =>
			m.face(
				[0, 1, 2, 3, 4].map((k): P => {
					const a = -(k / 5) * Math.PI * 2
					return [
						x + Math.cos(a) * r,
						0.05 + i * 0.001,
						z + Math.sin(a) * r * 0.7,
					]
				}),
				'#c3b8a0',
			),
		)
	}
	m.made('plant', () => {
		for (let i = 0; i < 16; i++) {
			const x = -8.6 + i * 1.14 + (rnd() - 0.5) * 0.4
			m.round([x, 0, 6.75], 0.2, 0, 0.4 + rnd() * 0.5, C.reed, { sides: 3 })
		}
	})
}

export const saltworks: HouseModel = {
	w: 18,
	d: 14,
	variants: [
		// A limed store-house, the hearth shed beside it, three filters behind.
		(m) => {
			lot(m, 3)
			hut(m, -5.6, -4.8, C.lime, 'flat')
			shed(m, 5.2, -4.2, 5.8, 3.8)
			hearth(m, 5.2, -4.3, 3)
			jar(m, 2.6, -1.8, 1.1)
			jar(m, 8.2, -1.6, 0.9)
			wood(m, 6.4, -1.4, 2.2)
			for (const x of [-7, -4.4, -1.8]) filter(m, x, -0.5, 1)
			loaves(m, -6.6, 2.9, 5, 3)
			pan(m, 0.4, 3.6, 3.4, 4.4, 0.3)
			pan(m, 4.3, 3.6, 3.4, 4.4, 0.65)
			heap(m, -6, 5, 1.9, 1.7)
			heap(m, -2.9, 4.8, 1.3, 1)
			heap(m, 7.4, 2.4, 1.4, 1.5)
			tool(m, -2.6, -4.2)
			raw(m, 1.1, 0)
		},
		// Thatched hut to the east, hearths under a long shed, pans on the lake side.
		(m) => {
			lot(m, 9)
			hut(m, 5.6, -4.6, C.adobe, 'thatch')
			shed(m, -5.2, -4.1, 6, 3.6)
			hearth(m, -6.2, -4.2, 2)
			jar(m, -3.2, -4.3, 1.2)
			wood(m, -6, -1.4, 2.6)
			filter(m, 3.4, -0.8, 1)
			filter(m, 6.2, -0.8, 1)
			jar(m, 8.2, 0.9, 1)
			for (const x of [-6.8, -3.4, 0]) pan(m, x, 1.8, 3, 3, (x + 8) / 11)
			loaves(m, 3, 2.9, 4, 4)
			heap(m, 6.3, 4.9, 1.9, 1.9)
			heap(m, -6.6, 5.2, 1.5, 1.2)
			heap(m, -3.3, 5.4, 1.1, 0.8)
			tool(m, 2.8, -4)
			raw(m, 0.6, -1.1)
		},
		// A leaching workshop: filters down the west side, the hearth at the middle.
		(m) => {
			lot(m, 21)
			hut(m, 5.8, -4.8, C.lime, 'flat')
			for (const z of [-4.8, -1.4, 2]) filter(m, -7.6, z, 1)
			for (const z of [-3.1, 0.3]) filter(m, -4.9, z, 1)
			shed(m, 3.2, 0.4, 5.6, 3.6)
			hearth(m, 3.2, 0.3, 3)
			wood(m, 7.4, 1.4, 1.6)
			jar(m, -0.6, 0.2, 1.2)
			loaves(m, 7.2, -1.6, 3, 3)
			pan(m, 0, 4.4, 4, 3, 0.5)
			heap(m, -6.4, 5.2, 1.7, 1.4)
			heap(m, 4.4, 4.7, 1.8, 1.8)
			heap(m, 7.3, 4.5, 1.3, 1)
			raw(m, -2.6, 3.4)
		},
	],
	plain(m) {
		m.made('earth', () => m.box([0, 0, 0], [18, 0.04, 14], C.yard))
		m.box([-5.6, 0, -4.8], [5.2, 2.7, 3.4], C.lime, { top: PAINT.roof })
		m.made('thatch', () => m.box([5, 2, -4], [6, 0.3, 3.8], PAINT.thatch))
		m.made('earth', () => {
			for (const [x, z] of [
				[-6, 5],
				[6.8, 4],
			] as const)
				m.round([x, 0, z], 1.8, 0.2, 1.6, C.spent, { sides: 4 })
		})
		m.box([1, 0.04, 3], [6, 0.08, 4], C.brine)
	},
	zones: [
		{
			x: 0,
			z: -4.2,
			w: 3,
			d: 4,
			y: 0.04,
			people: 4,
			mix: { commoner: 2, woman: 1, porter: 1 },
			still: 0.5,
		},
	],
}
