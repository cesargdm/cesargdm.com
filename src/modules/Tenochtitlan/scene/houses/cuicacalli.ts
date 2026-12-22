import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

// After Durán, Ritos ch. 21: large, well-worked rooms round a great patio where the
// youths of each ward danced before sunset, the drums in the middle.

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const TEZONTLE = '#874a3c'
const TIMBER = '#6b4a2f'
const SKIN = '#9c6644'
const HAIR = '#1d1713'
const MAT = '#b59a5c'
const FLOWERS = ['#b8342a', '#d9a21b', '#e9e1d0', '#a34a73']
const CLOTH = [STUCCO, '#ded3bb', OCHRE, BLUE, RED]

/** Patio and room floor. */
const BASE = 0.5
const H = 3.3
/** Depth of the porticoes. */
const PORCH = 1.3
/** Middle of the patio. */
const MID = -0.3

type Paint = { band: string; trim: string }

/** Upright quad facing -z. */
function quad(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z: number,
	color: string,
) {
	m.face(
		[
			[x0, y0, z],
			[x0, y1, z],
			[x1, y1, z],
			[x1, y0, z],
		],
		color,
	)
}

/** Painted frieze facing -z: a coloured band edged in black, with jade discs. */
function frieze(
	m: Mesher,
	x0: number,
	x1: number,
	y: number,
	z: number,
	{ band, trim }: Paint,
) {
	quad(m, x0, x1, y, y + 0.55, z - 0.035, band)
	quad(m, x0, x1, y - 0.1, y, z - 0.035, BLACK)
	const count = Math.max(1, Math.round((x1 - x0) / 2.6))
	for (let i = 0; i < count; i++) {
		const x = x0 + ((i + 0.5) / count) * (x1 - x0)
		{
			const [r, dz, color] = [0.25, 0.07, i % 2 ? trim : STUCCO]
			m.face(
				[
					[x - r, y + 0.275, z - dz],
					[x, y + 0.275 + r, z - dz],
					[x + r, y + 0.275, z - dz],
					[x, y + 0.275 - r, z - dz],
				],
				color,
			)
		}
	}
}

/** Dado and frieze on a blank wall face, turned to look outwards. */
function outside(
	m: Mesher,
	angle: number,
	width: number,
	half: number,
	h: number,
	paint: Paint,
) {
	m.at(0, 0, 0, angle, () => {
		quad(m, -width / 2, width / 2, 0, 0.75, -half - 0.035, paint.band)
		frieze(m, -width / 2, width / 2, h - 0.75, -half, paint)
	})
}

/** A flat-roofed range whose portico (-z) looks onto the patio. */
function range(
	m: Mesher,
	w: number,
	d: number,
	h: number,
	bays: number,
	paint: Paint,
) {
	const front = -d / 2
	const wall = front + PORCH
	const lintel = h - 0.95
	m.box([0, 0, PORCH / 2], [w, h, d - PORCH], STUCCO, { top: PAINT.roof })
	// Roof over the portico, with a timber ceiling.
	m.box([0, lintel, front + PORCH / 2], [w, h - lintel, PORCH], STUCCO, {
		top: PAINT.roof,
	})
	m.face(
		[
			[-w / 2, lintel, front],
			[w / 2, lintel, front],
			[w / 2, lintel, wall],
			[-w / 2, lintel, wall],
		],
		TIMBER,
	)
	frieze(m, -w / 2, w / 2, h - 0.72, front, paint)
	quad(m, -w / 2, w / 2, 0, 0.75, wall - 0.035, paint.band)
	const bay = w / bays
	for (let i = 0; i <= bays; i++) {
		const x = Math.max(-w / 2 + 0.22, Math.min(w / 2 - 0.22, -w / 2 + i * bay))
		m.at(x, 0, front + 0.24, 0, () =>
			body(m, [0.44, 0.44], [0.44, 0.44], 0, lintel, paint.band),
		)
	}
	for (let i = 0; i < bays; i++) {
		const x = -w / 2 + (i + 0.5) * bay
		quad(m, x - 0.65, x + 0.65, 0, 2.05, wall - 0.07, PAINT.dark)
	}
}

function parapet(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
) {
	for (const side of [-1, 1]) {
		m.box([x, y, z + side * (d / 2 - 0.12)], [w, 0.3, 0.24], STUCCO)
		m.box([x + side * (w / 2 - 0.12), y, z], [0.24, 0.3, d - 0.48], STUCCO)
	}
}

/** Stepped merlons in a row along x. */
function merlons(
	m: Mesher,
	width: number,
	y: number,
	z: number,
	count: number,
	color: string,
) {
	for (let i = 0; i < count; i++) {
		const x = ((i + 0.5) / count - 0.5) * width
		m.frustum([x, y, z], [0.66, 0.22], [0.24, 0.22], 0.55, color)
	}
}

/** Platform, stair, gate range, side ranges and the main hall on the south. */
function house(m: Mesher, paint: Paint, hall: number) {
	m.made('stone', () => m.box([0, 0, 0.4], [23.8, 0.36, 19.2], TEZONTLE))
	m.box([0, 0.36, 0.4], [23.9, BASE - 0.36, 19.3], STUCCO, { top: SHADE })
	m.box([0, 0, -9.45], [4.4, 0.34, 0.6], STUCCO, { top: SHADE })
	m.box([0, 0, -9.82], [4.4, 0.17, 0.36], SHADE)
	m.at(0, BASE, 0, 0, () => {
		for (const side of [-1, 1]) {
			// Gate rooms, their porticoes facing the patio.
			m.at(side * 6.8, 0, -7.6, Math.PI, () => {
				range(m, 10, 3.2, H, 2, paint)
				outside(m, Math.PI, 10, 1.6, H, paint)
			})
			quad(
				m,
				side * 1.95 - 0.16,
				side * 1.95 + 0.16,
				0,
				2.55,
				-9.24,
				paint.band,
			)
			m.at(side * 10, 0, MID, (side * Math.PI) / 2, () => {
				range(m, 11.4, 3.6, H, 3, paint)
				outside(m, Math.PI, 11.4, 1.8, H, paint)
			})
			// End walls of the gate rooms.
			m.at(side * 6.8, 0, -7.6, 0, () =>
				outside(m, (-side * Math.PI) / 2, 3.2, 5, H, paint),
			)
			parapet(m, side * 6.8, H, -7.6, 10, 3.2)
			parapet(m, side * 10, H, MID, 3.6, 11.4)
		}
		// Gate passage: roof on timber lintels.
		m.box([0, 2.55, -7.6], [3.6, H - 2.55, 3.2], STUCCO, { top: PAINT.roof })
		for (const z of [-9.25, -5.95])
			m.box([0, 2.35, z], [4.1, 0.22, 0.3], TIMBER)
		m.at(0, 0, -7.6, 0, () => frieze(m, -1.8, 1.8, H - 0.75, -1.6, paint))
		m.at(0, 0, 7.6, 0, () => {
			range(m, 23.6, 4.4, hall, 6, paint)
			outside(m, Math.PI, 23.6, 2.2, hall, paint)
			for (const side of [-1, 1])
				outside(m, (side * Math.PI) / 2, 4.4, 11.8, hall, paint)
			parapet(m, 0, hall, 0, 23.6, 4.4)
		})
	})
}

/** Four sides only: what stands on the floor needs no lid or sole. */
function body(
	m: Mesher,
	[w0, d0]: readonly [number, number],
	[w1, d1]: readonly [number, number],
	y0: number,
	y1: number,
	color: string,
) {
	const ring = (
		w: number,
		d: number,
		y: number,
	): [number, number, number][] => [
		[-w / 2, y, -d / 2],
		[w / 2, y, -d / 2],
		[w / 2, y, d / 2],
		[-w / 2, y, d / 2],
	]
	const low = ring(w0, d0, y0)
	const high = ring(w1, d1, y1)
	for (let i = 0; i < 4; i++) {
		const j = (i + 1) % 4
		m.face([low[j]!, low[i]!, high[i]!, high[j]!], color)
	}
}

/** One young person, facing local -z; girls with flowers in their hair. */
function dancer(m: Mesher, i: number) {
	const girl = i % 2 === 1
	const cloth = CLOTH[(i * 3) % CLOTH.length]!
	if (girl) body(m, [0.56, 0.4], [0.36, 0.24], 0, 0.8, STUCCO)
	else body(m, [0.3, 0.2], [0.34, 0.22], 0, 0.7, SKIN)
	body(m, girl ? [0.54, 0.34] : [0.36, 0.26], [0.46, 0.26], 0.66, 1.3, cloth)
	m.box([0, 1.3, 0], [0.28, 0.28, 0.26], SKIN, {
		top: girl ? FLOWERS[Math.floor(i / 2) % 2]! : HAIR,
	})
}

/** A round dance: hands joined from each dancer to the next; `arc` < 1 leaves it open. */
function ring(m: Mesher, count: number, rx: number, rz: number, arc = 1) {
	const spot = (i: number) => {
		const a = (i / count) * Math.PI * 2 * arc + 0.2
		return [Math.cos(a) * rx, MID + Math.sin(a) * rz] as const
	}
	for (let i = 0; i < count; i++) {
		const [x, z] = spot(i)
		m.at(x, BASE, z, Math.atan2(x, z - MID), () => dancer(m, i))
		if (arc < 1 && i === count - 1) continue
		const [nx, nz] = spot(i + 1)
		const hands: [number, number, number] = [
			(x + nx) / 2,
			BASE + 0.92,
			(z + nz) / 2,
		]
		for (const [px, pz] of [
			[x, z],
			[nx, nz],
		] as const) {
			const arm: [number, number, number][] = [
				[px, BASE + 1.24, pz],
				[px, BASE + 1.12, pz],
				[hands[0], hands[1] - 0.05, hands[2]],
				[hands[0], hands[1] + 0.05, hands[2]],
			]
			m.face(arm, SKIN)
			m.face(arm.toReversed(), SKIN)
		}
	}
}

/** Huehuetl, teponaztli and their players on a reed mat. */
function music(m: Mesher) {
	m.at(0, BASE, MID, 0, () => {
		m.made('thatch', () => m.box([0, 0, 0], [3.2, 0.06, 2.4], MAT))
		// Upright drum on three stepped feet, skin head.
		m.box([-0.64, 0.06, -0.08], [0.36, 0.24, 0.36], TIMBER)
		m.made('timber', () =>
			m.round([-0.64, 0.3, -0.08], 0.3, 0.34, 0.86, '#7d5330', {
				sides: 6,
				top: '#cda46a',
			}),
		)
		// Slit drum lying on its ring stand.
		m.box([0.6, 0.06, -0.1], [0.7, 0.14, 0.34], MAT)
		m.made('timber', () => {
			m.box([0.6, 0.2, -0.1], [1, 0.3, 0.3], '#7d5330')
			m.box([0.6, 0.5, -0.1], [0.5, 0.02, 0.05], HAIR)
		})
		for (const [x, z, angle, cloth] of [
			[-0.7, 0.75, 0, RED],
			[0.6, 0.6, 0, BLUE],
			[0.1, -0.85, Math.PI, STUCCO],
		] as const)
			m.at(x, 0.06, z, angle, () => {
				body(m, [0.6, 0.5], [0.6, 0.5], 0, 0.22, STUCCO)
				body(m, [0.34, 0.26], [0.46, 0.26], 0.22, 0.8, cloth)
				m.box([0, 0.8, 0], [0.26, 0.26, 0.24], SKIN, { top: HAIR })
			})
	})
}

/** Hourglass brazier with its evening fire. */
function brazier(m: Mesher, x: number, z: number) {
	m.round([x, BASE, z], 0.36, 0.2, 0.45, STUCCO, { sides: 4 })
	m.round([x, BASE + 0.45, z], 0.2, 0.42, 0.45, RED, { sides: 4, top: BLACK })
	m.round([x, BASE + 0.9, z], 0.24, 0, 0.5, '#e58a2c', { sides: 4 })
}

/** Flower swags hung between points, one bloom cluster per link. */
function garland(
	m: Mesher,
	from: [number, number, number],
	to: [number, number, number],
	links: number,
	seed: number,
) {
	const next = random(seed)
	const point = (i: number): [number, number, number] => {
		const t = i / links
		return [
			from[0] + (to[0] - from[0]) * t,
			from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.5,
			from[2] + (to[2] - from[2]) * t,
		]
	}
	m.made('plant', () => {
		for (let i = 0; i < links; i++) {
			const [a, b] = [point(i), point(i + 1)]
			const color =
				i % 2 ? '#4f6b35' : FLOWERS[Math.floor(next() * FLOWERS.length)]!
			const strip: [number, number, number][] = [
				[a[0], a[1] - 0.09, a[2]],
				[b[0], b[1] - 0.09, b[2]],
				[b[0], b[1] + 0.09, b[2]],
				[a[0], a[1] + 0.09, a[2]],
			]
			m.face(strip, color)
			m.face(strip.toReversed(), color)
		}
	})
}

/** Pole with a feather tuft. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	m.box([x, y, z], [0.09, 2.2, 0.09], TIMBER)
	m.frustum([x, y + 2.2, z], [0.2, 0.2], [0.75, 0.2], 0.55, color)
	m.frustum([x, y + 2.75, z], [0.75, 0.2], [0.15, 0.15], 0.45, '#2f7a5a')
}

function fires(m: Mesher) {
	for (const x of [-7.4, 7.4]) brazier(m, x, 4.5)
}

export const cuicacalli: HouseModel = {
	w: 24,
	d: 20,
	zones: [-1, 1].map((side) => ({
		x: side * 6.3,
		z: MID,
		w: 1.4,
		d: 7,
		y: BASE,
		people: 4,
		mix: { commoner: 40, woman: 35, noble: 10, priest: 10, warrior: 5 },
		still: 0.85,
		facing: (-side * Math.PI) / 2,
	})),
	variants: [
		// The great round dance, red frieze, merlons on the street and the hall.
		(m) => {
			const paint = { band: RED, trim: BLUE }
			house(m, paint, 4.2)
			merlons(m, 23, BASE + H + 0.3, -9.08, 8, RED)
			merlons(m, 23, BASE + 4.2 + 0.3, 5.52, 9, RED)
			music(m)
			ring(m, 12, 4.3, 3.6)
			fires(m)
			for (const side of [-1, 1]) {
				garland(m, [side * 8.15, 3.5, -6], [side * 8.15, 3.5, 5.4], 8, side + 2)
				garland(m, [0, 3.9, 5.35], [side * 8.1, 3.5, 5.35], 6, side + 5)
				standard(m, side * 10.9, BASE + 4.2, 9, RED)
			}
		},
		// Feast day: garlands over the patio from tall poles, blue and ochre paint.
		(m) => {
			const paint = { band: OCHRE, trim: BLUE }
			house(m, paint, 3.9)
			merlons(m, 23, BASE + H + 0.3, -9.08, 8, BLUE)
			music(m)
			ring(m, 12, 4.1, 3.4)
			fires(m)
			m.box([0, BASE, 4.5], [0.14, 5, 0.14], TIMBER)
			for (const [i, [x, z]] of (
				[
					[-8.1, -5.9],
					[8.1, -5.9],
					[-8.1, 5.3],
					[8.1, 5.3],
				] as const
			).entries())
				garland(m, [0, 5.5, 4.5], [x, BASE + H, z], 8, i + 7)
			for (const side of [-1, 1]) {
				standard(m, side * 2.3, BASE + H, -9, BLUE)
				standard(m, side * 8, BASE + 3.9, 9, OCHRE)
			}
		},
		// Two lines still opening out, awnings on the roof for the masters.
		(m) => {
			const paint = { band: BLUE, trim: RED }
			house(m, { band: RED, trim: BLUE }, 4.2)
			merlons(m, 23, BASE + 4.2 + 0.3, 5.52, 9, paint.band)
			music(m)
			ring(m, 9, 4.4, 3.6, 0.82)
			ring(m, 5, 2.7, 2.3)
			fires(m)
			for (const side of [-1, 1]) {
				const x = side * 10
				for (const z of [-2.5, 2])
					for (const dx of [-1.4, 1.4])
						m.box([x + dx, BASE + H, z], [0.1, 1.5, 0.1], TIMBER)
				m.box([x, BASE + H + 1.5, -0.25], [3.2, 0.06, 4.9], CLOTH[1]!)
				m.box(
					[x, BASE + H + 1.57, -0.25],
					[3.2, 0.04, 1],
					side < 0 ? RED : BLUE,
				)
				garland(
					m,
					[side * 1.9, 3.5, -9.3],
					[side * 11.6, 3.5, -9.3],
					8,
					side + 3,
				)
			}
		},
	],
	plain(m) {
		m.box([0, 0, 0.4], [23.9, BASE, 19.3], TEZONTLE, { top: SHADE })
		for (const side of [-1, 1]) {
			m.box([side * 10, BASE, MID], [3.6, H, 11.4], STUCCO, { top: PAINT.roof })
		}
		m.box([0, BASE, -7.6], [23.6, H, 3.2], STUCCO, { top: PAINT.roof })
		m.box([0, BASE, 7.6], [23.6, 4.2, 4.4], STUCCO, { top: PAINT.roof })
		m.box([0, BASE, MID], [6, 1.2, 5], RED, { top: OCHRE })
	},
}
