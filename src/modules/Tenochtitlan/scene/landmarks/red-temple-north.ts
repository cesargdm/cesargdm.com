import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const redTempleNorth: LandmarkModel = {
	draw(m, { w, d, h }) {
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
	},
}
