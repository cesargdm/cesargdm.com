import { PAINT, room } from '../kit'
import type { HouseModel } from '../kit'

export const house: HouseModel = {
	w: 9,
	d: 7,
	variants: [
		(m) => {
			room(m, [0, 0.4], [8.4, 5.6], 3.1, 'n')
		},
	],
	plain(m) {
		m.box([0, 0, 0.4], [8.4, 3.1, 5.6], PAINT.stucco, { top: PAINT.roof })
	},
}
