import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'
import type { Vec2 } from '@/lib/tenochtitlan/geo'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const LIME = '#e9e1d0'
const SHADE = '#d6cab0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const DARK = '#2c211a'
const STONE = '#9d9081'
const WOOD = '#6b4a2f'
const PAVE = '#c4b396'
const ROAD = '#b09a78'

// Cortés, second letter: a wall of two estados with a merloned parapet.
const WALL = 3.35

/** A block between two corners in plan, its faces leaning in by `batter`. */
function block(
	m: Mesher,
	[x0, x1]: Vec2,
	[y0, y1]: Vec2,
	[z0, z1]: Vec2,
	color: string,
	batter = 0,
	top?: string,
) {
	const w = x1 - x0
	const d = z1 - z0
	m.frustum(
		[(x0 + x1) / 2, y0, (z0 + z1) / 2],
		[w, d],
		[w - batter * 2, d - batter * 2],
		y1 - y0,
		color,
		{ top },
	)
}

/** A slab over a convex outline listed clockwise seen from above. */
function slab(
	m: Mesher,
	points: Vec2[],
	y0: number,
	y1: number,
	side: string,
	top: string,
) {
	m.loft(
		points.map(([x, z]) => [x, y0, z]),
		points.map(([x, z]) => [x, y1, z]),
		side,
		top,
	)
}

/** Stepped merlons in a row, along x or along z. */
function crest(
	m: Mesher,
	[from, to]: Vec2,
	at: number,
	y: number,
	alongX: boolean,
	s = 1,
) {
	const count = Math.max(1, Math.round((to - from) / (1.35 * s)))
	const gap = (to - from) / count
	for (let i = 0; i < count; i++) {
		const t = from + (i + 0.5) * gap
		for (const [w, d, lift, color] of [
			[0.9, 0.55, 0, LIME],
			[0.6, 0.48, 0.28, LIME],
			[0.3, 0.4, 0.56, RED],
		] as const)
			m.box(
				alongX ? [t, y + lift * s, at] : [at, y + lift * s, t],
				alongX ? [w * s, 0.28 * s, d * s] : [d * s, 0.28 * s, w * s],
				color,
			)
	}
}

/** A length of the curtain wall: stucco, red socle, moulding and parapet. */
function wall(m: Mesher, x: Vec2, z: Vec2, high = WALL) {
	const alongX = x[1] - x[0] > z[1] - z[0]
	const ring = (by: number): [Vec2, Vec2] => [
		[x[0] - by, x[1] + by],
		[z[0] - by, z[1] + by],
	]
	for (const [by, y0, y1, color, batter] of [
		[0, 0, high, LIME, 0.12],
		[0.05, 0, 0.75, RED, 0.03],
		[0.04, high - 0.45, high - 0.2, RED, 0],
		[0.02, high - 0.16, high + 0.05, SHADE, 0],
	] as const) {
		const [bx, bz] = ring(by)
		block(m, bx, [y0, y1], bz, color, batter)
	}
	m.made('stone', () => {
		const [bx, bz] = ring(0.11)
		block(m, bx, [0, 0.24], bz, STONE, 0.03)
	})
	const [a, b] = alongX ? x : z
	const mid = alongX ? (z[0] + z[1]) / 2 : (x[0] + x[1]) / 2
	crest(m, [a + 0.15, b - 0.15], mid, high + 0.05, alongX)
}

/** Stone discs, rain streaks and lost plaster on the wall's outer faces. */
function weather(m: Mesher, rand: () => number) {
	const faces = [
		[0, 9.5, 6.6, 17.6],
		[0, 9.5, -17.6, -6.6],
		[Math.PI, 17.9, 6.6, 17.6],
		[Math.PI, 17.9, -17.6, -6.6],
		[Math.PI / 2, 18, -8, 16.2],
		[-Math.PI / 2, 18, -16.2, 8],
	] as const
	for (const [angle, out, from, to] of faces)
		// Each face is drawn as if it looked south.
		m.at(0, 0, 0, angle, () => {
			const face = (y: number) => out - (0.12 * y) / WALL
			const count = Math.floor((to - from) / 1.9)
			for (let i = 0; i < count; i++) {
				const x = from + ((i + 0.5) * (to - from)) / count
				for (const [r, depth, color] of [
					[0.3, 0.07, RED],
					[0.2, 0.11, LIME],
					[0.09, 0.15, BLUE],
				] as const)
					m.add(
						new CylinderGeometry(r, r, depth, 10),
						[x, 2.35, face(2.35) + depth / 2 - 0.01],
						color,
						{ turn: [Math.PI / 2, 0, 0] },
					)
			}
			m.detail(() => {
				for (let i = 0; i < (to - from) * 0.8; i++) {
					const x = from + rand() * (to - from)
					const long = 0.3 + rand() * 1.2
					const y = WALL - 0.5 - long
					const half = 0.03 + rand() * 0.07
					m.face(
						[
							[x, y, face(y) + 0.032],
							[x + half, y + long, face(y + long) + 0.032],
							[x - half, y + long, face(y + long) + 0.032],
						],
						rand() < 0.5 ? '#d8ceb8' : '#ded6c3',
					)
				}
				m.made('stone', () => {
					for (let i = 0; i < (to - from) * 0.35; i++) {
						const x = from + 0.5 + rand() * (to - from - 1)
						const y = 0.75 + rand() * 0.5
						const ring = Array.from({ length: 7 }, (_, k) => {
							const turn = (k / 7) * Math.PI * 2
							const r = 0.6 + rand() * 0.6
							const py = y + 0.2 + Math.sin(turn) * 0.24 * r
							return [x + Math.cos(turn) * 0.55 * r, py, face(py) + 0.035] as [
								number,
								number,
								number,
							]
						})
						m.face(ring, i % 2 ? '#a89382' : '#b7a48f')
					}
					// Footing stones along the water's edge of the wall.
					for (let x = from; x < to; x += 0.55)
						m.box(
							[x + 0.2, 0, out + 0.1],
							[0.3 + rand() * 0.2, 0.1 + rand() * 0.16, 0.14],
							rand() < 0.5 ? '#8b7e70' : '#76695f',
						)
				})
			})
		})
}

function brazier(m: Mesher, x: number, y: number, z: number, s = 1) {
	const profile = [
		[0, 0],
		[0.42, 0],
		[0.26, 0.45],
		[0.3, 0.6],
		[0.52, 1],
		[0.4, 1],
		[0, 0.86],
	].map(([r, h]) => new Vector2(r! * s, h! * s))
	m.made('earth', () =>
		m.add(new LatheGeometry(profile, 10), [x, y, z], '#9a5b3c'),
	)
	m.round([x, y + 0.86 * s, z], 0.36 * s, 0.3 * s, 0.1 * s, BLACK, { sides: 8 })
}

/** A pole with a paper banner and a tuft of feathers. */
function standard(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	h: number,
	cloth: string,
) {
	m.made('timber', () => m.round([x, y, z], 0.07, 0.05, h, WOOD, { sides: 6 }))
	m.box([x + 0.42, y + h - 1.5, z], [0.72, 1.3, 0.06], cloth)
	m.box([x + 0.42, y + h - 1.05, z], [0.74, 0.3, 0.1], LIME)
	m.made('plant', () => {
		m.round([x, y + h, z], 0.1, 0.34, 0.3, '#2e6b4f', { sides: 7 })
		m.round([x, y + h + 0.3, z], 0.34, 0, 0.45, '#2e6b4f', { sides: 7 })
	})
}

/** One of the two towers: a two-stage base, stair to the south, a room on top. */
function tower(m: Mesher, side: number) {
	const cx = side * 10.6
	const span = (half: number): Vec2 => [cx - half, cx + half]
	const stage = (half: number, [z0, z1]: Vec2, y: number) => {
		block(m, span(half), [y, y + 2.15], [z0, z1], LIME, 0.3)
		block(
			m,
			span(half - 0.12),
			[y + 2.15, y + 2.62],
			[z0 + 0.12, z1 - 0.12],
			RED,
		)
		block(
			m,
			span(half - 0.02),
			[y + 2.55, y + 2.7],
			[z0 + 0.02, z1 - 0.02],
			SHADE,
			0,
			PAVE,
		)
	}
	m.made('stone', () =>
		block(m, span(4.65), [0, 0.4], [-14.75, -5.25], STONE, 0.08),
	)
	stage(4.5, [-14.6, -5.4], 0)
	stage(3.9, [-14, -5.9], 2.7)
	const top = 5.4
	// Stair: 18 risers of 0.3 m on treads of 0.27 m.
	const head = -5.95
	const foot = head + 18 * 0.27
	for (let i = 0; i < 18; i++)
		block(
			m,
			span(1.9),
			[i * 0.3, (i + 1) * 0.3],
			[head - 0.4, foot - i * 0.27],
			i % 2 ? SHADE : LIME,
		)
	for (const edge of [-1, 1]) {
		const x = cx + edge * 2.2
		const ring: Vec2[] = [
			[x - 0.33, head - 0.4],
			[x + 0.33, head - 0.4],
			[x + 0.33, foot + 0.25],
			[x - 0.33, foot + 0.25],
		]
		m.loft(
			ring.map(([px, pz]) => [px, 0, pz]),
			ring.map(([px, pz]) => [px, pz < head ? top + 0.12 : 0.3, pz]),
			RED,
		)
		block(
			m,
			[x - 0.42, x + 0.42],
			[top - 0.5, top + 0.55],
			[head - 0.55, head + 0.3],
			RED,
		)
	}

	// The room: real walls, a doorway south with jambs and a wooden lintel.
	const [back, front]: Vec2 = [-13.3, -8.7]
	const high = top + 2.8
	block(m, span(2.8), [top, top + 0.18], [back - 0.1, front + 0.35], SHADE)
	block(m, span(2.6), [top, high], [back, back + 0.5], LIME)
	for (const edge of [-1, 1]) {
		const outer = cx + edge * 2.6
		const jamb = cx + edge * 1.05
		const flank: Vec2 = edge < 0 ? [outer, outer + 0.5] : [outer - 0.5, outer]
		block(m, flank, [top, high - 0.03], [back + 0.4, front - 0.4], LIME)
		const half: Vec2 = [Math.min(outer, jamb), Math.max(outer, jamb)]
		block(m, half, [top, high], [front - 0.55, front], LIME)
		block(
			m,
			[half[0] - 0.04, half[1] + 0.04],
			[top, top + 0.75],
			[front - 0.57, front + 0.04],
			RED,
		)
		m.box([cx + edge * 1.9, top + 1.05, front + 0.02], [0.75, 1.1, 0.05], BLUE)
		m.box([cx + edge * 1.9, top + 1.35, front + 0.05], [0.36, 0.5, 0.05], OCHRE)
	}
	for (const [w, h, y, depth, color] of [
		[3.4, 1.5, 0.75, 0.05, RED],
		[2.9, 1.1, 0.95, 0.09, OCHRE],
		[0.7, 0.7, 1.15, 0.13, BLUE],
	] as const)
		m.box([cx, top + y, back - depth / 2], [w, h, depth], color)
	m.box([cx, top + 0.19, back + 0.53], [4.2, 2.55, 0.06], DARK)
	// Altar and figure.
	block(
		m,
		span(0.8),
		[top + 0.18, top + 0.9],
		[back + 0.55, back + 1.35],
		SHADE,
	)
	m.made('stone', () =>
		block(
			m,
			span(0.28),
			[top + 0.9, top + 1.75],
			[back + 0.7, back + 1.15],
			'#6e655a',
			0.08,
		),
	)
	m.made('timber', () => {
		block(
			m,
			span(1.45),
			[top + 2.25, top + 2.55],
			[front - 0.58, front + 0.08],
			WOOD,
		)
		for (let i = 0; i < 7; i++)
			m.box(
				[cx - 2.25 + i * 0.75, high + 0.02, (back + front) / 2],
				[0.22, 0.2, front - back + 0.5],
				WOOD,
			)
	})
	block(m, span(2.8), [high + 0.22, high + 0.5], [back - 0.2, front + 0.2], RED)
	// The tall inclined roof the codices draw on temple houses.
	block(m, span(2.6), [high + 0.5, high + 2], [back, front], LIME, 0.55)
	block(
		m,
		span(2.14),
		[high + 2, high + 2.18],
		[back + 0.45, front - 0.45],
		BLACK,
	)
	for (let i = 0; i < 4; i++)
		m.round([cx - 1.5 + i, high + 0.95, front - 0.26], 0.17, 0.17, 0.34, LIME, {
			sides: 8,
			top: BLUE,
		})
	for (const at of [back + 0.62, front - 0.62])
		crest(m, [cx - 1.95, cx + 1.95], at, high + 2.18, true, 0.75)
	for (const edge of [-1, 1]) brazier(m, cx + edge * 2.85, top, -7.2, 0.95)
	standard(m, cx + side * 3.1, top, -13.4, 6, side < 0 ? RED : OCHRE)
}

/** Guardroom against a side wall: pillared front, a dark room behind. */
function quarters(m: Mesher, side: number) {
	const x = (a: number, b: number): Vec2 => (side < 0 ? [-b, -a] : [a, b])
	block(m, x(11.9, 16.55), [0, 0.22], [-1.4, 5.8], SHADE, 0, PAVE)
	// Back room wall with its doorway.
	for (const z of [
		[-1.2, 1.3],
		[3.1, 5.6],
	] as Vec2[]) {
		block(m, x(14.2, 14.65), [0.2, 2.65], z, LIME)
		block(m, x(14.16, 14.69), [0.2, 0.95], [z[0] - 0.04, z[1] + 0.04], RED)
	}
	block(m, x(16.3, 16.5), [0.2, 2.65], [-1.2, 5.6], DARK)
	for (const z of [-1.2, 5.2])
		block(m, x(14.6, 16.4), [0.2, 2.62], [z, z + 0.4], LIME)
	for (let i = 0; i < 4; i++) {
		const z = -1.1 + i * 2.13
		block(m, x(12.1, 12.6), [0.2, 2.45], [z, z + 0.45], LIME)
		block(m, x(12.06, 12.64), [0.2, 0.9], [z - 0.04, z + 0.49], RED)
	}
	block(m, x(11.85, 16.55), [2.75, 3.05], [-1.45, 5.85], LIME, 0, SHADE)
	block(m, x(11.8, 12.4), [3.05, 3.3], [-1.5, 5.9], RED)
	m.made('timber', () => {
		block(m, x(12.05, 12.65), [2.45, 2.75], [-1.3, 5.7], WOOD)
		block(m, x(14.15, 14.7), [2.2, 2.5], [1, 3.4], WOOD)
		for (let i = 0; i < 9; i++)
			block(
				m,
				x(11.65, 14.2),
				[2.56, 2.74],
				[-0.95 + i * 0.78, -0.77 + i * 0.78],
				WOOD,
			)
	})
	m.detail(() => {
		for (const [z, color] of [
			[-0.2, OCHRE],
			[4.5, BLUE],
		] as const) {
			// Round feathered shields hung on the wall.
			const at = side * 14.14
			m.add(new SphereGeometry(0.42, 12, 6), [at, 1.75, z], color, {
				scale: [0.14, 1, 1],
			})
			m.add(new SphereGeometry(0.16, 8, 4), [at - side * 0.06, 1.75, z], LIME, {
				scale: [0.3, 1, 1],
			})
			m.made('plant', () => m.box([at, 1, z], [0.04, 0.4, 0.55], RED))
		}
		m.made('plant', () => {
			for (const z of [0, 4.4])
				block(m, x(12.8, 14), [0.22, 0.27], [z - 0.5, z + 0.6], '#b59a5c')
		})
		// A rack of darts.
		for (let i = 0; i < 6; i++) {
			const z = 3.35 + i * 0.22
			m.made('timber', () =>
				m.round([side * 13.9, 0.22, z], 0.025, 0.025, 2.1, WOOD, { sides: 4 }),
			)
			m.round([side * 13.9, 2.32, z], 0.06, 0, 0.22, BLACK, { sides: 4 })
		}
	})
}

export const acachinanco: LandmarkModel = {
	draw(m) {
		const rand = random(1466)
		// The widened head of the causeway, with the two roads parting south of it.
		m.made('stone', () => {
			const head = (half: number, y: number) =>
				[
					[-half, y, -20],
					[half, y, -20],
					[half, y, 12],
					[-half, y, 12],
				] as [number, number, number][]
			m.loft(head(19.8, -4.5), head(19.4, 0.03), STONE, PAVE)
			for (const outline of [
				[
					[-8, 12],
					[8, 12],
					[8, 20],
					[-8, 20],
				],
				[
					[-19.4, 12],
					[-8, 12],
					[-12.5, 20],
					[-19.4, 20],
				],
			] as Vec2[][])
				slab(m, outline, -4.5, 0.03, STONE, PAVE)
		})
		m.made('earth', () => {
			for (const road of [
				[
					[-4.2, -20],
					[4.2, -20],
					[4.2, 20],
					[-4.2, 20],
				],
				// The branch to Coyoacan, leaving south-west.
				[
					[-19.4, 13.5],
					[-4.2, 10.4],
					[-4.2, 14.5],
					[-13, 20],
					[-19.4, 20],
				],
			] as Vec2[][])
				slab(m, road, 0, 0.065, ROAD, ROAD)
		})

		// Curtain wall with one gate north and one south.
		for (const z of [
			[-17.9, -16.4],
			[8, 9.5],
		] as Vec2[])
			for (const side of [-1, 1]) {
				const x = (a: number, b: number): Vec2 => (side < 0 ? [-b, -a] : [a, b])
				const north = z[0] < 0
				wall(m, x(5.9, 18), z)
				// Heavy jambs of the gate, 9 m clear between them.
				const [j0, j1]: Vec2 = [z[0] - 0.35, z[1] + 0.35]
				block(m, x(4.5, 6.3), [0, 4.3], [j0, j1], LIME, 0.1)
				block(m, x(4.45, 6.35), [0, 0.9], [j0 - 0.05, j1 + 0.05], RED, 0.02)
				block(m, x(4.42, 6.38), [3.5, 3.85], [j0 - 0.08, j1 + 0.08], BLUE)
				block(m, x(4.35, 6.45), [4.3, 4.55], [j0 - 0.15, j1 + 0.15], RED)
				crest(m, x(4.55, 6.25), (z[0] + z[1]) / 2, 4.55, true, 1.1)
				// Fighting step behind the parapet, with its own stair.
				const inner = north ? z[1] : z[0] - 1.3
				m.made('stone', () => {
					block(m, x(7.4, 16.5), [0, 1.7], [inner, inner + 1.3], STONE, 0, PAVE)
					for (let i = 0; i < 5; i++)
						block(
							m,
							x(6.1 + i * 0.27, 7.45),
							[i * 0.34, (i + 1) * 0.34],
							[inner + 0.05, inner + 1.25],
							i % 2 ? SHADE : STONE,
						)
				})
				m.detail(() => {
					// Stones kept ready on the wall.
					m.made('stone', () => {
						for (let i = 0; i < 22; i++) {
							const s = 0.1 + rand() * 0.09
							m.add(
								new SphereGeometry(s, 5, 3),
								[
									side * (15.8 + rand() * 0.55),
									1.7 + s * 0.7,
									inner + 0.3 + rand() * 0.7,
								],
								'#837668',
							)
						}
					})
				})
				brazier(m, side * 5.4, 0.03, north ? j0 - 0.75 : j1 + 0.75, 1.2)
			}
		for (const side of [-1, 1]) {
			wall(m, side < 0 ? [-18, -16.5] : [16.5, 18], [-16.6, 8.2], WALL - 0.04)
			tower(m, side)
			quarters(m, side)
		}

		weather(m, rand)

		m.detail(() => {
			m.made('timber', () => {
				// Piles holding the causeway's flanks against the water.
				for (const side of [-1, 1])
					for (let z = -19.6; z < 12; z += 0.75)
						m.round(
							[side * (19.65 + rand() * 0.1), -3, z],
							0.16,
							0.13,
							2.7 + rand() * 0.6,
							'#5d4632',
							{ sides: 5 },
						)
			})
			// Cut stones standing proud of the retaining wall.
			m.made('stone', () => {
				for (let i = 0; i < 90; i++) {
					const side = i % 2 ? 1 : -1
					const y = -1.6 + rand() * 1.35
					m.box(
						[side * (19.42 + ((0.03 - y) / 4.53) * 0.4), y, -19 + rand() * 30],
						[0.14, 0.22 + rand() * 0.15, 0.4 + rand() * 0.5],
						i % 3 ? '#8b7e70' : '#76695f',
					)
				}
			})
			// Loose pebbles along the worn road.
			m.made('earth', () => {
				for (let i = 0; i < 160; i++) {
					const s = 0.04 + rand() * 0.07
					m.box(
						[(rand() - 0.5) * 8, 0.04, -20 + rand() * 40],
						[s * 1.6, 0.05, s],
						rand() < 0.5 ? '#978264' : '#c2ae8c',
						{ angle: rand() * 3 },
					)
				}
			})
		})
	},
	zones: [
		{
			x: 0,
			z: 0,
			w: 7,
			d: 13,
			people: 16,
			mix: { porter: 40, commoner: 30, woman: 22, noble: 4, warrior: 4 },
			still: 0.15,
		},
		{
			x: -1,
			z: 15,
			w: 8,
			d: 6,
			people: 7,
			mix: { porter: 40, commoner: 35, woman: 25 },
			still: 0.3,
		},
		{
			x: -9,
			z: 2.5,
			w: 4,
			d: 5,
			people: 5,
			mix: { warrior: 1 },
			still: 0.6,
			facing: 0,
		},
		{
			x: 9,
			z: 2.5,
			w: 4,
			d: 5,
			people: 4,
			mix: { warrior: 85, noble: 15 },
			still: 0.7,
			facing: Math.PI,
		},
		{
			x: -12,
			z: 7.3,
			w: 7,
			d: 0.6,
			y: 1.7,
			people: 3,
			mix: { warrior: 1 },
			still: 0.9,
			facing: -Math.PI / 2,
		},
		{
			x: 12,
			z: -15.7,
			w: 7,
			d: 0.6,
			y: 1.7,
			people: 2,
			mix: { warrior: 1 },
			still: 0.9,
			facing: Math.PI / 2,
		},
		{
			x: -10.6,
			z: -7.3,
			w: 2.6,
			d: 1.6,
			y: 5.4,
			people: 1,
			mix: { priest: 1 },
			still: 1,
			facing: -Math.PI / 2,
		},
		{
			x: 10.6,
			z: -7.3,
			w: 2.6,
			d: 1.6,
			y: 5.4,
			people: 1,
			mix: { warrior: 1 },
			still: 1,
			facing: -Math.PI / 2,
		},
	],
}
