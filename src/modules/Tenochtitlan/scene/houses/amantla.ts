import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const CLAY = '#9a5b3c'
const MAT = '#c2a45e'
const SKIN = '#8a5a3d'
const COTTON = '#ded6c4'
const JADE = '#4f8f6a'
const GOLD = '#d6a62c'
// Quetzal, scarlet macaw, lovely cotinga, parrot yellow.
const GREEN = '#23764a'
const SCARLET = '#b5301f'
const TURQUOISE = '#2489ad'
const PLUMES = [GREEN, SCARLET, TURQUOISE, GOLD]

/** Yard floor, and the ceiling height of the ranges. */
const FLOOR = 0.12
const H = 3

type P = [number, number, number]

/** A thin sheet seen from both sides: feathers, shields, cloth. */
function sheet(m: Mesher, points: P[], color: string) {
	m.face(points, color)
	m.face(points.toReversed(), color)
}

/** A flat patch facing -z: paint, shadow. */
function quad(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	color: string,
) {
	m.face(
		[
			[x - w / 2, y, z],
			[x - w / 2, y + h, z],
			[x + w / 2, y + h, z],
			[x + w / 2, y, z],
		],
		color,
	)
}

/** A flat patch lying on a floor or roof. */
function patch(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	color: string,
) {
	m.face(
		[
			[x - w / 2, y, z - d / 2],
			[x - w / 2, y, z + d / 2],
			[x + w / 2, y, z + d / 2],
			[x + w / 2, y, z - d / 2],
		],
		color,
	)
}

/** Point in an upright plane facing north. */
const polar = (x: number, y: number, z: number, a: number, r: number): P => [
	x + Math.sin(a) * r,
	y + Math.cos(a) * r,
	z,
]

/** Flat-roofed range with its front to -z and real doorways. */
function range(
	m: Mesher,
	w: number,
	d: number,
	h: number,
	doors: number[],
	band: string,
) {
	const front = -d / 2
	const door = 2.1
	m.box([0, 0, 0.3], [w, h, d - 0.6], STUCCO, { top: PAINT.roof })
	m.box([0, door, front + 0.3], [w, h - door, 0.6], STUCCO, { top: PAINT.roof })
	let from = -w / 2
	for (const x of [...doors, w / 2 + 0.65]) {
		const to = x - 0.65
		if (to > from) {
			m.box([(from + to) / 2, 0, front + 0.3], [to - from, door, 0.6], STUCCO)
			quad(m, (from + to) / 2, 0.02, front - 0.04, to - from, 0.7, band)
		}
		from = x + 0.65
	}
	for (const x of doors) {
		// Shadow, jambs' depth and a timber lintel.
		quad(m, x, 0.02, front + 0.56, 1.3, door, PAINT.dark)
		m.box([x, door - 0.14, front + 0.05], [1.6, 0.18, 0.16], PAINT.timber)
	}
	quad(m, 0, h - 0.55, front - 0.04, w, 0.3, band)
	for (const side of [-1, 1]) {
		m.box([0, h, side * (d / 2 - 0.14)], [w, 0.36, 0.28], STUCCO)
		m.box([side * (w / 2 - 0.14), h, 0], [0.28, 0.36, d - 0.56], STUCCO)
	}
}

/** Hanks of dyed and sorted feathers hung from a pole frame. */
function rack(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	angle: number,
	first: number,
) {
	m.at(x, y, z, angle, () => {
		for (const px of [-1.1, 1.1])
			m.box([px, 0, 0], [0.09, 1.7, 0.09], PAINT.timber)
		m.box([0, 1.62, 0], [2.4, 0.07, 0.07], PAINT.timber)
		m.made('plant', () => {
			for (let i = 0; i < 6; i++)
				m.frustum(
					[-0.85 + i * 0.34, 0.75 + (i % 3) * 0.08, 0],
					[0.26, 0.14],
					[0.08, 0.06],
					0.9 - (i % 3) * 0.08,
					PLUMES[(first + i) % 4]!,
				)
		})
	})
}

/** Feather shield: painted rings and a fringe of hanging plumes. */
function shield(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	angle: number,
	[rim, field, boss]: readonly [string, string, string],
) {
	m.at(x, y, z, angle, () => {
		for (const [r, dz, color] of [
			[0.48, 0, rim],
			[0.36, -0.035, field],
			[0.15, -0.07, boss],
		] as const)
			sheet(
				m,
				Array.from({ length: 8 }, (_, i) =>
					polar(0, 0, dz, (i / 8) * Math.PI * 2, r),
				),
				color,
			)
		for (let i = -2; i <= 2; i++) {
			const px = i * 0.17
			const top = -Math.sqrt(0.2 - px * px)
			sheet(
				m,
				[
					[px - 0.08, top, -0.01],
					[px + 0.08, top, -0.01],
					[px, top - 0.45, -0.01],
				],
				i % 2 ? rim : GREEN,
			)
		}
	})
}

/** A fan headdress on its stand: quetzal tail feathers round bands of cotinga and spoonbill. */
function headdress(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, FLOOR, z, angle, () => {
		for (const px of [-0.55, 0.55])
			m.box([px, 0, 0.1], [0.1, 1.7, 0.1], PAINT.timber)
		m.box([0, 1.45, 0.1], [1.4, 0.09, 0.09], PAINT.timber)
		const y = 1.6
		const fan = (x: number, cy: number, z: number, a: number, r: number): P => [
			x + Math.sin(a) * r,
			cy + Math.cos(a) * r,
			z + Math.cos(a) * r * 0.45,
		]
		m.made('plant', () => {
			for (let i = 0; i <= 18; i++) {
				const a = ((i - 9) / 9) * 1.75
				const r = 1.95 - Math.abs(i - 9) * 0.05
				const dz = i % 2 ? 0 : 0.035
				sheet(
					m,
					[
						fan(0, y, dz, a, 0.3),
						fan(0, y, dz, a - 0.1, r * 0.75),
						fan(0, y, dz, a, r),
						fan(0, y, dz, a + 0.1, r * 0.75),
					],
					i % 2 ? GREEN : '#2f8f55',
				)
			}
		})
		for (const [r0, r1, dz, color] of [
			[0.65, 0.95, -0.04, SCARLET],
			[0.32, 0.65, -0.08, TURQUOISE],
			[0, 0.32, -0.04, RED],
		] as const)
			for (let i = 0; i < 5; i++) {
				const a = -1.75 + (i * 3.5) / 5
				const b = a + 3.5 / 5
				sheet(
					m,
					[
						fan(0, y, dz, a, r0),
						fan(0, y, dz, a, r1),
						fan(0, y, dz, b, r1),
						fan(0, y, dz, b, r0),
					],
					color,
				)
			}
		for (let i = -2; i <= 2; i++)
			quad(m, ...fan(0, y - 0.05, -0.12, i * 0.55, 0.5), 0.13, 0.11, GOLD)
	})
}

/** A back standard (pamitl) finished and waiting on its pole. */
function standard(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	color: string,
	high = 2.6,
) {
	m.box([x, y, z], [0.08, high, 0.08], PAINT.timber)
	sheet(
		m,
		[
			[x, y + high - 0.9, z],
			[x, y + high - 0.1, z],
			[x + 0.6, y + high - 0.1, z],
			[x + 0.6, y + high - 0.9, z],
		],
		color,
	)
	for (let i = -2; i <= 2; i++)
		sheet(
			m,
			[
				polar(x, y + high, z, i * 0.4 - 0.12, 0.1),
				polar(x, y + high, z, i * 0.4, 0.85),
				polar(x, y + high, z, i * 0.4 + 0.12, 0.1),
			],
			i % 2 ? SCARLET : GREEN,
		)
}

function pot(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	fill: string,
) {
	m.round([x, y, z], r, r * 0.7, r * 1.4, CLAY, { sides: 6, top: fill })
}

/** A craftsperson sitting cross-legged, facing -z before turning. */
function worker(m: Mesher, x: number, z: number, angle: number, cloth: string) {
	m.at(x, FLOOR + 0.05, z, angle, () => {
		m.box([0, 0, -0.1], [0.66, 0.2, 0.46], cloth)
		m.frustum([0, 0.2, 0.02], [0.4, 0.26], [0.46, 0.24], 0.48, cloth)
		// Forearms reaching down to the work.
		for (const side of [-1, 1])
			sheet(
				m,
				[
					[side * 0.27, 0.54, -0.08],
					[side * 0.17, 0.54, -0.08],
					[side * 0.06, 0.24, -0.42],
					[side * 0.17, 0.24, -0.42],
				],
				SKIN,
			)
		m.box([0, 0.68, 0], [0.22, 0.25, 0.22], SKIN)
		m.box([0, 0.86, 0.04], [0.27, 0.13, 0.26], PAINT.black)
	})
}

/** A mat with a featherworker and their work: cotton backing, maguey leaf, glue, sorted plumes. */
function bench(m: Mesher, x: number, z: number, angle: number, seed: number) {
	m.at(x, 0, z, angle, () => {
		m.made('thatch', () => patch(m, 0, FLOOR + 0.04, -0.45, 1.9, 1.8, MAT))
		worker(m, 0, 0.05, 0, seed % 2 ? COTTON : SHADE)
		const top = FLOOR + 0.05
		m.box([0, top, -0.7], [0.75, 0.12, 0.55], PAINT.timber)
		patch(m, 0, top + 0.16, -0.7, 0.6, 0.45, COTTON)
		// The mosaic taking shape.
		patch(m, -0.08, top + 0.19, -0.7, 0.3, 0.3, PLUMES[seed % 4]!)
		for (let i = 0; i < 3; i++)
			m.box(
				[0.72, top, -0.95 + i * 0.3],
				[0.34, 0.07, 0.17],
				PLUMES[(seed + i) % 4]!,
				{ angle: (i - 1.5) * 0.15 },
			)
		pot(m, -0.68, top, -0.7, 0.16, '#d9cfa8')
		pot(m, -0.68, top, -0.25, 0.12, SCARLET)
	})
}

/** Small shrine to Coyotlinahual, patron of the amanteca: a coyote-headed image with a feather crest. */
function shrine(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, FLOOR, z, angle, () => {
		m.box([0, 0, 0], [1.8, 0.55, 1.4], STUCCO, { top: SHADE })
		m.box([0, 0.3, 0], [1.86, 0.19, 1.46], RED)
		m.box([0, 0, -0.85], [0.8, 0.28, 0.3], SHADE)
		m.box([0, 0.55, 0.55], [1.5, 1.5, 0.2], STUCCO)
		m.box([0, 2.05, 0.55], [1.7, 0.16, 0.3], BLUE)
		// Image: coyote pelt over a man's body.
		m.frustum([0, 0.55, 0.2], [0.55, 0.36], [0.4, 0.28], 0.7, OCHRE)
		m.box([0, 1.25, 0.16], [0.34, 0.3, 0.3], '#8d7658')
		m.box([0, 1.27, -0.08], [0.17, 0.14, 0.22], '#8d7658')
		m.box([0, 1.38, -0.2], [0.08, 0.06, 0.04], PAINT.black)
		for (const side of [-1, 1]) {
			m.frustum(
				[side * 0.12, 1.55, 0.2],
				[0.11, 0.08],
				[0.01, 0.01],
				0.2,
				'#8d7658',
			)
			sheet(
				m,
				[
					[side * 0.14, 1.5, 0.34],
					[side * 0.62, 1.95, 0.34],
					[side * 0.4, 1.4, 0.34],
				],
				side < 0 ? GREEN : SCARLET,
			)
		}
		pot(m, 0.6, 0.55, -0.35, 0.18, PAINT.black)
		pot(m, -0.6, 0.55, -0.35, 0.14, GOLD)
	})
}

/** Goldsmith's clay brazier with live charcoal, blowpipe, crucible and moulds. */
function forge(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, FLOOR, z, angle, () => {
		m.made('earth', () => {
			m.round([0, 0, 0], 0.28, 0.46, 0.42, CLAY, { sides: 8, top: '#2a2320' })
			m.box([0.7, 0, 0.3], [0.3, 0.14, 0.22], '#4a3a30')
			m.box([0.55, 0, -0.35], [0.24, 0.12, 0.2], '#4a3a30')
		})
		for (const [px, pz] of [
			[-0.12, -0.08],
			[0.13, 0.05],
			[-0.02, 0.17],
		] as const)
			m.box([px, 0.42, pz], [0.14, 0.07, 0.13], '#e0621f')
		m.box([0.02, 0.43, -0.15], [0.14, 0.14, 0.14], '#6b4636')
		m.box([-0.55, 0.46, 0.2], [0.8, 0.05, 0.05], '#b9a36a', { angle: 0.35 })
		worker(m, -1.15, 0.45, -Math.PI / 2 - 0.35, SHADE)
	})
}

/** Lapidary's place: sandstone grinding slab, water, sand and green stones. */
function lapidary(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('thatch', () => patch(m, 0, FLOOR + 0.04, -0.4, 1.7, 1.7, MAT))
		worker(m, 0, 0.1, 0, COTTON)
		m.made('stone', () => {
			m.box([0, FLOOR + 0.05, -0.65], [0.75, 0.2, 0.55], '#9b8d78')
			m.box([0.7, FLOOR, 0.1], [0.45, 0.36, 0.4], '#6f7468', { angle: 0.4 })
		})
		m.box([-0.1, FLOOR + 0.25, -0.65], [0.18, 0.09, 0.15], JADE)
		for (let i = 0; i < 3; i++)
			m.box(
				[0.5 + (i % 2) * 0.22, FLOOR + 0.05, -0.9 + i * 0.13],
				[0.13, 0.11, 0.12],
				i % 3 ? JADE : TURQUOISE,
				{ angle: i },
			)
		pot(m, -0.65, FLOOR + 0.05, -0.65, 0.22, BLUE)
	})
}

/** Finished shields set out on a timber frame. */
function display(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, FLOOR, z, angle, () => {
		for (const px of [-1.35, 1.35])
			m.box([px, 0, 0], [0.1, 2, 0.1], PAINT.timber)
		m.box([0, 1.9, 0], [2.9, 0.08, 0.08], PAINT.timber)
		shield(m, -0.65, 1.3, -0.08, 0, [SCARLET, TURQUOISE, GOLD])
		shield(m, 0.65, 1.3, -0.08, 0, [GOLD, SCARLET, GREEN])
	})
}

/** Portico of the back range, where the fine work is kept out of wind and sun. */
function hall(m: Mesher, band: string) {
	m.at(0, 0, 5.65, 0, () => range(m, 17.4, 4.1, H, [-5.6, 0, 5.6], band))
	m.box([0, 2.45, 2.6], [17.4, 0.3, 2], STUCCO, { top: PAINT.roof })
	m.box([0, 2.37, 1.68], [17.4, 0.14, 0.16], PAINT.timber)
	for (const x of [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5]) {
		m.box([x, FLOOR, 1.75], [0.34, 2.3, 0.34], STUCCO)
		m.box([x, FLOOR, 1.75], [0.38, 0.6, 0.38], band)
	}
	for (const [x, colors] of [
		[-2.8, [TURQUOISE, GOLD, SCARLET]],
		[2.8, [GREEN, SCARLET, GOLD]],
	] as const)
		shield(m, x, 1.7, 3.5, 0, colors)
}

/** Yard, street wall and gate; the workshop range stands on side `s` (-1 west, 1 east). */
function shell(m: Mesher, s: number, band: string) {
	m.made('earth', () => m.box([0, 0, 0], [17.6, FLOOR, 15.6], '#b3987a'))
	hall(m, band)
	m.at(s * 6.7, 0, -3.1, (s * Math.PI) / 2, () =>
		range(m, 9.2, 4, 2.7, [-2.4, 2.4], band),
	)
	// Street front: two stretches of wall and a doorway between them.
	for (const [a, b] of [
		[-s * 8.7, -s * 0.8],
		[s * 0.8, s * 4.7],
	] as const) {
		const x = (a + b) / 2
		const w = Math.abs(b - a)
		m.box([x, 0, -7.45], [w, 2.4, 0.45], STUCCO, { top: SHADE })
		quad(m, x, 0.02, -7.72, w, 0.7, band)
	}
	for (const x of [-0.9, 0.9])
		m.box([x, 0, -7.45], [0.24, 2.5, 0.6], PAINT.timber)
	m.box([0, 2.3, -7.45], [2.4, 0.5, 0.6], STUCCO)
	quad(m, 0, 2.32, -7.79, 2.4, 0.2, band)
	m.box([-s * 8.5, 0, -2.9], [0.4, 2.4, 9.1], STUCCO, { top: SHADE })
}

/** Mats of plumes laid out on a flat roof, sorted by colour. */
function drying(m: Mesher, x: number, y: number, z: number, seed: number) {
	const next = random(seed)
	m.made('thatch', () => patch(m, x, y + 0.08, z, 2.6, 1.8, MAT))
	// Loose tufts, quill ends together.
	for (let i = 0; i < 12; i++) {
		const px = x - 0.9 + (i % 4) * 0.6
		const pz = z - 0.55 + Math.floor(i / 4) * 0.55
		const lean = (next() - 0.5) * 0.3
		m.face(
			[
				[px - lean, y + 0.12, pz - 0.26],
				[px - 0.24 + lean, y + 0.12, pz + 0.24],
				[px + 0.24 + lean, y + 0.12, pz + 0.24],
			],
			PLUMES[(Math.floor(i / 4) + seed) % 4]!,
		)
	}
}

export const amantla: HouseModel = {
	w: 18,
	d: 16,
	zones: [
		{
			x: 0,
			z: -2.8,
			w: 4,
			d: 2.8,
			y: FLOOR,
			people: 3,
			mix: { commoner: 45, woman: 40, porter: 10, noble: 5 },
			still: 0.75,
		},
	],
	variants: [
		// Featherworkers' household.
		(m) => {
			const s = -1
			shell(m, s, RED)
			shield(m, -3, 1.45, -7.75, 0, [SCARLET, TURQUOISE, GOLD])
			headdress(m, 5.6, -0.3, 0.35)
			display(m, 7, -3.8, Math.PI / 2)
			shrine(m, 4.1, -6.1, Math.PI)
			bench(m, -3.4, -0.4, 0.4, 0)
			bench(m, -3.3, -4.4, Math.PI / 2, 1)
			bench(m, 3.2, 0, -0.5, 2)
			rack(m, 0.2, FLOOR, 0.6, 0, 0)
			forge(m, 4.6, -3.2, 0)
			drying(m, 4, H, 5.7, 1)
			drying(m, -3.5, H, 5.7, 3)
			drying(m, -6.7, 2.7, -3, 2)
			standard(m, 8, H, 6.8, TURQUOISE)
			standard(m, -8, H, 6.8, SCARLET)
		},
		// Lapidaries share the court with the amanteca.
		(m) => {
			const s = 1
			shell(m, s, BLUE)
			shield(m, 2.6, 1.45, -7.75, 0, [GOLD, SCARLET, GREEN])
			headdress(m, -6.3, -1.2, -0.7)
			shrine(m, -6.8, -5.7, -Math.PI / 2)
			lapidary(m, -3.6, -4.4, -Math.PI / 2)
			lapidary(m, -3.6, -1.6, -Math.PI / 2 + 0.4)
			bench(m, 3.3, -0.3, -0.4, 3)
			rack(m, -6.6, FLOOR, 0.8, 0.2, 1)
			rack(m, 3.6, FLOOR, -5.6, Math.PI / 2, 3)
			shield(m, -1.7, 1.7, 1.55, 0, [GOLD, TURQUOISE, SCARLET])
			standard(m, -0.2, FLOOR, 0.9, GOLD, 2.3)
			drying(m, -2.5, H, 5.7, 0)
			drying(m, 6.7, 2.7, -3, 2)
			drying(m, 3.5, H, 5.7, 1)
			standard(m, -8, H, 6.8, SCARLET)
		},
		// Goldsmith working beside featherworkers, under a grass shed.
		(m) => {
			const s = -1
			shell(m, s, OCHRE)
			for (const x of [4.2, 8.2])
				for (const z of [-6.4, -2.2])
					m.box([x, FLOOR, z], [0.14, 2.2, 0.14], PAINT.timber)
			m.made('thatch', () =>
				m.frustum([6.2, 2.32, -4.3], [4.8, 5], [3.4, 0.4], 0.8, PAINT.thatch),
			)
			forge(m, 6.4, -5.2, 0)
			forge(m, 6.4, -2.9, 0)
			headdress(m, -1.2, 0.5, 0)
			display(m, 5.8, 0, 0.3)
			shrine(m, 2.9, -6.1, Math.PI)
			bench(m, -3.3, -1.2, Math.PI / 2, 2)
			bench(m, -3.3, -4.6, Math.PI / 2, 0)
			rack(m, 2.8, FLOOR, 0.4, -0.3, 2)
			for (const x of [-5, 5]) drying(m, x, H, 5.7, x + 6)
			standard(m, -6.8, 2.7, -6.5, GREEN)
			shield(m, -3, 1.45, -7.75, 0, [TURQUOISE, GOLD, SCARLET])
		},
	],
	plain(m) {
		patch(m, 0, FLOOR, 0, 17.6, 15.6, '#b3987a')
		m.box([0, 0, 5.65], [17.4, H, 4.1], STUCCO, { top: PAINT.roof })
		m.box([-6.7, 0, -3.1], [4, 2.7, 9.2], STUCCO, { top: PAINT.roof })
		m.box([2, 0, -7.45], [13.4, 2.4, 0.45], STUCCO)
		quad(m, 5.6, 0.2, -0.3, 2.8, 2.8, GREEN)
		quad(m, 5.6, 1.2, -0.34, 1.5, 1.1, SCARLET)
		patch(m, 0, H + 0.04, 5.7, 3, 1.8, TURQUOISE)
	},
}
