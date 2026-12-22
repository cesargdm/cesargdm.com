import {
	AQUEDUCT_PATH,
	PRECINCT,
	TLATELOLCO_PRECINCT,
	TOP,
} from '@/lib/tenochtitlan/city'
import type { Landmark } from '@/lib/tenochtitlan/data'
import type { Vec2 } from '@/lib/tenochtitlan/geo'

import { Mesher } from './mesher'
import { PAINT, pyramid, shrine } from './models'

type Draw = (m: Mesher, mark: Landmark) => void

/** The double temple, shared by Tenochtitlan and Tlatelolco. */
function twinTemple(m: Mesher, { w, d, h }: Landmark) {
	const platform = h * 0.68
	const stair = d * 0.24
	const offset = d * 0.17
	m.box([0, 0, 0], [w + 5, 1.2, d + 5], PAINT.stucco, { top: PAINT.paving })
	const top = pyramid(m, {
		w,
		d,
		h: platform,
		tiers: 5,
		stairs: [
			{ z: -offset, width: stair, rail: PAINT.blue },
			{ z: offset, width: stair, rail: PAINT.red },
		],
	})
	for (const side of [-1, 1]) {
		const accent = side < 0 ? PAINT.blue : PAINT.red
		shrine(
			m,
			{ x: top.x1 - 7, y: top.y, z: side * top.d * 0.25 },
			[10.5, top.d * 0.4],
			h - platform,
			accent,
			side < 0 ? PAINT.stucco : PAINT.black,
		)
		// Serpent heads at the foot of each balustrade.
		for (const rail of [-1, 1]) {
			const z = side * offset + rail * (stair / 2 + 0.7)
			m.frustum(
				[top.foot - 2.6, 1.2, z],
				[3.4, 1.7],
				[2.2, 1.3],
				1.6,
				side < 0 ? PAINT.blue : PAINT.ochre,
			)
			m.box([top.foot - 4, 1.4, z], [0.5, 0.5, 1.3], PAINT.red)
		}
		for (const edge of [-1, 1])
			m.round(
				[top.x0 + 2, top.y, side * (offset + edge * stair * 0.55)],
				0.6,
				0.4,
				1.6,
				PAINT.ochre,
				{ sides: 8, top: '#ff9a3c' },
			)
	}
}

/** Ranges of rooms round courts, on a low platform. */
function courts(
	m: Mesher,
	[w, d]: readonly [number, number],
	h: number,
	[columns, rows]: readonly [number, number],
	accent = PAINT.red,
) {
	const base = Math.min(2, h * 0.2)
	const thick = Math.min(11, (w / columns) * 0.2)
	m.box([0, 0, 0], [w, base, d], PAINT.stucco, { top: PAINT.paving })
	const range = (
		x: number,
		z: number,
		rw: number,
		rd: number,
		high: number,
	) => {
		m.box([x, base, z], [rw, high, rd], PAINT.stucco, {
			top: PAINT.stuccoShade,
		})
		m.box([x, base + high, z], [rw - 1.4, 0.08, rd - 1.4], PAINT.roof)
		m.box([x, base + high * 0.76, z], [rw + 0.3, high * 0.1, rd + 0.3], accent)
		// Colonnades: dark bays along both long faces.
		const alongX = rw > rd
		const length = alongX ? rw : rd
		const bays = Math.floor((length - thick * 2) / 4.2)
		for (let i = 0; i < bays; i++) {
			const t = (i - (bays - 1) / 2) * 4.2
			m.box(
				alongX ? [x + t, base, z] : [x, base, z + t],
				alongX ? [2.5, high * 0.6, rd + 0.12] : [rw + 0.12, high * 0.6, 2.5],
				PAINT.dark,
			)
		}
	}
	const wide = (w - thick - 4) / columns
	const deep = (d - thick - 4) / rows
	const x0 = -(w - thick - 4) / 2
	const z0 = -(d - thick - 4) / 2
	const wing = (h - base) * 0.52
	for (let i = 0; i <= columns; i++) range(x0 + i * wide, 0, thick, d - 4, wing)
	for (let j = 0; j <= rows; j++)
		for (let i = 0; i < columns; i++)
			range(
				x0 + (i + 0.5) * wide,
				z0 + j * deep,
				wide - thick + 0.1,
				thick,
				wing * (j % 2 ? 1.12 : 1.04),
			)
	// The upper storey over the main hall.
	m.at(0, wing * 1.04, z0 + Math.floor(rows / 2) * deep, 0, () => {
		range(0, 0, wide * 0.9, thick * 0.9, h - base - wing * 1.04)
	})
}

function merlons(m: Mesher, from: Vec2, to: Vec2, y: number, gap: number) {
	const length = Math.hypot(to[0] - from[0], to[1] - from[1])
	const count = Math.max(1, Math.floor(length / gap))
	for (let i = 0; i <= count; i++) {
		const t = i / count
		m.frustum(
			[from[0] + (to[0] - from[0]) * t, y, from[1] + (to[1] - from[1]) * t],
			[1.3, 1.3],
			[0.7, 0.7],
			1.5,
			PAINT.stucco,
		)
	}
}

const DRAW: Record<string, Draw> = {
	'templo-mayor': twinTemple,
	'tlatelolco-temple': twinTemple,

	// The model faces west; this temple looks east, at the Templo Mayor.
	ehecatl(m, { h }) {
		m.at(0, 0, 0, Math.PI, () => {
			const top = pyramid(m, {
				w: 20,
				d: 34,
				h: 9,
				tiers: 3,
				stairs: [{ z: 0, width: 10, rail: PAINT.stuccoShade }],
				band: PAINT.red,
			})
			for (let i = 0; i < 3; i++)
				m.round([9, i * 3, 0], 9.6 - i * 0.7, 9.1 - i * 0.7, 3, PAINT.stucco, {
					sides: 28,
					top: PAINT.paving,
				})
			m.round([7, top.y, 0], 6, 6, 5, PAINT.stucco, { sides: 24 })
			m.round([7, top.y + 4, 0], 6.2, 6.2, 0.9, PAINT.red, { sides: 24 })
			m.round([7, top.y + 5, 0], 7, 0.3, h - top.y - 5, PAINT.thatch, {
				sides: 24,
			})
			// The doorway is a serpent's mouth.
			m.box([0.9, top.y, 0], [0.5, 3.4, 3], PAINT.dark)
			for (const side of [-1, 1])
				m.box([0.8, top.y, side * 1.9], [0.8, 3.8, 0.7], PAINT.red)
			m.box([0.8, top.y + 3.4, 0], [0.9, 0.7, 4.4], PAINT.red)
		})
	},

	ballcourt(m, { w, d, h }) {
		const alley = 9
		const end = 9
		m.box([0, 0, 0], [w, 0.4, d], PAINT.stuccoShade, { top: PAINT.paving })
		for (const side of [-1, 1]) {
			const bank = (d - alley) / 2
			const z = side * (alley / 2 + bank / 2)
			m.box([0, 0, z], [w - end * 2, h * 0.35, bank], PAINT.stucco, {
				top: PAINT.paving,
			})
			m.box(
				[0, 0, z + side * bank * 0.18],
				[w - end * 2, h, bank * 0.62],
				PAINT.stucco,
				{ top: PAINT.paving },
			)
			m.box(
				[0, h * 0.8, z + side * bank * 0.18],
				[w - end * 2 + 0.2, h * 0.12, bank * 0.62 + 0.2],
				PAINT.red,
			)
			m.round(
				[0, h * 0.6, side * (alley / 2 + bank * 0.36)],
				0.7,
				0.7,
				1.2,
				PAINT.stone,
				{ sides: 10 },
			)
			// End walls close the I.
			m.box([side * (w / 2 - 0.8), 0, 0], [1.6, h * 0.5, d], PAINT.stucco)
			for (const corner of [-1, 1])
				m.box(
					[side * (w / 2 - end / 2), 0, corner * (d / 2 - 0.8)],
					[end, h * 0.5, 1.6],
					PAINT.stucco,
				)
		}
	},

	tzompantli(m, { w, d, h }) {
		m.box([0, 0, 0], [w, 1.6, d], PAINT.stucco, { top: PAINT.paving })
		m.box([0, 1.1, 0], [w + 0.2, 0.3, d + 0.2], PAINT.red)
		for (const x of [-2.4, 0, 2.4]) {
			for (let z = -d / 2 + 6; z <= d / 2 - 6; z += 3)
				m.box([x, 1.6, z], [0.28, h - 1.6, 0.28], PAINT.timber)
			for (let y = 2.3; y < h - 0.3; y += 0.75)
				m.box([x, y, 0], [0.34, 0.34, d - 12.4], '#e9dfc6')
		}
		for (const side of [-1, 1])
			m.round([0, 1.6, side * (d / 2 - 2.6)], 2.4, 2.3, 3.2, '#ddd0b4', {
				sides: 16,
				top: PAINT.stone,
			})
	},

	cuauhxicalco(m, { w, h }) {
		m.round([0, 0, 0], w / 2, w / 2 - 0.4, h, PAINT.stucco, {
			sides: 32,
			top: PAINT.paving,
		})
		m.round([0, h * 0.6, 0], w / 2, w / 2, 0.35, PAINT.red, { sides: 32 })
		m.box([-w / 2, 0, 0], [3, h * 0.6, 4], PAINT.stuccoShade)
	},

	eagles(m, { w, d, h }) {
		m.box([-w * 0.27, 0, 0], [w * 0.46, 2, d], PAINT.stucco, {
			top: PAINT.paving,
		})
		m.box([w * 0.23, 0, -d * 0.18], [w * 0.54, 2, d * 0.64], PAINT.stucco, {
			top: PAINT.paving,
		})
		m.at(0, 2, 0, 0, () => {
			m.box([-w * 0.22, 0, 0], [w * 0.32, h - 2, d - 4], PAINT.stucco, {
				top: PAINT.roof,
			})
			m.box(
				[w * 0.23, 0, -d * 0.2],
				[w * 0.5, h - 2.6, d * 0.46],
				PAINT.stucco,
				{ top: PAINT.roof },
			)
			for (let i = 0; i < 6; i++)
				m.box(
					[w * 0.02 + i * 4.3, 0, d * 0.04],
					[2.4, h * 0.45, 0.4],
					PAINT.dark,
				)
			for (let i = 0; i < 5; i++)
				m.box([-w * 0.38, 0, (i - 2) * 4.6], [0.4, h * 0.45, 2.6], PAINT.dark)
			m.box([-w * 0.22, h * 0.6, 0], [w * 0.33, 0.7, d - 3.6], PAINT.red)
		})
	},

	'red-temple-north': redTemple,
	'red-temple-south': redTemple,

	tezcatlipoca(m, { w, d, h }) {
		singleTemple(m, w, d, h, PAINT.black, PAINT.ochre)
	},
	'sun-temple'(m, { w, d, h }) {
		m.at(0, 0, 0, Math.PI, () => {
			singleTemple(m, w, d, h, PAINT.ochre, PAINT.red)
		})
	},

	calmecac(m, { w, d, h }) {
		courts(m, [w, d], h, [2, 1])
		merlons(m, [-w / 2 + 3, -d / 2 + 3], [w / 2 - 3, -d / 2 + 3], h * 0.6, 4.5)
		merlons(m, [-w / 2 + 3, d / 2 - 3], [w / 2 - 3, d / 2 - 3], h * 0.6, 4.5)
	},
	moctezuma(m, { w, d, h }) {
		courts(m, [w, d], h, [4, 4])
	},
	axayacatl(m, { w, d, h }) {
		courts(m, [w, d], h, [3, 2], PAINT.ochre)
	},

	totocalli(m, { w, d, h }) {
		m.box([0, 0, 0], [w, 0.4, d], PAINT.stuccoShade, { top: '#7f9150' })
		for (let i = 0; i < 5; i++)
			for (const side of [-1, 1]) {
				const x = (i - 2) * 27
				m.box([x, 0.4, side * 21], [21, 0.5, 20], PAINT.stucco, {
					top: '#3d7f86',
				})
			}
		for (const side of [-1, 1]) {
			m.box([0, 0.4, side * (d / 2 - 7)], [w - 8, h * 0.6, 9], PAINT.stucco, {
				top: PAINT.roof,
			})
			for (let i = 0; i < 24; i++)
				m.box(
					[(i - 11.5) * 5.6, 0.4, side * (d / 2 - 7)],
					[3.6, h * 0.42, 9.2],
					PAINT.timber,
				)
		}
	},

	market(m, { w, d, h }) {
		for (const side of [-1, 1]) {
			for (const [x, z, sx, sz] of [
				[0, side * (d / 2 - 5), w, 9],
				[side * (w / 2 - 5), 0, 9, d - 18],
			] as const) {
				m.box([x, h * 0.72, z], [sx, h * 0.28, sz], PAINT.stucco, {
					top: PAINT.roof,
				})
				const long = Math.max(sx, sz)
				for (let t = -long / 2 + 1; t < long / 2; t += 5)
					for (const edge of [-3.8, 3.8])
						m.box(
							sx > sz ? [x + t, 0, z + edge] : [x + edge, 0, z + t],
							[0.9, h * 0.72, 0.9],
							PAINT.stucco,
						)
			}
		}
		pyramid(m, {
			w: 18,
			d: 18,
			h: 4.5,
			tiers: 2,
			stairs: [{ z: 0, width: 6, rail: PAINT.stuccoShade }],
			band: PAINT.red,
		})
		const cloth = ['#e8dcc0', '#c96f3b', '#3f7f8f', '#d9b04c', '#a63a26']
		for (let row = 0; row < 16; row++)
			for (let i = 0; i < 26; i++) {
				const x = (row - 7.5) * 11.4
				const z = (i - 12.5) * 8.4
				if (Math.hypot(x, z) < 17) continue
				const pick = (row * 7 + i * 13 + ((row * i) % 5)) % 11
				if (pick === 10) continue
				m.box([x, 0, z], [3.4, 0.5, 4.6], PAINT.thatch, {
					top: cloth[(pick * 3) % 5]!,
				})
				m.box([x + 0.2, 2.2, z], [3.8, 0.12, 5], cloth[pick % 5]!)
			}
	},

	acachinanco(m, { w, h }) {
		m.box([0, -4.5, 0], [w, 4.5, w], PAINT.stone, { top: PAINT.paving })
		for (const side of [-1, 1]) {
			// The wall runs across the road, broken by one gate each way.
			for (const x of [-w / 2 + 6, w / 2 - 6])
				m.box([x, 0, side * (w / 2 - 1)], [12, 3.6, 1.6], PAINT.stucco)
			m.box([side * (w / 2 - 1), 0, 0], [1.6, 3.6, w], PAINT.stucco)
			merlons(
				m,
				[side * (w / 2 - 1), -w / 2 + 1],
				[side * (w / 2 - 1), w / 2 - 1],
				3.6,
				3.2,
			)
			m.at(side * 13, 0, 0, side < 0 ? Math.PI : 0, () => {
				m.frustum([0, 0, 0], [10, 14], [7, 11], h * 0.55, PAINT.stucco)
				shrine(
					m,
					{ x: 0, y: h * 0.55, z: 0 },
					[4.4, 6],
					h * 0.6,
					PAINT.red,
					PAINT.stucco,
				)
			})
		}
	},
}

function redTemple(m: Mesher, { w, d, h }: Landmark) {
	m.at(0, 0, 0, Math.PI, () => {
		m.frustum([1, 0, 0], [w - 2, d], [w - 3, d - 1], h * 0.45, PAINT.red, {
			top: PAINT.paving,
		})
		m.box([-w / 2 + 1, 0, 0], [3, h * 0.25, d * 0.5], PAINT.stucco)
		m.box([2, h * 0.45, 0], [w * 0.5, h * 0.55, d * 0.7], PAINT.red, {
			top: PAINT.roof,
		})
		m.box([2 - w * 0.25, h * 0.45, 0], [0.2, h * 0.4, d * 0.3], PAINT.dark)
	})
}

function singleTemple(
	m: Mesher,
	w: number,
	d: number,
	h: number,
	accent: string,
	band: string,
) {
	const top = pyramid(m, {
		w,
		d,
		h: h * 0.6,
		tiers: 4,
		stairs: [{ z: 0, width: d * 0.3, rail: PAINT.stucco }],
		band,
	})
	shrine(
		m,
		{ x: top.x1 - 5, y: top.y, z: 0 },
		[8, top.d * 0.6],
		h * 0.4,
		accent,
		PAINT.stucco,
	)
}

export function landmarkGeometry(mark: Landmark) {
	const m = new Mesher()
	DRAW[mark.id]?.(m, mark)
	return m.build()
}

function enclosure(
	m: Mesher,
	box: { x0: number; z0: number; x1: number; z1: number },
	gate: Vec2,
) {
	const wall = (from: Vec2, to: Vec2) => {
		const length = Math.hypot(to[0] - from[0], to[1] - from[1])
		if (length < 1) return
		const alongX = from[1] === to[1]
		const x = (from[0] + to[0]) / 2
		const z = (from[1] + to[1]) / 2
		m.box(
			[x, TOP.plaza, z],
			alongX ? [length, 2.4, 7] : [7, 2.4, length],
			PAINT.stucco,
			{ top: PAINT.paving },
		)
		m.box(
			[x, TOP.plaza + 1.7, z],
			alongX ? [length, 0.4, 7.3] : [7.3, 0.4, length],
			PAINT.red,
		)
		// Stairs alternate with walls, as on the excavated coatepantli.
		const count = Math.floor(length / 14)
		for (let i = 0; i < count; i++) {
			const t = (i + 0.5) / count - 0.5
			for (let s = 0; s < 4; s++)
				m.box(
					alongX
						? [x + t * length, TOP.plaza + s * 0.6, z]
						: [x, TOP.plaza + s * 0.6, z + t * length],
					alongX ? [6, 0.6, 12 - s * 1.2] : [12 - s * 1.2, 0.6, 6],
					PAINT.stuccoShade,
				)
		}
	}
	const { x0, x1, z0, z1 } = box
	const half = 8
	for (const z of [z0 + 6, z1 - 6]) {
		wall([x0 + 2, z], [gate[0] - half, z])
		wall([gate[0] + half, z], [x1 - 2, z])
	}
	for (const x of [x0 + 6, x1 - 6]) {
		wall([x, z0 + 2], [x, gate[1] - half])
		wall([x, gate[1] + half], [x, z1 - 2])
	}
}

/** Walls, aqueduct and dike: long things no single footprint describes. */
export function linesGeometry() {
	const m = new Mesher()
	enclosure(m, PRECINCT, [0, 12])
	enclosure(m, TLATELOLCO_PRECINCT, [-849, -1712])

	for (let i = 1; i < AQUEDUCT_PATH.length; i++) {
		const [ax, az] = AQUEDUCT_PATH[i - 1]!
		const [bx, bz] = AQUEDUCT_PATH[i]!
		const length = Math.hypot(bx - ax, bz - az)
		m.at((ax + bx) / 2, 0, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), () => {
			m.box([0, -3, 0], [length + 3, 4.2, 9], PAINT.stone, { top: '#9b8d6e' })
			for (const side of [-1.3, 1.3]) {
				m.box([0, 1.2, side], [length + 1.6, 1.6, 1.6], PAINT.stucco)
				m.box([0, 2.8, side], [length + 1.4, 0.03, 0.5], '#3f8792')
			}
		})
	}
	return m.build()
}
