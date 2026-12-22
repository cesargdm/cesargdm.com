import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Rect = [x: number, z: number, w: number, d: number]

const C = {
	yard: '#a58e6b',
	path: '#d8ccb2',
	lime: '#e9e1d0',
	red: '#96382a',
	soil: '#4a3a2a',
	leaf: '#56702f',
	leafLight: '#7b943f',
	cypress: '#6f8a4a',
	nopal: '#6d8c4e',
	water: '#2f5a5a',
	bark: '#9a8d7a',
	skin: '#8a5a3c',
	cotton: '#e6dcc4',
	mat: '#c8b075',
}
const MARIGOLD = ['#e08a12', '#eda51c', '#d9731a']
const DAHLIA = ['#a8262e', '#b8447c', '#c4522a', '#8c2a5e']
const TIGER = ['#d0502a', '#d8672a']
const PETAL = ['#f1ead6', '#efd98a', '#dc8c8e']

/** A point over three or four corners: leaves or a flower head. */
function tuft(
	m: Mesher,
	[x, y, z]: P,
	r: number,
	h: number,
	color: string,
	turn = 0,
	sides = 3,
) {
	const ring = Array.from({ length: sides }, (_, i): P => {
		const a = turn + (i * Math.PI * 2) / sides
		return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
	})
	ring.forEach((p, i) =>
		m.face([ring[(i + 1) % sides]!, p, [x, y + h, z]], color),
	)
}

/** Raised bed: stone kerb, dark soil. */
function bed(m: Mesher, [x, z, w, d]: Rect) {
	m.made('stone', () => m.box([x, 0, z], [w, 0.16, d], PAINT.stone))
	m.made('earth', () => m.box([x, 0.1, z], [w - 0.24, 0.1, d - 0.24], C.soil))
}

/** A bed planted in rows with one kind of flower. */
function flowers(
	m: Mesher,
	rect: Rect,
	colors: string[],
	tall: number,
	count: number,
	seed: number,
) {
	const [x, z, w, d] = rect
	const rnd = random(seed)
	bed(m, rect)
	const columns = Math.max(1, Math.round(Math.sqrt((count * w) / d)))
	const rows = Math.ceil(count / columns)
	const dx = (w - 0.3) / columns
	const dz = (d - 0.3) / rows
	m.made('plant', () => {
		for (let i = 0; i < columns * rows; i++) {
			const jx = x - w / 2 + 0.15 + ((i % columns) + 0.5) * dx
			const jz = z - d / 2 + 0.15 + (Math.floor(i / columns) + 0.5) * dz
			const px = jx + (rnd() - 0.5) * 0.16
			const pz = jz + (rnd() - 0.5) * 0.16
			const h = tall * (0.75 + rnd() * 0.5)
			tuft(
				m,
				[px, 0.19, pz],
				0.34 + rnd() * 0.1,
				h * 0.55,
				i % 3 ? C.leaf : C.leafLight,
				rnd() * 3,
			)
			const color = colors[Math.floor(rnd() * colors.length)]!
			for (const [u, v, up] of [
				[0.02, -0.08, 0.8],
				[-0.18, 0.1, 0.55],
				[0.19, 0.12, 0.48],
			] as const)
				tuft(
					m,
					[px + u, 0.19 + h * up, pz + v],
					0.17 + rnd() * 0.06,
					0.09,
					color,
					rnd() * 3,
				)
		}
	})
}

/** Cacaloxochitl: thick forked branches, a few late flowers in November. */
function plumeria(m: Mesher, x: number, z: number, seed: number) {
	const rnd = random(seed)
	const limb = (a: P, b: P, r: number) => {
		const ring = (p: P, s: number): P[] => [
			[p[0] - s, p[1], p[2] - s],
			[p[0] + s, p[1], p[2] - s],
			[p[0] + s, p[1], p[2] + s],
			[p[0] - s, p[1], p[2] + s],
		]
		m.loft(ring(a, r), ring(b, r * 0.7), C.bark)
	}
	m.made('timber', () => limb([x, 0, z], [x, 1.15, z], 0.17))
	for (let i = 0; i < 5; i++) {
		const a = i * 1.57 + rnd()
		const out = i ? 0.75 + rnd() * 0.4 : 0.1
		const tip: P = [
			x + Math.cos(a) * out,
			2 + rnd() * 0.6 + (i ? 0 : 0.6),
			z + Math.sin(a) * out,
		]
		m.made('timber', () => limb([x, 1.05, z], tip, 0.09))
		m.made('plant', () => {
			// Rosettes of long leaves at the branch ends only.
			const [tx, ty, tz] = tip
			m.round([tx, ty - 0.1, tz], 0.16, 0.5, 0.2, C.leaf, { sides: 5 })
			tuft(m, [tx, ty + 0.1, tz], 0.5, 0.18, C.leafLight, a)
			for (let k = 0; k < 3; k++)
				tuft(
					m,
					[
						tx + Math.cos(a + k * 2) * 0.18,
						ty + 0.24,
						tz + Math.sin(a + k * 2) * 0.18,
					],
					0.1,
					0.07,
					PETAL[(i + seed) % PETAL.length]!,
					k,
				)
		})
	}
}

/** A young ahuehuete (broad) or ahuejote (slim), staked. */
function sapling(m: Mesher, x: number, z: number, h: number, r: number) {
	m.made('timber', () => {
		m.round([x, 0, z], 0.11, 0.05, h * 0.6, PAINT.timber, { sides: 5 })
		m.box([x + 0.28, 0, z], [0.06, h * 0.4, 0.06], PAINT.timber)
	})
	m.made('plant', () => {
		const profile = [
			[0.25, 0.3],
			[1, 0.45],
			[0.72, 0.68],
			[0.42, 0.86],
			[0.03, 1],
		] as const
		for (let i = 1; i < profile.length; i++) {
			const [r0, y0] = profile[i - 1]!
			const [r1, y1] = profile[i]!
			m.round([x, y0 * h, z], r0 * r, r1 * r, (y1 - y0) * h, C.cypress, {
				sides: 7,
			})
		}
	})
}

/** Nopal: flat pads one on another, with red tunas. */
function nopal(m: Mesher, x: number, z: number) {
	const outline = [
		[-0.12, 0],
		[-0.3, 0.3],
		[-0.2, 0.58],
		[0.1, 0.66],
		[0.3, 0.42],
		[0.12, 0],
	] as const
	m.made('plant', () => {
		for (const [px, py, s, a] of [
			[0, 0, 1.2, 0.3],
			[-0.2, 0.6, 0.95, -0.5],
			[0.22, 0.55, 0.9, 0.9],
			[-0.25, 1.1, 0.7, 0.2],
		] as const)
			m.at(x + px, py, z, a, () => {
				const ring = (dz: number): P[] =>
					outline.map(([u, v]) => [u * s, v * s, dz])
				const front = ring(0.05)
				const back = ring(-0.05)
				m.face(front, C.nopal)
				m.face([...back].reverse(), C.nopal)
				for (let i = 0; i < outline.length; i++) {
					const j = (i + 1) % outline.length
					m.face([front[j]!, front[i]!, back[i]!, back[j]!], C.leaf)
				}
			})
		for (const [u, y] of [
			[-0.35, 1.54],
			[-0.16, 1.55],
			[0.25, 1.14],
			[0.4, 1],
		] as const)
			m.box([x + u, y, z], [0.09, 0.13, 0.09], C.red)
	})
}

/** A small pool lined with dressed stone. */
function pool(m: Mesher, [x, z, w, d]: Rect) {
	m.made('stone', () => {
		for (const s of [-1, 1]) {
			m.box([x, 0, z + (s * (d - 0.3)) / 2], [w, 0.38, 0.3], PAINT.stone)
			m.box([x + (s * (w - 0.3)) / 2, 0, z], [0.3, 0.34, d - 0.6], PAINT.stone)
		}
	})
	m.box([x, 0, z], [w - 0.55, 0.22, d - 0.55], C.water)
	m.made('plant', () => {
		for (const [u, v, r] of [
			[-0.22, -0.12, 0.24],
			[-0.1, 0.18, 0.16],
			[0.25, 0.05, 0.2],
		] as const) {
			tuft(m, [x + u * w, 0.232, z + v * d], r, 0.02, C.leafLight, u * 7)
			if (u > 0) tuft(m, [x + u * w, 0.26, z + v * d], 0.1, 0.08, C.lime, 1)
		}
	})
}

/** A gardener bent over a bed with an oak digging stick, facing -z. */
function gardener(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		for (const s of [-0.11, 0.11]) m.box([s, 0, 0], [0.12, 0.55, 0.14], C.skin)
		m.box([0, 0.5, 0], [0.36, 0.22, 0.24], C.cotton)
		m.frustum([0, 0.68, -0.04], [0.32, 0.24], [0.42, 0.26], 0.3, C.skin)
		m.frustum([0, 0.96, -0.13], [0.42, 0.26], [0.34, 0.22], 0.24, C.cotton)
		m.box([0, 1.2, -0.24], [0.22, 0.24, 0.22], C.skin)
		m.box([0, 1.37, -0.22], [0.25, 0.11, 0.25], PAINT.black)
		for (const s of [-0.24, 0.24])
			m.box([s, 0.68, -0.36], [0.09, 0.45, 0.09], C.skin)
		m.made('timber', () => {
			m.frustum(
				[0, 0.02, -0.62],
				[0.16, 0.05],
				[0.05, 0.05],
				0.35,
				PAINT.timber,
			)
			m.box([0, 0.35, -0.55], [0.05, 0.7, 0.05], PAINT.timber)
		})
	})
}

/** A limed run of garden wall: stone footing, red dado and coping. */
function wall(m: Mesher, x: number, z: number, w: number, d: number) {
	const long = w > d
	const band = (y: number, h: number, grow: number, color: string) =>
		m.box([x, y, z], [long ? w : w + grow, h, long ? d + grow : d], color)
	m.made('stone', () => band(0, 0.22, 0, PAINT.stone))
	band(0.22, 0.83, -0.08, C.lime)
	band(0.22, 0.26, -0.02, C.red)
	band(1.05, 0.12, 0.04, C.red)
}

/** Trodden earth, the walls with a gate on the street, path and dais. */
function lot(m: Mesher) {
	m.made('earth', () => m.box([0, 0, 0], [12, 0.04, 12], C.yard))
	m.made('stone', () => m.box([0, 0.02, -1.45], [1.7, 0.04, 8.9], C.path))
	wall(m, 0, 5.82, 11.9, 0.34)
	for (const s of [-1, 1]) {
		wall(m, s * 5.8, 0, 0.34, 11.3)
		wall(m, s * 3.47, -5.8, 4.96, 0.34)
		m.box([s * 0.95, 0, -5.78], [0.34, 1.95, 0.42], C.lime)
		m.box([s * 0.95, 0.2, -5.78], [0.37, 0.3, 0.44], C.red)
	}
	m.made('timber', () =>
		m.box([0, 1.95, -5.78], [2.5, 0.2, 0.44], PAINT.timber),
	)
	m.box([0, 2.15, -5.78], [2.4, 0.16, 0.4], C.lime, { top: C.red })
	// Low dais with a reed mat, to sit and take in the scent.
	m.box([0, 0, 4.2], [4.6, 0.4, 2.4], C.lime)
	m.box([0, 0.24, 4.2], [4.66, 0.1, 2.46], C.red)
	m.box([0, 0, 2.85], [1.7, 0.2, 0.3], C.lime)
	m.made('thatch', () => m.box([0, 0.4, 4.2], [3.6, 0.04, 1.6], C.mat))
}

/** A grass roof on four posts over the dais. */
function shade(m: Mesher) {
	m.made('timber', () => {
		for (const z of [3.25, 5.2]) {
			for (const x of [-2.1, 2.1])
				m.box([x, 0.4, z], [0.16, 1.9, 0.16], PAINT.timber)
			m.box([0, 2.3, z], [4.7, 0.14, 0.16], PAINT.timber)
		}
	})
	m.made('thatch', () =>
		m.frustum([0, 2.42, 4.22], [5.1, 2.8], [3.4, 0.25], 1, PAINT.thatch),
	)
}

/** A clay pot with a flowering cutting. */
function pot(m: Mesher, x: number, y: number, z: number, color: string) {
	m.made('earth', () =>
		m.round([x, y, z], 0.14, 0.23, 0.32, PAINT.adobe, {
			sides: 7,
			top: C.soil,
		}),
	)
	m.made('plant', () => {
		tuft(m, [x, y + 0.3, z], 0.22, 0.35, C.leaf)
		tuft(m, [x, y + 0.62, z], 0.13, 0.09, color, 0.5)
	})
}

export const garden: HouseModel = {
	w: 12,
	d: 12,
	variants: [
		// Four flower quarters and a pool, a shaded dais behind.
		(m) => {
			lot(m)
			shade(m)
			flowers(m, [-3.25, -3.6, 4.2, 3.4], MARIGOLD, 0.45, 20, 3)
			flowers(m, [3.25, -3.6, 4.2, 3.4], DAHLIA, 0.7, 16, 4)
			flowers(m, [-3.25, 0.2, 4.2, 3], TIGER, 0.4, 12, 5)
			pool(m, [3.2, 0.1, 3.8, 3])
			plumeria(m, -3.9, 3.6, 7)
			sapling(m, 4.2, 3.6, 4.6, 1.15)
			nopal(m, 4.9, 2.1)
			gardener(m, -0.72, -3.2, Math.PI / 2)
			pot(m, -1.9, 0.4, 3.3, DAHLIA[1]!)
			pot(m, 1.9, 0.4, 3.3, MARIGOLD[1]!)
		},
		// Long rows of cempoalxochitl, willows at the back, pool to one side.
		(m) => {
			lot(m)
			flowers(m, [-4.6, -1.5, 1.5, 7.4], MARIGOLD, 0.5, 18, 11)
			flowers(m, [-2.6, -1.5, 1.5, 7.4], DAHLIA, 0.6, 18, 12)
			flowers(m, [2.2, -3.9, 2, 2.8], MARIGOLD, 0.45, 9, 13)
			flowers(m, [4.5, -3.9, 1.8, 2.8], TIGER, 0.4, 8, 14)
			pool(m, [3.3, 0.2, 3.6, 4])
			plumeria(m, 4.1, 3.8, 2)
			for (const x of [-5, -3.5]) sapling(m, x, 4.9, 4.8, 0.55)
			nopal(m, -3.2, 3.2)
			gardener(m, -1.15, -1, Math.PI / 2)
			for (const s of [-1, 1]) pot(m, s * 1.95, 0.4, 4.9, DAHLIA[1]!)
		},
		// An old garden: a tall ahuehuete, two plumerias, the pool by the gate.
		(m) => {
			lot(m)
			shade(m)
			pool(m, [-3.2, -3.5, 3.8, 3])
			flowers(m, [3.2, -3.6, 4, 3.2], MARIGOLD, 0.45, 18, 21)
			flowers(m, [-3.3, 0.3, 4, 3], DAHLIA, 0.7, 12, 22)
			flowers(m, [3.3, 1.5, 4, 1.3], TIGER, 0.4, 8, 23)
			bed(m, [3.3, -0.8, 2, 2])
			sapling(m, 3.3, -0.8, 5.4, 1.35)
			plumeria(m, -4, 3.7, 9)
			plumeria(m, 4, 3.7, 16)
			nopal(m, -4.9, -1.9)
			gardener(m, 0.72, -3.6, -Math.PI / 2)
			for (const x of [-1.25, 1.25]) pot(m, x, 0, 1.9, MARIGOLD[0]!)
		},
	],
	plain(m) {
		m.box([0, 0, 5.82], [11.9, 1.17, 0.34], C.lime, { top: C.red })
		for (const s of [-1, 1])
			m.box([s * 5.8, 0, 0], [0.34, 1.17, 11.3], C.lime, { top: C.red })
		m.made('plant', () => {
			m.box([-3.3, 0, -2], [4, 0.45, 6], '#b8801f')
			m.box([3.3, 0, -3.6], [4, 0.45, 3.2], '#8c3a48')
			m.round([4, 1, 3.4], 1.2, 0, 3.4, C.cypress, { sides: 4 })
		})
	},
	zones: [
		{
			x: 0,
			z: -0.7,
			w: 1,
			d: 4,
			y: 0.06,
			people: 2,
			mix: { noble: 1, woman: 1 },
			still: 0.4,
		},
		{
			x: 0,
			z: 4.2,
			w: 3,
			d: 1.2,
			y: 0.44,
			people: 2,
			mix: { noble: 1, woman: 1 },
			still: 0.9,
		},
	],
}
