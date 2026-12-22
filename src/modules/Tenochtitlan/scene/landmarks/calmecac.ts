import { courts, merlons } from '../kit'
import type { LandmarkModel } from '../kit'

export const calmecac: LandmarkModel = {
	draw(m, { w, d, h }) {
		courts(m, [w, d], h, [2, 1])
		merlons(m, [-w / 2 + 3, -d / 2 + 3], [w / 2 - 3, -d / 2 + 3], h * 0.6, 4.5)
		merlons(m, [-w / 2 + 3, d / 2 - 3], [w / 2 - 3, d / 2 - 3], h * 0.6, 4.5)
	},
}
