import {
	ConeGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	SphereGeometry,
	TorusGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	lime: '#e9e1d0',
	grime: '#cfc2a8',
	floor: '#d3c7ad',
	wet: '#9c9178',
	moss: '#6f7450',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	stone: '#8d8172',
	water: '#3c7f8c',
	deep: '#2c6273',
	shallow: '#6fa3a4',
	foam: '#cfe2df',
	white: '#f2efe3',
	paper: '#e6dfce',
	bark: '#cfc8b6',
	leaf: '#6c7f45',
	leafLight: '#8b9a5a',
	reed: '#9aa36a',
	pad: '#4f6b39',
	clay: '#a9603c',
	ember: '#d2641e',
	rubber: '#2a2522',
	flower: '#d98a22',
}

// The paved terrace; the basin is sunk into it down to the ground.
const DECK = 1.2
const WEST = -9.8
const EAST = 10.9
const SIDE = 8.9
// Basin, inside the walls.
const X0 = -6.2
const X1 = 3.4
const Z = 4.6
const WATER = 0.5

/** A slab between two corners on the ground plan. */
function slab(
	m: Mesher,
	[x0, x1]: [number, number],
	[z0, z1]: [number, number],
	[y0, y1]: [number, number],
	color: string,
	top?: string,
) {
	m.box(
		[(x0 + x1) / 2, y0, (z0 + z1) / 2],
		[x1 - x0, y1 - y0, z1 - z0],
		color,
		{ top },
	)
}

function terrace(m: Mesher) {
	m.made('stucco', () => {
		slab(m, [WEST, X0], [-SIDE, SIDE], [0, DECK], C.lime, C.floor)
		slab(m, [X1, EAST], [-SIDE, SIDE], [0, DECK], C.lime, C.floor)
		for (const s of [-1, 1])
			slab(
				m,
				[X0, X1],
				s < 0 ? [-SIDE, -Z] : [Z, SIDE],
				[0, DECK],
				C.lime,
				C.floor,
			)
		// West stair up from the precinct floor.
		for (let i = 0; i < 3; i++)
			slab(
				m,
				[WEST - 0.3 * (3 - i), WEST],
				[-4, 4],
				[i * 0.3, (i + 1) * 0.3],
				i % 2 ? C.grime : C.floor,
			)
	})
	// Red base band and blue cornice round the terrace.
	for (const [y, h, color] of [
		[0, 0.22, C.red],
		[0.9, 0.16, C.blue],
	] as const) {
		for (const s of [-1, 1])
			slab(
				m,
				[WEST - 0.05, EAST + 0.05],
				s < 0 ? [-SIDE - 0.05, -SIDE] : [SIDE, SIDE + 0.05],
				[y, y + h],
				color,
			)
		slab(m, [EAST, EAST + 0.05], [-SIDE, SIDE], [y, y + h], color)
		for (const s of [-1, 1])
			slab(
				m,
				[WEST - 0.05, WEST],
				s < 0 ? [-SIDE, -4.6] : [4.6, SIDE],
				[y, y + h],
				color,
			)
	}
	for (const s of [-1, 1])
		slab(
			m,
			[WEST - 0.95, WEST + 0.3],
			s < 0 ? [-4.55, -4] : [4, 4.55],
			[0, DECK + 0.25],
			C.lime,
			C.red,
		)
}

function water(m: Mesher) {
	slab(m, [X0, X1], [-Z, Z], [0, 0.1], C.wet)
	slab(m, [X0, X1], [-Z, Z], [0.1, WATER], C.water)
	// Paler over the submerged step, darker over the spring's eyes.
	slab(m, [X0 + 0.9, X0 + 1.7], [-Z, Z], [WATER, WATER + 0.035], C.shallow)
	// Steps down into the water along the whole west side.
	m.made('stone', () => {
		for (const [i, y] of [0.94, 0.68, 0.42].entries())
			slab(
				m,
				[X0, X0 + 0.3 * (i + 1)],
				[-Z, Z],
				[i === 2 ? 0.1 : y - 0.26, y],
				i === 2 ? C.moss : C.floor,
			)
	})
	// Painted walls: a damp line, then the blue of water with a red fillet.
	const walls = [
		[
			[X0 + 0.9, X1],
			[-Z, -Z + 0.05],
		],
		[
			[X0 + 0.9, X1],
			[Z - 0.05, Z],
		],
		[
			[X1 - 0.05, X1],
			[-Z + 0.05, Z - 0.05],
		],
	] as [[number, number], [number, number]][]
	for (const [x, z] of walls) {
		slab(m, x, z, [WATER, WATER + 0.14], C.moss)
		slab(m, x, z, [WATER + 0.22, WATER + 0.52], C.blue)
		slab(m, x, z, [WATER + 0.52, WATER + 0.6], C.red)
	}
	// Two eyes of water, as at the founding: ripples over dark depths.
	for (const [x, z] of [
		[0.6, -1.7],
		[0.2, 1.9],
	] as const) {
		m.round([x, WATER, z], 0.9, 0.9, 0.035, C.deep, { sides: 18 })
		for (const [r, t] of [
			[0.3, 0.035],
			[0.65, 0.022],
			[1.15, 0.018],
		] as const)
			m.add(new TorusGeometry(r, t, 3, 24), [x, WATER + 0.04, z], C.shallow, {
				turn: [Math.PI / 2, 0, 0],
			})
		m.add(new SphereGeometry(0.16, 8, 4), [x, WATER, z], C.foam, {
			scale: [1, 0.5, 1],
		})
	}
}

/** Feathered serpent head in stone, facing local -x. */
function serpent(m: Mesher, k = 1.4) {
	const box = (at: P, size: P, color: string) =>
		m.box(
			[at[0] * k, at[1] * k, at[2] * k],
			[size[0] * k, size[1] * k, size[2] * k],
			color,
		)
	m.made('stone', () => {
		box([0.1, 0, 0], [0.75, 0.55, 0.72], C.stone)
		box([-0.5, 0.26, 0], [0.55, 0.24, 0.62], C.stone)
		box([-0.46, 0, 0], [0.48, 0.1, 0.54], C.stone)
	})
	box([-0.47, 0.1, 0], [0.54, 0.16, 0.46], C.red)
	box([-0.78, 0.46, 0], [0.16, 0.2, 0.3], C.stone)
	for (const side of [-1, 1])
		box([-0.14, 0.48, side * 0.36], [0.34, 0.09, 0.16], C.blue)
	// Feather crest.
	for (let i = 0; i < 4; i++)
		box(
			[0.42 - i * 0.2, 0.55, 0],
			[0.14, 0.26 - i * 0.04, 0.8],
			i % 2 ? C.blue : C.ochre,
		)
	for (const s of [-1, 1]) {
		for (const [r, x, color] of [
			[0.11, 0.37, C.white],
			[0.05, 0.4, C.rubber],
		] as const)
			m.add(
				new CylinderGeometry(r * k, r * k, 0.04 * k, 9),
				[-0.12 * k, 0.37 * k, s * x * k],
				color,
				{
					turn: [Math.PI / 2, 0, 0],
				},
			)
		for (const x of [-0.72, -0.56])
			m.add(
				new ConeGeometry(0.045 * k, 0.17 * k, 4),
				[x * k, 0.18 * k, s * 0.26 * k],
				C.white,
				{
					turn: [Math.PI, 0, 0],
				},
			)
	}
}

/** The coping is the serpents' bodies, merloned, their heads at the stair. */
function coping(m: Mesher) {
	for (const s of [-1, 1]) {
		const z = s * (Z + 0.3)
		slab(m, [X0, X1 + 0.6], [z - 0.3, z + 0.3], [DECK, DECK + 0.4], C.lime)
		slab(
			m,
			[X0, X1 + 0.6],
			[z - 0.33, z + 0.33],
			[DECK + 0.14, DECK + 0.26],
			C.blue,
		)
		m.at(X0 - 0.3, DECK, z, 0, () => serpent(m))
	}
	slab(m, [X1, X1 + 0.6], [-Z, Z], [DECK, DECK + 0.4], C.lime)
	slab(m, [X1 - 0.03, X1 + 0.63], [-Z, Z], [DECK + 0.14, DECK + 0.26], C.blue)
	const runs = [
		[
			[X0 + 0.9, -Z - 0.3],
			[X1, -Z - 0.3],
		],
		[
			[X0 + 0.9, Z + 0.3],
			[X1, Z + 0.3],
		],
		[
			[X1 + 0.3, -Z],
			[X1 + 0.3, Z],
		],
	] as const
	for (const [from, to] of runs)
		m.at(0, DECK + 0.4, 0, 0, () => {
			const length = Math.hypot(to[0] - from[0], to[1] - from[1])
			const n = Math.round(length / 0.75)
			for (let i = 0; i <= n; i++) {
				const x = from[0] + ((to[0] - from[0]) * i) / n
				const zz = from[1] + ((to[1] - from[1]) * i) / n
				m.box([x, 0, zz], [0.36, 0.16, 0.36], C.lime)
				m.box([x, 0.16, zz], [0.2, 0.14, 0.2], C.red)
			}
		})
}

function bowl(m: Mesher, [x, y, z]: P, r: number, fill: string) {
	m.round([x, y, z], r * 0.6, r, r * 0.55, C.clay, { sides: 9, top: fill })
}

function jar(m: Mesher, at: P, s: number) {
	const profile = [
		[0.001, 0],
		[0.26, 0.12],
		[0.29, 0.34],
		[0.11, 0.56],
		[0.16, 0.66],
		[0.001, 0.62],
	].map(([r, y]) => new Vector2(r, y))
	m.add(new LatheGeometry(profile, 10), at, C.clay, { scale: [s, s, s] })
}

function censer(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0.001, 0],
		[0.36, 0],
		[0.18, 0.42],
		[0.2, 0.55],
		[0.42, 0.9],
		[0.34, 0.98],
		[0.001, 0.86],
	].map(([r, up]) => new Vector2(r, up))
	m.add(new LatheGeometry(profile, 10), [x, y, z], C.lime)
	m.round([x, y + 0.44, z], 0.23, 0.23, 0.1, C.blue, { sides: 10 })
	m.round([x, y + 0.9, z], 0.27, 0.12, 0.09, PAINT.black, { sides: 8 })
	m.round([x, y + 0.99, z], 0.09, 0.02, 0.08, C.ember, { sides: 6 })
}

/** A tall pole hung with rubber-spotted paper, the offering to the water gods. */
function banner(m: Mesher, x: number, y: number, z: number) {
	m.made('timber', () =>
		m.round([x, y, z], 0.07, 0.05, 3, PAINT.timber, { sides: 6 }),
	)
	m.box([x - 0.09, y + 1.2, z], [0.04, 1.6, 0.6], C.paper)
	m.box([x - 0.09, y + 2.55, z], [0.09, 0.14, 0.66], C.blue)
	for (let i = 0; i < 5; i++)
		m.box(
			[x - 0.115, y + 1.35 + i * 0.24, z + (i % 2 ? 0.13 : -0.13)],
			[0.04, 0.09, 0.09],
			C.rubber,
		)
}

/** Altar on the east side facing west: Chalchiuhtlicue before a Tlaloc stela. */
function altar(m: Mesher) {
	m.at(7.4, DECK, 0, 0, () => {
		m.made('stone', () => {
			m.frustum([0, 0, 0], [3, 5.2], [2.7, 4.9], 0.45, C.lime)
			// Tablero: red frame, blue field.
			m.box([0, 0.45, 0], [2.95, 0.45, 5.15], C.red)
			for (const s of [-1, 1])
				for (let i = 0; i < 2; i++)
					m.box([-1.49, 0.54, s * (0.6 + i * 1.25)], [0.04, 0.27, 1], C.blue)
			m.box([0, 0.9, 0], [3.1, 0.1, 5.3], C.lime)
			for (let i = 0; i < 3; i++)
				m.box(
					[-2.25 + i * 0.3, 0, 0],
					[0.9 - i * 0.3 + 0.3, (i + 1) * 0.3, 1.5],
					i % 2 ? C.grime : C.floor,
				)
			// Stela with its cornice and crest.
			m.box([0.85, 1, 0], [0.5, 1.75, 2.6], C.stone)
		})
		m.box([0.85, 2.75, 0], [0.7, 0.18, 2.9], C.red)
		for (let i = 0; i < 5; i++) {
			m.box([0.85, 2.93, (i - 2) * 0.6], [0.45, 0.18, 0.4], C.lime)
			m.box([0.85, 3.11, (i - 2) * 0.6], [0.3, 0.18, 0.2], C.blue)
		}
		const face = 0.58
		// Tlaloc: goggle rings, twisted nose, moustache bar, fangs.
		m.box([face, 1.75, 0], [0.06, 0.85, 1.5], C.blue)
		for (const s of [-1, 1]) {
			for (const [r, t, color] of [
				[0.22, 0.065, C.lime],
				[0.09, 0.05, C.rubber],
			] as const)
				m.add(
					new TorusGeometry(r, t, 5, 14),
					[face - 0.06, 2.32, s * 0.34],
					color,
					{ turn: [0, Math.PI / 2, 0] },
				)
			m.box([face - 0.05, 1.57, s * 0.3], [0.08, 0.3, 0.12], C.white)
			m.box([face - 0.03, 1.5, s * 0.92], [0.1, 0.5, 0.22], C.ochre)
		}
		m.box([face - 0.08, 1.95, 0], [0.12, 0.45, 0.14], C.ochre)
		m.box([face - 0.08, 1.86, 0], [0.13, 0.13, 1.05], C.lime)
		for (let i = 0; i < 7; i++)
			m.box(
				[face, 2.6, (i - 3) * 0.24],
				[0.1, i % 2 ? 0.14 : 0.24, 0.17],
				C.white,
			)
		// Chalchiuhtlicue, kneeling: blue-green skirt, tasselled headdress.
		m.made('stone', () => {
			m.frustum([-0.15, 1, 0], [0.85, 0.95], [0.5, 0.6], 0.45, C.blue)
			m.frustum([-0.1, 1.45, 0], [0.4, 0.66], [0.32, 0.5], 0.42, C.water)
			m.box([-0.12, 1.87, 0], [0.34, 0.34, 0.34], C.ochre)
			m.box([-0.1, 2.19, 0], [0.44, 0.13, 0.66], C.white)
		})
		m.box([-0.12, 1.47, 0], [0.47, 0.09, 0.72], C.white)
		for (const s of [-1, 1]) {
			m.box([-0.12, 1.66, s * 0.36], [0.14, 0.52, 0.2], C.white)
			m.box([-0.12, 1.83, s * 0.3], [0.2, 0.4, 0.14], C.blue)
			m.box([-0.31, 1.97, s * 0.08], [0.04, 0.05, 0.08], C.rubber)
			censer(m, -0.85, 1, s * 2)
			banner(m, 0.9, 1, s * 2.15)
		}
		m.detail(() => {
			for (let i = 0; i < 9; i++) {
				const z = (i - 4) * 0.34
				bowl(m, [-1.12, 1, z], 0.13, [C.white, C.flower, C.rubber][i % 3]!)
				if (i % 2) m.round([-0.82, 1, z], 0.07, 0.05, 0.1, '#5c8a72')
			}
		})
	})
}

/** Ahuejote: the narrow, upright lake willow, here white as in the founding. */
function willow(m: Mesher, x: number, z: number, h: number, seed: number) {
	const rand = random(seed)
	m.made('stone', () => m.box([x, DECK, z], [1.5, 0.22, 1.5], C.lime))
	slab(
		m,
		[x - 0.6, x + 0.6],
		[z - 0.6, z + 0.6],
		[DECK + 0.22, DECK + 0.26],
		PAINT.earth,
	)
	m.made('timber', () => {
		m.round([x, DECK, z], 0.2, 0.09, h * 0.7, C.bark, { sides: 7 })
		for (const s of [-1, 1])
			m.round([x + s * 0.16, DECK + h * 0.3, z], 0.07, 0.04, h * 0.4, C.bark, {
				sides: 5,
			})
	})
	m.made('plant', () => {
		for (let i = 0; i < 16; i++) {
			const t = i / 15
			const spread = 0.36 * Math.sin(Math.PI * (0.12 + t * 0.82))
			const a = i * 2.4
			m.add(
				new IcosahedronGeometry(0.26 + rand() * 0.16, 0),
				[
					x + Math.cos(a) * spread,
					DECK + h * (0.38 + t * 0.6),
					z + Math.sin(a) * spread,
				],
				i % 3 ? C.leaf : C.leafLight,
				{ scale: [0.9, 1.75, 0.9], turn: [rand(), rand() * 3, rand()] },
			)
		}
		m.detail(() => {
			for (let i = 0; i < 420; i++) {
				const t = rand()
				const spread =
					(0.3 + rand() * 0.45) * Math.sin(Math.PI * (0.1 + t * 0.8))
				const a = rand() * Math.PI * 2
				m.add(
					new ConeGeometry(0.045, 0.34, 3),
					[
						x + Math.cos(a) * spread,
						DECK + h * (0.34 + t * 0.66),
						z + Math.sin(a) * spread,
					],
					i % 2 ? C.leaf : C.leafLight,
					{ turn: [rand() - 0.5, rand() * 3, Math.PI + rand() - 0.5] },
				)
			}
		})
	})
}

function reeds(m: Mesher, x: number, z: number, seed: number) {
	const rand = random(seed)
	const clump = (n: number) => {
		for (let i = 0; i < n; i++) {
			const h = 0.7 + rand() * 0.9
			const at: P = [
				x + (rand() - 0.5) * 1.1,
				WATER + h / 2 - 0.05,
				z + (rand() - 0.5) * 1.1,
			]
			m.add(new ConeGeometry(0.035, h, 3), at, i % 4 ? C.reed : C.paper, {
				turn: [(rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3],
			})
		}
	}
	m.made('plant', () => {
		clump(22)
		m.detail(() => clump(40))
	})
}

/** White water lilies, and the white frogs of the founding story. */
function lilies(m: Mesher) {
	const rand = random(1325)
	const patches = [
		[-3.2, -3.4],
		[1.9, -3.5],
		[2.2, 0.2],
		[-2.6, 3.3],
		[-3.6, 0.4],
	] as const
	patches.forEach(([cx, cz], p) => {
		m.made('plant', () => {
			for (let i = 0; i < 7; i++) {
				const x = cx + (rand() - 0.5) * 1.7
				const z = cz + (rand() - 0.5) * 1.5
				const r = 0.17 + rand() * 0.14
				m.round([x, WATER, z], r, r, 0.035 + i * 0.004, C.pad, { sides: 8 })
				if (i > 2) continue
				for (let k = 0; k < 7; k++) {
					const a = (k / 7) * Math.PI * 2
					m.add(
						new ConeGeometry(0.05, 0.2, 4),
						[x + Math.cos(a) * 0.08, WATER + 0.12, z + Math.sin(a) * 0.08],
						C.white,
						{ turn: [Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8] },
					)
				}
				m.round([x, WATER + 0.06, z], 0.05, 0.04, 0.08, C.flower, { sides: 6 })
			}
		})
		if (p % 2) return
		m.detail(() => {
			m.add(new SphereGeometry(0.11, 7, 5), [cx, WATER + 0.11, cz], C.white, {
				scale: [1.2, 0.7, 1],
			})
			for (const s of [-1, 1])
				m.add(
					new SphereGeometry(0.03, 5, 4),
					[cx + 0.08, WATER + 0.19, cz + s * 0.06],
					C.rubber,
				)
		})
	})
}

export const tozpalatl: LandmarkModel = {
	draw(m) {
		terrace(m)
		water(m)
		coping(m)
		altar(m)
		lilies(m)
		reeds(m, X1 - 0.8, -Z + 0.8, 11)
		reeds(m, X1 - 0.8, Z - 0.8, 12)
		reeds(m, -3.9, -Z + 0.75, 13)
		let seed = 40
		for (const [x, z, h] of [
			[-8.6, -7.6, 4.6],
			[-3.4, -7.4, 3.9],
			[2.4, -7.7, 4.8],
			[-8.6, 7.6, 4.2],
			[1.2, 7.5, 4.5],
			[9.6, -7.5, 4.1],
			[9.6, 7.5, 4.7],
		] as const)
			willow(m, x, z, h, seed++)

		// Overflow: a stone gutter off the north-east corner, towards a drain.
		slab(m, [X1 + 0.6, EAST], [-3.95, -3.55], [DECK, DECK + 0.035], C.water)
		m.made('stone', () => {
			for (const z of [-4.1, -3.4])
				slab(
					m,
					[X1 + 0.6, EAST],
					[z - 0.15, z + 0.1],
					[DECK, DECK + 0.12],
					C.stone,
				)
		})
		// Water jars waiting by the steps, and the dark splashes round them.
		for (const [x, z, s] of [
			[-7.4, -6.1, 1],
			[-6.8, -6.4, 0.8],
			[-7.9, -5.7, 0.9],
			[-7, 5.7, 1],
		] as const)
			jar(m, [x, DECK, z], s)
		for (const s of [-1, 1]) censer(m, -8.9, DECK, s * 3.4)
		m.detail(() => {
			// Paving joints.
			for (let z = -SIDE + 1.4; z < SIDE; z += 1.5) {
				slab(m, [WEST, X0], [z, z + 0.025], [DECK, DECK + 0.03], C.grime)
				slab(m, [X1 + 0.7, 5], [z, z + 0.025], [DECK, DECK + 0.03], C.grime)
			}
			// Gourd dippers and a pair of jars left on the top step.
			for (const z of [-2.6, -1.9, 3.1])
				bowl(m, [X0 - 0.3, DECK, z], 0.17, C.water)
			jar(m, [X0 - 0.45, DECK, 2.5], 0.7)
		})
	},
	// Precinct ground: priests tend and draw water; few others on a plain day.
	zones: [
		{
			x: -8,
			z: 0,
			w: 2.6,
			d: 6,
			y: DECK,
			people: 4,
			mix: { priest: 3, noble: 1 },
			still: 0.6,
			facing: 0,
		},
		{
			x: 4.38,
			z: 0,
			w: 0.5,
			d: 4.2,
			y: DECK,
			people: 2,
			mix: { priest: 1 },
			still: 0.7,
			facing: 0,
		},
		{
			x: -1.2,
			z: -6.2,
			w: 7,
			d: 0.9,
			y: DECK,
			people: 1,
			mix: { priest: 1 },
			still: 0.2,
		},
	],
}
