import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Pair = readonly [number, number]

const C = {
	yard: '#9c8565',
	paving: '#b7a68a',
	lime: '#e9e1d0',
	adobe: '#b08a62',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	tezontle: '#7a4438',
	soot: '#332b26',
	dark: '#17110d',
	clay: '#a8593a',
	husk: '#cdb985',
	herb: '#5f7442',
	flower: '#d0861f',
	skin: '#8a5a3c',
	hair: '#1d1714',
	cloth: '#e3d9c2',
	water: '#44686c',
	ember: '#e0641c',
	flame: '#f0b23c',
}

function jar(m: Mesher, [x, z]: Pair, size: number, color = C.clay) {
	const profile = [
		[0.02, 0],
		[0.3, 0.14],
		[0.36, 0.38],
		[0.19, 0.64],
		[0.24, 0.74],
		[0.17, 0.72],
	].map(([r, h]) => new Vector2(r!, h!))
	m.add(new LatheGeometry(profile, 7), [x, 0, z], color, {
		scale: [size, size, size],
	})
	m.round([x, 0, z], 0.18 * size, 0.18 * size, 0.66 * size, C.water, {
		sides: 6,
	})
}

/** A seated person, knees up, wrapped to the neck in a cloak. */
function wrapped(m: Mesher, [x, z]: Pair, angle: number, cloak: string, y = 0) {
	m.at(x, y, z, angle, () => {
		m.frustum([0, 0, 0], [0.62, 0.66], [0.38, 0.3], 0.62, cloak)
		m.box([0, 0.4, 0], [0.5, 0.07, 0.46], C.red)
		m.box([0, 0.6, -0.02], [0.24, 0.24, 0.24], C.skin)
		m.box([0, 0.8, 0.01], [0.28, 0.1, 0.28], C.hair)
		m.box([0, 0.6, 0.11], [0.28, 0.22, 0.08], C.hair)
	})
}

/** Toci, Temazcaltoci: cotton headband with spindles, rubber-black mouth. */
function toci(m: Mesher, x: number, y: number, z: number) {
	m.made('stone', () => m.box([x, y, z], [0.86, 0.78, 0.1], C.red))
	const front = z - 0.08
	m.box([x, y + 0.1, front], [0.42, 0.42, 0.1], C.ochre)
	m.box([x, y + 0.12, front - 0.06], [0.26, 0.13, 0.04], C.soot)
	for (const s of [-1, 1]) {
		m.box([x + s * 0.1, y + 0.36, front - 0.06], [0.09, 0.06, 0.04], C.dark)
		m.box([x + s * 0.3, y + 0.16, front], [0.12, 0.2, 0.08], C.cloth)
		m.box([x + s * 0.25, y + 0.64, front], [0.05, 0.3, 0.05], PAINT.timber)
		m.box([x + s * 0.25, y + 0.76, front], [0.14, 0.11, 0.09], C.cloth)
	}
	m.box([x, y + 0.52, front], [0.66, 0.14, 0.13], C.cloth)
}

/** The bath itself: a low adobe room on a stone footing, its door a crawl hole. */
function bath(
	m: Mesher,
	[x, z]: Pair,
	[w, d]: Pair,
	wall: string,
	roof: 'flat' | 'vault' | 'dome',
) {
	const h = 1.75
	const t = 0.4
	const door = 0.8
	const high = 0.95
	const side = (w - door) / 2
	m.at(x, 0, z, 0, () => {
		const front = -d / 2
		m.made('earth', () => {
			for (const k of [-1, 1]) {
				m.box([(k * (door + side)) / 2, 0, front + t / 2], [side, h, t], wall)
				m.box([(k * (w - t)) / 2, 0, t / 2], [t, h, d - t], wall)
			}
			m.box([0, high, front + t / 2], [door, h - high, t - 0.06], wall)
			m.box([0, 0, (d - t) / 2], [w - t * 2, h, t], wall)
		})
		m.box([0, 0.01, 0.1], [w - t * 2, 0.05, d - t], C.dark)
		m.box([0, 0, front + t + 0.45], [w - t * 2, h - 0.1, 0.05], C.dark)
		// Stone footing, broken at the door, and a red dado.
		for (const [y, tall, out, color] of [
			[0, 0.22, 0.07, C.tezontle],
			[0.22, 0.3, 0.035, C.red],
		] as const)
			m.made(y ? 'stucco' : 'stone', () => {
				for (const k of [-1, 1]) {
					m.box(
						[(k * (door + side)) / 2, y, front - out / 2],
						[side + out, tall, out + 0.04],
						color,
					)
					m.box([k * (w / 2 + out / 2), y, 0], [out + 0.04, tall, d], color)
				}
				m.box([0, y, d / 2 + out / 2], [w, tall, out + 0.04], color)
			})
		m.box([0, high, front - 0.03], [door + 0.36, 0.14, 0.14], PAINT.timber)
		for (const k of [-1, 1])
			m.box([k * (door / 2 + 0.07), 0, front - 0.02], [0.12, high, 0.1], C.red)
		toci(m, 0, 1.13, front - 0.05)

		m.made('earth', () => {
			m.box([0, h, 0], [w + 0.22, 0.14, d + 0.22], C.red)
			if (roof === 'flat') {
				m.box([0, h + 0.14, 0], [w, 0.14, d], wall, { top: PAINT.roof })
				for (const k of [-1, 1]) {
					m.box([0, h + 0.28, (k * (d - 0.2)) / 2], [w, 0.18, 0.2], wall)
					m.box([(k * (w - 0.2)) / 2, h + 0.28, 0], [0.2, 0.18, d - 0.4], wall)
				}
			} else if (roof === 'vault') {
				let y = h + 0.14
				let [vw, vd] = [w, d]
				for (const [rise, k] of [
					[0.26, 0.9],
					[0.22, 0.75],
					[0.13, 0.55],
				] as const) {
					m.frustum([0, y, 0], [vw, vd], [vw * k, vd * k], rise, wall)
					y += rise
					vw *= k
					vd *= k
				}
			} else {
				m.add(
					new SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2),
					[0, h + 0.12, 0],
					wall,
					{ scale: [w * 0.52, 1.05, d * 0.55] },
				)
			}
		})
		// Vent in the roof, blackened by steam and smoke.
		const top = roof === 'flat' ? h + 0.28 : roof === 'vault' ? 2.5 : 2.76
		m.round([w * 0.16, top - 0.02, 0.2], 0.2, 0.16, 0.14, C.soot, { sides: 8 })
	})
}

/** The firebox (texictli side): porous tezontle against the bath, mouth to -z. */
function firebox(m: Mesher, x: number, z: number, angle = 0) {
	m.at(x, 0, z, angle, () => {
		m.made('stone', () => {
			for (const k of [-1, 1])
				m.box([k * 0.52, 0, 0], [0.34, 0.85, 1.1], C.tezontle)
			m.box([0, 0, 0.35], [0.72, 0.85, 0.4], C.tezontle)
			m.box([0, 0.85, 0], [1.46, 0.2, 1.18], C.tezontle)
			m.frustum([0, 1.05, 0.1], [1.2, 0.85], [0.8, 0.5], 0.25, C.tezontle)
		})
		m.box([0, 0.02, -0.1], [0.7, 0.05, 0.9], C.soot)
		m.box([0, 0.05, 0.13], [0.7, 0.76, 0.04], C.dark)
		m.box([0, 0.07, -0.2], [0.55, 0.08, 0.5], C.ember)
		const next = random(5)
		for (let i = 0; i < 5; i++)
			m.round(
				[(i - 2) * 0.11, 0.14, -0.22 + next() * 0.2],
				0.08,
				0,
				0.22 + next() * 0.3,
				i % 2 ? C.flame : C.ember,
				{ sides: 4 },
			)
		m.box([0, 1.06, -0.57], [0.7, 0.2, 0.04], C.soot)
		m.made('timber', () => {
			for (const k of [-0.14, 0.12])
				m.box([k, 0.07, -0.75], [0.11, 0.1, 0.8], PAINT.timber, {
					angle: k,
				})
		})
	})
}

function woodpile(m: Mesher, x: number, z: number) {
	const log = new CylinderGeometry(0.11, 0.11, 1.2, 5)
	for (let row = 0; row < 3; row++)
		for (let i = 0; i < 5 - row; i++)
			m.made('timber', () =>
				m.add(
					log,
					[x + (i + row / 2) * 0.23 - 0.5, 0.11 + row * 0.19, z],
					PAINT.timber,
					{ turn: [Math.PI / 2, 0, 0] },
				),
			)
	log.dispose()
}

/** A rack of poles with maize husks and bunches of bathing herbs. */
function rack(m: Mesher, x: number, z: number, angle = 0) {
	m.at(x, 0, z, angle, () => {
		for (const s of [-1, 1])
			m.box([s * 1.1, 0, 0], [0.1, 1.75, 0.1], PAINT.timber)
		m.box([0, 1.65, 0], [2.4, 0.08, 0.08], PAINT.timber)
		m.made('plant', () => {
			for (let i = 0; i < 7; i++) {
				const herb = i % 3 === 1
				m.frustum(
					[(i - 3) * 0.3, herb ? 1.12 : 0.98, 0],
					herb ? [0.26, 0.2] : [0.2, 0.14],
					[0.05, 0.05],
					herb ? 0.54 : 0.68,
					herb ? C.herb : C.husk,
				)
			}
			m.box([0.6, 0, 0.05], [0.8, 0.22, 0.4], C.husk, { angle: 0.3 })
		})
	})
}

/** A shade of thatch over the mat where bathers cool and the healer works. */
function shade(m: Mesher, [x, z]: Pair, [w, d]: Pair) {
	m.at(x, 0, z, 0, () => {
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				m.box(
					[sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12)],
					[0.1, 1.95 + sz * -0.15, 0.1],
					PAINT.timber,
				)
		m.made('thatch', () => {
			const ring = (y: number): P[] => [
				[-w / 2, y + 0.32, -d / 2],
				[w / 2, y + 0.32, -d / 2],
				[w / 2, y, d / 2],
				[-w / 2, y, d / 2],
			]
			m.loft(ring(1.76), ring(1.9), PAINT.thatch)
		})
		m.made('thatch', () =>
			m.box([0, 0.03, 0], [w - 0.4, 0.03, d - 0.4], '#c4a869'),
		)
	})
}

/** The healer (ticitl) on her mat with her herbs and a censer. */
function healer(m: Mesher, x: number, z: number, angle: number) {
	wrapped(m, [x, z], angle, C.blue)
	m.made('plant', () => {
		m.box([x - 0.6, 0.05, z], [0.34, 0.1, 0.5], C.herb, { angle: 0.4 })
		m.box([x - 0.55, 0.05, z - 0.45], [0.26, 0.09, 0.26], C.flower)
	})
	m.round([x + 0.6, 0.05, z - 0.2], 0.08, 0.16, 0.22, C.clay, { sides: 6 })
}

/** Lot, and a low limed wall on the back and sides; the street side is open. */
function yard(m: Mesher, wall: string) {
	m.made('earth', () => {
		m.box([0, 0, 0], [12, 0.02, 10], C.yard)
		m.box([0, 0, 4.85], [11.9, 1.15, 0.26], wall)
		for (const s of [-1, 1]) {
			m.box([s * 5.82, 0, 1.3], [0.26, 1.15, 6.84], wall)
			m.box([s * 4.7, 0, -4.82], [2.5, 0.8, 0.26], wall)
		}
	})
	m.made('stone', () => m.box([0, 0.02, -1.2], [2.2, 0.04, 1.3], C.paving))
}

export const temazcal: HouseModel = {
	w: 12,
	d: 10,
	variants: [
		// As Codex Magliabechiano 77r: square-built, flat roof, fire at one side.
		(m) => {
			yard(m, C.lime)
			bath(m, [-0.2, 1], [4.6, 3.2], C.lime, 'flat')
			firebox(m, 2.85, 0.5)
			woodpile(m, 4.7, 1.6)
			rack(m, 3.9, 3.9)
			shade(m, [-4.1, 1.3], [2.8, 3.4])
			healer(m, -4, 2.2, 0)
			wrapped(m, [-4.3, 0.5], -1.9, C.cloth)
			jar(m, [-1.9, -0.95], 1.15)
			jar(m, [-2.5, -0.75], 0.85)
			jar(m, [1.55, -0.9], 0.7, C.soot)
		},
		// Vaulted, unpainted adobe, stoked from the far side of the bench.
		(m) => {
			yard(m, C.adobe)
			bath(m, [0.3, 1], [4.2, 3.4], C.adobe, 'vault')
			firebox(m, -2.45, 1.2, Math.PI / 2)
			woodpile(m, -4.5, 3.4)
			rack(m, -0.2, 3.9)
			shade(m, [4.1, 0.6], [2.8, 3.8])
			healer(m, 4.2, 1.6, 0.3)
			wrapped(m, [4, -0.4], 1.7, C.cloth)
			// Stone bench by the door with a cooling bather.
			m.made('stone', () => m.box([-1, 0, -1], [1.2, 0.3, 0.5], PAINT.stone))
			wrapped(m, [-1, -1], 0, C.husk, 0.3)
			jar(m, [1.9, -0.95], 1.15)
			jar(m, [2.55, -0.85], 0.8)
			jar(m, [-4.8, -0.6], 1.3)
		},
		// Domed like a bread oven, as Clavijero describes; a water channel behind.
		(m) => {
			yard(m, C.lime)
			bath(m, [-0.4, 0.9], [3.8, 3.4], C.lime, 'dome')
			firebox(m, 2.25, 0.6)
			woodpile(m, 4.5, 0.4)
			rack(m, -5.1, 0.8, Math.PI / 2)
			shade(m, [3.6, 3.2], [3.6, 2.6])
			healer(m, 4.2, 3.4, 0.5)
			wrapped(m, [2.8, 3.3], -0.6, C.cloth)
			m.made('stone', () => {
				for (const z of [3.55, 4.25])
					m.box([-2.3, 0, z], [6.6, 0.18, 0.18], PAINT.stone)
			})
			m.box([-2.3, 0.03, 3.9], [6.6, 0.04, 0.52], C.water)
			jar(m, [-2.9, 2.9], 1.2)
			jar(m, [-2.3, -0.9], 1)
			jar(m, [-2.95, -0.65], 0.75)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [12, 0.02, 10], C.yard)
		m.box([0, 0, 1], [4.6, 1.9, 3.3], C.lime, { top: PAINT.roof })
		m.box([0, 1.15, -0.7], [0.86, 0.75, 0.06], C.red)
		m.box([2.85, 0, 0.55], [1.4, 1.1, 1.1], C.tezontle)
		m.box([0, 0, 4.85], [11.9, 1.15, 0.26], C.lime)
		m.made('thatch', () =>
			m.box([-4.1, 1.8, 1.3], [2.8, 0.14, 3.4], PAINT.thatch),
		)
	},
	// The forecourt on the street, clear in all three.
	zones: [
		{
			x: 0,
			z: -3.2,
			w: 6,
			d: 2.4,
			people: 4,
			mix: { woman: 0.6, commoner: 0.4 },
			still: 0.7,
			facing: Math.PI,
		},
	],
}
