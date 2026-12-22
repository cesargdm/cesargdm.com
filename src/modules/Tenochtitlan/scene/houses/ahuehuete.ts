import { Vector3 } from 'three'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'
import { crown, limb } from '../models'

const BARK = '#7a6550'
const SOIL = '#5a4632'
const TONES = ['#3b4a2c', '#52663a', '#6c8047', '#879a58']

/** Montezuma cypress: a fluted, spreading trunk under a high, drooping crown. */
function tree(m: Mesher, seed: number, h: number) {
	m.made('stone', () =>
		m.round([0, 0, 0], 1.75, 1.65, 0.38, PAINT.stone, { sides: 10, top: SOIL }),
	)
	m.made('timber', () => {
		for (let i = 0; i < 6; i++) {
			const a = seed + (i * Math.PI) / 3
			limb(
				m,
				[Math.cos(a) * 0.85, 0.3, Math.sin(a) * 0.85],
				[Math.cos(a) * 0.12, h * 0.34, Math.sin(a) * 0.12],
				0.24,
				0.16,
				BARK,
			)
		}
		limb(m, [0, 0.3, 0], [0, h * 0.72, 0], 0.55, 0.14, BARK, 7)
		for (let i = 0; i < 5; i++) {
			const a = seed * 2 + (i * Math.PI * 2) / 5
			const y = h * (0.34 + (i % 3) * 0.08)
			limb(
				m,
				[0, y, 0],
				[Math.cos(a) * 1.7, y + h * 0.16, Math.sin(a) * 1.7],
				0.17,
				0.05,
				BARK,
			)
		}
	})
	m.made('plant', () =>
		crown(m, {
			seed,
			sprigs: 96,
			size: 0.62,
			tones: TONES,
			clumps: Array.from({ length: 13 }, (_, i) => {
				const ring = i < 6 ? 0 : i < 11 ? 1 : 2
				const a = seed + i * 1.21
				const out = [1.6, 1.05, 0.25][ring]!
				return [
					new Vector3(
						Math.cos(a) * out,
						h * [0.52, 0.72, 0.9][ring]! + (i % 2) * 0.35,
						Math.sin(a) * out,
					),
					[1.15, 1.05, 0.95][ring]!,
					h * 0.26,
					Math.min(3, ring + (i % 2)),
				] as const
			}),
		}),
	)
}

export const ahuehuete: HouseModel = {
	w: 5,
	d: 5,
	variants: [(m) => tree(m, 2, 10), (m) => tree(m, 5, 11.5)],
	plain(m) {
		m.made('timber', () =>
			m.round([0, 0, 0], 0.7, 0.3, 4.5, BARK, { sides: 5 }),
		)
		m.made('plant', () => {
			m.round([0, 3.6, 0], 1.4, 2.4, 1.8, TONES[1]!, { sides: 6 })
			m.round([0, 5.4, 0], 2.4, 0.3, 5, TONES[2]!, { sides: 6 })
		})
	},
	zones: [
		{
			x: 0,
			z: 2.1,
			w: 3.6,
			d: 0.6,
			y: 0,
			people: 2,
			mix: { commoner: 1, woman: 1 },
			still: 0.9,
		},
	],
}
