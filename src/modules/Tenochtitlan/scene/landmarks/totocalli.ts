import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const totocalli: LandmarkModel = {
	draw(m, { w, d, h }) {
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
}
