import { courts } from '../kit'
import type { LandmarkModel } from '../kit'

export const moctezuma: LandmarkModel = {
	draw(m, { w, d, h }) {
		courts(m, [w, d], h, [4, 4])
	},
}
