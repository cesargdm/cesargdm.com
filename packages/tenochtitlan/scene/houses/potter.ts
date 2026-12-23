import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'

import { random } from '../../city'
import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'
import { stack } from '../pottery'

import { cooking, ware } from './wares'

type P = [number, number, number]

const C = {
	yard: '#9c8565',
	lime: '#e9e1d0',
	adobe: PAINT.adobe,
	red: '#96382a',
	clay: '#7d6a55',
	wet: '#5d4c3d',
	terra: '#ae5a37',
	ash: '#8d877d',
	soot: '#3a302a',
	ember: '#c4561f',
	mat: '#c8b483',
}

/** Unfired clay, leather hard and then pale as it dries; and fire-clouded. */
const GREEN = '#9b846c'
const DRY = '#b39c82'
const SCORCHED = '#8a4f38'

/** A pole, stick or coil of clay between two points. */
function beam(
	m: Mesher,
	a: P,
	b: P,
	r: number,
	color: string,
	sides = 4,
	tip = r,
) {
	const from = new Vector3(...a)
	const dir = new Vector3(...b).sub(from)
	const length = dir.length()
	const e = new Euler().setFromQuaternion(
		new Quaternion().setFromUnitVectors(
			new Vector3(0, 1, 0),
			dir.clone().normalize(),
		),
	)
	const mid = from.addScaledVector(dir, 0.5)
	const g = new CylinderGeometry(tip, r, length, sides, 1, true)
	m.add(g, [mid.x, mid.y, mid.z], color, { turn: [e.x, e.y, e.z] })
	g.dispose()
}

/** A level rectangle seen only from above. */
function flat(
	m: Mesher,
	[x, y, z]: P,
	w: number,
	d: number,
	color: string,
	angle = 0,
) {
	m.at(x, y, z, angle, () =>
		m.face(
			[
				[-w / 2, 0, -d / 2],
				[-w / 2, 0, d / 2],
				[w / 2, 0, d / 2],
				[w / 2, 0, -d / 2],
			],
			color,
		),
	)
}

function yard(m: Mesher) {
	m.made('earth', () => m.box([0, 0, 0], [16, 0.04, 14], C.yard))
}

/** Adobe on a stone footing with a real doorway to the street (-z) and the yard. */
function house(
	m: Mesher,
	[x, z]: [number, number],
	[w, d]: [number, number],
	wall: string,
	roof: 'flat' | 'thatch',
) {
	const h = 2.4
	const t = 0.35
	const door = 1.1
	const lintel = 1.85
	const side = (w - door) / 2
	m.at(x, 0, z, 0, () => {
		for (const s of [-1, 1]) {
			const fz = (s * (d - t)) / 2
			for (const k of [-1, 1]) {
				const cx = (k * (door + side)) / 2
				m.box([cx, 0, fz], [side, h, t], wall)
				if (wall === C.lime)
					m.box([cx, 0.3, (s * d) / 2], [side - 0.02, 0.5, 0.07], C.red)
			}
			m.box([0, lintel, fz], [door, h - lintel, t - 0.08], wall)
			m.box([0, lintel, (s * d) / 2], [door + 0.5, 0.18, 0.12], PAINT.timber)
			m.box([(s * (w - t)) / 2, 0, 0], [t, h, d - t * 2], wall)
		}
		m.box([0, 0, 0], [w - t * 2 - 0.05, h - 0.05, 0.1], PAINT.dark)
		m.box([0, 0, 0], [w + 0.12, 0.25, 0.5], PAINT.stone)
		if (roof === 'flat') {
			m.made('earth', () =>
				m.box([0, h, 0], [w + 0.1, 0.18, d + 0.1], PAINT.roof),
			)
			for (const s of [-1, 1]) {
				m.box([0, h + 0.18, (s * (d - 0.2)) / 2], [w + 0.18, 0.32, 0.26], wall)
				m.box([(s * (w - 0.2)) / 2, h + 0.18, 0], [0.26, 0.32, d - 0.36], wall)
				for (let i = 0; i < 3; i++)
					m.box(
						[((i - 1) * (w - 0.8)) / 2, h - 0.22, s * (d / 2 + 0.1)],
						[0.15, 0.15, 0.25],
						PAINT.timber,
					)
			}
			return
		}
		m.made('thatch', () =>
			m.frustum([0, h, 0], [w + 1, d + 1], [w - 0.8, 0.25], 1.6, PAINT.thatch),
		)
	})
}

/** The working shed: forked posts, a grass roof, mats and pots half made. */
function shed(m: Mesher, x: number, z: number, w: number, d: number) {
	m.at(x, 0, z, 0, () => {
		for (const sx of [-1, 0, 1])
			for (const sz of [-1, 1])
				beam(
					m,
					[(sx * w) / 2, 0, (sz * d) / 2],
					[(sx * w) / 2, 2.1, (sz * d) / 2],
					0.09,
					PAINT.timber,
				)
		for (const sz of [-1, 1])
			beam(
				m,
				[-w / 2 - 0.3, 2.1, (sz * d) / 2],
				[w / 2 + 0.3, 2.1, (sz * d) / 2],
				0.08,
				PAINT.timber,
			)
		// Low enough to read as a shed, high enough to see the work from the yard.
		m.made('thatch', () =>
			m.frustum(
				[0, 2.14, 0],
				[w + 0.9, d + 0.8],
				[w - 0.2, 0.2],
				0.95,
				PAINT.thatch,
			),
		)
		m.made('thatch', () => {
			for (const sx of [-1, 1])
				m.box([(sx * w) / 4, 0.04, 0], [w / 2 - 0.5, 0.04, d - 0.5], C.mat)
		})
		m.made('earth', () => {
			// A vessel base pressed over a fired mould, the Mexica way without a wheel.
			const mx = -w / 4
			m.round([mx, 0.08, 0.1], 0.3, 0.26, 0.18, C.terra, { sides: 8 })
			m.round([mx, 0.26, 0.1], 0.29, 0.1, 0.18, C.wet, { sides: 8 })
			// A pot rising coil on coil, with rolls waiting beside it.
			const cx = w / 4
			m.lathe(
				[cx, 0.08, 0],
				[
					[0.1, 0],
					[0.18, 0.05],
					[0.19, 0.09, C.clay],
					[0.2, 0.13],
					[0.195, 0.17, C.clay],
					[0.175, 0.17],
					[0.17, 0.08],
					[0, 0.06],
				],
				C.wet,
				8,
			)
			for (let i = 0; i < 3; i++)
				beam(
					m,
					[cx + 0.4, 0.11, -0.4 + i * 0.16],
					[cx + 0.95, 0.11, -0.33 + i * 0.16],
					0.035,
					C.clay,
				)
			m.round([0.1, 0.04, -0.3], 0.35, 0.15, 0.28, C.wet, { sides: 5 })
		})
		// Fired moulds nested by the post, slip in a basin and fresh work.
		stack(m, 'bowl', [-w / 2 + 0.5, 0.08, 0.7], 4, 6)
		ware(m, 'basin', [w / 4 - 0.65, 0.08, 0.45], {
			fill: '#8c3a28',
			h: 0.14,
		})
		ware(m, 'olla', [-w / 4 + 0.65, 0.08, -0.45], { color: C.wet, bare: true })
		ware(m, 'olla', [-w / 4 + 1.15, 0.08, -0.35], {
			color: GREEN,
			bare: true,
			h: 0.3,
		})
		ware(m, 'bowl', [w / 4 + 0.5, 0.08, 0.35], { color: GREEN, bare: true })
	})
}

/** Raw clay dug from the lake shore, heaped, with a hoe-stick in it. */
function clayHeap(m: Mesher, x: number, z: number, r: number) {
	m.made('earth', () => {
		m.round([x, 0, z], r, r * 0.6, r * 0.4, C.clay, { sides: 6 })
		m.round([x + 0.15, r * 0.4, z - 0.1], r * 0.62, 0.08, r * 0.38, C.clay, {
			sides: 6,
		})
		m.round([x - r * 0.9, 0, z + r * 0.5], r * 0.45, 0.05, r * 0.3, C.wet, {
			sides: 5,
		})
	})
	beam(m, [x + 0.2, r * 0.6, z], [x + r, r + 0.7, z + 0.2], 0.04, PAINT.timber)
}

/** Where clay is soaked and trodden: a rimmed pit of slurry, a red slip jar by it. */
function slipPit(m: Mesher, x: number, z: number) {
	m.made('earth', () => {
		for (const s of [-1, 1]) {
			m.box([x, 0, z + s * 0.75], [2.1, 0.24, 0.22], C.clay)
			m.box([x + s * 0.94, 0, z], [0.22, 0.22, 1.28], C.clay)
		}
		flat(m, [x, 0.17, z], 1.66, 1.28, C.wet)
	})
	ware(m, 'basin', [x + 1.45, 0.04, z - 0.4], { fill: C.wet })
	ware(m, 'olla', [x + 1.45, 0.04, z + 0.35], {
		color: C.terra,
		fill: '#8c3a28',
	})
}

/** The open firing, no kiln: ware nested on ash, sherds and fuel heaped over. */
function firing(m: Mesher, x: number, z: number, seed: number) {
	const rnd = random(seed)
	m.at(x, 0, z, 0, () => {
		m.made('earth', () => {
			m.round([0, 0, 0], 1.5, 1.35, 0.06, C.ash, { sides: 9 })
			m.round([0, 0.06, 0], 0.95, 0.5, 0.12, C.soot, { sides: 7 })
		})
		for (let i = 0; i < 6; i++) {
			const low = i < 4
			const a = i * (low ? 1.57 : 3) + 0.3
			const r = low ? 0.55 : 0.2
			ware(m, 'olla', [Math.cos(a) * r, low ? 0.1 : 0.36, Math.sin(a) * r], {
				color: i % 3 ? SCORCHED : C.soot,
				bare: true,
				angle: a,
			})
		}
		m.fire([0, 0.3, 0], 0.9, 'oven')
		// Sherds shingled over the top, and fuel leaning in from the windward side.
		m.made('clay', () => {
			for (let i = 0; i < 6; i++) {
				const a = i * 1.1
				m.at(Math.cos(a) * 0.3, 0.68, Math.sin(a) * 0.3, -a, () =>
					m.frustum(
						[0, 0, 0],
						[0.4, 0.3],
						[0.2, 0.16],
						0.06,
						i % 2 ? C.terra : SCORCHED,
					),
				)
			}
		})
		for (let i = 0; i < 9; i++) {
			const a = 0.2 + i * 0.36 + rnd() * 0.15
			beam(
				m,
				[Math.cos(a) * 1.3, 0.1, Math.sin(a) * 1.3],
				[Math.cos(a) * 0.25, 0.68 + rnd() * 0.2, Math.sin(a) * 0.25],
				0.035,
				i % 3 ? PAINT.timber : C.soot,
				3,
			)
		}
		for (let i = 0; i < 12; i++) {
			const a = rnd() * Math.PI * 2
			const r = 0.95 + rnd() * 0.4
			flat(
				m,
				[Math.cos(a) * r, 0.07 + i * 0.001, Math.sin(a) * r],
				0.14,
				0.1,
				i % 4 ? (i % 2 ? SCORCHED : C.soot) : C.ember,
				a,
			)
		}
	})
}

/** Green ware drying on a mat, a row to each kind. */
function dryingRows(m: Mesher, x: number, z: number) {
	m.made('thatch', () => m.box([x, 0.04, z], [2.5, 0.03, 2.6], C.mat))
	const y = 0.07
	for (let i = 0; i < 4; i++) {
		const at = x + (i - 1.5) * 0.56
		const green = { color: i < 2 ? GREEN : DRY, bare: true }
		ware(m, 'olla', [at, y, z - 0.9], green)
		ware(m, 'cantaro', [at, y, z - 0.35], { ...green, h: 0.42 })
		ware(m, 'bowl', [at, y, z + 0.2], green)
		ware(m, 'comal', [at, y, z + 0.8], green)
	}
}

/** Finished wares for market day, sorted by kind in rows and stacks. */
function wares(m: Mesher, x: number, z: number) {
	m.made('thatch', () => m.box([x, 0.04, z], [3.7, 0.03, 2.3], C.mat))
	const y = 0.07
	m.at(x, y, z, 0, () => {
		// Water jars, the rain god's blue jars and a great store jar behind.
		for (let i = 0; i < 3; i++)
			ware(m, 'cantaro', [-1.55 + i * 0.45, 0, 0.75], { angle: i })
		for (let i = 0; i < 2; i++) ware(m, 'tlaloc', [-0.05 + i * 0.4, 0, 0.75])
		ware(m, 'tinaja', [1.35, 0, 0.6], { sides: 8 })
		// Cooking pots and rough salt pots.
		for (let i = 0; i < 4; i++)
			ware(m, 'olla', [-1.55 + i * 0.44, 0, 0.1], { angle: i * 2 })
		for (let i = 0; i < 3; i++)
			ware(m, 'saltpot', [0.3 + i * 0.34, 0, 0.1], { angle: i })
		// Comales, bowls, plates, molcajetes and goblets toward the buyer.
		stack(m, 'comal', [-1.5, 0, -0.7], 6, 6)
		stack(m, 'comal', [-0.98, 0, -0.65], 4, 6)
		stack(m, 'bowl', [-0.55, 0, -0.75], 5, 6)
		stack(m, 'bowl', [-0.22, 0, -0.55], 3, 6)
		stack(m, 'plate', [0.15, 0, -0.75], 5, 6)
		stack(m, 'molcajete', [0.52, 0, -0.65], 3, 6)
		ware(m, 'molcajete', [0.82, 0, -0.85])
		for (let i = 0; i < 4; i++)
			ware(m, 'goblet', [
				1.05 + (i % 2) * 0.2,
				0,
				-0.75 + Math.floor(i / 2) * 0.22,
			])
	})
}

/** Split wood and maguey stalks for the fire, along x. */
function woodpile(m: Mesher, x: number, z: number, length: number) {
	m.made('timber', () => {
		for (let row = 0; row < 3; row++)
			for (let i = 0; i < 4 - row; i++) {
				const dz = (i - (3 - row) / 2) * 0.24
				const y = 0.15 + row * 0.2
				const shift = (row + i) % 2 ? 0.12 : -0.1
				beam(
					m,
					[x - length / 2 + shift, y, z + dz],
					[x + length / 2 + shift, y, z + dz],
					0.11,
					PAINT.timber,
				)
			}
	})
}

/** A few big storage jars standing by a wall. */
function bigJars(m: Mesher, x: number, z: number, n: number) {
	for (let i = 0; i < n; i++)
		ware(m, i % 2 ? 'cantaro' : 'tinaja', [x + i * 0.85, 0.04, z], {
			sides: 8,
			h: i % 2 ? 0.55 : undefined,
		})
}

export const potter: HouseModel = {
	w: 16,
	d: 14,
	variants: [
		// A limed house on the street, the shed beside it, one kiln and one firing.
		(m) => {
			yard(m)
			house(m, [-4.2, -4.6], [6, 3.8], C.lime, 'flat')
			shed(m, 3.8, -4.4, 5.6, 3.2)
			bigJars(m, -1, -5.6, 2)
			dryingRows(m, -5, 0.2)
			wares(m, 5.2, -0.5)
			clayHeap(m, -6, 4.6, 1.25)
			slipPit(m, -2.7, 4.9)
			firing(m, 2.6, 4.6, 3)
			woodpile(m, 5.8, 4.6, 2.2)
			cooking(m, -5.4, 0.04, -2)
		},
		// Bare adobe under thatch, two kilns for a busier workshop.
		(m) => {
			yard(m)
			house(m, [4.2, -4.6], [5.4, 3.4], C.adobe, 'thatch')
			shed(m, -4, 4.3, 5.8, 3.2)
			firing(m, -5.6, -4.6, 5)
			woodpile(m, -5.8, -2.2, 2.4)
			wares(m, -0.9, -4.2)
			dryingRows(m, 5, 0)
			cooking(m, 4.2, 0.04, -2)
			slipPit(m, 1.3, 4.9)
			clayHeap(m, 6, 4.5, 1.3)
			bigJars(m, -6.9, 1.6, 3)
		},
		// The long shed across the back, firing in the open by the street.
		(m) => {
			yard(m)
			house(m, [-5.2, -3], [4, 6], C.lime, 'flat')
			shed(m, -0.8, 4.6, 8, 2.8)
			firing(m, 0.2, -4.4, 9)
			firing(m, 4.8, -4.6, 17)
			woodpile(m, 2.6, -2.3, 2)
			dryingRows(m, 5.2, 0.3)
			cooking(m, -2.2, 0.04, -1.8, Math.PI / 2)
			wares(m, -5.5, 2)
			clayHeap(m, 6.2, 5, 1.15)
			slipPit(m, 4.3, 3.4)
			bigJars(m, -7, 5.4, 2)
		},
	],
	plain(m) {
		m.box([-4.2, 0, -4.6], [6, 2.9, 3.8], C.lime, { top: PAINT.roof })
		m.made('thatch', () =>
			m.frustum([3.8, 2, -4.4], [6.4, 4], [5.4, 0.2], 1.1, PAINT.thatch),
		)
		m.made('earth', () => {
			m.round([-6, 0, 4.6], 1.2, 0.1, 1, C.clay, { sides: 4 })
			flat(m, [2.6, 0.06, 4.6], 2.6, 2.6, C.ash)
			flat(m, [0, 0.03, 0], 16, 14, C.yard)
		})
	},
	// The middle of the yard, between the sheds, the racks and the fires.
	zones: [
		{
			x: 0,
			z: 0,
			w: 3.6,
			d: 3.6,
			y: 0.04,
			people: 5,
			mix: { commoner: 2, woman: 3 },
			still: 0.7,
		},
	],
}
