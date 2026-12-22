import {
	ExtrudeGeometry,
	LatheGeometry,
	Shape,
	SphereGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const RED = '#96382a'
const REDS = ['#8b3426', '#a04231', '#96382a']
const WHITE = '#e9e1d0'
const SHADE = '#d3c7ae'
const BLACK = '#2a2522'
const SOOT = '#3a2d27'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const GOLD = '#d9a93c'
const TIMBER = '#6b4a2f'
const BASALT = '#55504b'
const ANDESITE = '#8d7670'
const GREEN = '#4c7a55'
const FIRE = '#f08a35'

// 80 gradas (Durán) of about 26 cm (López Luján) = 20.8 m.
const STEPS = 80
const RISE = 0.26
const TREAD = 0.2
const HIGH = STEPS * RISE
const FOOT = -13.4
const HEAD = FOOT + STEPS * TREAD
const STAIR = 18.2
const RAIL = 1.4
const TIERS = 4

type Vec3 = [number, number, number]

/** A side profile in x and y, given a thickness along z. */
function slab(
	m: Mesher,
	points: [number, number][],
	z: number,
	thick: number,
	color: string,
) {
	const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
	const geometry = new ExtrudeGeometry(shape, {
		depth: thick,
		bevelEnabled: false,
	})
	m.add(geometry, [0, 0, z - thick / 2], color)
	geometry.dispose()
}

function turned(
	m: Mesher,
	at: Vec3,
	profile: [number, number][],
	color: string,
	sides = 12,
) {
	const geometry = new LatheGeometry(
		profile.map(([r, y]) => new Vector2(r, y)),
		sides,
	)
	m.add(geometry, at, color)
	geometry.dispose()
}

function ball(m: Mesher, at: Vec3, color: string, scale: Vec3) {
	const geometry = new SphereGeometry(1, 8, 6)
	m.add(geometry, at, color, { scale })
	geometry.dispose()
}

/** Stone brazier with a pinched waist, burning. */
function brazier(m: Mesher, [x, y, z]: Vec3, s: number) {
	m.made('stone', () => {
		turned(
			m,
			[x, y, z],
			[
				[0.55, 0],
				[0.55, 0.15],
				[0.34, 0.55],
				[0.36, 0.7],
				[0.68, 1.15],
				[0.7, 1.3],
				[0.55, 1.3],
				[0.45, 1.1],
				[0, 1.1],
			].map(([r, h]) => [r! * s, h! * s]),
			SHADE,
		)
		turned(
			m,
			[x, y + 0.56 * s, z],
			[
				[0.4 * s, 0],
				[0.4 * s, 0.14 * s],
			],
			RED,
		)
	})
	m.round([x, y + 1.1 * s, z], 0.42 * s, 0.12 * s, 0.3 * s, BLACK, {
		sides: 8,
		top: FIRE,
	})
	m.detail(() => {
		for (const [dx, dz, h] of [
			[0, 0, 0.55],
			[0.17, 0.1, 0.35],
			[-0.14, -0.13, 0.4],
		] as const)
			m.round([x + dx * s, y + 1.2 * s, z + dz * s], 0.11 * s, 0, h * s, FIRE, {
				sides: 5,
			})
	})
}

/** Stepped merlon, thin along x. */
function merlon(
	m: Mesher,
	[x, y, z]: Vec3,
	s: number,
	color: string,
	angle = 0,
) {
	const shape = new Shape(
		[
			[-0.5, 0],
			[0.5, 0],
			[0.5, 0.42],
			[0.32, 0.42],
			[0.32, 0.72],
			[0.14, 0.72],
			[0.14, 1],
			[-0.14, 1],
			[-0.14, 0.72],
			[-0.32, 0.72],
			[-0.32, 0.42],
			[-0.5, 0.42],
		].map(([u, v]) => new Vector2(u! * s, v! * s * 1.15)),
	)
	const geometry = new ExtrudeGeometry(shape, {
		depth: 0.3,
		bevelEnabled: false,
	})
	geometry.translate(0, 0, -0.15)
	geometry.rotateY(Math.PI / 2)
	m.at(x, y, z, angle, () => m.add(geometry, [0, 0, 0], color))
	geometry.dispose()
}

/** Paper banner on a pole, with a plume. */
function standard(m: Mesher, x: number, y: number, z: number) {
	m.made('timber', () =>
		m.round([x, y, z], 0.08, 0.06, 4.6, TIMBER, { sides: 6 }),
	)
	for (let i = 0; i < 4; i++)
		m.box(
			[x, y + 2.2 + i * 0.5, z + 0.5],
			[0.05, 0.5, 0.85],
			i % 2 ? BLACK : WHITE,
		)
	m.round([x, y + 4.6, z], 0.3, 0, 0.9, GREEN, { sides: 6 })
	m.round([x, y + 4.4, z], 0.02, 0.3, 0.2, WHITE, { sides: 6 })
}

/** Feathered serpent head at the foot of a balustrade, looking west. */
function serpent(m: Mesher, z: number) {
	m.made('stone', () => {
		m.frustum([-13.05, 0, z], [1.5, 1.35], [1.3, 1.2], 0.35, BASALT)
		m.box([-13.2, 0.35, z], [1.1, 0.1, 0.9], RED)
		ball(m, [-13, 0.82, z], BASALT, [0.85, 0.42, 0.68])
		m.frustum([-13.35, 0.72, z], [1.15, 1.05], [0.9, 0.85], 0.3, ANDESITE)
	})
	m.detail(() => {
		for (const side of [-1, 1]) {
			ball(m, [-13.25, 1.06, z + side * 0.42], WHITE, [0.15, 0.15, 0.1])
			ball(m, [-13.36, 1.07, z + side * 0.45], BLACK, [0.07, 0.07, 0.07])
			for (const dz of [0.18, 0.4])
				m.frustum(
					[-13.82, 0.47, z + side * dz],
					[0.02, 0.02],
					[0.14, 0.14],
					0.26,
					WHITE,
				)
		}
		m.box([-13.75, 0.45, z], [0.45, 0.07, 0.3], RED)
	})
}

function body(m: Mesher) {
	const rise = HIGH / TIERS
	const lip = 0.6
	const rand = random(31)
	for (let i = 0; i < TIERS; i++) {
		const y = i * rise
		// Front talud is laid back so it always stays behind the stair.
		const x0 = -11.8 + i * 4
		const x1 = 13.85 - i * 0.9
		const half = 22 - i * 0.9
		const top0 = x0 + 2.6 * ((rise - lip) / rise)
		const ring = (a: number, b: number, z: number, h: number): Vec3[] => [
			[a, h, -z],
			[b, h, -z],
			[b, h, z],
			[a, h, z],
		]
		m.loft(
			ring(x0, x1, half, y),
			ring(top0, x1 - 0.62, half - 0.62, y + rise - lip),
			REDS[i % 3]!,
		)
		// Cornice: a white tablero with a sunk black and red fillet.
		const cx = (top0 - 0.2 + x1 - 0.42) / 2
		const cw = x1 - 0.42 - (top0 - 0.2)
		const cd = (half - 0.42) * 2
		m.box([cx, y + rise - lip, 0], [cw - 0.14, 0.14, cd - 0.14], BLACK)
		m.box(
			[cx, y + rise - lip + 0.14, 0],
			[cw, lip - 0.14, cd],
			i % 2 ? SHADE : WHITE,
			{
				top: SHADE,
			},
		)
		// Patched and faded paint, rain splash: front flanks, back and ends.
		m.detail(() => {
			const high = rise - lip
			const t = (h: number) => h / high
			const faces: [
				number,
				number,
				(u: number, h: number, out: number) => Vec3,
			][] = [
				[11.2, half - 1, (u, h, o) => [x0 + (top0 - x0) * t(h) - o, y + h, -u]],
				[11.2, half - 1, (u, h, o) => [x0 + (top0 - x0) * t(h) - o, y + h, u]],
				[-half + 1, half - 1, (u, h, o) => [x1 - 0.62 * t(h) + o, y + h, -u]],
				[x0 + 3, x1 - 1, (u, h, o) => [u, y + h, half - 0.62 * t(h) + o]],
				[x0 + 3, x1 - 1, (u, h, o) => [u, y + h, -half + 0.62 * t(h) - o]],
			]
			faces.forEach(([from, to, at], f) => {
				for (let k = 0; k < 7; k++) {
					const w = 0.6 + rand() * 1.6
					const u = from + w / 2 + rand() * Math.max(0, to - from - w)
					const low = k < 3 ? 0.03 : 0.7 + rand() * (high - 1.9)
					const tall = 0.3 + rand() * 0.6
					const points = [
						[-0.5, 0.1],
						[-0.1, 0],
						[0.5, 0.2],
						[0.35, 0.8],
						[0, 1],
						[-0.4, 0.65],
					].map(([a, b]) => at(u + a! * w, low + b! * tall, 0.03 + k * 0.002))
					// Faces that run the other way need the other winding.
					if (f === 0 || f === 4) points.reverse()
					m.face(points, ['#8e3528', '#923729', '#9e3d2e', '#9d4c3b'][k % 4]!)
				}
			})
		})
		// Drain spouts, and the streaks under them.
		for (const z of [-half * 0.72, -half * 0.3, half * 0.3, half * 0.72]) {
			m.made('stone', () =>
				m.box([x1 - 0.3, y + rise - 0.55, z], [0.8, 0.22, 0.34], BASALT),
			)
			m.detail(() => streak(m, y, x1, rise - lip, z, 0.2 + rand() * 0.2))
		}
		m.detail(() => {
			for (const side of [-1, 1])
				for (let k = 0; k < 3; k++) {
					const x = top0 + 1 + rand() * (x1 - top0 - 3)
					m.made('stone', () =>
						m.box(
							[x, y + rise - 0.55, side * (half - 0.35)],
							[0.34, 0.22, 0.8],
							BASALT,
						),
					)
				}
		})
	}
	// Rain splash and grime along the foot of the walls.
	for (const side of [-1, 1]) {
		m.face(
			(side > 0
				? [
						[-11.5, 0.02, 22.04],
						[14, 0.02, 22.04],
						[14, 0.6, 21.97],
						[-11.5, 0.6, 21.97],
					]
				: [
						[14, 0.02, -22.04],
						[-11.5, 0.02, -22.04],
						[-11.5, 0.6, -21.97],
						[14, 0.6, -21.97],
					]) as Vec3[],
			'#7a3d30',
		)
	}
	m.face(
		[
			[14.04, 0.02, 22],
			[14.04, 0.02, -22],
			[13.97, 0.6, -22],
			[13.97, 0.6, 22],
		],
		'#7a3d30',
	)
}

/** A water stain on the battered east wall. */
function streak(
	m: Mesher,
	y: number,
	x1: number,
	high: number,
	z: number,
	w: number,
) {
	const x = (h: number) => x1 - (0.62 * h) / high + 0.035
	m.face(
		[
			[x(0.6), y + 0.6, z + w * 0.5],
			[x(0.6), y + 0.6, z - w * 0.5],
			[x(high), y + high, z - w],
			[x(high), y + high, z + w],
		],
		'#6d352a',
	)
}

function stair(m: Mesher) {
	const rand = random(80)
	m.made('stone', () => {
		for (let i = 0; i < STEPS; i++) {
			const x = FOOT + i * TREAD
			m.box(
				[(x + HEAD + 0.6) / 2, i * RISE, 0],
				[HEAD + 0.6 - x, RISE, STAIR],
				['#b39d8f', '#c4b2a3', '#bba595', '#a99386'][
					Math.floor(rand() * 2) * 2 + (i % 2)
				]!,
			)
		}
	})
	// Worn and stained treads down the middle.
	m.detail(() => {
		for (let i = 1; i < STEPS; i++)
			if (rand() < 0.75)
				m.box(
					[FOOT + i * TREAD + TREAD / 2, (i + 1) * RISE, (rand() - 0.5) * 2.2],
					[TREAD, 0.035, 0.3 + rand() * 1.4],
					i > 60 || rand() < 0.3 ? '#8a5a4c' : '#a8968a',
				)
	})
	// Alfardas of double slope, each ending in a cube.
	const bend = 68 * RISE
	const at = (y: number) => FOOT + (y / RISE) * TREAD
	const knee = at(bend) - 0.15
	for (const side of [-1, 1]) {
		const z = side * (STAIR / 2 + RAIL / 2)
		slab(
			m,
			[
				[FOOT + 0.3, 0],
				[HEAD + 0.6, 0],
				[HEAD + 0.6, HIGH],
				[knee + 0.9, HIGH],
				[knee, bend + 0.45],
				[FOOT + 0.3, 0.75],
			],
			z,
			RAIL,
			WHITE,
		)
		// Red bed sunk in the sloping face.
		slab(
			m,
			[
				[FOOT + 0.75, 1.14],
				[FOOT + 0.75, 1.04],
				[knee - 0.25, bend + 0.22],
				[knee - 0.25, bend + 0.32],
			],
			z,
			RAIL * 0.6,
			RED,
		)
		m.box([HEAD - 0.6, HIGH, z], [2.1, 0.2, RAIL + 0.3], SHADE)
		m.box([HEAD - 0.6, HIGH + 0.2, z], [1.8, 0.95, RAIL], RED)
		m.box([HEAD - 0.6, HIGH + 1.15, z], [2.1, 0.22, RAIL + 0.3], WHITE)
		serpent(m, z)
		brazier(m, [-12.6, 0, side * 12.4], 1.25)
	}
}

/** The black stone image on its man-high altar (Durán). */
function idol(m: Mesher) {
	m.box([9.15, 0, 0], [1.1, 1.45, 3], WHITE)
	m.box([9.15, 1.45, 0], [1.25, 0.15, 3.15], RED)
	m.made('timber', () => m.box([9.15, 1.6, 0], [0.8, 0.21, 1.1], TIMBER))
	const y = 1.81
	m.made('stone', () => {
		for (const side of [-1, 1])
			m.box([9.15, y, side * 0.17], [0.3, 0.55, 0.24], BLACK)
		m.frustum([9.15, y + 0.55, 0], [0.42, 0.82], [0.34, 0.6], 0.6, BLACK)
		ball(m, [9.12, y + 1.38, 0], BLACK, [0.24, 0.27, 0.24])
	})
	m.box([9.12, y + 1.46, 0], [0.52, 0.09, 0.52], GOLD)
	ball(m, [8.92, y + 0.93, 0], GOLD, [0.04, 0.2, 0.2])
	// The mirror fan in the left hand and four darts in the right.
	ball(m, [8.9, y + 0.8, 0.6], GOLD, [0.05, 0.25, 0.25])
	ball(m, [8.87, y + 0.8, 0.6], BLACK, [0.04, 0.14, 0.14])
	for (let i = 0; i < 4; i++) {
		m.box([8.9, y + 0.1, -0.5 - i * 0.07], [0.04, 1.5, 0.035], TIMBER)
		m.round([8.9, y + 1.6, -0.5 - i * 0.07], 0.05, 0, 0.16, WHITE, { sides: 4 })
	}
	for (let i = -4; i <= 4; i++) {
		m.round(
			[9.35, y + 1.45, i * 0.11],
			0.03,
			0.09,
			0.6 - Math.abs(i) * 0.05,
			i % 2 ? GREEN : WHITE,
			{
				sides: 5,
			},
		)
		// Feathered canopy above the head.
		m.box(
			[9.05, 3.72 - (i % 2 ? 0.1 : 0), i * 0.32],
			[1.2, 0.12, 0.3],
			[GREEN, RED, BLUE][(i + 4) % 3]!,
		)
	}
}

function shrine(m: Mesher) {
	const X0 = 6.4
	const X1 = 10.5
	const HALF = 7
	const WALL = 4
	const DOOR = 1.7
	const LINTEL = 2.5
	const mid = (X0 + X1) / 2
	const deep = X1 - X0
	m.box([mid, 0, 0], [deep + 0.3, 0.12, HALF * 2 + 0.3], SHADE)
	m.box([X1 - 0.25, 0, 0], [0.5, WALL, HALF * 2], RED)
	for (const side of [-1, 1]) {
		m.box([mid - 0.25, 0, side * (HALF - 0.25)], [deep - 0.5, WALL, 0.5], RED)
		const w = HALF - 0.5 - DOOR
		const z = side * (DOOR + w / 2)
		m.box([X0 + 0.25, 0, z], [0.5, WALL, w], RED)
		m.box([X0 - 0.04, 0, z], [0.14, 0.7, w + 0.04], BLACK)
		// Painted front: smoking mirrors on a black field.
		m.box([X0 - 0.03, 1.15, z], [0.08, 2, w - 1], BLACK)
		for (const k of [-1, 0, 1]) {
			const pz = z + k * 1.25
			ball(m, [X0 - 0.09, 2.05, pz], OCHRE, [0.05, 0.46, 0.46])
			ball(m, [X0 - 0.14, 2.05, pz], BLACK, [0.04, 0.3, 0.3])
			m.detail(() => {
				for (const [dy, dz, r] of [
					[0.55, 0.12, 0.12],
					[0.75, -0.02, 0.09],
					[-0.6, -0.1, 0.1],
				] as const)
					ball(m, [X0 - 0.09, 2.05 + dy, pz + dz], BLUE, [0.04, r, r])
			})
		}
		// Carved jambs.
		m.made('stone', () =>
			m.box([X0 + 0.2, 0, side * (DOOR + 0.2)], [0.64, LINTEL, 0.4], ANDESITE),
		)
	}
	// Lintel wall over the wide, low door.
	m.box(
		[X0 + 0.25, LINTEL + 0.35, 0],
		[0.5, WALL - LINTEL - 0.35, DOOR * 2],
		RED,
	)
	m.made('timber', () =>
		m.box([X0 + 0.22, LINTEL, 0], [0.62, 0.35, DOOR * 2 + 1], TIMBER),
	)
	// Painted roof beams over the sunk ceiling.
	for (let i = 0; i < 11; i++)
		m.made('timber', () =>
			m.box(
				[mid, WALL - 0.26, -6 + i * 1.2],
				[deep - 0.6, 0.24, 0.28],
				i % 2 ? TIMBER : OCHRE,
			),
		)
	// Feathered hangings round the walls.
	const cloth = [WHITE, BLUE, OCHRE, BLACK, GREEN, WHITE]
	for (let i = 0; i < 12; i++) {
		const z = -6.05 + i * 1.1
		m.box([X1 - 0.56, 0.5, z], [0.08, 2.9, 1], cloth[i % 6]!)
		m.detail(() => {
			m.box([X1 - 0.62, 0.8, z], [0.04, 0.18, 1], RED)
			m.box([X1 - 0.62, 2.9, z], [0.04, 0.3, 1], cloth[(i + 2) % 6]!)
		})
	}
	idol(m)
	// The curtain, drawn part of the way to one side.
	m.made('timber', () =>
		m.box([X0 - 0.06, 2.38, 0], [0.08, 0.08, DOOR * 2], TIMBER),
	)
	for (let i = 0; i < 6; i++) {
		const z = -1.5 + i * 0.36
		const x = X0 + (i % 2 ? 0.02 : -0.06)
		m.box([x, 0.2, z], [0.06, 2.2, 0.36], i % 2 ? '#d8cdb4' : WHITE)
		for (const [y, c] of [
			[0.2, RED],
			[0.55, BLACK],
			[1.95, BLACK],
		] as const)
			m.box([x - 0.05, y, z], [0.03, 0.24, 0.36], c)
		// Woven diamonds.
		for (let k = 0; k < 3; k++) {
			const cy = 0.98 + k * 0.33
			const fx = x - 0.035
			m.face(
				[
					[fx, cy - 0.15, z],
					[fx, cy, z + 0.17],
					[fx, cy + 0.15, z],
					[fx, cy, z - 0.17],
				],
				k % 2 ? OCHRE : RED,
			)
		}
	}
	// Back and ends: a black dado, and mirrors behind the image.
	m.box([X1 + 0.02, 0, 0], [0.08, 0.7, HALF * 2 + 0.04], BLACK)
	for (const side of [-1, 1])
		m.box([mid, 0, side * (HALF + 0.02)], [deep, 0.7, 0.08], BLACK)
	m.box([X1 + 0.01, 1.3, 0], [0.08, 1.7, 11], BLACK)
	for (let k = -3; k <= 3; k++) {
		ball(m, [X1 + 0.07, 2.15, k * 1.5], k % 2 ? WHITE : OCHRE, [0.04, 0.5, 0.5])
		ball(m, [X1 + 0.11, 2.15, k * 1.5], BLACK, [0.03, 0.3, 0.3])
	}
	// Cornice, black attic with star eyes, and the tall crest.
	m.box([mid, WALL, 0], [deep + 0.5, 0.25, HALF * 2 + 0.5], WHITE)
	m.box([mid, WALL + 0.25, 0], [deep + 0.2, 0.2, HALF * 2 + 0.2], RED)
	const attic = WALL + 0.45
	const crest = 3.2
	m.frustum(
		[mid, attic, 0],
		[deep + 0.15, 14.15],
		[deep - 1.1, 12.6],
		crest,
		BLACK,
		{ top: SHADE },
	)
	const star = (x: number, y: number, z: number, flat: Vec3) => {
		ball(m, [x, y, z], WHITE, flat)
		m.detail(() =>
			ball(m, [x, y, z], RED, [flat[0] * 1.3, flat[1] * 0.45, flat[2] * 0.45]),
		)
	}
	for (let row = 0; row < 3; row++) {
		const y = attic + 0.6 + row * 0.95
		const t = (y - attic) / crest
		const inX = ((deep + 0.15) * (1 - t) + (deep - 1.1) * t) / 2
		const inZ = 7.075 * (1 - t) + 6.3 * t
		const count = 10 - (row % 2)
		for (let i = 0; i < count; i++) {
			const z = (i - (count - 1) / 2) * 1.25
			for (const side of [-1, 1])
				star(mid + side * inX, y, z, [0.09, 0.27, 0.27])
		}
		for (let i = 0; i < 2; i++)
			for (const side of [-1, 1])
				star(
					mid - 0.6 + i * 1.2 + (row % 2) * 0.2,
					y,
					side * inZ,
					[0.27, 0.27, 0.09],
				)
	}
	const crown = attic + crest
	m.box([mid, crown, 0], [deep - 0.8, 0.35, 12.9], WHITE)
	m.box([mid, crown + 0.35, 0], [deep - 1.2, 0.2, 12.5], RED)
	const roof = crown + 0.55
	const ex = (deep - 1.5) / 2
	for (let i = 0; i < 8; i++)
		for (const side of [-1, 1])
			merlon(m, [mid + side * ex, roof, -5.8 + i * (11.6 / 7)], 1.05, WHITE)
	for (const x of [-0.55, 0.55])
		for (const side of [-1, 1])
			merlon(m, [mid + x, roof, side * 6.05], 0.9, WHITE, Math.PI / 2)
	m.detail(() => {
		// Soot above the doorway.
		m.box([X0 - 0.03, 2.86, 0], [0.04, 0.8, 2.6], SOOT)
	})
}

function summit(m: Mesher) {
	m.at(0, HIGH, 0, 0, () => {
		shrine(m)
		// Sacrificial stone at the stair head, as on the Great Temple.
		m.made('stone', () =>
			m.frustum([3.5, 0, 0], [0.55, 0.5], [0.4, 0.36], 0.75, BASALT),
		)
		for (const side of [-1, 1]) {
			brazier(m, [5.4, 0, side * 3], 1.15)
			brazier(m, [6.5, 0, side * 12.5], 1.4)
			standard(m, 9.6, 0, side * 9)
			standard(m, 9.6, 0, side * 16.5)
			standard(m, 4, 0, side * 17)
		}
	})
}

export const tezcatlipoca: LandmarkModel = {
	draw(m) {
		body(m)
		stair(m)
		summit(m)
		// Pulque-god head set low at the north end of the front, found in place.
		m.made('stone', () => {
			m.box([-11.55, 0.85, -19.5], [0.34, 0.4, 0.38], BASALT)
			ball(m, [-11.72, 1.05, -19.5], RED, [0.12, 0.17, 0.15])
		})
		m.detail(() => {
			m.box([-11.85, 0.93, -19.5], [0.05, 0.07, 0.22], WHITE)
			for (const side of [-1, 1])
				ball(m, [-11.83, 1.1, -19.5 + side * 0.07], BLACK, [0.03, 0.03, 0.04])
		})
	},
	zones: [
		{
			x: 4.4,
			z: -6.5,
			w: 2.4,
			d: 5,
			y: HIGH,
			people: 2,
			mix: { priest: 1 },
			still: 0.6,
			facing: Math.PI,
		},
		{
			x: 4.4,
			z: 7,
			w: 2.4,
			d: 5,
			y: HIGH,
			people: 1,
			mix: { priest: 1 },
			still: 0.8,
			facing: 0,
		},
		{
			x: -12.9,
			z: 17.5,
			w: 1.8,
			d: 8,
			people: 6,
			mix: { priest: 2, commoner: 3, woman: 1 },
			still: 0.6,
			facing: 0,
		},
		{
			x: -12.9,
			z: -16,
			w: 1.8,
			d: 5,
			people: 3,
			mix: { commoner: 2, porter: 1 },
			still: 0.3,
			facing: 0,
		},
	],
}
