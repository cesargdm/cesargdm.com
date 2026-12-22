import {
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	SphereGeometry,
	TorusGeometry,
	Vector2,
} from 'three'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const WHITE = '#e9e1d0'
const SHADE = '#d6cbb3'
const BLACK = '#2a2522'
const DARK = '#2e241c'
const BONE = '#d9cfb4'
const LEAF = '#56663a'

// Heights: paved court, then three tiers of the platform.
const FLOOR = 0.12
const TIER = 1.5
const TOP = FLOOR + TIER * 3

type XZ = readonly [x: number, z: number]

const turned = (profile: [number, number][], sides: number) =>
	new LatheGeometry(
		profile.map(([r, y]) => new Vector2(r, y)),
		sides,
	)

/** Walled, paved court with its gate to the west. */
function court(m: Mesher, merlon: string) {
	m.box([0, 0, 0], [19.8, FLOOR, 19.8], SHADE, { top: PAINT.paving })
	const walls: [XZ, XZ][] = [
		[
			[0, -9.7],
			[19.8, 0.4],
		],
		[
			[0, 9.7],
			[19.8, 0.4],
		],
		[
			[9.7, 0],
			[0.4, 19],
		],
		[
			[-9.7, -6],
			[0.4, 7],
		],
		[
			[-9.7, 6],
			[0.4, 7],
		],
	]
	for (const [[x, z], [w, d]] of walls) {
		m.box([x, 0, z], [w, 1.05, d], WHITE)
		m.box([x, 1.05, z], [w + 0.08, 0.14, d + 0.08], RED)
		const along = w > d
		const length = along ? w : d
		const count = Math.floor(length / 1.7)
		for (let i = 0; i < count; i++) {
			const t = ((i + 0.5) / count - 0.5) * length
			m.box(
				[along ? x + t : x, 1.19, along ? z : z + t],
				along ? [0.6, 0.45, 0.22] : [0.22, 0.45, 0.6],
				merlon,
			)
		}
	}
	for (const z of [-2.7, 2.7]) {
		m.box([-9.6, 0, z], [0.6, 2, 0.6], WHITE)
		m.box([-9.6, 2, z], [0.74, 0.25, 0.74], RED)
	}
}

/** One battered tier with its talud moulding and painted cornice. */
function tier(
	m: Mesher,
	i: number,
	x0: number,
	x1: number,
	half: number,
	band: string,
) {
	const y = FLOOR + i * TIER
	const x = (x0 + x1) / 2
	const w = x1 - x0
	m.frustum([x, y, 0], [w, half * 2], [w - 0.5, half * 2 - 0.5], 1.2, WHITE)
	m.box([x, y + 1.2, 0], [w - 0.3, 0.3, half * 2 - 0.3], band, {
		top: PAINT.paving,
	})
}

/** Stair on the west with balustrades that turn upright near the top. */
function stair(m: Mesher, edge: number, rail: string, cap: string) {
	const foot = edge - 4.3
	const steps = 15
	const h = TOP - FLOOR
	for (let i = 0; i < steps; i++) {
		const x = foot + (i / steps) * (edge - foot)
		m.box(
			[(x + edge) / 2, FLOOR + (i / steps) * h, 0],
			[edge - x, h / steps, 3.6],
			i % 2 ? SHADE : WHITE,
		)
	}
	const knee = edge - 1.15
	for (const z of [-2.1, 2.1]) {
		const ring = (xa: number, y: number): [number, number, number][] => [
			[xa, y, z - 0.3],
			[edge + 0.1, y, z - 0.3],
			[edge + 0.1, y, z + 0.3],
			[xa, y, z + 0.3],
		]
		const y = TOP - 0.9
		m.loft(ring(foot - 0.3, FLOOR), ring(knee, y), rail)
		m.box([(knee + edge + 0.1) / 2, y, z], [edge + 0.1 - knee, 1.25, 0.6], rail)
		m.box(
			[(knee + edge + 0.1) / 2, y + 1.25, z],
			[edge - knee + 0.3, 0.18, 0.76],
			cap,
		)
		m.box([foot - 0.35, FLOOR, z], [0.5, 0.35, 0.72], cap)
	}
}

/** Hourglass brazier with its fire. */
function brazier(m: Mesher, x: number, y: number, z: number, color = WHITE) {
	m.add(
		turned(
			[
				[0.36, 0],
				[0.2, 0.42],
				[0.24, 0.55],
				[0.46, 0.95],
				[0.34, 0.95],
			],
			8,
		),
		[x, y, z],
		color,
	)
	m.round([x, y + 0.82, z], 0.38, 0.36, 0.06, BLACK, { sides: 8 })
	m.round([x, y + 0.88, z], 0.22, 0, 0.5, '#d9762c', { sides: 5 })
}

/** Pole with a feather tuft and hanging paper. */
function banner(m: Mesher, x: number, z: number, h: number, paper: string) {
	m.made('timber', () =>
		m.round([x, 0, z], 0.09, 0.06, h, PAINT.timber, { sides: 5 }),
	)
	for (let i = 0; i < 4; i++)
		m.box(
			[x, h - 0.7 - i * 0.56, z + 0.26 + (i % 2) * 0.05],
			[0.04, 0.56, 0.42],
			i % 2 ? WHITE : paper,
		)
	m.round([x, h, z], 0.3, 0, 0.6, paper, { sides: 6 })
}

function tree(m: Mesher, x: number, z: number) {
	m.made('timber', () =>
		m.round([x, 0, z], 0.28, 0.16, 2.8, PAINT.timber, { sides: 6 }),
	)
	m.made('plant', () => {
		for (const [dx, y, dz, r] of [
			[0, 3.6, 0, 1.35],
			[0.7, 2.9, 0.4, 0.9],
			[-0.6, 3, -0.5, 0.85],
			[0.1, 4.6, -0.1, 0.85],
		] as const)
			m.add(new IcosahedronGeometry(r, 0), [x + dx, y, z + dz], LEAF, {
				scale: [1, 0.8, 1],
			})
	})
}

/** Flat-roofed house of the priests: a real doorway north onto the court. */
function priests(m: Mesher, paint: string) {
	const back = 9.35
	const front = 7
	const mid = (back + front) / 2
	m.box([-3, FLOOR, mid], [5.9, 0.2, back - front - 0.1], PAINT.stone)
	m.box([-3, FLOOR, back - 0.2], [6, 2.5, 0.4], WHITE)
	for (const x of [-5.8, -0.2])
		m.box([x, FLOOR, mid - 0.2], [0.4, 2.5, back - front - 0.4], WHITE)
	m.box([-5.05, FLOOR, front + 0.2], [1.1, 2.5, 0.4], WHITE)
	m.box([-1.85, FLOOR, front + 0.2], [2.9, 2.5, 0.4], WHITE)
	m.box([-3, FLOOR + 0.2, back - 0.42], [5.2, 2.2, 0.04], DARK)
	m.made('timber', () => {
		m.box([-3.9, FLOOR + 1.95, front + 0.18], [1.5, 0.22, 0.48], PAINT.timber)
		for (let i = 0; i < 6; i++)
			m.box(
				[-5.5 + i, FLOOR + 2.2, front - 0.05],
				[0.18, 0.18, 0.5],
				PAINT.timber,
			)
	})
	m.box([-3, FLOOR + 2.5, mid], [6.2, 0.22, back - front + 0.1], paint, {
		top: PAINT.roof,
	})
	for (const z of [front + 0.1, back - 0.15])
		m.box([-3, FLOOR + 2.72, z], [6.2, 0.28, 0.25], WHITE)
	for (const x of [-5.95, -0.05])
		m.box([x, FLOOR + 2.72, mid], [0.25, 0.28, back - front - 0.45], WHITE)
}

/** Square sanctuary: open doorway west, painted walls, tall sloping crest. */
function sanctuary(m: Mesher, wall: string, jamb: string) {
	const x0 = 1.9
	const x1 = 5.9
	const x = (x0 + x1) / 2
	m.box([x, TOP, 0], [x1 - x0 + 0.5, 0.25, 5.3], PAINT.stone)
	const y = TOP + 0.25
	m.box([x1 - 0.25, y, 0], [0.5, 2.5, 4.8], WHITE)
	m.box([x1 + 0.02, y, 0], [0.06, 0.6, 4.8], wall)
	for (const side of [-1, 1]) {
		m.box([x, y, side * 2.15], [x1 - x0 - 1, 2.5, 0.5], WHITE)
		m.box([x, y, side * 2.42], [x1 - x0 - 1, 0.6, 0.06], wall)
		m.box([x0 + 0.25, y, side * 1.63], [0.5, 2.5, 1.54], WHITE)
		m.box([x0 - 0.02, y, side * 1.02], [0.12, 2.1, 0.32], jamb)
		m.box([x0 - 0.02, y, side * 1.85], [0.06, 0.6, 1.1], wall)
	}
	m.box([x0 + 0.25, y + 2.1, 0], [0.5, 0.4, 1.72], WHITE)
	m.box([x1 - 0.52, y, 0], [0.04, 2.3, 3.8], DARK)
	// The god's image on its bench, seen through the door.
	m.box([x1 - 0.9, y, 0], [0.7, 0.55, 1.3], SHADE)
	m.box([x1 - 0.9, y + 0.55, 0], [0.45, 0.75, 0.7], wall)
	m.box([x1 - 0.9, y + 1.3, 0], [0.4, 0.4, 0.45], OCHRE)
	m.made('timber', () =>
		m.box([x0 - 0.05, y + 2.1, 0], [0.16, 0.22, 2.5], PAINT.timber),
	)
	m.box([x, y + 2.5, 0], [x1 - x0 + 0.5, 0.3, 5.3], jamb)
}

/** The roof crest over a sanctuary; returns its west face x at a height 0..1. */
function crest(m: Mesher, color: string, band: string, merlon: string) {
	const y = TOP + 3.05
	const h = 3
	m.frustum([3.9, y, 0], [4.2, 5], [2.4, 3.6], h, color, { top: PAINT.roof })
	m.box([3.9, y + h, 0], [2.7, 0.28, 3.9], band)
	for (let i = 0; i < 4; i++) {
		const z = (i - 1.5) * 1.05
		// Stepped merlon.
		m.box([2.75, y + h + 0.28, z], [0.24, 0.35, 0.7], merlon)
		m.box([2.75, y + h + 0.63, z], [0.24, 0.35, 0.34], merlon)
	}
	return (t: number) => ({ x: 1.8 + 0.9 * t, y: y + h * t })
}

function huitzilopochtli(m: Mesher) {
	court(m, WHITE)
	for (let i = 0; i < 3; i++)
		tier(m, i, -2.4 + i * 0.55, 8.4 - i * 0.55, 6 - i * 0.6, RED)
	stair(m, -0.9, WHITE, RED)
	sanctuary(m, RED, RED)
	const face = crest(m, RED, BLACK, WHITE)
	const low = face(0.3)
	const high = face(0.68)
	m.box([face(0.3).x - 0.02, low.y - 0.32, 0], [0.12, 0.64, 4], BLACK)
	for (let i = 0; i < 6; i++) {
		const z = (i - 2.5) * 0.62
		m.add(new SphereGeometry(0.22, 6, 4), [low.x - 0.14, low.y, z], BONE)
		m.box([low.x - 0.36, low.y, z], [0.04, 0.08, 0.22], BLACK)
	}
	for (let i = 0; i < 4; i++)
		m.add(
			new CylinderGeometry(0.2, 0.2, 0.3, 6),
			[high.x, high.y, (i - 1.5) * 0.85],
			WHITE,
			{ turn: [0, 0, Math.PI / 2] },
		)
	// Sacrificial stone before the door.
	m.made('stone', () =>
		m.frustum([0.3, TOP, 0], [0.55, 0.8], [0.3, 0.55], 0.6, '#6f685e'),
	)
	for (const z of [-3.2, 3.2]) brazier(m, 0, TOP, z)
	for (const z of [-3, 3]) brazier(m, -7.2, FLOOR, z * 1.6)
	for (const z of [-3.6, 3.6]) banner(m, 7, z, TOP + 4.5, RED)
	// A small skull rack in the north yard.
	m.made('timber', () => {
		for (const x of [3, 5, 7])
			m.box([x, FLOOR, -8], [0.18, 1.9, 0.18], PAINT.timber)
		for (const y of [1.1, 1.7]) {
			m.box([5, y, -8], [4.2, 0.08, 0.08], PAINT.timber)
			for (let i = 0; i < 6; i++)
				m.box([3.35 + i * 0.66, y - 0.1, -8], [0.28, 0.3, 0.3], BONE)
		}
	})
	m.box([5, 0, -8], [4.6, 0.35, 0.9], PAINT.stone)
	priests(m, RED)
	tree(m, -7.6, -7.6)
}

function tlaloc(m: Mesher) {
	court(m, BLUE)
	for (let i = 0; i < 3; i++)
		tier(m, i, -2.4 + i * 0.55, 8.4 - i * 0.55, 6 - i * 0.6, BLUE)
	stair(m, -0.9, WHITE, BLUE)
	sanctuary(m, BLUE, BLUE)
	const face = crest(m, WHITE, BLUE, BLUE)
	// Blue and white stripes, as on the Tlaloc side of the Templo Mayor.
	const foot = face(0)
	const head = face(0.55)
	for (let i = 0; i < 6; i++) {
		const z = (i - 2.5) * 0.72
		m.face(
			[
				[foot.x - 0.04, foot.y, z - 0.19],
				[foot.x - 0.04, foot.y, z + 0.19],
				[head.x - 0.04, head.y, z + 0.17],
				[head.x - 0.04, head.y, z - 0.17],
			],
			BLUE,
		)
	}
	// The god's ringed eyes.
	const eyes = face(0.76)
	for (const z of [-0.65, 0.65])
		m.add(
			new TorusGeometry(0.4, 0.13, 4, 10),
			[eyes.x - 0.08, eyes.y, z],
			BLUE,
			{
				turn: [0, Math.PI / 2, 0],
			},
		)
	// Rain-god jars at the foot of the stair.
	for (const z of [-3.2, 3.2]) {
		const x = -5
		m.add(
			turned(
				[
					[0.34, 0],
					[0.62, 0.45],
					[0.55, 0.9],
					[0.32, 1.1],
					[0.46, 1.38],
					[0.34, 1.38],
				],
				9,
			),
			[x, FLOOR, z],
			BLUE,
		)
		for (const side of [-0.22, 0.22])
			m.add(
				new TorusGeometry(0.15, 0.05, 3, 8),
				[x - 0.57, FLOOR + 0.82, z + side],
				WHITE,
				{ turn: [0, Math.PI / 2, 0] },
			)
		m.box([x - 0.6, FLOOR + 0.48, z], [0.1, 0.14, 0.5], WHITE)
	}
	// Reclining offering figure on the landing.
	m.made('stone', () => {
		const stone = '#8c8272'
		m.box([0.5, TOP, 0], [0.75, 0.16, 1.9], stone)
		m.box([0.5, TOP + 0.16, -0.1], [0.45, 0.28, 0.9], stone)
		m.box([0.5, TOP + 0.16, 0.55], [0.4, 0.62, 0.34], stone)
		m.box([0.45, TOP + 0.78, 0.6], [0.4, 0.34, 0.36], stone)
		m.box([0.5, TOP + 0.16, -0.7], [0.4, 0.5, 0.3], stone)
		m.round([0.45, TOP + 0.44, 0.1], 0.2, 0.24, 0.12, RED, { sides: 8 })
	})
	for (const z of [-3.2, 3.2]) brazier(m, 0, TOP, z, BLUE)
	for (const z of [-4.8, 4.8]) banner(m, -8.3, z, 5, BLUE)
	priests(m, BLUE)
	tree(m, 6.8, -7.8)
	tree(m, -7.6, -7.6)
}

/** Round temple of the wind behind a square front, with a conical roof. */
function ehecatl(m: Mesher) {
	court(m, WHITE)
	const cx = 3.4
	for (let i = 0; i < 3; i++) {
		tier(m, i, -2.4 + i * 0.55, cx, 4.6 - i * 0.45, BLACK)
		const y = FLOOR + i * TIER
		const r = 5.7 - i * 0.65
		m.round([cx, y, 0], r, r - 0.25, 1.2, WHITE, { sides: 20 })
		m.round([cx, y + 1.2, 0], r - 0.1, r - 0.1, 0.3, BLACK, {
			sides: 20,
			top: PAINT.paving,
		})
	}
	stair(m, -0.9, WHITE, RED)

	const sides = 18
	const h = 2.9
	const at = (r: number, a: number, y: number): [number, number, number] => [
		cx + Math.cos(a) * r,
		y,
		Math.sin(a) * r,
	]
	m.round([cx, TOP, 0], 3.05, 3.05, 0.25, PAINT.stone, { sides })
	const y = TOP + 0.25
	// Segment 8 and 9 are left open: they look due west.
	for (let i = 0; i < sides; i++) {
		if (i === 8 || i === 9) continue
		const a = (i / sides) * Math.PI * 2
		const b = ((i + 1) / sides) * Math.PI * 2
		m.face(
			[at(2.7, b, y), at(2.7, a, y), at(2.7, a, y + h), at(2.7, b, y + h)],
			WHITE,
		)
		m.face(
			[at(2.3, a, y), at(2.3, b, y), at(2.3, b, y + h), at(2.3, a, y + h)],
			DARK,
		)
		for (const [low, color] of [
			[0, RED],
			[2.45, BLACK],
		] as const)
			m.face(
				[
					at(2.74, b, y + low),
					at(2.74, a, y + low),
					at(2.74, a, y + low + 0.45),
					at(2.74, b, y + low + 0.45),
				],
				color,
			)
	}
	// Doorway as the serpent's open mouth (Duran on Quetzalcoatl's temple).
	const door = cx - 2.66
	for (const side of [-1, 1]) {
		m.box([door - 0.1, y, side * 1.1], [0.55, 2.2, 0.45], RED)
		m.box([door - 0.25, y + 2.45, side * 0.85], [0.4, 0.5, 0.5], WHITE)
		m.box([door - 0.47, y + 2.6, side * 0.85], [0.06, 0.22, 0.22], BLACK)
		for (const z of [0.35, 0.7])
			m.round([door - 0.28, y + 1.8, side * z], 0, 0.1, 0.32, BONE, {
				sides: 4,
			})
		m.round([door - 0.4, y, side * 0.8], 0.11, 0, 0.45, BONE, { sides: 4 })
	}
	m.box([door - 0.1, y + 2.1, 0], [0.6, 0.95, 2.65], OCHRE)
	m.box([door - 0.5, y - 0.02, 0], [0.8, 0.1, 1.4], RED)
	m.box([cx + 1.2, y, 0], [0.6, 1.2, 0.8], OCHRE)

	m.round([cx, y + h, 0], 3.15, 3.15, 0.25, RED, { sides })
	m.made('thatch', () => {
		m.round([cx, y + h + 0.25, 0], 3.35, 2.1, 1.5, PAINT.thatch, { sides })
		m.round([cx, y + h + 1.75, 0], 2.3, 0.25, 2.3, '#96794a', { sides })
	})
	m.round([cx, y + h + 3.95, 0], 0.34, 0.2, 0.45, RED, { sides: 8 })
	m.round([cx, y + h + 4.4, 0], 0.2, 0, 0.7, BONE, { sides: 6 })

	for (const z of [-2.9, 2.9]) brazier(m, -0.3, TOP, z)
	for (const z of [-4.6, 4.6]) brazier(m, -6.8, FLOOR, z)
	banner(m, -7.4, 7.8, 5.5, BLACK)
	banner(m, -8.3, -4.8, 5, RED)
	priests(m, BLACK)
	tree(m, -7.6, -7.6)
}

export const temple: HouseModel = {
	w: 20,
	d: 20,
	variants: [huitzilopochtli, tlaloc, ehecatl],
	plain(m) {
		m.frustum([3, 0, 0], [10.8, 12], [10.2, 11.4], 2.3, WHITE, {
			top: PAINT.paving,
		})
		m.frustum([3.2, 2.3, 0], [9.4, 10.6], [8.8, 10], 2.3, WHITE, { top: RED })
		m.frustum([-3, 0, 0], [4.6, 4.8], [0.2, 4.8], TOP, SHADE)
		m.box([3.9, TOP, 0], [4, 3, 4.8], WHITE)
		m.frustum([3.9, TOP + 3, 0], [4.4, 5.2], [2.4, 3.6], 3.4, SHADE, {
			top: RED,
		})
		m.box([-3, 0, 8.2], [6, 3, 2.35], WHITE, { top: PAINT.roof })
	},
	// People of the ward before the stair and youths sweeping the north yard.
	zones: [
		{
			x: -7.7,
			z: 0,
			w: 2,
			d: 5,
			y: FLOOR,
			people: 4,
			mix: { priest: 2, commoner: 2, woman: 2 },
			still: 0.6,
			facing: 0,
		},
		{
			x: -2.5,
			z: -7.8,
			w: 6,
			d: 2,
			y: FLOOR,
			people: 2,
			mix: { priest: 1, commoner: 1 },
			still: 0.3,
		},
	],
}
