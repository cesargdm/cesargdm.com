import { IcosahedronGeometry } from 'three'

import { random } from '../../city'
import type { Mix, Zone } from '../../crowd'
import { heap as mound, PAINT, pyramid } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'
import { pot } from '../pottery'

type Rand = () => number
type Goods = {
	/** How busy its street is. */
	crowd: number
	/** Sellers on each side of a stall. */
	sellers: number
	/** Share of stalls with a shade. */
	shade: number
	/** Stock behind one side of a stall: local +x is the aisle, clear beyond 2. */
	stock: (m: Mesher, r: Rand) => void
	/** Small things, drawn up close. */
	wares: (m: Mesher, r: Rand) => void
}

const lump = new IcosahedronGeometry(1, 1)
const C = {
	reed: '#b59a62',
	reedDark: '#94794a',
	cotton: '#e6dcc6',
	clay: '#a8623c',
	clayDark: '#7d4a33',
	clayPale: '#c48d5f',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	green: '#6c7a3a',
	leaf: '#4f6b34',
	maize: '#d4a93e',
	white: '#e9e4d6',
	dark: '#2b2522',
	brown: '#5d3d27',
	wood: '#7a5636',
	bark: '#5a4330',
	stone: '#8f877a',
	tezontle: '#7e4a40',
	lime: '#efece2',
	obsidian: '#1d2226',
	copper: '#b06a3b',
	fish: '#9aa7a2',
	water: '#4d6a66',
	pink: '#c4677a',
	skin: '#c29a5e',
}

const pick = <T>(r: Rand, list: readonly T[]) =>
	list[Math.floor(r() * list.length)]!

/** Everything not sold by the piece. */
const PLAIN = new Set<string>([
	C.lime,
	C.white,
	C.dark,
	C.cotton,
	'#d8cfbb',
	C.copper,
	C.clayDark,
	'#3d8a70',
	PAINT.timber,
])

/** A heap: a low cone with no floor. */
function heap(
	m: Mesher,
	x: number,
	z: number,
	radius: number,
	h: number,
	color: string,
	sides = 6,
	y = 0.05,
) {
	mound(
		m,
		[x, y, z],
		radius,
		h,
		color,
		sides,
		PLAIN.has(color) ? 'earth' : 'goods',
	)
}

function mat(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	color: string,
	y = 0.08,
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

/** A turkey: a round body, a bare red head and a fan of tail. */
function bird(m: Mesher, x: number, z: number, color: string) {
	m.at(x, 0, z, x * 7 + z * 3, () => {
		m.add(lump, [0, 0.36, 0], color, { scale: [0.24, 0.17, 0.16] })
		m.add(lump, [0.2, 0.52, 0], color, {
			turn: [0, 0, -0.5],
			scale: [0.06, 0.17, 0.06],
		})
		m.add(lump, [0.29, 0.68, 0], C.red, { scale: [0.07, 0.05, 0.045] })
		m.face(
			[
				[-0.16, 0.36, 0],
				[-0.3, 0.52, -0.2],
				[-0.36, 0.68, 0],
				[-0.3, 0.52, 0.2],
			],
			C.dark,
		)
		m.detail(() => {
			for (const side of [-0.07, 0.07])
				m.box([0, 0, side], [0.03, 0.24, 0.03], C.red)
		})
	})
}

/** A small hairless dog. */
function dog(m: Mesher, x: number, z: number, color: string) {
	m.at(x, 0, z, x * 7 + z * 3, () => {
		m.add(lump, [0, 0.32, 0], color, { scale: [0.29, 0.12, 0.11] })
		m.add(lump, [0.3, 0.47, 0], color, { scale: [0.11, 0.09, 0.08] })
		m.add(lump, [0.42, 0.44, 0], color, { scale: [0.08, 0.045, 0.045] })
		m.detail(() => {
			for (const side of [-0.06, 0.06]) {
				m.add(lump, [0.26, 0.58, side], color, { scale: [0.03, 0.08, 0.03] })
				for (const end of [-0.18, 0.2])
					m.box([end, 0, side], [0.05, 0.28, 0.05], color)
			}
			m.box([-0.34, 0.36, 0], [0.2, 0.03, 0.03], color, { angle: 0.3 })
		})
	})
}

/** Loose heaps of produce behind the sellers, baskets between them. */
function produce(
	colors: readonly string[],
	crowd: number,
	sellers: number,
): Goods {
	return {
		crowd,
		sellers,
		shade: 0.3,
		stock: (m, r) => {
			for (let i = 0; i < 3; i++)
				heap(
					m,
					0.7 + r() * 0.9,
					(i - 1) * 1.6 + r() * 0.5,
					0.45 + r() * 0.3,
					0.35 + r() * 0.35,
					pick(r, colors),
				)
		},
		wares: (m, r) => {
			for (let i = 0; i < 3; i++) {
				const z = (i - 1) * 1.7 + r() * 0.4
				m.round([1.75, 0.05, z], 0.22, 0.32, 0.34, C.reedDark, { sides: 6 })
				heap(m, 1.75, z, 0.3, 0.2, pick(r, colors), 6, 0.39)
			}
		},
	}
}

/** Stacks of folded cloth. */
function cloth(
	colors: readonly string[],
	band: string,
	crowd: number,
	sellers: number,
): Goods {
	return {
		crowd,
		sellers,
		shade: 0.45,
		stock: (m, r) => {
			for (let i = 0; i < 2; i++)
				m.box(
					[1, 0.05, (i - 0.5) * 2.2 + r() * 0.5],
					[0.8, 0.25 + r() * 0.45, 1.1],
					pick(r, colors),
				)
		},
		wares: (m, r) => {
			for (let i = 0; i < 4; i++) {
				const z = (i - 1.5) * 1.15
				const high = 0.08 + r() * 0.2
				m.box([1.85, 0.05, z], [0.55, high, 0.7], pick(r, colors))
				mat(m, 1.85, z, 0.57, 0.14, band, 0.08 + high)
			}
		},
	}
}

/** What stands in front of a potter, and what is piled behind it. */
const POTTERS = [
	[['olla', 'olla', 'saltpot'], ['comal']],
	[
		['goblet', 'bowl', 'goblet'],
		['plate', 'bowl'],
	],
	[
		['cantaro', 'olla', 'tlaloc'],
		['bowl', 'comal'],
	],
	[
		['molcajete', 'basin', 'olla'],
		['plate', 'bowl'],
	],
] as const

/** Dishes nested for sale: only the top one needs its inside drawn. */
function pile(
	m: Mesher,
	r: () => number,
	kind: 'comal' | 'bowl' | 'plate',
	x: number,
	z: number,
) {
	const wide = { comal: 0.23, bowl: 0.13, plate: 0.125 }[kind]
	const under = 2 + Math.floor(r() * 3)
	for (let i = 0; i < under; i++)
		m.round(
			[x, 0.07 + i * 0.05, z],
			wide * 0.75,
			wide,
			0.04,
			pick(r, [C.clay, C.clayDark, C.clayPale]),
			{ sides: 6 },
		)
	pot(m, kind, [x, 0.07 + under * 0.05, z], { sides: 6 })
}

/** `[z block][x block]`, north to south and west to east. */
const QUARTERS: Goods[][] = [
	[
		{
			// Lime, dressed and rough stone, adobes.
			crowd: 0.4,
			sellers: 1,
			shade: 0.03,
			stock: (m, r) => {
				heap(m, 0.9, -1.4, 0.9, 0.7, C.lime, 6)
				const stone = pick(r, [C.stone, C.tezontle, C.clayPale])
				m.made('stone', () => {
					m.box([0.9, 0.05, 1.3], [1.1, 0.6, 1.4], stone, { angle: r() * 0.3 })
				})
			},
			wares: (m, r) => {
				m.made('stone', () => {
					for (let i = 0; i < 5; i++)
						m.box(
							[1.65 + r() * 0.3, 0.05, (i - 2) * 0.7],
							[0.45, 0.2 + r() * 0.2, 0.4],
							pick(r, [C.stone, C.tezontle, C.clayPale]),
							{ angle: r() },
						)
				})
			},
		},
		{
			// Beams, planks, stools and cradles.
			crowd: 0.5,
			sellers: 1,
			shade: 0.05,
			stock: (m, r) => {
				m.made('timber', () => {
					for (let i = 0; i < 3; i++)
						m.box(
							[0.4 + (i % 2) * 0.4, 0.05 + Math.floor(i / 2) * 0.27, r() * 0.6],
							[0.26, 0.26, 4 + r()],
							i % 2 ? C.wood : C.bark,
						)
				})
			},
			wares: (m) => {
				m.made('timber', () => {
					for (let i = 0; i < 4; i++)
						m.box([1.6 + i * 0.09, 0.05, -1.2], [0.06, 1.3, 0.5], C.wood)
					for (const z of [0.2, 1.1, 2]) {
						m.box([1.7, 0.3, z], [0.45, 0.08, 0.6], C.wood)
						for (const dz of [-0.22, 0.22])
							m.box([1.7, 0.05, z + dz], [0.4, 0.25, 0.08], C.bark)
					}
				})
			},
		},
		{
			// Firewood, pine splints and charcoal.
			crowd: 0.55,
			sellers: 1,
			shade: 0.05,
			stock: (m, r) => {
				m.made('timber', () => {
					for (const z of [-1.5, 0.4]) {
						const high = 0.25 + r() * 0.2
						m.box([0.9, 0.05, z], [1.1, high, 1.3], C.bark, { top: C.wood })
						m.box([0.9, 0.05 + high, z], [1.3, 0.16, 0.5], C.clayPale)
					}
				})
				heap(m, 1, 2, 0.6, 0.45, C.dark)
			},
			wares: (m, r) => {
				m.made('timber', () => {
					for (let i = 0; i < 12; i++)
						m.box(
							[1.55 + r() * 0.5, 0.05 + (i % 3) * 0.09, (r() - 0.5) * 3.6],
							[0.09, 0.09, 0.8],
							pick(r, [C.wood, C.bark, C.clayPale]),
							{ angle: r() * 0.4 },
						)
				})
			},
		},
		{
			// Obsidian cores and blades, flint knives, copper axes.
			crowd: 0.8,
			sellers: 2,
			shade: 0.3,
			stock: (m, r) => {
				for (let i = 0; i < 3; i++)
					heap(
						m,
						1,
						(i - 1) * 1.6,
						0.4,
						0.4 + r() * 0.2,
						i === 1 ? C.stone : C.obsidian,
						4,
					)
			},
			wares: (m, r) => {
				mat(m, 1.85, 0, 0.9, 4, C.reed)
				for (let i = 0; i < 16; i++)
					m.box(
						[1.85 + (i % 2) * 0.3 - 0.15, 0.09, (i - 7.5) * 0.23],
						[0.26, 0.025, 0.05],
						i % 5 === 0 ? C.copper : C.obsidian,
						{ angle: (r() - 0.5) * 0.5 },
					)
				for (const z of [-2.3, 2.3]) heap(m, 1.8, z, 0.14, 0.22, C.copper, 4)
			},
		},
	],
	[
		{
			// Petates rolled and laid out, and baskets.
			crowd: 0.8,
			sellers: 2,
			shade: 0.25,
			stock: (m, r) => {
				for (let i = 0; i < 3; i++)
					m.round(
						[0.6 + r() * 0.8, 0.05, (i - 1) * 1.5],
						0.24,
						0.2,
						1.2 + r() * 0.5,
						i % 2 ? C.reed : C.reedDark,
						{ sides: 3 },
					)
				mat(m, 1.2, 0, 1.4, 4.4, C.reed)
			},
			wares: (m, r) => {
				for (let i = 0; i < 4; i++)
					m.round(
						[1.8, 0.05, (i - 1.5) * 1.1],
						0.2,
						0.34,
						0.3 + r() * 0.15,
						pick(r, [C.reed, C.reedDark]),
						{ sides: 7, top: C.bark },
					)
			},
		},
		{
			// Every kind of earthenware, great jars to little jugs.
			crowd: 1,
			sellers: 2,
			shade: 0.2,
			stock: (m, r) => {
				for (const z of [-1.5, 0.9])
					pot(m, 'tinaja', [0.6 + r() * 0.3, 0.05, z + r() * 0.6], {
						h: 0.6 + r() * 0.3,
						sides: 8,
					})
			},
			wares: (m, r) => {
				// Each potter laid out a specialty: cooking, serving, carrying or grinding.
				mat(m, 1.75, 0, 0.9, 4.6, C.reed)
				const [front, piled] = pick(r, POTTERS)
				for (const z of [-0.6, 2])
					pot(m, pick(r, ['cantaro', 'olla']), [1, 0.05, z + r() * 0.3], {
						h: 0.45,
						angle: r() * 6,
						sides: 5,
					})
				for (let i = 0; i < 3; i++)
					pile(m, r, pick(r, piled), 1.52, (i - 1) * 1.5 + r() * 0.3)
				for (let i = 0; i < 6; i++)
					pot(
						m,
						pick(r, front),
						[1.85 + (i % 2) * 0.17, 0.07, (i - 3) * 0.62 + r() * 0.12],
						{ angle: r() * 6, sides: 6 },
					)
			},
		},
		{
			// Salt in cakes and loaves.
			crowd: 1,
			sellers: 2,
			shade: 0.35,
			stock: (m) => {
				heap(m, 0.9, -1.3, 0.75, 0.6, C.white, 6)
				heap(m, 1.2, 0.3, 0.5, 0.35, '#d8cfbb')
				m.box([0.9, 0.05, 1.9], [0.8, 0.4, 0.9], C.white)
			},
			wares: (m, r) => {
				for (let i = 0; i < 8; i++)
					m.round(
						[1.6 + (i % 2) * 0.4, 0.05, (i - 3.5) * 0.45],
						0.15,
						0.09,
						0.14 + r() * 0.08,
						C.white,
						{ sides: 6 },
					)
			},
		},
		{
			// Bark paper, tobacco tubes, pigments, herbs and ointments.
			crowd: 0.9,
			sellers: 2,
			shade: 0.4,
			stock: (m, r) => {
				m.box([0.9, 0.05, -1.4], [0.8, 0.4, 1.2], C.cotton)
				for (const z of [0.4, 1.5])
					heap(m, 1, z, 0.45, 0.4, pick(r, [C.leaf, C.green, C.brown]))
			},
			wares: (m, r) => {
				for (const [i, color] of [
					C.red,
					C.blue,
					C.ochre,
					C.dark,
					C.lime,
					C.green,
				].entries()) {
					const z = (i - 2.5) * 0.55
					heap(m, 1.55, z, 0.18, 0.2, color, 6)
					m.box([2.05, 0.05, z + r() * 0.2], [0.34, 0.05, 0.05], C.brown)
				}
			},
		},
	],
	[
		cloth([C.cotton, C.cotton, C.white, '#c9a9a0'], C.red, 1.35, 3),
		// Coarse maguey cloth, rope and sandals.
		cloth(['#c2ae84', '#b39a6c', '#a38a5c'], C.brown, 1.1, 2),
		{
			// Flowers, loose and tied.
			crowd: 1.2,
			sellers: 2,
			shade: 0.45,
			stock: (m, r) => {
				for (let i = 0; i < 3; i++) {
					const z = (i - 1) * 1.6 + r() * 0.4
					heap(m, 1, z, 0.55, 0.3, C.leaf)
					heap(
						m,
						1,
						z,
						0.3,
						0.25,
						pick(r, ['#d98a2b', C.pink, C.white, C.red, C.maize]),
						4,
						0.27,
					)
				}
			},
			wares: (m, r) => {
				for (let i = 0; i < 14; i++)
					heap(
						m,
						1.55 + r() * 0.6,
						(i - 6.5) * 0.28,
						0.13,
						0.18,
						pick(r, ['#d98a2b', C.pink, C.white, C.red, C.maize, C.leaf]),
						5,
					)
			},
		},
		{
			// Feathers, green stones, skins of jaguar and deer.
			crowd: 1.1,
			sellers: 2,
			shade: 0.6,
			stock: (m, r) => {
				for (const z of [-1.4, 0.9]) {
					mat(m, 1, z, 1.1, 1.7, pick(r, [C.skin, C.ochre, C.brown]))
					heap(
						m,
						1,
						z,
						0.35,
						0.35,
						pick(r, ['#2f7a5c', C.blue, C.red, C.maize]),
					)
				}
			},
			wares: (m, r) => {
				for (let i = 0; i < 9; i++) {
					const z = (i - 4) * 0.45
					m.face(
						[
							[1.5, 0.1, z],
							[2.1, 0.12, z + 0.17],
							[2.1, 0.12, z - 0.17],
						],
						pick(r, ['#2f7a5c', C.blue, C.red, C.maize, C.white]),
					)
					heap(m, 1.35, z, 0.06, 0.07, '#3d8a70', 4)
				}
			},
		},
	],
	[
		{
			// Maize by colour, in great baskets and loose ears.
			crowd: 1.45,
			sellers: 3,
			shade: 0.3,
			stock: (m, r) => {
				for (let i = 0; i < 3; i++) {
					const z = (i - 1) * 1.55
					const color = pick(r, [C.maize, C.maize, C.maize, C.white, '#8a5a3a'])
					m.round([0.9, 0.05, z], 0.45, 0.62, 0.5, C.reedDark, { sides: 4 })
					heap(m, 0.9, z, 0.6, 0.2, color, 4, 0.55)
				}
			},
			wares: (m, r) => {
				for (let i = 0; i < 14; i++)
					m.box(
						[1.6 + r() * 0.5, 0.05 + (i % 2) * 0.07, (i - 6.5) * 0.25],
						[0.26, 0.08, 0.08],
						pick(r, [C.maize, C.white, C.ochre]),
						{ angle: r() * 3 },
					)
			},
		},
		// Beans, chia and amaranth; then chillies and tomatoes.
		produce([C.dark, C.brown, C.clayPale, C.cotton, '#8a7a3a'], 1.3, 3),
		produce([C.red, C.red, '#b8452a', C.green, '#c8582c', C.brown], 1.4, 3),
		{
			// Turkeys, ducks and the little dogs bred for eating.
			crowd: 1.3,
			sellers: 2,
			shade: 0.25,
			stock: (m, r) => {
				const dogs = r() < 0.3
				for (let i = 0; i < 3; i++) {
					const z = (i - 1) * 1.4 + r() * 0.4
					if (dogs) dog(m, 1, z, pick(r, [C.brown, C.dark, C.skin]))
					else
						bird(m, 0.6 + r(), z, pick(r, [C.dark, C.dark, C.brown, '#8a857a']))
				}
			},
			wares: (m, r) => {
				// Cane cages.
				for (const z of [-1.9, 1.9]) {
					for (let i = 0; i < 5; i++)
						for (const x of [1.45, 2.05])
							m.box([x, 0.05, z + (i - 2) * 0.2], [0.04, 0.6, 0.04], C.reed)
					m.box([1.75, 0.65, z], [0.68, 0.05, 0.9], C.reedDark)
					bird(m, 1.75, z, pick(r, [C.white, C.brown]))
				}
				bird(m, 1.8, 0, C.dark)
			},
		},
	],
	[
		// Greens, onions and herbs; then fruit.
		produce([C.leaf, C.green, '#8b9c4a', C.cotton, '#5f7d3c'], 1.3, 3),
		produce(['#6b3b4a', C.leaf, C.ochre, '#b23a3a', '#d1a03a'], 1.4, 3),
		{
			// Cooked food, tamales on their fires, and cacao.
			crowd: 1.5,
			sellers: 3,
			shade: 0.55,
			stock: (m, r) => {
				// Comal over its hearth.
				m.round([1, 0.05, -1.3], 0.35, 0.3, 0.2, C.stone, { sides: 3 })
				pot(m, 'comal', [1, 0.24, -1.3], { h: 0.085, sides: 5 })
				pot(m, 'olla', [1, 0.05, 0.3], { h: 0.55, sides: 5 })
				heap(m, 1, 1.8, 0.55, 0.45, pick(r, [C.brown, C.cotton, C.maize]))
			},
			wares: (m, r) => {
				heap(m, 1.45, -1.3, 0.2, 0.12, '#d9651f')
				m.fire([1.45, 0.1, -1.3], 0.3, 'oven')
				for (let i = 0; i < 9; i++)
					heap(m, 1.75 + (i % 3) * 0.2, (i - 4) * 0.3, 0.12, 0.13, C.cotton, 5)
				pot(m, 'cantaro', [1.7, 0.05, -2.2], { fill: C.brown, sides: 5 })
				for (const z of [2, 2.25])
					pot(m, 'goblet', [1.7, 0.05, z], { fill: C.brown, sides: 5 })
				pile(m, r, 'bowl', 1.4, 2.3)
			},
		},
		{
			// Fish, frogs and cakes of lake algae.
			crowd: 1.35,
			sellers: 3,
			shade: 0.35,
			stock: (m, r) => {
				mat(m, 1.1, -0.9, 1.5, 2.6, C.reed)
				for (let i = 0; i < 4; i++) {
					const x = 0.7 + r() * 0.8
					const z = -2 + i * 0.7
					m.face(
						[
							[x - 0.4, 0.11, z],
							[x, 0.14, z + 0.15],
							[x + 0.4, 0.11, z],
							[x, 0.14, z - 0.15],
						],
						i % 2 ? C.fish : '#6f7f78',
					)
				}
				m.box([1, 0.05, 1.4], [0.9, 0.2, 1.2], '#4d6a4a')
				heap(m, 1, 2.5, 0.3, 0.3, C.clayDark, 4)
			},
			wares: (m, r) => {
				for (let i = 0; i < 12; i++) {
					const z = (i - 5.5) * 0.3
					const x = 1.7 + r() * 0.3
					m.face(
						[
							[x - 0.2, 0.1, z],
							[x, 0.11, z + 0.08],
							[x + 0.2, 0.1, z],
							[x, 0.11, z - 0.08],
						],
						C.fish,
					)
				}
			},
		},
	],
]

const ROWS = 16
const PLACES = 25
const rowX = (row: number) => (row - 7.5) * 11.4
const placeZ = (i: number) => (i - 12) * 7.8 + (Math.floor(i / 5) - 2) * 3.5
const quarter = (row: number, i: number) =>
	QUARTERS[Math.floor(i / 5)]![Math.floor(row / 4)]!
/** Where slaves were offered: among the costly goods, as Díaz lists them. */
const isSlaveSpot = (row: number, i: number) => row >= 14 && i === 12
const isStall = (row: number, i: number) =>
	Math.hypot(rowX(row), placeZ(i)) >= 20 && !isSlaveSpot(row, i)

const BUYERS: Mix = {
	woman: 45,
	commoner: 32,
	porter: 16,
	noble: 6,
	warrior: 1,
}
const SELLERS: Mix = { woman: 60, commoner: 40 }

const PORTICO = 0.3
/** Inner face of the porticoes and the edge of the quay. */
const EDGE = { x: 96, north: -116, south: 105.5, canal: 115 }

const stallZones: Zone[] = []
for (let row = 0; row < ROWS; row++)
	for (let block = 0; block < 5; block++) {
		// One run of sellers per side for each unbroken stretch of a quarter.
		let run: number[] = []
		const close = () => {
			if (run.length) {
				const from = placeZ(run[0]!)
				const to = placeZ(run.at(-1)!)
				const goods = quarter(row, run[0]!)
				for (const side of [-1, 1])
					stallZones.push({
						x: rowX(row) + side * 2.4,
						z: (from + to) / 2,
						w: 0.3,
						d: to - from + 5,
						people: run.length * goods.sellers,
						mix: SELLERS,
						selling: true,
						facing: side < 0 ? Math.PI : 0,
					})
			}
			run = []
		}
		for (let i = block * 5; i < block * 5 + 5; i++)
			if (isStall(row, i)) run.push(i)
			else close()
		close()
	}

// Buyers in the lanes between rows, thicker where the food and cloth are.
const aisleZones: Zone[] = []
for (let aisle = 0; aisle <= ROWS; aisle++)
	for (let block = 0; block < 5; block++) {
		const x = (aisle - 8) * 11.4
		// The platform in the middle and the judges' steps on the east.
		if (block === 2 && (Math.abs(x) < 16 || x > 90)) continue
		const beside = [aisle - 1, aisle]
			.filter((row) => row >= 0 && row < ROWS)
			.map((row) => quarter(row, block * 5).crowd)
		const busy = beside.reduce((a, b) => a + b, 0) / beside.length
		aisleZones.push({
			x,
			z: placeZ(block * 5 + 2),
			w: 2.4,
			d: 37,
			people: Math.round(busy * (beside.length > 1 ? 52 : 26)),
			mix: BUYERS,
			still: 0.35,
		})
	}

/** A dugout with its load. */
function canoe(m: Mesher, x: number, z: number, load: () => void) {
	const ring = (y: number, long: number, wide: number) =>
		[
			[x - long, y, z - wide],
			[x + long, y, z - wide],
			[x + long, y, z + wide],
			[x - long, y, z + wide],
		] as [number, number, number][]
	m.made('timber', () => {
		m.loft(ring(0.07, 2.3, 0.3), ring(0.45, 2.9, 0.55), C.wood, C.bark)
	})
	load()
}

function landing(m: Mesher, w: number, d: number) {
	const r = random(71)
	mat(
		m,
		0,
		(EDGE.canal + 1.4 + d / 2) / 2,
		w,
		d / 2 - EDGE.canal - 1.4,
		C.water,
	)
	m.made('stone', () => {
		for (const z of [EDGE.canal + 0.9, d / 2 - 0.3])
			m.box([0, 0, z], [w, 0.55, 0.6], C.stone)
	})
	for (let i = 0; i < 24; i++) {
		const x = -99 + i * 8.6 + r() * 2
		const z = i % 3 === 2 ? 122.6 : 118
		canoe(m, x, z, () => {
			const night = x > 60
			// Latrine canoes: the soil was sold for tanning and salt.
			const color = night
				? '#4a3a24'
				: pick(r, [C.maize, C.green, C.white, C.red, C.clay])
			for (const dx of [-1.3, 0, 1.3])
				heap(m, x + dx, z, 0.45, night ? 0.25 : 0.45, color, 4, 0.46)
		})
		// Mooring stake.
		if (i % 2)
			m.detail(() => m.box([x, 0.07, z - 1.4], [0.18, 1.1, 0.18], C.bark))
	}
	// Reed screens of the latrines at the east end of the quay.
	for (const x of [76, 90])
		m.made('thatch', () => {
			for (const dx of [-2, 2])
				m.box([x + dx, 0, 112.4], [0.15, 1.7, 2.4], C.reedDark)
			m.box([x, 0, 111.2], [4.15, 1.7, 0.15], C.reed)
		})
}

/** One side of the arcade: open to local -x, its back wall at +x. */
function portico(m: Mesher, from: number, to: number) {
	const length = to - from
	const z = (from + to) / 2
	const bays = Math.max(1, Math.round(length / 4.4))
	const bay = (length - 0.7) / bays
	m.box([4.5, 0, z], [9, PORTICO, length], PAINT.stuccoShade, {
		top: PAINT.paving,
	})
	m.box([8.6, PORTICO, z], [0.7, 3, length - 0.06], PAINT.stucco)
	m.face(
		[
			[8.2, PORTICO, from],
			[8.2, PORTICO, to],
			[8.2, 1.1, to],
			[8.2, 1.1, from],
		],
		C.red,
	)
	// The street face: a painted dado and a cornice.
	m.face(
		[
			[9.02, 0, to],
			[9.02, 0, from],
			[9.02, 1.2, from],
			[9.02, 1.2, to],
		],
		C.red,
	)
	m.box([9.02, 3.04, z], [0.14, 0.22, length - 0.12], C.red)
	for (const end of [from + 0.25, to - 0.25])
		m.box([8.75, 0, end], [0.8, 4.3, 0.5], PAINT.stuccoShade)
	// Roof, its painted fascia and the low parapet.
	m.box([4.4, 3.3, z], [9, 0.35, length], PAINT.stucco, { top: PAINT.roof })
	m.box([-0.14, 3.34, z], [0.1, 0.24, length], C.red)
	m.box([0.15, 3.65, z], [0.4, 0.45, length], PAINT.stucco)
	for (let i = 0; i <= bays; i++) {
		const at = from + 0.35 + i * bay
		m.box([0.45, PORTICO, at], [0.6, 3, 0.6], PAINT.stucco)
		if (i % 4 === 0) m.box([4.7, PORTICO, at], [7.2, 3, 0.5], PAINT.stuccoShade)
		m.detail(() => {
			if (i % 2) m.box([8.98, 1.2, at], [0.06, 1.84, 0.45], PAINT.stuccoShade)
			m.box([0.45, PORTICO, at], [0.66, 0.7, 0.66], C.red)
			m.made('timber', () => {
				m.box([0.45, 3.05, at], [0.8, 0.22, 1.3], PAINT.timber)
				m.box([-0.2, 3.02, at], [0.35, 0.2, 0.2], PAINT.timber)
			})
			if (i < bays && i % 3 === 1) {
				m.box([8.2, PORTICO, at + bay / 2], [0.1, 2.2, 1.4], PAINT.dark)
				m.box([8.15, 2.5, at + bay / 2], [0.16, 0.22, 2], PAINT.timber)
			}
		})
	}
}

function porticoes(m: Mesher, w: number) {
	// Each side: placement, then the runs left between its gateways.
	const sides: [number, number, number, [number, number][]][] = [
		// East, broken by the judges' house.
		[
			EDGE.x,
			0,
			0,
			[
				[EDGE.north, -20.5],
				[20.5, EDGE.south],
			],
		],
		[
			-EDGE.x,
			0,
			Math.PI,
			[
				[-EDGE.south, -5],
				[5, -EDGE.north],
			],
		],
		[
			0,
			EDGE.north,
			Math.PI / 2,
			[
				[-w / 2, -5],
				[5, w / 2],
			],
		],
		[
			0,
			EDGE.south,
			-Math.PI / 2,
			[
				[-EDGE.x + 0.1, -7],
				[7, EDGE.x - 0.1],
			],
		],
	]
	for (const [x, z, angle, runs] of sides)
		m.at(x, 0, z, angle, () => {
			for (const [from, to] of runs) portico(m, from, to)
		})
}

const porticoZones: Zone[] = [
	// Dealers in cochineal, gold dust in quills and fine work, under cover.
	...[-70, -42, 42, 70].flatMap((z) =>
		[-1, 1].map((side): Zone => ({
			x: side * (EDGE.x + 3),
			z,
			w: 0.3,
			d: 22,
			y: PORTICO,
			people: 9,
			mix: SELLERS,
			selling: true,
			facing: side < 0 ? 0 : Math.PI,
		})),
	),
	...[EDGE.north - 3.5, EDGE.south + 3.5].flatMap((z) =>
		[-52, 52].map((x): Zone => ({
			x,
			z,
			w: 80,
			d: 3,
			y: PORTICO,
			people: 45,
			mix: BUYERS,
			still: 0.7,
		})),
	),
	// Quay: porters unloading.
	{
		x: 0,
		z: EDGE.canal + 0.05,
		w: 120,
		d: 0.6,
		people: 50,
		mix: { porter: 70, commoner: 30 },
		still: 0.4,
	},
]

/** The hall where ten or twelve judges sat, on the east side. */
function court(m: Mesher) {
	const top = 1.2
	m.box([98, 0, 0], [14, top, 40], PAINT.stucco, { top: PAINT.paving })
	for (let i = 0; i < 3; i++)
		m.box(
			[90.1 + i * 0.3, 0, 0],
			[0.3, (i + 1) * 0.3, 14],
			i % 2 ? PAINT.stuccoShade : PAINT.stucco,
		)
	m.box([104.2, top, 0], [1, 3.8, 36], PAINT.stucco)
	for (const z of [-17.6, -9, 9, 17.6])
		m.box([100.3, top, z], [6.8, 3.8, 0.8], PAINT.stucco)
	m.box([103.6, top, 0], [0.12, 1.1, 34], C.red)
	for (let z = -16; z <= 16; z += 3.2) {
		m.box([96, top, z], [0.8, 3.4, 0.8], PAINT.stucco)
		m.box([96, top, z], [0.86, 0.9, 0.86], C.red)
	}
	m.box([100, top + 3.4, 0], [10, 0.5, 37], PAINT.stucco, { top: PAINT.roof })
	m.box([94.95, top + 3.45, 0], [0.1, 0.35, 37.2], C.red)
	m.box([95.4, top + 3.9, 0], [0.5, 0.5, 37], PAINT.stucco)
	m.detail(() => {
		for (let z = -17; z <= 17; z += 2.4)
			m.box([95.4, top + 4.4, z], [0.5, 0.5, 0.9], PAINT.stucco)
	})
	m.detail(() => {
		// Reed seats with backs, and a mat before each.
		for (let i = 0; i < 12; i++) {
			const z = (i - 5.5) * 1.25
			mat(m, 99.3, z, 1.5, 1, C.reed, top + 0.04)
			m.made('thatch', () => {
				m.box([100.5, top, z], [0.55, 0.35, 0.6], C.reedDark)
				m.box([100.75, top + 0.35, z], [0.12, 0.7, 0.6], C.reed)
			})
		}
		for (const z of [-12.5, 12.5]) {
			m.round([89.4, 0, z], 0.35, 0.55, 1, PAINT.stone, { sides: 8 })
			heap(m, 89.4, z, 0.4, 0.35, C.dark, 8, 1)
		}
	})
}

/** The square platform of lime and stone in the middle, thirty paces across. */
function momoztli(m: Mesher) {
	const top = pyramid(m, {
		w: 23,
		d: 21,
		h: 4.2,
		tiers: 2,
		stairs: [{ z: 0, width: 6, rail: PAINT.stuccoShade }],
		band: C.red,
	})
	const mid = (top.x0 + top.x1) / 2
	m.made('stone', () => {
		m.round([mid + 3, top.y, 0], 1.6, 1.5, 0.7, PAINT.stone, { sides: 14 })
		m.round([mid + 3, top.y + 0.7, 0], 0.9, 0.85, 0.12, C.tezontle, {
			sides: 14,
		})
	})
	for (const side of [-1, 1])
		for (const x of [top.x0 + 1, top.x1 - 1]) {
			const z = side * (top.d / 2 - 1)
			m.box([x, top.y, z], [0.12, 2.8, 0.12], PAINT.timber)
			m.box(
				[x, top.y + 1.7, z + 0.38],
				[0.06, 1, 0.6],
				side < 0 ? C.cotton : C.ochre,
			)
		}
}

const SLAVES = { x: (rowX(14) + rowX(15)) / 2, z: placeZ(12) }

/** Long poles to which those offered for sale were tied by the collar. */
function slavePoles(m: Mesher) {
	const { x, z } = SLAVES
	mat(m, x, z, 9, 5, C.reedDark)
	m.made('timber', () => {
		for (const dz of [-1.6, 1.6]) {
			m.box([x, 1.32, z + dz], [8, 0.09, 0.09], PAINT.timber)
			for (const dx of [-3.9, 0, 3.9])
				m.box([x + dx, 0, z + dz], [0.14, 1.32, 0.14], PAINT.timber)
		}
	})
}

const otherZones: Zone[] = [
	...[-1.6, 1.6].map((dz): Zone => ({
		x: SLAVES.x,
		z: SLAVES.z + dz + 0.35,
		w: 7,
		d: 0.3,
		people: 7,
		mix: { commoner: 55, woman: 45 },
		still: 1,
		facing: -Math.PI / 2,
	})),
	// Ten or twelve judges, and litigants and constables below.
	{
		x: 100,
		z: 0,
		w: 0.4,
		d: 14,
		y: 1.2,
		people: 12,
		mix: { noble: 1 },
		still: 1,
		facing: Math.PI,
	},
	{
		x: 87.5,
		z: 0,
		w: 2,
		d: 22,
		people: 22,
		mix: { commoner: 45, woman: 30, noble: 15, warrior: 10 },
		still: 0.6,
	},
	{
		x: -0.5,
		z: 0,
		w: 5,
		d: 10,
		y: 4.2,
		people: 10,
		mix: { commoner: 50, priest: 30, noble: 20 },
		still: 0.7,
	},
]

export const market: LandmarkModel = {
	zones: [...stallZones, ...aisleZones, ...porticoZones, ...otherZones],
	draw(m, { w, d }) {
		mat(
			m,
			0,
			(EDGE.canal - d / 2) / 2,
			w,
			EDGE.canal + d / 2,
			PAINT.paving,
			0.03,
		)
		porticoes(m, w)
		court(m)
		momoztli(m)
		slavePoles(m)
		landing(m, w, d)
		const r = random(1519)
		for (let row = 0; row < ROWS; row++)
			for (let i = 0; i < PLACES; i++) {
				if (!isStall(row, i)) continue
				const goods = quarter(row, i)
				for (const side of [-1, 1])
					m.at(rowX(row), 0, placeZ(i), side < 0 ? Math.PI : 0, () => {
						goods.stock(m, r)
						m.detail(() => goods.wares(m, r))
						if (r() >= goods.shade) return
						// A reed mat or cotton cloth on poles over the seller.
						const color = pick(r, [C.reed, C.reed, C.reedDark, C.cotton])
						const z = (r() - 0.5) * 2
						const half = 1 + r() * 0.4
						const corners: [number, number, number][] = [
							[0.9, 1.98, z - half],
							[0.9, 1.98, z + half],
							[3, 2.25, z + half],
							[3, 2.25, z - half],
						]
						m.made('thatch', () => {
							m.face(corners, color)
							m.face([...corners].reverse(), color)
						})
						for (const dz of [0.08 - half, half - 0.08]) {
							heap(m, 2.95, z + dz, 0.06, 2.26, PAINT.timber, 3, 0)
							m.detail(() =>
								heap(m, 0.95, z + dz, 0.06, 1.99, PAINT.timber, 3, 0),
							)
						}
					})
			}
	},
}
