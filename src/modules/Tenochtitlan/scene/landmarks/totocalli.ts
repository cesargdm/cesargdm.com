import {
	IcosahedronGeometry,
	LatheGeometry,
	OctahedronGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const C = {
	lime: '#e9e1d0',
	shade: '#d6cab2',
	paving: '#c6b698',
	red: '#96382a',
	ochre: '#c08a3a',
	blue: '#3f7f93',
	dark: '#33271f',
	stone: '#a59885',
	jasper: '#7a3a2c',
	timber: '#6b4a2f',
	wood: '#8a6440',
	tile: '#9d5a40',
	earth: '#6d5539',
	soil: '#55422d',
	fresh: '#356f70',
	salt: '#5f9490',
	leaf: ['#4c6b34', '#5d7a3a', '#3f5c32', '#70803c'],
	bloom: ['#b64a3c', '#d9a23a', '#e8e0d0', '#a4527a'],
}

type Rand = () => number
const pick = <T>(rand: Rand, list: readonly T[]) =>
	list[Math.floor(rand() * list.length)]!

const blob = new IcosahedronGeometry(1, 0)
const gem = new OctahedronGeometry(1, 0)
const jar = new LatheGeometry(
	[
		[0.01, 0],
		[0.32, 0.05],
		[0.45, 0.4],
		[0.3, 0.75],
		[0.2, 0.82],
		[0.27, 0.95],
	].map(([x, y]) => new Vector2(x, y)),
	8,
)

/** Paving level of the courts and walks. */
const FLOOR = 0.8
const DECK = 3.9
/** Rows of the ten pools, and their two columns. */
const POOL_Z = [-48, -24, 0, 24, 48]
const POOL_X = [-54.5, -15.5]
const SPINE = -35
/** A bird of prey house: "six paces square", a stature and a half high (Cortés). */
const CELL = 3.1
const HIGH = 2.6

function tree(m: Mesher, rand: Rand, x: number, z: number, y = FLOOR) {
	const willow = rand() < 0.4
	const h = willow ? 3.6 + rand() * 2 : 2.2 + rand() * 1.4
	const leaf = pick(rand, C.leaf)
	m.made('earth', () => m.box([x, y, z], [2, 0.12, 2], C.soil))
	m.made('timber', () =>
		m.round([x, y, z], 0.26, 0.14, h, C.timber, { sides: 5 }),
	)
	m.made('plant', () => {
		if (willow)
			// Ahuejote: the tall narrow willow of the chinampas.
			for (const [dy, r] of [
				[0, 1.1],
				[1.6, 0.8],
			])
				m.add(blob, [x, y + h + dy!, z], leaf, { scale: [r!, r! * 2, r!] })
		else
			for (let i = 0; i < 3; i++)
				m.add(
					blob,
					[x + (rand() - 0.5) * 2, y + h + rand(), z + (rand() - 0.5) * 2],
					i ? pick(rand, C.leaf) : leaf,
					{ turn: [rand(), rand(), 0], scale: [1.6, 1.2, 1.6] },
				)
	})
}

/** A low flower bed. */
function bed(
	m: Mesher,
	rand: Rand,
	x: number,
	z: number,
	w: number,
	d: number,
) {
	m.box([x, FLOOR, z], [w, 0.25, d], C.stone)
	m.made('plant', () =>
		m.box([x, FLOOR + 0.25, z], [w - 0.4, 0.1, d - 0.4], '#4f6432'),
	)
	m.detail(() => {
		m.made('plant', () => {
			for (let i = 0; i < w * d * 1.5; i++)
				m.add(
					gem,
					[
						x + (rand() - 0.5) * (w - 0.8),
						FLOOR + 0.5,
						z + (rand() - 0.5) * (d - 0.8),
					],
					rand() < 0.5 ? pick(rand, C.bloom) : pick(rand, C.leaf),
					{ scale: [0.22, 0.25, 0.22] },
				)
		})
	})
}

type Fowl = {
	body: string
	head: string
	beak: string
	/** Body length, leg and neck height, metres. */
	size: number
	leg: number
	neck: number
}

const DUCK: Fowl[] = [
	{
		body: '#6a5138',
		head: '#2f5c45',
		beak: C.ochre,
		size: 0.55,
		leg: 0,
		neck: 0.18,
	},
	{
		body: '#8d7a60',
		head: '#7a4630',
		beak: C.dark,
		size: 0.5,
		leg: 0,
		neck: 0.16,
	},
	{
		body: '#2e2b28',
		head: '#2e2b28',
		beak: C.lime,
		size: 0.5,
		leg: 0,
		neck: 0.14,
	},
	{
		body: '#ece7da',
		head: '#ece7da',
		beak: C.ochre,
		size: 0.7,
		leg: 0,
		neck: 0.3,
	},
]
const HERON: Fowl = {
	body: '#f0ebdf',
	head: '#f0ebdf',
	beak: C.ochre,
	size: 0.7,
	leg: 0.6,
	neck: 0.55,
}
/** The tall red long-legged bird Díaz saw on the fresh pond. */
const SPOONBILL: Fowl = {
	body: '#c05a50',
	head: '#d9877c',
	beak: C.dark,
	size: 0.8,
	leg: 0.7,
	neck: 0.6,
}
const EAGLE: Fowl = {
	body: '#4a3524',
	head: '#a8834f',
	beak: C.ochre,
	size: 1.15,
	leg: 0.18,
	neck: 0.16,
}
const HAWK: Fowl = {
	body: '#6e5a48',
	head: '#cfc3ac',
	beak: C.dark,
	size: 0.8,
	leg: 0.14,
	neck: 0.12,
}
const QUETZAL: Fowl = {
	body: '#1f7a58',
	head: '#2f9468',
	beak: C.ochre,
	size: 0.4,
	leg: 0.08,
	neck: 0.1,
}
const MACAW: Fowl = {
	body: C.red,
	head: C.red,
	beak: C.lime,
	size: 0.5,
	leg: 0.1,
	neck: 0.12,
}
const PARROT: Fowl = {
	body: '#5c8a36',
	head: '#d9b23a',
	beak: C.dark,
	size: 0.35,
	leg: 0.08,
	neck: 0.1,
}

function bird(
	m: Mesher,
	kind: Fowl,
	x: number,
	y: number,
	z: number,
	angle: number,
) {
	const { size: s, leg, neck } = kind
	m.at(x, y, z, angle, () => {
		m.add(gem, [0, leg + s * 0.22, 0], kind.body, {
			scale: [s / 2, s * 0.3, s * 0.28],
		})
		m.face(
			[
				[-s * 0.3, leg + s * 0.28, -s * 0.12],
				[-s * 0.3, leg + s * 0.28, s * 0.12],
				[-s * 0.85, leg + s * 0.18, 0],
			],
			kind.body,
		)
		m.box([s * 0.34, leg + s * 0.3, 0], [s * 0.1, neck, s * 0.1], kind.head)
		m.add(gem, [s * 0.38, leg + s * 0.32 + neck, 0], kind.head, {
			scale: [s * 0.15, s * 0.12, s * 0.11],
		})
		m.round(
			[s * 0.55, leg + s * 0.29 + neck, 0],
			s * 0.05,
			0,
			s * 0.08,
			kind.beak,
			{ sides: 3 },
		)
		if (leg)
			for (const side of [-1, 1])
				m.round(
					[0, 0, side * s * 0.1],
					0.025,
					0.025,
					leg + s * 0.1,
					kind.beak,
					{ sides: 3 },
				)
	})
}

/** Jaguar, puma, ocelot or coyote, standing or lying, facing local +x. */
function cat(
	m: Mesher,
	rand: Rand,
	x: number,
	y: number,
	z: number,
	angle: number,
	coat: string,
	s: number,
) {
	const leg = rand() < 0.5 ? 0.05 : 0.45 * s
	m.at(x, y, z, angle, () => {
		m.add(blob, [0, leg + 0.25 * s, 0], coat, {
			scale: [0.7 * s, 0.28 * s, 0.28 * s],
		})
		m.add(blob, [0.72 * s, leg + 0.5 * s, 0], coat, {
			scale: [0.22 * s, 0.2 * s, 0.2 * s],
		})
		for (const side of [-1, 1]) {
			m.add(gem, [0.74 * s, leg + 0.72 * s, side * 0.11 * s], C.dark, {
				scale: [0.04, 0.08, 0.06],
			})
			for (const end of [-0.45, 0.45])
				m.box(
					[end * s, 0, side * 0.15 * s],
					[0.13 * s, leg + 0.12, 0.13 * s],
					coat,
				)
		}
		m.box([-0.95 * s, leg + 0.1, 0], [0.6 * s, 0.09 * s, 0.09 * s], coat, {
			angle: 0.3,
		})
	})
}

/** Bird houses side by side, open towards local +z. */
function mews(
	m: Mesher,
	rand: Rand,
	x: number,
	z: number,
	angle: number,
	count: number,
) {
	m.at(x, FLOOR, z, angle, () => {
		const long = count * CELL
		m.box([0, 0, -CELL / 2], [long + 0.3, HIGH, 0.3], C.lime)
		m.box([0, 0, -CELL / 2], [long + 0.34, 0.5, 0.36], C.red)
		// Half under square tiles, half open under a stout wooden lattice (Cortés).
		m.box(
			[0, HIGH, -CELL / 4 - 0.08],
			[long + 0.3, 0.2, CELL / 2 + 0.16],
			C.tile,
		)
		m.made('timber', () => {
			m.box([0, HIGH, CELL / 2], [long + 0.3, 0.18, 0.18], C.wood)
			m.box([0, HIGH + 0.02, CELL / 4], [long, 0.1, 0.1], C.wood)
		})
		for (let i = 0; i <= count; i++) {
			const cx = (i - count / 2) * CELL
			m.box([cx, 0, -CELL / 4], [0.24, HIGH, CELL / 2], C.lime)
			m.made('timber', () => {
				m.box([cx, 0, CELL / 2], [0.18, HIGH, 0.18], C.timber)
				m.box([cx, HIGH + 0.04, CELL / 4], [0.12, 0.12, CELL / 2], C.wood)
			})
		}
		for (let i = 0; i < count; i++) {
			const cx = (i - (count - 1) / 2) * CELL
			m.detail(() => {
				m.made('timber', () => {
					for (let k = 0; k < 4; k++)
						m.box(
							[cx + (k - 1.5) * CELL * 0.25, HIGH + 0.08, CELL / 4],
							[0.05, 0.05, CELL / 2],
							C.wood,
						)
					for (const pz of [-CELL / 4, CELL / 4])
						m.box([cx, 1.25, pz], [CELL, 0.08, 0.08], C.wood)
				})
				m.made('timber', () => {
					for (const k of [-1, 0, 1])
						m.box(
							[cx + k * CELL * 0.25, 0, CELL / 2],
							[0.07, HIGH, 0.07],
							C.timber,
						)
				})
				const sunning = rand() < 0.7
				bird(
					m,
					rand() < 0.3 ? EAGLE : HAWK,
					cx + (rand() - 0.5) * 1.6,
					1.33,
					sunning ? CELL / 4 : -CELL / 4,
					-Math.PI / 2 + (rand() - 0.5) * 2.6,
				)
			})
		}
	})
}

/** A flat-roofed hall open towards local +z, with timber cages or snake jars inside. */
function hall(
	m: Mesher,
	rand: Rand,
	x: number,
	z: number,
	angle: number,
	w: number,
	d: number,
	use: 'cats' | 'serpents',
) {
	const high = 3.8
	m.at(x, FLOOR, z, angle, () => {
		m.box([0, 0, 0], [w, 0.3, d], C.shade, { top: C.paving })
		m.box([0, 0, -d / 2 + 0.4], [w, high, 0.8], C.lime)
		m.box([0, 0.3, -d / 2 + 0.83], [w - 1.6, 1, 0.06], C.red)
		for (const side of [-1, 1]) {
			m.box([side * (w / 2 - 0.4), 0, 0], [0.8, high, d], C.lime)
			m.box([side * (w / 2 - 0.4), 0, 0], [0.86, 1, d + 0.06], C.red)
		}
		const bays = Math.round(w / 4.4)
		const bay = (w - 1) / bays
		for (let i = 1; i < bays; i++) {
			const px = -w / 2 + 0.5 + i * bay
			m.box([px, 0.3, d / 2 - 0.45], [0.6, high - 0.3, 0.6], C.lime)
			m.box([px, 0.3, d / 2 - 0.45], [0.68, 0.8, 0.68], C.red)
		}
		m.made('timber', () => {
			m.box([0, high, d / 2 - 0.45], [w, 0.35, 0.7], C.timber)
			for (let i = 0; i < Math.floor(w / 2.2); i++)
				m.box(
					[-w / 2 + 1.1 + i * 2.2, high + 0.1, d / 2],
					[0.25, 0.25, 0.4],
					C.wood,
				)
		})
		m.box([0, high + 0.35, 0], [w + 0.2, 0.4, d + 0.2], C.lime, {
			top: C.shade,
		})
		m.box([0, high + 0.5, 0], [w + 0.3, 0.18, d + 0.3], C.red)
		for (const [px, pz, pw, pd] of [
			[0, d / 2 - 0.2, w, 0.4],
			[0, -d / 2 + 0.2, w, 0.4],
			[w / 2 - 0.2, 0, 0.4, d - 0.8],
			[-w / 2 + 0.2, 0, 0.4, d - 0.8],
		])
			m.box([px!, high + 0.75, pz!], [pw!, 0.5, pd!], C.lime)
		if (use === 'cats') {
			const cages = Math.floor((w - 2) / 4)
			const size = (w - 2) / cages
			const front = d / 2 - 2.6
			const back = -d / 2 + 0.9
			for (let i = 0; i <= cages; i++) {
				const cx = -w / 2 + 1 + i * size
				m.made('timber', () => {
					m.box([cx, 0.3, front], [0.28, 2.2, 0.28], C.timber)
					m.box(
						[cx, 2.3, (front + back) / 2],
						[0.22, 0.22, front - back],
						C.timber,
					)
				})
				m.detail(() =>
					m.made('timber', () => {
						for (let pz = back + 0.3; pz < front; pz += 0.45)
							m.box([cx, 0.3, pz], [0.14, 2.1, 0.14], C.wood)
					}),
				)
			}
			m.made('timber', () => {
				m.box([0, 2.3, front], [w - 2, 0.3, 0.32], C.timber)
				m.box([0, 0.3, front], [w - 2, 0.2, 0.32], C.timber)
				for (let i = 0; i < (w - 2.4) / 0.85; i++)
					m.box(
						[-w / 2 + 1.4 + i * 0.85, 0.5, front],
						[0.16, 1.8, 0.16],
						C.wood,
					)
			})
			m.detail(() => {
				for (let i = 0; i < cages; i++) {
					const [coat, s] = pick(rand, [
						['#b98a3e', 1.2],
						['#a87a50', 1.1],
						['#b4602e', 0.75],
						['#77736a', 0.9],
					] as const)
					cat(
						m,
						rand,
						-w / 2 + 1 + (i + 0.5) * size,
						0.3,
						front - 0.7 - rand() * 1.2,
						(rand() < 0.5 ? 0 : Math.PI) + (rand() - 0.5),
						coat,
						s,
					)
				}
			})
		} else {
			// Snakes were kept in great jars lined with feathers (Díaz).
			for (let i = 0; i < 18; i++) {
				const px = -w / 2 + 2 + (i % 9) * ((w - 4) / 8)
				const pz = -d / 2 + 1.8 + Math.floor(i / 9) * 1.6
				m.made('earth', () =>
					m.add(jar, [px, 0.3, pz], '#a2603e', { scale: [1.1, 1.1, 1.1] }),
				)
				m.detail(() => {
					m.made('plant', () => {
						for (let k = 0; k < 4; k++)
							m.add(
								gem,
								[px + (k % 2 ? 0.2 : -0.2), 1.36, pz + (k < 2 ? 0.2 : -0.2)],
								pick(rand, C.bloom),
								{
									turn: [rand(), rand(), rand()],
									scale: [0.2, 0.05, 0.08],
								},
							)
					})
				})
			}
		}
	})
}

/** A deck on the gallery's columns, railed on the sides not left open. */
function deck(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	open: ('n' | 's' | 'e' | 'w')[],
) {
	m.box([x, DECK - 0.45, z], [w, 0.3, d], C.red)
	m.box([x, DECK - 0.15, z], [w + 0.2, 0.15, d + 0.2], C.lime, {
		top: C.paving,
	})
	for (const side of ['n', 's', 'e', 'w'] as const) {
		if (open.includes(side)) continue
		const ns = side === 'n' || side === 's'
		const sign = side === 'n' || side === 'w' ? -1 : 1
		const length = ns ? w : d
		const at = (t: number, y: number): [number, number, number] =>
			ns
				? [x + t, y, z + sign * (d / 2 - 0.1)]
				: [x + sign * (w / 2 - 0.1), y, z + t]
		m.box(
			at(0, DECK + 0.75),
			ns ? [length, 0.16, 0.2] : [0.2, 0.16, length],
			C.lime,
		)
		m.detail(() => {
			for (let i = 0; i < Math.floor(length / 0.7); i++)
				m.box(
					at(-length / 2 + 0.35 + i * 0.7, DECK),
					[0.16, 0.75, 0.16],
					C.lime,
				)
		})
	}
}

/** A column of "jasper" (red stone, more likely painted tezontle) with stone base and capital. */
function column(m: Mesher, x: number, z: number, y: number, top: number) {
	m.made('stone', () =>
		m.round([x, y, z], 0.28, 0.24, top - y, C.jasper, { sides: 7 }),
	)
	m.detail(() => {
		m.box([x, y, z], [0.7, 0.2, 0.7], C.stone)
		m.box([x, top - 0.2, z], [0.7, 0.2, 0.7], C.stone)
	})
}

/** The raised walk between the two rows of pools. */
function gallery(m: Mesher) {
	for (let z = -56; z <= 56; z += 4)
		for (const side of [-1, 1])
			column(m, SPINE + side * 2.8, z, FLOOR, DECK - 0.45)
	// The rail breaks where the balconies join.
	let from = -58
	for (const z of POOL_Z) {
		deck(m, SPINE, (from + z - 3) / 2, 7, z - 3 - from, ['n', 's'])
		deck(m, SPINE, z, 7, 6, ['n', 's', 'e', 'w'])
		from = z + 3
	}
	deck(m, SPINE, (from + 58) / 2, 7, 58 - from, ['n', 's'])
	// A balcony out over every pool.
	for (const z of POOL_Z)
		for (const side of [-1, 1]) {
			deck(m, SPINE + side * 6.25, z, 5.5, 6, [side < 0 ? 'e' : 'w'])
			for (const dz of [-2.6, 2.6])
				column(m, SPINE + side * 8.6, z + dz, 0.2, DECK - 0.45)
		}
	// Stairs down at both ends: risers 0.28, treads 0.3.
	for (const end of [-1, 1])
		for (let i = 0; i < 10; i++)
			m.box(
				[SPINE, FLOOR, end * (58 + i * 0.3 + 0.15)],
				[3.4, DECK - FLOOR - (i + 1) * 0.28, 0.3],
				i % 2 ? C.shade : C.lime,
			)
	// Roofed lookouts where the lord came to watch the birds.
	for (const z of [-36, 12, 36]) {
		for (const dx of [-2.8, 0, 2.8])
			for (const dz of [-4, 4]) column(m, SPINE + dx, z + dz, DECK, 6.6)
		m.made('timber', () => m.box([SPINE, 6.6, z], [6.8, 0.3, 9.2], C.timber))
		m.box([SPINE, 6.9, z], [7.4, 0.35, 9.8], C.lime, { top: C.shade })
		m.box([SPINE, 7, z], [7.5, 0.15, 9.9], z === 12 ? C.red : C.blue)
		for (const side of [-1, 1])
			for (let i = 0; i < 6; i++)
				m.frustum(
					[SPINE + side * 3.4, 7.25, z - 4.3 + i * 1.72],
					[0.4, 0.9],
					[0.4, 0.35],
					0.75,
					C.lime,
				)
		m.detail(() => {
			for (const side of [-1, 1]) {
				m.box(
					[SPINE + side * 3.3, 5.6, z],
					[0.08, 1, 3],
					side < 0 ? C.ochre : C.blue,
				)
				m.box([SPINE + side * 3.3, 5.5, z], [0.1, 0.12, 3], C.red)
			}
			m.box([SPINE, DECK, z], [2, 0.2, 1.4], '#b99a5c')
		})
	}
}

function pools(m: Mesher, rand: Rand) {
	// Paved walks leave the ten basins sunk between them.
	for (let i = 0; i <= 5; i++) {
		const z0 = i ? POOL_Z[i - 1]! + 9 : -63.4
		const z1 = i < 5 ? POOL_Z[i]! - 9 : 63.4
		m.box([-35.5, 0.2, (z0 + z1) / 2], [77, FLOOR - 0.2, z1 - z0], C.shade, {
			top: C.paving,
		})
	}
	for (const z of POOL_Z)
		for (const [x0, x1] of [
			[-74, -67],
			[-42, -28],
			[-3, 3],
		])
			m.box([(x0! + x1!) / 2, 0.2, z], [x1! - x0!, FLOOR - 0.2, 18], C.shade, {
				top: C.paving,
			})
	for (const [column, x] of POOL_X.entries())
		for (const [row, z] of POOL_Z.entries()) {
			// Salt water for the sea birds, fresh for those of rivers and lakes (Cortés).
			const salt = column === 1 && row > 1
			m.box([x, 0.2, z], [25, 0.3, 18], salt ? C.salt : C.fresh)
			for (const side of [-1, 1]) {
				m.box([x, 0.5, z + side * 8.75], [25, 0.5, 0.5], C.stone)
				m.box([x + side * 12.25, 0.5, z], [0.5, 0.5, 17], C.stone)
			}
			// An islet of reeds to nest on.
			const ix = x + (column ? 5 : -5) + (rand() - 0.5) * 3
			const iz = z + (rand() - 0.5) * 6
			m.made('earth', () =>
				m.round([ix, 0.4, iz], 2.2, 1.6, 0.3, C.earth, { sides: 9 }),
			)
			m.made('plant', () => {
				for (let i = 0; i < 9; i++)
					m.round(
						[ix + (rand() - 0.5) * 2.4, 0.7, iz + (rand() - 0.5) * 2.4],
						0.3,
						0,
						0.9 + rand() * 0.7,
						pick(rand, ['#7c8a3e', '#98934c', '#5d7a3a']),
						{ sides: 4 },
					)
			})
			m.detail(() => {
				m.made('plant', () => {
					for (let i = 0; i < 36; i++) {
						const edge = rand() < 0.5
						const px =
							x + (edge ? (rand() - 0.5) * 23 : (rand() < 0.5 ? -1 : 1) * 11.6)
						const pz =
							z + (edge ? (rand() < 0.5 ? -1 : 1) * 8.1 : (rand() - 0.5) * 16)
						if (i % 3)
							m.round([px, 0.45, pz], 0.09, 0, 0.6 + rand() * 0.6, '#7c8a3e', {
								sides: 3,
							})
						// Lily pads drift in from the edges.
						else
							m.round(
								[x + (px - x) * 0.85, 0.5, z + (pz - z) * 0.85],
								0.45,
								0.4,
								0.03,
								'#4c6b34',
								{ sides: 5 },
							)
					}
				})
				const wader =
					column === 0 && row === 2
						? SPOONBILL
						: row % 2 === column
							? HERON
							: undefined
				const waders = wader === SPOONBILL ? 20 : wader ? 8 : 0
				for (let i = 0; i < 24; i++) {
					const fowl =
						i < waders ? wader! : DUCK[(row + column + (i % 2)) % DUCK.length]!
					const nesting = i < 3
					const px = nesting ? ix + (i - 1) * 0.8 : x + (rand() - 0.5) * 21
					const pz = nesting ? iz + (i % 2) * 0.8 : z + (rand() - 0.5) * 14.5
					// Waders stand in the shallows, ducks float.
					bird(
						m,
						fowl,
						px,
						nesting ? 0.7 : fowl.leg ? 0.38 : 0.48,
						pz,
						rand() * 7,
					)
				}
			})
		}
	// The channel that renews the fresh water, with a spout towards each basin.
	m.box([-71, FLOOR, 0], [1.8, 0.6, 122], C.stone)
	m.box([-71, FLOOR + 0.6, 0], [1, 0.05, 122.1], C.fresh)
	for (const side of [-1, 1])
		m.box([-71 + side * 0.7, FLOOR + 0.6, 0], [0.4, 0.25, 122], C.stone)
	m.made('earth', () => {
		for (const z of POOL_Z)
			m.box([-68.5, 0.85, z - 5], [3.6, 0.2, 0.35], '#a2603e')
	})
}

function raptors(m: Mesher, rand: Rand) {
	m.box([39, 0.2, -38], [68, FLOOR - 0.2, 50.8], C.lime)
	// The flagged court laid like a chessboard (Cortés).
	for (let i = 0; i < 22; i++)
		for (let j = 0; j < 17; j++)
			if ((i + j) % 2) {
				const x = 10.4 + i * 2.6
				const z = -60 + j * 2.6
				m.face(
					[
						[x, FLOOR + 0.04, z],
						[x, FLOOR + 0.04, z + 2.6],
						[x + 2.6, FLOOR + 0.04, z + 2.6],
						[x + 2.6, FLOOR + 0.04, z],
					],
					'#a9876d',
				)
			}
	mews(m, rand, 39, -61.4, 0, 19)
	mews(m, rand, 8.2, -38.5, Math.PI / 2, 13)
	mews(m, rand, 69.8, -38.5, -Math.PI / 2, 13)
	mews(m, rand, 39, -39.6, Math.PI, 13)
	mews(m, rand, 39, -36.4, 0, 13)
}

/** Perimeter wall with stepped merlons, broken at the two gates. */
function wall(m: Mesher) {
	const runs = [
		[-75, -65, 75, -65],
		[-75, 65, 75, 65],
		[-75, -63.8, -75, -2.8],
		[-75, 2.8, -75, 63.8],
		[75, -63.8, 75, -5.8],
		[75, 5.8, 75, 63.8],
	] as const
	for (const [x0, z0, x1, z1] of runs) {
		const alongX = z0 === z1
		const length = alongX ? x1 - x0 : z1 - z0
		const x = alongX ? (x0 + x1) / 2 : x0 - Math.sign(x0) * 0.63
		const z = alongX ? z0 - Math.sign(z0) * 0.63 : (z0 + z1) / 2
		const size = (t: number, long: number): [number, number] =>
			alongX ? [long, t] : [t, long]
		const slab = (
			y: number,
			t: number,
			high: number,
			long: number,
			colour: string,
		) => {
			const [sx, sz] = size(t, long)
			m.box([x, y, z], [sx, high, sz], colour)
		}
		m.frustum([x, 0, z], size(1.2, length), size(0.9, length), 3.6, C.lime)
		slab(0, 1.26, 1, length - 0.04, C.red)
		slab(3.6, 1.15, 0.25, length, C.shade)
		const count = Math.floor(length / 2.8)
		for (let i = 0; i < count; i++) {
			const t = -length / 2 + ((i + 0.5) * length) / count
			m.frustum(
				[x + (alongX ? t : 0), 3.85, z + (alongX ? 0 : t)],
				size(0.5, 1.2),
				size(0.45, 0.45),
				0.75,
				C.lime,
			)
		}
	}
	// Gates: jambs, timber lintel, painted roof band.
	for (const [x, gap, deep] of [
		[73.6, 10, 2.8],
		[-74, 4, 2],
	] as const) {
		for (const side of [-1, 1]) {
			const z = side * (gap / 2 + 0.7)
			m.box([x, 0, z], [deep, 4.8, 1.4], C.lime)
			m.box([x, 0, z], [deep - 0.1, 1.1, 1.48], C.red)
		}
		m.made('timber', () =>
			m.box([x, 4.2, 0], [deep - 0.2, 0.6, gap + 0.2], C.timber),
		)
		m.box([x, 4.8, 0], [deep, 0.9, gap + 3], C.lime, { top: C.shade })
		m.box([x, 5.15, 0], [deep + 0.06, 0.3, gap + 3.06], C.blue)
	}
}

export const totocalli: LandmarkModel = {
	draw(m) {
		const rand = random(1519)
		m.made('earth', () => m.box([0, 0, 0], [149.6, 0.2, 129.6], C.earth))
		wall(m)
		pools(m, rand)
		gallery(m)
		raptors(m, rand)

		// The way in from the east gate.
		m.box([38.5, 0.2, 0], [71, FLOOR - 0.2, 14], C.shade, { top: C.paving })
		for (let x = 10; x <= 66; x += 8)
			for (const side of [-1, 1]) tree(m, rand, x, side * 9.6, 0.2)
		for (let x = 14; x <= 62; x += 16)
			for (const side of [-1, 1]) bed(m, rand, x, side * 5.4, 7, 2.2)

		// Court of the beasts, halls on three sides.
		m.box([39, 0.2, 37], [68, FLOOR - 0.2, 50], C.shade, { top: C.paving })
		hall(m, rand, 39, 56.5, Math.PI, 66, 11, 'cats')
		hall(m, rand, 67, 31.5, -Math.PI / 2, 39, 10, 'cats')
		hall(m, rand, 11, 31.5, Math.PI / 2, 39, 10, 'serpents')
		for (const x of [27, 51])
			for (const z of [23, 41]) {
				m.box([x, FLOOR, z], [8, 0.3, 8], C.stone)
				m.made('earth', () =>
					m.box([x, FLOOR + 0.3, z], [7.2, 0.06, 7.2], C.soil),
				)
				tree(m, rand, x - 1.5, z - 1.5, FLOOR + 0.3)
				tree(m, rand, x + 1.8, z + 0.4, FLOOR + 0.3)
				// Perches under the trees for quetzals, macaws and parrots.
				m.made('timber', () => {
					for (const dx of [-2.4, 2.4])
						m.box([x + dx, FLOOR + 0.3, z + 3], [0.16, 1.6, 0.16], C.timber)
					m.box([x, FLOOR + 1.9, z + 3], [5.2, 0.12, 0.12], C.wood)
				})
				m.detail(() => {
					const kind = pick(rand, [QUETZAL, MACAW, PARROT])
					for (let i = 0; i < 7; i++)
						bird(
							m,
							kind,
							x - 2.2 + i * 0.73,
							FLOOR + 2.02,
							z + 3,
							Math.PI / 2 + (rand() - 0.5) * 2,
						)
				})
			}
		// Feather sorters' mats, and water jars for the keepers' rounds.
		m.detail(() => {
			for (let i = 0; i < 6; i++) {
				const x = 33 + i * 2.4
				m.box([x, FLOOR, 32], [1.7, 0.05, 1.2], '#b99a5c')
				m.made('plant', () => {
					for (let k = 0; k < 5; k++)
						m.add(
							gem,
							[x + (rand() - 0.5), FLOOR + 0.12, 32 + (rand() - 0.5) * 0.7],
							pick(rand, ['#1f7a58', C.red, C.blue, C.ochre]),
							{
								turn: [0, rand() * 7, 0],
								scale: [0.3, 0.04, 0.09],
							},
						)
				})
				m.made('earth', () => m.add(jar, [x + 0.4, FLOOR, 33.4], '#a2603e'))
			}
		})

		// Gardens along the water.
		for (let z = -58; z <= 58; z += 7.3)
			if (Math.abs(z) > 10) tree(m, rand, 3.8, z, 0.2)
		for (const z of [-60, -36, -12, 12, 36, 60])
			for (const x of [-68.6, -41, -29, -1]) tree(m, rand, x, z)
	},
	// Keepers (Cortés counts 300 for the birds alone) and feather workers on their rounds.
	zones: [
		{
			x: -54.5,
			z: -12,
			w: 22,
			d: 4.5,
			y: FLOOR,
			people: 6,
			mix: { commoner: 7, woman: 3 },
			still: 0.6,
		},
		{
			x: -54.5,
			z: 36,
			w: 22,
			d: 3,
			y: FLOOR,
			people: 6,
			mix: { commoner: 7, porter: 3 },
			still: 0.5,
		},
		{
			x: -15.5,
			z: -36,
			w: 22,
			d: 3,
			y: FLOOR,
			people: 6,
			mix: { commoner: 7, woman: 3 },
			still: 0.6,
		},
		{
			x: -15.5,
			z: 12,
			w: 22,
			d: 4.5,
			y: FLOOR,
			people: 6,
			mix: { commoner: 7, porter: 3 },
			still: 0.5,
		},
		{
			x: 39,
			z: -50,
			w: 50,
			d: 12,
			y: FLOOR,
			people: 14,
			mix: { commoner: 8, porter: 2 },
			still: 0.5,
		},
		{
			x: 39,
			z: -24,
			w: 50,
			d: 14,
			y: FLOOR,
			people: 10,
			mix: { commoner: 8, porter: 2 },
			still: 0.5,
		},
		{
			x: 39,
			z: 0,
			w: 56,
			d: 5,
			y: FLOOR,
			people: 10,
			mix: { porter: 6, commoner: 3, woman: 1 },
			still: 0.15,
		},
		{
			x: 39,
			z: 47.5,
			w: 36,
			d: 3,
			y: FLOOR,
			people: 8,
			mix: { commoner: 8, porter: 2 },
			still: 0.6,
			facing: -Math.PI / 2,
		},
		{
			x: SPINE,
			z: -18,
			w: 4,
			d: 10,
			y: DECK,
			people: 3,
			mix: { noble: 1 },
			still: 0.8,
			facing: Math.PI,
		},
	],
}
