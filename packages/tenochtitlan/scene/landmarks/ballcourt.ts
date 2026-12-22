import {
	ConeGeometry,
	CylinderGeometry,
	SphereGeometry,
	TorusGeometry,
} from 'three'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const WHITE = '#e9e1d0'
const SHADE = '#d6c9b0'
const FLOOR = '#cbbca0'
const GRIME = '#c3b497'
const BLACK = PAINT.black
const STONE = '#968a7b'

const F = 0.08 // court floor
const HALF = 15 // half length of the narrow alley; the end zones take the rest to 25
const FOOT = 5 // half width of the alley floor
const BENCH = 1.95 // INAH: the sloping stuccoed face of the north platform
const LEAN = 6.2
const FACE = 6.35
const TOP = 3.45
const BACK = 11.8
const WALK = 1.06
const EDGE = 13.2

type Span = readonly [z0: number, z1: number]

/** A prism along x whose north-south section changes from `low` to `high`. */
function slab(
	m: Mesher,
	[x0, x1]: Span,
	y0: number,
	low: Span,
	y1: number,
	high: Span,
	color: string,
	top = color,
) {
	const ring = (y: number, [a, b]: Span) => {
		const n = Math.min(a, b)
		const s = Math.max(a, b)
		return [
			[x0, y, n],
			[x1, y, n],
			[x1, y, s],
			[x0, y, s],
		] as [number, number, number][]
	}
	m.loft(ring(y0, low), ring(y1, high), color, top)
}

/** A chalchihuitl: white ring round a blue stone, facing along z, or x. */
function disc(
	m: Mesher,
	at: readonly [number, number, number],
	r: number,
	alongX = false,
) {
	const turn = alongX
		? ([0, 0, Math.PI / 2] as const)
		: ([Math.PI / 2, 0, 0] as const)
	m.add(new CylinderGeometry(r, r, 0.05, 10), at, WHITE, { turn })
	m.add(new CylinderGeometry(r * 0.5, r * 0.5, 0.11, 8), at, BLUE, { turn })
}

/** A pole with a paper banner and feather tuft. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	m.round([x, y, z], 0.05, 0.04, 2.6, PAINT.timber, { sides: 5 })
	m.box([x, y + 1.25, z + 0.3], [0.04, 1.05, 0.55], WHITE)
	m.box([x, y + 1.95, z + 0.3], [0.06, 0.22, 0.57], color)
	m.box([x, y + 1.45, z + 0.3], [0.06, 0.12, 0.57], color)
	m.round([x, y + 2.55, z], 0.16, 0.02, 0.4, '#3f6f55', { sides: 6 })
}

/** Stepped battlement. */
function merlon(m: Mesher, x: number, y: number, z: number, alongX: boolean) {
	for (const [rise, w, color] of [
		[0, 0.85, WHITE],
		[0.26, 0.55, WHITE],
		[0.5, 0.25, RED],
	] as const)
		m.box([x, y + rise, z], alongX ? [w, 0.26, 0.32] : [0.32, 0.26, w], color)
}

/** Seated cross-legged figure with a paper crest, facing its own +z. */
function idol(
	m: Mesher,
	[x, y, z]: readonly [number, number, number],
	angle: number,
	k: number,
	body: string,
) {
	m.at(x, y, z, angle, () => {
		m.made('stone', () => {
			m.box([0, 0, 0], [0.9 * k, 0.28 * k, 0.7 * k], STONE)
			m.box([0, 0.28 * k, 0.12 * k], [0.8 * k, 0.2 * k, 0.45 * k], body)
			m.frustum(
				[0, 0.45 * k, -0.08 * k],
				[0.5 * k, 0.34 * k],
				[0.56 * k, 0.3 * k],
				0.55 * k,
				body,
			)
			for (const s of [-1, 1]) {
				m.box(
					[s * 0.32 * k, 0.45 * k, 0.04 * k],
					[0.13 * k, 0.5 * k, 0.16 * k],
					body,
				)
				m.box(
					[s * 0.23 * k, 1.08 * k, -0.04 * k],
					[0.09 * k, 0.16 * k, 0.16 * k],
					BLUE,
				)
			}
			m.box([0, k, -0.04 * k], [0.36 * k, 0.38 * k, 0.32 * k], body)
		})
		m.detail(() => {
			for (const e of [-1, 1]) {
				m.box(
					[e * 0.09 * k, 1.2 * k, 0.13 * k],
					[0.08 * k, 0.05 * k, 0.04 * k],
					BLACK,
				)
				m.box(
					[e * 0.09 * k, 1.2 * k, 0.15 * k],
					[0.03 * k, 0.04 * k, 0.04 * k],
					WHITE,
				)
				// Shins crossed under the knees.
				m.at(e * 0.1 * k, 0.45 * k, 0.3 * k, e * 0.5, () =>
					m.box([0, 0, 0], [0.55 * k, 0.13 * k, 0.14 * k], body),
				)
				disc(m, [e * 0.3 * k, 0.4 * k, 0.36 * k], 0.07 * k)
			}
			m.box([0, 1.07 * k, 0.13 * k], [0.16 * k, 0.05 * k, 0.04 * k], BLACK)
			m.box([0, 0.9 * k, 0.11 * k], [0.46 * k, 0.1 * k, 0.04 * k], OCHRE)
			disc(m, [0, 0.77 * k, 0.11 * k], 0.09 * k)
		})
		m.box([0, 1.36 * k, -0.08 * k], [0.62 * k, 0.14 * k, 0.24 * k], WHITE)
		for (let i = -2; i <= 2; i++)
			m.box(
				[i * 0.13 * k, 1.5 * k, -0.1 * k],
				[0.1 * k, (0.42 - Math.abs(i) * 0.07) * k, 0.08 * k],
				i % 2 ? OCHRE : RED,
			)
	})
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	m.round([x, y, z], 0.34, 0.2, 0.42, SHADE, { sides: 8 })
	m.round([x, y + 0.42, z], 0.2, 0.4, 0.45, RED, { sides: 8, top: BLACK })
	m.round([x, y + 0.66, z], 0.36, 0.38, 0.08, WHITE, { sides: 8, top: BLACK })
}

/** One side of the court; `s` is -1 north (excavated), 1 south (mirrored). */
function bank(m: Mesher, s: number) {
	const span = (a: number, b: number): Span => [s * a, s * b]
	const long: Span = [-HALF, HALF]

	// The sloping face with its red skirting and dark lip.
	slab(m, long, F, span(FOOT, BACK), BENCH, span(LEAN, BACK), WHITE, SHADE)
	slab(m, long, F, span(4.95, 5.2), 0.45, span(5.19, 5.45), RED)
	slab(m, long, 1.8, span(6.02, 6.2), 1.99, span(6.17, 6.36), BLACK, SHADE)
	// The upright wall that carries the ring.
	slab(m, long, BENCH, span(FACE, BACK), TOP, span(FACE, BACK), WHITE, FLOOR)
	for (const [y, h, out, color] of [
		[BENCH + 0.02, 0.24, 0.035, RED],
		[TOP - 0.42, 0.06, 0.04, BLACK],
		[TOP - 0.36, 0.22, 0.05, BLUE],
		[TOP - 0.14, 0.18, 0.14, RED],
	] as const)
		m.box([0, y, s * FACE], [HALF * 2 + 0.08, h, out * 2], color)
	// Painted bands on the ends of the platform.
	for (const e of [-1, 1]) {
		m.box([e * HALF, TOP - 0.36, s * 9.1], [0.1, 0.4, 5.45], RED)
		m.box([e * HALF, F, s * 8.9], [0.1, 0.5, 5.75], RED)
	}

	// Painted gods on the wall (Durán), one at each eighth.
	for (const [i, x] of [-11.5, -5.5, 5.5, 11.5].entries()) {
		const [ground, figure] = i % 2 ? [OCHRE, BLUE] : [RED, OCHRE]
		m.box([x, 2.29, s * (FACE - 0.04)], [1.7, 0.7, 0.08], ground)
		m.detail(() => {
			const f = s * (FACE - 0.1)
			m.box([x, 2.35, f], [0.5, 0.34, 0.06], figure)
			m.box([x, 2.69, f], [0.3, 0.2, 0.06], WHITE)
			for (let j = -3; j <= 3; j++)
				m.box(
					[x + j * 0.14, 2.89 - Math.abs(j) * 0.035, f],
					[0.1, 0.09, 0.06],
					j % 2 ? WHITE : figure,
				)
			for (const e of [-1, 1]) {
				m.box([x + e * 0.55, 2.42, f], [0.28, 0.28, 0.06], WHITE)
				m.box(
					[x + e * 0.55, 2.49, s * (FACE - 0.14)],
					[0.12, 0.14, 0.04],
					BLACK,
				)
			}
		})
	}

	// Ring, tenoned into the wall, its hole facing the ends of the court.
	const rz = s * (FACE - 0.74)
	const turn = [0, Math.PI / 2, 0] as const
	m.made('stone', () => {
		m.add(new TorusGeometry(0.46, 0.18, 8, 20), [0, 2.68, rz], STONE, { turn })
		m.box([0, 2.4, s * (FACE - 0.08)], [0.34, 0.56, 0.3], STONE)
		m.detail(() => {
			// A coiled serpent carved on both faces.
			for (const e of [-1, 1]) {
				m.add(
					new TorusGeometry(0.47, 0.055, 5, 24),
					[e * 0.18, 2.68, rz],
					SHADE,
					{ turn },
				)
				m.box([e * 0.21, 3.08, rz], [0.09, 0.17, 0.26], SHADE)
			}
		})
	})

	// Outer side: the four-step stair and its walk (excavated), then a way up.
	const gap = 3
	for (const side of [-1, 1]) {
		const x: Span = side < 0 ? [-HALF, -gap] : [gap, HALF]
		slab(m, x, WALK, span(11.7, 12.25), 2.5, span(11.7, 11.9), WHITE)
		slab(m, x, 2.5, span(11.7, 12.1), TOP, span(11.7, 12.1), RED, FLOOR)
		m.box(
			[(x[0] + x[1]) / 2, 2.72, s * 12.11],
			[x[1] - x[0] - 0.7, 0.5, 0.08],
			WHITE,
		)
		m.box([side * gap, WALK, s * 12], [0.45, TOP - WALK + 0.3, 0.7], SHADE)
	}
	slab(m, long, F, span(BACK, EDGE), WALK, span(BACK, EDGE), SHADE, FLOOR)
	for (let i = 0; i < 4; i++) {
		const run = 0.28 * (4 - i)
		m.box(
			[0, F, s * (EDGE - 0.02 + run / 2)],
			[HALF * 2 - 5, (i + 1) * 0.245, run],
			i % 2 ? SHADE : WHITE,
		)
	}
	// Stair to the top, standing on the walk in front of the recessed middle.
	const rise = (TOP - WALK) / 8
	for (let i = 0; i < 8; i++) {
		const run = 0.26 * (8 - i)
		m.box(
			[0, WALK + i * rise, s * (BACK - 0.02 + run / 2)],
			[gap * 2 - 0.45, rise, run],
			i % 2 ? SHADE : WHITE,
		)
	}

	// Battlements and effigies along both edges of the top (Durán).
	for (let x = -HALF + 0.8; x <= HALF - 0.7; x += 1.68) {
		if (Math.abs(x) > 3.6) merlon(m, x, TOP, s * (FACE + 0.24), true)
		if (Math.abs(x) > 3.6) merlon(m, x, TOP, s * 11.88, true)
	}
	for (const e of [-1, 1]) {
		idol(m, [e * 3, TOP, s * (FACE + 0.5)], s > 0 ? Math.PI : 0, 0.95, STONE)
		brazier(m, e * (HALF - 0.8), TOP, s * 10.6)
		brazier(m, e * 3.7, WALK, s * 12.75)
	}

	// The lords' shade: the top has a stucco floor with post holes (INAH).
	m.made('timber', () => {
		for (const z of [8.3, 11]) {
			for (let x = -6; x <= 6; x += 3) {
				m.round([x, TOP, s * z], 0.13, 0.11, 2.15, PAINT.timber, { sides: 6 })
				m.box([x, TOP + 2.15, s * z], [0.45, 0.14, 0.45], PAINT.timber)
			}
			m.box([0, TOP + 2.29, s * z], [12.6, 0.16, 0.2], PAINT.timber)
		}
		m.detail(() => {
			for (let x = -6; x <= 6; x += 0.75)
				m.box([x, TOP + 2.44, s * 9.65], [0.12, 0.1, 3.3], PAINT.timber)
		})
	})
	m.made('thatch', () => {
		slab(
			m,
			[-6.5, 6.5],
			TOP + 2.52,
			span(7.8, 11.5),
			TOP + 2.75,
			span(8.1, 11.2),
			PAINT.thatch,
		)
	})
	// Cloth valance toward the court, and mats for the seats.
	for (let i = 0; i < 13; i++)
		m.box(
			[-6 + i, TOP + 2.17, s * 7.76],
			[0.98, 0.38, 0.06],
			[RED, WHITE, BLUE, WHITE][i % 4]!,
		)
	m.made('plant', () => {
		for (let x = -4.5; x <= 4.5; x += 3)
			m.box([x, TOP, s * 9.4], [1.9, 0.05, 1.5], OCHRE)
	})

	m.detail(() => {
		// Jade discs along the frieze and the outer tablero.
		for (let x = -14.25; x <= 14.3; x += 1.5) {
			disc(m, [x, TOP - 0.25, s * (FACE + 0.06)], 0.1)
			if (Math.abs(x) > 3.7) disc(m, [x, 2.97, s * 12.15], 0.19)
		}
		for (const e of [-1, 1]) {
			standard(m, e * 7.6, TOP, s * 10.4, e * s > 0 ? RED : OCHRE)
			standard(m, e * 14.4, TOP, s * 7.4, e * s > 0 ? BLUE : RED)
		}

		// Rain spouts and their streaks.
		for (const x of [-12, -6, 6, 12]) {
			m.made('stone', () =>
				m.box([x, 2.3, s * 12.35], [0.24, 0.18, 0.9], STONE),
			)
			m.box([x, WALK + 0.02, s * 12.27], [0.28, 0.5, 0.06], GRIME)
		}
	})
}

/** One head of the I: low battlemented walls round a wide court, with a way in. */
function head(m: Mesher, e: number) {
	const wall = 2.35
	const piece = (
		[x0, x1]: Span,
		[z0, z1]: Span,
		alongX: boolean,
		grown = 0.08,
	) => {
		const x = (e * (x0 + x1)) / 2
		const z = (z0 + z1) / 2
		const w = x1 - x0
		const d = z1 - z0
		const size = (by: number) =>
			[alongX ? w + grown : w + by, alongX ? d + by : d + grown] as const
		m.box([x, F, z], [w, wall - F, d], WHITE, { top: FLOOR })
		for (const [y, h, by, color] of [
			[F, 0.45, 0.08, RED],
			[wall - 0.42, 0.14, 0.08, BLUE],
			[wall - 0.16, 0.19, 0.14, RED],
		] as const) {
			const [bw, bd] = size(by)
			m.box([x, y, z], [bw, h, bd], color)
		}
		const count = Math.floor((alongX ? w : d) / 1.7)
		for (let i = 0; i < count; i++) {
			const t = (i - (count - 1) / 2) * 1.7
			merlon(m, alongX ? x + t : x, wall, alongX ? z : z + t, alongX)
		}
	}
	// The west head has the way in; the east wall backs the patron's altar.
	if (e > 0) piece([23.8, 24.93], [-1.5, 1.5], false)
	for (const s of [-1, 1]) {
		const span = (a: number, b: number): Span => (s < 0 ? [-b, -a] : [a, b])
		piece([HALF, 25 - 0.07], span(14.7, 15.93), true)
		// The shoulder of the I, behind the end of the platform.
		piece([HALF + 0.02, HALF + 0.9], span(11.9, 14.7), false)
		// End wall, open in the middle.
		piece([23.8, 24.93], span(1.5, 14.7), false)
		if (e < 0)
			m.made('stone', () =>
				m.box([e * 24.35, F, s * 1.5], [1.29, 2.7, 0.45], STONE),
			)
		brazier(m, e * 22.9, F, s * 2.6)
		m.detail(() => {
			for (let x = 16; x <= 24; x += 1.6)
				for (const z of [14.66, 15.97]) disc(m, [e * x, 1.3, s * z], 0.22)
			for (let z = 2.8; z <= 14; z += 1.6)
				for (const x of [23.76, 24.97]) disc(m, [e * x, 1.3, s * z], 0.22, true)
			standard(m, e * 24.4, wall, s * 15.3, e * s > 0 ? RED : BLUE)
		})
	}
}

/** Colorín trees, planted outside the walls (Durán). */
function tree(m: Mesher, x: number, z: number, k: number) {
	m.made('timber', () =>
		m.round([x, 0, z], 0.2 * k, 0.11 * k, 2.8 * k, PAINT.timber, { sides: 6 }),
	)
	m.made('plant', () => {
		for (const [dx, dy, r] of [
			[0, 3.4, 0.9],
			[0.7, 2.9, 0.55],
			[-0.7, 3, 0.6],
		] as const)
			m.add(
				new SphereGeometry(r * k, 7, 5),
				[x + dx * k, dy * k, z],
				'#5d6b36',
				{ scale: [1, 0.75, 0.8] },
			)
		m.detail(() => {
			for (let i = 0; i < 12; i++)
				m.add(
					new ConeGeometry(0.07, 0.3, 4),
					[
						x + Math.cos(i * 2.4) * 0.8 * k,
						(3.3 + (i % 3) * 0.3) * k,
						z + Math.sin(i * 2.4) * 0.6 * k,
					],
					RED,
				)
		})
	})
}

export const ballcourt: LandmarkModel = {
	draw(m) {
		m.box([0, 0, 0], [50, F, 32], FLOOR)
		for (const s of [-1, 1]) bank(m, s)
		for (const e of [-1, 1]) head(m, e)
		for (const x of [-10, 10])
			for (const s of [-1, 1]) tree(m, x, s * 15.2, s * x > 0 ? 1 : 0.85)

		// Quarters of the court washed in colour, as the codices paint courts.
		for (const [x, z, color] of [
			[-1, -1, '#c4a58c'],
			[1, -1, '#b4b9a9'],
			[1, 1, '#cbb083'],
			[-1, 1, '#a9b6b4'],
		] as const)
			m.box([x * 7.5, F, z * 2.5], [14.6, 0.012 + 0.02, 4.7], color)

		// The line across the middle, and the hole marked at its centre.
		m.box([0, F, 0], [0.22, 0.065, FOOT * 2 - 0.1], BLACK)
		m.round([0, F, 0], 0.62, 0.62, 0.065, BLACK)
		m.round([0, F, 0], 0.46, 0.46, 0.1, '#3f6f55')

		// Xochipilli, patron of the game, at the east head facing west.
		m.box([22.6, F, 0], [1.8, 0.7, 2.2], WHITE, { top: FLOOR })
		m.box([22.6, 0.6, 0], [1.9, 0.21, 2.3], RED)
		idol(m, [22.6, 0.81, 0], -Math.PI / 2, 1.5, RED)

		// Upright and slit drums.
		m.made('timber', () => {
			m.round([-21, F, -12.5], 0.34, 0.3, 1.1, PAINT.timber, {
				sides: 10,
				top: SHADE,
			})
			m.add(
				new CylinderGeometry(0.24, 0.24, 1.1, 10),
				[-19.8, 0.48, -12.6],
				PAINT.timber,
				{ turn: [0, 0, Math.PI / 2] },
			)
			for (const x of [-20.2, -19.4])
				m.box([x, F, -12.6], [0.14, 0.2, 0.55], PAINT.timber)
		})

		// The rubber ball in play.
		m.add(new SphereGeometry(0.13, 10, 8), [1.3, F + 0.13, -1.1], '#1d1a18')
	},
	zones: [
		// Two teams in their halves.
		{
			x: -7,
			z: 0,
			w: 9,
			d: 7,
			y: F,
			people: 3,
			mix: { noble: 2, warrior: 1 },
			still: 0.35,
			facing: 0,
		},
		{
			x: 7,
			z: 0,
			w: 9,
			d: 7,
			y: F,
			people: 3,
			mix: { noble: 2, warrior: 1 },
			still: 0.35,
			facing: Math.PI,
		},
		// Lords under the shades.
		{
			x: 0,
			z: -9.6,
			w: 16,
			d: 1.4,
			y: TOP,
			people: 14,
			mix: { noble: 7, warrior: 3, priest: 1 },
			still: 0.9,
			facing: -Math.PI / 2,
		},
		{
			x: 0,
			z: 9.6,
			w: 16,
			d: 1.4,
			y: TOP,
			people: 10,
			mix: { noble: 6, warrior: 3, priest: 1 },
			still: 0.9,
			facing: Math.PI / 2,
		},
		// Attendants in the heads, onlookers on the north walk.
		{
			x: -20,
			z: 7,
			w: 5,
			d: 9,
			y: F,
			people: 5,
			mix: { commoner: 3, porter: 1, noble: 1 },
			still: 0.6,
			facing: 0,
		},
		{
			x: 19,
			z: -7,
			w: 4,
			d: 8,
			y: F,
			people: 3,
			mix: { priest: 2, noble: 1 },
			still: 0.5,
			facing: Math.PI,
		},
		{
			x: -9,
			z: -12.5,
			w: 9,
			d: 0.6,
			y: WALK,
			people: 4,
			mix: { commoner: 3, warrior: 1 },
			still: 0.5,
			facing: Math.PI / 2,
		},
	],
}
