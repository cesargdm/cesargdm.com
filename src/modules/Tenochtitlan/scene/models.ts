import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

import { random } from '@/lib/tenochtitlan/city'
import type { GroundKind } from '@/lib/tenochtitlan/world'

import { PAINT } from './kit'
import { Mesher } from './mesher'
import type { Surface } from './mesher'

export type Model = {
	geometry: BufferGeometry
	/** Same shape in far fewer triangles, for a distance. */
	plain: BufferGeometry
	/** Size it was drawn at; instances stretch it to their footprint. */
	w: number
	d: number
}

export function model(
	w: number,
	d: number,
	draw: (m: Mesher) => void,
	drawPlain = draw,
): Model {
	const [geometry, plain] = [draw, drawPlain].map((fill) => {
		const mesher = new Mesher()
		fill(mesher)
		return mesher.build()
	}) as [BufferGeometry, BufferGeometry]
	return { geometry, plain, w, d }
}

const unitBox = (draw: (m: Mesher) => void, plain?: (m: Mesher) => void) =>
	model(1, 1, draw, plain)

/** How far platforms reach below the surface of the lake. */
const FOOT = 3

const BEAMS = ['#7b705d', '#696050', '#857964']
const MUD = '#41382a'

/** Low crops, planted close enough to read as one bed. */
const BEDS: [row: number, x0: number, x1: number, h: number, color: string][] =
	[
		[0, -0.15, 0.2, 0.55, '#4c5c35'],
		[0, 0.23, 0.48, 0.4, '#8c7440'],
		[1, -0.48, -0.27, 0.3, '#687449'],
		[1, 0.14, 0.48, 0.5, '#67643a'],
		[2, -0.48, -0.06, 0.6, '#4c5c35'],
		[2, -0.04, 0.2, 0.75, '#654a48'],
		[3, -0.2, 0.3, 0.3, '#62714a'],
	]

/** Stands of tall crops: row, first plant, how many, and their two colours. */
const STANDS: [
	row: number,
	x: number,
	plants: number,
	colors: [string, string],
][] = [
	[0, -0.47, 4, ['#66713f', '#8d8552']],
	[1, -0.23, 4, ['#75804a', '#99905f']],
	[2, 0.24, 3, ['#5e6b3b', '#847f4c']],
	[3, -0.47, 3, ['#6d4a50', '#66603e']],
	[3, 0.34, 2, ['#66713f', '#8d8552']],
]

const rowAt = (row: number) => (row - 1.5) * 0.228

function quad(
	m: Mesher,
	x0: number,
	x1: number,
	z0: number,
	z1: number,
	y: number,
	color: string,
) {
	m.face(
		[
			[x0, y, z1],
			[x1, y, z1],
			[x1, y, z0],
			[x0, y, z0],
		],
		color,
	)
}

/** Two leaning faces over a crest; no ends, which are rarely seen. */
function tent(
	m: Mesher,
	x0: number,
	x1: number,
	z: number,
	[h0, h1]: [number, number],
	color: string,
) {
	const foot = 0.09
	m.face(
		[
			[x0, 0, z + foot],
			[x1, 0, z + foot],
			[x1, h1, z],
			[x0, h0, z],
		],
		color,
	)
	m.face(
		[
			[x1, 0, z - foot],
			[x0, 0, z - foot],
			[x0, h0, z],
			[x1, h1, z],
		],
		color,
	)
}

/** One tall plant: a leaf-shaped spike seen from either side of its row. */
function spike(
	m: Mesher,
	x: number,
	z: number,
	half: number,
	h: number,
	color: string,
) {
	const apex = [x, h, z] as const
	m.face([[x - half, 0, z + 0.05], [x + half, 0, z + 0.05], apex], color)
	m.face([[x + half, 0, z - 0.05], [x - half, 0, z - 0.05], apex], color)
}

function slab(surface: Surface, side: string, top: string) {
	return unitBox((m) => {
		m.made(surface, () => {
			m.box([0, -FOOT, 0], [1, FOOT, 1], side, { top })
		})
	})
}

export const GROUND_MODELS: Record<GroundKind, Model> = {
	street: slab('earth', PAINT.stone, '#c3b393'),
	causeway: slab('earth', PAINT.stone, '#c9baa0'),
	plaza: slab('stone', PAINT.stucco, '#e2d3b4'),
	lot: slab('earth', '#7d6749', '#94835a'),
	dike: slab('earth', PAINT.timber, '#a5957a'),
	bridge: unitBox(
		(m) => {
			m.made('timber', () => {
				m.box([0, -0.45, 0], [1, 0.37, 1], '#4d4335', { top: '#2c261e' })
				for (let i = 0; i < 9; i++) {
					const z = (i - 4) * 0.104
					quad(m, -0.49, 0.49, z - 0.047, z + 0.047, -0.02, BEAMS[i % 3]!)
				}
				for (const side of [-0.475, 0.475]) {
					m.box([0, -0.12, side], [1, 0.18, 0.05], '#5f5546')
					m.box([side, -0.12, 0], [0.05, 0.17, 0.9], '#655a49')
				}
			})
		},
		(m) => {
			m.made('timber', () => {
				m.box([0, -0.45, 0], [1, 0.45, 1], '#4d4335', { top: '#776b58' })
			})
		},
	),
	chinampa: unitBox(
		(m) => {
			m.made('plant', () => {
				m.box([0, -FOOT, 0], [1, FOOT, 1], MUD, { top: '#50442f' })
				// Wattle and reeds holding the bank at the waterline.
				for (const side of [-1, 1]) {
					const z = side * 0.504
					m.face(
						[
							[-0.5 * side, -0.55, z],
							[0.5 * side, -0.55, z],
							[0.5 * side, 0.22, z],
							[-0.5 * side, 0.22, z],
						],
						'#777052',
					)
				}
				for (const [i, [row, x0, x1, h, color]] of BEDS.entries())
					tent(
						m,
						x0,
						x1,
						rowAt(row),
						i % 2 ? [h, h * 0.6] : [h * 0.7, h],
						color,
					)
				const rand = random(1519)
				for (const [row, x, plants, colors] of STANDS)
					for (let i = 0; i < plants; i++)
						spike(
							m,
							x + i * 0.05 + rand() * 0.02,
							rowAt(row) + (rand() - 0.5) * 0.05,
							0.014 + rand() * 0.012,
							1 + rand() * 0.9,
							colors[i % 2]!,
						)
			})
		},
		(m) => {
			m.made('plant', () => {
				m.box([0, -FOOT, 0], [1, FOOT + 0.1, 1], MUD, { top: '#57553a' })
				quad(m, -0.47, 0.1, -0.36, -0.06, 0.4, '#6b7046')
				quad(m, -0.2, 0.47, 0.08, 0.38, 0.3, '#59653c')
			})
		},
	),
}

/** A crown seen as loose leaf masses with stray sprigs round them. */
type Crown = {
	seed: number
	/** Centre, radius and height of each clump, then how light it is (0-3). */
	clumps: [Vector3, number, number, number][]
	sprigs: number
	size: number
	tones: string[]
}

/** Triangles with rounded normals, so foliage shades as one soft mass. */
function leaves(m: Mesher, centre: Vector3, points: Vector3[], color: string) {
	const position = new Float32Array(points.length * 3)
	const normal = new Float32Array(points.length * 3)
	const out = new Vector3()
	for (const [i, point] of points.entries()) {
		point.toArray(position, i * 3)
		out.subVectors(point, centre).normalize()
		out.y += 0.45
		out.normalize().toArray(normal, i * 3)
	}
	const geometry = new BufferGeometry()
	geometry.setAttribute('position', new BufferAttribute(position, 3))
	geometry.setAttribute('normal', new BufferAttribute(normal, 3))
	m.add(geometry, [0, 0, 0], color)
}

/** An irregular lump of `sides * 2` triangles. */
function clump(
	m: Mesher,
	at: Vector3,
	r: number,
	h: number,
	color: string,
	rand: () => number,
	sides = 5,
) {
	const turn = rand() * 6.3
	const jitter = () => 0.7 + rand() * 0.6
	const ring = Array.from({ length: sides }, (_, i) => {
		const a = turn + (i / sides) * Math.PI * 2
		const reach = r * jitter()
		return new Vector3(
			at.x + Math.cos(a) * reach,
			at.y + (rand() - 0.5) * h * 0.5,
			at.z + Math.sin(a) * reach,
		)
	})
	const top = new Vector3(at.x, at.y + (h / 2) * jitter(), at.z)
	const foot = new Vector3(at.x, at.y - (h / 2) * jitter(), at.z)
	leaves(
		m,
		at,
		ring.flatMap((a, i) => {
			const b = ring[(i + 1) % sides]!
			return [a, top, b, b, foot, a]
		}),
		color,
	)
}

export function crown(m: Mesher, { seed, clumps, sprigs, size, tones }: Crown) {
	const rand = random(seed)
	for (const [at, r, h, tone] of clumps) clump(m, at, r, h, tones[tone]!, rand)
	for (let i = 0; i < sprigs; i++) {
		const [at, r, h, tone] = clumps[i % clumps.length]!
		const a = rand() * 6.3
		const out = new Vector3(Math.cos(a), rand() * 1.6 - 0.6, Math.sin(a))
		const root = new Vector3(out.x * r, (out.y * h) / 2, out.z * r)
			.multiplyScalar(0.8)
			.add(at)
		const side = new Vector3(-out.z, rand() - 0.5, out.x)
			.normalize()
			.multiplyScalar(size * 0.45)
		const tip = root.clone().addScaledVector(out, size * (0.6 + rand() * 0.7))
		tip.y += size * (rand() - 0.3)
		leaves(
			m,
			at,
			[root.clone().sub(side), tip, root.clone().add(side)],
			tones[Math.min(3, tone + (rand() < 0.4 ? 1 : 0))]!,
		)
	}
}

/** A trunk or limb from `a` to `b`. */
export function limb(
	m: Mesher,
	a: readonly [number, number, number],
	b: readonly [number, number, number],
	r0: number,
	r1: number,
	color: string,
	sides = 3,
) {
	const ring = (
		[x, y, z]: readonly [number, number, number],
		r: number,
	): [number, number, number][] =>
		Array.from({ length: sides }, (_, i) => {
			const angle = (i / sides) * Math.PI * 2
			return [x + Math.cos(angle) * r, y, z + Math.sin(angle) * r]
		})
	m.loft(ring(a, r0), ring(b, r1), color)
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

const WILLOW_BARK = '#77736a'
const WILLOW_TONES = ['#414c34', '#556140', '#6c764f', '#858d65']

/** Ahuejote, the slim willow that pins chinampa banks. */
export const WILLOW = model(
	1,
	1,
	(m) => {
		limb(m, [0, -0.3, 0], [0.05, 6, 0], 0.2, 0.08, WILLOW_BARK, 4)
		crown(m, {
			seed: 7,
			sprigs: 60,
			size: 0.45,
			tones: WILLOW_TONES,
			clumps: [
				[v(0.35, 3, 0.1), 0.65, 1.7, 0],
				[v(-0.45, 3.6, 0.3), 0.7, 1.9, 1],
				[v(0.15, 4.2, -0.5), 0.75, 2, 0],
				[v(0.55, 5, 0.25), 0.75, 2, 1],
				[v(-0.5, 5.3, -0.25), 0.8, 2.2, 1],
				[v(0, 5.6, 0.45), 0.75, 2, 2],
				[v(0.3, 6.5, -0.4), 0.8, 2.1, 2],
				[v(-0.4, 6.9, 0.2), 0.75, 2.1, 1],
				[v(0.4, 7.5, 0.25), 0.65, 1.9, 2],
				[v(-0.2, 8.1, -0.25), 0.7, 2, 2],
				[v(0.15, 8.8, 0.15), 0.6, 1.8, 3],
				[v(-0.15, 9.5, 0), 0.45, 1.6, 2],
				[v(0.05, 10.2, 0), 0.3, 1.5, 3],
				[v(0, 4.8, 0), 0.8, 2.6, 0],
				[v(0, 7.2, 0), 0.7, 2.4, 1],
			],
		})
	},
	(m) => {
		const rand = random(11)
		clump(m, v(0.1, 4.2, 0), 1.25, 4.2, WILLOW_TONES[1]!, rand, 4)
		clump(m, v(-0.1, 6.6, 0.1), 1.15, 4.6, WILLOW_TONES[2]!, rand, 4)
		clump(m, v(0.05, 8.9, -0.05), 0.7, 3.4, WILLOW_TONES[3]!, rand, 4)
	},
)

const TREE_BARK = '#62584a'
const TREE_TONES = ['#34462a', '#465a32', '#5c6d3b', '#73804a']

/** Broad crown for patios, gardens and the mainland. */
export const TREE = model(
	1,
	1,
	(m) => {
		limb(m, [0, -0.3, 0], [0, 2.2, 0], 0.3, 0.2, TREE_BARK, 4)
		limb(m, [0, 2, 0], [1.4, 3.9, 0.4], 0.17, 0.06, TREE_BARK)
		limb(m, [0, 2, 0], [-1.2, 3.8, 0.9], 0.16, 0.06, TREE_BARK)
		limb(m, [0, 2, 0], [-0.3, 4.4, -1.1], 0.16, 0.06, TREE_BARK)
		crown(m, {
			seed: 3,
			sprigs: 56,
			size: 0.55,
			tones: TREE_TONES,
			clumps: [
				[v(1.7, 3.5, 0.4), 1.15, 1.5, 0],
				[v(-1.5, 3.4, 0.9), 1.1, 1.5, 0],
				[v(-0.4, 3.6, -1.7), 1.15, 1.5, 1],
				[v(0.4, 3.3, 1.7), 1, 1.3, 1],
				[v(0, 3.9, 0), 1.4, 1.9, 0],
				[v(1.4, 4.5, -0.9), 1.1, 1.5, 1],
				[v(-1.6, 4.5, -0.4), 1.15, 1.6, 2],
				[v(0.1, 4.7, 1.3), 1.15, 1.5, 2],
				[v(1.1, 5.1, 0.7), 1, 1.5, 2],
				[v(-0.6, 5.4, 0.4), 1.2, 1.6, 3],
				[v(0.4, 5.5, -0.7), 1.1, 1.5, 2],
				[v(0.2, 6.1, 0.1), 0.9, 1.3, 3],
				[v(2.1, 4.2, 0.1), 0.7, 1, 2],
				[v(-2, 3.9, -0.8), 0.7, 1, 1],
			],
		})
	},
	(m) => {
		const rand = random(5)
		limb(m, [0, -0.3, 0], [0, 2.8, 0], 0.3, 0.2, TREE_BARK)
		clump(m, v(0.3, 3.9, 0.2), 2.8, 2.8, TREE_TONES[1]!, rand, 4)
		clump(m, v(-0.3, 5, -0.2), 2.1, 2.6, TREE_TONES[2]!, rand, 4)
	},
)
