import {
	ConeGeometry,
	LatheGeometry,
	SphereGeometry,
	TorusGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const C = {
	stucco: '#e9e1d0',
	worn: '#d6cab2',
	paving: '#b9ab91',
	basalt: '#6f675e',
	red: '#96382a',
	blue: '#3f7f93',
	green: '#47705a',
	ochre: '#c08a3a',
	black: '#2b2624',
	white: '#f3eee2',
	dark: '#1e1612',
	soot: '#4a3326',
	wood: '#6b4a2f',
	woodEnd: '#c7a57a',
	clay: '#9a5f42',
	clayDark: '#7d4a34',
	water: '#31525a',
	thatch: '#a3854e',
	thatchDark: '#8f733f',
	maguey: '#6f8a6a',
	ember: '#e0762a',
}

type P = [number, number, number]

const DECK = 2.4
const STEPS = 8
/** Centre and radius of the round tower; its door looks west. */
const CX = 3.8
const R = 4.2
const WALL = 4.3
const DOOR = 0.9
const TOP = DECK + WALL
/** The platform: square front, round back. */
const FRONT = -4
const BACK = 7.6

/** Angle 0 faces east. */
const at = (r: number, a: number, y: number): P => [
	CX + Math.cos(a) * r,
	y,
	Math.sin(a) * r,
]
const ring = (r: number, y: number, sides = 40): P[] =>
	Array.from({ length: sides }, (_, i) => at(r, (i / sides) * Math.PI * 2, y))

/** Curved wall between two angles, with closed ends. */
function arc(
	m: Mesher,
	[r0, r1]: [number, number],
	[a0, a1]: [number, number],
	[y0, y1]: [number, number],
	color: string,
	inside = color,
) {
	const sides = Math.max(2, Math.ceil((a1 - a0) * 7))
	for (let i = 0; i < sides; i++) {
		const a = a0 + ((a1 - a0) * i) / sides
		const b = a0 + ((a1 - a0) * (i + 1)) / sides
		m.face([at(r1, b, y0), at(r1, a, y0), at(r1, a, y1), at(r1, b, y1)], color)
		m.face([at(r0, a, y0), at(r0, b, y0), at(r0, b, y1), at(r0, a, y1)], inside)
		m.face([at(r0, a, y1), at(r0, b, y1), at(r1, b, y1), at(r1, a, y1)], color)
		m.face([at(r1, a, y0), at(r1, b, y0), at(r0, b, y0), at(r0, a, y0)], color)
	}
	m.face(
		[at(r1, a0, y0), at(r0, a0, y0), at(r0, a0, y1), at(r1, a0, y1)],
		color,
	)
	m.face(
		[at(r0, a1, y0), at(r1, a1, y0), at(r1, a1, y1), at(r0, a1, y1)],
		color,
	)
}

function platform(m: Mesher) {
	const outline = (grow: number, y: number): P[] => [
		...Array.from({ length: 21 }, (_, i) =>
			at(BACK + grow, (i / 20 - 0.5) * Math.PI, y),
		),
		[FRONT - grow, y, BACK + grow],
		[FRONT - grow, y, -BACK - grow],
	]
	const band = (
		g0: number,
		g1: number,
		y0: number,
		y1: number,
		color: string,
		top = color,
	) => m.loft(outline(g0, y0), outline(g1, y1), color, top)
	m.made('stone', () => band(0.55, 0.5, 0, 0.35, C.basalt))
	band(0.4, 0.15, 0.35, 1.65, C.stucco)
	band(0.45, 0.4, 0.35, 0.75, C.red)
	// Tablero: red frame, black field, white coping.
	band(0.4, 0.4, 1.65, 2.22, C.red)
	band(0.45, 0.45, 1.83, 2.05, C.black)
	band(0.52, 0.52, 2.22, DECK, C.white, C.paving)

	// Stair and balustrades.
	const x0 = FRONT - 3.4
	const rise = DECK / STEPS
	for (let i = 0; i < STEPS; i++) {
		const x = x0 + i * 0.36
		m.box(
			[(x + FRONT) / 2, i * rise, 0],
			[FRONT - x, rise, 6],
			i % 2 ? C.worn : C.stucco,
		)
	}
	for (const side of [-1, 1]) {
		const rail = (x: number, y: number): P[] => [
			[FRONT, y, side * 3.4 - 0.4],
			[x, y, side * 3.4 - 0.4],
			[x, y, side * 3.4 + 0.4],
			[FRONT, y, side * 3.4 + 0.4],
		]
		// loft wants the ring clockwise seen from above.
		m.loft(
			rail(x0 - 0.1, 0).reverse(),
			rail(FRONT - 0.7, 2.4).reverse(),
			C.stucco,
		)
		m.box([FRONT - 0.2, 2.4, side * 3.4], [1.1, 0.55, 0.9], C.red, {
			top: C.worn,
		})
	}
}

/** The doorway as a fanged serpent maw: local x out of the wall, z across. */
function maw(m: Mesher) {
	const fang = (p: P, r: number, h: number, down: boolean) =>
		m.add(new ConeGeometry(r, h, 6), p, C.white, {
			turn: [down ? Math.PI : 0, 0, 0],
		})
	// Upper jaw, snout and palate.
	m.loft(
		[
			[-0.8, 2.45, -2.5],
			[1, 2.45, -1.95],
			[1, 2.45, 1.95],
			[-0.8, 2.45, 2.5],
		],
		[
			[-0.8, WALL, -2.35],
			[0.5, WALL - 0.3, -1.75],
			[0.5, WALL - 0.3, 1.75],
			[-0.8, WALL, 2.35],
		],
		C.green,
	)
	m.box([0.14, 2.36, 0], [1.84, 0.13, 3.95], C.red)
	m.add(
		new TorusGeometry(0.33, 0.17, 6, 12, Math.PI * 1.5),
		[0.96, 3.55, 0],
		C.green,
	)
	for (let i = 0; i < 9; i++)
		fang([0.93, 2.17, -1.28 + i * 0.32], 0.12, 0.38, true)
	for (const side of [-1, 1]) {
		// Eyes under scrolled brows.
		m.add(new SphereGeometry(0.4, 10, 8), [0.56, 3.55, side * 1.25], C.white)
		m.add(new SphereGeometry(0.19, 8, 6), [0.9, 3.55, side * 1.25], C.black)
		m.add(
			new TorusGeometry(0.46, 0.1, 5, 14),
			[0.77, 3.55, side * 1.25],
			C.ochre,
			{ turn: [0, Math.PI / 2, 0] },
		)
		m.box([0.45, 4, side * 1.25], [0.85, 0.24, 1.15], C.red)
		m.add(
			new TorusGeometry(0.27, 0.1, 5, 10, Math.PI * 1.5),
			[0.72, 4.2, side * 1.95],
			C.ochre,
			{ turn: [0, Math.PI / 2, 0] },
		)
		m.add(
			new TorusGeometry(0.14, 0.06, 4, 8),
			[1.02, 2.95, side * 0.42],
			C.red,
			{ turn: [0, Math.PI / 2, 0] },
		)
		// Great fangs, above and below.
		fang([0.92, 1.8, side * 1.6], 0.24, 1.15, true)
		fang([0.92, 0.66, side * 1.38], 0.2, 0.9, false)
		// Jaw hinges as jambs, lined with teeth.
		m.box([-0.15, 0, side * (DOOR + 0.6)], [1.3, 2.45, 0.9], C.green)
		m.box([-0.1, 0, side * (DOOR + 0.1)], [1.3, 2.45, 0.14], C.red)
		m.add(
			new TorusGeometry(0.33, 0.13, 6, 12),
			[0.52, 1.25, side * (DOOR + 0.65)],
			C.ochre,
			{ turn: [0, Math.PI / 2, 0] },
		)
		for (let i = 0; i < 5; i++)
			m.add(
				new ConeGeometry(0.09, 0.32, 5),
				[0.45, 0.45 + i * 0.42, side * (DOOR - 0.1)],
				C.white,
				{ turn: [(side * -Math.PI) / 2, 0, 0] },
			)
		// A fan of long plumes swept back from the head.
		m.made('plant', () => {
			for (let i = 0; i < 9; i++) {
				const tilt = 0.7 - i * 0.17
				m.add(
					new SphereGeometry(1, 6, 4),
					[
						-0.5 - (i % 2) * 0.08,
						3.2 + Math.sin(tilt) * 0.95,
						side * (2.15 + Math.cos(tilt) * 0.95),
					],
					i % 2 ? C.green : '#2f6b5c',
					{ turn: [side * -tilt, 0, 0], scale: [0.07, 0.14, 0.9] },
				)
			}
		})
	}
	m.detail(() => {
		for (let row = 0; row < 3; row++)
			for (let i = 0; i < 8 - row; i++)
				m.add(
					new SphereGeometry(0.2, 6, 4),
					[0.82 - row * 0.19, 3.05 + row * 0.38, (i - (7 - row) / 2) * 0.22],
					row % 2 ? C.blue : C.green,
					{ scale: [0.5, 1, 0.65] },
				)
	})
	// Lower jaw as the threshold, forked tongue over the floor.
	m.box([0.2, 0, 0], [1.9, 0.22, 3.4], C.red)
	for (let i = 0; i < 6; i++)
		fang([1.02, 0.36, -0.8 + i * 0.32], 0.09, 0.3, false)
	m.box([1.5, 0, 0], [0.9, 0.1, 0.9], C.red)
	for (const side of [-1, 1])
		m.frustum([2.35, 0, side * 0.33], [0.95, 0.34], [0.6, 0.08], 0.09, C.red, {
			angle: side * -0.22,
		})
}

/** Big-bellied clay jar; the wide ones stand open and full of water. */
function jar(m: Mesher, x: number, y: number, z: number, s: number, i = 0) {
	const wide = i % 3 === 0
	const profile = (
		wide
			? [
					[0.28, 0],
					[0.52, 0.3],
					[0.55, 0.55],
					[0.45, 0.75],
					[0.5, 0.82],
					[0.4, 0.82],
					[0.38, 0.72],
				]
			: [
					[0.2, 0],
					[0.45, 0.35],
					[0.42, 0.65],
					[0.17, 0.92],
					[0.24, 1.1],
					[0.15, 1.1],
					[0.1, 0.95],
				]
	).map(([r, h]) => new Vector2(r! * s, h! * s))
	m.made('earth', () =>
		m.add(
			new LatheGeometry(profile, 10),
			[x, y, z],
			i % 2 ? C.clayDark : C.clay,
		),
	)
	m.round(
		[x, y + (wide ? 0.66 : 0.94) * s, z],
		0.38 * s * (wide ? 1 : 0.3),
		0.38 * s * (wide ? 1 : 0.3),
		0.03,
		C.water,
		{ sides: 10 },
	)
}

function tower(m: Mesher) {
	const gap = Math.asin((DOOR + 0.2) / R)
	const open: [number, number] = [-Math.PI + gap, Math.PI - gap]
	arc(m, [R - 0.55, R], open, [DECK, TOP], C.stucco, C.soot)
	arc(
		m,
		[R - 0.55, R],
		[Math.PI - gap, Math.PI + gap],
		[DECK + 2.45, TOP],
		C.stucco,
		C.soot,
	)
	arc(m, [R, R + 0.06], open, [DECK, DECK + 0.8], C.red)
	arc(m, [R, R + 0.1], open, [DECK + 0.8, DECK + 0.95], C.black)
	arc(m, [R, R + 0.07], open, [DECK + 3, TOP - 0.3], C.black)
	arc(m, [R, R + 0.14], open, [TOP - 0.3, TOP], C.red)
	for (let i = 0; i < 13; i++) {
		const a = -2.45 + (i * 4.9) / 12
		m.add(
			new TorusGeometry(0.25, 0.07, 4, 10, i % 2 ? Math.PI * 2 : Math.PI * 1.6),
			at(R + 0.11, a, DECK + 3.5),
			i % 2 ? C.blue : C.white,
			{ turn: [0, Math.PI / 2 - a, 0] },
		)
	}
	m.face(ring(R - 0.55, DECK + 0.04).reverse(), '#5b4a3a')
	m.face(ring(R - 0.57, TOP - 0.05), C.dark)
	// The idol on its bench at the back.
	m.made('stone', () => {
		m.box([CX + 2.2, DECK, 0], [1.3, 0.7, 2], C.basalt)
		m.round([CX + 2.2, DECK + 0.7, 0], 0.5, 0.28, 1, C.black, { sides: 10 })
		m.add(new SphereGeometry(0.32, 8, 6), [CX + 2.2, DECK + 1.95, 0], C.black)
	})
	m.add(new ConeGeometry(0.16, 0.55, 6), [CX + 1.8, DECK + 1.83, 0], C.red, {
		turn: [0, 0, Math.PI / 2],
	})
	// Pots and water jars, the near ones seen through the mouth.
	const jars: [number, number, number][] = [
		[-2.2, -1.25, 1.2],
		[-2.1, 1.3, 1.1],
		[-1, -2.1, 1],
		[-0.9, 2.2, 1.25],
		[0.6, -2.5, 0.9],
		[0.5, 2.5, 1],
		[1, -0.9, 0.8],
	]
	jars.forEach(([x, z, s], i) => jar(m, CX + x, DECK, z, s, i))
	m.at(CX - R, DECK, 0, Math.PI, () => maw(m))
}

/** Thatched cone in overlapping courses, with a conch-section finial. */
function roof(m: Mesher) {
	const eave = 5.2
	const tall = 3.7
	const courses = 6
	m.made('timber', () => {
		m.face(ring(eave, TOP + 0.01), '#4a3524')
		arc(
			m,
			[R - 0.1, R + 0.22],
			[-Math.PI, Math.PI],
			[TOP - 0.04, TOP + 0.12],
			C.wood,
		)
		m.detail(() => {
			for (let i = 0; i < 32; i++) {
				const a = ((i + 0.5) / 32) * Math.PI * 2
				const [x, , z] = at(4.7, a, 0)
				m.at(x, TOP - 0.14, z, -a, () =>
					m.box([0, 0, 0], [1.05, 0.14, 0.14], C.wood),
				)
			}
		})
	})
	m.made('thatch', () => {
		const rough = random(31)
		const ragged = (r: number, y: number) =>
			ring(r, y).map(([x, h, z]): P => [x, h + (rough() - 0.5) * 0.15, z])
		const r = (i: number) => eave * (1 - i / (courses + 0.3))
		for (let i = 0; i < courses; i++) {
			const y = TOP + (i * tall) / courses
			m.loft(
				i ? ragged(r(i) + 0.2, y - 0.12) : ring(r(0), y),
				ring(r(i + 1), y + tall / courses),
				i % 2 ? C.thatchDark : C.thatch,
				C.thatch,
			)
		}
		m.detail(() => {
			for (let i = 0; i < 200; i++) {
				const a = rough() * Math.PI * 2
				m.add(
					new ConeGeometry(0.045, 0.25 + rough() * 0.3, 3),
					at(eave - rough() * 0.1, a, TOP - 0.03),
					rough() < 0.5 ? C.thatch : C.thatchDark,
					{ turn: [Math.PI, 0, 0] },
				)
			}
		})
	})
	const apex = TOP + tall
	m.round([CX, apex - 0.45, 0], 0.55, 0.4, 0.45, C.red, { sides: 12 })
	m.round([CX, apex, 0], 0.4, 0.2, 0.45, C.white, { sides: 12 })
	m.add(
		new TorusGeometry(0.34, 0.11, 6, 14, Math.PI * 1.65),
		[CX, apex + 0.8, 0],
		C.white,
		{ turn: [0, Math.PI / 2, -0.5] },
	)
}

/** Seated stone figure with a paper headdress. */
function idol(m: Mesher, x: number, z: number) {
	m.box([x, DECK, z], [0.9, 0.35, 0.9], C.red)
	m.box([x - 0.15, DECK + 0.35, z], [0.75, 0.35, 0.75], C.ochre)
	m.frustum(
		[x + 0.05, DECK + 0.65, z],
		[0.45, 0.65],
		[0.35, 0.5],
		0.65,
		C.black,
	)
	m.box([x, DECK + 1.3, z], [0.45, 0.42, 0.45], C.ochre)
	for (const s of [-1, 1])
		m.box([x - 0.24, DECK + 1.5, z + s * 0.11], [0.05, 0.08, 0.1], C.white)
	m.box([x - 0.24, DECK + 1.36, z], [0.05, 0.08, 0.22], C.red)
	m.box([x, DECK + 1.72, z], [0.3, 0.16, 0.85], C.white)
	m.add(new ConeGeometry(0.25, 0.55, 7), [x, DECK + 2.15, z], C.red)
}

/** A coiled serpent body carved by the door. */
function coil(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		for (let i = 0; i < 3; i++)
			m.add(
				new TorusGeometry(0.48 - i * 0.1, 0.16, 6, 14),
				[x, DECK + 0.16 + i * 0.27, z],
				i % 2 ? C.ochre : C.green,
				{ turn: [Math.PI / 2, 0, 0] },
			)
		m.add(new SphereGeometry(0.25, 8, 6), [x - 0.15, DECK + 1.05, z], C.green, {
			scale: [1.5, 0.8, 1],
		})
	})
	for (const s of [-1, 1])
		m.add(
			new SphereGeometry(0.07, 6, 4),
			[x - 0.35, DECK + 1.14, z + s * 0.19],
			C.white,
		)
	m.box([x - 0.6, DECK + 0.95, z], [0.35, 0.05, 0.1], C.red)
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0.42, 0],
		[0.25, 0.45],
		[0.24, 0.6],
		[0.52, 1.05],
		[0.43, 1.05],
		[0.05, 0.85],
	].map(([r, h]) => new Vector2(r!, h!))
	m.made('earth', () =>
		m.add(new LatheGeometry(profile, 10), [x, y, z], C.clay),
	)
	m.add(new TorusGeometry(0.29, 0.07, 4, 10), [x, y + 0.55, z], C.blue, {
		turn: [Math.PI / 2, 0, 0],
	})
	for (let i = 0; i < 4; i++)
		m.add(
			new ConeGeometry(0.1, 0.32 + (i % 2) * 0.15, 5),
			[x + Math.cos(i * 1.6) * 0.16, y + 1.08, z + Math.sin(i * 1.6) * 0.16],
			C.ember,
		)
}

/** A rick of split logs between two stakes, lying along z. */
function firewood(m: Mesher, x: number, z: number, long: number, seed: number) {
	const rand = random(seed)
	m.made('timber', () =>
		m.frustum([x, 0, z], [2.2, long - 0.5], [1.1, long - 0.5], 1.05, C.soot),
	)
	m.detail(() => logs(m, x, z, long, rand))
}

function logs(
	m: Mesher,
	x: number,
	z: number,
	long: number,
	rand: () => number,
) {
	m.made('timber', () => {
		for (let row = 0; row < 5; row++)
			for (let i = 0; i < 9 - row; i++) {
				const cx = x + (i - (8 - row) / 2) * 0.27
				const y = 0.15 + row * 0.23
				const l = long - rand() * 0.35
				const off = (rand() - 0.5) * 0.25
				const r = 0.11 + rand() * 0.035
				const end = (dz: number): P[] =>
					Array.from({ length: 6 }, (_, k) => {
						const a = (k / 6) * Math.PI * 2
						return [cx + Math.cos(a) * r, y + Math.sin(a) * r, z + off + dz]
					})
				const [a, b] = [end(-l / 2), end(l / 2)]
				for (let k = 0; k < 6; k++) {
					const j = (k + 1) % 6
					m.face([a[k]!, a[j]!, b[j]!, b[k]!], rand() < 0.5 ? C.wood : C.soot)
				}
				m.face(b, C.woodEnd)
				m.face([...a].reverse(), C.woodEnd)
			}
		for (const sx of [-1.3, 1.3])
			for (const sz of [-1, 1])
				m.round([x + sx, 0, z + sz * long * 0.3], 0.07, 0.05, 1.2, C.wood, {
					sides: 5,
				})
	})
}

/** Rosette of stiff, spine-tipped leaves. */
function maguey(m: Mesher, x: number, z: number, s: number) {
	m.made('plant', () => {
		for (let i = 0; i < 13; i++) {
			const a = i * 2.4
			const tilt = 0.15 + (i / 13) * 0.95
			const len = (1.1 + (i % 3) * 0.15) * s
			const out = (Math.sin(tilt) * len) / 2
			m.add(
				new ConeGeometry(0.17 * s, len, 4),
				[
					x + Math.cos(a) * out,
					(Math.cos(tilt) * len) / 2,
					z - Math.sin(a) * out,
				],
				i % 2 ? C.maguey : C.green,
				{ turn: [0, a, -tilt], scale: [0.45, 1, 1] },
			)
		}
	})
}

function court(m: Mesher) {
	m.made('stucco', () => m.box([0, 0, 0], [30, 0.08, 26], C.paving))
	for (const side of [-1, 1]) {
		firewood(m, 9.8, side * 10.9, 2.4, side + 5)
		firewood(m, 6.6, side * 11.2, 2.1, side + 9)
		for (let i = 0; i < 6; i++)
			maguey(
				m,
				-5 + i * 1.75,
				side * (10.6 + (i % 2) * 1.1),
				0.95 + (i % 3) * 0.15,
			)
		maguey(m, 13.3, side * 6.5, 1.2)
		maguey(m, 13.6, side * 3.4, 0.9)
		for (let i = 0; i < 3; i++)
			jar(m, 12.6 + (i % 2) * 0.9, 0.08, side * (8.6 + i * 0.75), 1, i + 1)
		brazier(m, -8.6, 0.08, side * 4.6)
		brazier(m, -3.2, DECK, side * 6.4)
		idol(m, 0, side * 4.6)
		coil(m, -1.4, side * 3.3)
	}
	m.detail(() => {
		// Fallen sticks, ash and the path worn to the stair.
		const rand = random(92)
		m.box([-11.5, 0.08, 0], [7, 0.035, 3], C.worn)
		m.made('timber', () => {
			for (let i = 0; i < 40; i++)
				m.box(
					[5 + rand() * 7, 0.08, (rand() < 0.5 ? -1 : 1) * (9 + rand() * 0.8)],
					[0.5 + rand() * 0.5, 0.07, 0.07],
					C.wood,
					{ angle: rand() * 3 },
				)
		})
		for (const side of [-1, 1])
			m.round([-8.6, 0.08, side * 4.6], 0.9, 0.55, 0.04, '#8a7c69', {
				sides: 9,
			})
	})
}

export const serpentTemple: LandmarkModel = {
	draw(m) {
		court(m)
		platform(m)
		tower(m)
		roof(m)
	},
	zones: [
		{
			x: -11.5,
			z: 0,
			w: 5,
			d: 12,
			y: 0.08,
			people: 6,
			mix: { priest: 0.3, noble: 0.3, commoner: 0.2, porter: 0.2 },
			still: 0.55,
			facing: 0,
		},
		{
			x: -3,
			z: 0,
			w: 1.6,
			d: 4.5,
			y: DECK,
			people: 2,
			mix: { priest: 1 },
			still: 0.8,
			facing: Math.PI,
		},
	],
}
