import { ConeGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Plan after López Luján, "The House of Eagles" (2019), figs. 2 and 4:
// an L with its notch, porticoes and two stairs to the south-west.
const WHITE = '#e9e1d0'
const SHADE = '#d6cab0'
const FLOOR = '#d3c6aa'
const ROOF = '#d9cdb2'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2b2421'
const EARTH = '#6c4c3a'
const SOIL = '#d2c3a6'
const DIM = '#2e211a'
const STONE = '#8d8173'
const CLAY = '#b98560'
const BONE = '#a8674a'
const POTTERY = '#cfc2a8'
const STRAW = '#a98a4f'
const TIMBER = '#5f4129'

/** Platform height, wall height above it, roof thickness. */
const P = 2.8
const H = 3.2
const R = 0.75
const TOP = P + H
const DOOR = 2.4
/** West face of the east wing and south face of the north wing. */
const NX = -3.4
const NZ = 1
/** Pillar lines and the faces of the wall behind them. */
const PZ = -0.9
const PX = -1.5
const BZ = -4.3
const BX = 1.9
const STAIR_X = -12.3
const STAIR_Z = 7.5
const COURT = { x: 17, z: 8, w: 8, d: 8 }
const SKY = 3.4

/** A box given by its edges. */
function block(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z0: number,
	z1: number,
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

/** A level rectangle seen from below, or from above when `up`. */
function sheet(
	m: Mesher,
	x0: number,
	x1: number,
	y: number,
	z0: number,
	z1: number,
	color: string,
	up = false,
) {
	const points: [number, number, number][] = [
		[x0, y, z0],
		[x1, y, z0],
		[x1, y, z1],
		[x0, y, z1],
	]
	m.face(up ? points.reverse() : points, color)
}

/** The battered L-shaped platform with a base course and a top moulding. */
function platform(m: Mesher) {
	const ring = (inset: number, y: number) =>
		(
			[
				[-26 + inset, -16 + inset],
				[26 - inset, -16 + inset],
				[26 - inset, 16 - inset],
				[NX + inset, 16 - inset],
				[NX + inset, NZ - inset],
				[-26 + inset, NZ - inset],
			] as const
		).map(([x, z]) => [x, y, z] as const)
	const band = (
		i0: number,
		y0: number,
		i1: number,
		y1: number,
		color: string,
	) => {
		const low = ring(i0, y0)
		const high = ring(i1, y1)
		low.forEach((point, i) => {
			const j = (i + 1) % low.length
			m.face([low[j]!, point, high[i]!, high[j]!], color)
		})
	}
	const lid = (inset: number, y: number, color: string) => {
		const x0 = -26 + inset
		const x1 = 26 - inset
		sheet(m, x0, x1, y, -16 + inset, NZ - inset, color, true)
		sheet(m, NX + inset, x1, y, NZ - inset, 16 - inset, color, true)
	}
	m.made('stone', () => {
		band(0.05, 0, 0.05, 0.3, STONE)
		lid(0.05, 0.3, STONE)
	})
	band(0.15, 0.3, 0.65, P - 0.35, WHITE)
	lid(0.5, P - 0.35, SHADE)
	band(0.5, P - 0.35, 0.5, P - 0.12, SHADE)
	band(0.5, P - 0.12, 0.6, P, WHITE)
	lid(0.6, P, FLOOR)
}

/** A stair climbing to -z from the platform face, between sloped alfardas. */
function stair(m: Mesher, eagles: boolean) {
	const steps = 10
	const rise = P / steps
	const tread = 0.3
	const width = 4.6
	const foot = -0.6 + steps * tread
	for (let i = 0; i < steps; i++)
		block(
			m,
			-width / 2,
			width / 2,
			i * rise,
			(i + 1) * rise,
			-0.62,
			foot - i * tread,
			i % 2 ? SHADE : WHITE,
		)
	for (const side of [-1, 1]) {
		const x0 = side * (width / 2) - (side < 0 ? 0.85 : 0)
		const x1 = x0 + 0.85
		const knee = 0.5
		m.loft(
			[
				[x0, 0, -0.72],
				[x1, 0, -0.72],
				[x1, 0, foot + 0.25],
				[x0, 0, foot + 0.25],
			],
			[
				[x0, P, -0.72],
				[x1, P, -0.72],
				[x1, P, knee],
				[x0, P, knee],
			],
			WHITE,
		)
		// The upright block Mexica balustrades end in.
		block(m, x0 - 0.04, x1 + 0.04, P - 0.25, P + 0.45, -0.75, knee + 0.1, WHITE)
		block(m, x0 - 0.1, x1 + 0.1, P + 0.45, P + 0.6, -0.8, knee + 0.16, RED)
		if (eagles) m.at((x0 + x1) / 2, 0, foot + 0.25, 0, () => eagleHead(m))
	}
}

/** Stone eagle head at the foot of the west stair, looking out. */
function eagleHead(m: Mesher) {
	const brown = '#6d4a33'
	const ball = new SphereGeometry(1, 10, 7)
	m.made('stone', () => {
		block(m, -0.48, 0.48, 0, 0.22, -0.35, 0.75, STONE)
		m.round([0, 0.22, 0.15], 0.44, 0.34, 0.4, brown, { sides: 10 })
		m.add(ball, [0, 0.8, 0.2], brown, { scale: [0.4, 0.38, 0.46] })
		// Upper mandible hooked down over the lower one.
		m.add(new ConeGeometry(0.24, 0.55, 6), [0, 0.8, 0.75], OCHRE, {
			turn: [Math.PI / 2 + 0.25, 0, 0],
			scale: [0.8, 1, 1],
		})
		m.add(new ConeGeometry(0.09, 0.22, 5), [0, 0.63, 0.98], OCHRE, {
			turn: [Math.PI, 0, 0],
		})
		block(m, -0.12, 0.12, 0.52, 0.64, 0.45, 0.82, OCHRE)
		for (const side of [-1, 1]) {
			m.add(ball, [side * 0.34, 0.9, 0.38], WHITE, {
				scale: [0.09, 0.11, 0.11],
			})
			m.add(ball, [side * 0.42, 0.9, 0.41], BLACK, {
				scale: [0.04, 0.055, 0.055],
			})
			block(m, side * 0.36 - 0.07, side * 0.36 + 0.07, 1, 1.07, 0.2, 0.55, RED)
		}
		for (let i = 0; i < 5; i++)
			m.add(
				new ConeGeometry(0.12, 0.42, 4),
				[(i - 2) * 0.13, 1.14 - Math.abs(i - 2) * 0.05, -0.08],
				i % 2 ? WHITE : brown,
				{ turn: [-1.05, 0, (2 - i) * 0.22] },
			)
	})
	ball.dispose()
}

/** White dado, the four-colour border, dark earth plaster above. */
const BANDS = [
	[0, 0.82, WHITE],
	[0.82, 0.92, BLACK],
	[0.92, 1.02, BLUE],
	[1.02, 1.12, RED],
	[1.12, 1.22, OCHRE],
	[1.22, H - 0.34, EARTH],
	// Stucco strips frame the edges of the earth plaster (ECN, note 81).
	[H - 0.34, H, WHITE],
] as const

function painted(m: Mesher, x0: number, x1: number, z0: number, z1: number) {
	for (const [y0, y1, color] of BANDS)
		block(m, x0, x1, P + y0, P + y1, z0, z1, color)
}

/**
 * A wall run facing +z, its face at z = 0: bench with a warrior procession
 * converging on `toward`.
 */
function bench(m: Mesher, from: number, to: number, toward: number) {
	block(m, from, to, P, P + 0.12, 0, 0.66, STONE)
	block(m, from, to, P + 0.12, P + 0.48, 0, 0.55, RED)
	m.loft(
		[
			[from, P + 0.48, 0],
			[to, P + 0.48, 0],
			[to, P + 0.48, 0.58],
			[from, P + 0.48, 0.58],
		],
		[
			[from, P + 0.66, 0],
			[to, P + 0.66, 0],
			[to, P + 0.66, 0.7],
			[from, P + 0.66, 0.7],
		],
		OCHRE,
		SHADE,
	)
	m.detail(() => {
		const rand = random(Math.round(from * 31 + to * 7) + 977)
		const count = Math.floor((to - from) / 0.46)
		const step = (to - from) / count
		const colors = [BLUE, OCHRE, WHITE, BLACK]
		for (let i = 0; i < count; i++) {
			const x = from + (i + 0.5) * step
			const way = Math.sign(toward - x) || 1
			const cloth = colors[Math.floor(rand() * 4)]!
			const crest = colors[Math.floor(rand() * 3)]!
			const part = (
				dx: number,
				y: number,
				w: number,
				h: number,
				color: string,
			) => m.box([x + way * dx, P + y, 0.565], [w, h, 0.04], color)
			part(-0.05, 0.13, 0.05, 0.1, OCHRE)
			part(0.07, 0.13, 0.05, 0.1, OCHRE)
			part(0, 0.22, 0.14, 0.13, cloth)
			part(0.02, 0.35, 0.09, 0.08, OCHRE)
			part(-0.04, 0.41, 0.19, 0.06, crest)
			part(-0.13, 0.25, 0.07, 0.17, crest)
			part(0.15, 0.16, 0.022, 0.3, WHITE)
			part(-0.08, 0.24, 0.1, 0.09, i % 2 ? WHITE : OCHRE)
			// The plumed serpents undulating along the cornice.
			for (let k = 0; k < 2; k++)
				m.box(
					[x + (k - 0.5) * step * 0.5, P + 0.52 + k * 0.05, 0.63 + k * 0.025],
					[step * 0.55, 0.055, 0.07],
					i % 5 === 4 ? RED : BLUE,
				)
		}
	})
}

/** Ceramic eagle warrior, 1.7 m, facing +z. */
function eagleWarrior(m: Mesher) {
	for (const side of [-1, 1]) {
		m.round([side * 0.16, 0, 0], 0.085, 0.1, 0.5, CLAY, { sides: 7 })
		m.round([side * 0.15, 0.5, 0], 0.11, 0.14, 0.35, CLAY, { sides: 7 })
		block(m, side * 0.16 - 0.08, side * 0.16 + 0.08, 0, 0.08, -0.05, 0.18, CLAY)
		// Talons worn below the knees.
		for (const dx of [-0.07, 0, 0.07])
			m.add(
				new ConeGeometry(0.03, 0.16, 4),
				[side * 0.16 + dx, 0.45, 0.13],
				OCHRE,
				{ turn: [2.3, 0, 0] },
			)
		// Wing arms, outstretched and lowered, feathers along the edge.
		const wing = (z: number) =>
			(
				[
					[0.24, 1.4],
					[0.24, 1.12],
					[0.74, 0.78],
					[0.78, 0.92],
				] as const
			).map(([x, y]) => [side * x, y, z] as const)
		// Mirroring a side flips the winding.
		m.face(side > 0 ? wing(0.02) : wing(0.02).reverse(), CLAY)
		m.face(side > 0 ? wing(-0.04).reverse() : wing(-0.04), CLAY)
		for (let i = 0; i < 6; i++)
			m.add(
				new ConeGeometry(0.055, 0.26, 4),
				[side * (0.29 + i * 0.09), 1.03 - i * 0.061, -0.01],
				i % 2 ? CLAY : WHITE,
				{ turn: [Math.PI, 0, side * 0.2], scale: [1, 1, 0.4] },
			)
		m.round([side * 0.77, 0.74, 0], 0.045, 0.055, 0.14, CLAY, { sides: 6 })
	}
	m.frustum([0, 0.82, 0], [0.42, 0.26], [0.34, 0.24], 0.22, CLAY)
	m.frustum([0, 1.05, 0], [0.36, 0.25], [0.56, 0.26], 0.36, CLAY)
	const ball = new SphereGeometry(1, 10, 7)
	m.add(ball, [0, 1.53, 0.09], '#9a6540', { scale: [0.095, 0.12, 0.08] })
	for (const side of [-1, 1])
		block(
			m,
			side * 0.04 - 0.02,
			side * 0.04 + 0.02,
			1.55,
			1.575,
			0.15,
			0.175,
			BLACK,
		)
	block(m, -0.035, 0.035, 1.47, 1.49, 0.14, 0.17, BLACK)
	// The eagle's head as a hood, its beak over the face.
	m.add(ball, [0, 1.62, -0.05], CLAY, { scale: [0.19, 0.18, 0.17] })
	m.add(new ConeGeometry(0.11, 0.3, 4), [0, 1.72, 0.14], OCHRE, {
		turn: [2.05, 0, 0],
	})
	for (const side of [-1, 1])
		block(
			m,
			side * 0.13 - 0.03,
			side * 0.13 + 0.03,
			1.66,
			1.72,
			0.06,
			0.12,
			BLACK,
		)
	// Lower mandible under the chin.
	block(m, -0.07, 0.07, 1.37, 1.42, 0.05, 0.17, OCHRE)
	ball.dispose()
}

/** Ceramic Mictlantecuhtli, 1.74 m: bare ribs, hanging liver, claws. */
function mictlan(m: Mesher) {
	const ball = new SphereGeometry(1, 10, 7)
	for (const side of [-1, 1]) {
		m.round([side * 0.14, 0, 0], 0.065, 0.075, 0.82, BONE, { sides: 7 })
		block(m, side * 0.14 - 0.08, side * 0.14 + 0.08, 0, 0.07, -0.05, 0.2, BONE)
		// Upper arm out, forearm forward, claws raised.
		block(
			m,
			side * 0.3 - 0.06,
			side * 0.3 + 0.06,
			1.05,
			1.34,
			-0.05,
			0.08,
			BONE,
		)
		block(m, side * 0.3 - 0.05, side * 0.3 + 0.05, 1.02, 1.12, 0, 0.42, BONE)
		for (const dx of [-0.05, 0, 0.05])
			m.add(
				new ConeGeometry(0.022, 0.15, 4),
				[side * 0.3 + dx, 1.15, 0.44],
				WHITE,
				{ turn: [0.7, 0, -dx * 4] },
			)
		// Ear ornaments and staring eyes.
		m.add(ball, [side * 0.16, 1.56, 0.02], WHITE, {
			scale: [0.035, 0.06, 0.035],
		})
		m.add(ball, [side * 0.055, 1.6, 0.14], WHITE, {
			scale: [0.038, 0.038, 0.03],
		})
		m.add(ball, [side * 0.055, 1.6, 0.17], BLACK, {
			scale: [0.018, 0.018, 0.012],
		})
	}
	block(m, -0.18, 0.18, 0.8, 0.95, -0.1, 0.1, WHITE)
	block(m, -0.05, 0.05, 0.95, 1.1, -0.06, 0.04, BONE)
	m.frustum([0, 1.08, 0], [0.3, 0.2], [0.46, 0.24], 0.32, BONE)
	for (let i = 0; i < 4; i++) {
		const half = 0.15 + i * 0.015
		block(m, -half, half, 1.11 + i * 0.07, 1.14 + i * 0.07, 0.11, 0.15, SHADE)
	}
	m.add(ball, [0, 0.99, 0.1], '#6e2a22', { scale: [0.09, 0.15, 0.05] })
	m.add(ball, [0, 1.56, 0.02], BONE, { scale: [0.14, 0.16, 0.14] })
	block(m, -0.07, 0.07, 1.46, 1.5, 0.1, 0.16, WHITE)
	m.add(ball, [0, 1.65, -0.03], DIM, { scale: [0.16, 0.11, 0.15] })
	ball.dispose()
}

/** Ceramic brazier with Tlaloc's face, facing +z. */
function brazier(m: Mesher) {
	const profile = [
		[0.27, 0],
		[0.28, 0.06],
		[0.19, 0.24],
		[0.25, 0.32],
		[0.29, 0.62],
		[0.34, 0.68],
		[0.27, 0.7],
	].map(([x, y]) => new Vector2(x, y))
	m.add(new LatheGeometry(profile, 12), [0, 0, 0], POTTERY)
	m.round([0, 0.66, 0], 0.26, 0.2, 0.03, DIM, { sides: 10 })
	for (const side of [-1, 1]) {
		m.round([side * 0.11, 0.45, 0.27], 0.075, 0.075, 0.09, BLUE, { sides: 8 })
		block(
			m,
			side * 0.11 - 0.03,
			side * 0.11 + 0.03,
			0.47,
			0.52,
			0.33,
			0.37,
			BLACK,
		)
		block(
			m,
			side * 0.36 - 0.07,
			side * 0.36 + 0.07,
			0.32,
			0.6,
			-0.03,
			0.03,
			POTTERY,
		)
	}
	block(m, -0.14, 0.14, 0.37, 0.41, 0.27, 0.34, BLUE)
	for (let i = 0; i < 4; i++)
		block(m, -0.12 + i * 0.065, -0.08 + i * 0.065, 0.3, 0.37, 0.27, 0.31, WHITE)
}

/** Everything that stands by a doorway in a wall facing +z at z = 0. */
function doorway(m: Mesher, figure: (m: Mesher) => void) {
	for (const side of [-1, 1]) {
		const x = side * 1.34
		// Skulls and crossed bones on black, recorded at the north door only.
		const skulls = figure === mictlan
		if (skulls) block(m, x - 0.14, x + 0.14, P + 0.66, P + 2.1, 0, 0.04, BLACK)
		m.detail(() => {
			for (let i = 0; i < (skulls ? 6 : 0); i++) {
				const y = P + 0.72 + i * 0.23
				block(m, x - 0.08, x + 0.08, y, y + 0.11, 0.04, 0.07, WHITE)
				if (i % 2 === 0)
					block(m, x - 0.03, x + 0.03, y + 0.03, y + 0.08, 0.07, 0.1, RED)
			}
			m.at(side * 1.9, P + 0.66, 0.4, 0, () => figure(m))
			m.at(side * 1.55, P, 1.15, 0, () => brazier(m))
		})
	}
	for (const side of [-1, 1])
		block(
			m,
			side * 1.19 - 0.01,
			side * 1.19 + 0.01,
			P + 0.66,
			P + DOOR + 0.16,
			0,
			0.06,
			WHITE,
		)
	m.made('timber', () =>
		block(m, -1.55, 1.55, P + DOOR, P + DOOR + 0.18, -0.1, 0.12, TIMBER),
	)
	// Grass ball of bloodied spines, where the processions meet.
	m.detail(() =>
		m.made('thatch', () => {
			m.round([0, P, 0.9], 0.3, 0.2, 0.26, STRAW, { sides: 9 })
			for (let i = 0; i < 7; i++) {
				const x = -0.16 + i * 0.05
				const z = 0.86 + (i % 3) * 0.04
				block(m, x, x + 0.015, P + 0.26, P + 0.46, z, z + 0.015, BONE)
			}
		}),
	)
	// A rolled mat hung above the opening.
	m.made('thatch', () =>
		block(m, -1.18, 1.18, P + DOOR - 0.26, P + DOOR, -0.1, 0.09, STRAW),
	)
}

/** The rooms behind the porticoes; only what a doorway or skylight shows. */
function rooms(m: Mesher) {
	// North wing, its doorway south.
	const l = STAIR_X - 1.2
	const r = STAIR_X + 1.2
	painted(m, -24, l, -5.2, BZ)
	painted(m, r, BX, -5.2, BZ)
	block(m, -24.8, -24, P, TOP, -5.2, PZ + 0.4, WHITE)
	block(m, -24.8, l, P, TOP, -14.8, -5.2, WHITE)
	block(m, r, BX, P, TOP, -14.8, -5.2, WHITE)
	block(m, l, r, P, TOP, -14.8, -8.6, WHITE)
	block(m, l, r, P, TOP, -8.6, -8.2, DIM)
	block(m, l, r, P + DOOR, TOP, -5.2, BZ, EARTH)
	sheet(m, l, r, P + DOOR, -8.2, BZ, TIMBER)
	block(m, STAIR_X - 0.9, STAIR_X + 0.9, P, P + 0.8, -8.2, -7.4, STONE)
	// East wing, its doorway west.
	const n = STAIR_Z - 1.2
	const s = STAIR_Z + 1.2
	painted(m, BX, 2.8, BZ, n)
	painted(m, BX, 2.8, s, 14.1)
	block(m, PX - 0.4, 2.8, P, TOP, 14.1, 14.8, WHITE)
	block(m, BX, 2.8, P + DOOR, TOP, n, s, EARTH)
	block(m, BX, 2.8, P, TOP, -14.8, BZ, WHITE)
	sheet(m, BX, 5.8, P + DOOR, n, s, TIMBER)
	block(m, 5.8, 6.2, P, P + DOOR, n, s, DIM)
	block(m, 5, 5.8, P, P + 0.8, n + 0.3, s - 0.3, STONE)
	const x0 = COURT.x - COURT.w / 2
	const x1 = COURT.x + COURT.w / 2
	const z0 = COURT.z - COURT.d / 2
	const z1 = COURT.z + COURT.d / 2
	block(m, 2.8, x0, P, TOP, -14.8, n, WHITE)
	block(m, 2.8, x0, P, TOP, s, 14.8, WHITE)
	block(m, 6.2, x0, P, TOP, n, s, WHITE)
	block(m, x0, 24.8, P, TOP, -14.8, z0, WHITE)
	block(m, x0, 24.8, P, TOP, z1, 14.8, WHITE)
	block(m, x1, 24.8, P, TOP, z0, z1, WHITE)
	// The small court: basin, four pillars, benches and braziers.
	painted(m, x0, x0 + 0.05, z0, z1)
	painted(m, x1 - 0.05, x1, z0, z1)
	painted(m, x0, x1, z0, z0 + 0.05)
	painted(m, x0, x1, z1 - 0.05, z1)
	const { x, z } = COURT
	block(m, x - 1.3, x + 1.3, P, P + 0.05, z - 1.3, z + 1.3, '#6d6a5c')
	for (const dx of [-1.85, 1.85])
		for (const dz of [-1.85, 1.85])
			painted(m, x + dx - 0.3, x + dx + 0.3, z + dz - 0.3, z + dz + 0.3)
	m.at(x, 0, z0 + 0.05, 0, () => bench(m, -3.9, 3.9, 0))
	m.at(x, 0, z1 - 0.05, Math.PI, () => bench(m, -3.9, 3.9, 0))
	m.detail(() => {
		for (const dx of [-0.8, 0.8]) m.at(x + dx, P, z0 + 1.2, 0, () => brazier(m))
	})
}

function portico(m: Mesher) {
	const pillar = (x: number, z: number) => {
		for (const [y0, y1, color] of BANDS)
			block(
				m,
				x - 0.33,
				x + 0.33,
				P + y0,
				P + Math.min(y1, H - 0.3),
				z - 0.33,
				z + 0.33,
				color,
			)
		for (const dx of [-0.31, 0.31])
			for (const dz of [-0.31, 0.31])
				block(
					m,
					x + dx - 0.05,
					x + dx + 0.05,
					P + 1.22,
					TOP - 0.34,
					z + dz - 0.05,
					z + dz + 0.05,
					WHITE,
				)
		block(m, x - 0.4, x + 0.4, P, P + 0.16, z - 0.4, z + 0.4, STONE)
		m.made('timber', () =>
			block(
				m,
				x - 0.5,
				x + 0.5,
				TOP - 0.3,
				TOP - 0.18,
				z - 0.5,
				z + 0.5,
				TIMBER,
			),
		)
	}
	for (let i = 0; i < 10; i++) pillar(PX - i * 2.4, PZ)
	for (let i = 1; i < 7; i++) pillar(PX, PZ + i * 2.4)
	m.made('timber', () => {
		block(m, -24, PX + 0.3, TOP - 0.18, TOP, PZ - 0.3, PZ + 0.3, TIMBER)
		block(m, PX - 0.3, PX + 0.3, TOP - 0.18, TOP, PZ + 0.3, 14.1, TIMBER)
		// Roof beams from the lintel to the back wall.
		for (let x = -23.4; x < PX; x += 1.2)
			block(m, x - 0.11, x + 0.11, TOP - 0.16, TOP + 0.02, BZ, PZ - 0.3, TIMBER)
		for (let z = BZ + 1; z < 14; z += 1.2)
			block(m, PX + 0.3, BX, TOP - 0.16, TOP + 0.02, z - 0.11, z + 0.11, TIMBER)
	})
	sheet(m, -24.8, BX, TOP, BZ, PZ + 0.4, '#8a6a4c')
	sheet(m, PX - 0.4, BX, TOP, PZ + 0.4, 14.8, '#8a6a4c')

	// Back walls: benches either side of each door, figures at the jambs.
	m.at(0, 0, BZ, 0, () => {
		bench(m, -24, STAIR_X - 1.2, STAIR_X)
		bench(m, STAIR_X + 1.2, BX - 0.7, STAIR_X)
	})
	// Turned to face west: local x runs south.
	m.at(BX, 0, 0, -Math.PI / 2, () => {
		bench(m, BZ, STAIR_Z - 1.2, STAIR_Z)
		bench(m, STAIR_Z + 1.2, 14.1, STAIR_Z)
	})
	m.at(STAIR_X, 0, BZ, 0, () => doorway(m, mictlan))
	m.at(BX, 0, STAIR_Z, -Math.PI / 2, () => doorway(m, eagleWarrior))
}

/** Flat roof with its painted cornice, parapet, merlons and skylight. */
function roof(m: Mesher) {
	const sx0 = COURT.x - SKY / 2
	const sx1 = COURT.x + SKY / 2
	const sz0 = COURT.z - SKY / 2
	const sz1 = COURT.z + SKY / 2
	for (const [x0, x1, z0, z1] of [
		[-24.8, PX + 0.4, -14.8, PZ + 0.4],
		[PX + 0.4, 24.8, -14.8, sz0],
		[PX - 0.4, PX + 0.4, PZ + 0.4, sz0],
		[PX - 0.4, sx0, sz0, sz1],
		[sx1, 24.8, sz0, sz1],
		[PX - 0.4, 24.8, sz1, 14.8],
	] as const)
		block(m, x0, x1, TOP + 0.02, TOP + R, z0, z1, ROOF)
	for (const [x0, x1, z0, z1] of [
		[sx0 - 0.3, sx1 + 0.3, sz0 - 0.3, sz0],
		[sx0 - 0.3, sx1 + 0.3, sz1, sz1 + 0.3],
		[sx0 - 0.3, sx0, sz0, sz1],
		[sx1, sx1 + 0.3, sz0, sz1],
	] as const)
		block(m, x0, x1, TOP + R, TOP + R + 0.3, z0, z1, RED, SHADE)

	// Edge of the roof, clockwise on the map.
	const corners = [
		[-24.8, -14.8],
		[24.8, -14.8],
		[24.8, 14.8],
		[PX - 0.4, 14.8],
		[PX - 0.4, PZ + 0.4],
		[-24.8, PZ + 0.4],
	] as const
	corners.forEach(([ax, az], i) => {
		const [bx, bz] = corners[(i + 1) % corners.length]!
		const length = Math.hypot(bx - ax, bz - az)
		const angle = Math.atan2(az - bz, bx - ax)
		m.at((ax + bx) / 2, TOP, (az + bz) / 2, angle, () => {
			// Here +x runs along the edge and +z points into the roof.
			const half = length / 2
			const reach = i === 3 || i === 4 ? half - 0.2 : half + 0.14
			block(m, -reach, reach, 0.14, 0.42, -0.1, 0.05, RED)
			block(m, -reach, reach, 0.62, 0.79, -0.16, 0.05, WHITE)
			block(m, -half, half, R, R + 0.18, 0.02, 0.4, WHITE)
			const count = Math.floor(length / 1.15)
			for (let k = 0; k < count; k++) {
				const x = -half + (k + 0.5) * (length / count)
				// Small dart-like merlons, after the Tlacochcalco sign of the Mendoza.
				block(m, x - 0.18, x + 0.18, R + 0.18, R + 0.42, 0.09, 0.33, WHITE)
				block(m, x - 0.09, x + 0.09, R + 0.42, R + 0.52, 0.13, 0.29, RED)
				m.frustum([x, R + 0.52, 0.21], [0.34, 0.2], [0.02, 0.06], 0.28, WHITE)
			}
		})
	})
}

/** Rain spouts and marks, and earth splashed along the foot of the walls. */
function wear(m: Mesher) {
	const rand = random(5219)
	const spout = (angle: number, x: number, z: number) =>
		// Here +z points out of the wall.
		m.at(x, 0, z, angle, () => {
			m.made('stone', () =>
				block(m, -0.16, 0.16, TOP - 0.05, TOP + 0.14, 0, 0.75, STONE),
			)
			block(m, -0.12, 0.12, P + 0.6, TOP - 0.05, 0, 0.035, '#cfc2a6')
		})
	for (const x of [-18, -6, 6, 18]) spout(Math.PI, x, -14.8)
	for (const z of [-9, 2, 11]) spout(Math.PI / 2, 24.8, z)
	m.detail(() => {
		const splash = (angle: number, x: number, z: number, length: number) =>
			m.at(x, P, z, angle, () => {
				for (let t = 0; t < length - 1; t += 1.1)
					block(m, t, t + 1.1, 0, 0.04 + rand() * 0.14, 0, 0.035, SOIL)
			})
		splash(Math.PI, 24.8, -14.8, 49.6)
		splash(Math.PI / 2, 24.8, 14.8, 29.6)
		splash(0, PX, 14.8, 26)
		splash(-Math.PI / 2, -24.8, -14.8, 14)
	})
}

export const eagles: LandmarkModel = {
	draw(m) {
		platform(m)
		m.at(STAIR_X, 0, NZ, 0, () => stair(m, false))
		m.at(NX, 0, STAIR_Z, -Math.PI / 2, () => stair(m, true))
		rooms(m)
		portico(m)
		roof(m)
		wear(m)
	},
	zones: [
		// Penitents and attendants in the two porticoes.
		{
			x: -19,
			z: -2.3,
			w: 6,
			d: 1.4,
			y: P,
			people: 3,
			mix: { priest: 2, noble: 1 },
			still: 0.8,
			facing: Math.PI / 2,
		},
		{
			x: -0.2,
			z: 1.8,
			w: 1.1,
			d: 4,
			y: P,
			people: 2,
			mix: { priest: 1 },
			still: 0.6,
			facing: 0,
		},
		// The forecourt held by the two stairs.
		{
			x: -16,
			z: 10,
			w: 13,
			d: 8,
			people: 7,
			mix: { noble: 3, warrior: 3, priest: 1, porter: 1 },
			still: 0.5,
			facing: 0,
		},
	],
}
