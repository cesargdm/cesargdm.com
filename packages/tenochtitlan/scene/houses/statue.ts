import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { banner } from './watchtower'

const RED = '#96382a'
const SCALE = '#6f7a66'
const BELLY = '#b09a68'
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
	m.made('stone', () => {
		let y = 1.16
		for (const [i, r] of [1.4, 1.24, 1.02, 0.76].entries()) {
			const x = (i % 2) * 0.08
			m.round([x, y, 0], r * 0.84, r, 0.13, SCALE, { sides: 16 })
			m.round([x, y + 0.13, 0], r, r, 0.08, BELLY, { sides: 16 })
			m.round([x, y + 0.21, 0], r, r * 0.8, 0.14, SCALE, { sides: 16 })
			y += 0.33
		}
		m.at(0, y, 0, Math.PI, () => {
			m.round([0, -0.1, -0.1], 0.46, 0.3, 0.5, SCALE, { sides: 9 })
			m.frustum([0, 0.36, 0.28], [0.62, 1.2], [0.4, 0.8], 0.36, SCALE)
			m.box([0, 0.24, 0.38], [0.52, 0.12, 0.98], RED)
			m.frustum([0, 0.12, 0.3], [0.44, 0.8], [0.54, 0.95], 0.13, SCALE)
			m.box([0, 0.2, 0.98], [0.12, 0.04, 0.42], RED)
			for (const s of [-1, 1]) {
				m.box([s * 0.2, 0.2, 0.82], [0.06, 0.18, 0.06], BONE)
				m.box([s * 0.27, 0.5, 0.36], [0.07, 0.1, 0.18], BONE)
			}
			for (let i = 0; i < 4; i++)
				m.round([0, i * 0.14 - 0.1, -0.55], 0.13, 0.1, 0.13, BELLY, {
					sides: 7,
				})
		})
	})
}

/** Standard-bearer: a seated man whose fist once held a banner pole. */
function bearer(m: Mesher) {
	base(m)
	m.at(0, 1.16, 0, Math.PI, () => {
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
	banner(m, -0.62, 1.5, -0.45, 3.4, RED)
}

export const statue: HouseModel = {
	w: 5,
	d: 5,
	variants: [serpent, bearer],
	plain(m) {
		m.box([0, 0, 0], [3.4, 1.16, 3.4], PAINT.stucco, { top: RED })
		m.round([0, 1.16, 0], 1.2, 0.8, 1.3, SCALE, { sides: 6 })
		m.box([0, 2.46, -0.2], [0.6, 0.5, 1], SCALE)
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
