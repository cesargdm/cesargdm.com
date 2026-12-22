import { PAINT, room } from '../kit'
import type { HouseModel } from '../kit'

export const compound: HouseModel = {
	w: 20,
	d: 16,
	zones: [
		{
			x: 0,
			z: -0.6,
			w: 8,
			d: 7,
			y: 0.2,
			people: 5,
			mix: { woman: 60, commoner: 40 },
			still: 0.8,
		},
	],
	variants: [
		(m) => {
			m.box([0, 0, 0], [19, 0.2, 15], PAINT.stuccoShade, { top: PAINT.paving })
			room(m, [-5.9, -5.4], [7.6, 4.8], 3.2, 's')
			room(m, [6.2, -5.4], [7, 4.8], 3, 's')
			room(m, [-7.3, 2.4], [4.8, 9.6], 3.5, 'e')
			room(m, [7.4, 1.6], [4.6, 8], 3.1, 'w')
			room(m, [0.8, 5.6], [10.6, 4], 3.3, 'n')
			// Street wall closing the patio, open at the gate.
			m.box([0.2, 0, -7.4], [4.6, 0.3, 0.6], PAINT.stucco)
			m.box([0.2, 2.3, -7.4], [5.2, 0.5, 0.7], PAINT.timber)
		},
	],
	plain(m) {
		m.box([-5.9, 0, -5.4], [7.6, 3.2, 4.8], PAINT.stucco, { top: PAINT.roof })
		m.box([6.2, 0, -5.4], [7, 3, 4.8], PAINT.stucco, { top: PAINT.roof })
		m.box([-7.3, 0, 2.4], [4.8, 3.5, 9.6], PAINT.stucco, { top: PAINT.roof })
		m.box([7.4, 0, 1.6], [4.6, 3.1, 8], PAINT.stucco, { top: PAINT.roof })
		m.box([0.8, 0, 5.6], [10.6, 3.3, 4], PAINT.stucco, { top: PAINT.roof })
	},
}
