import type { BufferGeometry } from 'three'

import type { BuildingKind, GroundKind } from '@/lib/tenochtitlan/world'

import { Mesher } from './mesher'

export const PAINT = {
	stucco: '#efe6d3',
	stuccoShade: '#dccfb6',
	roof: '#cdb999',
	adobe: '#c9a57a',
	red: '#a63a26',
	blue: '#2f7f9e',
	black: '#2a2522',
	ochre: '#cf9238',
	timber: '#6b4a2f',
	thatch: '#a98a4f',
	dark: '#3a2c22',
	stone: '#a89c8b',
	earth: '#5c4630',
	paving: '#c9bb9f',
}

export type Model = {
	geometry: BufferGeometry
	/** Size it was drawn at; instances stretch it to their footprint. */
	w: number
	d: number
}

function model(w: number, d: number, draw: (m: Mesher) => void): Model {
	const mesher = new Mesher()
	draw(mesher)
	return { geometry: mesher.build(), w, d }
}

/** A flat-roofed block with a painted base band and a dark doorway. */
function room(
	m: Mesher,
	[x, z]: readonly [number, number],
	[w, d]: readonly [number, number],
	h: number,
	door: 'n' | 's' | 'e' | 'w' | undefined,
	wall = PAINT.stucco,
) {
	m.box([x, 0, z], [w, h, d], wall, { top: PAINT.stuccoShade })
	// The roof sits inside its parapet; a slightly raised inset reads as one.
	m.box([x, h, z], [w - 0.9, 0.06, d - 0.9], PAINT.roof)
	if (!door) return
	const across = door === 'n' || door === 's'
	const out = door === 'n' || door === 'w' ? -1 : 1
	const px = across ? x : x + (out * w) / 2
	const pz = across ? z + (out * d) / 2 : z
	m.box(
		[px, 0, pz],
		[across ? 1.7 : 0.12, 2.1, across ? 0.12 : 1.7],
		PAINT.dark,
	)
	m.box(
		[px, 2.1, pz],
		[across ? 2.5 : 0.3, 0.3, across ? 0.3 : 2.5],
		PAINT.timber,
	)
}

/** Truncated pyramid with a stair up its west side and twin balustrades. */
export function pyramid(
	m: Mesher,
	options: {
		w: number
		d: number
		h: number
		tiers: number
		stairs: { z: number; width: number; rail: string }[]
		body?: string
		band?: string
	},
) {
	const { w, d, h, tiers, stairs } = options
	const body = options.body ?? PAINT.stucco
	const rise = h / tiers
	const batter = rise * 0.28
	const step = batter + Math.max(0.8, rise * 0.4)
	const front = -w / 2 + step
	const back = w / 2
	for (let i = 0; i < tiers; i++) {
		const x0 = front + i * step
		const x1 = back - i * step
		const size = [x1 - x0, d - i * step * 2] as const
		const lip = rise * 0.16
		m.frustum(
			[(x0 + x1) / 2, i * rise, 0],
			size,
			[size[0] - batter * 2, size[1] - batter * 2],
			rise - lip,
			body,
		)
		m.box(
			[(x0 + x1) / 2, (i + 1) * rise - lip, 0],
			[size[0] - batter * 2 + 0.5, lip, size[1] - batter * 2 + 0.5],
			options.band ?? PAINT.stuccoShade,
			{ top: PAINT.paving },
		)
	}
	const slope = step / rise
	const edge = front + (tiers - 1) * step + batter - 0.5
	const foot = edge - h * slope
	const count = Math.round(h / 0.36)
	for (const { z, width, rail } of stairs) {
		for (let i = 0; i < count; i++) {
			const x = foot + ((edge - foot) * i) / count
			const y = (h * i) / count
			m.box(
				[(x + edge + 1) / 2, y, z],
				[edge + 1 - x, h / count, width],
				i % 2 ? PAINT.stuccoShade : PAINT.stucco,
			)
		}
		for (const side of [-1, 1]) {
			const rz = z + side * (width / 2 + 0.7)
			const top = h + 0.9
			const cube = h * 0.86
			const cubeX = foot + (edge - foot) * 0.86
			// Steeper near the top, as Mexica balustrades end in a cube.
			m.loft(
				[
					[foot - 1.2, 0, rz - 0.7],
					[edge + 1, 0, rz - 0.7],
					[edge + 1, 0, rz + 0.7],
					[foot - 1.2, 0, rz + 0.7],
				],
				[
					[cubeX - 0.6, cube + 0.9, rz - 0.7],
					[edge + 1, cube + 0.9, rz - 0.7],
					[edge + 1, cube + 0.9, rz + 0.7],
					[cubeX - 0.6, cube + 0.9, rz + 0.7],
				],
				rail,
			)
			m.box(
				[(cubeX + edge) / 2, cube, rz],
				[edge - cubeX + 1.6, top - cube, 1.6],
				rail,
			)
		}
	}
	const inset = (tiers - 1) * step + batter
	return {
		x0: front + inset,
		x1: back - inset,
		foot,
		y: h,
		d: d - inset * 2,
	}
}

/** A temple house: painted walls, one doorway west, a tall crested roof. */
export function shrine(
	m: Mesher,
	at: { x: number; y: number; z: number },
	[w, d]: readonly [number, number],
	h: number,
	accent: string,
	merlon: string,
) {
	m.at(at.x, at.y, at.z, 0, () => {
		const wall = h * 0.46
		m.box([0, 0, 0], [w, wall, d], PAINT.stucco)
		m.box([-w / 2, 0, 0], [0.2, wall * 0.78, d * 0.42], PAINT.dark)
		for (const side of [-1, 1])
			m.box([-w / 2, 0, side * d * 0.26], [0.5, wall, d * 0.09], accent)
		m.box([0, wall * 0.84, 0], [w + 0.4, wall * 0.16, d + 0.4], accent)
		m.frustum(
			[0, wall, 0],
			[w + 0.8, d + 0.8],
			[w * 0.72, d * 0.8],
			h * 0.44,
			PAINT.stucco,
			{ top: PAINT.roof },
		)
		m.box([0, wall + h * 0.44, 0], [w * 0.76, h * 0.05, d * 0.84], accent)
		const count = Math.max(3, Math.round(d / 1.9))
		for (let i = 0; i < count; i++)
			m.box(
				[-w * 0.33, wall + h * 0.49, (i / (count - 1) - 0.5) * d * 0.74],
				[0.5, h * 0.1, (d / count) * 0.42],
				merlon,
			)
	})
}

export const BUILDING_MODELS: Record<
	Exclude<BuildingKind, 'landmark'>,
	Model
> = {
	hut: model(9, 6, (m) => {
		m.box([0, 0, 0], [8, 2.3, 5], PAINT.adobe)
		m.box([0, 0, -2.5], [1.5, 1.9, 0.12], PAINT.dark)
		m.loft(
			[
				[-4.8, 2.1, -3.3],
				[4.8, 2.1, -3.3],
				[4.8, 2.1, 3.3],
				[-4.8, 2.1, 3.3],
			],
			[
				[-2.6, 5, -0.15],
				[2.6, 5, -0.15],
				[2.6, 5, 0.15],
				[-2.6, 5, 0.15],
			],
			PAINT.thatch,
		)
	}),
	house: model(9, 7, (m) => {
		room(m, [0, 0.4], [8.4, 5.6], 3.1, 'n')
	}),
	compound: model(20, 16, (m) => {
		m.box([0, 0, 0], [19, 0.2, 15], PAINT.stuccoShade, { top: PAINT.paving })
		room(m, [-5.9, -5.4], [7.6, 4.8], 3.2, 's')
		room(m, [6.2, -5.4], [7, 4.8], 3, 's')
		room(m, [-7.3, 2.4], [4.8, 9.6], 3.5, 'e')
		room(m, [7.4, 1.6], [4.6, 8], 3.1, 'w')
		room(m, [0.8, 5.6], [10.6, 4], 3.3, 'n')
		// Street wall closing the patio, open at the gate.
		m.box([0.2, 0, -7.4], [4.6, 0.3, 0.6], PAINT.stucco)
		m.box([0.2, 2.3, -7.4], [5.2, 0.5, 0.7], PAINT.timber)
	}),
	noble: model(28, 24, (m) => {
		m.box([0, 0, 0], [27.6, 0.9, 23.6], PAINT.stucco, { top: PAINT.paving })
		m.at(0, 0.9, 0, 0, () => {
			room(m, [-8.4, -8.6], [10, 5.6], 3.8, 's')
			room(m, [8.4, -8.6], [10, 5.6], 3.8, 's')
			room(m, [-10.6, 1], [5.6, 13], 3.8, 'e')
			room(m, [10.6, 1], [5.6, 13], 3.8, 'w')
			room(m, [0, 8.4], [26.6, 6], 4.4, 'n')
			m.at(0, 4.4, 8.4, 0, () => {
				room(m, [0, 0], [15, 5], 3.5, 'n')
				m.box([0, 2.7, 0], [15.3, 0.5, 5.3], PAINT.red)
			})
			m.box([0, 3.6, 5.3], [26.8, 0.5, 0.4], PAINT.red)
		})
		for (let i = 0; i < 3; i++)
			m.box([0, i * 0.3, -12.2 + i * 0.4], [5, 0.3, 0.8], PAINT.stuccoShade)
	}),
	temple: model(20, 20, (m) => {
		const top = pyramid(m, {
			w: 20,
			d: 18,
			h: 7.5,
			tiers: 3,
			stairs: [{ z: 0, width: 5, rail: PAINT.stuccoShade }],
			band: PAINT.red,
		})
		shrine(
			m,
			{ x: top.x1 - 3, y: top.y, z: 0 },
			[4.6, 6],
			7,
			PAINT.red,
			PAINT.stucco,
		)
	}),
}

const unitBox = (draw: (m: Mesher) => void) => model(1, 1, draw)

/** How far platforms reach below the surface of the lake. */
const FOOT = 3

function slab(side: string, top: string) {
	return unitBox((m) => {
		m.box([0, -FOOT, 0], [1, FOOT, 1], side, { top })
	})
}

export const GROUND_MODELS: Record<GroundKind, Model> = {
	street: slab(PAINT.stone, '#c3b393'),
	causeway: slab(PAINT.stone, '#c9baa0'),
	plaza: slab(PAINT.stucco, PAINT.paving),
	lot: slab('#7d6749', '#94835a'),
	dike: slab(PAINT.timber, '#a5957a'),
	bridge: unitBox((m) => {
		m.box([0, -0.35, 0], [1, 0.35, 1], PAINT.timber, { top: '#8a6a45' })
	}),
	chinampa: unitBox((m) => {
		m.box([0, -FOOT, 0], [1, FOOT, 1], '#4a3c28', { top: '#5f5a30' })
		for (let i = 0; i < 4; i++) {
			const z = (i - 1.5) * 0.215
			m.frustum(
				[0, 0, z],
				[0.97, 0.15],
				[0.96, 0.09],
				0.9,
				i % 2 ? '#80894d' : '#6b7a42',
			)
		}
	}),
}

/** Ahuejote, the slim willow that pins chinampa banks. */
export const WILLOW = model(1, 1, (m) => {
	m.round([0, 0, 0], 0.16, 0.1, 2, PAINT.timber, { sides: 4 })
	m.round([0, 1.3, 0], 0.55, 1.15, 2.4, '#5c7a37', { sides: 6 })
	m.round([0, 3.7, 0], 1.15, 0.75, 3.2, '#6b8b3f', { sides: 6 })
	m.round([0, 6.9, 0], 0.75, 0.08, 2.4, '#7b9a49', { sides: 6 })
})

/** Broad crown for patios, gardens and the mainland. */
export const TREE = model(1, 1, (m) => {
	m.round([0, 0, 0], 0.3, 0.2, 2.4, PAINT.timber, { sides: 5 })
	m.round([0, 1.8, 0], 1.3, 2.7, 1.5, '#48632f', { sides: 7 })
	m.round([0, 3.3, 0], 2.7, 2.2, 1.6, '#557437', { sides: 7 })
	m.round([0, 4.9, 0], 2.2, 0.5, 1.5, '#628342', { sides: 7 })
})

export const PERSON = model(1, 1, (m) => {
	m.frustum([0, 0, 0], [0.42, 0.34], [0.5, 0.34], 1.3, '#ffffff')
	m.box([0, 1.32, 0], [0.24, 0.3, 0.24], '#6d4327', { top: PAINT.black })
})

export const CANOE = model(1, 1, (m) => {
	const hull = (y: number, s: number): [number, number, number][] => [
		[-2.7 * s, y + 0.12, 0],
		[-1.7 * s, y, -0.55 * s],
		[1.7 * s, y, -0.55 * s],
		[2.7 * s, y + 0.12, 0],
		[1.7 * s, y, 0.55 * s],
		[-1.7 * s, y, 0.55 * s],
	]
	m.loft(hull(-0.1, 0.85), hull(0.42, 1), '#6e4c2e', '#3f2c1c')
	m.box([0.1, 0.3, 0], [1.5, 0.45, 0.7], '#ffffff')
	m.frustum([-1.8, 0.2, 0], [0.4, 0.36], [0.46, 0.36], 1.2, '#efe6d3')
	m.box([-1.8, 1.42, 0], [0.24, 0.3, 0.24], '#6d4327', { top: PAINT.black })
	m.box([-1.55, 0.1, 0.42], [0.07, 2.9, 0.07], PAINT.timber)
})
