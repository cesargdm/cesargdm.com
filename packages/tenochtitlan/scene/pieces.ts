import type { Point } from './mesher'
import {
	around,
	ball,
	block,
	flat,
	front,
	hoop,
	loop,
	pressed,
	sculpture,
	slab,
	spiral,
	tube,
	turned,
} from './sculpt'
import type { Sculpture, Solid } from './sculpt'

/** The few flat paints of Mexica stone carvers. */
export const DYE = {
	blue: '#4f9fbd',
	ochre: '#cf9f45',
	red: '#8f2a26',
	wine: '#5d1f22',
	white: '#efe8d8',
	black: '#262120',
	jade: '#3f8a72',
	andesite: '#9a8d84',
	basalt: '#77716a',
	clay: '#a8623c',
	bone: '#ddd0b4',
	flesh: '#b5603a',
}
const C = DYE

/** A ragged patch, for paint that has mostly gone. */
function patch(at: Point, size: Point): Solid {
	const whole = ball(at, size)
	return {
		...whole,
		d: (x, y, z) =>
			whole.d(x, y, z) +
			0.03 * (1 + Math.sin(x * 37 + y * 23) * Math.sin(z * 31 - y * 41)),
	}
}

type Skin = { skin: string; trim: string }

/**
 * Tenoned heads set in the platform's sides: jaws wide, long rows of teeth,
 * scales rolled over the nose. Looks toward -x; the tenon goes in the wall.
 */
const viper = ({ skin, trim }: Skin) =>
	sculpture([-0.72, -0.02, -0.46], [0.6, 0.9, 0.46], 'carved', (m) => {
		m.add(
			skin,
			slab(
				[
					[-0.5, 0.52],
					[-0.56, 0.62],
					[-0.55, 0.76],
					[-0.46, 0.85],
					[-0.3, 0.82],
					[-0.12, 0.76],
					[0.2, 0.68],
					[0.58, 0.58],
					[0.58, 0.02],
					[-0.4, 0],
					[-0.58, 0.04],
					[-0.58, 0.16],
					[0.24, 0.24],
				],
				0.34,
				{ round: 0.06, taper: 0.28 },
			),
		)
		// The opened mouth is hollow behind its teeth.
		m.add(
			C.red,
			slab(
				[
					[-0.5, 0.1],
					[-0.46, 0.6],
					[0.24, 0.32],
					[0.24, 0.18],
				],
				0.13,
			),
			0.03,
		)
		m.paint(
			C.red,
			slab(
				[
					[-0.7, 0.1],
					[-0.7, 0.64],
					[0.3, 0.34],
					[0.3, 0.16],
				],
				0.31,
			),
		)
		m.add(
			C.red,
			tube(
				[
					[-0.55, 0.12, 0.26],
					[-0.2, 0.15, 0.32],
					[0.2, 0.2, 0.35],
					[0.27, 0.25, 0.355],
					[0.2, 0.31, 0.35],
					[-0.15, 0.44, 0.32],
					[-0.5, 0.57, 0.26],
				],
				0.042,
			),
		)
		for (let i = 0; i < 9; i++) {
			const x = 0.14 - i * 0.055
			const z = 0.29 + x * 0.08
			m.add(
				C.white,
				block([x, 0.215 - i * 0.006, z], [0.022, 0.04, 0.03], 0.012),
				0,
			)
			m.add(
				C.white,
				block([x, 0.3 + i * 0.022, z], [0.022, 0.04, 0.03], 0.012),
				0,
			)
		}
		m.add(
			C.white,
			tube(
				[
					[-0.44, 0.56, 0.17],
					[-0.5, 0.44, 0.18],
					[-0.46, 0.3, 0.18],
				],
				0.065,
				0.015,
			),
			0,
		)
		m.add(
			C.white,
			tube(
				[
					[-0.47, 0.12, 0.17],
					[-0.52, 0.24, 0.17],
					[-0.5, 0.32, 0.17],
				],
				0.055,
				0.015,
			),
			0,
		)
		// Forked tongue over the lower jaw.
		m.add(C.red, block([-0.46, 0.17, 0], [0.18, 0.025, 0.08]), 0)
		m.add(
			C.red,
			tube(
				[
					[-0.62, 0.17, 0.04],
					[-0.64, 0.08, 0.06],
					[-0.62, 0, 0.08],
				],
				0.032,
				0.018,
			),
			0.01,
		)
		m.add(skin, ball([-0.2, 0.6, 0.29], [0.15, 0.13, 0.07]), 0.03)
		m.add(trim, tube(loop([-0.2, 0.6, 0.345], 0.105), 0.02), 0.01)
		m.add(C.white, ball([-0.2, 0.6, 0.33], [0.09, 0.065, 0.05]), 0)
		// Brow and the rolled scales of the nose.
		m.add(
			skin,
			tube(
				[
					[-0.02, 0.66, 0.31],
					[-0.14, 0.77, 0.29],
					[-0.32, 0.77, 0.27],
				],
				0.04,
			),
			0.03,
		)
		m.add(
			skin,
			tube(spiral([-0.43, 0.74, 0.305], [0.09, 0.02], [-0.6, 7]), 0.024),
			0.01,
		)
		for (const z of [0.07, 0.19])
			m.add(trim, ball([-0.55, 0.68, z], [0.045, 0.06, 0.045]), 0.01)
		m.cut(C.black, ball([-0.43, 0.74, 0.33], [0.022, 0.022, 0.04]))
		m.carve(
			slab(
				[
					[0.36, 0],
					[0.36, 0.8],
					[0.4, 0.8],
					[0.4, 0],
				],
				0.5,
			),
			() => 0.014,
		)
		m.carve(
			slab(
				[
					[-0.02, 0.4],
					[-0.02, 0.8],
					[0.35, 0.75],
					[0.35, 0.4],
				],
				0.5,
			),
			(x, y, z) =>
				Math.max(
					0,
					Math.cos((x + (y + z) * 0.8) * 42) *
						Math.cos((x - (y + z) * 0.8) * 42) -
						0.35,
				) * 0.012,
		)
	})

/** Heads at the foot of the stairs, jaws nearly closed on a mouth scroll. */
const guardian = ({
	skin,
	trim,
	plumed,
	tongue,
	south,
}: Skin & {
	plumed?: boolean
	tongue?: boolean
	south?: Record<string, string>
}) =>
	sculpture(
		[-0.74, -0.14, -0.52],
		[0.6, 0.98, 0.52],
		'carved',
		(m) => {
			m.add(
				skin,
				slab(
					[
						[-0.52, 0.02],
						[-0.55, 0.62],
						[-0.52, 0.84],
						[-0.4, 0.93],
						[-0.2, 0.89],
						[0.06, 0.82],
						[0.58, 0.72],
						[0.58, 0],
					],
					0.38,
					{ round: 0.09, taper: 0.2 },
				),
			)
			// Mouth: a cleft all round the muzzle, with the gums inside it.
			m.cut(
				C.red,
				slab(
					[
						[-0.7, 0.16],
						[-0.7, 0.5],
						[-0.3, 0.42],
						[0.12, 0.33],
						[0.12, 0.22],
					],
					0.6,
				),
			)
			m.add(
				C.red,
				slab(
					[
						[-0.44, 0.1],
						[-0.44, 0.52],
						[0.14, 0.42],
						[0.14, 0.15],
					],
					0.24,
				),
			)
			const lip = plumed ? trim : C.red
			m.add(
				lip,
				tube(
					[
						[-0.57, 0.52, 0],
						[-0.55, 0.53, 0.18],
						[-0.45, 0.52, 0.32],
						[-0.2, 0.44, 0.36],
						[0.1, 0.35, 0.4],
						...spiral([0.2, 0.36, 0.41], [0.1, 0.025], [3.5, 10.5]),
					],
					0.036,
				),
			)
			m.add(
				lip,
				tube(
					[
						[-0.54, 0.13, 0],
						[-0.52, 0.13, 0.18],
						[-0.42, 0.14, 0.32],
						[0.14, 0.2, 0.4],
					],
					0.032,
				),
			)
			for (const [i, x] of [-0.12, -0.21, -0.3].entries())
				m.add(
					C.white,
					block(
						[x, 0.34 + i * 0.015, 0.305 - i * 0.008],
						[0.034, 0.07, 0.04],
						0.018,
					),
					0,
				)
			m.add(
				C.white,
				tube(
					[
						[-0.44, 0.5, 0.22],
						[-0.5, 0.36, 0.24],
						[-0.45, 0.2, 0.24],
					],
					0.07,
					0.02,
				),
				0,
			)
			for (const z of [0.045, 0.13])
				m.add(C.white, block([-0.47, 0.42, z], [0.04, 0.07, 0.036], 0.018), 0)
			if (tongue) {
				m.add(C.red, block([-0.5, 0.2, 0], [0.14, 0.03, 0.09]), 0)
				m.add(
					C.red,
					tube(
						[
							[-0.62, 0.2, 0.04],
							[-0.65, 0.08, 0.06],
							[-0.62, -0.06, 0.1],
						],
						0.045,
						0.02,
					),
				)
			}
			// Eye under a brow that scrolls back, nostril scrolls in front.
			m.add(skin, ball([-0.17, 0.68, 0.34], [0.17, 0.14, 0.07]), 0.04)
			m.add(
				plumed ? trim : skin,
				tube(loop([-0.17, 0.66, 0.395], 0.1), 0.018),
				0.005,
			)
			m.add(C.white, ball([-0.17, 0.66, 0.37], [0.095, 0.06, 0.05]), 0)
			m.add(C.black, ball([-0.19, 0.66, 0.41], [0.03, 0.035, 0.02]), 0)
			m.add(
				plumed ? trim : skin,
				tube(
					[
						[-0.38, 0.78, 0.33],
						[-0.2, 0.84, 0.34],
						[-0.02, 0.8, 0.37],
						...spiral([0.05, 0.7, 0.4], [0.08, 0.02], [1.5, -4]),
					],
					0.034,
				),
				0.02,
			)
			m.add(
				skin,
				tube(spiral([-0.43, 0.78, 0.35], [0.1, 0.02], [-1.2, 7]), 0.028),
				0.015,
			)
			m.add(
				skin,
				tube(spiral([-0.55, 0.73, 0.13], [0.09, 0.02], [0, 8], 'x'), 0.026),
				0.015,
			)
			m.cut(C.black, ball([-0.43, 0.78, 0.37], [0.026, 0.026, 0.05]))
			if (plumed) {
				// Rows of short feathers, each with its quill.
				m.carve(
					slab(
						[
							[-0.02, 0],
							[-0.02, 1],
							[0.56, 1],
							[0.56, 0],
						],
						0.6,
					),
					(x, y, z) => {
						const row = (x + 0.02) / 0.115
						const across = (y + z) / 0.095 + (Math.floor(row) % 2) * 0.5
						const u = (across - Math.floor(across) - 0.5) * 2
						const v = row - Math.floor(row)
						return (
							(1 - v) * 0.018 +
							(v > 1 - u * u * 0.4 ? 0.01 : 0) +
							(Math.abs(u) < 0.14 ? 0.005 : 0)
						)
					},
				)
				// A woven mat, the sign of rule, over the eyes.
				m.add(trim, block([-0.2, 0.9, 0], [0.17, 0.035, 0.2], 0.02), 0)
				m.carve(block([-0.2, 0.93, 0], [0.18, 0.05, 0.21]), (x, _, z) =>
					Math.sin((x + z) * 60) * Math.sin((x - z) * 60) > 0 ? 0.014 : 0,
				)
			} else {
				for (const x of [0.22, 0.42]) {
					m.add(
						C.jade,
						ball([x, 0.79 - x * 0.12, 0.12], [0.085, 0.05, 0.085]),
						0,
					)
					m.cut(C.red, ball([x, 0.85 - x * 0.12, 0.12], [0.025, 0.05, 0.025]))
				}
				m.carve(
					slab(
						[
							[0.38, 0],
							[0.38, 0.9],
							[0.42, 0.9],
							[0.42, 0],
						],
						0.6,
					),
					() => 0.02,
				)
			}
		},
		{ ...(south && { south }) },
	)

const HOURGLASS = [
	[0.5, 0],
	[0.47, 0.12],
	[0.36, 0.4],
	[0.35, 0.56],
	[0.44, 0.84],
	[0.6, 1.14],
	[0.62, 1.24],
	[0.52, 1.25],
	[0.44, 1.12],
	[0, 1.08],
] as const

/** Masonry braziers: Tlaloc's mask on the north, the knotted bow on the south. */
const tlalocBrazier = sculpture(
	[-0.9, 0, -0.95],
	[0.65, 1.4, 0.95],
	'stucco',
	(m) => {
		m.add(C.blue, turned(HOURGLASS))
		m.paint(C.black, ball([0, 1.2, 0], [0.5, 0.12, 0.5]))
		m.paint(C.red, block([0, 0.16, 0], [0.6, 0.05, 0.6]))
		m.add(C.ochre, ball([-0.4, 0.36, 0], [0.08, 0.1, 0.1]))
		m.cut(C.red, ball([-0.48, 0.36, 0], [0.05, 0.035, 0.035]))
		// Goggles, twisted nose, moustache and long fangs.
		m.add(C.blue, block([-0.45, 0.86, 0], [0.12, 0.26, 0.38], 0.08), 0.06)
		m.add(C.white, ball([-0.56, 0.93, 0.17], [0.05, 0.08, 0.08]), 0)
		m.add(C.black, ball([-0.6, 0.93, 0.17], [0.03, 0.035, 0.035]), 0)
		m.add(C.blue, tube(loop([-0.59, 0.93, 0.17], 0.115, 'x'), 0.035), 0.01)
		m.add(
			C.blue,
			tube(
				[
					[-0.6, 1.06, 0],
					[-0.66, 0.92, 0],
					[-0.64, 0.8, 0],
				],
				0.04,
				0.06,
			),
			0.01,
		)
		m.add(
			C.blue,
			tube(
				[
					[-0.6, 0.76, 0],
					[-0.6, 0.76, 0.16],
					...spiral([-0.57, 0.7, 0.24], [0.08, 0.02], [1.8, -3.5], 'x'),
				],
				0.04,
			),
			0.01,
		)
		m.paint(C.red, block([-0.55, 0.68, 0], [0.1, 0.05, 0.16]))
		for (const z of [0.05, 0.14])
			m.add(
				C.ochre,
				tube(
					[
						[-0.58, 0.7, z],
						[-0.57, 0.55, z * 1.2],
						[-0.5, 0.44, z * 1.4],
					],
					0.034,
					0.012,
				),
				0,
			)
		// Ear discs with pendants, and a headdress of folded paper.
		m.add(C.blue, block([-0.4, 0.9, 0.5], [0.07, 0.17, 0.12], 0.03), 0.01)
		m.add(C.jade, tube(loop([-0.48, 0.95, 0.52], 0.06, 'x'), 0.025), 0)
		m.add(C.ochre, block([-0.44, 0.7, 0.55], [0.03, 0.09, 0.04], 0.015), 0)
		for (let i = 0; i < 4; i++)
			m.add(
				i % 2 ? C.white : C.red,
				block([-0.46, 1.2, i * 0.2], [0.08, 0.13, 0.09], 0.03),
				0,
			)
		m.add(C.blue, ball([-0.44, 1.2, 0.8], [0.07, 0.09, 0.09]), 0)
	},
)

const bowBrazier = sculpture(
	[-0.75, 0, -0.75],
	[0.7, 1.35, 0.75],
	'stucco',
	(m) => {
		m.add(C.ochre, turned(HOURGLASS))
		m.paint(C.black, ball([0, 1.2, 0], [0.5, 0.12, 0.5]))
		// Studs like the thorns of a ceiba.
		for (let i = 0; i < 9; i++)
			for (const [y, r] of [
				[0.22, 0.43],
				[0.92, 0.48],
				[1.1, 0.57],
			] as const) {
				const a = ((i + (y > 1 ? 0.5 : 0)) / 9) * Math.PI
				m.add(
					C.ochre,
					ball([Math.cos(a) * r, y, Math.sin(a) * r], [0.055, 0.055, 0.055]),
					0.02,
				)
			}
		m.add(
			C.red,
			turned([
				[0.39, 0.42],
				[0.41, 0.46],
				[0.41, 0.58],
				[0.39, 0.62],
				[0, 0.62],
			]),
			0,
		)
		m.add(C.red, block([-0.42, 0.52, 0], [0.09, 0.1, 0.1], 0.04), 0.02)
		m.add(
			C.red,
			front(
				[
					[0.04, 0.5],
					[0.4, 0.68],
					[0.44, 0.62],
					[0.44, 0.42],
					[0.4, 0.36],
				],
				-0.42,
				0.06,
				0.03,
			),
			0.01,
		)
		m.add(
			C.red,
			front(
				[
					[0.02, 0.5],
					[0.12, 0.5],
					[0.3, 0.06],
					[0.05, 0.02],
				],
				-0.45,
				0.045,
				0.02,
			),
			0.01,
		)
		m.carve(
			front(
				[
					[0, 0],
					[0.5, 0],
					[0.5, 0.8],
					[0, 0.8],
				],
				-0.5,
				0.12,
			),
			(_, y, z) => Math.max(0, Math.sin(Math.atan2(y - 0.52, z) * 22)) * 0.012,
		)
	},
)

/** Tlaloc's reclining messenger, knees up, bowl on his belly, face to the west. */
const chacmool = sculpture(
	[-0.45, 0, -0.75],
	[0.45, 1.05, 0.75],
	'carved',
	(m) => {
		m.add(C.basalt, block([0, 0.05, 0], [0.32, 0.05, 0.68]))
		m.add(C.red, ball([0, 0.34, -0.02], [0.24, 0.17, 0.32]), 0)
		m.add(C.red, ball([0, 0.48, -0.34], [0.29, 0.26, 0.2]), 0.12)
		m.add(C.white, ball([0, 0.26, 0.24], [0.26, 0.17, 0.17]), 0.05)
		m.paint(C.red, block([0, 0.3, 0.2], [0.05, 0.3, 0.3]))
		for (const s of [-1, 1]) {
			m.add(
				C.red,
				tube(
					[
						[s * 0.17, 0.24, 0.22],
						[s * 0.19, 0.6, 0.45],
					],
					0.11,
					0.095,
				),
				0.04,
			)
			m.add(
				C.red,
				tube(
					[
						[s * 0.19, 0.58, 0.47],
						[s * 0.18, 0.16, 0.58],
					],
					0.092,
					0.07,
				),
				0.02,
			)
			m.add(
				C.white,
				tube(
					[
						[s * 0.18, 0.13, 0.54],
						[s * 0.18, 0.12, 0.68],
					],
					0.065,
				),
				0.01,
			)

			m.paint(C.blue, block([s * 0.18, 0.29, 0.56], [0.12, 0.035, 0.12]))
			m.paint(C.ochre, block([s * 0.19, 0.6, 0.49], [0.12, 0.03, 0.14]))
			// Upper arm down to the elbow, forearm to the bowl.
			m.add(
				C.red,
				tube(
					[
						[s * 0.29, 0.56, -0.34],
						[s * 0.33, 0.22, -0.28],
					],
					0.085,
					0.07,
				),
				0.03,
			)
			m.add(
				C.red,
				tube(
					[
						[s * 0.33, 0.22, -0.26],
						[s * 0.2, 0.55, -0.02],
					],
					0.068,
					0.055,
				),
				0.02,
			)
			m.add(C.red, ball([s * 0.17, 0.57, 0], [0.06, 0.05, 0.085]), 0.01)
			m.paint(C.blue, block([s * 0.25, 0.43, -0.12], [0.09, 0.03, 0.09]))
			m.add(C.ochre, ball([s * 0.34, 0.2, -0.27], [0.05, 0.05, 0.05]), 0)
		}
		m.add(C.white, block([0, 0.55, 0.02], [0.17, 0.07, 0.17], 0.05), 0)
		m.cut(C.red, ball([0, 0.65, 0.02], [0.12, 0.08, 0.12]))
		// The head, turned over his right shoulder.
		m.add(
			C.red,
			tube(
				[
					[0, 0.6, -0.42],
					[0, 0.72, -0.45],
				],
				0.1,
			),
			0.05,
		)
		m.add(C.red, ball([-0.02, 0.82, -0.46], [0.17, 0.17, 0.145]), 0.03)
		m.add(C.black, block([0.05, 0.8, -0.46], [0.13, 0.17, 0.175], 0.05), 0)
		m.add(C.white, block([-0.01, 0.95, -0.46], [0.17, 0.05, 0.18], 0.03), 0)
		m.add(C.blue, block([-0.03, 1, -0.46], [0.14, 0.03, 0.15], 0.02), 0)
		m.add(C.red, ball([-0.19, 0.8, -0.46], [0.035, 0.05, 0.03]), 0.02)
		m.paint(C.black, block([-0.16, 0.75, -0.46], [0.1, 0.045, 0.2]))
		for (const s of [-1, 1]) {
			m.add(
				C.white,
				ball([-0.17, 0.855, -0.46 + s * 0.065], [0.03, 0.022, 0.035]),
				0,
			)
			m.add(
				C.black,
				ball([-0.193, 0.855, -0.46 + s * 0.065], [0.014, 0.015, 0.015]),
				0,
			)
			m.add(
				C.white,
				block([-0.03, 0.78, -0.46 + s * 0.19], [0.06, 0.09, 0.03], 0.015),
				0,
			)
			m.paint(
				C.blue,
				block([-0.03, 0.78, -0.46 + s * 0.21], [0.03, 0.04, 0.03]),
			)
		}
		m.add(
			C.red,
			tube(
				[
					[-0.18, 0.74, -0.5],
					[-0.18, 0.74, -0.42],
				],
				0.02,
			),
			0,
		)
	},
	{ mirrored: false },
)

/** Coatlicue, 2.5 m: two serpents for a head, a skirt of woven serpents. */
const coatlicue = sculpture(
	[-0.72, 0, -0.85],
	[0.62, 2.62, 0.85],
	'carved',
	(m) => {
		const S = C.andesite
		m.add(
			S,
			front(
				[
					[0, 0],
					[0.5, 0],
					[0.56, 0.5],
					[0.6, 1.25],
					[0.62, 1.75],
					[0.5, 2.02],
					[0, 2.05],
				],
				0.05,
				0.36,
				0.1,
			),
		)
		// Skirt: bodies of serpents crossing like a mat.
		m.add(
			S,
			front(
				[
					[0, 0.5],
					[0.58, 0.5],
					[0.62, 1.2],
					[0, 1.2],
				],
				0.02,
				0.44,
				0.08,
			),
			0.02,
		)
		m.carve(
			front(
				[
					[0, 0.52],
					[0.7, 0.52],
					[0.7, 1.16],
					[0, 1.16],
				],
				0,
				0.55,
			),
			(x, y, z) => {
				const u = (z - x) * 15
				const v = y * 15
				const over = Math.sin(u) * Math.sin(v) > 0
				const strand = Math.abs(Math.sin(over ? (u + v) / 1 : (u - v) / 1))
				return (1 - strand) * 0.045
			},
		)
		// Belt: a serpent knotted in front, heads hanging, a skull at the buckle.
		m.add(
			S,
			front(
				[
					[0, 1.18],
					[0.63, 1.18],
					[0.63, 1.3],
					[0, 1.3],
				],
				0.02,
				0.46,
				0.05,
			),
			0.01,
		)
		m.add(C.bone, ball([-0.48, 1.24, 0], [0.13, 0.17, 0.16]), 0.01)
		m.cut(C.wine, ball([-0.6, 1.27, 0.065], [0.05, 0.045, 0.042]))
		m.cut(C.wine, ball([-0.61, 1.2, 0], [0.04, 0.03, 0.022]))
		m.add(C.bone, block([-0.55, 1.1, 0], [0.05, 0.05, 0.09], 0.02), 0.01)
		m.carve(block([-0.6, 1.12, 0], [0.06, 0.05, 0.09]), (_, y, z) =>
			Math.abs(y - 1.12) < 0.008 || Math.abs(Math.sin(z * 95)) < 0.25
				? 0.015
				: 0,
		)
		m.add(
			S,
			tube(
				[
					[-0.46, 1.06, 0.04],
					[-0.52, 0.86, 0.07],
					[-0.52, 0.62, 0.06],
					[-0.55, 0.46, 0.09],
				],
				0.055,
				0.065,
			),
			0.01,
		)
		// Necklace: open hands and hearts on a cord, over bare breasts.
		m.add(S, ball([-0.3, 1.5, 0.22], [0.16, 0.2, 0.15]), 0.06)
		m.add(
			S,
			tube(
				[
					[-0.36, 1.42, 0],
					[-0.42, 1.55, 0.2],
					[-0.36, 1.78, 0.4],
					[-0.2, 1.92, 0.5],
				],
				0.035,
			),
			0.01,
		)
		m.add(C.wine, ball([-0.47, 1.42, 0.1], [0.05, 0.09, 0.065]), 0.01)
		m.cut(S, ball([-0.52, 1.5, 0.1], [0.05, 0.02, 0.05]))
		for (const [y, z, a] of [
			[1.52, 0.27, -0.5],
			[1.74, 0.42, 0.3],
		] as const) {
			m.add(S, ball([-0.43, y, z], [0.04, 0.065, 0.06]), 0.01)
			for (const f of [-0.05, -0.017, 0.017, 0.05])
				m.add(
					S,
					tube(
						[
							[-0.44, y + 0.03, z + f],
							[-0.43, y + 0.14, z + f * 1.5 + a * 0.05],
						],
						0.017,
					),
					0.005,
				)
		}
		// Arms bent up at the sides, a serpent's head for each hand.
		m.add(
			S,
			tube(
				[
					[0, 1.84, 0.62],
					[-0.02, 1.42, 0.68],
				],
				0.15,
				0.13,
			),
			0.04,
		)
		m.add(
			S,
			tube(
				[
					[-0.04, 1.42, 0.68],
					[-0.4, 1.62, 0.64],
				],
				0.13,
				0.12,
			),
			0.03,
		)
		m.add(
			S,
			slab(
				[
					[-0.3, 1.5],
					[-0.3, 1.86],
					[-0.5, 1.92],
					[-0.68, 1.84],
					[-0.68, 1.74],
					[-0.46, 1.7],
					[-0.66, 1.62],
					[-0.66, 1.54],
				],
				0.11,
				{ z: 0.64 },
			),
			0.02,
		)
		m.add(
			C.bone,
			tube(
				[
					[-0.62, 1.75, 0.7],
					[-0.6, 1.64, 0.7],
				],
				0.026,
				0.01,
			),
			0,
		)
		m.add(
			C.bone,
			tube(
				[
					[-0.62, 1.75, 0.58],
					[-0.6, 1.64, 0.58],
				],
				0.026,
				0.01,
			),
			0,
		)
		m.add(S, ball([-0.48, 1.83, 0.74], [0.055, 0.045, 0.03]), 0)
		m.add(S, tube(loop([-0.48, 1.83, 0.755], 0.06), 0.014), 0)
		m.add(S, tube(loop([0.02, 1.42, 0.8], 0.09), 0.03), 0.01)
		m.add(S, ball([0.02, 1.42, 0.79], [0.05, 0.05, 0.04]), 0)
		// Two great serpents rise from the cut neck and meet as one face.
		m.add(
			S,
			front(
				[
					[0, 1.95],
					[0.36, 1.98],
					[0.46, 2.12],
					[0.46, 2.4],
					[0.34, 2.54],
					[0.12, 2.56],
					[0, 2.5],
				],
				-0.02,
				0.33,
				0.1,
			),
			0.03,
		)
		m.carve(
			front(
				[
					[-0.02, 2.3],
					[0.012, 2.3],
					[0.012, 2.7],
					[-0.02, 2.7],
				],
				0,
				0.5,
			),
			() => 0.03,
		)
		m.cut(
			C.wine,
			front(
				[
					[0, 2.06],
					[0.36, 2.1],
					[0.4, 2.17],
					[0.2, 2.22],
					[0, 2.26],
				],
				-0.36,
				0.09,
				0.02,
			),
		)
		m.add(
			S,
			tube(
				[
					[-0.34, 2.05, 0],
					[-0.33, 2.07, 0.3],
					[-0.3, 2.14, 0.42],
					[-0.33, 2.22, 0.34],
					[-0.36, 2.28, 0],
				],
				0.03,
			),
			0.01,
		)
		for (const [z, h] of [
			[0.07, 0.14],
			[0.18, 0.17],
			[0.28, 0.1],
		] as const)
			m.add(
				C.bone,
				tube(
					[
						[-0.36, 2.26, z],
						[-0.38, 2.26 - h, z + 0.01],
					],
					0.036,
					0.012,
				),
				0,
			)
		m.add(
			C.wine,
			tube(
				[
					[-0.36, 2.14, 0.025],
					[-0.42, 2, 0.03],
					[-0.42, 1.84, 0.06],
				],
				0.032,
				0.02,
			),
			0.005,
		)
		m.add(S, ball([-0.34, 2.38, 0.21], [0.07, 0.08, 0.1]), 0.01)
		m.add(S, tube(loop([-0.38, 2.38, 0.21], 0.1, 'x'), 0.022), 0.005)
		m.cut(C.black, ball([-0.42, 2.37, 0.21], [0.03, 0.03, 0.045]))
		m.carve(ball([0.1, 2.35, 0.2], [0.5, 0.3, 0.4]), (x, y, z) =>
			x < -0.24
				? 0
				: Math.max(
						0,
						Math.sin((x + y) * 48) * Math.sin((z - y + x) * 48) - 0.2,
					) * 0.022,
		)
		// Eagle's feet: great claws, with eyes on the instep.
		m.add(S, block([-0.28, 0.2, 0.3], [0.34, 0.22, 0.24], 0.1), 0.03)
		for (const z of [0.12, 0.25, 0.38, 0.5])
			m.add(
				S,
				tube(
					[
						[-0.42, 0.22, z],
						[-0.6, 0.17, z],
						[-0.64, 0.02, z],
					],
					0.066,
					0.035,
				),
				0.01,
			)
		m.add(S, tube(loop([-0.56, 0.32, 0.22], 0.05, 'x'), 0.018), 0.01)
		m.add(S, tube(loop([-0.56, 0.32, 0.4], 0.05, 'x'), 0.018), 0.01)
		m.carve(
			front(
				[
					[0.05, 0.36],
					[0.6, 0.36],
					[0.6, 0.5],
					[0.05, 0.5],
				],
				-0.2,
				0.4,
			),
			(_, __, z) => Math.max(0, Math.cos(z * 80)) * 0.03,
		)
		// Traces of the red that once covered her.
		for (const [at, size] of [
			[
				[-0.42, 0.98, 0.32],
				[0.2, 0.17, 0.16],
			],
			[
				[-0.44, 0.66, 0.16],
				[0.2, 0.12, 0.13],
			],
			[
				[0.4, 0.85, 0.2],
				[0.25, 0.25, 0.2],
			],
			[
				[-0.3, 1.94, 0.46],
				[0.2, 0.12, 0.14],
			],
			[
				[-0.1, 1.6, 0.8],
				[0.2, 0.16, 0.12],
			],
			[
				[-0.4, 2.44, 0.3],
				[0.2, 0.12, 0.14],
			],
			[
				[-0.5, 0.2, 0.32],
				[0.14, 0.12, 0.1],
			],
		] as const)
			m.paint('#a07468', patch(at, size))
	},
)

/** Clay warrior in an eagle's skin, life size, wings for arms. */
const eagleWarrior = sculpture(
	[-0.48, 0, -0.85],
	[0.3, 1.97, 0.85],
	'earth',
	(m) => {
		// Stucco feathers over the fired clay, which shows where they have fallen.
		const S = '#e6dcc6'
		m.add(
			S,
			tube(
				[
					[0, 0.06, 0.15],
					[0.01, 0.48, 0.15],
				],
				0.085,
				0.09,
			),
		)
		m.add(
			S,
			tube(
				[
					[0.01, 0.46, 0.15],
					[0, 0.86, 0.13],
				],
				0.105,
				0.14,
			),
			0.03,
		)
		m.add(
			S,
			tube(
				[
					[0.02, 0.05, 0.15],
					[-0.17, 0.04, 0.17],
				],
				0.06,
				0.05,
			),
			0.02,
		)
		m.add(S, ball([0, 0.92, 0], [0.16, 0.16, 0.24]), 0.05)
		m.add(S, ball([0, 1.2, 0], [0.16, 0.28, 0.25]), 0.08)
		m.add(S, ball([0, 1.33, 0.2], [0.12, 0.12, 0.12]), 0.06)
		// Talons at the knees.
		for (const z of [0.08, 0.15, 0.22])
			m.add(
				C.bone,
				tube(
					[
						[-0.08, 0.6, z],
						[-0.17, 0.55, z],
						[-0.17, 0.45, z],
					],
					0.034,
					0.012,
				),
				0.005,
			)
		// Feathered sleeves, falling open below the arms.
		m.add(
			S,
			tube(
				[
					[0, 1.34, 0.25],
					[-0.04, 1.12, 0.44],
					[-0.14, 0.98, 0.6],
				],
				0.085,
				0.06,
			),
			0.04,
		)
		m.add(
			S,
			front(
				[
					[0.2, 1.38],
					[0.36, 1.3],
					[0.66, 1],
					[0.72, 0.8],
					[0.52, 0.72],
					[0.34, 0.8],
					[0.2, 0.98],
				],
				0,
				0.045,
				0.03,
			),
			0.04,
		)
		m.carve(
			front(
				[
					[0.2, 1.3],
					[0.68, 0.95],
					[0.75, 0.7],
					[0.3, 0.7],
					[0.2, 0.9],
				],
				0,
				0.09,
			),
			(_, y, z) => {
				const row = (y + z * 0.75) / 0.12
				const u = Math.abs(((z * 13 + (Math.floor(row) % 2) * 0.5) % 1) - 0.5)
				return (row - Math.floor(row)) * 0.018 + (u > 0.42 ? 0.014 : 0)
			},
		)
		m.add(S, ball([-0.16, 0.96, 0.62], [0.06, 0.07, 0.05]), 0.02)
		// The man's face looks out of the open beak.
		m.add(
			S,
			tube(
				[
					[0, 1.4, 0],
					[0, 1.52, 0],
				],
				0.08,
			),
			0.03,
		)
		m.carve(ball([0, 1.15, 0], [0.4, 0.3, 0.24]), (_, y, z) => {
			const row = y / 0.075
			const u = Math.abs(((z * 14 + (Math.floor(row) % 2) * 0.5 + 9) % 1) - 0.5)
			return (row - Math.floor(row)) * 0.01 + (u > 0.42 ? 0.006 : 0)
		})
		m.add(S, ball([0.04, 1.65, 0], [0.21, 0.21, 0.2]), 0.02)
		m.cut(S, ball([-0.16, 1.58, 0], [0.13, 0.15, 0.125]))
		m.add(C.flesh, ball([-0.07, 1.57, 0], [0.115, 0.135, 0.1]), 0)
		m.add(
			C.flesh,
			tube(
				[
					[-0.17, 1.62, 0],
					[-0.205, 1.565, 0],
				],
				0.014,
				0.026,
			),
			0.015,
		)
		m.add(C.white, ball([-0.162, 1.615, 0.042], [0.018, 0.012, 0.024]), 0)
		m.add(C.black, ball([-0.176, 1.615, 0.042], [0.009, 0.01, 0.01]), 0)
		m.cut(C.wine, block([-0.185, 1.505, 0], [0.025, 0.01, 0.032], 0.005))
		m.add(
			C.flesh,
			tube(
				[
					[-0.168, 1.525, 0],
					[-0.165, 1.525, 0.03],
				],
				0.012,
			),
			0.005,
		)
		m.add(
			C.ochre,
			slab(
				[
					[0.05, 1.8],
					[-0.12, 1.85],
					[-0.3, 1.8],
					[-0.42, 1.66],
					[-0.41, 1.61],
					[-0.28, 1.7],
					[-0.04, 1.72],
				],
				0.14,
				{ round: 0.03, taper: 1.6 },
			),
			0.02,
		)
		m.add(
			C.ochre,
			slab(
				[
					[0.02, 1.44],
					[-0.24, 1.42],
					[-0.29, 1.45],
					[-0.02, 1.48],
				],
				0.08,
				{ round: 0.015 },
			),
			0.01,
		)
		m.add(C.white, ball([-0.06, 1.77, 0.155], [0.04, 0.036, 0.03]), 0)
		m.add(C.black, ball([-0.065, 1.77, 0.178], [0.018, 0.016, 0.014]), 0)
		m.carve(ball([0.1, 1.66, 0], [0.2, 0.26, 0.24]), (x, y) => {
			const v = (x - y * 0.6) * 14
			return (v - Math.floor(v)) * 0.012
		})
		m.add(S, ball([0.12, 1.88, 0], [0.13, 0.05, 0.05]), 0.04)
		for (const [at, size] of [
			[
				[-0.1, 0.3, 0.2],
				[0.14, 0.12, 0.1],
			],
			[
				[-0.02, 0.66, 0.26],
				[0.12, 0.12, 0.06],
			],
			[
				[-0.02, 1.3, 0.36],
				[0.14, 0.12, 0.09],
			],
			[
				[-0.02, 0.82, 0.58],
				[0.12, 0.1, 0.12],
			],
			[
				[0.14, 1.32, 0.1],
				[0.14, 0.16, 0.12],
			],
			[
				[-0.17, 0.05, 0.17],
				[0.08, 0.06, 0.07],
			],
		] as const)
			m.paint(C.clay, patch(at, size))
	},
)

/** Lord of the dead: ribs bare, liver hanging, clawed hands raised to strike. */
const mictlantecuhtli = sculpture(
	[-0.55, 0, -0.5],
	[0.25, 1.85, 0.5],
	'earth',
	(m) => {
		const S = C.bone
		m.add(
			S,
			tube(
				[
					[0, 0.06, 0.13],
					[0, 0.45, 0.13],
					[0, 0.85, 0.11],
				],
				0.06,
				0.085,
			),
		)
		m.add(S, ball([0, 0.46, 0.13], [0.08, 0.08, 0.08]), 0.02)
		m.add(
			S,
			tube(
				[
					[0, 0.05, 0.14],
					[-0.18, 0.04, 0.16],
				],
				0.055,
				0.045,
			),
			0.02,
		)
		m.add(C.white, block([0, 0.88, 0], [0.13, 0.1, 0.22], 0.05), 0.03)
		m.add(
			S,
			tube(
				[
					[0.03, 0.9, 0],
					[0.03, 1.45, 0],
				],
				0.06,
			),
			0.03,
		)
		for (let i = 0; i < 5; i++) {
			const y = 1.12 + i * 0.066
			const r = 0.19 + i * 0.012
			m.add(
				S,
				tube(
					[
						[0.08, y + 0.03, 0.03],
						[0.04, y + 0.02, r],
						[-0.08, y, r * 0.85],
						[-0.14, y - 0.02, 0.03],
					],
					0.021,
				),
				0.01,
			)
		}
		m.add(
			S,
			tube(
				[
					[0, 1.46, 0],
					[0, 1.44, 0.25],
				],
				0.05,
			),
			0.02,
		)
		m.add(C.wine, ball([-0.09, 1.02, 0.045], [0.05, 0.11, 0.055]), 0.015)
		m.add(
			C.wine,
			tube(
				[
					[-0.1, 0.96, 0],
					[-0.12, 0.84, 0],
				],
				0.035,
				0.02,
			),
			0.01,
		)
		// Arms thrown forward, claws out.
		m.add(
			S,
			tube(
				[
					[0, 1.43, 0.27],
					[0.02, 1.16, 0.34],
				],
				0.055,
				0.045,
			),
			0.02,
		)
		m.add(
			S,
			tube(
				[
					[0.02, 1.16, 0.34],
					[-0.28, 1.28, 0.32],
				],
				0.047,
				0.04,
			),
			0.01,
		)
		m.add(S, ball([-0.33, 1.31, 0.32], [0.06, 0.055, 0.06]), 0.02)
		for (const z of [0.27, 0.305, 0.34, 0.375])
			m.add(
				C.white,
				tube(
					[
						[-0.36, 1.34, z],
						[-0.44, 1.37, z],
						[-0.5, 1.3, z],
					],
					0.026,
					0.013,
				),
				0.005,
			)
		// Flayed skull, grinning, with holes where curly hair was set.
		m.add(
			S,
			tube(
				[
					[0, 1.45, 0],
					[0, 1.55, 0],
				],
				0.055,
			),
			0.02,
		)
		m.add(S, ball([0.02, 1.68, 0], [0.15, 0.145, 0.135]), 0.01)
		m.add(S, block([-0.09, 1.58, 0], [0.065, 0.07, 0.085], 0.04), 0.03)
		m.add(C.white, block([-0.15, 1.575, 0], [0.018, 0.035, 0.065], 0.01), 0)
		m.carve(block([-0.17, 1.575, 0], [0.03, 0.04, 0.07]), (_, y, z) =>
			Math.abs(y - 1.575) < 0.006 || Math.abs(Math.sin(z * 130)) < 0.3
				? 0.012
				: 0,
		)
		m.cut(C.black, ball([-0.155, 1.655, 0], [0.03, 0.028, 0.018]))
		m.add(C.white, ball([-0.115, 1.7, 0.055], [0.03, 0.032, 0.032]), 0)
		m.add(C.black, ball([-0.138, 1.7, 0.055], [0.013, 0.014, 0.014]), 0)
		m.add(
			C.ochre,
			tube(
				[
					[0, 1.64, 0.13],
					[-0.01, 1.6, 0.17],
					[-0.01, 1.52, 0.16],
				],
				0.028,
			),
			0.01,
		)
		m.carve(ball([0.05, 1.76, 0], [0.15, 0.1, 0.16]), (x, y, z) =>
			Math.sin(x * 100) * Math.sin(z * 100 + y * 40) > 0.6 ? 0.02 : 0,
		)
	},
)

/** Seated stone youth, one fist hollow for the pole of a banner. */
const bearer = sculpture([-0.5, 0, -0.42], [0.42, 1.3, 0.42], 'carved', (m) => {
	const S = C.flesh
	m.add(C.basalt, block([0, 0.08, 0], [0.38, 0.08, 0.36]))
	m.add(S, ball([0.12, 0.34, 0], [0.22, 0.18, 0.26]), 0.03)
	m.add(S, ball([0.12, 0.66, 0], [0.16, 0.26, 0.23]), 0.1)
	m.add(
		S,
		tube(
			[
				[0.02, 0.28, 0.16],
				[-0.24, 0.6, 0.17],
			],
			0.1,
			0.085,
		),
		0.03,
	)
	m.add(
		S,
		tube(
			[
				[-0.25, 0.58, 0.17],
				[-0.27, 0.22, 0.17],
			],
			0.08,
			0.06,
		),
		0.02,
	)
	m.add(C.ochre, block([-0.33, 0.2, 0.17], [0.12, 0.045, 0.065], 0.03), 0.01)
	m.add(
		S,
		tube(
			[
				[0.1, 0.82, 0.24],
				[0.02, 0.58, 0.3],
				[-0.24, 0.7, 0.13],
			],
			0.066,
			0.055,
		),
		0.02,
	)
	m.add(S, ball([-0.29, 0.72, 0.09], [0.07, 0.065, 0.06]), 0.02)
	m.cut(
		C.black,
		tube(
			[
				[-0.3, 0.6, 0],
				[-0.3, 0.9, 0],
			],
			0.04,
		),
	)
	m.paint(C.white, block([0.02, 0.32, 0], [0.4, 0.06, 0.09]))
	m.add(
		S,
		tube(
			[
				[0.1, 0.86, 0],
				[0.08, 0.98, 0],
			],
			0.075,
		),
		0.03,
	)
	m.add(S, ball([0.05, 1.06, 0], [0.145, 0.165, 0.135]), 0.01)
	m.add(C.black, block([0.12, 1.08, 0], [0.11, 0.17, 0.155], 0.06), 0)
	m.add(C.ochre, tube(loop([0.05, 1.08, 0.17], 0.05), 0.02), 0)
	m.add(
		S,
		tube(
			[
				[-0.09, 1.1, 0],
				[-0.12, 1.03, 0],
			],
			0.016,
			0.028,
		),
		0.02,
	)
	m.add(C.white, ball([-0.075, 1.09, 0.055], [0.025, 0.017, 0.028]), 0)
	m.add(C.black, ball([-0.096, 1.09, 0.055], [0.01, 0.012, 0.012]), 0)
	m.add(
		C.wine,
		tube(
			[
				[-0.095, 0.975, 0],
				[-0.085, 0.975, 0.04],
			],
			0.015,
		),
		0,
	)
})

const skull = sculpture(
	[-0.2, -0.02, -0.17],
	[0.2, 0.4, 0.17],
	'stucco',
	(m) => {
		m.add(C.white, ball([0.03, 0.25, 0], [0.16, 0.13, 0.14]))
		m.add(C.white, block([-0.08, 0.14, 0], [0.075, 0.09, 0.09], 0.04), 0.04)
		m.add(C.white, ball([-0.07, 0.19, 0.09], [0.06, 0.03, 0.04]), 0.02)
		m.add(C.white, block([-0.07, 0.045, 0], [0.085, 0.04, 0.085], 0.03), 0.01)
		m.cut(C.black, ball([-0.14, 0.23, 0.058], [0.055, 0.042, 0.04]))
		m.cut(C.black, ball([-0.16, 0.165, 0], [0.04, 0.032, 0.02]))
		m.carve(block([-0.15, 0.09, 0], [0.05, 0.035, 0.09]), (_, y, z) =>
			Math.abs(y - 0.088) < 0.008 || Math.abs(Math.sin(z * 100)) < 0.3
				? 0.02
				: 0,
		)
	},
)

/** Tlaloc's frogs, squatting, eyes ringed. */
const frog = sculpture([-0.55, 0, -0.45], [0.5, 0.75, 0.45], 'stucco', (m) => {
	m.add(C.blue, ball([0.12, 0.3, 0], [0.36, 0.26, 0.3]))
	m.add(C.blue, ball([-0.25, 0.42, 0], [0.25, 0.17, 0.27]), 0.1)
	m.cut(C.red, block([-0.42, 0.37, 0], [0.2, 0.012, 0.3], 0.005))
	m.add(C.blue, ball([-0.27, 0.58, 0.16], [0.1, 0.1, 0.1]), 0.03)
	m.add(C.white, ball([-0.3, 0.59, 0.21], [0.07, 0.07, 0.06]), 0)
	m.add(C.black, ball([-0.32, 0.6, 0.255], [0.03, 0.035, 0.025]), 0)
	m.add(
		C.blue,
		tube(
			[
				[0.25, 0.25, 0.26],
				[-0.08, 0.32, 0.36],
				[0.2, 0.08, 0.38],
			],
			0.1,
			0.07,
		),
		0.03,
	)
	m.add(
		C.blue,
		tube(
			[
				[-0.18, 0.3, 0.22],
				[-0.24, 0.06, 0.28],
			],
			0.07,
			0.05,
		),
		0.03,
	)
	for (const z of [0.2, 0.28, 0.36])
		m.add(
			C.blue,
			tube(
				[
					[-0.24, 0.05, 0.28],
					[-0.4, 0.03, z],
				],
				0.035,
				0.03,
			),
			0.01,
		)
	m.paint(C.white, ball([-0.1, 0.1, 0], [0.4, 0.16, 0.2]))
	for (const [x, z] of [
		[0.1, 0.08],
		[0.26, 0.14],
		[0.02, 0.2],
	] as const)
		m.add(C.jade, ball([x, 0.54 - x * 0.2, z], [0.04, 0.03, 0.04]), 0.01)
})

type Spot = readonly [number, number]
type Drawing = {
	/** Raised `up` metres above the ground of the relief. */
	shape: (color: string, outline: Spot[], up: number, soft?: number) => void
	limb: (color: string, points: Spot[], width: number, end?: number) => void
	line: (
		color: string,
		points: Spot[],
		width: number,
		end?: number,
		up?: number,
	) => void
	dot: (color: string, at: Spot, radius: number, up?: number) => void
	ring: (color: string, at: Spot, radius: number, width: number) => void
}

/**
 * A relief lying on the ground, drawn as one sees it from the west: `u` to the
 * right (south) and `v` down (west), in metres from its middle.
 */
function relief(
	m: Parameters<Parameters<typeof sculpture>[3]>[0],
	top: number,
): Drawing {
	/** Raised over whatever is already there, to a rounded edge. */
	const raise = (
		color: string,
		points: Spot[],
		r0: number,
		r1: number,
		up: number,
	) => {
		const stroke = tube(
			points.map(([u, v]) => [-v, top, u] as const),
			r0,
			r1,
		)
		const edge = Math.min(r0, 0.04)
		const over = (x: number, z: number) => stroke.d(x, top, z)
		m.carve(
			{ at: stroke.at, reach: stroke.reach + 0.2, d: (x, _, z) => over(x, z) },
			(x, _, z) => -up * Math.sqrt(Math.min(1, -over(x, z) / edge)),
			color,
		)
	}
	const height = (width: number) => Math.min(0.035, width * 0.7)
	return {
		shape: (color, outline, up, soft = 0.004) =>
			m.add(
				color,
				flat(
					outline.map(([u, v]) => [-v, u] as const),
					top + up,
					up + 0.03,
				),
				soft,
			),
		limb: (color, points, width, end = width) =>
			m.add(
				color,
				pressed(
					tube(
						points.map(([u, v]) => [-v, top, u] as const),
						width,
						end,
					),
					top,
					width / 0.075,
				),
				0.004,
			),
		line: (color, points, width, end = width, up = height(width)) =>
			raise(color, points, width, end, up),
		dot: (color, spot, radius, up = height(radius)) =>
			raise(color, [spot, spot], radius, radius, up),
		ring: (color, spot, radius, width) =>
			raise(
				color,
				Array.from({ length: 13 }, (_, i) => [
					spot[0] + Math.cos((i / 12) * Math.PI * 2) * radius,
					spot[1] + Math.sin((i / 12) * Math.PI * 2) * radius,
				]),
				width,
				width,
				height(width),
			),
	}
}

/** The fanged mask tied on every joint of an earth or moon goddess. */
function mask(
	{ dot, line, ring }: Drawing,
	[u, v]: Spot,
	r: number,
	turn: number,
) {
	const cos = Math.cos(turn)
	const sin = Math.sin(turn)
	const p = (a: number, b: number): Spot => [
		u + (a * cos - b * sin) * r,
		v + (a * sin + b * cos) * r,
	]
	dot(C.ochre, [u, v], r)
	ring(C.blue, p(-0.35, -0.3), r * 0.26, r * 0.09)
	dot(C.white, p(-0.35, -0.3), r * 0.2)
	line(C.red, [p(-0.7, 0.35), p(0.7, 0.35)], r * 0.17)
	for (const a of [-0.55, -0.2, 0.15, 0.5])
		line(C.white, [p(a, 0.35), p(a, 0.85)], r * 0.14, r * 0.05)
}

/** Coyolxauhqui, cut to pieces at the foot of the southern stair; 3.2 m. */
const coyolxauhqui = sculpture(
	[-1.66, 0, -1.6],
	[1.66, 0.5, 1.6],
	'carved',
	(m) => {
		m.add(
			C.wine,
			flat(
				Array.from({ length: 40 }, (_, i) => {
					const a = (i / 40) * Math.PI * 2
					const r = 1.56 + Math.sin(a * 3 + 1) * 0.025 + Math.sin(a * 5) * 0.02
					return [Math.cos(a) * r * 1.03, Math.sin(a) * r * 0.98] as const
				}),
				0.22,
				0.25,
				0.03,
			),
		)
		const draw = relief(m, 0.22)
		const { shape, limb, line, dot, ring } = draw
		// The plate is measured in parts of its width.
		const s = (u: number, v: number): Spot => [
			(u - 0.5) * 3.15,
			(v - 0.5) * 3.15,
		]
		const all = (...spots: [number, number][]) => spots.map(([u, v]) => s(u, v))
		/** Scalloped flesh at a cut, with the end of the bone. */
		const cut = (from: [number, number], to: [number, number]) => {
			const count = Math.round(
				Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.026,
			)
			line(C.red, all(from, to), 0.035)
			for (let i = 0; i <= count; i++)
				dot(
					C.ochre,
					s(
						from[0] + ((to[0] - from[0]) * i) / count,
						from[1] + ((to[1] - from[1]) * i) / count,
					),
					0.045,
				)
		}
		/** A two-headed serpent tied round a limb. */
		const knot = ([u, v]: [number, number], turn: number) => {
			const p = (a: number, b: number) =>
				s(
					u + (a * Math.cos(turn) - b * Math.sin(turn)) * 0.052,
					v + (a * Math.sin(turn) + b * Math.cos(turn)) * 0.052,
				)
			line(C.blue, [p(-1, -0.35), p(1, -0.35)], 0.045)
			line(C.blue, [p(-1, 0.35), p(1, 0.35)], 0.045)
			dot(C.blue, p(0, 0), 0.085)
			for (const a of [-1.25, 1.25]) {
				dot(C.blue, p(a, 0), 0.07)
				dot(C.white, p(a, 0), 0.03)
			}
		}
		// Torso, breasts and the folds of a belly that has borne children.
		shape(
			C.ochre,
			all(
				[0.4, 0.31],
				[0.56, 0.3],
				[0.65, 0.36],
				[0.66, 0.5],
				[0.63, 0.62],
				[0.61, 0.7],
				[0.46, 0.75],
				[0.41, 0.63],
				[0.38, 0.54],
				[0.31, 0.46],
				[0.33, 0.38],
			),
			0.055,
		)
		for (const [a, b] of [
			[
				[0.41, 0.315],
				[0.55, 0.3],
			],
			[
				[0.31, 0.46],
				[0.39, 0.34],
			],
			[
				[0.65, 0.36],
				[0.655, 0.47],
			],
			[
				[0.46, 0.745],
				[0.6, 0.69],
			],
		] as [[number, number], [number, number]][])
			cut(a, b)
		for (const [a, b] of [
			[
				[0.46, 0.39],
				[0.455, 0.5],
			],
			[
				[0.565, 0.37],
				[0.585, 0.475],
			],
		] as [[number, number], [number, number]][]) {
			limb(C.ochre, all(a, b), 0.1, 0.13)
			dot(C.blue, s(...b), 0.035)
		}
		for (const v of [0.545, 0.655])
			line(
				C.ochre,
				all([0.43, v + 0.01], [0.53, v + 0.02], [0.61, v - 0.01]),
				0.035,
			)
		// Belt: a rope of two serpents, knotted, with a skull on her back.
		for (const v of [0.578, 0.608]) {
			line(C.blue, all([0.385, v], [0.5, v + 0.012], [0.65, v - 0.01]), 0.05)
			for (let i = 0; i < 9; i++)
				ring(C.white, s(0.41 + i * 0.027, v + 0.007), 0.026, 0.009)
		}
		ring(C.blue, s(0.665, 0.555), 0.075, 0.035)
		ring(C.blue, s(0.675, 0.63), 0.07, 0.035)
		dot(C.blue, s(0.655, 0.593), 0.08)
		for (const u of [0.635, 0.675]) {
			line(C.red, all([u, 0.65], [u + 0.005, 0.72]), 0.045, 0.06)
			dot(C.white, s(u - 0.01, 0.715), 0.022)
		}
		shape(
			C.white,
			all(
				[0.3, 0.485],
				[0.37, 0.49],
				[0.405, 0.54],
				[0.4, 0.61],
				[0.35, 0.65],
				[0.27, 0.655],
				[0.235, 0.62],
				[0.27, 0.58],
				[0.235, 0.555],
				[0.255, 0.51],
			),
			0.07,
		)
		ring(C.blue, s(0.3, 0.54), 0.065, 0.022)
		dot(C.black, s(0.3, 0.54), 0.045)
		dot(C.red, s(0.375, 0.565), 0.05)
		line(C.wine, all([0.25, 0.612], [0.33, 0.605]), 0.018)
		for (let i = 0; i < 5; i++)
			line(
				C.black,
				all([0.255 + i * 0.018, 0.598], [0.256 + i * 0.018, 0.63]),
				0.006,
			)
		// Severed head, thrown back; feathers, and bells on her cheek.
		for (let i = 0; i < 8; i++) {
			const a = 2.5 + i * 0.2
			line(
				C.blue,
				all(
					[0.36 + Math.cos(a) * 0.07, 0.21 + Math.sin(a) * 0.06],
					[0.33 + Math.cos(a) * 0.17, 0.215 + Math.sin(a) * 0.125],
				),
				0.055,
				0.04,
			)
		}
		for (let i = 0; i < 4; i++)
			line(
				C.blue,
				all(
					[0.25 + i * 0.012, 0.26 + i * 0.018],
					[0.15 + i * 0.014, 0.33 + i * 0.02],
					[0.075 + i * 0.03, 0.4 + i * 0.012],
				),
				0.045,
				0.035,
			)
		for (let i = 0; i < 5; i++)
			line(
				C.ochre,
				all(
					[0.06 + i * 0.03, 0.4 + i * 0.012],
					[0.05 + i * 0.028, 0.435 + i * 0.012],
				),
				0.026,
			)
		shape(
			C.basalt,
			all(
				[0.3, 0.09],
				[0.36, 0.065],
				[0.42, 0.09],
				[0.43, 0.2],
				[0.45, 0.27],
				[0.4, 0.31],
				[0.33, 0.28],
				[0.3, 0.2],
			),
			0.05,
		)
		for (const [u, v] of [
			[0.325, 0.11],
			[0.365, 0.1],
			[0.34, 0.155],
			[0.35, 0.21],
			[0.36, 0.265],
			[0.4, 0.28],
		] as const)
			dot(C.white, s(u, v), 0.035)
		shape(
			C.ochre,
			all(
				[0.38, 0.11],
				[0.46, 0.075],
				[0.53, 0.085],
				[0.565, 0.125],
				[0.59, 0.145],
				[0.565, 0.165],
				[0.575, 0.195],
				[0.55, 0.23],
				[0.47, 0.255],
				[0.4, 0.23],
			),
			0.075,
		)
		line(C.blue, all([0.49, 0.125], [0.535, 0.13]), 0.026)
		dot(C.white, s(0.513, 0.135), 0.035)
		ring(C.ochre, s(0.578, 0.15), 0.035, 0.013)
		line(C.red, all([0.545, 0.187], [0.578, 0.186]), 0.02)
		line(C.white, all([0.55, 0.197], [0.572, 0.196]), 0.012)
		for (const [u, v] of [
			[0.44, 0.105],
			[0.47, 0.215],
		] as const) {
			dot(C.blue, s(u, v), 0.055)
			ring(C.ochre, s(u, v), 0.04, 0.012)
			line(
				C.blue,
				all([u + 0.018, v + 0.005], [u + 0.05, v + 0.01]),
				0.028,
				0.045,
			)
		}
		// Limbs flung round her like a wheel.
		limb(C.ochre, all([0.735, 0.355], [0.835, 0.27]), 0.135, 0.115)
		limb(C.ochre, all([0.835, 0.27], [0.73, 0.175], [0.67, 0.135]), 0.115, 0.08)
		cut([0.7, 0.32], [0.765, 0.395])
		dot(C.ochre, s(0.635, 0.115), 0.13)
		for (const [i, v] of [0.075, 0.1, 0.125, 0.15].entries())
			line(C.ochre, all([0.64, v], [0.598 + i * 0.004, v + 0.008]), 0.036, 0.03)
		line(C.red, all([0.7, 0.18], [0.735, 0.135]), 0.055)
		for (let i = 0; i < 4; i++)
			dot(C.blue, s(0.703 + i * 0.01, 0.176 - i * 0.012), 0.017)
		knot([0.775, 0.32], 0.85)
		mask(draw, s(0.855, 0.265), 0.15, 1)
		limb(C.ochre, all([0.27, 0.455], [0.16, 0.5]), 0.13, 0.115)
		limb(C.ochre, all([0.14, 0.52], [0.14, 0.63], [0.135, 0.7]), 0.11, 0.08)
		cut([0.265, 0.4], [0.295, 0.495])
		line(C.red, all([0.095, 0.635], [0.185, 0.635]), 0.055)
		for (let i = 0; i < 4; i++) dot(C.blue, s(0.107 + i * 0.022, 0.635), 0.017)
		dot(C.ochre, s(0.135, 0.71), 0.12)
		for (let i = 0; i < 4; i++)
			line(
				C.ochre,
				all([0.11 + i * 0.019, 0.72], [0.112 + i * 0.022, 0.768]),
				0.03,
				0.024,
			)
		knot([0.215, 0.475], 1.15)
		mask(draw, s(0.125, 0.52), 0.15, -0.5)
		limb(C.ochre, all([0.77, 0.5], [0.895, 0.575]), 0.17, 0.14)
		limb(C.red, all([0.87, 0.62], [0.78, 0.7], [0.735, 0.77]), 0.14, 0.09)
		cut([0.735, 0.55], [0.785, 0.455])
		for (const [u, v] of [
			[0.84, 0.645],
			[0.805, 0.675],
			[0.775, 0.71],
		] as const)
			line(C.white, all([u - 0.032, v - 0.028], [u + 0.032, v + 0.028]), 0.02)
		limb(C.ochre, all([0.735, 0.79], [0.78, 0.83], [0.81, 0.865]), 0.085, 0.06)
		line(C.white, all([0.715, 0.81], [0.785, 0.88]), 0.03)
		knot([0.835, 0.625], -0.8)
		mask(draw, s(0.915, 0.575), 0.155, 1.2)
		mask(draw, s(0.72, 0.755), 0.09, 0.6)
		limb(C.ochre, all([0.545, 0.79], [0.5, 0.895]), 0.17, 0.14)
		limb(C.red, all([0.45, 0.875], [0.35, 0.8], [0.27, 0.755]), 0.135, 0.09)
		cut([0.485, 0.775], [0.605, 0.79])
		for (const [u, v] of [
			[0.4, 0.835],
			[0.36, 0.807],
			[0.32, 0.78],
		] as const)
			line(C.white, all([u - 0.025, v + 0.034], [u + 0.025, v - 0.034]), 0.02)
		limb(
			C.ochre,
			all([0.255, 0.745], [0.215, 0.71], [0.185, 0.675]),
			0.085,
			0.06,
		)
		line(C.white, all([0.265, 0.715], [0.2, 0.665]), 0.03)
		knot([0.425, 0.855], 0.6)
		mask(draw, s(0.49, 0.925), 0.15, 2.4)
		mask(draw, s(0.275, 0.755), 0.09, 0.4)
		for (const [u, v, r] of [
			[0.7, 0.5, 0.055],
			[0.55, 0.755, 0.055],
			[0.225, 0.4, 0.05],
		] as const) {
			dot(C.white, s(u, v), r)
			dot(C.red, s(u, v), r * 0.5)
		}
	},
	{ mirrored: false },
)

/** Tlaltecuhtli, the earth herself, before the steps; 4.19 by 3.62 m. */
const tlaltecuhtli = sculpture(
	[-2.1, 0, -1.82],
	[2.1, 0.55, 1.82],
	'carved',
	(m) => {
		m.add(C.wine, block([0, 0.11, 0], [2.08, 0.11, 1.8], 0.04))
		const draw = relief(m, 0.22)
		const { shape, limb, line, dot, ring } = draw
		// Hair of the underworld, full of paper flags.
		for (let i = 0; i <= 13; i++) {
			const a = Math.PI + (i / 13) * Math.PI
			const p = (r: number, turn = 0): Spot => [
				Math.cos(a + turn) * r * 1.05,
				-0.72 + Math.sin(a + turn) * r,
			]
			line(C.wine, [p(0.5), p(0.78, 0.06), p(0.98), p(1.1, -0.08)], 0.085, 0.05)
			ring(C.wine, p(1.08, -0.03), 0.06, 0.03)
			if (i % 2) {
				line(C.white, [p(0.62), p(0.92)], 0.06, 0.075)
				line(C.red, [p(0.8, -0.07), p(0.8, 0.07)], 0.02)
				dot(C.basalt, p(0.72), 0.05)
			}
		}
		// Raised arms and spread legs, thick, ending in claws.
		for (const [elbow, wrist, claw, shoulder, turn] of [
			[[1.3, -0.62], [1.32, -1.28], -1, [0.55, -0.3], -0.6],
			[[1.28, 0.62], [1.3, 1.25], 1, [0.45, 0.75], 0.6],
		] as [Spot, Spot, number, Spot, number][]) {
			limb(C.ochre, [shoulder, elbow], 0.32, 0.27)
			limb(C.ochre, [elbow, wrist], 0.27, 0.2)
			for (let i = 0; i < 4; i++) {
				const u = wrist[0] - 0.29 + i * 0.19
				const v = wrist[1] + claw * 0.14
				line(
					C.ochre,
					[
						[u, v - claw * 0.12],
						[u, v + claw * 0.12],
					],
					0.1,
					0.09,
				)
				line(
					C.red,
					[
						[u, v + claw * 0.14],
						[u + 0.02, v + claw * 0.24],
					],
					0.085,
					0.075,
				)
				line(
					C.white,
					[
						[u + 0.02, v + claw * 0.25],
						[u + 0.045, v + claw * 0.42],
						[u + 0.1, v + claw * 0.52],
					],
					0.07,
					0.02,
				)
			}
			line(
				C.white,
				[
					[wrist[0] - 0.3, wrist[1]],
					[wrist[0] + 0.3, wrist[1]],
				],
				0.045,
			)
			line(
				C.red,
				[
					[wrist[0] - 0.29, wrist[1] - claw * 0.1],
					[wrist[0] + 0.29, wrist[1] - claw * 0.1],
				],
				0.04,
			)
			mask(draw, elbow, 0.33, turn)
			for (let i = 0; i < 3; i++) {
				const u = shoulder[0] + (elbow[0] - shoulder[0]) * (0.2 + i * 0.17)
				line(
					C.red,
					[
						[u, shoulder[1] - 0.06 + i * 0.02],
						[u + 0.05, shoulder[1] + 0.1],
					],
					0.014,
				)
			}
		}
		shape(
			C.ochre,
			[
				[-0.02, -0.4],
				[0.6, -0.42],
				[0.66, 0.1],
				[0.52, 0.5],
				[0.66, 0.92],
				[-0.02, 0.98],
			],
			0.06,
		)
		dot(C.ochre, [0.33, -0.14], 0.17)
		dot(C.red, [0.33, -0.08], 0.03)
		// Face: half-closed eyes, discs on the cheeks, blood drunk by the mouth.
		shape(
			C.ochre,
			[
				[-0.02, -1.22],
				[0.42, -1.2],
				[0.48, -0.95],
				[0.46, -0.6],
				[0.34, -0.45],
				[-0.02, -0.42],
			],
			0.1,
		)
		line(
			C.black,
			[
				[0.08, -1.21],
				[0.42, -1.18],
			],
			0.035,
		)
		line(
			C.white,
			[
				[0.12, -0.99],
				[0.31, -1],
			],
			0.05,
		)
		dot(C.black, [0.215, -0.985], 0.035)
		line(
			C.ochre,
			[
				[0.09, -1.07],
				[0.22, -1.1],
				[0.35, -1.06],
			],
			0.035,
		)
		line(
			C.ochre,
			[
				[0, -1.05],
				[0, -0.83],
				[0.05, -0.8],
			],
			0.06,
			0.05,
		)
		dot(C.red, [0.33, -0.77], 0.09)
		ring(C.blue, [0.33, -0.77], 0.09, 0.02)
		line(
			C.red,
			[
				[0, -0.7],
				[0.18, -0.7],
				[0.24, -0.63],
				[0.16, -0.55],
				[0, -0.55],
			],
			0.045,
		)
		for (const u of [0.035, 0.1, 0.165])
			line(
				C.white,
				[
					[u, -0.67],
					[u, -0.63],
				],
				0.028,
			)
		dot(C.blue, [0.62, -0.85], 0.15)
		dot(C.red, [0.62, -0.85], 0.07)
		line(
			C.blue,
			[
				[0.62, -0.7],
				[0.62, -0.55],
			],
			0.06,
			0.09,
		)
		for (const u of [0.56, 0.62, 0.68])
			line(
				C.white,
				[
					[u, -0.53],
					[u, -0.45],
				],
				0.024,
			)
		line(
			C.red,
			[
				[0, -0.5],
				[0.03, -0.2],
				[0, 0.02],
			],
			0.085,
			0.07,
		)
		for (let i = 0; i < 5; i++)
			line(
				C.red,
				[
					[0.04, -0.46 + i * 0.09],
					[0.13, -0.42 + i * 0.09],
				],
				0.035,
				0.012,
			)
		m.cut(C.wine, ball([-0.2, 0.3, 0], [0.16, 0.12, 0.16]))
		ring(C.red, [0, 0.2], 0.17, 0.03)
		// Skirt of skulls and crossed bones, with a woven hem.
		shape(
			C.black,
			[
				[-0.02, 0.5],
				[0.6, 0.48],
				[0.74, 0.98],
				[-0.02, 1.02],
			],
			0.085,
		)
		line(
			C.blue,
			[
				[0, 0.5],
				[0.6, 0.48],
			],
			0.045,
		)
		line(
			C.ochre,
			[
				[0, 0.58],
				[0.61, 0.56],
			],
			0.03,
		)
		for (const [u, v] of [
			[0, 0.76],
			[0.46, 0.76],
		] as const) {
			dot(C.white, [u, v], 0.105)
			dot(C.black, [u + 0.045, v - 0.01], 0.028)
			dot(C.black, [u - 0.045, v - 0.01], 0.028)
			line(
				C.white,
				[
					[u - 0.05, v + 0.1],
					[u + 0.05, v + 0.1],
				],
				0.035,
			)
		}
		line(
			C.white,
			[
				[0.14, 0.66],
				[0.32, 0.88],
			],
			0.028,
		)
		line(
			C.white,
			[
				[0.32, 0.66],
				[0.14, 0.88],
			],
			0.028,
		)
		line(
			C.red,
			[
				[0, 1.05],
				[0.74, 1.01],
			],
			0.05,
		)
		for (let i = 0; i < 9; i++)
			line(
				C.white,
				[
					[0.03 + i * 0.085, 1.1],
					[0.035 + i * 0.088, 1.26],
				],
				0.032,
			)
		line(
			C.wine,
			[
				[0, 1.3],
				[0, 1.5],
			],
			0.09,
			0.05,
		)
	},
)

/** Days of the count: strokes in hundredths of a metre, across and outward. */
type Stroke = [color: keyof typeof DYE, width: number, ...points: Spot[]]
const DAYS: Stroke[][] = [
	// Crocodile, wind, house, lizard, serpent.
	[
		['ochre', 1.8, [-5, 1], [4, 1], [5, 4]],
		['white', 1, [-3, -3], [-3, -3]],
		['white', 1, [0, -3], [0, -3]],
		['white', 1, [3, -3], [3, -3]],
	],
	[
		['red', 1.7, [-4, 4], [1, 4], [5, 0], [2, -4]],
		['blue', 1.9, [-3, -1], [-3, -1]],
	],
	[
		['ochre', 1.6, [-5, 4], [5, 4]],
		['white', 1.4, [-4, 1], [-4, -5], [4, -5]],
	],
	[
		['blue', 1.7, [-4, -5], [1, 0], [4, 5]],
		['blue', 1, [-5, 1], [-1, -2]],
		['blue', 1, [1, 1], [5, -2]],
	],
	[
		['ochre', 1.4, [-5, -4], [0, -5], [3, -2], [-2, 1], [0, 4]],
		['red', 1.8, [3, 4], [3, 4]],
	],
	// Death, deer, rabbit, water, dog.
	[
		['white', 4, [0, 1], [0, 1]],
		['white', 1.6, [-2, -4], [2, -4]],
		['black', 1.2, [-1.7, 1], [-1.7, 1]],
		['black', 1.2, [1.7, 1], [1.7, 1]],
	],
	[
		['ochre', 2.4, [1, -4], [-1, -1]],
		['white', 1, [-1, 1], [-4, 5]],
		['white', 1, [0, 1], [3, 5]],
	],
	[
		['white', 2.6, [-1, -3], [0, -2]],
		['white', 1.2, [0, 0], [-1, 6]],
		['white', 1.2, [2, 0], [4, 5]],
	],
	[
		['blue', 1.8, [-5, 2], [-2, 4], [1, 1], [5, 3]],
		['blue', 1.8, [-5, -3], [-2, -1], [1, -4], [5, -2]],
	],
	[
		['white', 2.8, [-2, -1], [1, 0]],
		['black', 1.6, [3, 2], [5, -2]],
		['black', 0.9, [-2, 0], [-2, 0]],
	],
	// Monkey, grass, reed, jaguar, eagle.
	[
		['red', 2.4, [-2, 2], [-2, 2]],
		['black', 1.2, [1, -1], [4, 0], [4, -4], [0, -5], [-3, -3]],
	],
	[
		['jade', 1.1, [-1, -2], [-5, 5]],
		['jade', 1.1, [0, -2], [0, 6]],
		['jade', 1.1, [1, -2], [5, 5]],
		['white', 1.6, [-3, -4], [3, -4]],
	],
	[
		['blue', 1.7, [0, -6], [0, 6]],
		['white', 1.2, [-2, -3], [-5, 3]],
		['white', 1.2, [2, -3], [5, 3]],
	],
	[
		['ochre', 4.4, [0, 0], [0, 0]],
		['black', 0.9, [-2, 2], [-2, 2]],
		['black', 0.9, [2, 1], [2, 1]],
		['black', 0.9, [-1, -2], [-1, -2]],
	],
	[
		['white', 2.8, [1, 1], [1, 1]],
		['ochre', 1.4, [-2, 1], [-5, 0], [-5, -3]],
		['black', 1.3, [3, 4], [5, 0], [4, -4]],
	],
	// Vulture, movement, flint, rain, flower.
	[
		['red', 2.6, [0, 2], [0, 2]],
		['ochre', 1.1, [-2, 2], [-5, 1]],
		['white', 1.4, [-4, -3], [0, -4], [4, -3]],
	],
	[
		['blue', 1.5, [-5, -5], [5, 5]],
		['red', 1.5, [-5, 5], [5, -5]],
		['white', 1.5, [0, 0], [0, 0]],
	],
	[
		['white', 2.8, [0, 0], [0, 4]],
		['red', 2.4, [0, -2], [0, -4]],
	],
	[
		['blue', 1.3, [-3, 1], [0, 4], [3, 1], [0, -1], [-3, 1]],
		['white', 1, [-2, -3], [-2, -5]],
		['white', 1, [2, -3], [2, -5]],
	],
	[
		['red', 1.9, [-3, 3], [-3, 3]],
		['red', 1.9, [3, 3], [3, 3]],
		['red', 1.9, [0, -3], [0, -3]],
		['ochre', 1.6, [0, 1], [0, 1]],
	],
]

/** The Sun Stone, laid flat as an altar: 3.6 m across its rays. */
const sunStone = sculpture(
	[-1.86, 0, -1.86],
	[1.86, 1, 1.86],
	'carved',
	(m) => {
		// Only red and ochre were found on it; the rest is thought to have been there.
		const C = { ...DYE, ochre: '#a8956c', red: '#77483f', blue: '#5c828c' }
		m.add(
			C.basalt,
			turned([
				[1.84, 0],
				[1.84, 0.62],
				[1.8, 0.64],
			]),
			0,
		)
		m.add(
			C.red,
			turned([
				[1.74, 0.6],
				[1.74, 0.74],
				[1.72, 0.76],
			]),
			0,
		)
		const draw = relief(m, 0.76)
		// The days all differ, so only the rest is drawn on both sides.
		const flip = ([u, v]: Spot): Spot => [-u, v]
		const shape: Drawing['shape'] = (color, outline, ...rest) => {
			draw.shape(color, outline, ...rest)
			draw.shape(color, outline.map(flip), ...rest)
		}
		const line: Drawing['line'] = (color, points, ...rest) => {
			const middle = points[0]![0] === 0
			const other = points.map(flip)
			if (!middle) draw.line(color, points, ...rest)
			if (points.every(([u]) => u === 0)) draw.line(color, points, ...rest)
			else
				draw.line(
					color,
					middle ? [...other.reverse(), ...points.slice(1)] : other,
					...rest,
				)
		}
		const dot: Drawing['dot'] = (color, at, ...rest) => {
			draw.dot(color, at, ...rest)
			if (at[0] !== 0) draw.dot(color, flip(at), ...rest)
		}
		const band = (color: string, r0: number, r1: number, up: number) => {
			m.add(
				color,
				hoop((r0 + r1) / 2, 0.76 - (r1 - r0) / 2 + up, (r1 - r0) / 2),
				0,
			)
		}
		// Two fire serpents make the rim; between them, the date Thirteen Reed.
		m.add(
			C.ochre,
			around(20, block([1.6, 0.77, 0.06], [0.1, 0.045, 0.17], 0.02)),
			0,
		)
		m.add(C.red, around(20, ball([1.6, 0.81, 0.06], [0.055, 0.03, 0.09])), 0)
		{
			const u = 0.2
			shape(
				C.ochre,
				[
					[u, 1.36],
					[u + 0.36, 1.32],
					[u + 0.42, 1.5],
					[u + 0.2, 1.7],
					[u, 1.72],
				],
				0.09,
			)
			dot(C.white, [u + 0.2, 1.46], 0.05)
			line(
				C.white,
				[
					[u + 0.05, 1.6],
					[u + 0.18, 1.58],
				],
				0.022,
			)
			line(
				C.red,
				[
					[u + 0.34, 1.34],
					[u + 0.46, 1.25],
					[u + 0.42, 1.14],
				],
				0.05,
				0.02,
			)
		}
		shape(
			C.ochre,
			[
				[-0.01, -1.72],
				[0.13, -1.72],
				[0.13, -1.48],
				[-0.01, -1.48],
			],
			0.09,
		)
		dot(C.red, [0.05, -1.6], 0.05)
		band(C.red, 1.28, 1.36, 0.045)
		// Feathers, jade and blood; then five dots to a square for the days.
		m.add(
			C.ochre,
			around(56, block([1.2, 0.78, 0.03], [0.055, 0.03, 0.045], 0.015)),
			0,
		)
		m.add(
			C.ochre,
			around(40, block([1.02, 0.78, 0.03], [0.075, 0.03, 0.065], 0.012)),
			0,
		)
		m.add(C.blue, around(40, ball([1.02, 0.81, 0.03], [0.04, 0.02, 0.035])), 0)
		band(C.red, 0.9, 0.94, 0.045)
		// Eight great rays and eight lesser ones between them.
		const ray = (r0: number, r1: number, w: number): Spot[] => [
			[r1, 0],
			[r0, w],
			[r0, w * 0.55],
			[r0 + (r1 - r0) * 0.45, 0],
			[r0, -w * 0.55],
			[r0, -w],
		]
		m.add(C.red, around(8, flat(ray(0.92, 1.36, 0.17), 0.85, 0.11)), 0)
		m.add(
			C.ochre,
			around(
				8,
				flat(
					ray(1.1, 1.36, 0.1).map(([x, z]) => [
						x * Math.cos(Math.PI / 8) - z * Math.sin(Math.PI / 8),
						x * Math.sin(Math.PI / 8) + z * Math.cos(Math.PI / 8),
					]),
					0.835,
					0.1,
				),
			),
			0,
		)
		// Twenty day signs in their frames.
		m.add(
			C.ochre,
			around(20, block([0.77, 0.78, 0.121], [0.105, 0.035, 0.1], 0.015)),
			0,
		)
		m.cut(
			'#5a534d',
			around(20, block([0.77, 0.82, 0.121], [0.082, 0.022, 0.08], 0.01)),
			0,
		)
		// In their order against the clock, each with its top to the rim.
		for (const [i, strokes] of DAYS.entries()) {
			const a = (-(i + 0.5) / 20) * Math.PI * 2
			for (const [color, width, ...points] of strokes)
				draw.line(
					C[color],
					points.map(([p, q]) => {
						const r = 0.77 + q / 100
						return [
							Math.sin(a) * r + (Math.cos(a) * p) / 100,
							-Math.cos(a) * r + (Math.sin(a) * p) / 100,
						]
					}),
					width / 100,
				)
		}
		band(C.red, 0.625, 0.655, 0.045)
		// Four Movement: the squares of the four suns that died, and two claws.
		for (const v of [-0.33, 0.33]) {
			shape(
				C.ochre,
				[
					[0.17, v - 0.15],
					[0.47, v - 0.15],
					[0.47, v + 0.15],
					[0.17, v + 0.15],
				],
				0.05,
			)
			for (const u of [-0.32, 0.32])
				m.cut(C.red, block([-v, 0.83, u], [0.115, 0.045, 0.115], 0.01))
			dot(C.blue, [0.32, v], 0.085)
			dot(C.white, [0.35, v - 0.02], 0.03)
			line(
				C.ochre,
				[
					[0.26, v + 0.06],
					[0.37, v + 0.07],
				],
				0.025,
			)
		}
		dot(C.ochre, [0.48, 0], 0.13)
		dot(C.blue, [0.44, -0.04], 0.04)
		for (const v of [-0.08, 0, 0.08])
			line(
				C.white,
				[
					[0.5, v],
					[0.59, v * 1.3],
				],
				0.03,
				0.015,
			)
		// The face, tongue out: a knife of flint.
		dot(C.ochre, [0, 0], 0.27)
		draw.ring(C.red, [0, 0], 0.27, 0.03)
		line(
			C.red,
			[
				[0, -0.21],
				[0.13, -0.18],
				[0.21, -0.1],
			],
			0.035,
		)
		dot(C.white, [0.1, -0.06], 0.045)
		dot(C.black, [0.1, -0.06], 0.02)
		line(
			C.ochre,
			[
				[0, -0.1],
				[0, 0.02],
			],
			0.03,
			0.045,
		)
		m.add(C.ochre, ball([0.03, 0.86, 0], [0.09, 0.045, 0.035]), 0.01)
		line(
			C.red,
			[
				[0, 0.09],
				[0.11, 0.08],
			],
			0.03,
		)
		m.add(C.white, ball([-0.12, 0.86, 0], [0.09, 0.035, 0.035]), 0)
	},
	{ mirrored: false },
)

/** Drum of the victories of Tizoc; captives held by the hair round its side. */
const warStone = sculpture(
	[-1.38, 0, -1.38],
	[1.38, 1.05, 1.38],
	'carved',
	(m) => {
		const S = C.basalt
		m.add(
			S,
			turned([
				[1.26, 0],
				[1.26, 0.9],
				[1.24, 0.93],
			]),
		)
		m.add(S, around(48, ball([1.26, 0.86, 0], [0.045, 0.035, 0.055])), 0)
		m.add(S, around(36, block([1.26, 0.05, 0], [0.04, 0.05, 0.075], 0.015)), 0)
		const n = 15
		const on = (z: number, y: number): Point => [
			Math.sqrt(1.265 ** 2 - z * z),
			y,
			z,
		]
		const strokes: [string, Point[], number, number][] = [
			[C.ochre, [on(0.1, 0.5), on(0.11, 0.36)], 0.055, 0.05],
			[C.ochre, [on(0.11, 0.34), on(0.17, 0.24), on(0.16, 0.13)], 0.036, 0.028],
			[C.ochre, [on(0.1, 0.34), on(0.05, 0.23), on(0.06, 0.13)], 0.036, 0.028],
			[C.ochre, [on(0.09, 0.5), on(0, 0.54), on(-0.06, 0.6)], 0.028, 0.022],
			[C.red, [on(0.12, 0.62), on(0.12, 0.63)], 0.055, 0.055],
			[C.blue, [on(0.13, 0.68), on(0.19, 0.76), on(0.24, 0.72)], 0.032, 0.02],
			[C.blue, [on(0.1, 0.7), on(0.12, 0.79)], 0.028, 0.018],
			[C.white, [on(0.2, 0.5), on(0.23, 0.32)], 0.035, 0.03],
			[C.ochre, [on(-0.1, 0.44), on(-0.13, 0.32)], 0.05, 0.045],
			[
				C.ochre,
				[on(-0.13, 0.3), on(-0.07, 0.23), on(-0.14, 0.13)],
				0.034,
				0.028,
			],
			[C.ochre, [on(-0.1, 0.45), on(-0.18, 0.4), on(-0.2, 0.52)], 0.026, 0.02],
			[C.red, [on(-0.07, 0.55), on(-0.07, 0.56)], 0.052, 0.052],
		]
		for (const [color, points, r0, r1] of strokes)
			m.add(color, around(n, tube(points, r0, r1)), 0.006)
		m.cut(C.red, ball([0, 0.93, 0], [0.3, 0.2, 0.3]))
		const ray = [
			[1.12, 0],
			[0.45, 0.22],
			[0.45, 0.1],
			[0.75, 0],
			[0.45, -0.1],
			[0.45, -0.22],
		] as const
		m.add(C.ochre, around(8, flat(ray, 0.965, 0.06)), 0)
		m.add(C.red, hoop(0.38, 0.94, 0.045), 0)
		m.add(C.red, around(40, ball([1.15, 0.94, 0], [0.04, 0.025, 0.05])), 0)
	},
	{ mirrored: false },
)

export const SCULPTURES = {
	'viper-blue': viper({ skin: C.blue, trim: C.white }),
	'viper-ochre': viper({ skin: C.ochre, trim: C.blue }),
	'serpent-blue': guardian({ skin: C.blue, trim: C.white }),
	'serpent-plumed': guardian({ skin: C.blue, trim: C.ochre, plumed: true }),
	'serpent-stone': guardian({ skin: C.basalt, trim: C.jade, plumed: true }),
	'serpent-blue-tongue': guardian({
		skin: C.blue,
		trim: C.white,
		tongue: true,
	}),
	'serpent-ochre-tongue': guardian({
		skin: C.ochre,
		trim: C.blue,
		tongue: true,
	}),
	'serpent-half': guardian({
		skin: C.blue,
		trim: C.ochre,
		south: { [C.blue]: C.ochre },
	}),
	'brazier-tlaloc': tlalocBrazier,
	'brazier-bow': bowBrazier,
	chacmool,
	coatlicue,
	'eagle-warrior': eagleWarrior,
	mictlantecuhtli,
	bearer,
	skull,
	frog,
	coyolxauhqui,
	tlaltecuhtli,
	'sun-stone': sunStone,
	'war-stone': warStone,
} satisfies Record<string, Sculpture>

export type PieceName = keyof typeof SCULPTURES
