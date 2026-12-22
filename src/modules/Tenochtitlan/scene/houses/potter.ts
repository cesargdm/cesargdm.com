import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Profile = readonly (readonly [r: number, y: number])[]

const C = {
	yard: '#9c8565',
	lime: '#e9e1d0',
	adobe: '#b09272',
	red: '#96382a',
	clay: '#7d6a55',
	wet: '#5d4c3d',
	green: '#a38a70',
	terra: '#ae5a37',
	orange: '#c8703a',
	brown: '#8a4a30',
	soot: '#3a302a',
	ash: '#8d877d',
	kiln: '#76553f',
	ember: '#c4561f',
	black: '#2a2522',
	mat: '#c8b483',
}

// Olla, long-necked cántaro, and the wide-mouthed tinaja, at unit size.
const OLLA: Profile = [
	[0.6, 0],
	[1, 0.55],
	[0.65, 1.15],
]
const JAR: Profile = [
	[0.55, 0],
	[1, 0.7],
	[0.38, 1.35],
	[0.55, 1.75],
]
const TUB: Profile = [
	[0.7, 0],
	[1, 0.7],
	[0.85, 1.4],
	[0.95, 1.55],
]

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

const ring = (x: number, y: number, z: number, r: number, n: number): P[] =>
	Array.from({ length: n }, (_, i) => {
		const a = (i / n) * Math.PI * 2
		return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]
	})

/** An open-mouthed vessel; `rim` paints its last course (black-on-orange). */
function vessel(
	m: Mesher,
	[x, y, z]: P,
	profile: Profile,
	s: number,
	color: string,
	rim = color,
	n = 5,
) {
	const rings = profile.map(([r, h]) => ring(x, y + h * s, z, r * s, n))
	for (let k = 1; k < rings.length; k++)
		for (let i = 0; i < n; i++) {
			const j = (i + 1) % n
			const low = rings[k - 1]!
			const high = rings[k]!
			m.face(
				[low[j]!, low[i]!, high[i]!, high[j]!],
				k === rings.length - 1 ? rim : color,
			)
		}
	const [r, h] = profile.at(-1)!
	m.face(ring(x, y + h * s - 0.04, z, r * s, n).reverse(), C.soot)
}

/** A flat clay griddle with its low rim. */
function comal(m: Mesher, x: number, y: number, z: number, color: string) {
	m.round([x, y, z], 0.36, 0.42, 0.08, color, { sides: 6 })
}

/** A black-on-orange bowl: Aztec III, the everyday serving ware of the city. */
function bowl(m: Mesher, x: number, y: number, z: number, r = 0.22) {
	vessel(
		m,
		[x, y, z],
		[
			[0.55, 0],
			[0.9, 0.3],
			[1, 0.45],
		],
		r,
		C.orange,
		C.black,
	)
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
			m.round([mx, 0.08, 0.1], 0.3, 0.26, 0.18, C.terra, { sides: 6 })
			m.round([mx, 0.26, 0.1], 0.29, 0.1, 0.18, C.wet, { sides: 6 })
			// A pot rising coil on coil, with rolls waiting beside it.
			vessel(
				m,
				[w / 4, 0.08, 0],
				[
					[0.6, 0],
					[1, 0.45],
					[0.95, 0.65],
				],
				0.42,
				C.wet,
				C.clay,
			)
			for (let i = 0; i < 3; i++)
				beam(
					m,
					[w / 4 + 0.6, 0.13, -0.4 + i * 0.22],
					[w / 4 + 1.15, 0.13, -0.32 + i * 0.22],
					0.06,
					C.clay,
				)
			bowl(m, w / 4 - 0.7, 0.08, 0.4, 0.2)
			m.round([0.1, 0.04, -0.3], 0.35, 0.15, 0.28, C.wet, { sides: 5 })
			vessel(m, [-w / 4 + 0.8, 0.08, -0.35], OLLA, 0.3, C.green)
		})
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
		flat(m, [x, 0.13, z], 1.66, 1.28, C.wet)
	})
	vessel(m, [x + 1.4, 0.04, z - 0.3], TUB, 0.3, C.terra, C.red)
}

/** A small round updraft kiln: firebox mouth below, wares under sherds above. */
function kiln(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.made('earth', () => {
			m.made('stone', () =>
				m.round([0, 0, 0], 1.12, 1.06, 0.3, PAINT.stone, { sides: 8 }),
			)
			m.round([0, 0.3, 0], 1.04, 0.98, 0.45, C.adobe, { sides: 8 })
			m.round([0, 0.75, 0], 0.98, 0.78, 0.45, C.kiln, {
				sides: 8,
				top: C.soot,
			})
			// The stoke hole with its cheeks and lintel, toward -z.
			for (const s of [-1, 1])
				m.box([s * 0.4, 0, -1.15], [0.24, 0.6, 0.5], C.adobe)
		})
		m.box([0, 0.04, -1.13], [0.56, 0.48, 0.1], PAINT.dark)
		m.box([0, 0.6, -1.16], [1.14, 0.18, 0.52], PAINT.stone)
		flat(m, [0, 0.06, -1.55], 0.8, 0.7, C.ash)
		flat(m, [0, 0.08, -1.3], 0.4, 0.35, C.ember)
		for (let i = 0; i < 5; i++) {
			const a = (i / 4) * Math.PI * 2
			const r = i < 4 ? 0.45 : 0
			vessel(
				m,
				[Math.cos(a) * r, 1.18, Math.sin(a) * r],
				OLLA,
				0.24,
				i % 3 ? C.terra : C.brown,
				undefined,
				5,
			)
		}
	})
}

/** An open firing: pots nested on ash, roofed with sherds and burning wood. */
function bonfire(m: Mesher, x: number, z: number, seed: number) {
	const rnd = random(seed)
	m.at(x, 0, z, 0, () => {
		m.made('earth', () => {
			m.face(ring(0, 0.07, 0, 1.55, 7).reverse(), C.ash)
			m.round([0, 0.07, 0], 0.95, 0.35, 0.42, C.soot, { sides: 6 })
		})
		for (let i = 0; i < 5; i++) {
			const a = (i / 5) * Math.PI * 2
			vessel(
				m,
				[Math.cos(a) * 0.85, 0.07, Math.sin(a) * 0.85],
				OLLA,
				0.26,
				i % 3 ? C.terra : C.soot,
				undefined,
				5,
			)
		}
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * Math.PI * 2 + rnd() * 0.3
			beam(
				m,
				[Math.cos(a) * 1.4, 0.1, Math.sin(a) * 1.4],
				[Math.cos(a) * 0.15, 0.7 + rnd() * 0.25, Math.sin(a) * 0.15],
				0.05,
				i % 2 ? PAINT.timber : C.soot,
				3,
			)
		}
		for (let i = 0; i < 4; i++)
			flat(
				m,
				[(rnd() - 0.5) * 2.2, 0.09 + i * 0.004, (rnd() - 0.5) * 2.2],
				0.3,
				0.18,
				i % 3 ? C.brown : C.ember,
				rnd() * 3,
			)
	})
}

/** Rows of leather-hard jars drying before the fire, on a mat. */
function dryingRows(
	m: Mesher,
	x: number,
	z: number,
	columns: number,
	rows: number,
) {
	m.made('thatch', () =>
		m.box([x, 0.04, z], [columns * 0.62, 0.03, rows * 0.68], C.mat),
	)
	m.made('earth', () => {
		for (let j = 0; j < rows; j++)
			for (let i = 0; i < columns; i++)
				vessel(
					m,
					[
						x + (i - (columns - 1) / 2) * 0.6,
						0.07,
						z + (j - (rows - 1) / 2) * 0.66,
					],
					OLLA,
					j % 2 ? 0.25 : 0.3,
					(i + j) % 4 ? C.green : C.clay,
					undefined,
					5,
				)
	})
}

/** Finished wares waiting for market day: comales, bowls and big jars. */
function wares(m: Mesher, x: number, z: number) {
	m.made('thatch', () => m.box([x, 0.04, z], [3.4, 0.03, 2], C.mat))
	for (let s = 0; s < 2; s++)
		for (let i = 0; i < 3 - s * 2; i++)
			comal(
				m,
				x - 1.15 + s * 0.04,
				0.07 + i * 0.11,
				z - 0.45 + s * 0.9,
				C.brown,
			)
	for (let k = 0; k < 2; k++)
		for (let i = 0; i < 3 - k; i++)
			bowl(m, x - 0.3 + k * 0.05, 0.07 + i * 0.13, z - 0.45 + k * 0.55)
	for (let i = 0; i < 2; i++) bowl(m, x - 0.45 + i * 0.6, 0.07, z + 0.65, 0.24)
	vessel(m, [x + 0.65, 0.07, z - 0.4], JAR, 0.38, C.orange, C.black)
	vessel(m, [x + 1.35, 0.07, z + 0.15], TUB, 0.36, C.terra, C.red)
	vessel(m, [x + 0.65, 0.07, z + 0.45], OLLA, 0.34, C.terra)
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
		vessel(
			m,
			[x + i * 0.85, 0.04, z],
			i % 2 ? TUB : JAR,
			i % 2 ? 0.38 : 0.42,
			i % 2 ? C.brown : C.terra,
			i % 2 ? C.red : C.black,
		)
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
			dryingRows(m, -5, -0.1, 4, 3)
			wares(m, 5.2, -0.5)
			clayHeap(m, -6, 4.6, 1.25)
			slipPit(m, -2.7, 4.9)
			bonfire(m, 1.6, 4.4, 3)
			kiln(m, 5.5, 4.3, Math.PI / 2)
			woodpile(m, 5.4, 2.1, 2.2)
		},
		// Bare adobe under thatch, two kilns for a busier workshop.
		(m) => {
			yard(m)
			house(m, [4.2, -4.6], [5.4, 3.4], C.adobe, 'thatch')
			shed(m, -4, 4.3, 5.8, 3.2)
			kiln(m, -5.7, -4.6, -Math.PI / 2)
			kiln(m, -2.3, -4.8, 0)
			woodpile(m, -5.8, -2.2, 2.4)
			wares(m, 0.4, -3.6)
			dryingRows(m, 5, 0, 4, 3)
			slipPit(m, 1.3, 4.9)
			clayHeap(m, 6, 4.5, 1.3)
			bigJars(m, -6.9, 1.6, 3)
		},
		// The long shed across the back, firing in the open by the street.
		(m) => {
			yard(m)
			house(m, [-5.2, -3], [4, 6], C.lime, 'flat')
			shed(m, -0.8, 4.6, 8, 2.8)
			bonfire(m, 0.2, -4.4, 9)
			bonfire(m, 4.8, -4.6, 17)
			woodpile(m, 2.6, -2.3, 2)
			dryingRows(m, 5.2, 0.3, 4, 3)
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
			m.round([5.5, 0, 4.3], 1.15, 0.8, 1.45, C.terra, { sides: 5 })
			m.round([-6, 0, 4.6], 1.2, 0.1, 1, C.clay, { sides: 4 })
			flat(m, [1.6, 0.06, 4.4], 2.6, 2.6, C.ash)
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
