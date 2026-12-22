import { PAINT, pyramid, shrine } from '../kit'
import type { HouseModel } from '../kit'

export const temple: HouseModel = {
	w: 20,
	d: 20,
	variants: [
		(m) => {
			const top = pyramid(m, {
				w: 20,
				d: 18,
				h: 7.5,
				tiers: 3,
				stairs: [{ z: 0, width: 5, rail: PAINT.stuccoShade }],
				band: PAINT.red,
			})
			shrine(
				m,
				{ x: top.x1 - 3, y: top.y, z: 0 },
				[4.6, 6],
				7,
				PAINT.red,
				PAINT.stucco,
			)
		},
	],
	plain(m) {
		for (let i = 0; i < 3; i++)
			m.frustum(
				[1.5, i * 2.5, 0],
				[17 - i * 3.4, 18 - i * 3.4],
				[15.6 - i * 3.4, 16.6 - i * 3.4],
				2.5,
				PAINT.stucco,
				{ top: PAINT.paving },
			)
		m.frustum([-5.5, 0, 0], [9, 5], [1, 5], 7.5, PAINT.stuccoShade)
		m.box([3.6, 7.5, 0], [4.6, 3.2, 6], PAINT.stucco)
		m.frustum([3.6, 10.7, 0], [5.4, 6.8], [3.3, 4.8], 3.4, PAINT.stucco, {
			top: PAINT.red,
		})
	},
}
