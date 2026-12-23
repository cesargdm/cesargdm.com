import { random } from '../../city'
import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { utensils } from './wares'

type P = [number, number, number]

const C = {
	yard: '#96795a',
	mud: '#5e4b37',
	water: '#3f5c55',
	bark: '#5b4434',
	fresh: '#c49563',
	ring: '#9b6e45',
	hull: '#6a462c',
	inside: '#9a7048',
	wood: '#7a5536',
	char: '#2c211b',
	ember: '#e0631f',
	ash: '#8d857a',
	flint: '#4a4744',
	copper: '#a8663d',
	cane: '#8c7440',
	feather: '#3f7f93',
}

/** A pole or log between two points, with its ends closed when `cap` is given. */
function rod(
	m: Mesher,
	a: P,
	b: P,
	r: number,
	color: string,
	sides = 3,
	cap?: string,
) {
	const d: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
	const l = Math.hypot(...d)
	const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l]
	const raw: P = Math.abs(y) > 0.9 ? [0, z, -y] : [-z, 0, x]
	const n = Math.hypot(...raw)
	const u: P = [raw[0] / n, raw[1] / n, raw[2] / n]
	const v: P = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]]
	const ring = (c: P, rr: number) =>
		Array.from({ length: sides }, (_, k): P => {
			const cos = Math.cos((k * Math.PI * 2) / sides) * rr
			const sin = Math.sin((k * Math.PI * 2) / sides) * rr
			return [
				c[0] + u[0] * cos + v[0] * sin,
				c[1] + u[1] * cos + v[1] * sin,
				c[2] + u[2] * cos + v[2] * sin,
			]
		})
	const low = ring(a, r)
	const high = ring(b, r)
	for (let i = 0; i < sides; i++) {
		const j = (i + 1) % sides
		m.face([low[i]!, low[j]!, high[j]!, high[i]!], color)
	}
	if (cap) {
		m.face([...low].reverse(), cap)
		m.face(high, cap)
	}
}

/** A flat shape seen from both sides. */
function leaf(m: Mesher, points: P[], color: string) {
	m.face(points, color)
	m.face([...points].reverse(), color)
}

function flat(
	m: Mesher,
	x0: number,
	x1: number,
	z0: number,
	z1: number,
	y: number,
	color: string,
) {
	m.face(
		[
			[x0, y, z1],
			[x1, y, z1],
			[x1, y, z0],
			[x0, y, z0],
		],
		color,
	)
}

/**
 * A dugout of one trunk, length along local x: flat bottom, flaring sides and
 * squared raked ends. `floor` is how far down the hollowing has got.
 */
function hull(
	m: Mesher,
	length: number,
	width: number,
	high: number,
	floor: number,
	[outer, inner, rim]: readonly [string, string, string],
) {
	const stations = [
		[-0.5, 0.64, high * 0.45],
		[-0.35, 1, 0],
		[0.35, 1, 0],
		[0.5, 0.64, high * 0.45],
	].map(([u, wide, bottom]) => {
		const half = (width / 2) * wide!
		return {
			x: u! * length,
			xi: u! * (length - 0.5),
			b: bottom!,
			o: half,
			i: half - 0.1,
			f: Math.min(high - 0.06, Math.max(floor, bottom! + 0.1)),
		}
	})
	m.made('timber', () => {
		for (let k = 0; k < 3; k++) {
			const p = stations[k]!
			const q = stations[k + 1]!
			m.face(
				[
					[p.x, p.b, -p.o * 0.72],
					[q.x, q.b, -q.o * 0.72],
					[q.x, q.b, q.o * 0.72],
					[p.x, p.b, p.o * 0.72],
				],
				outer,
			)
			m.face(
				[
					[p.x, p.b, p.o * 0.72],
					[q.x, q.b, q.o * 0.72],
					[q.x, high, q.o],
					[p.x, high, p.o],
				],
				outer,
			)
			m.face(
				[
					[q.x, q.b, -q.o * 0.72],
					[p.x, p.b, -p.o * 0.72],
					[p.x, high, -p.o],
					[q.x, high, -q.o],
				],
				outer,
			)
			m.face(
				[
					[p.x, high, p.o],
					[q.x, high, q.o],
					[q.xi, high, q.i],
					[p.xi, high, p.i],
				],
				rim,
			)
			m.face(
				[
					[p.xi, high, -p.i],
					[q.xi, high, -q.i],
					[q.x, high, -q.o],
					[p.x, high, -p.o],
				],
				rim,
			)
			m.face(
				[
					[q.xi, q.f, q.i * 0.75],
					[p.xi, p.f, p.i * 0.75],
					[p.xi, high, p.i],
					[q.xi, high, q.i],
				],
				inner,
			)
			m.face(
				[
					[p.xi, p.f, -p.i * 0.75],
					[q.xi, q.f, -q.i * 0.75],
					[q.xi, high, -q.i],
					[p.xi, high, -p.i],
				],
				inner,
			)
			m.face(
				[
					[p.xi, p.f, p.i * 0.75],
					[q.xi, q.f, q.i * 0.75],
					[q.xi, q.f, -q.i * 0.75],
					[p.xi, p.f, -p.i * 0.75],
				],
				inner,
			)
		}
		const a = stations[0]!
		const z = stations[3]!
		m.face(
			[
				[a.x, a.b, -a.o * 0.72],
				[a.x, a.b, a.o * 0.72],
				[a.x, high, a.o],
				[a.x, high, -a.o],
			],
			outer,
		)
		m.face(
			[
				[z.x, z.b, z.o * 0.72],
				[z.x, z.b, -z.o * 0.72],
				[z.x, high, -z.o],
				[z.x, high, z.o],
			],
			outer,
		)
		m.face(
			[
				[a.x, high, a.o],
				[a.xi, high, a.i],
				[a.xi, high, -a.i],
				[a.x, high, -a.o],
			],
			rim,
		)
		m.face(
			[
				[z.xi, high, z.i],
				[z.x, high, z.o],
				[z.x, high, -z.o],
				[z.xi, high, -z.i],
			],
			rim,
		)
		m.face(
			[
				[a.xi, a.f, a.i * 0.75],
				[a.xi, a.f, -a.i * 0.75],
				[a.xi, high, -a.i],
				[a.xi, high, a.i],
			],
			inner,
		)
		m.face(
			[
				[z.xi, z.f, -z.i * 0.75],
				[z.xi, z.f, z.i * 0.75],
				[z.xi, high, z.i],
				[z.xi, high, -z.i],
			],
			inner,
		)
	})
}

const FINISHED = [C.hull, C.inside, C.fresh] as const

function canoe(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	angle: number,
	length = 4.6,
	width = 0.95,
	manned = false,
) {
	m.at(x, y, z, angle, () => {
		hull(m, length, width, 0.52, 0.12, FINISHED)
		if (manned) paddle(m, [-0.9, 0.56, -width * 0.6], [0.7, 0.56, width * 0.55])
	})
}

/** Long shaft and a broad squared-off blade (the codex avictli). */
function paddle(m: Mesher, grip: P, tip: P) {
	const at = (t: number, side = 0): P => [
		grip[0] + (tip[0] - grip[0]) * t + side,
		grip[1] + (tip[1] - grip[1]) * t,
		grip[2] + (tip[2] - grip[2]) * t,
	]
	m.made('timber', () => {
		rod(m, grip, at(0.68), 0.035, C.wood)
		leaf(
			m,
			[
				at(0.64, -0.04),
				at(0.64, 0.04),
				at(0.74, 0.13),
				at(1, 0.11),
				at(1, -0.11),
				at(0.74, -0.13),
			],
			C.fresh,
		)
	})
}

/** Round war shield with a hanging feather fringe, its face towards local +z. */
function shield(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	angle: number,
	color: string,
) {
	m.at(x, y, z, angle, () => {
		const disc = (r: number, dz: number, c: string) =>
			m.face(
				Array.from({ length: 6 }, (_, i): P => {
					const a = (i / 6) * Math.PI * 2
					return [Math.cos(a) * r, Math.sin(a) * r, dz]
				}),
				c,
			)
		m.made('thatch', () => disc(0.32, 0, color))
		disc(0.14, 0.03, PAINT.stucco)
		for (let i = 0; i < 3; i++) {
			const px = -0.18 + i * 0.18
			m.face(
				[
					[px - 0.08, -0.27, 0.01],
					[px, -0.55, 0.01],
					[px + 0.08, -0.27, 0.01],
				],
				C.feather,
			)
		}
	})
}

/** Chimalacalli: a longer dugout with plank bulwarks lashed above the gunwales. */
function warCanoe(m: Mesher, x: number, y: number, z: number, angle: number) {
	m.at(x, y, z, angle, () => {
		hull(m, 8.2, 1.3, 0.6, 0.16, FINISHED)
		for (const side of [-1, 1]) {
			const pz = side * 0.66
			m.made('timber', () => {
				m.box([0, 0.55, pz], [5.6, 0.62, 0.07], C.wood)
				for (let i = 0; i < 4; i++) {
					const px = -2.7 + i * 1.8
					const out = pz + side * 0.06
					rod(m, [px, 0.4, out], [px, 1.3, out], 0.05, C.hull)
				}
			})
			m.box([0, 0.98, pz], [5.62, 0.14, 0.13], PAINT.red)
			for (let i = 0; i < 3; i++)
				shield(
					m,
					-1.8 + i * 1.8,
					0.82,
					pz + side * 0.12,
					side > 0 ? 0 : Math.PI,
					i % 2 ? PAINT.ochre : PAINT.red,
				)
		}
		for (const i of [-1, 1])
			paddle(m, [i * 3.7, 0.64, 0.3], [i * 1.9, 0.3, -0.2])
	})
}

/** A felled fir, bark on, lying along local x on two skids. */
function trunk(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	length: number,
	r: number,
) {
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			for (const s of [-1, 1])
				rod(
					m,
					[s * length * 0.32, 0.16, -r - 0.3],
					[s * length * 0.32, 0.16, r + 0.3],
					0.14,
					C.wood,
					4,
					C.fresh,
				)
			rod(
				m,
				[-length / 2, r + 0.22, 0],
				[length / 2, r + 0.22, 0],
				r,
				C.bark,
				9,
				C.fresh,
			)
			// Growth rings and the barked stretch already dressed for the next cut.
			for (const end of [-1, 1])
				m.face(
					Array.from({ length: 7 }, (_, i): P => {
						const a = (end * i * Math.PI * 2) / 7
						const y = r + 0.22 + Math.sin(a) * r * 0.45
						return [end * (length / 2 + 0.03), y, -Math.cos(a) * r * 0.45]
					}),
					C.ring,
				)
			flat(
				m,
				-length * 0.3,
				length * 0.18,
				-r * 0.33,
				r * 0.33,
				r * 1.98 + 0.25,
				C.fresh,
			)
		})
	})
}

/** Chips of the adze (tlaximalli) lying round the work. */
function chips(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	count: number,
	seed: number,
) {
	const rand = random(seed)
	m.made('timber', () => {
		for (let i = 0; i < count; i++) {
			const px = x + (rand() - 0.5) * w
			const pz = z + (rand() - 0.5) * d
			const a = rand() * Math.PI * 2
			const s = 0.12 + rand() * 0.18
			const corner = (turn: number, k: number): P => [
				px + Math.cos(a + turn) * s * k,
				0.07 + rand() * 0.02,
				pz - Math.sin(a + turn) * s * k,
			]
			m.face(
				[corner(0, 1), corner(2, 0.6), corner(4.2, 0.8)],
				rand() < 0.7 ? C.fresh : C.ring,
			)
		}
	})
}

function embers(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	seed: number,
) {
	const rand = random(seed)
	flat(m, x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, C.char)
	for (let i = 0; i < 9; i++) {
		const px = x + (rand() - 0.5) * (w - 0.2)
		const pz = z + (rand() - 0.5) * (d - 0.16)
		const r = 0.07 + rand() * 0.07
		const color = rand() < 0.6 ? C.ember : C.ash
		const foot: P[] = [
			[px + r, y, pz],
			[px - r / 2, y, pz + r],
			[px - r / 2, y, pz - r],
		]
		for (let k = 0; k < 3; k++)
			m.face([foot[(k + 1) % 3]!, foot[k]!, [px, y + r, pz]], color)
	}
}

/** Haft with a blade set across it: copper or stone adze. */
function adze(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	angle: number,
	blade: string,
) {
	m.at(x, y, z, angle, () => {
		m.made('timber', () => rod(m, [0, 0, 0], [0.6, 0.04, 0], 0.03, C.wood))
		m.box([0.62, 0, 0.09], [0.09, 0.05, 0.24], blade)
	})
}

/** The trunk half hollowed: charred inside, coals still working along the middle. */
function burning(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			for (const s of [-1, 1])
				rod(
					m,
					[s * 1.6, 0.11, -0.85],
					[s * 1.6, 0.11, 0.85],
					0.11,
					C.wood,
					4,
					C.fresh,
				)
		})
		m.at(0, 0.2, 0, 0, () => {
			hull(m, 5.6, 1.15, 0.7, 0.44, [C.bark, C.char, C.fresh])
			embers(m, 0.3, 0.47, 0, 2.2, 0.55, 7)
			adze(m, -2.7, 0.72, -0.1, 0.3, C.copper)
		})
	})
}

/** A hull just shaped, pale, resting on rollers. */
function rolling(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	color: readonly [string, string, string],
) {
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			for (const px of [-1.5, 0, 1.5])
				rod(m, [px, 0.16, -0.8], [px, 0.16, 0.8], 0.13, C.wood, 4, C.fresh)
		})
		m.at(0, 0.29, 0, 0, () => hull(m, 4.8, 1, 0.55, 0.14, color))
		adze(m, 0.4, 0.85, 0.42, 1.9, C.flint)
	})
}

/** Fire for coals to carry to the trunks, ringed with stones. */
function hearth(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		for (let i = 0; i < 5; i++) {
			const a = (i / 5) * Math.PI * 2
			m.box(
				[x + Math.cos(a) * 0.55, 0.04, z + Math.sin(a) * 0.55],
				[0.3, 0.2, 0.26],
				PAINT.stone,
				{ angle: -a },
			)
		}
	})
	embers(m, x, 0.08, z, 0.8, 0.8, 3)
	m.fire([x, 0.1, z], 0.6, 'oven')
	utensils(m, x + 1.1, 0.04, z)
	m.made('timber', () => {
		rod(m, [x - 0.55, 0.1, z - 0.3], [x + 0.1, 0.35, z + 0.05], 0.06, C.char)
		rod(m, [x + 0.55, 0.1, z - 0.2], [x - 0.05, 0.34, z + 0.1], 0.06, C.char)
		rod(m, [x, 0.1, z + 0.6], [x, 0.36, z], 0.06, C.bark)
	})
}

/** Punting poles and paddles leaning on a rail. */
function rack(m: Mesher, x: number, z: number) {
	m.made('timber', () => {
		for (const s of [-1, 1])
			rod(m, [x + s * 1.5, 0, z], [x + s * 1.5, 1.45, z], 0.07, C.wood, 4)
		rod(m, [x - 1.65, 1.4, z], [x + 1.65, 1.4, z], 0.05, C.wood)
		for (let i = 0; i < 3; i++)
			rod(
				m,
				[x + 0.2 + i * 0.4, 0.04, z + 0.75],
				[x + 0.2 + i * 0.4, 2.9, z - 0.3],
				0.028,
				C.cane,
			)
	})
	for (let i = 0; i < 3; i++)
		paddle(
			m,
			[x - 1.3 + i * 0.45, 2, z - 0.12],
			[x - 1.3 + i * 0.45, 0.12, z + 0.45],
		)
}

/** Open work shed: posts, beams and one pitch of thatch falling to the yard. */
function shed(m: Mesher, x: number, z: number) {
	const w = 6.2
	const d = 3.8
	const y = (s: number) => (s < 0 ? 2.75 : 2.25)
	m.made('timber', () => {
		for (const s of [-1, 1]) {
			for (const i of [-1, 0, 1])
				rod(
					m,
					[x + (i * w) / 2, 0, z + (s * d) / 2],
					[x + (i * w) / 2, y(s), z + (s * d) / 2],
					0.11,
					C.wood,
					4,
				)
			rod(
				m,
				[x - w / 2 - 0.2, y(s), z + (s * d) / 2],
				[x + w / 2 + 0.2, y(s), z + (s * d) / 2],
				0.09,
				C.wood,
				4,
			)
		}
		for (let i = 0; i < 4; i++) {
			const px = x - w / 2 + (i * w) / 3
			rod(
				m,
				[px, 2.84, z - d / 2 - 0.2],
				[px, 2.33, z + d / 2 + 0.2],
				0.05,
				C.wood,
			)
		}
	})
	m.made('thatch', () => {
		for (let i = 0; i < 3; i++) {
			const z0 = z - d / 2 - 0.45 + (i * (d + 0.9)) / 3
			const z1 = z0 + (d + 0.9) / 3 + 0.2
			const h = (at: number) => 2.93 - ((at - z) / d + 0.5) * 0.5 + i * 0.025
			leaf(
				m,
				[
					[x - w / 2 - 0.4, h(z1), z1],
					[x + w / 2 + 0.4, h(z1), z1],
					[x + w / 2 + 0.4, h(z0) + 0.03, z0],
					[x - w / 2 - 0.4, h(z0) + 0.03, z0],
				],
				i % 2 ? C.cane : PAINT.thatch,
			)
		}
	})
	// A blank being split into bulwark planks, and finished ones stacked.
	m.made('timber', () => {
		for (let i = 0; i < 3; i++)
			m.box(
				[x + 1.3, 0.04 + i * 0.11, z - 0.5 + (i % 2) * 0.08],
				[3, 0.08, 0.8],
				i % 2 ? C.fresh : C.inside,
			)
	})
	rack(m, x - 1.4, z - 0.9)
	adze(m, x + 0.6, 0.5, z - 0.4, 0.5, C.copper)
}

/** Flat-roofed adobe store for tools and cordage, doorway to the street. */
function store(m: Mesher, x: number, z: number) {
	const w = 4.6
	const d = 3.6
	const h = 2.4
	m.at(x, 0, z, 0, () => {
		m.made('stone', () => {
			m.box([0, 0, d / 2 - 0.2], [w + 0.1, 0.35, 0.5], PAINT.stone)
			for (const s of [-1, 1])
				m.box([s * 1.45, 0, -d / 2 + 0.2], [1.75, 0.35, 0.5], PAINT.stone)
		})
		m.box([0, 0, d / 2 - 0.2], [w, h, 0.4], PAINT.stucco)
		for (const s of [-1, 1]) {
			m.box([s * (w / 2 - 0.2), 0, 0], [0.4, h, d - 0.8], PAINT.stucco)
			m.box([s * 1.45, 0, -d / 2 + 0.2], [1.7, h, 0.4], PAINT.stucco)
			const z = -d / 2 - 0.02
			m.face(
				[
					[s * 1.45 + 0.86, 0.35, z],
					[s * 1.45 - 0.86, 0.35, z],
					[s * 1.45 - 0.86, 0.9, z],
					[s * 1.45 + 0.86, 0.9, z],
				],
				PAINT.red,
			)
		}
		m.made('earth', () => flat(m, -2, 2, -1.5, 1.5, 0.08, PAINT.dark))
		m.made('timber', () => {
			m.box([0, 1.9, -d / 2 + 0.2], [1.5, 0.2, 0.52], C.wood)
			for (const s of [-1, 1])
				m.box([s * 0.54, 0, -d / 2 + 0.2], [0.12, 1.9, 0.46], C.wood)
			for (let i = 0; i < 4; i++) {
				const px = -1.65 + i * 1.1
				const out = -d / 2 - 0.2
				rod(
					m,
					[px, h - 0.14, -d / 2],
					[px, h - 0.14, out],
					0.1,
					C.wood,
					3,
					C.fresh,
				)
			}
		})
		m.box([0, 2.1, -d / 2 + 0.2], [1.2, h - 2.1, 0.4], PAINT.stucco)
		m.made('earth', () => m.box([0, h, 0], [w - 0.1, 0.1, d - 0.1], PAINT.roof))
		for (const s of [-1, 1]) {
			m.box(
				[0, h, s * (d / 2 - 0.12)],
				[w + 0.08, 0.4, 0.28],
				PAINT.stuccoShade,
			)
			m.box(
				[s * (w / 2 - 0.12), h, 0],
				[0.28, 0.36, d - 0.4],
				PAINT.stuccoShade,
			)
		}
	})
}

/** Yard, the wet slip and the canal edge held by stakes. */
function ground(m: Mesher) {
	m.made('earth', () => {
		flat(m, -11, 11, -8, 4, 0.04, C.yard)
		flat(m, -11, 11, 4, 5.4, 0.04, C.mud)
	})
	flat(m, -11, 11, 5.4, 8, 0.045, C.water)
	m.made('timber', () => {
		for (let i = 0; i < 14; i++) {
			const x = -10.8 + i * 1.66
			if (Math.abs(x - 2.6) > 1)
				rod(m, [x, 0, 5.4], [x, 0.3 + (i % 3) * 0.07, 5.4], 0.11, C.bark)
		}
		for (const x of [-10.2, -0.6])
			rod(m, [x, 0, 7.7], [x, 1.5, 7.7], 0.09, C.wood, 4)
		for (const x of [1.8, 3.4])
			rod(m, [x, 0.12, 3.6], [x, 0.12, 6.6], 0.1, C.wood, 5)
	})
}

/** Stake fence to the street, open in the middle. */
function fence(m: Mesher, from: number, to: number) {
	m.made('timber', () => {
		for (let x = from; x <= to; x += 0.7)
			rod(m, [x, 0, -7.85], [x, 1.15, -7.85], 0.05, C.cane)
		rod(m, [from, 0.85, -7.78], [to, 0.85, -7.78], 0.04, C.wood)
	})
}

export const shipyard: HouseModel = {
	w: 22,
	d: 16,
	variants: [
		(m) => {
			ground(m)
			fence(m, -10.8, -3.2)
			fence(m, 3.2, 4.6)
			shed(m, -7.2, -5)
			store(m, 8, -5.6)
			trunk(m, -6.9, 0.3, 0.06, 6.8, 0.62)
			burning(m, -0.4, -0.7, -0.08)
			hearth(m, 3.3, -1.4)
			rolling(m, 6.9, 0.5, -1.35, [C.fresh, C.inside, C.fresh])
			chips(m, -0.4, -0.7, 7, 2.8, 45, 1)
			chips(m, 6.9, 0.8, 3, 4, 25, 2)
			warCanoe(m, -5.3, -0.12, 6.8, 0)
			canoe(m, 2.6, 0.2, 4.9, -Math.PI / 2, 4.4)
			canoe(m, 6.2, -0.1, 6.5, 0.04, 4.6, 0.95, true)
			canoe(m, 9.7, 0.04, -1.2, Math.PI / 2 + 0.05, 4)
			for (let i = 0; i < 3; i++)
				shield(
					m,
					6.35 + i * 0.01 - 0.5 * i + 0.5,
					0.62,
					-3.72,
					0,
					i % 2 ? PAINT.ochre : PAINT.red,
				)
		},
		(m) => {
			ground(m)
			fence(m, -4.8, -3.2)
			fence(m, 3.2, 10.8)
			store(m, -8, -5.6)
			shed(m, 7.2, -5)
			trunk(m, -7.6, -0.9, Math.PI / 2 + 0.08, 4.6, 0.55)
			trunk(m, -5.9, -0.7, Math.PI / 2 - 0.04, 5, 0.48)
			burning(m, 6.6, -0.4, 0.1)
			hearth(m, 3.4, -1.8)
			rolling(m, -1.2, -0.4, 0.12, [C.fresh, C.inside, C.fresh])
			chips(m, -1.2, -0.4, 6, 2.8, 30, 4)
			chips(m, 6.6, -0.4, 6.5, 2.6, 30, 5)
			rolling(m, 7.6, 2.6, -0.05, [C.hull, C.inside, C.fresh])
			warCanoe(m, 5.2, -0.12, 6.8, 0)
			canoe(m, 2.6, 0.2, 4.9, -Math.PI / 2, 4.4)
			canoe(m, -4.2, -0.1, 6.4, -0.05, 4.6, 0.95, true)
			canoe(m, -7.6, -0.1, 7.3, 0.02, 5)
			for (let i = 0; i < 3; i++)
				shield(
					m,
					-9.6 + i * 0.5,
					0.62,
					-3.72,
					0,
					i % 2 ? PAINT.ochre : PAINT.red,
				)
		},
	],
	plain(m) {
		flat(m, -11, 11, -8, 5.4, 0.04, C.yard)
		flat(m, -11, 11, 5.4, 8, 0.045, C.water)
		m.made('thatch', () => m.box([-7.2, 2.4, -5], [7, 0.3, 4.6], PAINT.thatch))
		m.box([8, 0, -5.6], [4.6, 2.75, 3.6], PAINT.stucco, { top: PAINT.roof })
		m.made('timber', () => {
			m.box([-5.3, 0, 6.8], [8.2, 1, 1.3], C.hull)
			m.box([-6.9, 0, 0.3], [6.8, 1.45, 1.2], C.bark)
			m.box([-0.4, 0, -0.7], [5.6, 0.9, 1.15], C.bark, { top: C.char })
		})
	},
	zones: [
		{
			x: 0,
			z: -5.2,
			w: 4.4,
			d: 3.8,
			y: 0.04,
			people: 3,
			mix: { commoner: 70, porter: 30 },
			still: 0.5,
		},
		{
			x: -1.6,
			z: 2.5,
			w: 5.6,
			d: 2,
			y: 0.04,
			people: 3,
			mix: { commoner: 100 },
			still: 0.6,
		},
	],
}
