import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	yard: '#998164',
	mud: '#40342a',
	lime: '#e9e1d0',
	adobe: '#b48c62',
	red: '#96382a',
	bark: '#6e533a',
	wood: '#a87d4f',
	fresh: '#c9a06a',
	grain: '#d9b783',
	old: '#85674a',
	copper: '#b0683c',
	coal: '#1f1c1a',
	cord: '#c8b483',
}

/** A solid of constant section from `a` to `b`, the section given as (across, up) pairs. */
function bar(
	m: Mesher,
	a: P,
	b: P,
	section: [number, number][],
	side: string,
	end: string | null = side,
	tip = 1,
) {
	const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
	const l = Math.hypot(dx, dy, dz)
	const flat = Math.hypot(dx, dz)
	const u: P = flat > 1e-6 ? [-dz / flat, 0, dx / flat] : [1, 0, 0]
	const v: P = [
		(dy * u[2] - dz * u[1]) / l,
		(dz * u[0] - dx * u[2]) / l,
		(dx * u[1] - dy * u[0]) / l,
	]
	const ring = (o: P, s: number) =>
		section.map(([p, q]): P => [
			o[0] + (u[0] * p + v[0] * q) * s,
			o[1] + (u[1] * p + v[1] * q) * s,
			o[2] + (u[2] * p + v[2] * q) * s,
		])
	const from = ring(a, 1)
	const to = ring(b, tip)
	m.made('timber', () => {
		for (let i = 0; i < section.length; i++) {
			const j = (i + 1) % section.length
			m.face([from[i]!, from[j]!, to[j]!, to[i]!], side)
		}
		if (!end) return
		m.face(to, end)
		m.face([...from].reverse(), end)
	})
}

const circle = (r: number, n: number) =>
	Array.from({ length: n }, (_, i): [number, number] => {
		const t = ((i + 0.5) / n) * Math.PI * 2
		return [Math.cos(t) * r, Math.sin(t) * r]
	})
const rect = (w: number, h: number): [number, number][] => [
	[w / 2, -h / 2],
	[w / 2, h / 2],
	[-w / 2, h / 2],
	[-w / 2, -h / 2],
]

/** A barked trunk with pale cut ends. */
const log = (m: Mesher, a: P, b: P, r: number, sides = 5) =>
	bar(m, a, b, circle(r, sides), C.bark, C.grain, 0.9)
const pole = (m: Mesher, a: P, b: P, r = 0.07, color: string = PAINT.timber) =>
	bar(m, a, b, circle(r, 4), color, null)

/** Trunks piled between stakes, lying along x (or z when turned). */
function logPile(
	m: Mesher,
	x: number,
	z: number,
	length: number,
	rows: number,
	seed: number,
	angle = 0,
) {
	const rnd = random(seed)
	const r = 0.3
	m.at(x, 0, z, angle, () => {
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < rows - j + 1; i++) {
				const cz = (i - (rows - j) / 2) * r * 2.05
				const y = r + j * r * 1.75
				const s = (rnd() - 0.5) * 0.5
				const l = length * (0.88 + rnd() * 0.12)
				log(m, [s - l / 2, y, cz], [s + l / 2, y, cz], r * (0.85 + rnd() * 0.2))
			}
		const edge = (rows + 1) * r + 0.1
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				pole(
					m,
					[sx * length * 0.3, 0, sz * edge],
					[sx * length * 0.3, 1.1, sz * (edge + 0.12)],
				)
	})
}

/** Squared beams in crossed courses, open to the air to season. */
function beamStack(
	m: Mesher,
	x: number,
	z: number,
	length: number,
	courses: number,
	angle = 0,
) {
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 1])
			bar(
				m,
				[s * length * 0.32, 0.1, -0.8],
				[s * length * 0.32, 0.1, 0.8],
				rect(0.2, 0.2),
				C.old,
			)
		for (let j = 0; j < courses; j++) {
			const y = 0.33 + j * 0.34
			const n = j === courses - 1 ? 2 : 4
			for (let i = 0; i < n; i++) {
				const cz = -0.57 + i * 0.38
				const s = ((i + j) % 3) * 0.09
				bar(
					m,
					[s - length / 2, y, cz],
					[s + length / 2, y, cz],
					rect(0.27, 0.25),
					j % 2 ? C.wood : C.fresh,
					C.grain,
				)
			}
			if (j < courses - 1)
				for (const s of [-1, 1])
					bar(
						m,
						[s * length * 0.32, y + 0.17, -0.75],
						[s * length * 0.32, y + 0.17, 0.75],
						rect(0.12, 0.09),
						C.old,
					)
		}
	})
}

/** Hewn planks on end against a rail on two forked posts. */
function planks(m: Mesher, x: number, z: number, n: number, angle = 0) {
	const w = n * 0.42
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 1])
			pole(m, [(s * w) / 2, 0, 0], [(s * w) / 2, 2, 0], 0.11)
		pole(m, [-w / 2 - 0.2, 1.9, 0], [w / 2 + 0.2, 1.9, 0], 0.08)
		for (const s of [-1, 1])
			for (let i = 0; i < n; i++) {
				const px = -w / 2 + 0.22 + i * 0.41
				bar(
					m,
					[px, 0, s * 0.65],
					[px, 2.2 + ((i * 7 + s + 1) % 4) * 0.14, s * 0.07],
					rect(0.34, 0.07),
					(i + s) % 3 ? C.fresh : C.wood,
					C.grain,
				)
			}
	})
}

/** House piles: poles sharpened at the foot, tied in a stack. */
function piles(m: Mesher, x: number, z: number, angle = 0) {
	m.at(x, 0, z, angle, () => {
		for (let j = 0; j < 2; j++)
			for (let i = 0; i < 5 - j; i++) {
				const cz = (i - (4 - j) / 2) * 0.27
				const y = 0.13 + j * 0.23
				const s = ((i + j) % 3) * 0.12
				bar(
					m,
					[s - 1.6, y, cz],
					[s + 1.3, y, cz],
					circle(0.13, 4),
					C.old,
					C.grain,
				)
				bar(
					m,
					[s + 1.3, y, cz],
					[s + 1.8, y, cz],
					circle(0.13, 4),
					C.fresh,
					C.fresh,
					0.1,
				)
			}
	})
}

/** A copper adze: blade lashed to the short arm of a crooked haft, biting at (x, y, z). */
function adze(m: Mesher, x: number, y: number, z: number, angle: number) {
	m.at(x, y, z, angle, () => {
		bar(m, [0, -0.04, 0], [0.04, 0.22, 0], rect(0.14, 0.05), C.copper)
		pole(m, [0.03, 0.2, 0], [0.2, 0.3, 0], 0.045)
		pole(m, [0.17, 0.3, 0], [0.75, 0.12, 0], 0.035)
	})
}

/** A trunk on chocks, half of it already squared. */
function hewing(m: Mesher, x: number, z: number, angle = 0) {
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 1])
			bar(m, [s * 1.3, 0.16, -0.5], [s * 1.3, 0.16, 0.5], rect(0.3, 0.3), C.old)
		log(m, [-2, 0.62, 0], [0, 0.62, 0], 0.34, 8)
		bar(m, [0, 0.6, 0], [1.9, 0.6, 0], rect(0.48, 0.48), C.fresh, C.grain)
		adze(m, 0.5, 0.86, 0, 0.3)
		// Wedges driven along a split.
		for (const wx of [-1.5, -0.8])
			bar(m, [wx, 0.9, 0], [wx, 1.14, 0], rect(0.16, 0.1), C.old, C.grain, 1.3)
	})
}

/** Offcuts and shavings round a place of work. */
function chips(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	seed: number,
) {
	const rnd = random(seed)
	m.made('timber', () => {
		for (let i = 0; i < 18; i++) {
			const cx = x + (rnd() - 0.5) * w
			const cz = z + (rnd() - 0.5) * d
			const a = rnd() * 6.3
			const r = 0.1 + rnd() * 0.18
			const at = (t: number, k: number): P => [
				cx + Math.cos(a + t) * r * k,
				0.08,
				cz - Math.sin(a + t) * r * k,
			]
			m.face(
				[at(0, 1), at(1.8, 0.6), at(3.4, 1), at(4.8, 0.5)],
				i % 3 ? C.grain : C.fresh,
			)
		}
	})
}

/** Bundles of split firewood, each tied round the middle. */
function firewood(m: Mesher, x: number, z: number, n: number, angle = 0) {
	m.at(x, 0, z, angle, () => {
		for (let i = 0; i < n; i++) {
			const upper = i >= Math.ceil(n * 0.6)
			const px = upper ? (i - Math.ceil(n * 0.6)) * 0.5 + 0.25 : i * 0.5
			const y = upper ? 0.62 : 0.22
			bar(m, [px, y, -0.45], [px, y, 0.45], circle(0.27, 5), C.old, C.grain)
			bar(m, [px, y, -0.05], [px, y, 0.05], circle(0.29, 4), C.cord, null)
		}
	})
}

/** Charcoal heaped on the ground and filling two baskets. */
function charcoal(m: Mesher, x: number, z: number) {
	m.made('earth', () => {
		m.round([x, 0, z], 0.85, 0.15, 0.55, C.coal, { sides: 7 })
	})
	for (const [dx, dz] of [
		[1.2, -0.2],
		[1.05, 0.65],
	] as const)
		m.made('thatch', () =>
			m.round([x + dx, 0, z + dz], 0.26, 0.38, 0.55, C.cord, {
				sides: 7,
				top: C.coal,
			}),
		)
}

/** An open shed on forked posts, with a plank on the bench inside. */
function shed(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	roof: 'flat' | 'thatch',
) {
	m.at(x, 0, z, 0, () => {
		for (const sx of [-1, 0, 1])
			for (const sz of [-1, 1])
				pole(
					m,
					[(sx * w) / 2, 0, (sz * d) / 2],
					[(sx * w) / 2, 2.55, (sz * d) / 2],
					0.13,
				)
		for (const sz of [-1, 1])
			pole(
				m,
				[-w / 2 - 0.3, 2.55, (sz * d) / 2],
				[w / 2 + 0.3, 2.55, (sz * d) / 2],
				0.11,
			)
		if (roof === 'flat') {
			for (let i = 0; i < 7; i++) {
				const bx = -w / 2 + (i * w) / 6
				pole(m, [bx, 2.72, -d / 2 - 0.3], [bx, 2.72, d / 2 + 0.3], 0.08)
			}
			m.made('earth', () =>
				m.box([0, 2.8, 0], [w + 0.3, 0.2, d + 0.3], PAINT.roof),
			)
		} else
			m.made('thatch', () => {
				m.frustum(
					[0, 2.55, 0],
					[w + 0.8, d + 0.9],
					[w - 0.4, 0.25],
					1.3,
					PAINT.thatch,
				)
			})
		// Bench, plank, adze and mallet.
		for (const s of [-1, 1])
			bar(
				m,
				[s * w * 0.22, 0, 0],
				[s * w * 0.22, 0.55, 0],
				rect(0.5, 0.4),
				C.old,
			)
		bar(
			m,
			[-w * 0.34, 0.62, 0],
			[w * 0.34, 0.62, 0],
			rect(0.5, 0.12),
			C.fresh,
			C.grain,
		)
		adze(m, -0.4, 0.72, 0, -0.4)
		log(m, [0.7, 0.8, -0.05], [1, 0.8, -0.05], 0.12, 5)
		pole(m, [0.85, 0.75, -0.05], [0.85, 0.72, 0.45], 0.04)
	})
}

/** The family's room and tool store: limed or bare adobe, one door to the street. */
function store(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	wall: string,
) {
	const h = 2.4
	const t = 0.3
	const door = 1.1
	const side = (w - door) / 2
	m.at(x, 0, z, 0, () => {
		const front = -d / 2 + t / 2
		for (const k of [-1, 1]) {
			const cx = (k * (door + side)) / 2
			m.box([cx, 0, front], [side, h, t], wall)
			m.box([(k * (w - t)) / 2, 0, t / 2], [t, h, d - t], wall)
			bar(
				m,
				[(k * door) / 2, 0, front - 0.14],
				[(k * door) / 2, 1.85, front - 0.14],
				rect(0.14, 0.1),
				PAINT.timber,
			)
			if (wall === C.lime)
				m.box([cx, 0.25, -d / 2], [side - 0.04, 0.45, 0.08], C.red)
		}
		m.box([0, 0, d / 2 - t / 2], [w - t * 2, h, t], wall)
		m.box([0, 1.85, front], [door, h - 1.85, t - 0.06], wall)
		bar(
			m,
			[-door / 2 - 0.3, 1.9, -d / 2 - 0.04],
			[door / 2 + 0.3, 1.9, -d / 2 - 0.04],
			rect(0.12, 0.18),
			PAINT.timber,
		)
		m.box([0, 0, 0.2], [w - t * 2 - 0.1, h - 0.1, 0.1], PAINT.dark)
		m.box([0, 0, t / 2], [w + 0.12, 0.2, d - t + 0.12], PAINT.stone, {
			top: PAINT.dark,
		})
		m.made('earth', () =>
			m.box([0, h, 0], [w + 0.08, 0.18, d + 0.08], PAINT.roof),
		)
		for (const s of [-1, 1]) {
			m.box([0, h + 0.18, (s * (d - 0.2)) / 2], [w + 0.14, 0.32, 0.24], wall)
			m.box([(s * (w - 0.2)) / 2, h + 0.18, 0], [0.24, 0.32, d - 0.34], wall)
		}
		for (let i = 0; i < 4; i++) {
			const bx = ((i - 1.5) * (w - 0.8)) / 3
			bar(
				m,
				[bx, h - 0.14, -d / 2 - 0.3],
				[bx, h - 0.14, -d / 2 + 0.05],
				circle(0.09, 4),
				PAINT.timber,
				C.grain,
			)
		}
	})
}

/** A dugout lying along x. */
function canoe(m: Mesher, x: number, y: number, z: number, length: number) {
	const ring = (l: number, w: number, height: number): P[] => [
		[-l / 2, height, 0],
		[-l * 0.34, height, -w / 2],
		[l * 0.34, height, -w / 2],
		[l / 2, height, 0],
		[l * 0.34, height, w / 2],
		[-l * 0.34, height, w / 2],
	]
	m.at(x, y, z, 0, () =>
		m.made('timber', () => {
			const low = ring(length * 0.86, 0.6, 0.05)
			const out = ring(length, 1.1, 0.55)
			const inner = ring(length - 0.3, 0.92, 0.55)
			const floor = ring(length * 0.82, 0.55, 0.16)
			for (let i = 0; i < 6; i++) {
				const j = (i + 1) % 6
				m.face([low[j]!, low[i]!, out[i]!, out[j]!], C.old)
				m.face([floor[i]!, floor[j]!, inner[j]!, inner[i]!], PAINT.dark)
				m.face([out[j]!, out[i]!, inner[i]!, inner[j]!], C.wood)
			}
			m.face([...floor].reverse(), PAINT.dark)
		}),
	)
}

/** Trodden yard, the muddy canal edge with its stakes, skids and a loaded canoe. */
function lot(m: Mesher, canoeX: number, seed: number) {
	m.made('earth', () => {
		m.box([0, 0, -1], [18, 0.06, 14], C.yard)
		m.box([0, 0, 7], [18, 0.06, 2], C.mud)
	})
	for (let i = 0; i < 12; i++) {
		const x = -8.6 + i * 1.56
		if (Math.abs(x - canoeX) > 3.2)
			pole(m, [x, 0, 6.05], [x, 0.35 + (i % 3) * 0.08, 6.05], 0.09)
	}
	canoe(m, canoeX, 0, 7.15, 6.4)
	for (const [dz, y] of [
		[-0.2, 0.55],
		[0.2, 0.58],
		[0, 0.85],
	] as const)
		log(m, [canoeX - 2.3, y, 7.15 + dz], [canoeX + 2.4, y, 7.15 + dz], 0.19)
	// One trunk half hauled up the skids, its cord still on.
	const sx = -canoeX
	for (const s of [-1, 1])
		pole(m, [sx + s * 1.2, 0.1, 7.7], [sx + s * 1.2, 0.18, 4.4], 0.11)
	log(m, [sx - 2.2, 0.52, 6.2], [sx + 2.2, 0.52, 6], 0.32, 8)
	pole(m, [sx + 1.4, 0.7, 6], [sx + 0.6, 0.1, 4.2], 0.025, C.cord)
	chips(m, 0, 3.6, 8, 2.4, seed)
}

export const woodyard: HouseModel = {
	w: 18,
	d: 16,
	variants: [
		// A carpenter's household: limed store, bench shed, seasoning beams.
		(m) => {
			lot(m, 3.6, 3)
			store(m, -5.8, -5.6, 5.4, 3.8, C.lime)
			shed(m, 5, -5.4, 6, 3.2, 'flat')
			beamStack(m, -6, -0.6, 4.4, 3)
			planks(m, -6.3, 2.4, 5)
			hewing(m, 5.4, -0.2, Math.PI / 2)
			chips(m, 4.4, 0, 2.4, 4.4, 7)
			logPile(m, 6, 4, 4.6, 3, 11)
			piles(m, -1.6, 4.2)
			firewood(m, -1.8, -6.6, 5)
			charcoal(m, 1, -6.4)
		},
		// The landing yard: trunks and house piles under a thatched work shed.
		(m) => {
			lot(m, -3.8, 17)
			shed(m, -5.4, -5.4, 6, 3.2, 'thatch')
			chips(m, -5, -3, 5, 2, 19)
			logPile(m, -5.8, 0.4, 5.4, 3, 23, Math.PI / 2)
			logPile(m, -0.6, 4.4, 4.6, 2, 29)
			beamStack(m, 5.7, 3.8, 4.4, 3)
			planks(m, 6, 0.4, 7)
			piles(m, 5.6, -2.8)
			hewing(m, 2.6, -5.4)
			chips(m, 2.6, -4.6, 4.4, 2.6, 31)
			charcoal(m, 6, -6.3)
			firewood(m, -1.6, -6.7, 5)
		},
		// Firewood and charcoal to the street, a new canoe being hollowed.
		(m) => {
			lot(m, 2.6, 37)
			store(m, 5.8, -5.6, 5.2, 3.6, C.adobe)
			firewood(m, -8.2, -6.4, 7)
			firewood(m, -8.2, -4.8, 5)
			charcoal(m, -2.6, -5.8)
			shed(m, -5.4, -1.4, 5.4, 3, 'thatch')
			chips(m, -5, 0.8, 5, 1.8, 41)
			for (const s of [-1, 1])
				bar(
					m,
					[s * 1.6 - 5.2, 0.15, 2.4],
					[s * 1.6 - 5.2, 0.15, 3.8],
					rect(0.3, 0.3),
					C.old,
				)
			canoe(m, -5.2, 0.3, 3.1, 5.6)
			adze(m, -4.4, 0.86, 2.65, 0.5)
			chips(m, -5, 4.3, 5, 1.4, 43)
			beamStack(m, 6, -0.8, 4, 3, Math.PI / 2)
			logPile(m, 5.8, 3.8, 5, 3, 47)
			planks(m, -0.4, 4.4, 5)
			hewing(m, 3.6, -2.4, Math.PI / 2)
		},
	],
	plain(m) {
		m.made('earth', () => m.box([0, 0, 0], [18, 0.06, 16], C.yard))
		m.box([-5.6, 0, -5.5], [5.4, 2.9, 3.6], C.lime, { top: PAINT.roof })
		m.made('timber', () => {
			m.box([5.8, 0, 4], [4.8, 1.3, 1.8], C.bark, { top: C.wood })
			m.box([-6, 0, -0.6], [4.4, 1.5, 1.5], C.fresh)
			m.box([-6.2, 0, 2.4], [2.6, 2.3, 0.9], C.fresh)
		})
		m.made('thatch', () =>
			m.box([5, 2.5, -5.4], [6.2, 0.45, 3.4], PAINT.thatch),
		)
	},
	zones: [
		{
			x: 0,
			z: -0.2,
			w: 4.6,
			d: 4.4,
			y: 0.06,
			people: 5,
			mix: { commoner: 5, porter: 3, woman: 1 },
			still: 0.45,
		},
	],
}
