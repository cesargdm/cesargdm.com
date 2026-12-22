import { PAINT, singleTemple } from '../kit'
import type { LandmarkModel } from '../kit'

export const tezcatlipoca: LandmarkModel = {
	draw(m, { w, d, h }) {
		singleTemple(m, w, d, h, PAINT.black, PAINT.ochre)
	},
}
