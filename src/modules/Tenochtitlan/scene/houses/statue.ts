import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { banner } from './watchtower'

const RED = '#96382a'
const OCHRE = '#c08a3a'
const JADE = '#4f8a72'
const BONE = '#e4dcc6'
const DARK = '#2a2522'

function base(m: Mesher) {
	m.made('stone', () =>
		m.box([0, 0, 0], [4.4, 0.24, 4.4], PAINT.stone, { top: PAINT.paving }),
	)
	m.frustum([0, 0.24, 0], [3.4, 3.4], [3, 3], 0.7, PAINT.stucco)
	m.box([0, 0.94, 0], [3.3, 0.22, 3.3], RED, { top: PAINT.stuccoShade })
}

/** Coiled rattlesnake with raised head, after those in the Museo Nacional. */
function serpent(m: Mesher) {
	base(m)
	let y = 1.16
	for (const [i, r] of [1.35, 1.12, 0.86].entries()) {
		m.round([0, y, 0], r * 0.86, r, 0.2, JADE, { sides: 14 })
		m.round([0, y + 0.2, 0], r, r * 0.86, 0.22, i % 2 ? OCHRE : JADE, {
			sides: 14,
		})
		y += 0.42
	}
	m.at(0, y, 0, 0, () => {
		m.round([0, -0.1, -0.1], 0.5, 0.36, 0.75, JADE, { sides: 8 })
		m.frustum([0, 0.55, 0.3], [0.8, 1.35], [0.62, 1], 0.42, JADE)
		m.box([0, 0.38, 0.42], [0.66, 0.17, 1.1], RED)
		for (const s of [-1, 1]) {
			m.box([s * 0.28, 0.36, 0.95], [0.09, 0.22, 0.09], BONE)
			m.box([s * 0.36, 0.76, 0.42], [0.14, 0.18, 0.26], BONE)
			m.box([s * 0.42, 0.8, 0.44], [0.06, 0.1, 0.13], DARK)
		}
		m.box([0, 0.28, 1.12], [0.14, 0.05, 0.5], RED)
		// The rattle, upright behind the head.
		for (let i = 0; i < 4; i++)
			m.round([0, i * 0.17, -0.62], 0.16, 0.12, 0.16, OCHRE, { sides: 7 })
	})
}

/** Standard-bearer: a seated man whose fist once held a banner pole. */
function bearer(m: Mesher) {
	base(m)
	m.at(0, 1.16, 0, 0, () => {
		m.made('stone', () => {
			m.box([0, 0, -0.1], [1.3, 0.4, 1.2], PAINT.stone)
			m.frustum([0, 0.4, -0.25], [0.95, 0.6], [1.15, 0.55], 0.95, '#9b6a4c')
			for (const s of [-1, 1]) {
				m.box([s * 0.32, 0.4, 0.35], [0.36, 0.75, 0.4], '#9b6a4c')
				m.box([s * 0.62, 0.65, 0.12], [0.26, 0.6, 0.75], '#9b6a4c')
			}
			m.box([0, 0.3, 0.42], [0.42, 0.55, 0.12], BONE)
			m.round([0, 1.35, -0.2], 0.3, 0.33, 0.55, '#9b6a4c', { sides: 9 })
		})
		m.round([0, 1.78, -0.2], 0.38, 0.42, 0.16, RED, { sides: 10 })
		for (const s of [-1, 1]) {
			m.round([s * 0.13, 1.62, 0.1], 0.05, 0.05, 0.06, DARK, { sides: 5 })
			m.box([s * 0.36, 1.42, -0.15], [0.08, 0.24, 0.16], JADE)
		}
	})
	banner(m, 0.62, 1.5, 0.45, 3.4, RED)
}

export const statue: HouseModel = {
	w: 5,
	d: 5,
	variants: [serpent, bearer],
	plain(m) {
		m.box([0, 0, 0], [3.4, 1.16, 3.4], PAINT.stucco, { top: RED })
		m.round([0, 1.16, 0], 1.2, 0.8, 1.3, JADE, { sides: 6 })
		m.box([0, 2.46, 0.2], [0.7, 0.8, 1], JADE)
	},
	zones: [
		{
			x: 0,
			z: 2.35,
			w: 3.6,
			d: 0.3,
			y: 0,
			people: 1,
			mix: { commoner: 1, woman: 1 },
			still: 0.8,
		},
	],
}
