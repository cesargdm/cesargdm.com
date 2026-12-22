import {
	CylinderGeometry,
	OctahedronGeometry,
	Euler,
	Quaternion,
	TorusGeometry,
	Vector3,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	yard: '#9a8a72',
	dust: '#b9ae99',
	red: '#8a4034',
	redDark: '#6f342c',
	black: '#453c3a',
	basalt: '#67635f',
	andesite: '#938f87',
	pink: '#a4857a',
	lime: '#e9e1d0',
	milk: '#f4efe2',
	wet: '#c9c0ac',
	water: '#4e5a48',
	log: '#94704a',
	rope: '#c2a469',
	paint: '#96382a',
	adobe: '#b09272',
}

const ROCK = new OctahedronGeometry(1, 0)

/** A pole or cord between two points. */
function beam(m: Mesher, a: P, b: P, r: number, color: string, sides = 4) {
	const from = new Vector3(...a)
	const dir = new Vector3(...b).sub(from)
	const length = dir.length()
	const e = new Euler().setFromQuaternion(
		new Quaternion().setFromUnitVectors(
			new Vector3(0, 1, 0),
			dir.clone().normalize(),
		),
	)
	const mid = from.addScaledVector(dir, 0.5)
	const g = new CylinderGeometry(r, r, length, sides, 1, true)
	m.add(g, [mid.x, mid.y, mid.z], color, { turn: [e.x, e.y, e.z] })
	g.dispose()
}

/** Quarry rubble as it comes out of the canoe: a heap of angular lumps. */
function heap(
	m: Mesher,
	[x, z]: [number, number],
	radius: number,
	count: number,
	color: string,
	seed: number,
	y = 0,
) {
	const r = random(seed)
	m.made('stucco', () => {
		m.round([x, y, z], radius * 0.9, radius * 0.15, radius * 0.75, color, {
			sides: 7,
		})
		for (let i = 0; i < count; i++) {
			// Lumps further in sit higher, which makes the cone.
			const far = Math.sqrt((i + 0.5) / count)
			const a = i * 2.4 + r()
			const s = 0.34 + r() * 0.2
			m.frustum(
				[
					x + Math.cos(a) * far * radius,
					y + (1 - far) * radius * 0.6,
					z + Math.sin(a) * far * radius,
				],
				[s * 2, s * 1.6],
				[s * (0.6 + r()), s * (0.5 + r() * 0.6)],
				s * (0.8 + r() * 0.6),
				color,
				{ angle: r() * 3 },
			)
		}
	})
}

/** Dressed ashlars stacked in courses, one short at the top. */
function stack(
	m: Mesher,
	[x, z]: [number, number],
	[cols, rows, courses]: [number, number, number],
	color: string,
	angle = 0,
) {
	m.at(x, 0, z, angle, () => {
		m.made('stone', () => {
			for (let k = 0; k < courses; k++)
				for (let i = 0; i < (k === courses - 1 ? 1 : 2); i++)
					m.box(
						[(i - 0.5) * cols * 0.33 + (k % 2) * 0.12, k * 0.36, 0],
						[cols * 0.33 - 0.05, 0.34, rows * 0.46],
						color,
					)
		})
	})
}

/** Facing slabs leaning on a rail. */
function slabs(m: Mesher, [x, z]: [number, number], color: string) {
	m.made('timber', () => m.box([x, 0, z], [2.1, 0.55, 0.14], C.log))
	m.made('stone', () => {
		for (let i = 0; i < 6; i++)
			m.loft(
				slabRing(x - 0.85 + i * 0.34, 0.02, z + 0.55),
				slabRing(x - 0.85 + i * 0.34, 0.95 - (i % 3) * 0.08, z + 0.14),
				i % 4 === 3 ? C.redDark : color,
			)
	})
}

const slabRing = (x: number, y: number, z: number): P[] => [
	[x - 0.14, y, z - 0.06],
	[x + 0.14, y, z - 0.06],
	[x + 0.14, y, z + 0.06],
	[x - 0.14, y, z + 0.06],
]

/** Flakes and dust round a piece being worked, with the hammer stones left there. */
function chips(m: Mesher, [x, z]: [number, number], radius: number) {
	const r = random(Math.round(radius * 100))
	m.made('earth', () =>
		m.round([x, 0.03, z], radius + 0.25, radius, 0.03, C.dust, { sides: 7 }),
	)
	m.made('stone', () => {
		for (let i = 0; i < 7; i++) {
			const a = r() * Math.PI * 2
			const d = radius * (0.55 + r() * 0.5)
			const s = 0.06 + r() * 0.09
			m.add(
				ROCK,
				[x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d],
				C.andesite,
				{
					turn: [r() * 3, r() * 3, 0],
					scale: [s, s * 0.5, s],
				},
			)
		}
		for (let i = 0; i < 2; i++)
			m.add(
				ROCK,
				[x - radius * 0.7 + i * 0.3, 0.17, z + radius * 0.75],
				C.black,
				{ scale: [0.13, 0.11, 0.11] },
			)
	})
}

/** A cuauhxicalli drum with its sun half carved: the rest is still plain. */
function sunStone(m: Mesher) {
	chips(m, [0, 0], 2.3)
	m.made('timber', () => {
		for (const x of [-0.9, 0.9]) m.box([x, 0, 0], [0.35, 0.3, 2.6], C.log)
	})
	m.made('stucco', () => {
		m.round([0, 0.3, 0], 1.65, 1.6, 0.85, C.basalt, {
			sides: 20,
			top: C.andesite,
		})
		m.round([0, 1.15, 0], 0.5, 0.46, 0.1, C.basalt, { sides: 12 })
		for (const x of [-0.18, 0.18])
			m.box([x, 1.24, -0.12], [0.18, 0.07, 0.11], C.black)
		m.box([0, 1.24, 0.17], [0.34, 0.07, 0.12], C.black)
		for (let i = 0; i < 5; i++)
			m.at(0, 1.15, 0, (i * Math.PI) / 4, () => {
				m.frustum([0, 0, -0.95], [0.42, 0.75], [0.04, 0.55], 0.12, C.basalt)
				m.box([0.36, 0, -0.85], [0.14, 0.08, 0.14], C.basalt)
			})
		// Side relief, begun on the street face.
		for (let i = 0; i < 5; i++)
			m.at(0, 0, 0, Math.PI - 1.1 + i * 0.55, () => {
				m.box([0, 0.5, 1.6], [0.4, 0.45, 0.12], C.andesite)
				m.box([0, 0.62, 1.66], [0.18, 0.2, 0.08], C.black)
			})
	})
}

/** A feathered serpent head for a stair foot, and the next block only roughed out. */
function serpent(m: Mesher) {
	chips(m, [0, 0], 2.2)
	m.made('timber', () => {
		for (const z of [-0.6, 0.8]) m.box([-0.7, 0, z], [1.7, 0.25, 0.3], C.log)
	})
	m.made('stucco', () => {
		m.at(-0.7, 0.25, 0, 0, () => {
			m.box([0, 0, 0.35], [1.4, 1.25, 1.6], C.basalt)
			m.box([0, 0, -0.85], [1.3, 0.3, 0.9], C.basalt)
			m.box([0, 0.3, -0.6], [1, 0.3, 0.5], C.paint)
			m.frustum([0, 0.6, -0.8], [1.34, 1.1], [1.15, 0.8], 0.5, C.basalt)
			for (const x of [-0.45, -0.18, 0.18, 0.45])
				m.frustum([x, 0.3, -1.2], [0.14, 0.12], [0.02, 0.02], 0.3, C.lime)
			for (const x of [-0.47, 0.47]) {
				m.box([x, 1.1, -0.75], [0.36, 0.14, 0.46], C.andesite)
				m.box([x * 1.45, 0.82, -0.85], [0.08, 0.22, 0.22], C.black)
			}
			for (let i = 0; i < 4; i++)
				m.box(
					[0, 1.25, -0.15 + i * 0.36],
					[1.5 - i * 0.12, 0.12, 0.24],
					C.andesite,
				)
		})
		m.box([1.35, 0, 0.1], [1.3, 1.1, 2.1], C.andesite)
		m.box([1.35, 1.1, 0.45], [1.1, 0.25, 1.2], C.andesite)
	})
}

/** A chacmool, the reclining offering bearer, nearly finished. */
function chacmool(m: Mesher) {
	chips(m, [0, 0], 2.25)
	m.made('timber', () => {
		for (const x of [-1, 1]) m.box([x, 0, 0], [0.35, 0.25, 1.7], C.log)
	})
	m.made('stucco', () => {
		m.box([0, 0.25, 0], [3.3, 0.4, 1.3], C.basalt)
		// Back, raised on the elbows.
		beam(m, [0.2, 0.9, 0], [-0.95, 1.4, 0], 0.42, C.andesite, 7)
		for (const z of [-0.35, 0.35]) {
			beam(m, [0.15, 0.95, z], [0.95, 1.55, z], 0.24, C.andesite, 6)
			beam(m, [0.95, 1.55, z], [1.4, 0.7, z], 0.2, C.andesite, 6)
			beam(m, [-0.85, 1.35, z * 1.7], [-0.4, 0.7, z * 1.5], 0.15, C.andesite, 5)
		}
		m.round([0.15, 1.15, 0], 0.3, 0.42, 0.28, C.basalt, {
			sides: 9,
			top: C.black,
		})
		// Head turned to the side, with its headdress and ear flares.
		m.box([-1.25, 1.45, 0], [0.55, 0.62, 0.55], C.andesite)
		m.box([-1.25, 2.07, 0], [0.7, 0.22, 0.7], C.basalt)
		for (const x of [-1.6, -0.9])
			m.box([x, 1.6, 0], [0.16, 0.28, 0.28], C.basalt)
		for (const x of [-1.38, -1.12])
			m.box([x, 1.8, -0.29], [0.13, 0.08, 0.05], C.black)
	})
}

/** Posts and a thatch roof over the finer work. */
function shade(m: Mesher, seed: number) {
	m.made('timber', () => {
		for (const x of [-8.3, -2.8])
			for (const [z, h] of [
				[-6.7, 2.7],
				[-1.7, 2.35],
			] as const)
				beam(m, [x, 0, z], [x, h, z], 0.11, C.log, 5)
		beam(m, [-8.5, 2.7, -6.7], [-2.6, 2.7, -6.7], 0.09, C.log)
		beam(m, [-8.5, 2.35, -1.7], [-2.6, 2.35, -1.7], 0.09, C.log)
	})
	const ring = (y: number, z: number): P[] => [
		[-8.75, y, z],
		[-2.35, y, z],
		[-2.35, y + 0.18, z],
		[-8.75, y + 0.18, z],
	]
	const r = random(seed)
	m.made('thatch', () => {
		for (let i = 0; i < 4; i++) {
			const z = -7.1 + i * 1.45
			const y = 2.86 - i * 0.12 + r() * 0.03
			m.face(
				[
					[-8.75, y - 0.1, z + 1.55],
					[-2.35, y - 0.1, z + 1.55],
					[-2.35, y + 0.1, z],
					[-8.75, y + 0.1, z],
				],
				i % 2 ? PAINT.thatch : '#9a7c45',
			)
		}
		m.face([...ring(2.35, -1.3)].reverse(), PAINT.thatch)
		// Underside, seen from the ground.
		m.face(
			[
				[-8.75, 2.93, -7.1],
				[-2.35, 2.93, -7.1],
				[-2.35, 2.38, -1.3],
				[-8.75, 2.38, -1.3],
			],
			'#7d6438',
		)
	})
	// Small finished pieces waiting: a brazier-bearer, rings and a marker.
	m.made('stucco', () => {
		for (let i = 0; i < 2; i++) {
			const x = -7.2 + i * 1.6
			m.box([x, 0, -6.2], [0.55, 0.25, 0.55], C.basalt)
			m.frustum([x, 0.25, -6.2], [0.46, 0.4], [0.3, 0.3], 0.55, C.andesite)
			m.box([x, 0.8, -6.2], [0.36, 0.32, 0.32], C.andesite)
			m.box([x, 1.12, -6.2], [0.56, 0.12, 0.36], i === 1 ? C.paint : C.basalt)
		}
		const ball = new TorusGeometry(0.42, 0.15, 4, 8)
		m.add(ball, [-3.6, 0.55, -6.25], C.andesite)
		ball.dispose()
		m.box([-7.9, 0, -2.8], [0.8, 0.5, 0.8], C.pink)
		for (let i = 0; i < 3; i++)
			m.add(ROCK, [-7.5 + i * 0.22, 0.14, -4.5 + (i % 2) * 0.3], C.black, {
				scale: [0.1, 0.12, 0.09],
			})
	})
}

/** A long-handled water jar. */
function jar(m: Mesher, x: number, z: number) {
	m.made('earth', () => {
		m.round([x, 0, z], 0.22, 0.4, 0.35, C.paint, { sides: 8 })
		m.round([x, 0.35, z], 0.4, 0.18, 0.3, C.paint, { sides: 8, top: C.water })
	})
}

/** Burnt lime from the shore towns, heaped dry and slaked in a lined pit. */
function limeWorks(m: Mesher) {
	m.made('earth', () => m.box([6.4, 0, 2.6], [4.2, 0.05, 5.4], C.dust))
	m.made('stone', () => {
		for (const z of [1.6, 4.4]) m.box([6.5, 0, z], [3.2, 0.35, 0.3], C.andesite)
		for (const x of [5.05, 7.95]) m.box([x, 0, 3], [0.3, 0.33, 2.5], C.andesite)
	})
	m.box([6.5, 0.05, 3], [2.65, 0.14, 2.55], C.milk)
	m.made('earth', () => {
		for (let i = 0; i < 2; i++)
			m.add(
				ROCK,
				[5.6 + (i % 3) * 0.8, 0.18, 2.4 + Math.floor(i / 3) * 0.95],
				C.wet,
				{ turn: [i, i, 0], scale: [0.3, 0.14, 0.27] },
			)
	})
	m.round([7.4, 0, 0], 1.05, 0.05, 1.05, C.lime, { sides: 10 })
	m.round([6, 0, -0.2], 0.65, 0.04, 0.6, C.lime, { sides: 9 })
	jar(m, 4.7, 4.9)
	m.made('timber', () =>
		beam(m, [4.6, 0.35, 2.2], [6.4, 0.25, 3.1], 0.05, C.log),
	)
}

/** A dugout brought stern-on to the yard, deep with stone. */
function canoe(m: Mesher, x: number, z: number, cargo: string, seed: number) {
	const hull = (len: number, w: number, y: number): P[] => [
		[x - len / 2, y, z],
		[x - len / 2 + 0.9, y, z - w / 2],
		[x + len / 2 - 0.9, y, z - w / 2],
		[x + len / 2, y, z],
		[x + len / 2 - 0.9, y, z + w / 2],
		[x - len / 2 + 0.9, y, z + w / 2],
	]
	m.made('timber', () => {
		m.loft(hull(5.6, 0.8, 0.05), hull(6.6, 1.35, 0.5), C.log, '#5b4027')
		for (const side of [-1, 1])
			m.box([x, 0.5, z + side * 0.64], [4.8, 0.1, 0.09], C.log)
	})
	for (let i = 0; i < 2; i++)
		heap(m, [x - 0.8 + i * 1.6, z], 0.55, 4, cargo, seed + i, 0.45)
}

/** A rough block on a sledge over log rollers, hauled up from the water by ropes. */
function sledge(m: Mesher, color: string) {
	m.made('timber', () => {
		for (let i = 0; i < 5; i++)
			beam(
				m,
				[-0.3, 0.13, 1.7 + i * 0.75],
				[1.9, 0.13, 1.7 + i * 0.75],
				0.12,
				C.log,
			)
		for (const x of [0.25, 1.35]) m.box([x, 0.25, 3.3], [0.2, 0.22, 2.5], C.log)
		for (const z of [2.4, 4.2]) m.box([0.8, 0.45, z], [1.5, 0.12, 0.2], C.log)
	})
	m.made('stucco', () =>
		m.frustum([0.8, 0.57, 3.3], [1.25, 1.9], [1.05, 1.6], 0.85, color),
	)
	m.made('thatch', () => {
		for (const x of [0.25, 1.35]) {
			beam(m, [x, 0.5, 2.1], [x - 0.2, 0.08, 0.3], 0.04, C.rope)
			beam(m, [x - 0.2, 0.08, 0.3], [x - 0.7, 0.08, -0.5], 0.04, C.rope)
		}
		beam(m, [0.2, 1.45, 3.3], [1.4, 1.45, 3.3], 0.04, C.rope)
		for (const x of [0.18, 1.42])
			beam(m, [x, 1.45, 3.3], [x, 0.4, 3.3], 0.04, C.rope)
		const coil = new TorusGeometry(0.34, 0.09, 3, 8)
		for (let i = 0; i < 1; i++)
			m.add(coil, [-0.9, 0.12 + i * 0.14, 2.2], C.rope, {
				turn: [Math.PI / 2, 0, 0],
			})
		coil.dispose()
	})
}

/** Earth lot, street wall with a gate wide enough for a sledge, and the canal edge. */
function lot(m: Mesher) {
	m.made('earth', () => m.box([0, 0, -1.05], [18, 0.03, 13.9], C.yard))
	m.box([0, 0, 6.95], [18, 0.02, 2.1], C.water)
	m.made('timber', () => {
		for (let i = 0; i < 6; i++)
			m.round([-8.6 + i * 3.44, 0, 5.82], 0.12, 0.1, 0.35, C.log, { sides: 3 })
		m.box([0, 0.08, 5.68], [18, 0.16, 0.14], C.log)
	})
	m.made('earth', () => {
		for (const [x, w] of [
			[-5.6, 6.8],
			[6.2, 5.6],
		] as const)
			m.box([x, 0, -7.8], [w, 1.05, 0.35], C.adobe)
		m.box([-8.85, 0, -4.4], [0.28, 0.9, 6.5], C.adobe)
		m.box([8.85, 0, -4.4], [0.28, 0.9, 6.5], C.adobe)
	})
	for (const [x, w] of [
		[-5.6, 6.8],
		[6.2, 5.6],
	] as const)
		m.box([x, 1.05, -7.8], [w + 0.04, 0.12, 0.4], C.lime)
}

type Yard = {
	work: (m: Mesher) => void
	/** Heaps landed at the back, west to east. */
	rubble: [string, string]
	cargo: string
	blocks: [string, string]
	seed: number
}

function yard(m: Mesher, { work, rubble, cargo, blocks, seed }: Yard) {
	lot(m)
	shade(m, seed)
	m.at(3.6, 0, -4.4, 0, () => work(m))
	stack(m, [-7.3, 0.2], [3, 2, 4], blocks[0])
	stack(m, [-4.7, 0.1], [3, 2, 3], blocks[1])
	slabs(m, [-4.3, 1.8], C.pink)
	heap(m, [-6.8, 4.1], 1.45, 10, rubble[0], seed + 1)
	heap(m, [-3.6, 4.3], 1.2, 7, rubble[1], seed + 2)
	heap(m, [3.4, 4.5], 0.9, 4, C.basalt, seed + 3)
	sledge(m, C.andesite)
	limeWorks(m)
	canoe(m, -4.4, 6.9, cargo, seed + 7)
}

export const stoneyard: HouseModel = {
	w: 18,
	d: 16,
	variants: [
		(m) =>
			yard(m, {
				work: sunStone,
				rubble: [C.red, C.black],
				cargo: C.red,
				blocks: [C.red, C.black],
				seed: 5,
			}),
		(m) =>
			yard(m, {
				work: serpent,
				rubble: [C.black, C.red],
				cargo: C.black,
				blocks: [C.andesite, C.red],
				seed: 23,
			}),
		(m) =>
			yard(m, {
				work: chacmool,
				rubble: [C.red, C.redDark],
				cargo: C.red,
				blocks: [C.pink, C.redDark],
				seed: 41,
			}),
	],
	plain(m) {
		m.made('earth', () => m.box([0, 0, 0], [18, 0.03, 16], C.yard))
		m.made('thatch', () =>
			m.box([-5.55, 2.45, -4.2], [6.4, 0.25, 5.8], PAINT.thatch),
		)
		m.made('stone', () => {
			m.box([3.6, 0, -4.4], [3, 1.3, 2.4], C.basalt)
			m.frustum([-6.8, 0, 4.1], [2.8, 2.6], [0.5, 0.5], 1.2, C.red)
			m.frustum([-3.6, 0, 4.3], [2.3, 2.2], [0.5, 0.5], 1, C.black)
		})
		m.box([6.5, 0, 2.2], [3.2, 0.3, 4.4], C.milk)
	},
	// Masons beside the piece and under the shade, porters between stock and sledge.
	zones: [
		{
			x: 3.6,
			z: -1.6,
			w: 3.6,
			d: 0.7,
			y: 0.04,
			people: 2,
			mix: { commoner: 100 },
			still: 0.85,
			facing: Math.PI / 2,
		},
		{
			x: -5.3,
			z: -3.9,
			w: 2.6,
			d: 2.4,
			y: 0.04,
			people: 2,
			mix: { commoner: 90, noble: 10 },
			still: 0.8,
		},
		{
			x: -1.3,
			z: 0.8,
			w: 2.4,
			d: 3,
			y: 0.04,
			people: 2,
			mix: { porter: 80, commoner: 20 },
			still: 0.25,
		},
	],
}
