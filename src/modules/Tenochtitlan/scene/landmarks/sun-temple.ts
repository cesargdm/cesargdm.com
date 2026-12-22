import { PAINT, singleTemple } from '../kit'
import type { LandmarkModel } from '../kit'

export const sunTemple: LandmarkModel = {
	draw(m, { w, d, h }) {
		m.at(0, 0, 0, Math.PI, () => {
			singleTemple(m, w, d, h, PAINT.ochre, PAINT.red)
		})
	},
}
