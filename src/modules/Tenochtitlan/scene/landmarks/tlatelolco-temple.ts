import { PAINT, pyramid, shrine } from '../kit'
import type { LandmarkModel } from '../kit'

export const tlatelolcoTemple: LandmarkModel = {
	draw(m, { w, d, h }) {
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
	},
}
