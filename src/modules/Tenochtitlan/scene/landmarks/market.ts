import type { Mix } from '@/lib/tenochtitlan/crowd'

import { PAINT, pyramid } from '../kit'
import type { LandmarkModel } from '../kit'

const STALLS = Array.from({ length: 16 * 26 }, (_, n) => {
	const row = Math.floor(n / 26)
	const i = n % 26
	return {
		x: (row - 7.5) * 11.4,
		z: (i - 12.5) * 8.4,
		pick: (row * 7 + i * 13 + ((row * i) % 5)) % 11,
	}
}).filter(({ x, z, pick }) => pick !== 10 && Math.hypot(x, z) >= 17)

const BUYERS: Mix = {
	woman: 45,
	commoner: 32,
	porter: 16,
	noble: 6,
	warrior: 1,
}
const SELLERS: Mix = { woman: 65, commoner: 35 }

export const market: LandmarkModel = {
	zones: [
		...STALLS.flatMap(({ x, z }) =>
			[-1, 1].map((side) => ({
				x: x + side * 2.4,
				z,
				w: 0.3,
				d: 2,
				people: 1,
				mix: SELLERS,
				selling: true,
				facing: side < 0 ? Math.PI : 0,
			})),
		),
		// Aisles between the rows, broken by the platform in the middle.
		...Array.from({ length: 15 }, (_, i) => (i - 7) * 11.4).flatMap((x) =>
			Math.abs(x) < 13
				? [-1, 1].map((side) => ({
						x,
						z: side * 64,
						w: 2.4,
						d: 92,
						people: 80,
						mix: BUYERS,
						still: 0.35,
					}))
				: [{ x, z: 0, w: 2.4, d: 220, people: 150, mix: BUYERS, still: 0.35 }],
		),
	],
	draw(m, { w, d, h }) {
		for (const side of [-1, 1]) {
			for (const [x, z, sx, sz] of [
				[0, side * (d / 2 - 5), w, 9],
				[side * (w / 2 - 5), 0, 9, d - 18],
			] as const) {
				m.box([x, h * 0.72, z], [sx, h * 0.28, sz], PAINT.stucco, {
					top: PAINT.roof,
				})
				const long = Math.max(sx, sz)
				for (let t = -long / 2 + 1; t < long / 2; t += 5)
					for (const edge of [-3.8, 3.8])
						m.box(
							sx > sz ? [x + t, 0, z + edge] : [x + edge, 0, z + t],
							[0.9, h * 0.72, 0.9],
							PAINT.stucco,
						)
			}
		}
		pyramid(m, {
			w: 18,
			d: 18,
			h: 4.5,
			tiers: 2,
			stairs: [{ z: 0, width: 6, rail: PAINT.stuccoShade }],
			band: PAINT.red,
		})
		const cloth = ['#e8dcc0', '#c96f3b', '#3f7f8f', '#d9b04c', '#a63a26']
		for (const { x, z, pick } of STALLS) {
			m.box([x, 0, z], [3.4, 0.5, 4.6], PAINT.thatch, {
				top: cloth[(pick * 3) % 5]!,
			})
			m.box([x + 0.2, 2.2, z], [3.8, 0.12, 5], cloth[pick % 5]!)
		}
	},
}
