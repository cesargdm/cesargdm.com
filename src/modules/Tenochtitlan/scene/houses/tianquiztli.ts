import { random } from '@/lib/tenochtitlan/city'
import type { Zone } from '@/lib/tenochtitlan/crowd'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Rand = () => number
type Goods = (m: Mesher, r: Rand) => void

const C = {
	yard: '#a8926f',
	lime: '#e9e1d0',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	reed: '#c2a866',
	reedDark: '#94794a',
	cotton: '#e6dcc6',
	clay: '#a8623c',
	clayDark: '#7d4a33',
	clayPale: '#c48d5f',
	leaf: '#5d7a36',
	maize: '#d4a93e',
	chilli: '#a12d1f',
	tomato: '#c2512a',
	fish: '#a9b6b1',
	dark: '#2b2522',
	wood: '#7a5636',
	water: '#4d6a66',
}

/** A low cone with no floor: a heap of anything. */
function heap(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	radius: number,
	h: number,
	color: string,
	sides = 6,
) {
	const at = (i: number): P => {
		const a = (i / sides) * Math.PI * 2
		return [x + Math.cos(a) * radius, y, z + Math.sin(a) * radius]
	}
	for (let i = 0; i < sides; i++)
		m.face([at(i + 1), at(i), [x, y + h, z]], color)
}

/** A level four-cornered thing seen only from above. */
function leaf(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	long: number,
	wide: number,
	color: string,
) {
	m.face(
		[
			[x - long / 2, y, z],
			[x, y, z + wide / 2],
			[x + long / 2, y, z],
			[x, y, z - wide / 2],
		],
		color,
	)
}

function basket(m: Mesher, x: number, z: number, color: string, s = 1) {
	m.made('thatch', () =>
		m.round([x, 0.09, z], 0.25 * s, 0.38 * s, 0.38 * s, C.reedDark, {
			sides: 5,
		}),
	)
	heap(m, x, 0.47 * s + 0.01, z, 0.35 * s, 0.26 * s, color, 5)
}

function pot(m: Mesher, x: number, z: number, s: number, color: string) {
	m.made('earth', () => {
		m.round([x, 0.09, z], s * 0.55, s, s * 0.8, color, { sides: 5 })
		m.round([x, 0.09 + s * 0.8, z], s, s * 0.5, s * 0.7, color, {
			sides: 5,
			top: C.dark,
		})
	})
}

const produce =
	(color: string, other: string): Goods =>
	(m, r) => {
		basket(m, -0.85, 0.3, color, 1.1)
		basket(m, 0.85, 0.3, other)
		for (let i = 0; i < 4; i++)
			heap(
				m,
				(i - 1.5) * 0.6,
				0.09,
				-0.45 + r() * 0.15,
				0.26,
				0.22 + r() * 0.1,
				i % 3 ? color : other,
			)
	}

const maize: Goods = (m, r) => {
	basket(m, -0.8, 0.25, C.maize, 1.2)
	basket(m, 0.2, 0.3, '#4a4a63')
	basket(m, 0.95, 0.2, C.cotton, 0.9)
	// Loose ears laid side by side.
	for (let i = 0; i < 9; i++)
		m.box(
			[(i - 4) * 0.26, 0.09, -0.48 + r() * 0.1],
			[0.11, 0.09, 0.36],
			[C.maize, C.ochre, C.maize, C.chilli][i % 4]!,
		)
}

const fish: Goods = (m, r) => {
	m.made('plant', () => m.box([0, 0.09, 0], [2.4, 0.04, 1.3], C.leaf))
	for (let i = 0; i < 14; i++)
		leaf(
			m,
			((i % 7) - 3) * 0.3,
			0.16,
			(i < 7 ? -0.3 : 0.2) + r() * 0.15,
			0.17,
			0.55,
			i % 3 ? C.fish : '#64746d',
		)
	basket(m, 1, 0.45, C.fish, 0.8)
	pot(m, -1.05, 0.4, 0.27, C.clayDark)
}

const pottery: Goods = (m, r) => {
	pot(m, -0.9, 0.25, 0.42, C.clay)
	pot(m, 0, 0.35, 0.3, C.clayPale)
	pot(m, 0.85, 0.15, 0.36, C.clayDark)
	for (let i = 0; i < 4; i++)
		m.made('earth', () =>
			m.round(
				[(i - 1.5) * 0.65, 0.09, -0.5 + r() * 0.1],
				0.12,
				0.22,
				0.14,
				i % 2 ? C.red : C.clay,
				{ sides: 5, top: C.dark },
			),
		)
}

const cloth: Goods = (m, r) => {
	const colors = [C.cotton, C.lime, C.red, C.blue, C.ochre, C.cotton]
	for (let i = 0; i < 6; i++) {
		const x = ((i % 3) - 1) * 0.82
		const z = i < 3 ? -0.35 : 0.35
		const h = 0.12 + r() * 0.25
		m.box([x, 0.09, z], [0.66, h, 0.54], colors[i]!)
		leaf(m, x, 0.1 + h, z, 0.6, 0.2, colors[(i + 2) % 6]!)
	}
}

const salt: Goods = (m) => {
	heap(m, -0.75, 0.09, 0.15, 0.6, 0.55, '#f3f0e6', 8)
	for (let i = 0; i < 6; i++)
		m.round(
			[0.15 + (i % 3) * 0.4, 0.09, i < 3 ? -0.35 : 0.25],
			0.16,
			0.09,
			0.2,
			'#f3f0e6',
			{ sides: 6 },
		)
}

const turkeys: Goods = (m) => {
	for (const [x, z] of [
		[-0.8, 0.1],
		[0, -0.2],
		[0.75, 0.25],
	] as const) {
		heap(m, x, 0.22, z, 0.3, 0.45, C.dark, 5)
		heap(m, x, 0.09, z, 0.3, 0.14, C.wood, 4)
		m.box([x + 0.22, 0.42, z], [0.09, 0.34, 0.09], C.chilli)
		const tail: P[] = [
			[x - 0.15, 0.35, z],
			[x - 0.45, 0.78, z - 0.3],
			[x - 0.45, 0.78, z + 0.3],
		]
		m.face(tail, C.wood)
		m.face([...tail].reverse(), C.wood)
	}
}

const mats: Goods = (m) => {
	m.made('thatch', () => {
		for (let i = 0; i < 4; i++)
			m.round(
				[-1 + i * 0.38, 0.09, 0.3],
				0.17,
				0.16,
				1.05 + (i % 2) * 0.2,
				i % 2 ? C.reed : C.reedDark,
				{ sides: 6 },
			)
	})
	basket(m, 0.75, 0.2, C.reed)
	basket(m, 0.45, -0.45, C.reedDark, 0.75)
}

const wood: Goods = (m, r) => {
	m.made('timber', () => {
		for (let i = 0; i < 10; i++)
			m.box(
				[-0.7 + (i % 4) * 0.22, 0.09 + Math.floor(i / 4) * 0.17, r() * 0.1],
				[0.17, 0.16, 1.2],
				i % 3 ? C.wood : PAINT.timber,
			)
	})
	heap(m, 0.7, 0.09, 0, 0.55, 0.45, C.dark, 7)
}

function pole(m: Mesher, x: number, z: number, y: number, h: number) {
	const at = (i: number, height: number): P => [
		x + Math.cos(i * 2.1) * 0.07,
		height,
		z + Math.sin(i * 2.1) * 0.07,
	]
	m.made('timber', () => {
		for (let i = 0; i < 3; i++)
			m.face(
				[at(i + 1, y), at(i, y), at(i, y + h), at(i + 1, y + h)],
				PAINT.timber,
			)
	})
}

/** A cloth or reed mat slung on four poles, higher behind the seller. */
function awning(m: Mesher, color: string) {
	const cloth: P[] = [
		[-1.45, 1.75, -0.55],
		[-1.45, 2.15, 1.95],
		[1.45, 2.15, 1.95],
		[1.45, 1.75, -0.55],
	]
	m.made('thatch', () => {
		m.face(cloth, color)
		m.face([...cloth].reverse(), color)
	})
	// A dyed hem on the street side.
	if (color === C.cotton)
		m.face(
			[
				[-1.45, 1.57, -0.56],
				[-1.45, 1.75, -0.56],
				[1.45, 1.75, -0.56],
				[1.45, 1.57, -0.56],
			],
			C.red,
		)
	for (const x of [-1.38, 1.38]) {
		pole(m, x, -0.5, 0, 1.77)
		pole(m, x, 1.9, 0, 2.17)
	}
}

/** Where each seller's goods lie, and which way the seller's back is turned. */
const STALLS: [x: number, z: number, angle: number][] = [
	[-8.5, -8.6, 0],
	[-4.4, -8.6, 0],
	[4.4, -8.6, 0],
	[8.5, -8.6, 0],
	[-9.3, -2.2, -Math.PI / 2],
	[-9.3, 2.7, -Math.PI / 2],
	[9.3, -2.2, Math.PI / 2],
	[9.3, 2.7, Math.PI / 2],
	[-7.8, 7.3, 0],
	[7.8, 7.3, 0],
]

function stalls(m: Mesher, list: [Goods, string?][], seed: number) {
	const r = random(seed)
	list.forEach(([goods, shade], i) => {
		const [x, z, angle] = STALLS[i]!
		m.at(x, 0, z, angle, () => {
			// The petate runs back under the seller.
			m.made('thatch', () =>
				leafRect(m, [-1.35, -0.85, 1.35, 1.6], 0.08, C.reed),
			)
			goods(m, r)
			if (shade) awning(m, shade)
		})
	})
}

function leafRect(
	m: Mesher,
	[x0, z0, x1, z1]: [number, number, number, number],
	y: number,
	color: string,
) {
	m.face(
		[
			[x0, y, z0],
			[x0, y, z1],
			[x1, y, z1],
			[x1, y, z0],
		],
		color,
	)
}

function disc(
	m: Mesher,
	y: number,
	r: number,
	h: number,
	color: string,
	top = color,
) {
	m.round([0, y, 0], r, r - 0.04, h, color, { sides: 14, top })
}

/**
 * The market altar: a low round platform with a carved sun stone, on which
 * sellers left what they sold (Durán, Historia, on the tianguis).
 */
function momoztli(m: Mesher) {
	m.at(0, 0, 1, 0, () => {
		m.made('stone', () => disc(m, 0, 2.55, 0.28, PAINT.stone))
		disc(m, 0.28, 2.3, 0.62, C.lime)
		disc(m, 0.9, 2.36, 0.18, C.red)
		disc(m, 1.08, 2.46, 0.16, C.lime, PAINT.paving)
		// Stair to the street between two low balustrades.
		for (let i = 0; i < 4; i++)
			m.box(
				[0, i * 0.31, -2.9 + i * 0.14],
				[1.5, 0.31, 1.2 - i * 0.28],
				i % 2 ? PAINT.stuccoShade : C.lime,
			)
		for (const x of [-0.9, 0.9])
			m.frustum([x, 0, -2.75], [0.3, 1.5], [0.3, 0.5], 1.24, C.red)
		m.made('stone', () => {
			disc(m, 1.24, 0.95, 0.34, '#8f877a')
			disc(m, 1.58, 0.68, 0.05, '#7a7266')
			// Sun rays and the hollow at the centre.
			for (let i = 0; i < 8; i++) {
				const a = (i / 8) * Math.PI * 2
				const at = (t: number, d: number): P => [
					Math.cos(t) * d,
					1.65,
					Math.sin(t) * d,
				]
				m.face([at(a, 0.64), at(a - 0.22, 0.3), at(a + 0.22, 0.3)], C.ochre)
			}
			m.round([0, 1.63, 0], 0.22, 0.2, 0.05, C.dark, { sides: 8 })
		})
		// Offerings from the stalls.
		for (const [x, z, color] of [
			[-1.5, -0.5, C.maize],
			[-1.2, 0.9, C.chilli],
			[1.45, 0.6, C.tomato],
			[1.3, -0.9, C.leaf],
		] as const)
			heap(m, x, 1.25, z, 0.36, 0.17, color)
		for (const x of [-1.7, 1.7])
			m.made('earth', () =>
				m.at(x, 1.24, -1.2, 0, () => {
					m.round([0, 0, 0], 0.16, 0.3, 0.42, C.clay, {
						sides: 6,
						top: C.dark,
					})
					heap(m, 0, 0.43, 0, 0.18, 0.24, C.tomato, 4)
				}),
			)
	})
}

/** The shade where the market's overseers sat to settle quarrels. */
function shelter(m: Mesher, roof: 'flat' | 'thatch') {
	m.at(0, 0, 8.6, 0, () => {
		m.box([0, 0, 0], [6.4, 0.45, 3.4], C.lime, { top: PAINT.paving })
		m.box([0, 0, -1.9], [2.4, 0.22, 0.4], PAINT.stuccoShade)
		m.box([0, 0.45, 1.5], [6, 2.2, 0.3], C.lime)
		m.box([0, 0.45, 1.33], [5.96, 0.7, 0.06], C.red)
		m.made('timber', () => {
			for (const x of [-2.9, -1, 1, 2.9])
				m.box([x, 0.45, -1.45], [0.24, 2.2, 0.24], PAINT.timber)
		})
		if (roof === 'flat') {
			m.made('earth', () => m.box([0, 2.65, 0], [6.6, 0.25, 3.5], PAINT.roof))
			m.box([0, 2.6, -1.77], [6.64, 0.34, 0.08], C.red)
			m.box([0, 2.9, 1.55], [6.6, 0.4, 0.3], C.lime)
			m.box([-3.15, 2.9, -0.15], [0.3, 0.4, 3.1], C.lime)
			m.box([3.15, 2.9, -0.15], [0.3, 0.4, 3.1], C.lime)
		} else
			m.made('thatch', () =>
				m.frustum([0, 2.65, 0], [7, 4.1], [5.4, 0.3], 1.4, PAINT.thatch),
			)
		// Reed seats with backs.
		m.made('thatch', () => {
			for (const x of [-1.9, 0, 1.9]) {
				m.box([x, 0.45, 0.55], [0.8, 0.14, 0.7], C.reed)
				m.box([x, 0.59, 0.95], [0.8, 0.8, 0.12], C.reedDark)
			}
		})
	})
}

function yard(m: Mesher) {
	m.made('earth', () => m.box([0, 0, 0], [23.6, 0.05, 21.6], C.yard))
	// Stone kerbs mark the market ground, open to the street.
	m.made('stone', () => {
		for (const x of [-11.75, 11.75])
			m.box([x, 0, 0], [0.4, 0.3, 21.8], PAINT.stone)
		m.box([0, 0, 10.8], [23.1, 0.3, 0.3], PAINT.stone)
		for (const x of [-7, 7]) m.box([x, 0, -10.8], [9.1, 0.24, 0.3], PAINT.stone)
	})
	leafRect(m, [-3.6, -3.4, 3.6, 4.4], 0.07, PAINT.paving)
}

/** A porter's load set down: a carrying frame roped with bundles. */
function load(m: Mesher, x: number, z: number) {
	m.made('timber', () => m.box([x, 0.05, z + 0.34], [0.8, 0.95, 0.08], C.wood))
	m.box([x, 0.05, z], [0.7, 0.45, 0.55], C.cotton)
	m.made('thatch', () =>
		m.box([x, 0.5, z + 0.05], [0.62, 0.36, 0.45], C.reedDark),
	)
}

function market(
	m: Mesher,
	list: [Goods, string?][],
	roof: 'flat' | 'thatch',
	seed: number,
) {
	yard(m)
	momoztli(m)
	shelter(m, roof)
	stalls(m, list, seed)
}

const TOMATOES = produce(C.tomato, C.leaf)
const CHILLIES = produce(C.chilli, '#6d8a34')

/** Sellers, one to a mat, sit behind their goods facing the buyers. */
const sellers: Zone[] = STALLS.map(([x, z, angle]) => ({
	x: x + Math.sin(angle) * 1.25,
	z: z + Math.cos(angle) * 1.25,
	w: angle ? 0.2 : 0.8,
	d: angle ? 0.8 : 0.2,
	y: 0.08,
	people: 1,
	mix: { woman: 3, commoner: 2 },
	selling: true,
	facing: Math.PI / 2 + angle,
}))

export const tianquiztli: HouseModel = {
	w: 24,
	d: 22,
	variants: [
		// Food above all.
		(m) => {
			market(
				m,
				[
					[maize, C.cotton],
					[CHILLIES],
					[TOMATOES, C.reed],
					[fish, C.cotton],
					[pottery],
					[produce(C.leaf, C.ochre), C.reed],
					[turkeys],
					[salt, C.cotton],
					[maize],
					[CHILLIES, C.ochre],
				],
				'flat',
				3,
			)
			load(m, -5.4, 9.3)
		},
		// Wares of the craft wards beside the food.
		(m) => {
			market(
				m,
				[
					[pottery, C.reed],
					[cloth, C.cotton],
					[maize],
					[mats, C.reed],
					[cloth, C.blue],
					[wood],
					[TOMATOES, C.cotton],
					[pottery],
					[CHILLIES],
					[mats, C.cotton],
				],
				'thatch',
				11,
			)
		},
		// By a canal: the catch and greens come in by canoe.
		(m) => {
			market(
				m,
				[
					[fish, C.reed],
					[salt],
					[produce(C.leaf, C.clayPale), C.cotton],
					[fish, C.reed],
					[mats],
					[maize, C.cotton],
					[fish, C.cotton],
					[TOMATOES],
					[turkeys, C.reed],
					[CHILLIES],
				],
				'flat',
				23,
			)
			m.made('stone', () => m.box([7.6, 0, 9.3], [7, 0.08, 1.5], C.water))
			const ring = (y: number, long: number, wide: number): P[] => [
				[7.6 - long, y, 9.3],
				[7.6 - long * 0.7, y, 9.3 - wide],
				[7.6 + long * 0.7, y, 9.3 - wide],
				[7.6 + long, y, 9.3],
				[7.6 + long * 0.7, y, 9.3 + wide],
				[7.6 - long * 0.7, y, 9.3 + wide],
			]
			m.made('timber', () =>
				m.loft(ring(0.09, 2.4, 0.3), ring(0.45, 2.9, 0.55), C.wood, PAINT.dark),
			)
			for (const [x, color] of [
				[6.3, C.leaf],
				[7.6, C.fish],
				[8.9, C.tomato],
			] as const)
				heap(m, x, 0.46, 9.3, 0.42, 0.4, color)
		},
	],
	plain(m) {
		m.made('earth', () => m.box([0, 0, 0], [23.6, 0.05, 21.6], C.yard))
		m.round([0, 0, 1], 2.5, 2.4, 1.25, C.lime, { sides: 8, top: PAINT.paving })
		m.box([0, 0, 9], [6.4, 2.9, 3], C.lime, { top: PAINT.roof })
		const colors = [C.cotton, C.reed, C.cotton, C.reed, C.reedDark, C.ochre]
		for (const [i, n] of [0, 3, 5, 7, 8, 9].entries()) {
			const [x, z] = STALLS[n]!
			leafRect(m, [x - 1.4, z - 0.6, x + 1.4, z + 1.6], 1.9, colors[i]!)
		}
	},
	zones: [
		...sellers,
		// Buyers, more women than men, and porters with their loads.
		{
			x: 0,
			z: -5,
			w: 12,
			d: 2,
			y: 0.05,
			people: 7,
			mix: { woman: 45, commoner: 35, porter: 15, noble: 5 },
			still: 0.45,
		},
		...[-5.2, 5.2].map((x): Zone => ({
			x,
			z: 0.8,
			w: 2.6,
			d: 6,
			y: 0.05,
			people: 3,
			mix: { woman: 45, commoner: 40, porter: 15 },
			still: 0.6,
		})),
		// Two overseers before their seats.
		{
			x: 0,
			z: 8.4,
			w: 3.8,
			d: 0.2,
			y: 0.45,
			people: 2,
			mix: { noble: 1 },
			still: 1,
			facing: Math.PI / 2,
		},
	],
}
