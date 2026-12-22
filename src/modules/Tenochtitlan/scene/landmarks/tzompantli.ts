import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const tzompantli: LandmarkModel = {
	draw(m, { w, d, h }) {
		m.box([0, 0, 0], [w, 1.6, d], PAINT.stucco, { top: PAINT.paving })
		m.box([0, 1.1, 0], [w + 0.2, 0.3, d + 0.2], PAINT.red)
		for (const x of [-2.4, 0, 2.4]) {
			for (let z = -d / 2 + 6; z <= d / 2 - 6; z += 3)
				m.box([x, 1.6, z], [0.28, h - 1.6, 0.28], PAINT.timber)
			for (let y = 2.3; y < h - 0.3; y += 0.75)
				m.box([x, y, 0], [0.34, 0.34, d - 12.4], '#e9dfc6')
		}
		for (const side of [-1, 1])
			m.round([0, 1.6, side * (d / 2 - 2.6)], 2.4, 2.3, 3.2, '#ddd0b4', {
				sides: 16,
				top: PAINT.stone,
			})
	},
}
