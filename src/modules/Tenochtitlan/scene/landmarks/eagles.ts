import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const eagles: LandmarkModel = {
	draw(m, { w, d, h }) {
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
}
