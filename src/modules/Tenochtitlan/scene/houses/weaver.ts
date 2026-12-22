import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Rect = readonly [x0: number, z0: number, x1: number, z1: number]

const C = {
	yard: '#a08463',
	lime: '#e9e1d0',
	adobe: '#b08a62',
	footing: '#7f6258',
	red: '#96382a',
	blue: '#3f7f93',
	indigo: '#2c4666',
	ochre: '#c08a3a',
	pink: '#a3476a',
	purple: '#5d3f63',
	black: '#2f2925',
	cotton: '#efe9da',
	brown: '#9a6b45',
	clay: '#a8593a',
	skin: '#8a5a3c',
	hair: '#1f1915',
	mat: '#c4a869',
	nopal: '#66804a',
}
const DYES = [C.red, C.blue, C.ochre, C.pink, C.indigo, C.purple, C.cotton]

/** A pole or cord between two points, open ended. */
function beam(
	m: Mesher,
	a: P,
	b: P,
	r: number,
	color: string,
	sides = 3,
	tip = r,
) {
	const from = new Vector3(...a)
	const dir = new Vector3(...b).sub(from)
	const length = dir.length()
	const e = new Euler().setFromQuaternion(
		new Quaternion().setFromUnitVectors(
			new Vector3(0, 1, 0),
			dir.clone().normalize(),
		),
	)
	const mid = from.addScaledVector(dir, 0.5)
	const g = new CylinderGeometry(tip, r, length, sides, 1, true)
	m.add(g, [mid.x, mid.y, mid.z], color, { turn: [e.x, e.y, e.z] })
	g.dispose()
}

/** A sheet seen from both sides. */
function sheet(m: Mesher, a: P, b: P, c: P, d: P, color: string) {
	m.face([a, b, c, d], color)
	m.face([d, c, b, a], color)
}

/** A level patch: stains, liquid, folded tops. */
function patch(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	color: string,
	sides = 6,
) {
	m.face(
		Array.from({ length: sides }, (_, i): P => {
			const a = (-i / sides) * Math.PI * 2
			return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
		}),
		color,
	)
}

/**
 * Adobe room on a stone footing with a flat earth roof. Doorways are on the
 * yard side (+z) and, when asked, the street side (-z).
 */
function room(
	m: Mesher,
	[x0, z0, x1, z1]: Rect,
	wall: string,
	{ door = 1.2, street = false, h = 2.6 } = {},
) {
	const t = 0.36
	const cx = (x0 + x1) / 2
	const cz = (z0 + z1) / 2
	const w = x1 - x0
	const d = z1 - z0
	const side = (w - door) / 2
	m.made('stone', () =>
		m.box([cx, 0, cz], [w + 0.14, 0.14, d + 0.14], C.footing),
	)
	m.made('earth', () => {
		for (const [z, open] of [
			[z0 + t / 2, street],
			[z1 - t / 2, true],
		] as const) {
			if (!open) {
				m.box([cx, 0, z], [w, h, t], wall)
				continue
			}
			for (const x of [x0 + side / 2, x1 - side / 2])
				m.box([x, 0, z], [side, h, t], wall)
			m.box([cx, 1.95, z], [door, h - 1.95, t - 0.08], wall)
		}
		for (const x of [x0 + t / 2, x1 - t / 2])
			m.box([x, 0, cz], [t, h, d - 2 * t], wall)
		m.box([cx, h, cz], [w + 0.1, 0.16, d + 0.1], wall, { top: PAINT.roof })
		for (const z of [z0 + 0.1, z1 - 0.1])
			m.box([cx, h + 0.16, z], [w + 0.14, 0.3, 0.24], wall)
		for (const x of [x0 + 0.1, x1 - 0.1])
			m.box([x, h + 0.16, cz], [0.24, 0.3, d - 0.4], wall)
	})
	// Smoke-dark heart, so the doorways do not look through.
	m.box([cx, 0.14, cz], [w - 2 * t, h - 0.2, 0.08], PAINT.dark)
	for (const [z, open, s] of [
		[z0, street, -1],
		[z1, true, 1],
	] as const) {
		if (open) {
			m.box([cx, 1.93, z], [door + 0.5, 0.16, 0.12], PAINT.timber)
		}
		// Red dado and frieze of the limed houses.
		if (wall !== C.lime) continue
		for (const k of [-1, 1])
			m.box(
				[cx + (k * (w + door + 0.2)) / 4, 0.14, z + s * 0.02],
				[(w - door - 0.2) / 2, 0.45, 0.05],
				C.red,
			)
		m.box([cx, h - 0.2, z + s * 0.02], [w, 0.14, 0.05], C.red)
	}
}

/** Bellied olla; `liquid` fills its mouth. */
function pot(
	m: Mesher,
	x: number,
	z: number,
	s: number,
	liquid?: string,
	y = 0,
) {
	const profile = [
		[0.2, 0],
		[0.4, 0.3],
		[0.22, 0.6],
		[0.29, 0.72],
	] as const
	const at = (i: number, r: number, h: number): P => {
		const a = (i / 6) * Math.PI * 2
		return [x + Math.cos(a) * r * s, y + h * s, z + Math.sin(a) * r * s]
	}
	m.made('earth', () => {
		for (let j = 1; j < profile.length; j++) {
			const [r0, h0] = profile[j - 1]!
			const [r1, h1] = profile[j]!
			for (let i = 0; i < 6; i++)
				m.face(
					[at(i + 1, r0, h0), at(i, r0, h0), at(i, r1, h1), at(i + 1, r1, h1)],
					C.clay,
				)
		}
		patch(m, x, y + 0.68 * s, z, 0.26 * s, liquid ?? PAINT.dark)
	})
}

/** A dye bath on three hearth stones, its spill and a stirring stick. */
function dyeBath(m: Mesher, x: number, z: number, color: string) {
	patch(m, x + 0.2, 0.035, z + 0.35, 0.75, color, 7)
	m.made('stone', () => {
		for (let i = 0; i < 3; i++) {
			const a = i * 2.1
			m.box(
				[x + Math.cos(a) * 0.34, 0, z + Math.sin(a) * 0.34],
				[0.22, 0.2, 0.22],
				C.black,
				{ angle: -a },
			)
		}
	})
	pot(m, x, z, 1.15, color, 0.14)
	beam(m, [x, 0.6, z], [x + 0.45, 1.5, z - 0.15], 0.028, PAINT.timber)
}

/** Basket of picked cotton, or of spun balls when `color` is given. */
function basket(m: Mesher, x: number, z: number, color = C.cotton) {
	m.made('thatch', () =>
		m.round([x, 0, z], 0.22, 0.34, 0.3, C.mat, { sides: 6 }),
	)
	m.made('plant', () =>
		m.round([x, 0.3, z], 0.3, 0.1, 0.2, color, { sides: 5 }),
	)
}

/** A kneeling woman facing -z: skirt, huipil, head with the two-horned hair. */
function woman(m: Mesher, x: number, z: number, dress: string) {
	m.at(x, 0.04, z, 0, () => {
		m.frustum([0, 0, 0.05], [0.62, 0.66], [0.42, 0.36], 0.34, dress)
		m.frustum([0, 0.34, 0.08], [0.42, 0.28], [0.34, 0.2], 0.5, C.cotton, {
			top: C.red,
		})
		m.box([0, 0.86, 0.06], [0.2, 0.22, 0.2], C.skin, { top: C.hair })
		m.box([0, 0.86, 0.19], [0.25, 0.22, 0.08], C.hair)
		for (const s of [-1, 1]) {
			beam(m, [s * 0.2, 0.76, 0.08], [s * 0.18, 0.55, -0.34], 0.045, C.skin)
			m.box([s * 0.08, 1.06, 0.05], [0.06, 0.09, 0.06], C.hair)
		}
	})
}

/** Backstrap loom: warp from a post down to the strap round the weaver. */
function loom(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	colors: readonly [string, string],
) {
	m.at(x, 0, z, angle, () => {
		beam(m, [0, 0, 0], [0, 1.6, 0], 0.07, PAINT.timber, 5)
		m.made('thatch', () => m.box([0, 0, 1.65], [0.95, 0.04, 0.9], C.mat))
		const at = (t: number, s: number, lift = 0): P => [
			s,
			1.25 - 0.7 * t + lift,
			0.3 + 1.05 * t,
		]
		const band = (a: number, b: number, color: string, lift: number) =>
			sheet(
				m,
				at(a, -0.3, lift),
				at(b, -0.3, lift),
				at(b, 0.3, lift),
				at(a, 0.3, lift),
				color,
			)
		band(0, 0.45, C.cotton, 0)
		// Woven part, nearest the weaver, in stripes.
		for (let i = 0; i < 5; i++)
			band(0.45 + i * 0.11, 0.56 + i * 0.11, colors[i % 2]!, 0)
		for (const t of [0, 0.3, 0.45, 1])
			beam(m, at(t, -0.4, 0.03), at(t, 0.4, 0.03), 0.022, PAINT.timber)
		for (const s of [-0.3, 0.3]) beam(m, [0, 1.5, 0], at(0, s), 0.01, C.cotton)
		woman(m, 0, 1.65, colors[0])
	})
}

/** A spinner on her mat: the spindle turns in a small bowl. */
function spinner(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('thatch', () => m.box([0, 0, -0.1], [0.95, 0.04, 1.1], C.mat))
		woman(m, 0, 0.1, C.indigo)
		m.round([0.2, 0.04, -0.4], 0.08, 0.14, 0.09, C.clay, { sides: 6 })
		beam(m, [0.2, 0.08, -0.4], [0.2, 0.55, -0.32], 0.014, PAINT.timber)
		m.round([0.2, 0.18, -0.38], 0.02, 0.1, 0.12, C.cotton, { sides: 5 })
		basket(m, -0.62, -0.25)
	})
}

/** Cloaks and skeins drying over a pole between two forked posts, along x. */
function line(
	m: Mesher,
	x: number,
	z: number,
	length: number,
	angle: number,
	kind: 'cloaks' | 'hanks',
	seed: number,
) {
	const rnd = random(seed)
	const y = kind === 'cloaks' ? 1.85 : 1.65
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 1])
			beam(
				m,
				[(s * length) / 2, 0, 0],
				[(s * length) / 2, y + 0.1, 0],
				0.07,
				PAINT.timber,
				4,
			)
		beam(
			m,
			[-length / 2 - 0.15, y, 0],
			[length / 2 + 0.15, y, 0],
			0.035,
			PAINT.timber,
		)
		const step = kind === 'cloaks' ? 0.95 : 0.3
		const count = Math.floor((length - 0.2) / step)
		for (let i = 0; i < count; i++) {
			const u = (i + 0.5 - count / 2) * step
			const color = DYES[(i + seed) % DYES.length]!
			if (kind === 'hanks') {
				const low = y - 0.55 - rnd() * 0.2
				beam(m, [u, low, 0], [u, y + 0.03, 0], 0.11, color, 4, 0.04)
				continue
			}
			const edge = color === C.red ? C.cotton : C.red
			const low = y - 0.95 - rnd() * 0.2
			for (const s of [-1, 1]) {
				const quad = (top: number, bottom: number, c: string, out: number) => {
					const zAt = (h: number) => s * (0.04 + (y - h) * 0.28 + out)
					const l: P = [u - 0.4, top, zAt(top)]
					const r: P = [u + 0.4, top, zAt(top)]
					const br: P = [u + 0.4, bottom, zAt(bottom)]
					const bl: P = [u - 0.4, bottom, zAt(bottom)]
					if (!out) sheet(m, l, r, br, bl, c)
					else m.face(s > 0 ? [bl, br, r, l] : [l, r, br, bl], c)
				}
				quad(y + 0.04, low, color, 0)
				quad(low + 0.22, low + 0.08, edge, 0.035)
				// Tribute cloaks: a plain band or a square emblem.
				if (i % 2)
					quad(y - 0.3, y - 0.42, i % 4 === 1 ? C.black : C.cotton, 0.035)
			}
		}
	})
}

/** Folded cloaks tied in bales. */
function bales(m: Mesher, x: number, z: number, count: number, seed: number) {
	const rnd = random(seed)
	m.made('thatch', () => m.box([x, 0, z], [count * 0.65, 0.08, 0.7], C.mat))
	for (let i = 0; i < count; i++) {
		const u = x + (i + 0.5 - count / 2) * 0.62
		const layers = 2 + Math.floor(rnd() * 3)
		for (let j = 0; j < layers; j++)
			m.box(
				[u + (rnd() - 0.5) * 0.05, 0.08 + j * 0.12, z],
				[0.52, 0.11, 0.55],
				j === layers - 1 ? DYES[(i + seed) % DYES.length]! : C.cotton,
			)
	}
}

/** Light shade of thatch on four posts, higher at the -z side. */
function ramada(m: Mesher, [x0, z0, x1, z1]: Rect) {
	for (const x of [x0 + 0.15, x1 - 0.15])
		for (const [z, h] of [
			[z0 + 0.15, 2.3],
			[z1 - 0.15, 2],
		] as const)
			beam(m, [x, 0, z], [x, h, z], 0.08, PAINT.timber, 4)
	const ring = (lift: number): P[] => [
		[x0, 2.3 + lift, z0],
		[x1, 2.3 + lift, z0],
		[x1, 1.98 + lift, z1],
		[x0, 1.98 + lift, z1],
	]
	m.made('thatch', () => {
		m.loft(ring(0), ring(0.16), PAINT.thatch)
		m.face(ring(0), PAINT.thatch)
	})
}

/** Nopal carrying cochineal, the white tufts on its pads. */
function nopal(m: Mesher, x: number, z: number) {
	m.made('plant', () => {
		for (const [dx, y, dz, a] of [
			[0, 0, 0, 0.2],
			[-0.25, 0.5, 0.05, 1],
			[0.22, 0.55, -0.05, -0.6],
			[0.05, 0.95, 0, 0.4],
		] as const) {
			m.at(x + dx, y, z + dz, a, () => {
				m.frustum([0, 0, 0], [0.18, 0.09], [0.5, 0.09], 0.32, C.nopal)
				m.frustum([0, 0.32, 0], [0.5, 0.09], [0.22, 0.09], 0.22, C.nopal)
				sheet(
					m,
					[-0.08, 0.32, -0.08],
					[0.06, 0.3, -0.08],
					[0.08, 0.42, -0.08],
					[-0.05, 0.44, -0.08],
					C.cotton,
				)
			})
		}
	})
}

/** Trodden yard, low side walls and a back wall with a way to the water. */
function lot(m: Mesher, wall: string) {
	m.made('earth', () => {
		m.box([0, 0, 0], [16, 0.03, 14], C.yard)
		for (const x of [-7.8, 7.8]) m.box([x, 0, 1.7], [0.32, 1.35, 10.4], wall)
		for (const [x, w] of [
			[-4.6, 6.7],
			[4.6, 6.7],
		] as const)
			m.box([x, 0, 6.8], [w, 1.05, 0.32], wall)
	})
}

/** A wall closing the street front between rooms, with the entry in it. */
function gate(m: Mesher, x0: number, x1: number, wall: string) {
	const mid = (x0 + x1) / 2
	const side = (x1 - x0 - 1.2) / 2
	m.made('earth', () => {
		for (const x of [x0 + side / 2, x1 - side / 2])
			m.box([x, 0, -6.6], [side, 2.2, 0.34], wall)
	})
	m.box([mid, 2, -6.6], [1.7, 0.2, 0.42], PAINT.timber)
}

export const weaver: HouseModel = {
	w: 16,
	d: 14,
	variants: [
		// A dyers' house: two limed rooms, dye baths in the west yard.
		(m) => {
			lot(m, C.lime)
			room(m, [-7.9, -6.9, -1.7, -3.3], C.lime)
			room(m, [1.7, -6.9, 7.9, -3.3], C.lime, { door: 2, street: true })
			gate(m, -1.7, 1.7, C.lime)
			bales(m, 4.8, -2.7, 4, 2)
			dyeBath(m, -6.4, -1.6, C.red)
			dyeBath(m, -5, -0.2, C.indigo)
			dyeBath(m, -6.4, 1.3, C.ochre)
			pot(m, -3.6, -2.7, 1.1)
			loom(m, 3, 0, Math.PI / 2, [C.red, C.cotton])
			loom(m, 3, 2.1, Math.PI / 2, [C.blue, C.ochre])
			spinner(m, 6.3, -1.1, Math.PI / 2)
			basket(m, 6.9, 3.2, C.red)
			line(m, -4.3, 3.7, 5.6, 0, 'hanks', 1)
			line(m, -3.8, 5.4, 6, 0, 'cloaks', 3)
			line(m, 4.2, 4.9, 5.4, 0, 'cloaks', 6)
		},
		// Weavers under a shade, cochineal cactus grown in the yard.
		(m) => {
			lot(m, C.lime)
			room(m, [-7.9, -6.9, 2.6, -3.3], C.lime, { door: 2.2 })
			gate(m, 2.6, 7.9, C.lime)
			ramada(m, [6.1, -2.6, 7.6, 1.4])
			loom(m, 7.1, -1.6, -Math.PI / 2, [C.pink, C.cotton])
			loom(m, 7.1, 0.3, -Math.PI / 2, [C.indigo, C.cotton])
			spinner(m, 4.4, 2.1, Math.PI)
			bales(m, -5.6, -2.7, 4, 5)
			basket(m, -2.6, -2.8)
			basket(m, 3.4, -2)
			for (const [x, z] of [
				[-6.9, 4.6],
				[-5.6, 5.6],
				[-6.8, 6],
				[-4.6, 4.5],
			] as const)
				nopal(m, x, z)
			dyeBath(m, -5.8, 0.2, C.red)
			dyeBath(m, -3.9, 1.6, C.purple)
			pot(m, -7, 1.7, 1.2)
			line(m, -4.9, 3, 4.6, 0, 'hanks', 4)
			line(m, 2.8, 5.2, 7.6, 0, 'cloaks', 2)
		},
		// Bare adobe household: one room, a lean-to, colour on every side.
		(m) => {
			lot(m, C.adobe)
			room(m, [-3, -6.9, 4.2, -3.3], C.adobe, { street: true })
			gate(m, -7.9, -3, C.adobe)
			gate(m, 4.2, 7.9, C.adobe)
			ramada(m, [-7.6, -2.6, -4.6, 0.2])
			spinner(m, -5.8, -1.2, -Math.PI / 2)
			basket(m, -4, -2.1, C.blue)
			bales(m, -5.3, 0.9, 3, 8)
			loom(m, -4.6, 2.6, 0, [C.red, C.ochre])
			loom(m, 3.2, 0.9, Math.PI / 2, [C.blue, C.cotton])
			dyeBath(m, 6.3, -1.8, C.indigo)
			dyeBath(m, 6.4, 0.2, C.red)
			pot(m, 5, -2.7, 1.2)
			pot(m, 7, -2.8, 0.9)
			line(m, 6.6, 3.8, 4.6, Math.PI / 2, 'hanks', 2)
			line(m, 0.9, 4.2, 6.4, 0, 'cloaks', 5)
			line(m, -3.6, 5.8, 6, 0, 'cloaks', 1)
		},
	],
	plain(m) {
		m.box([-4.8, 0, -5.1], [6.2, 3, 3.6], C.lime, { top: PAINT.roof })
		m.box([4.8, 0, -5.1], [6.2, 3, 3.6], C.lime, { top: PAINT.roof })
		for (const [x, z, color] of [
			[-3.8, 5.4, C.red],
			[4.2, 4.9, C.blue],
			[-5.8, -0.2, C.indigo],
		] as const)
			m.box([x, 0.7, z], [x === -5.8 ? 1.8 : 5.4, 1.1, 0.6], color)
	},
	// The middle of the patio, left open in all three households.
	zones: [
		{
			x: 0,
			z: 0.6,
			w: 3,
			d: 3,
			y: 0.03,
			people: 4,
			mix: { woman: 3, porter: 1 },
			still: 0.5,
		},
	],
}
