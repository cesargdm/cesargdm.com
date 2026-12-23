import type { Zone } from '../crowd'
import type { Landmark } from '../data'
import type { Vec2 } from '../geo'

import type { Mesher, Point, Surface } from './mesher'

export type LandmarkModel = {
	/** Draws round the middle of the footprint: x east, y up, z south, metres. */
	draw: (m: Mesher, mark: Landmark) => void
	/** Where people gather inside it. */
	zones?: Zone[]
}

export type HouseModel = {
	/** Size it is drawn at; the city stretches it to each footprint. */
	w: number
	d: number
	/** Different houses of this kind, all with the same courts. */
	variants: ((m: Mesher) => void)[]
	/** A few boxes of the same outline, for a distance. */
	plain: (m: Mesher) => void
	/** Where people gather, clear in every variant. */
	zones?: Zone[]
}

export const PAINT = {
	stucco: '#efe6d3',
	stuccoShade: '#dccfb6',
	roof: '#cdb999',
	adobe: '#c2a683',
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

/** Loose goods or earth poured into a mound. */
export function heap(
	m: Mesher,
	at: Point,
	radius: number,
	h: number,
	color: string,
	sides = 7,
	made: Surface = 'goods',
) {
	m.made(made, () => {
		m.lathe(
			at,
			[
				[radius, 0],
				[radius * 0.78, h * 0.36],
				[radius * 0.42, h * 0.8],
				[0, h],
			],
			color,
			radius > 0.25 ? Math.max(sides, 11) : sides,
		)
	})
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
	const count = Math.round(h / 0.28)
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

/** Ranges of rooms round courts, on a low platform. */
export function courts(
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

export function merlons(
	m: Mesher,
	from: Vec2,
	to: Vec2,
	y: number,
	gap: number,
) {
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

/** A flat-roofed block with a painted base band and a dark doorway. */
export function room(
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
