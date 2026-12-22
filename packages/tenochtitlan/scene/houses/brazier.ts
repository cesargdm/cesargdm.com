import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { brazier as bowl, firewood } from './watchtower'

const RED = '#96382a'

/** Low stepped base with a red border, like those of the sacred precinct. */
function base(m: Mesher) {
	m.made('stone', () =>
		m.box([0, 0, 0], [3.4, 0.24, 3.4], PAINT.stone, { top: PAINT.paving }),
	)
	m.frustum([0, 0.24, 0], [2.5, 2.5], [2.2, 2.2], 0.55, PAINT.stucco)
	m.box([0, 0.79, 0], [2.4, 0.16, 2.4], RED, { top: PAINT.paving })
}

export const brazier: HouseModel = {
	w: 4,
	d: 4,
	variants: [
		(m) => {
			base(m)
			bowl(m, 0, 0.95, 0, 1.9)
			firewood(m, 1.45, 0.24, 0)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [2.6, 0.95, 2.6], PAINT.stucco, { top: RED })
		m.round([0, 0.95, 0], 0.4, 0.8, 1.5, RED, { sides: 5, top: '#d9762c' })
		m.round([0, 2.45, 0], 0.45, 0, 1, '#d9762c', { sides: 4 })
	},
	zones: [
		{
			x: 0,
			z: 1.9,
			w: 2.6,
			d: 0.4,
			y: 0,
			people: 1,
			mix: { priest: 1 },
			still: 0.9,
		},
	],
}
