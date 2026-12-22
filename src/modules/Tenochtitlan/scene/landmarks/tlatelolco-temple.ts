import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const C = {
	stucco: '#e9e1d0',
	lime: '#ddd2bb',
	worn: '#cbbc9e',
	tread: '#d9cdb3',
	grime: '#b3a48a',
	paving: '#c4b597',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	black: '#2b2522',
	soot: '#3b2b23',
	gore: '#4a211a',
	white: '#efe9da',
	stone: '#9d9282',
	clay: '#9a5f42',
	timber: '#6b4a2f',
	green: '#4f7a54',
	gold: '#c9a23f',
	hide: '#a8905c',
	fire: '#f08a2e',
}

/** Díaz counted 114 steps at Tlatelolco; 0.28 m each puts the platform at 31.9 m. */
const RISE = 0.28
const TREAD = 0.25
const BASE = 4 * RISE
const STEPS = 110
const TOP = BASE + STEPS * RISE
const FOOT = -33
/** Díaz: five open ledges, without parapets, so six bodies. */
const BODIES = 6
const BODY = (TOP - BASE) / BODIES
const BATTER = 1.1
const LEDGE = 1.1
const BACK = 36
const HALF = 33.4
/** Outer edge of the outer balustrades. */
const SPAN = 21
const TOP_HALF = HALF - BODIES * BATTER - (BODIES - 1) * LEDGE
const TOP_BACK = BACK - BODIES * BATTER - (BODIES - 1) * LEDGE

const stairX = (y: number) => FOOT + ((y - BASE) / RISE) * TREAD

type Point = [number, number, number]
type Rect = readonly [x0: number, x1: number, z0: number, z1: number]
const ring = ([x0, x1, z0, z1]: Rect, y: number): Point[] => [
	[x0, y, z0],
	[x1, y, z0],
	[x1, y, z1],
	[x0, y, z1],
]

function block(
	m: Mesher,
	low: Rect,
	high: Rect,
	y0: number,
	y1: number,
	color: string,
	top = color,
) {
	m.loft(ring(low, y0), ring(high, y1), color, top)
}

function slab(
	m: Mesher,
	r: Rect,
	y0: number,
	y1: number,
	color: string,
	top = color,
) {
	block(m, r, r, y0, y1, color, top)
}

/** A span mirrored to the south (s 1) or north (s -1) side. */
const side = (s: number, a: number, b: number) =>
	(s < 0 ? [-b, -a] : [a, b]) as [number, number]

/** One body of the platform: battered wall, mid-height moulding and cornice. */
function body(m: Mesher, i: number) {
	const y0 = BASE + i * BODY
	const y1 = y0 + BODY
	const inset = i * (BATTER + LEDGE)
	const back = BACK - inset
	// The core stays behind the stair slope; the flanks come forward of it.
	for (const s of [-1, 0, 1]) {
		const front = s ? stairX(y0) + 0.7 : stairX(y1) + 0.4
		const [z0, z1] = s
			? side(s, SPAN - 0.5, HALF - inset)
			: [-SPAN + 0.5, SPAN - 0.5]
		const shrink = (t: number): Rect => [
			front + (s ? BATTER * t : 0),
			back - BATTER * t,
			s < 0 ? z0 + BATTER * t : z0,
			s > 0 ? z1 - BATTER * t : z1,
		]
		// Lime coats of slightly different age.
		block(m, shrink(0), shrink(1), y0, y1, i % 2 ? C.lime : C.stucco, C.paving)
		for (const [t, tall, out, color] of [
			[0.56, 0.3, 0.22, C.worn],
			[(BODY - 0.55) / BODY, 0.32, 0.24, C.red],
			[(BODY - 0.23) / BODY, 0.26, 0.38, C.stucco],
			[0, 0.75, 0.1, C.red],
			[0.75 / BODY, 0.16, 0.12, C.black],
		] as const) {
			const [a, b, c, d] = shrink(t)
			slab(
				m,
				[s ? a - out : a, b + out, s < 0 ? c - out : c, s > 0 ? d + out : d],
				y0 + BODY * t,
				y0 + BODY * t + tall,
				color,
				color === C.worn || color === C.stucco ? C.paving : color,
			)
		}
	}
}

/** Spouts that drain each ledge, and the stains below them. */
function drains(m: Mesher) {
	const rnd = random(91)
	for (let i = 0; i < BODIES; i++) {
		const y0 = BASE + i * BODY
		const inset = i * (BATTER + LEDGE)
		const spout = y0 + BODY - 1.2
		for (let k = -2; k <= 2; k++) {
			const u = k * 7.5 + (rnd() - 0.5) * 2
			const long = 0.25 + rnd() * 0.75
			const w = 0.15 + rnd() * 0.45
			const t0 = 0.54
			const t1 = t0 * (1 - long)
			/** Face distance out from the axis, at height share t. */
			const out = (from: number, t: number) => from - inset - BATTER * t + 0.04
			// East face.
			m.face(
				[
					[out(BACK, t1), y0 + BODY * t1, u + w * 0.4],
					[out(BACK, t1), y0 + BODY * t1, u - w * 0.4],
					[out(BACK, t0), y0 + BODY * t0, u - w],
					[out(BACK, t0), y0 + BODY * t0, u + w],
				],
				C.grime,
			)
			const x = out(BACK, 0.75)
			slab(
				m,
				[x - 0.2, x + 0.55, u - 0.14, u + 0.14],
				spout,
				spout + 0.22,
				C.stone,
			)
			const cx = 9 + u * 0.8
			for (const s of [-1, 1]) {
				const z = (t: number) => s * out(HALF, t)
				m.face(
					[
						[cx - s * w * 0.4, y0 + BODY * t1, z(t1)],
						[cx + s * w * 0.4, y0 + BODY * t1, z(t1)],
						[cx + s * w, y0 + BODY * t0, z(t0)],
						[cx - s * w, y0 + BODY * t0, z(t0)],
					],
					C.grime,
				)
				slab(
					m,
					[cx - 0.14, cx + 0.14, z(0.75) - 0.4, z(0.75) + 0.4],
					spout,
					spout + 0.22,
					C.stone,
				)
			}
		}
	}
}

/** Two stairs, each between its own pair of balustrades. */
function stairs(m: Mesher) {
	const edge = stairX(TOP)
	const back = edge + 1.5
	// Closes the slot between the two inner balustrades, a little below them.
	for (const [x, xTop, y0, y1] of [
		[FOOT - 0.2, stairX(TOP - 5) - 0.2, BASE, TOP - 4.8],
		[stairX(TOP - 5) - 0.2, edge - 1.2, TOP - 4.8, TOP - 0.02],
	] as const)
		block(m, [x, back, -0.27, 0.27], [xTop, back, -0.27, 0.27], y0, y1, C.worn)
	for (const s of [-1, 1]) {
		const [z0, z1] = side(s, 1.7, SPAN - 1.5)
		block(
			m,
			[FOOT + TREAD, back, z0, z1],
			[edge + TREAD, back, z0, z1],
			BASE,
			TOP - 0.02,
			C.worn,
		)
		for (let i = 0; i < STEPS; i++) {
			const x = FOOT + i * TREAD
			slab(
				m,
				[x, x + TREAD + 0.12, z0, z1],
				BASE + i * RISE,
				BASE + (i + 1) * RISE,
				i % 2 ? C.worn : C.tread,
			)
		}
		// Balustrades: a sloping rail that turns steeper near the top, then a cube.
		for (const [a, b] of [
			[0.25, 1.7],
			[SPAN - 1.5, SPAN],
		] as const) {
			const [r0, r1] = side(s, a, b)
			const knee = TOP - 5
			const over = 0.55
			block(
				m,
				[FOOT - 0.6, back, r0, r1],
				[stairX(knee) - 0.6, back, r0, r1],
				BASE,
				knee + over,
				C.stucco,
			)
			block(
				m,
				[stairX(knee) - 0.6, back, r0, r1],
				[edge - 1.5, back, r0, r1],
				knee + over,
				TOP + 0.5,
				C.stucco,
			)
			slab(
				m,
				[edge - 1.8, edge + 0.4, r0 - 0.12, r1 + 0.12],
				TOP + 0.5,
				TOP + 0.85,
				C.red,
			)
			slab(
				m,
				[edge - 1.6, edge + 0.2, r0, r1],
				TOP + 0.85,
				TOP + 1.45,
				C.stucco,
			)
			serpent(m, FOOT - 0.9, (r0 + r1) / 2, s < 0 ? C.blue : C.ochre)
		}
	}
}

/** A tenoned serpent head at the foot of a balustrade, mouth to the west. */
function serpent(m: Mesher, x: number, z: number, color: string) {
	m.made('stone', () => {
		m.at(x, BASE, z, 0, () => {
			slab(m, [-1.55, 0.6, -0.7, 0.7], 0, 0.28, color)
			slab(m, [-1.3, 0.6, -0.5, 0.5], 0.28, 0.62, C.red)
			block(
				m,
				[-1.75, 0.6, -0.72, 0.72],
				[-1.45, 0.6, -0.55, 0.55],
				0.62,
				1.25,
				color,
			)
			slab(m, [-2.3, -1.3, -0.12, 0.12], 0.3, 0.36, C.red)
			for (const s of [-1, 1]) {
				slab(
					m,
					[-1.65, -1.5, s * 0.4 - 0.08, s * 0.4 + 0.08],
					0.28,
					0.66,
					C.white,
				)
				m.add(new SphereGeometry(0.17, 6, 4), [-1.2, 1.15, s * 0.58], C.white)
				m.add(new SphereGeometry(0.08, 5, 3), [-1.33, 1.16, s * 0.68], C.black)
				slab(
					m,
					[-1.4, -0.8, s * 0.45 - 0.2, s * 0.45 + 0.2],
					1.25,
					1.45,
					C.green,
				)
			}
		})
	})
}

function lathe(
	m: Mesher,
	at: Point,
	profile: [number, number][],
	color: string,
	sides = 12,
) {
	m.add(
		new LatheGeometry(
			profile.map(([r, y]) => new Vector2(r, y)),
			sides,
		),
		at,
		color,
	)
}

/** Hourglass copal brazier. */
function brazier(m: Mesher, x: number, y: number, z: number, size = 1) {
	m.made('earth', () => {
		lathe(
			m,
			[x, y, z],
			(
				[
					[0.55, 0],
					[0.3, 0.55],
					[0.34, 0.75],
					[0.66, 1.25],
					[0.54, 1.25],
					[0.3, 1.1],
					[0, 1.1],
				] as const
			).map(([r, h]) => [r * size, h * size]),
			C.clay,
		)
	})
	m.round(
		[x, y + 1.11 * size, z],
		0.44 * size,
		0.4 * size,
		0.08 * size,
		C.black,
		{
			sides: 8,
		},
	)
	m.detail(() => {
		for (const [dx, dz, h] of [
			[0, 0, 0.5],
			[0.18, 0.1, 0.32],
			[-0.15, -0.12, 0.36],
		] as const)
			m.round(
				[x + dx * size, y + 1.18 * size, z + dz * size],
				0.13 * size,
				0,
				h * size,
				C.fire,
				{ sides: 5 },
			)
	})
}

/** The great upright drum, headed with serpent skin. */
function drum(m: Mesher, x: number, y: number, z: number) {
	m.made('timber', () => {
		for (let i = 0; i < 3; i++) {
			const a = (i / 3) * Math.PI * 2
			m.box(
				[x + Math.cos(a) * 0.7, y, z + Math.sin(a) * 0.7],
				[0.42, 0.55, 0.42],
				C.timber,
				{ angle: -a },
			)
		}
		lathe(
			m,
			[x, y + 0.55, z],
			[
				[0, 0],
				[0.92, 0],
				[1.08, 0.8],
				[1, 1.7],
				[0.9, 2.1],
			],
			C.timber,
			16,
		)
		for (const h of [0.75, 2.3])
			m.round([x, y + h, z], 1.09, 1.09, 0.14, C.red, { sides: 16 })
	})
	m.round([x, y + 2.62, z], 0.96, 0.96, 0.14, C.hide, { sides: 16 })
	m.detail(() => {
		// Scales.
		for (let i = 0; i < 40; i++) {
			const a = i * 2.4
			const r = 0.86 * Math.sqrt((i + 0.5) / 40)
			m.round(
				[x + Math.cos(a) * r, y + 2.76, z + Math.sin(a) * r],
				0.11,
				0.07,
				0.035,
				i % 3 ? '#6f6a3c' : C.black,
				{ sides: 4 },
			)
		}
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * Math.PI * 2
			m.box(
				[x + Math.cos(a) * 0.99, y + 2.4, z + Math.sin(a) * 0.99],
				[0.1, 0.34, 0.12],
				C.hide,
				{ angle: -a },
			)
		}
	})
}

/** A bulky image on its altar, seen through the doorway. */
function idol(m: Mesher, x: number, y: number, z: number, skin: string) {
	m.made('stone', () => {
		slab(m, [x - 0.9, x + 0.9, z - 1.3, z + 1.3], y, y + 0.5, C.stucco)
		slab(m, [x - 0.98, x + 0.98, z - 1.38, z + 1.38], y + 0.5, y + 0.65, C.red)
		m.frustum([x, y + 0.65, z], [1.2, 1.9], [0.9, 1.4], 1.4, skin)
		m.box([x, y + 2.05, z], [1, 1.25, 1.25], skin)
		m.frustum([x, y + 3.3, z], [0.7, 1.5], [0.4, 2], 0.6, C.green)
	})
	for (const s of [-1, 1]) {
		m.box([x - 0.52, y + 2.75, z + s * 0.32], [0.12, 0.22, 0.28], C.white)
		m.box([x - 0.59, y + 2.79, z + s * 0.32], [0.06, 0.13, 0.13], C.black)
		m.box([x - 0.2, y + 0.9, z + s * 0.95], [0.5, 1.1, 0.34], skin)
		m.box([x - 0.56, y + 2.35, z + s * 0.68], [0.14, 0.4, 0.26], C.gold)
	}
	m.box([x - 0.53, y + 2.3, z], [0.1, 0.14, 0.6], C.gold)
	m.box([x - 0.56, y + 1.75, z], [0.12, 0.26, 1.25], C.gold)
}

const SILL = TOP + 0.84

/** A sanctuary with one real doorway and a tall painted roof comb. */
function sanctuary(m: Mesher, z: number, south: boolean) {
	const x0 = 7
	const x1 = 19.5
	const half = 7.6
	const door = 2.3
	const head = SILL + 4.2
	const accent = south ? C.red : C.blue
	m.at(0, 0, z, 0, () => {
		slab(
			m,
			[x0 - 0.8, x1 + 0.6, -half - 0.6, half + 0.6],
			TOP,
			SILL,
			C.stucco,
			C.paving,
		)
		for (let i = 0; i < 2; i++)
			slab(
				m,
				[x0 - 1.4 + i * 0.3, x0 - 0.8, -door - 0.8, door + 0.8],
				TOP + i * RISE,
				TOP + (i + 1) * RISE,
				C.worn,
			)
		// Walls, their inner faces dark with smoke and use.
		const wall = (r: Rect, inner: Rect) => {
			slab(m, r, SILL, head, C.stucco)
			slab(m, inner, SILL, head - 0.02, C.soot)
		}
		wall(
			[x1 - 0.9, x1, -half, half],
			[x1 - 0.96, x1 - 0.9, -half + 0.9, half - 0.9],
		)
		for (const s of [-1, 1]) {
			const at = (a: number, b: number) => side(s, a, b)
			wall(
				[x0, x1 - 0.9, ...at(half - 0.9, half)],
				[x0 + 0.9, x1 - 0.96, ...at(half - 0.96, half - 0.9)],
			)
			wall(
				[x0, x0 + 0.9, ...at(door, half - 0.9)],
				[x0 + 0.9, x0 + 0.96, ...at(door, half - 0.96)],
			)
			// Painted jamb, as Codex Mendoza colours the doorways.
			slab(
				m,
				[x0 - 0.14, x0 + 0.5, ...at(door - 0.06, door + 0.55)],
				SILL,
				SILL + 3.2,
				accent,
			)
			// Dado.
			slab(
				m,
				[x0 - 0.06, x0 + 0.02, ...at(door + 0.55, half + 0.06)],
				SILL,
				SILL + 1.1,
				accent,
			)
			slab(
				m,
				[x0, x1 + 0.06, ...at(half - 0.02, half + 0.06)],
				SILL,
				SILL + 1.1,
				accent,
			)
		}
		slab(m, [x1 - 0.02, x1 + 0.06, -half, half], SILL, SILL + 1.1, accent)
		slab(
			m,
			[x0 - 0.14, x0 + 0.9, -door - 0.55, door + 0.55],
			SILL + 3.2,
			SILL + 3.6,
			accent,
		)
		slab(m, [x0, x0 + 0.9, -door, door], SILL + 3.6, head, C.stucco)
		slab(
			m,
			[x0 + 0.96, x1 - 0.96, -half + 0.96, half - 0.96],
			SILL,
			SILL + 0.04,
			C.soot,
		)
		// Carved timber ceiling and lintel.
		m.made('timber', () => {
			for (let i = 0; i < 6; i++) {
				const x = x0 + 1.2 + i * 1.8
				slab(
					m,
					[x, x + 0.5, -half + 0.8, half - 0.8],
					head - 0.35,
					head - 0.02,
					C.timber,
				)
			}
			slab(
				m,
				[x0 - 0.22, x0 + 0.1, -door - 0.9, door + 0.9],
				SILL + 3.65,
				SILL + 4,
				C.timber,
			)
		})
		idol(m, x1 - 2.4, SILL, south ? 0.2 : -0.2, south ? C.ochre : C.blue)
		brazier(m, x0 + 3.4, SILL, -1.4, 0.8)
		brazier(m, x0 + 3.4, SILL, 1.4, 0.8)
		m.detail(() => {
			for (let i = 0; i < 12; i++) {
				const a = -door - 0.8 + i * 0.52
				slab(
					m,
					[x0 - 0.3, x0 - 0.2, a, a + 0.26],
					SILL + 3.73,
					SILL + 3.91,
					i % 2 ? C.ochre : C.white,
				)
			}
			// Knotted cloth hung over the door.
			for (let i = 0; i < 6; i++) {
				const a = -door + i * 0.767
				slab(
					m,
					[x0 + 0.52, x0 + 0.56, a, a + 0.73],
					SILL + 2.85 - (i % 2) * 0.2,
					SILL + 3.2,
					i % 2 ? C.white : accent,
				)
			}
		})
		roof(m, [x0, x1, -half, half], head, south)
	})
}

function roof(m: Mesher, [x0, x1, z0, z1]: Rect, y: number, south: boolean) {
	const accent = south ? C.red : C.blue
	const grow = (out: number): Rect => [x0 - out, x1 + out, z0 - out, z1 + out]
	slab(m, grow(0.35), y, y + 0.45, accent)
	slab(m, grow(0.6), y + 0.45, y + 0.75, C.stucco)
	// The comb: a battered upper storey.
	const low = [x0 + 0.7, x1 - 0.9, z0 + 0.5, z1 - 0.5] as const
	const high = [x0 + 1.9, x1 - 2.1, z0 + 1.3, z1 - 1.3] as const
	const base = y + 0.75
	const tall = 3.8
	const top = base + tall
	block(m, low, high, base, top, south ? C.black : C.white)
	const lerp = (i: 0 | 1 | 2 | 3, t: number) => low[i] + (high[i] - low[i]) * t
	/** A point on face f (0 west, 1 east, 2 north, 3 south), u from -1 to 1. */
	const on = (f: 0 | 1 | 2 | 3, u: number, t: number, out: number): Point => {
		const [a, b] = f < 2 ? ([2, 3] as const) : ([0, 1] as const)
		const half = (lerp(b, t) - lerp(a, t)) / 2
		const along = lerp(a, t) + half * (1 + u * (f === 0 || f === 3 ? 1 : -1))
		const line = lerp(f, t) + (f % 2 ? out : -out)
		const h = base + tall * t
		return f < 2 ? [line, h, along] : [along, h, line]
	}
	for (const f of [0, 1, 2, 3] as const) {
		const panel = (
			u0: number,
			u1: number,
			t0: number,
			t1: number,
			color: string,
			out = 0.05,
		) =>
			m.face(
				[
					on(f, u0, t0, out),
					on(f, u1, t0, out),
					on(f, u1, t1, out),
					on(f, u0, t1, out),
				],
				color,
			)
		panel(-0.99, 0.99, 0.02, 0.1, accent)
		panel(-0.99, 0.99, 0.9, 0.98, accent)
		const wide = f < 2 ? 9 : 7
		for (let i = 0; i < wide; i++) {
			const u = ((i + 0.5) / wide) * 1.9 - 0.95
			if (!south) {
				// Tlaloc: upright stripes.
				panel(u - 0.45 / wide, u + 0.45 / wide, 0.15, 0.85, C.blue)
				panel(u - 0.1 / wide, u + 0.1 / wide, 0.17, 0.83, C.black, 0.09)
				continue
			}
			// Huitzilopochtli: white discs on black.
			for (let row = 0; row < 3; row++)
				m.face(
					Array.from({ length: 8 }, (_, k) => {
						const a = (k / 8) * Math.PI * 2
						return on(
							f,
							u + (Math.cos(a) * 0.7) / wide,
							0.24 + row * 0.26 + Math.sin(a) * 0.095,
							0.08,
						)
					}),
					C.white,
				)
		}
	}
	slab(
		m,
		[high[0] - 0.4, high[1] + 0.4, high[2] - 0.4, high[3] + 0.4],
		top,
		top + 0.4,
		accent,
	)
	const cap = top + 0.4
	// Stepped merlons round the edge.
	const merlon = (x: number, z: number, along: 'x' | 'z') => {
		for (const [k, w] of [1, 0.66, 0.33].entries())
			m.box(
				[x, cap + k * 0.3, z],
				along === 'z' ? [0.35, 0.3, w] : [w, 0.3, 0.35],
				south ? C.red : C.white,
			)
	}
	for (let i = 0; i < 8; i++) {
		const z = high[2] + 0.3 + (i / 7) * (high[3] - high[2] - 0.6)
		merlon(high[0] - 0.1, z, 'z')
		merlon(high[1] + 0.1, z, 'z')
	}
	for (let i = 1; i < 6; i++) {
		const x = high[0] + (i / 6) * (high[1] - high[0])
		merlon(x, high[2] - 0.1, 'x')
		merlon(x, high[3] + 0.1, 'x')
	}
	// Central finial, the flared crest of the Codex Mendoza drawing.
	const cx = (x0 + x1) / 2
	m.made('earth', () => {
		lathe(
			m,
			[cx, cap, 0],
			[
				[0.7, 0],
				[0.35, 0.5],
				[0.45, 1],
				[1.1, 1.5],
				[0.85, 1.5],
				[0, 1.1],
			],
			C.red,
			10,
		)
	})
	m.round([cx, cap + 1.1, 0], 0.4, 0, 0.9, C.ochre, { sides: 6 })
}

/** A pole with a banner of bark paper. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	m.made('timber', () => {
		m.round([x, y, z], 0.09, 0.06, 6, C.timber, { sides: 6 })
	})
	slab(m, [x - 0.04, x + 0.04, z + 0.1, z + 1.1], y + 3.4, y + 5.6, C.white)
	for (let i = 0; i < 3; i++)
		slab(
			m,
			[x - 0.07, x + 0.07, z + 0.1, z + 1.1],
			y + 3.7 + i * 0.65,
			y + 3.9 + i * 0.65,
			color,
		)
	m.round([x, y + 6, z], 0.3, 0, 0.9, C.green, { sides: 7 })
}

function summit(m: Mesher) {
	for (const s of [-1, 1]) {
		sanctuary(m, s * 11.2, s > 0)
		// Sacrificial stone before each door, darkened.
		m.made('stone', () => {
			m.frustum([-2.6, TOP, s * 9.5], [1, 1.2], [0.6, 0.8], 0.95, C.stone, {
				top: C.gore,
			})
		})
		slab(
			m,
			[-3.5, -1.8, s * 9.5 - 0.9, s * 9.5 + 0.9],
			TOP,
			TOP + 0.03,
			'#7a5545',
		)
		brazier(m, 3.6, TOP, s * 3.4, 1.3)
		brazier(m, -3.6, TOP, s * 19.6, 1.1)
		standard(m, 4.6, TOP, s * 19.6, s > 0 ? C.red : C.blue)
		standard(m, 21, TOP, s * 19.6, C.ochre)
	}
	drum(m, 3.4, TOP, 0)
	// The coiled "dragon" Díaz saw beside the stones.
	m.made('stone', () => {
		for (let i = 0; i < 3; i++)
			m.round(
				[3.2, TOP + i * 0.34, -17.5],
				1.25 - i * 0.25,
				1.15 - i * 0.25,
				0.36,
				i % 2 ? C.ochre : C.green,
				{ sides: 12 },
			)
		m.box([2.9, TOP + 1, -17.5], [1.1, 0.6, 0.75], C.green)
		for (const s of [-1, 1])
			m.box([2.32, TOP + 1.3, -17.5 + s * 0.22], [0.08, 0.2, 0.2], C.white)
	})
	m.detail(() => {
		// Conch trumpets on a low bench.
		m.box([5, TOP, 2.6], [0.8, 0.4, 2], C.worn)
		for (let i = 0; i < 4; i++)
			m.add(
				new CylinderGeometry(0.02, 0.18, 0.6, 7),
				[5, TOP + 0.56, 1.9 + i * 0.45],
				C.white,
				{
					turn: [0, i * 0.7, Math.PI / 2],
				},
			)
	})
}

export const tlatelolcoTemple: LandmarkModel = {
	draw(m) {
		// Low plaza step: the first four of the 114.
		for (let i = 0; i < 4; i++)
			slab(
				m,
				[-37 + i * 0.3, 37, -34 + i * 0.1, 34 - i * 0.1],
				i * RISE,
				(i + 1) * RISE,
				i % 2 ? C.worn : C.stucco,
				i === 3 ? C.paving : C.stucco,
			)
		for (let i = 0; i < BODIES; i++) body(m, i)
		slab(
			m,
			[stairX(TOP) + 0.4, TOP_BACK, -TOP_HALF, TOP_HALF],
			TOP - 0.3,
			TOP,
			C.stucco,
			C.paving,
		)
		stairs(m)
		drains(m)
		summit(m)
		for (const s of [-1, 1]) {
			brazier(m, -34.4, BASE, s * 23.5, 1.4)
			standard(m, -34.4, BASE, s * 27, s > 0 ? C.red : C.blue)
		}
		m.detail(() => {
			// Stone nails set in the walls below each cornice, as at Tenayuca.
			m.made('stone', () => {
				const nail = new SphereGeometry(0.22, 6, 4)
				for (let i = 0; i < BODIES; i++) {
					const y = BASE + (i + 0.73) * BODY
					const inset = i * (BATTER + LEDGE) + BATTER * 0.73
					for (let z = -HALF + inset + 1.5; z < HALF - inset - 1; z += 3)
						m.add(nail, [BACK - inset + 0.1, y, z], C.stone)
					for (
						let x = stairX(BASE + i * BODY) + 3;
						x < BACK - inset - 1;
						x += 3
					)
						for (const s of [-1, 1])
							m.add(nail, [x, y, s * (HALF - inset + 0.1)], C.stone)
				}
				nail.dispose()
			})
			// Wear and dirt on the treads.
			const rnd = random(1473)
			for (let i = 0; i < 500; i++) {
				const step = Math.floor(rnd() * STEPS)
				const z = (rnd() < 0.5 ? -1 : 1) * (2.2 + rnd() * (SPAN - 5.4))
				const long = 0.4 + rnd() * 1.4
				const x = FOOT + step * TREAD
				const y = BASE + (step + 1) * RISE + 0.031
				m.face(
					[
						[x, y, z],
						[x, y, z + long],
						[x + TREAD, y, z + long],
						[x + TREAD, y, z],
					],
					C.grime,
				)
			}
		})
	},
	zones: [
		// Temple servants and passers-by at the foot; the summit was for priests.
		{
			x: -35,
			z: -11,
			w: 1.4,
			d: 15,
			y: BASE,
			people: 5,
			mix: { priest: 3, porter: 1, commoner: 1 },
			still: 0.5,
			facing: 0,
		},
		{
			x: -35,
			z: 11,
			w: 1.4,
			d: 15,
			y: BASE,
			people: 4,
			mix: { priest: 2, woman: 1, noble: 1 },
			still: 0.7,
			facing: 0,
		},
		{
			x: -0.6,
			z: 0,
			w: 3,
			d: 14,
			y: TOP,
			people: 6,
			mix: { priest: 1 },
			still: 0.7,
			facing: Math.PI,
		},
	],
}
