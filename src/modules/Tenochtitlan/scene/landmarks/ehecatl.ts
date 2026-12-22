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
	wood: '#6b4a2f',
	thatch: '#a3854e',
	thatchDark: '#977a46',
	ember: '#e0762a',
}

type P = [number, number, number]

/** Excavated: front about 34 m north-south, round body about 18 m across (INAH). */
const FRONT = 34
const ROUND = 9
const CX = -8.8
/** Durán gives the temple sixty steps: 8 up the basal terrace, 52 above it. */
const RISE = 0.225
const BASE = RISE * 8
const DECK = RISE * 60
const HEAD = 5
const FOOT = 15.6
const STAIR = 11
const CELLA = 5
const WALL = 4.4
const DOOR = 1.35

/** A ring of points; angle 0 faces east. */
const ring = (r: number, y: number, sides: number, cx = CX): P[] =>
	Array.from({ length: sides }, (_, i) => {
		const a = (i / sides) * Math.PI * 2
		return [cx + Math.cos(a) * r, y, Math.sin(a) * r]
	})

/** Curved wall between angles `a0` and `a1`, with closed ends. */
function arc(
	m: Mesher,
	[r0, r1]: [number, number],
	[a0, a1]: [number, number],
	[y0, y1]: [number, number],
	color: string,
	sides: number,
	inside = color,
) {
	const at = (r: number, a: number, y: number): P => [
		CX + Math.cos(a) * r,
		y,
		Math.sin(a) * r,
	]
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

/** Patched and rain-streaked lime on a battered round face. */
function weathering(
	m: Mesher,
	low: number,
	high: number,
	y0: number,
	y1: number,
	seed: number,
) {
	const rand = random(Math.round(seed))
	const at = (a: number, y: number, sides = 48): P => {
		// Follow the flat facets of the 48-sided body, 3.5 cm proud.
		const step = (Math.PI * 2) / sides
		const off = a - (Math.floor(a / step) + 0.5) * step
		const r =
			((low + ((high - low) * (y - y0 + 0.55)) / (y1 - y0 + 0.55)) *
				Math.cos(step / 2)) /
				Math.cos(off) +
			0.035
		return [CX + Math.cos(a) * r, y, Math.sin(a) * r]
	}
	const step = (Math.PI * 2) / 48
	for (let i = 0; i < 48; i++) {
		if (rand() < 0.35) continue
		const a = i * step
		const top = y0 + 0.15 + rand() * (y1 - y0) * 0.22
		m.face(
			[
				at(a + step, y0),
				at(a, y0),
				at(a, top),
				at(a + step, top - rand() * 0.2),
			],
			rand() < 0.5 ? C.worn : '#ddd2bc',
		)
	}
	m.detail(() => {
		for (let i = 0; i < 40; i++) {
			const face = Math.floor(rand() * 48) * step
			const a = face + step * (0.2 + rand() * 0.5)
			const b = a + step * 0.12
			const from = y1 - 0.1 - rand() * (y1 - y0) * 0.4
			m.face(
				[at(b, from), at(a, from), at(a, y1 - 0.02), at(b, y1 - 0.02)],
				C.worn,
			)
		}
	})
}

/** The two round bodies, separated by a 1.1 m ledge, then the shrine's plinth. */
function drum(m: Mesher) {
	const tiers = [
		[ROUND, 8.45, 0, 6.2],
		[7.35, 6.95, 6.2, 10.6],
		[6.65, 6.4, 10.6, DECK],
	] as const
	for (const [low, high, y0, y1] of tiers) {
		const lip = 0.75
		const mid = high + ((low - high) * lip) / (y1 - y0)
		m.loft(ring(low, y0, 48), ring(mid, y1 - lip, 48), C.stucco)
		// Dado, then a projecting tablero with a red frame and a black field.
		m.loft(
			ring(low + 0.05, y0, 48),
			ring(low - 0.02, y0 + 0.55, 48),
			C.red,
			C.red,
		)
		m.loft(
			ring(mid + 0.25, y1 - lip, 48),
			ring(mid + 0.25, y1 - 0.14, 48),
			C.red,
		)
		m.loft(
			ring(mid + 0.32, y1 - 0.14, 48),
			ring(mid + 0.32, y1, 48),
			C.white,
			C.paving,
		)
		weathering(m, low, mid, y0 + 0.55, y1 - lip, y0 * 7 + 3)
		for (let i = 0; i < 24; i++) {
			const a = ((i + 0.5) / 24) * Math.PI * 2
			arc(
				m,
				[mid + 0.2, mid + 0.29],
				[a - 0.09, a + 0.09],
				[y1 - lip + 0.1, y1 - 0.24],
				C.black,
				2,
			)
			m.detail(() => {
				m.add(
					new TorusGeometry(0.13, 0.045, 4, 10),
					[
						CX + Math.cos(a) * (mid + 0.33),
						y1 - lip / 2 - 0.07,
						Math.sin(a) * (mid + 0.33),
					],
					C.white,
					{ turn: [0, Math.PI / 2 - a, 0] },
				)
			})
		}
	}
}

/** Rectangular front: a basal terrace and three battered tiers behind the stair. */
function front(m: Mesher) {
	const x0 = -3
	const x1 = 17.9
	m.frustum(
		[(x0 + x1) / 2, 0, 0],
		[x1 - x0, FRONT],
		[x1 - x0 - 0.5, FRONT - 0.5],
		BASE - 0.24,
		C.stucco,
	)
	m.box(
		[(x0 + x1) / 2, BASE - 0.24, 0],
		[x1 - x0 - 0.3, 0.24, FRONT - 0.3],
		C.worn,
		{ top: C.paving },
	)
	m.box([(x0 + x1) / 2, 0, 0], [x1 - x0 + 0.08, 0.3, FRONT + 0.08], C.basalt)
	m.box(
		[(x0 + x1) / 2, BASE - 0.6, 0],
		[x1 - x0 - 0.04, 0.3, FRONT - 0.04],
		C.red,
	)
	const rise = (DECK - BASE) / 3
	const tiers = [
		[9.4, 8.5, 12.8, 12],
		[7.5, 6.6, 11.2, 10.4],
		[5.7, HEAD, 9.7, 9],
	] as const
	tiers.forEach(([low, high, wide, narrow], i) => {
		const y = BASE + i * rise
		const back = -7
		const slab = (x: number, half: number, at: number): P[] => [
			[back, at, -half],
			[x, at, -half],
			[x, at, half],
			[back, at, half],
		]
		const lip = 0.55
		const k = 1 - lip / rise
		const xm = low + (high - low) * k
		const zm = wide + (narrow - wide) * k
		m.loft(slab(low, wide, y), slab(xm, zm, y + rise - lip), C.stucco)
		m.loft(
			slab(low + 0.06, wide + 0.06, y),
			slab(low - 0.05, wide - 0.05, y + 0.5),
			C.red,
		)
		m.loft(
			slab(xm + 0.22, zm + 0.22, y + rise - lip),
			slab(xm + 0.22, zm + 0.22, y + rise - 0.12),
			C.red,
		)
		m.loft(
			slab(xm + 0.3, zm + 0.3, y + rise - 0.12),
			slab(xm + 0.3, zm + 0.3, y + rise),
			C.white,
			C.paving,
		)
		m.detail(() => {
			// Clay drain spouts and the streaks under them.
			for (const side of [-1, 1])
				for (const x of [-2, 3]) {
					m.box(
						[x, y + rise - 0.5, side * (zm + 0.35)],
						[0.22, 0.16, 0.55],
						C.basalt,
					)
					const zAt = (h: number) =>
						side * (wide + ((narrow - wide) * h) / rise + 0.035)
					const streak: P[] = [
						[x - 0.3 * side, y + 1.7, zAt(1.7)],
						[x + 0.22 * side, y + 2, zAt(2)],
						[x + 0.08 * side, y + rise - 0.6, zAt(rise - 0.6)],
						[x - 0.08 * side, y + rise - 0.6, zAt(rise - 0.6)],
					]
					m.face(streak, '#ddd3bf')
				}
		})
	})
}

/** A balustrade along the stair, with the steeper upper stretch and cube of Mexica temples. */
function alfarda(
	m: Mesher,
	z: number,
	half: number,
	y0: number,
	y1: number,
	x0: number,
	x1: number,
) {
	const knee = y1 - (y1 - y0) * 0.16
	const kx = x0 + (x1 - x0) * 0.84
	const side = (x: number, y: number): P[] => [
		[x1 - 0.8, y, z - half],
		[x, y, z - half],
		[x, y, z + half],
		[x1 - 0.8, y, z + half],
	]
	m.loft(side(x0 + 0.55, y0), side(kx + 0.5, knee + 0.45), C.stucco)
	m.box(
		[(kx + x1 - 0.3) / 2, knee + 0.45, z],
		[kx - x1 + 1.3, y1 - knee - 0.1, half * 2 + 0.12],
		C.stucco,
	)
	m.box(
		[(kx + x1 - 0.3) / 2, y1 + 0.35, z],
		[kx - x1 + 1.55, 0.3, half * 2 + 0.35],
		C.red,
		{ top: C.worn },
	)
}

function stair(m: Mesher) {
	const flight = (
		count: number,
		x0: number,
		x1: number,
		y0: number,
		width: number,
	) => {
		const tread = (x0 - x1) / count
		for (let i = 0; i < count; i++) {
			const x = x0 - i * tread
			m.box(
				[(x + x1 - 0.8) / 2, y0 + i * RISE, 0],
				[x - x1 + 0.8, RISE, width],
				i % 2 ? C.worn : C.stucco,
			)
			m.detail(() =>
				m.box(
					[x + 0.015, y0 + i * RISE, 0],
					[0.05, 0.05, width * 0.55],
					C.worn,
				),
			)
		}
	}
	flight(8, 17.95, FOOT + 0.3, 0, STAIR + 2)
	flight(52, FOOT, HEAD, BASE, STAIR)
	for (const side of [-1, 1])
		alfarda(m, side * (STAIR / 2 + 0.55), 0.55, BASE, DECK, FOOT, HEAD)
}

/** Flared clay or stone brazier with its fire. */
function brazier(m: Mesher, x: number, y: number, z: number, s = 1) {
	const profile = [
		[0.42, 0],
		[0.26, 0.45],
		[0.24, 0.6],
		[0.52, 1.05],
		[0.45, 1.05],
		[0.05, 0.85],
	].map(([r, h]) => new Vector2(r! * s, h! * s))
	m.made('earth', () =>
		m.add(new LatheGeometry(profile, 10), [x, y, z], '#9a5f42'),
	)
	m.add(
		new TorusGeometry(0.29 * s, 0.07 * s, 4, 10),
		[x, y + 0.55 * s, z],
		C.blue,
		{ turn: [Math.PI / 2, 0, 0] },
	)
	m.detail(() => {
		m.round([x, y + 0.86 * s, z], 0.42 * s, 0.36 * s, 0.1, C.black, {
			sides: 10,
		})
		for (let i = 0; i < 5; i++)
			m.add(
				new ConeGeometry(0.09 * s, (0.3 + (i % 3) * 0.12) * s, 5),
				[
					x + Math.cos(i * 1.26) * 0.18 * s,
					y + 1.08 * s,
					z + Math.sin(i * 1.26) * 0.18 * s,
				],
				C.ember,
			)
	})
}

/** Pole with a paper banner spattered with rubber. */
function standard(m: Mesher, x: number, y: number, z: number) {
	m.made('stone', () => m.box([x, y, z], [0.5, 0.45, 0.5], C.basalt))
	m.made('timber', () =>
		m.round([x, y + 0.4, z], 0.07, 0.05, 4.2, C.wood, { sides: 6 }),
	)
	m.box([x, y + 2.2, z + 0.45], [0.04, 2.1, 0.7], C.white)
	m.detail(() => {
		for (let i = 0; i < 5; i++)
			m.box(
				[x, y + 2.4 + i * 0.36, z + 0.3 + (i % 2) * 0.28],
				[0.09, 0.14, 0.14],
				C.black,
			)
	})
	m.made('plant', () =>
		m.add(new ConeGeometry(0.22, 0.8, 7), [x, y + 4.9, z], C.green),
	)
}

/** The doorway as the open maw of the feathered serpent, in the frame of the threshold: x out, z across. */
function maw(m: Mesher) {
	const tooth = (at: P, r: number, h: number, down: boolean, lean = 0) =>
		m.add(new ConeGeometry(r, h, 6), at, C.white, {
			turn: [0, 0, (down ? Math.PI : 0) + lean],
		})
	// Upper jaw and snout.
	m.loft(
		[
			[-0.35, 2.65, -2.35],
			[1.2, 2.65, -1.75],
			[1.2, 2.65, 1.75],
			[-0.35, 2.65, 2.35],
		],
		[
			[-0.35, 3.75, -2.2],
			[0.85, 3.4, -1.55],
			[0.85, 3.4, 1.55],
			[-0.35, 3.75, 2.2],
		],
		C.green,
	)
	m.box([0.42, 2.58, 0], [1.66, 0.14, 3.6], C.red)
	// Curled snout.
	m.add(
		new TorusGeometry(0.34, 0.17, 6, 12, Math.PI * 1.5),
		[1.12, 3.55, 0],
		C.green,
	)
	for (let i = 0; i < 8; i++)
		tooth([1.12, 2.42, -1.33 + i * 0.38], 0.13, 0.34, true)
	for (const side of [-1, 1]) {
		m.add(new SphereGeometry(0.29, 10, 8), [0.55, 3.72, side * 1.22], C.ochre)
		m.add(new SphereGeometry(0.13, 8, 6), [0.82, 3.7, side * 1.22], C.black)
		// Heavy scrolled brow of Mexica serpents.
		m.box([0.55, 3.9, side * 1.22], [0.75, 0.22, 0.95], C.green)
		m.add(
			new TorusGeometry(0.26, 0.1, 5, 10, Math.PI * 1.5),
			[0.8, 4.12, side * 1.68],
			C.green,
			{ turn: [0, Math.PI / 2, 0] },
		)
		// Nostril.
		m.add(
			new TorusGeometry(0.15, 0.06, 4, 8),
			[1.19, 3.08, side * 0.55],
			C.red,
			{ turn: [0, Math.PI / 2, 0] },
		)
		// Curved fangs.
		tooth([1.12, 2.15, side * 1.6], 0.2, 0.95, true)
		tooth([1.02, 1.6, side * 1.57], 0.09, 0.4, true, -0.45)
		// Jaw hinges as jambs.
		m.box([0.12, 0, side * (DOOR + 0.45)], [0.75, 2.7, 0.65], C.green)
		m.box([0.2, 0, side * (DOOR + 0.17)], [0.65, 2.65, 0.14], C.red)
		m.add(
			new TorusGeometry(0.25, 0.1, 6, 10),
			[0.52, 1.5, side * (DOOR + 0.55)],
			C.ochre,
			{ turn: [0, Math.PI / 2, 0] },
		)
		for (let i = 0; i < 4; i++)
			m.add(
				new ConeGeometry(0.09, 0.3, 5),
				[0.42, 0.55 + i * 0.55, side * (DOOR + 0.02)],
				C.white,
				{ turn: [side * (-Math.PI / 2), 0, 0] },
			)
		// Lower fangs.
		tooth([1.25, 0.6, side * 1.45], 0.17, 0.75, false)
		// Quetzal plumes swept back from the head.
		m.made('plant', () => {
			for (let i = 0; i < 6; i++)
				m.add(
					new ConeGeometry(0.17, 1.5 - i * 0.08, 5),
					[0.1, 3.9 - i * 0.55, side * (2.45 + Math.sin(i) * 0.1)],
					i % 2 ? C.green : C.blue,
					{
						turn: [side * (1.15 + i * 0.12), 0, 0],
						scale: [0.5, 1, 1],
					},
				)
		})
	}
	m.detail(() => {
		// Carved feather scales over the brow and snout.
		for (let row = 0; row < 3; row++)
			for (let i = 0; i < 7 - row; i++)
				m.add(
					new SphereGeometry(0.21, 6, 4),
					[0.75 - row * 0.3, 3.55 + row * 0.11, (i - (6 - row) / 2) * 0.27],
					row % 2 ? C.blue : C.green,
					{ scale: [1.3, 0.4, 0.65] },
				)
	})
	// Lower jaw as the threshold, forked tongue running out over the floor.
	m.box([0.6, 0, 0], [1.4, 0.2, 3.3], C.red, { top: C.red })
	for (let i = 0; i < 7; i++)
		tooth([1.2, 0.34, -1.08 + i * 0.36], 0.1, 0.28, false)
	m.box([1.9, 0, 0], [1.3, 0.09, 1], C.red)
	for (const side of [-1, 1])
		m.frustum([2.9, 0, side * 0.34], [1, 0.36], [0.6, 0.08], 0.09, C.red, {
			angle: side * -0.22,
		})
}

function cella(m: Mesher) {
	const gap = Math.asin(DOOR / CELLA)
	const open: [number, number] = [gap, Math.PI * 2 - gap]
	const top = DECK + WALL
	arc(m, [CELLA - 0.6, CELLA], open, [DECK, top], C.stucco, 40, '#4a3326')
	arc(
		m,
		[CELLA - 0.6, CELLA],
		[-gap, gap],
		[DECK + 2.65, top],
		C.stucco,
		4,
		'#4a3326',
	)
	arc(m, [CELLA, CELLA + 0.06], open, [DECK, DECK + 0.9], C.red, 40)
	arc(m, [CELLA, CELLA + 0.1], open, [DECK + 0.9, DECK + 1.02], C.black, 40)
	arc(
		m,
		[CELLA, CELLA + 0.07],
		[0.5, Math.PI * 2 - 0.5],
		[DECK + 3.2, top - 0.25],
		C.black,
		40,
	)
	arc(m, [CELLA, CELLA + 0.14], open, [top - 0.25, top], C.red, 40)
	// Wind jewels (cut conch) and precious discs round the frieze.
	for (let i = 0; i < 18; i++) {
		const a = 0.65 + ((Math.PI * 2 - 1.3) * i) / 17
		const at: P = [
			CX + Math.cos(a) * (CELLA + 0.11),
			DECK + 3.66,
			Math.sin(a) * (CELLA + 0.11),
		]
		const turn: P = [0, Math.PI / 2 - a, 0]
		m.add(
			new TorusGeometry(0.27, 0.07, 4, 10, i % 2 ? Math.PI * 2 : Math.PI * 1.6),
			at,
			i % 2 ? C.blue : C.white,
			{ turn },
		)
		m.detail(() =>
			m.add(new SphereGeometry(0.09, 6, 4), at, i % 2 ? C.white : C.red),
		)
	}
	// Dim floor, altar and the masked wind god within.
	m.face(ring(CELLA - 0.6, DECK + 0.04, 32).reverse(), '#5b4a3a')
	m.face(ring(CELLA - 0.62, top - 0.05, 32), C.dark)
	m.made('stone', () => {
		m.box([CX - 3, DECK, 0], [1.6, 0.8, 2.4], C.basalt)
		m.round([CX - 3, DECK + 0.8, 0], 0.55, 0.3, 1.1, C.black, { sides: 10 })
		m.add(new SphereGeometry(0.34, 8, 6), [CX - 3, DECK + 2.15, 0], C.black)
	})
	m.add(new ConeGeometry(0.17, 0.6, 6), [CX - 2.55, DECK + 2.02, 0], C.red, {
		turn: [0, 0, -Math.PI / 2],
	})
	m.add(new ConeGeometry(0.33, 0.8, 8), [CX - 3, DECK + 2.8, 0], C.ochre)
	m.at(CX + CELLA, DECK, 0, 0, () => maw(m))
}

/** Tall thatched cone in overlapping courses. */
function roof(m: Mesher) {
	const y = DECK + WALL
	const eave = 6.35
	const tall = 6.6
	const courses = 8
	const sides = 40
	m.made('timber', () => {
		// Soffit and ring beam.
		m.face(ring(eave, y - 0.02, sides), '#4a3524')
		arc(
			m,
			[CELLA - 0.1, CELLA + 0.22],
			[0, Math.PI * 2],
			[y - 0.06, y + 0.12],
			C.wood,
			40,
		)
		m.detail(() => {
			for (let i = 0; i < 40; i++) {
				const a = ((i + 0.5) / 40) * Math.PI * 2
				m.at(CX + Math.cos(a) * 5.75, y - 0.2, Math.sin(a) * 5.75, -a, () =>
					m.box([0, 0, 0], [1.25, 0.14, 0.14], C.wood),
				)
			}
		})
	})
	m.made('thatch', () => {
		const step = tall / courses
		const rough = random(7)
		const ragged = (r: number, at: number) =>
			ring(r, at, sides).map(([x, h, z]): P => [
				x,
				h + (rough() - 0.5) * 0.16,
				z,
			])
		for (let i = 0; i < courses; i++) {
			const r = (t: number) => eave * (1 - t / (courses + 0.25))
			m.loft(
				i ? ragged(r(i) + 0.22, y + i * step - 0.12) : ring(r(i), y, sides),
				ring(r(i + 1), y + (i + 1) * step, sides),
				i % 2 ? C.thatchDark : C.thatch,
				C.thatch,
			)
		}
		const rand = random(16)
		m.detail(() => {
			// Loose straw along the eave.
			for (let i = 0; i < 260; i++) {
				const a = rand() * Math.PI * 2
				const r = eave - rand() * 0.1
				m.add(
					new ConeGeometry(0.045, 0.3 + rand() * 0.3, 3),
					[CX + Math.cos(a) * r, y - 0.05, Math.sin(a) * r],
					rand() < 0.5 ? C.thatch : C.thatchDark,
					{ turn: [Math.PI, 0, 0] },
				)
			}
		})
	})
	// Apex: a painted collar, a pot and the wind jewel.
	const apex = y + tall
	m.round([CX, apex - 0.5, 0], 0.62, 0.45, 0.5, C.red, { sides: 12 })
	m.round([CX, apex, 0], 0.5, 0.24, 0.6, C.white, { sides: 12 })
	m.add(
		new TorusGeometry(0.55, 0.15, 6, 16, Math.PI * 1.65),
		[CX, apex + 1.15, 0],
		C.white,
		{ turn: [0, Math.PI / 2, -0.5] },
	)
	m.add(new TorusGeometry(0.22, 0.08, 4, 10), [CX, apex + 1.15, 0], C.red, {
		turn: [0, Math.PI / 2, 0],
	})
}

function furnishings(m: Mesher) {
	for (const side of [-1, 1]) {
		brazier(m, 3.6, DECK, side * 7.7, 1.25)
		brazier(m, HEAD + 0.55, DECK + 0.65, side * (STAIR / 2 + 0.55), 0.8)
		brazier(m, 16.9, BASE, side * 8.3, 1.2)
		standard(m, 1.4, DECK, side * 7.9)
		standard(m, 17, BASE, side * 15.8)
		// Serpent heads at the foot of the stair.
		m.at(17.25, BASE, side * (STAIR / 2 + 0.55), 0, () => {
			m.made('stone', () => {
				m.frustum([-0.55, 0, 0], [1.6, 1.15], [1.2, 0.95], 0.9, C.green)
				m.box([0.05, 0.55, 0], [0.9, 0.35, 0.9], C.green)
				m.box([0.15, 0, 0], [0.8, 0.2, 0.85], C.red)
			})
			for (const s of [-1, 1]) {
				m.add(new SphereGeometry(0.17, 8, 6), [-0.2, 0.95, s * 0.38], C.white)
				m.add(new ConeGeometry(0.1, 0.4, 6), [0.42, 0.37, s * 0.3], C.white, {
					turn: [0, 0, Math.PI],
				})
				m.box([-0.2, 1.02, s * 0.38], [0.5, 0.14, 0.4], C.green)
			}
			m.add(
				new TorusGeometry(0.17, 0.09, 5, 10, Math.PI * 1.5),
				[0.45, 1, 0],
				C.green,
			)
			m.made('plant', () => {
				for (let i = 0; i < 9; i++)
					m.add(
						new ConeGeometry(0.16, 0.8, 5),
						[
							-1.05,
							0.55 + Math.sin((i * Math.PI) / 8) * 0.45,
							Math.cos((i * Math.PI) / 8) * 0.62,
						],
						i % 2 ? C.blue : C.green,
						{
							turn: [0, 0, Math.PI / 2],
							scale: [0.6, 1, 1],
						},
					)
			})
			for (const s of [-1, 1]) {
				m.box([0.15, 0.9, s * 0.2], [0.55, 0.08, 0.1], C.red)
			}
		})
		// Conch-section merlons along the flanks of the top platform.
		m.detail(() => {
			for (let i = 0; i < 5; i++) {
				const x = -2.2 + i * 1.5
				m.box([x, DECK, side * 9], [0.6, 0.25, 0.3], C.red)
				m.add(
					new TorusGeometry(0.34, 0.12, 4, 10, Math.PI * 1.6),
					[x, DECK + 0.68, side * 9],
					C.white,
				)
			}
		})
	}
	m.detail(() => {
		for (const side of [-1, 1]) {
			m.round([3.6, DECK, side * 7.7], 1, 0.6, 0.04, '#8a7c69', { sides: 9 })
			m.round([16.9, BASE, side * 8.3], 0.95, 0.55, 0.04, '#8a7c69', {
				sides: 9,
			})
		}
		// Upright drum, conches and brooms left by the priests.
		m.made('timber', () =>
			m.round([-0.4, DECK, -6], 0.42, 0.38, 1.15, C.wood, {
				sides: 12,
				top: '#c7a57a',
			}),
		)
		for (const z of [5.4, 5.9])
			m.add(new ConeGeometry(0.17, 0.55, 7), [0.6, DECK + 0.17, z], '#e6cdb4', {
				turn: [0, 0, 1.45],
			})
		m.made('plant', () => {
			for (const z of [-4.8, -4.4]) {
				m.add(
					new ConeGeometry(0.16, 0.55, 6),
					[-2.3, DECK + 0.28, z - 2.4],
					C.ochre,
				)
				m.round([-2.3, DECK + 0.45, z - 2.4], 0.035, 0.03, 1.1, C.wood, {
					sides: 5,
				})
			}
		})
	})
}

export const ehecatl: LandmarkModel = {
	draw(m) {
		front(m)
		drum(m)
		stair(m)
		cella(m)
		roof(m)
		furnishings(m)
	},
	zones: [
		{
			x: 12.9,
			z: -12.2,
			w: 6,
			d: 6,
			y: BASE,
			people: 5,
			mix: { priest: 0.5, noble: 0.3, warrior: 0.2 },
			still: 0.6,
			facing: 0,
		},
		{
			x: 12.9,
			z: 12.2,
			w: 6,
			d: 6,
			y: BASE,
			people: 4,
			mix: { priest: 0.7, noble: 0.3 },
			still: 0.5,
			facing: Math.PI,
		},
		{
			x: 2.6,
			z: 0,
			w: 3,
			d: 9,
			y: DECK,
			people: 3,
			mix: { priest: 1 },
			still: 0.7,
			facing: Math.PI,
		},
	],
}
