import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const C = {
	stucco: '#e9e1d0',
	shade: '#d8cbb2',
	rose: '#d3b5a2',
	red: '#96382a',
	blue: '#3f7f93',
	green: '#4f7a5c',
	jade: '#5f9a7e',
	ochre: '#c08a3a',
	black: '#2a2522',
	white: '#f2ecdd',
	andesite: '#b98d85',
	stone: '#9a8d7d',
	tezontle: '#7a4a3e',
	gold: '#c9a043',
}

// Sizes: 40 steps to the top (Durán, Ritos XI).
const STEPS = 40
const RISE = 0.275
const TOP = STEPS * RISE
const TIERS = 4
const TIER = TOP / TIERS
const BATTER = 0.9
const INSET = 2
const CORNICE = 0.4
// Local frame faces -x; draw() turns it east. Front and back of the lowest tier.
const FRONT = -18.3
const BACK = 22.5
const HALF = 21.5
const EDGE = FRONT + (TIERS - 1) * INSET + BATTER
const FOOT = -22.5
const STAIR = 14

type P = [number, number, number]

/** A flat polygon on a wall face: `u` across, `v` up the slope, `lift` proud of it. */
type Plane = (u: number, v: number, lift: number) => P

function polygon(
	m: Mesher,
	on: Plane,
	points: [number, number][],
	lift: number,
	color: string,
) {
	m.face(
		points.map(([u, v]) => on(u, v, lift)),
		color,
	)
}

function circle(
	m: Mesher,
	on: Plane,
	[u, v]: [number, number],
	r: number,
	lift: number,
	color: string,
	sides = 12,
) {
	polygon(
		m,
		on,
		Array.from({ length: sides }, (_, i) => {
			const a = (i / sides) * Math.PI * 2
			return [u + Math.cos(a) * r, v + Math.sin(a) * r]
		}),
		lift,
		color,
	)
}

/** The sun-disc slab found set in the talud: red centre, rings, eagle feathers, four jades. */
function sunSlab(m: Mesher, on: Plane) {
	const half = 0.72
	const square: [number, number][] = [
		[-half, -half],
		[half, -half],
		[half, half],
		[-half, half],
	]
	m.made('stone', () => {
		polygon(m, on, square, 0.08, C.andesite)
		for (let i = 0; i < 4; i++) {
			const [a, b] = [square[i]!, square[(i + 1) % 4]!]
			m.face(
				[on(...a, 0), on(...b, 0), on(...b, 0.08), on(...a, 0.08)],
				C.stone,
			)
		}
	})
	// Feathers: white with a red tip, black between.
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2
		const at = (r: number, turn: number): [number, number] => [
			Math.cos(a + turn) * r,
			Math.sin(a + turn) * r,
		]
		polygon(
			m,
			on,
			[at(0.4, -0.24), at(0.66, -0.17), at(0.66, 0.17), at(0.4, 0.24)],
			0.12,
			i % 2 ? C.white : C.black,
		)
		if (i % 2)
			polygon(
				m,
				on,
				[at(0.55, -0.18), at(0.68, -0.12), at(0.68, 0.12), at(0.55, 0.18)],
				0.16,
				C.red,
			)
	}
	circle(m, on, [0, 0], 0.46, 0.2, C.red)
	circle(m, on, [0, 0], 0.37, 0.24, C.green)
	circle(m, on, [0, 0], 0.27, 0.28, C.white)
	circle(m, on, [0, 0], 0.17, 0.32, C.red)
	for (const u of [-1, 1])
		for (const v of [-1, 1]) {
			circle(m, on, [u * 0.55, v * 0.55], 0.14, 0.13, C.jade, 8)
			circle(m, on, [u * 0.55, v * 0.55], 0.055, 0.17, C.white, 6)
		}
}

function bodies(m: Mesher) {
	for (let i = 0; i < TIERS; i++) {
		const x0 = FRONT + i * INSET
		const x1 = BACK - i * INSET
		const half = HALF - i * INSET
		const y = i * TIER
		const cx = (x0 + x1) / 2
		const size = [x1 - x0, half * 2] as const
		const top = [size[0] - BATTER * 2, size[1] - BATTER * 2] as const
		m.frustum([cx, y, 0], size, top, TIER - CORNICE, C.stucco)
		m.box(
			[cx, y + TIER - CORNICE, 0],
			[top[0] + 0.5, 0.14, top[1] + 0.5],
			C.red,
		)
		m.box(
			[cx, y + TIER - CORNICE + 0.14, 0],
			[top[0] + 0.3, CORNICE - 0.14, top[1] + 0.3],
			C.shade,
			{ top: i === TIERS - 1 ? C.shade : C.rose },
		)
	}
	// The outer reinforcement recorded at the foot of the north talud.
	m.made('stone', () => {
		m.box(
			[(FRONT + BACK) / 2, 0, 0],
			[BACK - FRONT + 0.7, 0.35, HALF * 2 + 0.7],
			C.tezontle,
		)
	})
}

/** Slabs let into the slopes of the first body, where the excavation found them. */
function slabs(m: Mesher) {
	const height = TIER - CORNICE
	const length = Math.hypot(BATTER, height)
	const [sin, cos] = [BATTER / length, height / length]
	const cx = (FRONT + BACK) / 2
	const face = (x: number, z: number, angle: number) => {
		m.at(x, 0, z, angle, () => {
			sunSlab(m, (u, v, lift) => {
				const s = length / 2 + v
				return [u, s * cos + lift * sin, -s * sin + lift * cos]
			})
		})
	}
	for (const k of [-2, -1, 0, 1, 2]) {
		// Sides and back; the front only beside the stair.
		face(cx + k * 7.5, HALF, 0)
		face(cx + k * 7.5, -HALF, Math.PI)
		face(BACK, k * 7.5, Math.PI / 2)
	}
	for (const z of [12, 17])
		for (const side of [-1, 1]) face(FRONT, side * z, -Math.PI / 2)
}

/** Rain streaks, damp at the foot and patched lime, as on any stuccoed wall. */
function wear(m: Mesher) {
	const rand = random(7)
	const height = TIER - CORNICE
	for (let i = 0; i < TIERS; i++) {
		const x0 = FRONT + i * INSET
		const x1 = BACK - i * INSET
		const half = HALF - i * INSET
		const faces = [
			[(x0 + x1) / 2, half, 0, x1 - x0],
			[(x0 + x1) / 2, -half, Math.PI, x1 - x0],
			[x1, 0, Math.PI / 2, half * 2],
			[x0, 0, -Math.PI / 2, half * 2],
		] as const
		for (const [x, z, angle, width] of faces)
			m.at(x, i * TIER, z, angle, () => {
				const on = (u: number, y: number): P => [
					u,
					y,
					0.035 - (y / height) * BATTER,
				]
				const span = width - BATTER * 2 - 1
				for (let k = 0; k < width / 3; k++) {
					const u = (rand() - 0.5) * span
					const w = 0.3 + rand() * 0.9
					const y = height * (0.5 + rand() * 0.35)
					m.face(
						[
							on(u - w * 0.7, y),
							on(u + w * 0.6, y),
							on(u + w, height),
							on(u - w, height),
						],
						'#e3dac8',
					)
				}
				if (i === 0)
					for (let u = -span / 2; u < span / 2; u += 1.6)
						m.face(
							[
								on(u, 0.3),
								on(u + 1.6, 0.3),
								on(u + 1.6, 0.45 + rand() * 0.25),
								on(u, 0.45 + rand() * 0.25),
							],
							'#c4b49c',
						)
			})
	}
}

function stair(m: Mesher) {
	const rand = random(41)
	const run = (EDGE - FOOT) / STEPS
	for (let i = 0; i < STEPS; i++) {
		const x = FOOT + run * i
		m.box(
			[(x + EDGE + 0.8) / 2, i * RISE, 0],
			[EDGE + 0.8 - x, RISE, STAIR],
			i % 2 ? C.shade : C.stucco,
		)
	}
	// Offerings climbed this way: old stains down the middle.
	m.detail(() => {
		for (let i = 3; i < STEPS; i += 2)
			m.box(
				[FOOT + run * (i + 0.5), (i + 1) * RISE, (rand() - 0.5) * 1.6],
				[run * 0.7, 0.03, 0.3 + rand() * 0.9],
				'#c2a18b',
			)
	})
	// Balustrades: the slope, then the upright block Mexica stairs end in.
	const brk = 0.82
	const bx = FOOT + (EDGE - FOOT) * brk
	const by = TOP * brk
	for (const side of [-1, 1]) {
		const z = side * (STAIR / 2 + 0.7)
		const ring = (x: number, y: number): P[] => [
			[x, y, z - 0.7],
			[EDGE + 0.8, y, z - 0.7],
			[EDGE + 0.8, y, z + 0.7],
			[x, y, z + 0.7],
		]
		m.loft(ring(FOOT - 0.3, 0), ring(bx - 0.3, by + 0.35), C.stucco)
		m.box(
			[(bx + EDGE) / 2 + 0.2, by + 0.3, z],
			[EDGE - bx + 1.2, 0.2, 1.7],
			C.red,
		)
		m.box(
			[(bx + EDGE) / 2 + 0.2, by + 0.5, z],
			[EDGE - bx + 1, TOP - by, 1.4],
			C.stucco,
		)
		m.box(
			[(bx + EDGE) / 2 + 0.2, TOP + 0.5, z],
			[EDGE - bx + 1.3, 0.22, 1.7],
			C.red,
		)
		brazier(m, EDGE + 0.2, TOP + 0.72, z, 0.55)
		// A stone head at the foot of each balustrade.
		m.made('stone', () => {
			m.box([FOOT - 0.3 + 0.35, 0, z], [0.9, 0.9, 1.5], C.stone)
			m.box([FOOT - 0.3 + 0.2, 0.9, z], [0.55, 0.3, 1.3], C.stone)
			for (const e of [-0.35, 0.35])
				m.add(new SphereGeometry(0.17, 6, 4), [FOOT, 0.65, z + e], C.white)
		})
	}
}

/** Hourglass censer with burning coals. */
function brazier(m: Mesher, x: number, y: number, z: number, r: number) {
	const profile = [
		[0.75, 0],
		[0.5, 0.45],
		[0.55, 0.9],
		[1, 1.6],
		[0.85, 1.6],
		[0, 1.35],
	].map(([a, b]) => new Vector2(a! * r, b! * r))
	m.made('earth', () => {
		m.add(new LatheGeometry(profile, 10), [x, y, z], '#a8603f')
		m.add(
			new CylinderGeometry(r * 0.66, r * 0.66, r * 0.16, 10),
			[x, y + r * 0.9, z],
			C.white,
		)
	})
	m.add(new SphereGeometry(r * 0.6, 8, 4), [x, y + r * 1.45, z], C.black, {
		scale: [1, 0.35, 1],
	})
	m.detail(() => {
		for (let i = 0; i < 4; i++)
			m.add(
				new SphereGeometry(r * 0.12, 5, 3),
				[
					x + Math.cos(i * 1.8) * r * 0.3,
					y + r * 1.66,
					z + Math.sin(i * 1.8) * r * 0.3,
				],
				'#e0662a',
			)
	})
}

/** The round sacrificial stone on the patio, the 4-Movement sun on top, reached by four small stairs. */
function sunStone(m: Mesher, x: number) {
	m.at(x, TOP, 0, 0, () => {
		m.box([0, 0, 0], [4.6, 0.75, 4.6], C.stucco, { top: C.rose })
		m.box([0, 0.55, 0], [4.75, 0.12, 4.75], C.red)
		for (let side = 0; side < 4; side++)
			m.at(0, 0, 0, (side * Math.PI) / 2, () => {
				for (let i = 0; i < 2; i++)
					m.box(
						[0, 0, 2.3 + 0.28 * (1.5 - i)],
						[1.8, 0.25 * (i + 1), 0.28],
						C.shade,
					)
			})
		// Drum the size of the Stone of Tizoc: 2.65 m across, 0.94 m high.
		const r = 1.33
		m.made('stone', () => {
			m.round([0, 0.75, 0], r, r, 0.94, C.stone, { sides: 24 })
			for (const [y, h] of [
				[0.78, 0.1],
				[1.55, 0.1],
			])
				m.round([0, y!, 0], r + 0.05, r + 0.05, h!, C.red, { sides: 24 })
		})
		const on: Plane = (u, v, lift) => [u, 1.69 + lift, -v]
		circle(m, on, [0, 0], 1.2, 0.04, C.ochre, 24)
		circle(m, on, [0, 0], 0.95, 0.08, C.red, 24)
		circle(m, on, [0, 0], 0.82, 0.12, C.ochre, 24)
		for (let k = 0; k < 4; k++) {
			const a = Math.PI / 4 + (k * Math.PI) / 2
			const at = (r0: number, turn: number): [number, number] => [
				Math.cos(a + turn) * r0,
				Math.sin(a + turn) * r0,
			]
			polygon(
				m,
				on,
				[at(0.2, -0.7), at(0.78, -0.25), at(0.78, 0.25), at(0.2, 0.7)],
				0.16,
				C.red,
			)
		}
		circle(m, on, [0, 0], 0.3, 0.2, C.gold)
		circle(m, on, [0, 0], 0.12, 0.24, C.black, 8)
		m.detail(() => {
			m.made('stone', () => {
				// Carved pairs of conqueror and captive round the side.
				for (let i = 0; i < 22; i++) {
					const a = (i / 22) * Math.PI * 2
					m.at(Math.cos(a) * r, 0.95, Math.sin(a) * r, -a, () => {
						m.box([0, 0, 0], [0.1, 0.36, 0.17], C.shade)
						m.box([0, 0.38, 0], [0.11, 0.16, 0.24], i % 2 ? C.ochre : C.shade)
					})
				}
			})
		})
	})
}

/** The painted cloth of the sun that hung over the altar. */
function cloth(m: Mesher, x: number) {
	// Faces -x, out through the door.
	const on: Plane = (u, v, lift) => [x - lift, TOP + 2.7 + v, u]
	m.made('plant', () => {
		polygon(
			m,
			on,
			[
				[-1.9, -1.7],
				[1.9, -1.7],
				[1.9, 1.7],
				[-1.9, 1.7],
			],
			0.04,
			C.white,
		)
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * Math.PI * 2
			const at = (r: number, turn: number): [number, number] => [
				Math.cos(a + turn) * r,
				Math.sin(a + turn) * r,
			]
			polygon(
				m,
				on,
				[at(1.1, -0.16), at(i % 2 ? 1.4 : 1.62, 0), at(1.1, 0.16)],
				0.08,
				i % 2 ? C.red : C.gold,
			)
		}
		circle(m, on, [0, 0], 1.18, 0.12, C.gold, 20)
		circle(m, on, [0, 0], 0.95, 0.16, C.red, 20)
		// The butterfly-winged Movement sign.
		for (const s of [-1, 1])
			for (const t of [-1, 1])
				polygon(
					m,
					on,
					s * t > 0
						? [
								[0, 0],
								[s * 0.75, t * 0.2],
								[s * 0.6, t * 0.6],
								[s * 0.2, t * 0.72],
							]
						: [
								[0, 0],
								[s * 0.2, t * 0.72],
								[s * 0.6, t * 0.6],
								[s * 0.75, t * 0.2],
							],
					0.2,
					s > 0 ? C.blue : C.ochre,
				)
		circle(m, on, [0, 0], 0.26, 0.24, C.white)
		circle(m, on, [0, 0], 0.11, 0.28, C.black, 8)
	})
	m.made('timber', () => {
		m.box([x - 0.1, TOP + 4.42, 0], [0.14, 0.14, 4.2], PAINT.timber)
	})
}

/** The one room of the summit, its door toward the patio, under a tall painted roof. */
function house(m: Mesher) {
	const x0 = 4.5
	const x1 = 13.5
	const half = 8
	const cx = (x0 + x1) / 2
	const wall = 4.6
	const door = 5.4
	const thick = 0.9
	const y = TOP + 0.3
	m.box([cx, TOP, 0], [x1 - x0 + 1, 0.3, half * 2 + 1], C.shade)
	m.box([x1 - thick / 2, y, 0], [thick, wall, half * 2], C.stucco)
	for (const s of [-1, 1]) {
		m.box(
			[cx - thick / 2, y, s * (half - thick / 2)],
			[x1 - x0 - thick, wall, thick],
			C.stucco,
		)
		const jamb = half - thick - door / 2
		const z = s * (door / 2 + jamb / 2)
		m.box([x0 + thick / 2, y, z], [thick, wall, jamb], C.stucco)
		// Red dado, painted round the outside.
		m.box([x0 - 0.03, y, z], [0.1, 1.1, jamb], C.red)
		m.box([x1 + 0.03, y, s * (half / 2)], [0.1, 1.1, half], C.red)
		m.box([cx, y, s * (half + 0.03)], [x1 - x0, 1.1, 0.1], C.red)
		m.made('timber', () => {
			m.box(
				[x0 + thick / 2, y, s * (door / 2 - 0.14)],
				[thick + 0.14, 3.6, 0.3],
				PAINT.timber,
			)
		})
		// Rolled-back door hanging.
		m.made('plant', () => {
			m.box([x0 - 0.1, y + 0.5, s * (door / 2 + 0.2)], [0.16, 3.1, 0.55], C.red)
			m.box(
				[x0 - 0.14, y + 1.6, s * (door / 2 + 0.2)],
				[0.18, 0.3, 0.62],
				C.ochre,
			)
		})
		// Chalchihuites painted either side of the door and along the flanks.
		const face: Plane = (u, v, lift) => [x0 - lift, y + 2.6 + v, z + u]
		circle(m, face, [0, 0], 0.7, 0.04, C.jade, 16)
		circle(m, face, [0, 0], 0.46, 0.08, C.white, 16)
		circle(m, face, [0, 0], 0.24, 0.12, C.red)
		for (let i = 0; i < 3; i++) {
			const flank: Plane = (u, v, lift) => [
				cx + (i - 1) * 2.6 - s * u,
				y + 2.6 + v,
				s * (half + lift),
			]
			circle(m, flank, [0, 0], 0.6, 0.04, C.jade, 14)
			circle(m, flank, [0, 0], 0.4, 0.08, C.white, 14)
			circle(m, flank, [0, 0], 0.2, 0.12, C.red, 10)
		}
	}
	// Dark inside, so the room reads deep in sunlight.
	m.box([x1 - thick - 0.06, y, 0], [0.1, wall, half * 2 - thick * 2], '#4a352a')
	m.box(
		[cx, y, 0],
		[x1 - x0 - thick * 2, 0.04, half * 2 - thick * 2],
		'#6d5344',
	)
	m.box([x0 + thick / 2, y + 3.6, 0], [thick, wall - 3.6, door], C.stucco)
	m.made('timber', () => {
		m.box(
			[x0 + thick / 2, y + 3.6, 0],
			[thick + 0.16, 0.36, door + 0.8],
			PAINT.timber,
		)
		for (let z = -half + 1; z <= half - 1; z += 1.4)
			m.box([x0 - 0.1, y + wall - 0.34, z], [0.5, 0.24, 0.24], PAINT.timber)
	})
	// Altar under the cloth.
	m.box([x1 - thick - 0.7, y, 0], [1.2, 0.8, 3.4], C.stucco, { top: C.red })
	cloth(m, x1 - thick - 0.12)
	m.detail(() => {
		for (const s of [-1, 1]) {
			brazier(m, x1 - thick - 0.7, y + 0.8, s * 1.2, 0.3)
			// The captive's staff and shield were hung beside the image.
			const on: Plane = (u, v, lift) => [
				x1 - thick - 0.12 - lift,
				y + 2.3 + v,
				s * 2.8 + u,
			]
			circle(m, on, [0, 0], 0.55, 0.06, C.ochre)
			circle(m, on, [0, 0], 0.3, 0.1, C.red)
			m.box(
				[x1 - thick - 0.25, y + 0.9, s * 3.7],
				[0.08, 2.6, 0.08],
				PAINT.timber,
			)
		}
	})

	// Roof: cornice, battered crest painted with sun discs, almenas.
	const W = x1 - x0
	let h = y + wall
	const slab = (grow: number, height: number, color: string) => {
		m.box([cx, h, 0], [W + grow, height, half * 2 + grow], color)
		h += height
	}
	slab(0.6, 0.22, C.red)
	slab(0.4, 0.5, C.stucco)
	slab(0.8, 0.2, C.shade)
	const crest = 4.4
	const lean = 1
	m.frustum(
		[cx, h, 0],
		[W, half * 2],
		[W - lean * 2, half * 2 - lean * 2],
		crest,
		C.red,
	)
	const length = Math.hypot(lean, crest)
	const [sin, cos] = [lean / length, crest / length]
	const discs = (x: number, z: number, angle: number, count: number) => {
		m.at(x, h, z, angle, () => {
			const on: Plane = (u, v, lift) => {
				const s = length / 2 + v
				return [u, s * cos + lift * sin, -s * sin + lift * cos]
			}
			for (let i = 0; i < count; i++) {
				const u = (i - (count - 1) / 2) * 2.5
				circle(m, on, [u, 0], 0.9, 0.04, C.ochre, 16)
				circle(m, on, [u, 0], 0.66, 0.08, C.white, 16)
				circle(m, on, [u, 0], 0.46, 0.12, C.blue, 14)
				circle(m, on, [u, 0], 0.2, 0.16, C.red, 10)
			}
			for (const v of [-1.65, 1.65])
				polygon(
					m,
					on,
					[
						[-count * 1.2, v - 0.2],
						[count * 1.2, v - 0.2],
						[count * 1.2, v + 0.2],
						[-count * 1.2, v + 0.2],
					],
					0.04,
					C.white,
				)
		})
	}
	discs(x0, 0, -Math.PI / 2, 5)
	discs(x1, 0, Math.PI / 2, 5)
	discs(cx, half, 0, 3)
	discs(cx, -half, Math.PI, 3)
	h += crest
	slab(-lean * 2 + 0.7, 0.2, C.shade)
	slab(-lean * 2 + 0.4, 0.3, C.black)
	m.box(
		[cx, h, 0],
		[W - lean * 2 - 0.7, 0.05, half * 2 - lean * 2 - 0.7],
		C.shade,
	)
	// Ray-shaped almenas.
	const merlon = (x: number, z: number, along: boolean) => {
		m.at(x, h, z, along ? Math.PI / 2 : 0, () => {
			m.box([0, 0, 0], [0.8, 0.35, 0.4], C.stucco)
			m.frustum([0, 0.35, 0], [0.55, 0.35], [0.95, 0.35], 0.5, C.stucco)
			m.frustum([0, 0.85, 0], [0.95, 0.35], [0.1, 0.3], 0.65, C.red)
		})
	}
	const ex = W / 2 - lean - 0.1
	const ez = half - lean - 0.1
	for (let i = 0; i < 9; i++) {
		const z = (i / 8 - 0.5) * ez * 2
		merlon(cx - ex, z, true)
		merlon(cx + ex, z, true)
	}
	for (let i = 1; i < 4; i++) {
		const x = cx + (i / 4 - 0.5) * ex * 2
		merlon(x, -ez, false)
		merlon(x, ez, false)
	}
}

/** Stone standard bearer with a paper banner. */
function standard(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		m.box([x, TOP, z], [0.9, 0.35, 0.9], C.stone)
		m.box([x, TOP + 0.35, z], [0.45, 0.75, 0.6], C.stone)
		m.box([x, TOP + 1.1, z], [0.42, 0.42, 0.42], C.stone)
	})
	m.made('timber', () => {
		m.box([x - 0.3, TOP + 0.3, z], [0.12, 4.4, 0.12], PAINT.timber)
	})
	m.made('plant', () => {
		m.box([x - 0.3, TOP + 2.6, z + 0.5], [0.06, 1.8, 0.85], C.white)
		m.box([x - 0.3, TOP + 3.2, z + 0.5], [0.12, 0.45, 0.87], C.red)
		m.add(new SphereGeometry(0.34, 8, 5), [x - 0.3, TOP + 4.85, z], '#3f6b45', {
			scale: [0.5, 1.3, 1],
		})
	})
}

function patio(m: Mesher) {
	const half = HALF - (TIERS - 1) * INSET - BATTER
	const back = BACK - (TIERS - 1) * INSET - BATTER
	// Whitewashed floor (Durán's "patio encalado").
	m.box(
		[(EDGE + back) / 2, TOP, 0],
		[back - EDGE - 0.3, 0.03, half * 2 - 0.3],
		C.white,
	)
	const wall = (x: number, z: number, w: number, d: number) => {
		m.box([x, TOP, z], [w, 0.8, d], C.stucco)
		m.box([x, TOP + 0.8, z], [w + 0.12, 0.14, d + 0.12], C.red)
	}
	for (const s of [-1, 1]) {
		wall((EDGE + back) / 2, s * (half - 0.35), back - EDGE, 0.4)
		wall(
			EDGE + 0.35,
			s * (half + STAIR / 2 + 1.6) * 0.5,
			0.4,
			half - STAIR / 2 - 1.6,
		)
		standard(m, EDGE + 1.4, s * 5.2)
		brazier(m, 3, TOP + 0.02, s * 4.4, 0.8)
		// Stone spouts that drain the patio.
		m.made('stone', () => {
			for (const x of [-5, 9])
				m.box([x, TOP - 0.28, s * (half + 0.55)], [0.35, 0.22, 1], C.stone)
		})
	}
	wall(back - 0.35, 0, 0.4, half * 2 - 1.1)
	m.detail(() => {
		// Trodden patches in the lime floor.
		const rand = random(19)
		for (let i = 0; i < 40; i++) {
			const x = EDGE + 1.5 + rand() * (back - EDGE - 3)
			const z = (rand() - 0.5) * (half * 2 - 3)
			m.round([x, TOP, z], 0.3 + rand() * 0.9, 0.2, 0.065, '#e2d8c4', {
				sides: 7,
			})
		}
		// Upright drum and slit drum for the dawn-to-noon rite.
		m.made('timber', () => {
			m.round([2.4, TOP, -10], 0.42, 0.48, 0.5, PAINT.timber, { sides: 10 })
			m.round([2.4, TOP + 0.5, -10], 0.5, 0.45, 0.8, PAINT.timber, {
				sides: 10,
				top: '#c8a979',
			})
			m.box([2.4, TOP, -8], [0.5, 0.3, 1.2], PAINT.timber)
			m.add(
				new CylinderGeometry(0.22, 0.22, 1.1, 10),
				[2.4, TOP + 0.5, -8],
				'#7a5232',
				{
					turn: [Math.PI / 2, 0, 0],
				},
			)
		})
		// Firewood stacked for the censers.
		m.made('timber', () => {
			for (let row = 0; row < 3; row++)
				for (let i = 0; i < 6 - row; i++)
					m.add(
						new CylinderGeometry(0.13, 0.13, 1.4, 6),
						[2 + i * 0.28 + row * 0.14, TOP + 0.14 + row * 0.23, 12.6],
						PAINT.timber,
						{
							turn: [Math.PI / 2, 0, 0],
						},
					)
		})
	})
}

export const sunTemple: LandmarkModel = {
	draw(m) {
		m.at(0, 0, 0, Math.PI, () => {
			bodies(m)
			slabs(m)
			m.detail(() => wear(m))
			stair(m)
			patio(m)
			sunStone(m, -4.5)
			house(m)
		})
	},
	// The order of the Sun and its priests only: a few on the summit between censings.
	zones: [
		{
			x: 4,
			z: 8,
			w: 9,
			d: 6,
			y: TOP + 0.03,
			people: 7,
			mix: { warrior: 60, noble: 25, priest: 15 },
			still: 0.55,
			facing: 0,
		},
		{
			x: 1,
			z: -8,
			w: 8,
			d: 5,
			y: TOP + 0.03,
			people: 4,
			mix: { priest: 75, warrior: 25 },
			still: 0.5,
			facing: Math.PI / 2,
		},
		{
			x: 8.8,
			z: 0,
			w: 2,
			d: 6,
			y: TOP + 0.03,
			people: 2,
			mix: { priest: 1 },
			still: 0.8,
			facing: 0,
		},
	],
}
