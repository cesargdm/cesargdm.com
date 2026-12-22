import { PAINT } from '../kit'
import type { HouseModel } from '../kit'

export const hut: HouseModel = {
	w: 9,
	d: 6,
	variants: [
		(m) => {
			m.box([0, 0, 0], [8, 2.3, 5], PAINT.adobe)
			m.box([0, 0, -2.5], [1.5, 1.9, 0.12], PAINT.dark)
			m.loft(
				[
					[-4.8, 2.1, -3.3],
					[4.8, 2.1, -3.3],
					[4.8, 2.1, 3.3],
					[-4.8, 2.1, 3.3],
				],
				[
					[-2.6, 5, -0.15],
					[2.6, 5, -0.15],
					[2.6, 5, 0.15],
					[-2.6, 5, 0.15],
				],
				PAINT.thatch,
			)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [8, 2.3, 5], PAINT.adobe)
		m.frustum([0, 2.1, 0], [9.6, 6.6], [5, 0.3], 2.9, PAINT.thatch)
	},
}
