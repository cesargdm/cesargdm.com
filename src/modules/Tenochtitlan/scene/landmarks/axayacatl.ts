import { PAINT, courts } from '../kit'
import type { LandmarkModel } from '../kit'

export const axayacatl: LandmarkModel = {
	draw(m, { w, d, h }) {
		courts(m, [w, d], h, [3, 2], PAINT.ochre)
	},
}
