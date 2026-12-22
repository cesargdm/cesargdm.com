import { LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	daub: '#a98a64',
	daubWet: '#8a6d4c',
	ground: '#8d7356',
	cane: '#b59c64',
	caneOld: '#8c7748',
	caneDark: '#6b5a38',
	straw: ['#a98a4f', '#977a45', '#b59a5c'],
	tule: ['#b0a066', '#9c8f5a', '#bcad72'],
	maguey: ['#8c8a63', '#9c8d5e', '#777a57'],
	clay: '#9a5b3c',
	soot: '#2a2420',
	ash: '#77706a',
	stone: '#8f877a',
	lava: '#57504a',
	leaf: '#5f6f3a',
	agave: '#6f8268',
	water: '#4a5540',
	maize: '#c9a13f',
	cloth: '#d8ccb0',
	red: '#96382a',
}

/** Both sides of a thin sheet. */
function sheet(m: Mesher, points: P[], color: string) {
	m.face(points, color)
	m.face([...points].reverse(), color)
}

/** A pole between two points, square in section. */
function pole(m: Mesher, a: P, b: P, r: number, color: string = PAINT.timber) {
	const flat = Math.hypot(b[0] - a[0], b[2] - a[2]) < r
	const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
	const sx = flat ? r : (-(b[2] - a[2]) / len) * r
	const sz = flat ? 0 : ((b[0] - a[0]) / len) * r
	const ring = ([x, y, z]: P): P[] =>
		flat
			? [
					[x - r, y, z - r],
					[x + r, y, z - r],
					[x + r, y, z + r],
					[x - r, y, z + r],
				]
			: [
					[x - sx, y - r, z - sz],
					[x + sx, y - r, z + sz],
					[x + sx, y + r, z + sz],
					[x - sx, y + r, z - sz],
				]
	m.made('timber', () => {
		if (flat) m.loft(ring(a), ring(b), color)
		else {
			const [p, q] = [ring(a), ring(b)]
			for (let i = 0; i < 4; i++) {
				const j = (i + 1) % 4
				m.face([p[j]!, p[i]!, q[i]!, q[j]!], color)
			}
		}
	})
}

/** A row of upright canes from (x0,z0) to (x1,z1), seen from both sides. */
function canes(
	m: Mesher,
	[x0, z0]: [number, number],
	[x1, z1]: [number, number],
	h: number,
	{ gap = 0.15, both = false, seed = 1 } = {},
) {
	const rnd = random(seed)
	const length = Math.hypot(x1 - x0, z1 - z0)
	const count = Math.round(length / gap)
	const ux = (x1 - x0) / length
	const uz = (z1 - z0) / length
	m.made('plant', () => {
		for (let i = 0; i < count; i++) {
			const a = (i * length) / count
			const b = a + length / count
			const off = (i % 2) * 0.03
			const top = h * (0.9 + rnd() * 0.16)
			const tone = rnd()
			const color = tone < 0.3 ? C.caneOld : tone < 0.4 ? C.caneDark : C.cane
			const at = (t: number, y: number): P => [
				x0 + ux * t - uz * off,
				y,
				z0 + uz * t + ux * off,
			]
			// Outward is to the right of the walk from the first end to the second.
			const quad = [
				at(b, 0),
				at(a, 0),
				at(a, top),
				at(b, top * (0.9 + rnd() * 0.14)),
			]
			if (both) sheet(m, quad, color)
			else m.face(quad, color)
		}
	})
	for (const y of [h * 0.3, h * 0.75])
		pole(
			m,
			[x0 - uz * 0.06, y, z0 + ux * 0.06],
			[x1 - uz * 0.06, y, z1 + ux * 0.06],
			0.025,
			C.caneOld,
		)
}

/** Overlapping courses of grass or leaf over a hipped roof; `ridge` 0 gives a point. */
function thatch(
	m: Mesher,
	[cx, cz]: [number, number],
	[w, d]: [number, number],
	[eave, top]: [number, number],
	ridge: number,
	colors: string[],
	seed: number,
	courses = 4,
) {
	const rnd = random(seed)
	const ring = (t: number, drop = 0, out = 0): P[] => {
		const hw = w / 2 + (ridge / 2 - w / 2) * t + out
		const hd = d / 2 + (0.08 - d / 2) * t + out
		const y = eave + (top - eave) * t - drop
		return [
			[cx - hw, y, cz - hd],
			[cx + hw, y, cz - hd],
			[cx + hw, y, cz + hd],
			[cx - hw, y, cz + hd],
		]
	}
	m.made('thatch', () => {
		for (let c = 0; c < courses; c++) {
			const low = ring(c / courses, c ? 0.07 : 0, c ? 0.09 : 0)
			const high = ring((c + 1) / courses)
			const color = colors[c % colors.length]!
			for (let i = 0; i < 4; i++) {
				const j = (i + 1) % 4
				m.face([low[j]!, low[i]!, high[i]!, high[j]!], color)
				// Ragged ends hanging from each course.
				const a = low[i]!
				const b = low[j]!
				const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.38)
				for (let k = 0; k < n; k++) {
					const at = (t: number): P => [
						a[0] + (b[0] - a[0]) * t,
						a[1] + 0.01,
						a[2] + (b[2] - a[2]) * t,
					]
					const tip = at((k + 0.3 + rnd() * 0.4) / n)
					// Down and out, so the tuft lies over the course below.
					const drop = 0.08 + rnd() * 0.14
					const run = (drop * (d / 2)) / (top - eave) + 0.03
					tip[0] += [0, run, 0, -run][i]!
					tip[1] -= drop
					tip[2] += [-run, 0, run, 0][i]!
					m.face([at((k + 1) / n), tip, at(k / n)], color)
				}
			}
		}
		// Underside, seen from the street.
		m.face(ring(0, 0.01), '#5a4930')
	})
	const ends: P[] = [
		[cx - ridge / 2 - 0.15, top + 0.03, cz],
		[cx + ridge / 2 + 0.15, top + 0.03, cz],
	]
	m.made('thatch', () => pole(m, ends[0]!, ends[1]!, 0.09, C.straw[1]))
}

/** Daubed wattle walls on a row of stones, open at the doorway in the north face. */
function walls(
	m: Mesher,
	[x0, x1]: [number, number],
	[z0, z1]: [number, number],
	h: number,
	door: number,
	kind: 'daub' | 'cane',
	seed: number,
) {
	const rnd = random(seed)
	const [a, b] = [door - 0.42, door + 0.42]
	const t = 0.16
	// Footing stones.
	m.made('stone', () => {
		for (const [from, to, z] of [
			[x0, a, z0],
			[b, x1, z0],
			[x0, x1, z1],
		] as const)
			m.box([(from + to) / 2, 0, z], [to - from + 0.1, 0.18, 0.28], C.stone)
		for (const x of [x0, x1])
			m.box([x, 0, (z0 + z1) / 2], [0.28, 0.19, z1 - z0], C.stone)
	})
	const core = kind === 'daub' ? C.daub : C.soot
	m.made('earth', () => {
		const zi = z0 + t / 2
		m.box([(x0 + a) / 2, 0.12, zi], [a - x0, h - 0.12, t], core)
		m.box([(b + x1) / 2, 0.12, zi], [x1 - b, h - 0.12, t], core)
		m.box([door, 1.62, zi], [b - a, h - 1.62, t], core)
		m.box([(x0 + x1) / 2, 0.12, z1 - t / 2], [x1 - x0, h - 0.12, t], core)
		for (const x of [x0 + t / 2, x1 - t / 2])
			m.box([x, 0.12, (z0 + z1) / 2], [t, h - 0.11, z1 - z0 - t * 2], core)
		// The dark room behind the doorway, and its floor.
		m.face(
			[
				[b + 0.25, 0.05, z0 + 0.75],
				[a - 0.25, 0.05, z0 + 0.75],
				[a - 0.25, 1.75, z0 + 0.75],
				[b + 0.25, 1.75, z0 + 0.75],
			],
			C.soot,
		)
		m.box([door, 0, z0 + 0.4], [b - a, 0.06, 0.8], C.daubWet)
	})
	if (kind === 'cane') {
		const corner: [number, number][] = [
			[x0, z0 - 0.04],
			[x1, z0 - 0.04],
			[x1 + 0.02, z1 + 0.04],
			[x0 - 0.02, z1 + 0.04],
		]
		const runs: [[number, number], [number, number]][] = [
			[corner[0]!, [a, z0 - 0.04]],
			[[b, z0 - 0.04], corner[1]!],
			[corner[1]!, corner[2]!],
			[corner[2]!, corner[3]!],
			[corner[3]!, corner[0]!],
		]
		runs.forEach(([from, to], i) => {
			canes(m, from, to, h, { seed: seed + i })
		})
	} else {
		// Patches where the mud has fallen and the wattle shows.
		const [from, to] = rnd() < 0.5 ? [x0 + 0.15, a - 0.5] : [b + 0.4, x1 - 0.1]
		const x = from + rnd() * Math.max(0, to - from - 0.6)
		m.face(
			[
				[x + 0.62, 0.3, z0 - 0.03],
				[x, 0.25, z0 - 0.03],
				[x + 0.12, 0.8, z0 - 0.03],
				[x + 0.45, 0.95, z0 - 0.03],
			],
			C.daubWet,
		)
		m.made('timber', () => {
			for (let i = 0; i < 4; i++)
				m.box(
					[x + 0.14 + i * 0.12, 0.3, z0 - 0.045],
					[0.035, 0.4 + (i % 2) * 0.15, 0.025],
					C.caneOld,
				)
		})
	}
	// Corner posts, door jambs and lintel, wall plate.
	for (const x of [x0, x1])
		for (const z of [z0, z1]) pole(m, [x, 0, z], [x, h + 0.12, z], 0.08)
	for (const x of [a, b])
		pole(m, [x, 0, z0 - 0.02], [x, 1.62, z0 - 0.02], 0.065)
	pole(m, [a - 0.18, 1.67, z0 - 0.03], [b + 0.18, 1.67, z0 - 0.03], 0.07)
	// Rolled mat over the door.
	m.made('plant', () =>
		pole(m, [a, 1.52, z0 - 0.11], [b, 1.52, z0 - 0.11], 0.07, C.cane),
	)
	for (const z of [z0 - 0.02, z1 + 0.02])
		pole(m, [x0 - 0.2, h, z], [x1 + 0.2, h, z], 0.06)
}

const profile = (points: [number, number][]) =>
	points.map(([r, y]) => new Vector2(r, y))
const JAR = profile([
	[0.001, 0],
	[0.6, 0.05],
	[1, 0.45],
	[0.85, 0.8],
	[0.5, 0.92],
	[0.65, 1.08],
])
const BIN = profile([
	[0.32, 0],
	[0.55, 0.4],
	[0.62, 0.85],
	[0.42, 1.3],
	[0.34, 1.42],
])

function jar(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	c = C.clay,
) {
	m.made('earth', () =>
		m.add(new LatheGeometry(JAR, 6), [x, y, z], c, {
			scale: [r, r * 1.6, r],
		}),
	)
}

/** Cuexcomatl: a mud-plastered maize jar raised on stones under a grass cap. */
function granary(m: Mesher, x: number, z: number, s = 1) {
	m.made('stone', () => {
		for (const [dx, dz] of [
			[-0.25, -0.2],
			[0.25, -0.2],
			[0, 0.26],
		] as const)
			m.box([x + dx * s, 0, z + dz * s], [0.24, 0.24, 0.24], C.stone)
	})
	m.made('earth', () =>
		m.add(new LatheGeometry(BIN, 7), [x, 0.22, z], C.daub, {
			scale: [s, s, s],
		}),
	)
	const y = 0.22 + 1.38 * s
	m.made('thatch', () => {
		m.round([x, y, z], 0.72 * s, 0.4 * s, 0.25 * s, C.straw[1]!, { sides: 7 })
		m.round([x, y + 0.23 * s, z], 0.48 * s, 0, 0.5 * s, C.straw[0]!, {
			sides: 7,
		})
	})
	m.box([x, 0.55, z - 0.6 * s], [0.22, 0.24, 0.04], C.soot)
}

/** Tenamaztli: three hearth stones, a clay comal on them, embers under it. */
function hearth(m: Mesher, x: number, z: number) {
	m.made('earth', () =>
		m.round([x, 0.03, z], 0.42, 0.34, 0.04, C.ash, { sides: 9 }),
	)
	m.made('stone', () => {
		for (const a of [0.5, 2.6, 4.7])
			m.box(
				[x + Math.cos(a) * 0.24, 0.05, z + Math.sin(a) * 0.24],
				[0.17, 0.2, 0.17],
				C.lava,
				{ angle: a },
			)
	})
	m.box([x, 0.07, z], [0.2, 0.04, 0.2], '#b4481f')
	m.made('earth', () =>
		m.round([x, 0.25, z], 0.36, 0.39, 0.05, C.clay, { sides: 10 }),
	)
}

/** Three-footed metate with its mano and a heap of dough. */
function metate(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		for (const [dx, dz, h] of [
			[-0.15, -0.2, 0.19],
			[0.15, -0.2, 0.19],
			[0, 0.22, 0.09],
		] as const)
			m.box([x + dx, 0, z + dz], [0.09, h, 0.09], C.lava)
		const ring = (y: number): P[] => [
			[x - 0.23, y + 0.19, z - 0.33],
			[x + 0.23, y + 0.19, z - 0.33],
			[x + 0.23, y + 0.07, z + 0.33],
			[x - 0.23, y + 0.07, z + 0.33],
		]
		m.loft(ring(0), ring(0.08), C.lava)
		m.box([x, 0.24, z - 0.1], [0.52, 0.07, 0.09], C.stone)
	})
	jar(m, x + 0.45, 0, z - 0.1, 0.17)
}

function turkey(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('plant', () => {
			m.add(new SphereGeometry(1, 6, 4), [0, 0.34, 0], '#3b332b', {
				scale: [0.26, 0.19, 0.18],
			})
			sheet(
				m,
				[
					[-0.22, 0.36, 0],
					[-0.4, 0.58, -0.2],
					[-0.44, 0.66, 0],
					[-0.4, 0.58, 0.2],
				],
				'#54402e',
			)
			pole(m, [0.18, 0.4, 0], [0.3, 0.62, 0], 0.04, '#4a3a30')
			m.box([0.33, 0.6, 0], [0.11, 0.09, 0.08], C.red)
			for (const side of [-1, 1])
				m.box([0, 0, side * 0.07], [0.04, 0.2, 0.04], '#7a5a48')
		})
	})
}

function maguey(m: Mesher, x: number, z: number, s: number, seed: number) {
	const rnd = random(seed)
	m.made('plant', () => {
		for (let i = 0; i < 6; i++) {
			const a = i * 2.4
			const out = (0.25 + (i / 6) * 0.45) * s
			const up = (1.05 - (i / 6) * 0.7 + rnd() * 0.1) * s
			const [cx, cz] = [Math.cos(a), Math.sin(a)]
			const tip: P = [x + cx * out, up, z + cz * out]
			const mid = (side: number): P => [
				x + cx * out * 0.45 - cz * side * s,
				up * 0.45,
				z + cz * out * 0.45 + cx * side * s,
			]
			sheet(m, [[x, 0, z], mid(0.12), tip], C.agave)
			sheet(m, [[x, 0, z], tip, mid(-0.12)], '#5f735c')
		}
	})
}

/** Ahuejote, the upright willow that holds a chinampa's edge. */
function ahuejote(m: Mesher, x: number, z: number, h: number) {
	pole(m, [x, 0, z], [x, h * 0.6, z], 0.07, '#5b4a36')
	m.made('plant', () => {
		for (const [dx, y, r] of [
			[0.08, 0.55, 0.3],
			[-0.09, 0.72, 0.27],
			[0.03, 0.88, 0.2],
		] as const)
			m.add(new SphereGeometry(1, 6, 4), [x + dx, h * y, z - dx], C.leaf, {
				scale: [r, h * 0.15, r],
			})
	})
}

/** Front fence stubs, sides and back of the house lot. */
function fence(m: Mesher, seed: number, h = 1.1) {
	const runs: [[number, number], [number, number]][] = [
		[
			[-4.42, -0.4],
			[-4.42, 2.9],
		],
		[
			[-4.42, 2.9],
			[4.42, 2.9],
		],
		[
			[4.42, 2.9],
			[4.42, -1.2],
		],
	]
	runs.forEach(([from, to], i) => {
		canes(m, from, to, h, { gap: 0.19, both: true, seed: seed + i })
	})
}

function yard(m: Mesher) {
	m.made('earth', () => m.box([0, 0, 0], [9, 0.03, 6], C.ground))
}

/** Chinampa farmer: daubed wattle house, seedbed, granary and turkeys. */
function farmer(m: Mesher) {
	yard(m)
	walls(m, [-3.65, 0.65], [-2.35, 0.3], 1.85, -1.3, 'daub', 3)
	thatch(m, [-1.5, -1.02], [5.3, 3.65], [1.8, 3.75], 2.2, C.straw, 5)
	granary(m, 3.5, 1.75)
	hearth(m, 2, 0.45)
	metate(m, 2.95, 0.3)
	jar(m, 1.15, 0, -0.15, 0.3)
	jar(m, 1.2, 0, 0.55, 0.22, '#7d4a33')
	// Turkey pen.
	canes(m, [-2.3, 1.2], [-2.3, 2.9], 0.65, { gap: 0.2, both: true, seed: 11 })
	canes(m, [-4.42, 1.2], [-2.3, 1.2], 0.65, { gap: 0.2, both: true, seed: 12 })
	turkey(m, -3.6, 1.9, 0.6)
	turkey(m, -2.95, 2.4, 3.6)
	// Chapín seedbed: cubes of lake mud with sprouts.
	m.made('earth', () => m.box([1.85, 0.03, 2.2], [1.7, 0.09, 1], '#3f3427'))
	m.made('plant', () => {
		for (let i = 0; i < 7; i++)
			for (let j = 0; j < 4; j++) {
				const x = 1.15 + i * 0.23
				const z = 1.86 + j * 0.23
				const y = 0.24 + ((i + j) % 3) * 0.04
				sheet(
					m,
					[
						[x - 0.08, 0.12, z - 0.05],
						[x + 0.08, 0.12, z + 0.05],
						[x, y, z],
					],
					'#6d8a3c',
				)
			}
	})
	// Huictli, the digging stick, leaning on the wall.
	pole(m, [0.95, 0.03, -1.3], [0.72, 1.6, -1.3], 0.03)
	m.box([0.98, 0.03, -1.3], [0.05, 0.35, 0.18], PAINT.timber)
	fence(m, 20)
	ahuejote(m, -4.05, -2.5, 3.6)
}

/** Lake fisher and reed gatherer: cane walls, tule roof, canoe, nets, mats. */
function fisher(m: Mesher) {
	yard(m)
	walls(m, [-3.7, 0.55], [-2.25, 0.25], 1.75, -1.9, 'cane', 31)
	thatch(m, [-1.57, -1], [5.15, 3.5], [1.72, 3.35], 3.4, C.tule, 33)
	// Dugout canoe drawn up in the yard.
	m.at(2.35, 0.03, 2.25, 0, () => {
		m.made('timber', () => {
			const hull = (y: number, w: number, l: number): P[] => [
				[-l, y, 0],
				[-l * 0.7, y, -w],
				[l * 0.7, y, -w],
				[l, y, 0],
				[l * 0.7, y, w],
				[-l * 0.7, y, w],
			]
			m.loft(hull(0, 0.22, 1.5), hull(0.34, 0.4, 1.85), PAINT.timber, '#3d2c1e')
		})
		pole(m, [-1.2, 0.38, -0.1], [1, 0.38, 0.15], 0.03, '#8a6a45')
	})
	// Net hung to dry between forked poles.
	const posts: [number, number][] = [
		[1.3, 0.35],
		[4.1, 0.75],
	]
	for (const [x, z] of posts) pole(m, [x, 0, z], [x, 1.75, z], 0.05)
	pole(m, [1.3, 1.7, 0.35], [4.1, 1.7, 0.75], 0.035)
	const along = (t: number, y: number): P => [
		1.3 + 2.8 * t,
		y,
		0.35 + 0.4 * t + (y - 1.7) * -0.12,
	]
	const cord = (a: P, b: P, dx: number, dy: number) =>
		sheet(
			m,
			[a, b, [b[0] + dx, b[1] + dy, b[2]], [a[0] + dx, a[1] + dy, a[2]]],
			'#c4b58e',
		)
	for (let i = 0; i <= 12; i++)
		cord(along(i / 12, 1.68), along(i / 12, 0.55), 0.018, 0)
	for (let j = 0; j < 5; j++)
		cord(along(0, 1.45 - j * 0.22), along(1, 1.45 - j * 0.22), 0, 0.018)
	// Stacked tule bundles and a mat with fish drying.
	m.made('plant', () => {
		for (const [z, y] of [
			[1.55, 0.16],
			[1.9, 0.16],
			[1.72, 0.44],
		] as const) {
			pole(m, [-4.2, y, z], [-2.45, y, z], 0.15, C.tule[2])
			pole(m, [-3.7, y, z], [-3.55, y, z], 0.165, C.caneOld)
		}
		m.box([3.4, 0.03, -0.7], [1.3, 0.04, 0.9], C.cane)
	})
	for (let i = 0; i < 10; i++) {
		const x = 2.95 + (i % 5) * 0.22
		const z = -0.9 + Math.floor(i / 5) * 0.4
		m.face(
			[
				[x, 0.08, z - 0.16],
				[x - 0.05, 0.08, z],
				[x, 0.08, z + 0.16],
				[x + 0.05, 0.08, z],
			],
			'#9ba09a',
		)
	}
	hearth(m, 1.5, -0.3)
	metate(m, -3.3, 0.85)
	jar(m, 1.05, 0, -2.45, 0.3)
	jar(m, -0.55, 0, -2.55, 0.2, '#7d4a33')
	jar(m, 0.95, 0, 0.55, 0.24)
	// Paddle leaning by the door.
	pole(m, [-2.75, 0.03, -2.65], [-2.75, 1.75, -2.38], 0.03)
	m.box([-2.75, 0.05, -2.66], [0.22, 0.45, 0.04], PAINT.timber)
	fence(m, 40, 0.95)
	ahuejote(m, 4, -2.5, 3.6)
}

/** The poorest: a small leaf-thatched room, a cooking shelter and magueys. */
function poorest(m: Mesher) {
	yard(m)
	walls(m, [-3.4, 0.2], [-2.2, 0.15], 1.65, -1.55, 'daub', 51)
	thatch(m, [-1.6, -1.02], [4.5, 3.3], [1.6, 3.5], 1.4, C.maguey, 53)
	// Cooking shelter on four forked posts, closed to the wind at the back.
	for (const x of [1.75, 3.95])
		for (const z of [-0.1, 1.65]) pole(m, [x, 0, z], [x, 1.65, z], 0.06)
	for (const z of [-0.1, 1.65]) pole(m, [1.55, 1.65, z], [4.15, 1.65, z], 0.05)
	thatch(m, [2.85, 0.77], [2.8, 2.3], [1.68, 2.45], 0.9, C.straw, 55, 2)
	canes(m, [1.75, 1.68], [3.95, 1.68], 1.2, { both: true, seed: 57 })
	hearth(m, 2.4, 0.9)
	metate(m, 3.3, 0.75)
	jar(m, 3.7, 0, 0.15, 0.24)
	jar(m, 1.95, 0, 1.35, 0.18, '#7d4a33')
	granary(m, -3.6, 1.55, 0.75)
	for (const [i, [x, z, s]] of (
		[
			[1.7, 2.3, 0.9],
			[2.85, 2.35, 1],
			[3.85, 2.3, 0.85],
			[-4, -2.2, 0.7],
		] as const
	).entries())
		maguey(m, x, z, s, 60 + i)
	// Backstrap loom from a post to the weaver's mat.
	pole(m, [-2.4, 0, 1], [-2.4, 1.5, 1], 0.06)
	sheet(
		m,
		[
			[-2.62, 1.3, 1.08],
			[-2.18, 1.3, 1.08],
			[-2.18, 0.35, 2],
			[-2.62, 0.35, 2],
		],
		C.cloth,
	)
	// Red weft already woven at the near end of the cloth.
	for (const [y, z] of [
		[0.5, 1.89],
		[0.78, 1.6],
	] as const)
		sheet(
			m,
			[
				[-2.62, y + 0.02, z + 0.02],
				[-2.18, y + 0.02, z + 0.02],
				[-2.18, y - 0.07, z + 0.11],
				[-2.62, y - 0.07, z + 0.11],
			],
			C.red,
		)
	for (const [y, z] of [
		[1.3, 1.08],
		[0.35, 2],
		[0.72, 1.64],
	] as const)
		pole(m, [-2.7, y, z], [-2.1, y, z], 0.025)
	m.made('plant', () => m.box([-2.4, 0.03, 2.35], [0.8, 0.04, 0.6], C.cane))
	// Firewood.
	for (let i = 0; i < 6; i++) {
		const y = 0.1 + Math.floor(i / 4) * 0.14
		const x = 0.55 + (i % 4) * 0.15 + Math.floor(i / 4) * 0.07
		pole(m, [x, y, -0.7], [x, y, 0.1], 0.065, i % 2 ? '#5d432c' : '#765638')
	}
	turkey(m, -3.4, 2.4, -0.4)
	fence(m, 70, 0.9)
}

export const hut: HouseModel = {
	w: 9,
	d: 6,
	variants: [farmer, fisher, poorest],
	plain(m) {
		yard(m)
		m.made('earth', () => m.box([-1.5, 0, -1.02], [4.2, 1.8, 2.6], C.daub))
		m.made('thatch', () =>
			m.frustum([-1.5, 1.75, -1.02], [5.2, 3.6], [2.2, 0.2], 1.9, C.straw[0]!),
		)
		m.made('plant', () => {
			m.box([0, 0, 2.9], [8.8, 1, 0.08], C.cane)
			for (const x of [-4.42, 4.42]) m.box([x, 0, 0.85], [0.08, 1, 4.1], C.cane)
		})
	},
	zones: [
		{
			x: 2.35,
			z: -1.95,
			w: 1.6,
			d: 1.4,
			y: 0.03,
			people: 2,
			mix: { commoner: 3, woman: 2 },
			still: 0.5,
			facing: Math.PI / 2,
		},
		{
			x: -0.55,
			z: 1.75,
			w: 2,
			d: 1.4,
			y: 0.03,
			people: 2,
			mix: { woman: 3, commoner: 1 },
			still: 0.7,
		},
	],
}
