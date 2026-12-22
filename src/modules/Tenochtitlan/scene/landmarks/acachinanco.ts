import { PAINT, merlons, shrine } from '../kit'
import type { LandmarkModel } from '../kit'

export const acachinanco: LandmarkModel = {
	draw(m, { w, h }) {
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
