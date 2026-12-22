import type { BufferGeometry } from 'three'

import type { GroundKind } from '@/lib/tenochtitlan/world'

import { PAINT } from './kit'
import { Mesher } from './mesher'

export type Model = {
	geometry: BufferGeometry
	/** Same shape in far fewer triangles, for a distance. */
	plain: BufferGeometry
	/** Size it was drawn at; instances stretch it to their footprint. */
	w: number
	d: number
}

export function model(
	w: number,
	d: number,
	draw: (m: Mesher) => void,
	drawPlain = draw,
): Model {
	const [geometry, plain] = [draw, drawPlain].map((fill) => {
		const mesher = new Mesher()
		fill(mesher)
		return mesher.build()
	}) as [BufferGeometry, BufferGeometry]
	return { geometry, plain, w, d }
}

const unitBox = (draw: (m: Mesher) => void, plain?: (m: Mesher) => void) =>
	model(1, 1, draw, plain)

/** How far platforms reach below the surface of the lake. */
const FOOT = 3

function slab(side: string, top: string) {
	return unitBox((m) => {
		m.box([0, -FOOT, 0], [1, FOOT, 1], side, { top })
	})
}

export const GROUND_MODELS: Record<GroundKind, Model> = {
	street: slab(PAINT.stone, '#c3b393'),
	causeway: slab(PAINT.stone, '#c9baa0'),
	plaza: slab(PAINT.stucco, PAINT.paving),
	lot: slab('#7d6749', '#94835a'),
	dike: slab(PAINT.timber, '#a5957a'),
	bridge: unitBox((m) => {
		m.box([0, -0.35, 0], [1, 0.35, 1], PAINT.timber, { top: '#8a6a45' })
	}),
	chinampa: unitBox(
		(m) => {
			m.box([0, -FOOT, 0], [1, FOOT, 1], '#4a3c28', { top: '#5f5a30' })
			for (let i = 0; i < 4; i++) {
				const z = (i - 1.5) * 0.215
				m.frustum(
					[0, 0, z],
					[0.97, 0.15],
					[0.96, 0.09],
					0.9,
					i % 2 ? '#80894d' : '#6b7a42',
				)
			}
		},
		(m) => {
			m.box([0, -FOOT, 0], [1, FOOT + 0.5, 1], '#4a3c28', { top: '#71783f' })
		},
	),
}

/** Ahuejote, the slim willow that pins chinampa banks. */
export const WILLOW = model(
	1,
	1,
	(m) => {
		m.round([0, 0, 0], 0.16, 0.1, 2, PAINT.timber, { sides: 4 })
		m.round([0, 1.3, 0], 0.55, 1.15, 2.4, '#5c7a37', { sides: 6 })
		m.round([0, 3.7, 0], 1.15, 0.75, 3.2, '#6b8b3f', { sides: 6 })
		m.round([0, 6.9, 0], 0.75, 0.08, 2.4, '#7b9a49', { sides: 6 })
	},
	(m) => {
		m.round([0, 0.8, 0], 1, 0.2, 8.2, '#66843c', { sides: 3 })
	},
)

/** Broad crown for patios, gardens and the mainland. */
export const TREE = model(
	1,
	1,
	(m) => {
		m.round([0, 0, 0], 0.3, 0.2, 2.4, PAINT.timber, { sides: 5 })
		m.round([0, 1.8, 0], 1.3, 2.7, 1.5, '#48632f', { sides: 7 })
		m.round([0, 3.3, 0], 2.7, 2.2, 1.6, '#557437', { sides: 7 })
		m.round([0, 4.9, 0], 2.2, 0.5, 1.5, '#628342', { sides: 7 })
	},
	(m) => {
		m.round([0, 1.6, 0], 2.5, 1.2, 4.4, '#557437', { sides: 4 })
	},
)
