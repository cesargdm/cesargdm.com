import { PAINT } from '../kit'
import type { Mesher, Point } from '../mesher'
import { pot } from '../pottery'
import type { PotKind } from '../pottery'

/** A cooking pot, blackened by the fire. */
export const SOOTY = '#40322a'

/** A household pot in the lean profile: hundreds of houses stand in view. */
export const ware = (
	m: Mesher,
	kind: PotKind,
	at: Point,
	options?: Parameters<typeof pot>[3],
) => pot(m, kind, at, { sides: 6, ...options })

/** Water jar, grinding bowl and serving bowl that stand by any hearth. */
export function utensils(m: Mesher, x: number, y: number, z: number) {
	ware(m, 'cantaro', [x + 0.3, y, z - 0.2])
	ware(m, 'molcajete', [x - 0.15, y, z + 0.08])
	ware(m, 'bowl', [x + 0.14, y, z + 0.28])
}

/** The pot on its three stones, the griddle set down, water and bowls. */
export function cooking(m: Mesher, x: number, y: number, z: number, angle = 0) {
	m.at(x, y, z, angle, () => {
		m.made('stone', () => {
			for (let i = 0; i < 3; i++) {
				const a = (i / 3) * Math.PI * 2
				m.box(
					[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2],
					[0.15, 0.14, 0.15],
					PAINT.dark,
					{ angle: -a },
				)
			}
		})
		m.box([0, 0, 0], [0.2, 0.05, 0.2], '#c8641f')
		m.fire([0, 0.02, 0], 0.32, 'hearth')
		ware(m, 'olla', [0, 0.07, 0], { color: SOOTY, bare: true })
		ware(m, 'comal', [-0.62, 0, 0])
		utensils(m, 0.55, 0, 0)
	})
}
