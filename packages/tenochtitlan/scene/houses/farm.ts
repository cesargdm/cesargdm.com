import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'

import { random } from '../../city'
import { heap as mound, PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { cooking } from './wares'

type P = [number, number, number]

const C = {
	yard: '#9c8565',
	lime: '#e9e1d0',
	adobe: PAINT.adobe,
	red: '#96382a',
	mud: '#3b3127',
	chapin: '#54422f',
	leaf: '#87a04a',
	willow: '#768a4c',
	weed: '#4c5b2c',
	maize: '#cfa03a',
	maizeRed: '#8e3b2a',
	maizeBlue: '#4a4658',
	husk: '#c8b483',
	amaranth: '#7e2c45',
	chilli: '#a12d1f',
}
const COBS = [C.maize, C.maize, C.husk, C.maizeRed, C.maizeBlue]

/** A pole, stick or cord between two points. */
function beam(
	m: Mesher,
	a: P,
	b: P,
	r: number,
	color: string,
	sides = 4,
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

/**
 * Adobe on a stone footing, a doorway to the street (-z) and one to the yard,
 * roofed with earth on beams or with grass thatch.
 */
function house(
	m: Mesher,
	[x, z]: [number, number],
	[w, d]: [number, number],
	wall: string,
	roof: 'flat' | 'thatch',
) {
	const h = 2.4
	const t = 0.35
	const door = 1.15
	const lintel = 1.85
	const side = (w - door) / 2
	m.at(x, 0, z, 0, () => {
		for (const s of [-1, 1]) {
			const fz = (s * (d - t)) / 2
			for (const k of [-1, 1])
				m.box([(k * (door + side)) / 2, 0, fz], [side, h, t], wall)
			m.box([0, lintel, fz], [door, h - lintel, t - 0.08], wall)
			m.box([(s * (w - t)) / 2, 0, 0], [t, h, d - t * 2], wall)
		}
		for (const s of [-1, 1]) {
			const fz = (s * d) / 2
			for (const k of [-1, 1]) {
				const cx = (k * (door + side)) / 2
				// Red dado on the limed houses, the usual Mexica finish.
				if (wall === C.lime)
					m.box([cx, 0.35, fz], [side - 0.02, 0.45, 0.07], C.red)
				m.box(
					[(k * (door + 0.14)) / 2, 0, fz],
					[0.14, lintel, 0.1],
					PAINT.timber,
				)
			}
			m.box([0, lintel, fz], [door + 0.6, 0.18, 0.12], PAINT.timber)
		}
		// Dark heart of the house, so neither doorway looks through.
		m.box([0, 0, 0], [w - t * 2 - 0.05, h - 0.05, 0.1], PAINT.dark)
		m.box([0, 0, 0], [w + 0.14, 0.2, d + 0.14], PAINT.stone, {
			top: PAINT.dark,
		})
		if (roof === 'flat') {
			m.made('earth', () =>
				m.box([0, h, 0], [w + 0.1, 0.18, d + 0.1], PAINT.roof),
			)
			for (const s of [-1, 1]) {
				m.box([0, h + 0.18, (s * (d - 0.2)) / 2], [w + 0.18, 0.34, 0.26], wall)
				m.box([(s * (w - 0.2)) / 2, h + 0.18, 0], [0.26, 0.34, d - 0.36], wall)
				// Beam ends showing under the roof.
				for (let i = 0; i < 4; i++)
					m.box(
						[((i - 1.5) * (w - 0.8)) / 3, h - 0.22, s * (d / 2 + 0.1)],
						[0.15, 0.15, 0.3],
						PAINT.timber,
					)
			}
			return
		}
		const ring = (rw: number, rd: number, y: number): P[] => [
			[-rw / 2, y, -rd / 2],
			[rw / 2, y, -rd / 2],
			[rw / 2, y, rd / 2],
			[-rw / 2, y, rd / 2],
		]
		// Thatch laid in two courses.
		m.made('thatch', () => {
			m.loft(
				ring(w + 1.1, d + 1.1, h - 0.1),
				ring(w + 0.1, d / 2 + 0.55, h + 0.85),
				PAINT.thatch,
			)
			m.loft(
				ring(w + 0.35, d / 2 + 0.85, h + 0.8),
				ring(w - 0.4, 0.3, h + 1.9),
				PAINT.thatch,
			)
		})
		beam(m, [-w / 2, h + 1.94, 0], [w / 2, h + 1.94, 0], 0.13, PAINT.timber, 5)
	})
}

/** Cuexcomatl: a bellied clay bin on stones under a grass cap. */
function cuexcomatl(m: Mesher, x: number, z: number, s: number) {
	m.at(x, 0, z, 0, () => {
		for (const dx of [-0.42, 0.42])
			m.box([dx * s, 0, 0], [0.35, 0.3, 1.2 * s], PAINT.stone)
		m.made('earth', () => {
			const profile = [
				[0.65, 0.25],
				[1.04, 1.05],
				[0.92, 1.75],
				[0.5, 2.35],
			] as const
			for (let i = 1; i < profile.length; i++) {
				const [r0, y0] = profile[i - 1]!
				const [r1, y1] = profile[i]!
				m.round([0, y0 * s, 0], r0 * s, r1 * s, (y1 - y0) * s, C.adobe, {
					sides: 8,
				})
			}
		})
		// Hatch near the foot, where grain is drawn out.
		m.box([0, 0.65 * s, -0.95 * s], [0.34, 0.34, 0.16], PAINT.timber)
		m.made('thatch', () => {
			m.round([0, 2.25 * s, 0], 0.95 * s, 0.5 * s, 0.4 * s, PAINT.thatch, {
				sides: 8,
			})
			m.round([0, 2.65 * s, 0], 0.5 * s, 0, 0.55 * s, PAINT.thatch, {
				sides: 8,
			})
		})
	})
}

/** Cencalli: a crib of notched poles, cobs showing between them. */
function cencalli(m: Mesher, x: number, z: number, w: number, d: number) {
	m.at(x, 0, z, 0, () => {
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				m.box(
					[(sx * (w - 0.3)) / 2, 0, (sz * (d - 0.3)) / 2],
					[0.4, 0.4, 0.4],
					PAINT.stone,
				)
		m.box([0, 0.4, 0], [w - 0.3, 1.9, d - 0.3], '#8f6d2e')
		m.made('timber', () => {
			for (let i = 0; i < 7; i++) {
				const y = 0.42 + i * 0.27
				for (const s of [-1, 1]) {
					m.box([0, y, (s * d) / 2], [w + 0.35, 0.13, 0.16], PAINT.timber)
					m.box(
						[(s * w) / 2, y + 0.135, 0],
						[0.16, 0.13, d + 0.35],
						PAINT.timber,
					)
				}
			}
		})
		// Ears seen through the gaps between the poles.
		const rnd = random(31)
		for (let i = 0; i < 64; i++) {
			const s = i % 2 ? 1 : -1
			const along = i % 4 < 2
			const u = (rnd() - 0.5) * ((along ? w : d) - 0.6)
			const y = 0.55 + Math.floor(rnd() * 6) * 0.27 + (along ? 0 : 0.135)
			const out = s * ((along ? d : w) / 2 - 0.11)
			const at = (du: number, dy: number): P =>
				along ? [u + s * du, y + dy, out] : [out, y + dy, u - s * du]
			m.face(
				[at(-0.16, 0), at(0.16, 0), at(0.16, 0.14), at(-0.16, 0.14)],
				COBS[i % COBS.length]!,
			)
		}
		m.made('thatch', () => {
			m.frustum(
				[0, 2.3, 0],
				[w + 0.9, d + 0.9],
				[w * 0.7, 0.2],
				1.2,
				PAINT.thatch,
			)
		})
	})
}

/** A level rectangle seen only from above. */
function flat(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	[w, d]: [number, number],
	color: string,
	angle = 0,
) {
	m.at(x, y, z, angle, () =>
		m.face(
			[
				[-w / 2, 0, -d / 2],
				[-w / 2, 0, d / 2],
				[w / 2, 0, d / 2],
				[w / 2, 0, -d / 2],
			],
			color,
		),
	)
}

/** Almácigo: lake mud spread on reeds and cut into chapines, one seed each. */
function seedbed(
	m: Mesher,
	x: number,
	z: number,
	columns: number,
	rows: number,
	seed: number,
) {
	const size = 0.62
	const w = columns * size
	const d = rows * size
	const rnd = random(seed)
	m.at(x, 0, z, 0, () => {
		m.made('earth', () => {
			m.box([0, 0, 0], [w + 0.16, 0.15, d + 0.16], C.mud)
			for (let i = 0; i < columns; i++)
				for (let j = 0; j < rows; j++)
					flat(
						m,
						(i + 0.5) * size - w / 2,
						0.18,
						(j + 0.5) * size - d / 2,
						[size - 0.09, size - 0.09],
						C.chapin,
					)
		})
		m.made('plant', () => {
			// The first rows are up; the last are freshly cut.
			for (let i = 0; i < columns; i++)
				for (let j = 0; j < rows - 2; j++) {
					const cx = (i + 0.5) * size - w / 2 + (rnd() - 0.5) * 0.15
					const cz = (j + 0.5) * size - d / 2 + (rnd() - 0.5) * 0.15
					const tall = 0.08 + rnd() * 0.1 + (rows - j) * 0.012
					const tip: P = [cx, 0.18 + tall, cz]
					const foot: P[] = [0, 1, 2].map((k) => [
						cx + Math.cos(k * 2.1 + i + j) * 0.16,
						0.18,
						cz + Math.sin(k * 2.1 + i + j) * 0.16,
					])
					foot.forEach((p, k) => m.face([foot[(k + 1) % 3]!, p, tip], C.leaf))
				}
		})
		for (const s of [-1, 1]) {
			const ex = w / 2 + 0.12
			const ez = d / 2 + 0.12
			beam(m, [-ex, 0.14, s * ez], [ex, 0.14, s * ez], 0.07, PAINT.thatch)
			beam(m, [s * ex, 0.14, -ez], [s * ex, 0.14, ez], 0.07, PAINT.thatch)
		}
	})
}

/** A heap of canal muck with water weed thrown over it. */
function heap(m: Mesher, x: number, z: number, r: number) {
	m.made('earth', () => {
		mound(m, [x, 0, z], r, r * 0.6, C.mud, 9, 'earth')
	})
	m.made('plant', () => {
		mound(
			m,
			[x - r * 0.4, r * 0.12, z + r * 0.2],
			r * 0.5,
			r * 0.35,
			C.weed,
			7,
			'earth',
		)
		mound(
			m,
			[x + r * 0.25, r * 0.35, z - r * 0.1],
			r * 0.4,
			r * 0.33,
			C.weed,
			7,
			'earth',
		)
	})
}

/** Huictli: an oak digging stick ending in a flat blade, leant from `a` to `b`. */
function huictli(m: Mesher, a: P, b: P) {
	const neck: P = [
		a[0] + (b[0] - a[0]) * 0.3,
		a[1] + (b[1] - a[1]) * 0.3,
		a[2] + (b[2] - a[2]) * 0.3,
	]
	beam(m, a, neck, 0.04, PAINT.timber, 4, 0.14)
	beam(m, neck, b, 0.045, PAINT.timber)
}

/** The mud scoop: a long pole, a hoop and a net bag. */
function scoop(m: Mesher, a: P, b: P) {
	beam(m, a, b, 0.045, PAINT.timber)
	const [x, y, z] = a
	const ring: P[] = Array.from({ length: 6 }, (_, i) => {
		const t = (i / 6) * Math.PI * 2
		return [x + Math.cos(t) * 0.3, y + Math.sin(t) * 0.3, z]
	})
	ring.forEach((p, i) => {
		beam(m, p, ring[(i + 1) % 6]!, 0.035, PAINT.timber)
		if (i % 2) beam(m, p, [x, y - 0.05, z + 0.5], 0.015, C.husk, 3)
	})
}

/** A dugout lying along x, open, loaded with mud and weed. */
function canoe(m: Mesher, x: number, z: number, length: number) {
	const ring = (l: number, w: number, y: number): P[] => [
		[-l / 2, y, 0],
		[-l * 0.32, y, -w / 2],
		[l * 0.32, y, -w / 2],
		[l / 2, y, 0],
		[l * 0.32, y, w / 2],
		[-l * 0.32, y, w / 2],
	]
	m.at(x, 0, z, 0, () => {
		m.made('timber', () => {
			const low = ring(length * 0.86, 0.5, 0.05)
			const out = ring(length, 0.95, 0.55)
			const inner = ring(length - 0.3, 0.78, 0.55)
			const floor = ring(length * 0.82, 0.42, 0.16)
			for (let i = 0; i < 6; i++) {
				const j = (i + 1) % 6
				m.face([low[j]!, low[i]!, out[i]!, out[j]!], PAINT.timber)
				m.face([floor[i]!, floor[j]!, inner[j]!, inner[i]!], PAINT.dark)
				m.face([out[j]!, out[i]!, inner[i]!, inner[j]!], PAINT.timber)
			}
			m.face([...floor].reverse(), PAINT.dark)
		})
		m.made('earth', () =>
			m.round([-length * 0.12, 0.16, 0], 0.34, 0.1, 0.45, C.mud, { sides: 7 }),
		)
		m.made('plant', () =>
			m.round([length * 0.16, 0.16, 0], 0.32, 0.05, 0.38, C.weed, { sides: 6 }),
		)
		beam(
			m,
			[-length * 0.4, 0.62, -0.25],
			[length * 0.36, 0.66, 0.3],
			0.035,
			PAINT.timber,
		)
	})
}

/** A pole rack hung with maize ears, amaranth heads and chilli strings. */
function rack(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	length: number,
	seed: number,
) {
	const rnd = random(seed)
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 0, 1]) {
			const u = (s * length) / 2
			beam(m, [u, 0, 0], [u, 2.1, 0], 0.07, PAINT.timber)
		}
		const end = length / 2 + 0.2
		for (const y of [1.25, 2])
			beam(m, [-end, y, 0], [end, y, 0], 0.045, PAINT.timber)
		const count = Math.floor(length / 0.31)
		for (let i = 0; i < count; i++) {
			const u = -length / 2 + 0.2 + (i * (length - 0.4)) / (count - 1)
			// Ears knotted by their husks, in bunches.
			const color = COBS[Math.floor(rnd() * COBS.length)]!
			m.frustum([u, 1.52, 0], [0.11, 0.11], [0.23, 0.23], 0.46, color, {
				top: C.husk,
			})
			if (i % 3 === 2)
				beam(m, [u, 0.6, 0], [u, 1.25, 0], 0.07, C.chilli, 4, 0.02)
			else
				m.made('plant', () =>
					m.round([u, 0.72, 0], 0.03, 0.13, 0.52, C.amaranth, { sides: 4 }),
				)
		}
	})
}

/** A petate spread with things drying in the November sun. */
function mat(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	colors: string[],
	seed: number,
) {
	const rnd = random(seed)
	m.made('thatch', () => m.box([x, 0.03, z], [w, 0.05, d], C.husk))
	for (let i = 0; i < 16; i++)
		flat(
			m,
			x + (rnd() - 0.5) * (w - 0.3),
			0.1,
			z + (rnd() - 0.5) * (d - 0.3),
			[0.26, 0.1],
			colors[i % colors.length]!,
			rnd() * 3,
		)
}

/** Ahuejote, the slim upright willow that holds the chinampa's edge. */
function ahuejote(m: Mesher, x: number, z: number, h: number) {
	beam(m, [x, 0, z], [x, h * 0.45, z], 0.16, PAINT.timber, 5, 0.1)
	m.made('plant', () => {
		const profile = [
			[0.3, 0.32],
			[0.78, 0.46],
			[0.72, 0.7],
			[0.5, 0.87],
			[0.08, 0.98],
		] as const
		for (let i = 1; i < profile.length; i++) {
			const [r0, y0] = profile[i - 1]!
			const [r1, y1] = profile[i]!
			m.round([x, y0 * h, z], r0, r1, (y1 - y0) * h, C.willow, { sides: 5 })
		}
	})
}

/** The lot: trodden earth, a muddy landing at the back and its stakes. */
function lot(m: Mesher) {
	m.made('earth', () => {
		m.box([0, 0, -0.75], [14, 0.04, 10.5], C.yard)
		m.box([0, 0, 5.25], [14, 0.04, 1.5], C.mud)
	})
	for (let i = 0; i < 9; i++) {
		const x = -6 + i * 1.5
		beam(m, [x, 0, 4.45], [x, 0.3 + (i % 3) * 0.07, 4.45], 0.07, PAINT.timber)
	}
}

export const farm: HouseModel = {
	w: 14,
	d: 12,
	variants: [
		// A limed flat-roofed house with two clay bins.
		(m) => {
			lot(m)
			house(m, [-3.5, -3.5], [6, 3.8], C.lime, 'flat')
			cooking(m, -1.2, 0.04, -0.8)
			cuexcomatl(m, 1.2, -4.3, 1.1)
			cuexcomatl(m, 4.3, -4.1, 0.95)
			seedbed(m, 4.6, 0.9, 6, 7, 5)
			rack(m, -4.7, 1.2, Math.PI / 2, 3.2, 11)
			mat(m, -3, -0.3, 1.3, 1.7, [C.chilli], 2)
			heap(m, -5.4, 3.4, 0.95)
			heap(m, -3.6, 3.6, 0.6)
			canoe(m, 0.6, 5.15, 4.8)
			huictli(m, [-5.6, 0.05, -1], [-5.6, 1.6, -1.55])
			huictli(m, [-5, 0.05, -0.95], [-5.1, 1.55, -1.55])
			scoop(m, [-2.5, 0.4, 3.4], [2.6, 0.12, 3.9])
			ahuejote(m, -6.2, 5, 6.4)
			ahuejote(m, 4.6, 5.1, 7)
			ahuejote(m, 6.2, 5, 5.8)
		},
		// Bare adobe under thatch, the harvest in a pole crib.
		(m) => {
			lot(m)
			house(m, [3.4, -3.5], [5.6, 3.5], C.adobe, 'thatch')
			cooking(m, -0.2, 0.04, -0.4)
			cencalli(m, -3.9, -3.7, 3.4, 2.4)
			seedbed(m, -4.6, 1, 6, 6, 8)
			rack(m, 4.8, 1.3, Math.PI / 2, 3.4, 23)
			mat(m, 2.9, -0.6, 1.4, 1.4, COBS, 4)
			heap(m, 5.3, 3.5, 0.85)
			heap(m, -5.6, 3.6, 0.65)
			canoe(m, -1.2, 5.15, 4.4)
			huictli(m, [0.9, 0.05, -1.15], [0.95, 1.55, -1.7])
			huictli(m, [1.4, 0.05, -1.15], [1.35, 1.6, -1.7])
			scoop(m, [2.4, 0.4, 3.5], [-2.6, 0.12, 3.9])
			ahuejote(m, -6.2, 5.1, 7)
			ahuejote(m, 3, 5.1, 5.6)
			ahuejote(m, 6.2, 5, 6.6)
		},
		// Two rooms round the yard, one bin and a long seedbed.
		(m) => {
			lot(m)
			house(m, [-1.2, -3.9], [5.2, 3.2], C.lime, 'flat')
			house(m, [-4.8, 0.3], [3, 3.6], C.adobe, 'thatch')
			cooking(m, -1, 0.04, -1.2)
			cuexcomatl(m, -5.4, -4.2, 1.1)
			seedbed(m, 4.4, -1.4, 7, 8, 13)
			rack(m, -0.2, 3.9, 0, 3, 37)
			mat(m, 3.4, 2.8, 2, 1.3, [C.amaranth, C.chilli], 6)
			heap(m, -5.3, 3.6, 0.8)
			heap(m, 5.6, 3.5, 0.75)
			canoe(m, 1.4, 5.15, 5)
			huictli(m, [1.9, 0.05, -4], [1.47, 1.6, -4])
			huictli(m, [1.95, 0.05, -3.5], [1.47, 1.55, -3.5])
			scoop(m, [-2.6, 0.35, 3], [-2.9, 0.1, -1.8])
			ahuejote(m, -6.2, 5, 6)
			ahuejote(m, -2.6, 5.1, 7)
			ahuejote(m, 6.2, 5, 6.4)
		},
	],
	plain(m) {
		m.box([-2.5, 0, -3.5], [6, 2.9, 3.8], C.lime, { top: PAINT.roof })
		m.made('earth', () => m.box([4.4, 0, 0.6], [3.8, 0.2, 4.4], C.chapin))
		m.made('thatch', () =>
			m.round([2.6, 0, -4], 1.1, 0.2, 3.2, PAINT.thatch, { sides: 6 }),
		)
		m.made('plant', () => {
			for (const x of [-6.2, 5.4])
				m.round([x, 1.5, 5], 0.7, 0, 5, C.willow, { sides: 3 })
		})
	},
	zones: [
		{
			x: -0.2,
			z: 1,
			w: 3.4,
			d: 3,
			y: 0.04,
			people: 4,
			mix: { commoner: 2, woman: 2 },
			still: 0.5,
		},
	],
}
