import { PAINT, room } from '../kit'
import type { HouseModel } from '../kit'

export const noble: HouseModel = {
	w: 28,
	d: 24,
	zones: [
		{
			x: 0,
			z: 0,
			w: 14,
			d: 9,
			y: 0.9,
			people: 9,
			mix: { noble: 45, woman: 30, commoner: 15, warrior: 10 },
			still: 0.7,
		},
	],
	variants: [
		(m) => {
			m.box([0, 0, 0], [27.6, 0.9, 23.6], PAINT.stucco, { top: PAINT.paving })
			m.at(0, 0.9, 0, 0, () => {
				room(m, [-8.4, -8.6], [10, 5.6], 3.8, 's')
				room(m, [8.4, -8.6], [10, 5.6], 3.8, 's')
				room(m, [-10.6, 1], [5.6, 13], 3.8, 'e')
				room(m, [10.6, 1], [5.6, 13], 3.8, 'w')
				room(m, [0, 8.4], [26.6, 6], 4.4, 'n')
				m.at(0, 4.4, 8.4, 0, () => {
					room(m, [0, 0], [15, 5], 3.5, 'n')
					m.box([0, 2.7, 0], [15.3, 0.5, 5.3], PAINT.red)
				})
				m.box([0, 3.6, 5.3], [26.8, 0.5, 0.4], PAINT.red)
			})
			for (let i = 0; i < 3; i++)
				m.box([0, i * 0.3, -12.2 + i * 0.4], [5, 0.3, 0.8], PAINT.stuccoShade)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [27.6, 0.9, 23.6], PAINT.stucco, { top: PAINT.paving })
		m.box([-8.4, 0.9, -8.6], [10, 3.8, 5.6], PAINT.stucco, {
			top: PAINT.roof,
		})
		m.box([8.4, 0.9, -8.6], [10, 3.8, 5.6], PAINT.stucco, { top: PAINT.roof })
		m.box([-10.6, 0.9, 1], [5.6, 3.8, 13], PAINT.stucco, { top: PAINT.roof })
		m.box([10.6, 0.9, 1], [5.6, 3.8, 13], PAINT.stucco, { top: PAINT.roof })
		m.box([0, 0.9, 8.4], [26.6, 4.4, 6], PAINT.stucco, { top: PAINT.roof })
		m.box([0, 5.3, 8.4], [15, 3.5, 5], PAINT.stucco, { top: PAINT.roof })
	},
}
