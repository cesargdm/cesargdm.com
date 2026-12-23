import { BufferAttribute, BufferGeometry, MathUtils, Vector3 } from 'three'

import { random } from '../city'
import type { GroundKind } from '../world'

import { SMALL } from './device'
import type { Fire } from './fires'
import { PAINT } from './kit'
import { Mesher } from './mesher'
import type { Leaves, Surface, Tree } from './mesher'

export type Model = {
	geometry: BufferGeometry
	/** Same shape in far fewer triangles, for a distance. */
	plain: BufferGeometry
	/** Metres beyond which it is not worth drawing. */
	reach?: number
	fires: Fire[]
	trees: Tree[]
	/** Size it was drawn at; instances stretch it to their footprint. */
	w: number
	d: number
}

export function model(
	w: number,
	d: number,
	draw: (m: Mesher) => void,
	drawPlain = draw,
	reach?: number,
): Model {
	let fires: Fire[] = []
	let trees: Tree[] = []
	const [geometry, plain] = [draw, drawPlain].map((fill, far) => {
		const mesher = new Mesher(!far)
		fill(mesher)
		if (!far) ({ fires, trees } = mesher)
		return mesher.build(reach)
	}) as [BufferGeometry, BufferGeometry]
	return { geometry, plain, fires, trees, w, d, ...(reach && { reach }) }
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
		[0, -0.15, 0.2, 0.3, '#4c5c35'],
		[0, 0.23, 0.48, 0.22, '#6e6238'],
		[1, -0.48, -0.27, 0.18, '#59623d'],
		[1, 0.14, 0.48, 0.26, '#57562f'],
		[2, -0.48, -0.06, 0.3, '#4c5c35'],
		[2, -0.04, 0.2, 0.34, '#57443c'],
		[3, -0.2, 0.3, 0.2, '#535f3e'],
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

function slab(surface: Surface, side: string, top: string) {
	return unitBox((m) => {
		m.made(surface, () => {
			m.box([0, -FOOT, 0], [1, FOOT, 1], side, { top })
		})
	})
}

export const GROUND_MODELS: Record<GroundKind, Model> = {
	street: slab('mud', PAINT.stone, '#c3b393'),
	causeway: slab('mud', PAINT.stone, '#c9baa0'),
	plaza: slab('stone', PAINT.stucco, '#dfd3c6'),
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
						'#5f573f',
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

const up = v(0, 1, 0)

/** Sprays of leaves scattered over a round crown, facing every way. */
function canopy(
	m: Mesher,
	cell: Leaves,
	seed: number,
	/** Centre and radii of each mass of leaves, and how many sprays it takes. */
	masses: [centre: Vector3, r: number, h: number, sprays: number][],
	size: number,
	tones: string[],
	/** How far sprays stand up instead of lying on the crown. */
	upright: number,
) {
	const rand = random(seed)
	const heart = masses
		.reduce((sum, [centre]) => sum.add(centre), v(0, 0, 0))
		.divideScalar(masses.length)
	const reach = Math.max(
		...masses.map(
			([centre, r, h]) => centre.distanceTo(heart) + Math.max(r, h),
		),
	)
	for (const [centre, r, h, sprays] of masses)
		for (let i = 0; i < sprays; i++) {
			const y = 1 - (2 * (i + 0.5)) / sprays
			const a = i * 2.4 + rand()
			const ring = Math.sqrt(1 - y * y)
			const out = v(Math.cos(a) * ring, y, Math.sin(a) * ring)
			const at = v(out.x * r, out.y * h, out.z * r)
				.multiplyScalar(0.55 + rand() * 0.45)
				.add(centre)
			const rise = v(rand() - 0.5, rand() - 0.5, rand() - 0.5)
				.addScaledVector(up, upright * 2)
				.addScaledVector(out, 0.6)
				.normalize()
			const across = v(
				rand() - 0.5,
				(rand() - 0.5) * (1 - upright),
				rand() - 0.5,
			)
				.cross(rise)
				.normalize()
			const scale = size * (0.75 + rand() * 0.5)
			// Deep inside and low down, less of the sky is seen.
			const open =
				(at.distanceTo(heart) / reach) * 2 + (at.y - heart.y) / reach + 0.6
			m.card(
				cell,
				at.addScaledVector(rise, -scale / 2),
				across.multiplyScalar(scale),
				rise.multiplyScalar(scale),
				(corner) => {
					const normal = corner.clone().sub(heart).normalize()
					normal.y += 0.35
					return normal.normalize()
				},
				tones[
					MathUtils.clamp(Math.floor(open + rand() * 0.8), 0, tones.length - 1)
				]!,
			)
		}
}

const WILLOW_BARK = '#77736a'
const WILLOW_TONES = ['#3d3f35', '#56574a', '#6f6f5c', '#87856c']

const WILLOW_MASSES = [
	[v(0.1, 3.4, 0), 0.8, 1.5],
	[v(-0.1, 5.2, 0.1), 0.95, 1.6],
	[v(0.1, 7, -0.05), 0.85, 1.6],
	[v(0, 8.7, 0), 0.6, 1.5],
] as const

/** Ahuejote, the slim willow that pins chinampa banks. */
export const WILLOW = model(
	1,
	1,
	(m) => {
		m.made('timber', () => {
			limb(m, [0, -0.3, 0], [0.05, 8, 0], 0.2, 0.05, WILLOW_BARK, 5)
		})
		canopy(
			m,
			'willow',
			7,
			WILLOW_MASSES.map(([at, r, h], i) => [at, r, h, [16, 20, 18, 12][i]!]),
			1.7,
			WILLOW_TONES,
			0.9,
		)
	},
	(m) => {
		canopy(
			m,
			'willow',
			11,
			WILLOW_MASSES.map(([at, r, h]) => [at, r * 0.6, h * 0.7, 3]),
			3,
			WILLOW_TONES,
			1,
		)
	},
)

const TREE_BARK = '#62584a'
const TREE_TONES = ['#34362c', '#494b3d', '#5f604c', '#76755b']

const TREE_MASSES = [
	[v(1.5, 3.7, 0.5), 1.4, 1.1],
	[v(-1.4, 3.8, 0.9), 1.4, 1.2],
	[v(-0.4, 4, -1.5), 1.4, 1.2],
	[v(0.1, 5.2, 0.1), 1.7, 1.3],
] as const

/** Broad crown for patios, gardens and the mainland. */
export const TREE = model(
	1,
	1,
	(m) => {
		m.made('timber', () => {
			limb(m, [0, -0.3, 0], [0.1, 2.2, 0], 0.3, 0.2, TREE_BARK, 7)
			limb(m, [0.1, 2, 0], [1.6, 4.2, 0.5], 0.17, 0.05, TREE_BARK, 5)
			limb(m, [0.1, 2, 0], [-1.4, 4, 0.9], 0.16, 0.05, TREE_BARK, 5)
			limb(m, [0.1, 2, 0], [-0.4, 4.8, -1.3], 0.16, 0.05, TREE_BARK, 5)
		})
		canopy(
			m,
			'broad',
			3,
			TREE_MASSES.map(([at, r, h], i) => [at, r, h, i === 3 ? 36 : 26]),
			1.5,
			TREE_TONES,
			0.1,
		)
	},
	(m) => {
		m.made('timber', () => {
			limb(m, [0, -0.3, 0], [0, 3.2, 0], 0.3, 0.2, TREE_BARK)
		})
		canopy(
			m,
			'broad',
			5,
			TREE_MASSES.map(([at, r, h]) => [at, r * 0.8, h * 0.8, 5]),
			2.9,
			TREE_TONES,
			0.1,
		)
	},
)

const none = () => undefined

/** Mean colour of the walls, then of the roofs, by area. */
function shades(geometry: BufferGeometry) {
	const position = geometry.getAttribute('position')
	const normal = geometry.getAttribute('normal')
	const color = geometry.getAttribute('color')
	const sums = [
		[0, 0, 0, 0],
		[0, 0, 0, 0],
	]
	const [a, b, c] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)]
	for (let i = 0; i < position.count; i += 3) {
		a.fromBufferAttribute(position, i)
		b.fromBufferAttribute(position, i + 1).sub(a)
		c.fromBufferAttribute(position, i + 2).sub(a)
		const area = b.cross(c).length()
		const sum = sums[normal.getY(i) > 0.5 ? 1 : 0]!
		sum[0]! += color.getX(i) * area
		sum[1]! += color.getY(i) * area
		sum[2]! += color.getZ(i) * area
		sum[3]! += area
	}
	return sums.map(([r, g, blue, area]) =>
		[r!, g!, blue!].map((sum) => sum / (area! || 1)),
	)
}

/** Gives the plain shape the colours of the full one, so none change on nearing. */
export function matchShades({ geometry, plain }: Model) {
	const [full, bare] = [shades(geometry), shades(plain)]
	const normal = plain.getAttribute('normal')
	const color = plain.getAttribute('color')
	for (let i = 0; i < color.count; i++) {
		const side = normal.getY(i) > 0.5 ? 1 : 0
		for (const axis of [0, 1, 2]) {
			const share = full[side]![axis]! / (bare[side]![axis]! || 1)
			color.setComponent(
				i,
				axis,
				Math.min(
					1,
					color.getComponent(i, axis) * MathUtils.clamp(share, 0.5, 1.5),
				),
			)
		}
	}
}

/** Plants standing on the ground, each two pictures crossed. */
function stand(
	m: Mesher,
	cell: Leaves,
	seed: number,
	plants: number,
	[w, d]: readonly [number, number],
	[least, most]: readonly [number, number],
	tones: string[],
	rows?: number,
) {
	const rand = random(seed)
	for (let i = 0; i < plants; i++) {
		const z = rows
			? ((Math.floor(rand() * rows) + 0.5) / rows - 0.5) * d
			: (rand() - 0.5) * d
		const at = v((rand() - 0.5) * w, -0.05, z + (rand() - 0.5) * 0.3)
		const h = least + rand() * (most - least)
		const a = rand() * 3
		const color = tones[i % tones.length]!
		for (const turn of [a, a + 1.5])
			m.card(
				cell,
				at,
				v(Math.cos(turn) * h, 0, Math.sin(turn) * h),
				v(0, h, 0),
				() => up,
				color,
			)
	}
}

const CROP_TONES = ['#62645a', '#7a755f', '#6d7a55', '#7d5a52']

/** A length of chinampa in crop, over the beds its ground is drawn with. */
export const CROPS = model(
	11,
	7,
	(m) => {
		stand(
			m,
			'maize',
			1,
			13,
			[10, 6],
			[1.7, 2.5],
			['#6d6d58', '#8b8360', '#7a7a60'],
			4,
		)
		stand(m, 'reeds', 2, 20, [10, 6], [0.4, 0.9], CROP_TONES, 4)
	},
	none,
	SMALL ? 78 : 130,
)

/** Rough grass and weeds of a yard. */
export const WEEDS = model(
	1,
	1,
	(m) => {
		stand(
			m,
			'reeds',
			4,
			7,
			[6, 6],
			[0.35, 0.8],
			['#66655a', '#827862', '#6d6d5b'],
		)
	},
	none,
	SMALL ? 36 : 60,
)

/** Tules at the foot of a bank. */
export const REEDS = model(
	1,
	1,
	(m) => {
		stand(m, 'reeds', 9, 4, [2.6, 0.6], [1.1, 2], ['#5e6055', '#77735f'])
	},
	none,
	SMALL ? 66 : 110,
)
