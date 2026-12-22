import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'

export const ballcourt: LandmarkModel = {
	draw(m, { w, d, h }) {
		const alley = 9
		const end = 9
		m.box([0, 0, 0], [w, 0.4, d], PAINT.stuccoShade, { top: PAINT.paving })
		for (const side of [-1, 1]) {
			const bank = (d - alley) / 2
			const z = side * (alley / 2 + bank / 2)
			m.box([0, 0, z], [w - end * 2, h * 0.35, bank], PAINT.stucco, {
				top: PAINT.paving,
			})
			m.box(
				[0, 0, z + side * bank * 0.18],
				[w - end * 2, h, bank * 0.62],
				PAINT.stucco,
				{ top: PAINT.paving },
			)
			m.box(
				[0, h * 0.8, z + side * bank * 0.18],
				[w - end * 2 + 0.2, h * 0.12, bank * 0.62 + 0.2],
				PAINT.red,
			)
			m.round(
				[0, h * 0.6, side * (alley / 2 + bank * 0.36)],
				0.7,
				0.7,
				1.2,
				PAINT.stone,
				{ sides: 10 },
			)
			// End walls close the I.
			m.box([side * (w / 2 - 0.8), 0, 0], [1.6, h * 0.5, d], PAINT.stucco)
			for (const corner of [-1, 1])
				m.box(
					[side * (w / 2 - end / 2), 0, corner * (d / 2 - 0.8)],
					[end, h * 0.5, 1.6],
					PAINT.stucco,
				)
		}
	},
}
