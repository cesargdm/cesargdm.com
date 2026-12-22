import {
	AQUEDUCT_PATH,
	PRECINCT,
	TLATELOLCO_PRECINCT,
	TOP,
} from '@/lib/tenochtitlan/city'
import type { Vec2 } from '@/lib/tenochtitlan/geo'

import { PAINT } from './kit'
import { Mesher } from './mesher'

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
