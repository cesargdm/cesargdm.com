import { CylinderGeometry } from 'three'

import { random } from '../../city'
import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'
import { limb } from '../models'

type Spot = readonly [x: number, z: number]

const C = {
	yard: '#8f7856',
	soil: '#5a4632',
	leaves: ['#5f7d6c', '#6d8c78', '#7d9a80'],
	quiote: '#7c8a4a',
	fibre: '#d9cda6',
	skin: '#8a5a3c',
	cloth: '#d4c7a4',
	clay: '#a45f3c',
	honey: '#d8d2b8',
}

/** Pulque agave: two whorls of thick leaves, tips lifting, from a buried heart. */
function agave(m: Mesher, [x, z]: Spot, size: number, seed: number) {
	const next = random(seed)
	m.round([x, 0, z], size * 0.55, size * 0.4, 0.14, C.soil, { sides: 8 })
	m.made('plant', () => {
		for (const [count, lean, length, out] of [
			[10, -0.95, 1.25, 0.34],
			[7, -0.5, 1.4, 0.2],
			[3, -0.16, 1.2, 0.07],
		] as const)
			for (let i = 0; i < count; i++) {
				const a = ((i + next() * 0.4) / count) * Math.PI * 2
				const long = length * size * (0.88 + next() * 0.24)
				const reach = out * size + (Math.sin(-lean) * long) / 2
				m.add(
					new CylinderGeometry(0.012, 0.13 * size, long, 4),
					[
						x + Math.cos(a) * reach,
						0.12 + (Math.cos(lean) * long) / 2,
						z - Math.sin(a) * reach,
					],
					C.leaves[Math.floor(next() * C.leaves.length)]!,
					{ turn: [0, a, lean] },
				)
			}
	})
}

/** The flower stalk of an old plant no one cut in time. */
function quiote(m: Mesher, [x, z]: Spot) {
	m.made('plant', () => {
		limb(m, [x, 0.3, z], [x, 4.6, z], 0.09, 0.05, C.quiote, 5)
		for (let i = 0; i < 6; i++) {
			const a = i * 2.4
			const y = 3.2 + i * 0.24
			const reach = 0.7 - i * 0.08
			const tip = [x + Math.cos(a) * reach, y + 0.25, z + Math.sin(a) * reach]
			limb(m, [x, y, z], tip as [number, number, number], 0.03, 0.02, C.quiote)
			m.round(tip as [number, number, number], 0.16, 0.2, 0.1, '#c9b54a', {
				sides: 5,
			})
		}
	})
}

/** A leaf over a slanted plank, a scraper at it, and the clean fibre behind. */
function scraping(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			limb(m, [0, 0.12, -0.9], [0, 0.95, 0.15], 0.14, 0.14, PAINT.timber, 6)
			for (const s of [-1, 1])
				limb(m, [s * 0.35, 0, 0.3], [0, 0.95, 0.1], 0.05, 0.05, PAINT.timber)
		})
		m.box([0, 0.5, -0.5], [0.16, 0.06, 0.8], C.leaves[1]!)
		for (const s of [-0.11, 0.11])
			m.box([s, 0, 0.62], [0.12, 0.6, 0.14], C.skin)
		m.box([0, 0.55, 0.6], [0.36, 0.2, 0.24], C.cloth)
		m.frustum([0, 0.72, 0.52], [0.32, 0.24], [0.42, 0.26], 0.5, C.skin)
		m.box([0, 1.24, 0.38], [0.22, 0.24, 0.22], C.skin)
		m.box([0, 1.41, 0.4], [0.25, 0.11, 0.25], PAINT.black)
		for (const s of [-0.22, 0.22])
			m.box([s, 0.92, 0.2], [0.09, 0.1, 0.5], C.skin)
	})
}

/** Hanks of ixtle drying on a pole. */
function hanks(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			for (const s of [-1.5, 1.5])
				limb(m, [s, 0, 0], [s, 1.7, 0], 0.06, 0.05, PAINT.timber)
			limb(m, [-1.7, 1.66, 0], [1.7, 1.66, 0], 0.04, 0.04, PAINT.timber)
		})
		for (let i = 0; i < 7; i++)
			m.frustum(
				[-1.2 + i * 0.4, 0.7 + (i % 3) * 0.08, 0],
				[0.2, 0.05],
				[0.12, 0.08],
				0.98,
				C.fibre,
			)
	})
}

/** A jar of aguamiel. */
function jar(m: Mesher, x: number, z: number) {
	m.round([x, 0, z], 0.16, 0.3, 0.28, C.clay, { sides: 9 })
	m.round([x, 0.28, z], 0.3, 0.17, 0.24, C.clay, { sides: 9, top: C.honey })
}

const yard = (m: Mesher) =>
	m.made('earth', () => m.box([0, 0, 0], [12, 0.05, 12], C.yard))

const rows = (m: Mesher, seed: number, gap: Spot) => {
	const next = random(seed)
	for (const [i, x] of [-4.4, -1.5, 1.5, 4.4].entries())
		for (const [j, z] of [-4.4, -1.5, 1.4, 4.4].entries()) {
			if (Math.hypot(x - gap[0], z - gap[1]) < 2.6) continue
			agave(
				m,
				[x + next() * 0.4 - 0.2, z + next() * 0.4 - 0.2],
				0.75 + next() * 0.4,
				seed + i * 7 + j,
			)
		}
}

export const magueyes: HouseModel = {
	w: 12,
	d: 12,
	variants: [
		(m) => {
			yard(m)
			rows(m, 3, [3, 3])
			scraping(m, 2.2, 2.4, 0.6)
			hanks(m, 3.4, 4.9, 0)
			for (const x of [4.4, 5.1]) jar(m, x, 2.6)
		},
		(m) => {
			yard(m)
			rows(m, 11, [-3, 3])
			quiote(m, [4.4, -4.4])
			scraping(m, -2.6, 2.2, -0.5)
			hanks(m, -4.9, 3, Math.PI / 2)
			for (const z of [4.6, 5.2]) jar(m, -2.4, z)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [12, 0.05, 12], C.yard)
		m.made('plant', () => {
			for (const x of [-4.4, -1.5, 1.5, 4.4])
				for (const z of [-4.4, -1.5, 1.4])
					m.round([x, 0, z], 0.4, 1, 1, C.leaves[1]!, { sides: 6 })
		})
	},
	zones: [
		{
			x: 0,
			z: -3,
			w: 0.9,
			d: 5,
			y: 0.05,
			people: 2,
			mix: { commoner: 1, woman: 1 },
			still: 0.6,
		},
	],
}
