import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const cuauhxicalco: LandmarkModel = {
	draw(m, { w, h }) {
		m.round([0, 0, 0], w / 2, w / 2 - 0.4, h, PAINT.stucco, {
			sides: 32,
			top: PAINT.paving,
		})
		m.round([0, h * 0.6, 0], w / 2, w / 2, 0.35, PAINT.red, { sides: 32 })
		m.box([-w / 2, 0, 0], [3, h * 0.6, 4], PAINT.stuccoShade)
	},
}
