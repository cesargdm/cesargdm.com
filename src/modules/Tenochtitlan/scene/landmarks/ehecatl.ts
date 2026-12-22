import { PAINT, pyramid } from '../kit'
import type { LandmarkModel } from '../kit'

export const ehecatl: LandmarkModel = {
	draw(m, { h }) {
		m.at(0, 0, 0, Math.PI, () => {
			const top = pyramid(m, {
				w: 20,
				d: 34,
				h: 9,
				tiers: 3,
				stairs: [{ z: 0, width: 10, rail: PAINT.stuccoShade }],
				band: PAINT.red,
			})
			for (let i = 0; i < 3; i++)
				m.round([9, i * 3, 0], 9.6 - i * 0.7, 9.1 - i * 0.7, 3, PAINT.stucco, {
					sides: 28,
					top: PAINT.paving,
				})
			m.round([7, top.y, 0], 6, 6, 5, PAINT.stucco, { sides: 24 })
			m.round([7, top.y + 4, 0], 6.2, 6.2, 0.9, PAINT.red, { sides: 24 })
			m.round([7, top.y + 5, 0], 7, 0.3, h - top.y - 5, PAINT.thatch, {
				sides: 24,
			})
			// The doorway is a serpent's mouth.
			m.box([0.9, top.y, 0], [0.5, 3.4, 3], PAINT.dark)
			for (const side of [-1, 1])
				m.box([0.8, top.y, side * 1.9], [0.8, 3.8, 0.7], PAINT.red)
			m.box([0.8, top.y + 3.4, 0], [0.9, 0.7, 4.4], PAINT.red)
		})
	},
}
