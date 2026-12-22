import {
	CatmullRomCurve3,
	CylinderGeometry,
	ExtrudeGeometry,
	LatheGeometry,
	Shape,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Rect = [x0: number, x1: number, z0: number, z1: number]

const C = {
	stucco: '#e9e1d0',
	shade: '#d6cab2',
	tread: '#d3c7ae',
	floor: '#c4b49a',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	black: '#2a2522',
	white: '#f0eadc',
	basalt: '#77716a',
	tezontle: '#5d3830',
	jade: '#4f8f6f',
	blood: '#8a4a3a',
	wood: '#6b4a2f',
	dark: '#241b15',
	fire: '#ff9a3c',
}

// Platform, four bodies, summit: metres. Base 83.6 x 78 (Matos; López Austin and López Luján 2009).
const PLATFORM = 1.5
const TOP = 30
const RISE = TOP - PLATFORM
const FOOT = -31
const RUN = 25
/** 114 steps, as Díaz del Castillo counted on a great temple; riser 0.25 m. */
const STEPS = 114
const TIER = RISE / 4
const stairX = (y: number) => FOOT + (RUN * (y - PLATFORM)) / RISE

const ball = new SphereGeometry(0.5, 6, 4)
const bead = new SphereGeometry(0.5, 5, 3)
const ring = new TorusGeometry(0.5, 0.13, 3, 8)
const cone = new CylinderGeometry(0, 0.5, 1, 5)
const disc = new CylinderGeometry(0.5, 0.5, 1, 10)

function rect([x0, x1, z0, z1]: Rect, y: number): P[] {
	return [
		[x0, y, z0],
		[x1, y, z0],
		[x1, y, z1],
		[x0, y, z1],
	]
}

const OUT: P[] = [
	[0, 0, -1],
	[1, 0, 0],
	[0, 0, 1],
	[-1, 0, 0],
]

/** Points and painted panels on side `i` (north, east, south, west) of a loft. */
function side(low: P[], high: P[], i: number) {
	const j = (i + 1) % 4
	const at = (u: number, v: number, off = 0.05): P =>
		[0, 1, 2].map((k) => {
			const b = low[j]![k]! + (low[i]![k]! - low[j]![k]!) * u
			const t = high[j]![k]! + (high[i]![k]! - high[j]![k]!) * u
			return b + (t - b) * v + OUT[i]![k]! * off
		}) as P
	return {
		at,
		length: Math.hypot(low[i]![0] - low[j]![0], low[i]![2] - low[j]![2]),
		panel(
			m: Mesher,
			[u0, u1]: [number, number],
			[v0, v1]: [number, number],
			color: string,
			off = 0.05,
		) {
			m.face(
				[at(u0, v0, off), at(u1, v0, off), at(u1, v1, off), at(u0, v1, off)],
				color,
			)
		},
	}
}

/** A side outline given `depth` along z, centred. */
function profile(points: [number, number][], depth: number) {
	const geometry = new ExtrudeGeometry(
		new Shape(points.map(([x, y]) => new Vector2(x, y))),
		{ depth, bevelEnabled: false },
	)
	geometry.translate(0, 0, -depth / 2)
	return geometry
}

// Snout curled back, heavy brow, gaping mouth.
const SKULL = profile(
	[
		[-1.2, 0.82],
		[-1.5, 1.08],
		[-1.48, 1.42],
		[-1.22, 1.55],
		[-1.08, 1.32],
		[-0.55, 1.34],
		[-0.2, 1.74],
		[0.45, 1.76],
		[1.05, 1.48],
		[1.3, 0.95],
		[1.3, 0.42],
		[0.35, 0.45],
		[0, 0.86],
	],
	0.8,
)
const JAW = profile(
	[
		[-1.25, 0],
		[1.3, 0],
		[1.3, 0.46],
		[0.3, 0.46],
		[-0.1, 0.26],
		[-1.05, 0.26],
		[-1.32, 0.44],
		[-1.4, 0.18],
	],
	0.72,
)

/**
 * Serpent head looking west, resting on the origin, about 2.8 m long. The north
 * ones are blue with rings and jade, the south ones ochre with feathers.
 */
function serpent(
	m: Mesher,
	at: P,
	angle: number,
	s: number,
	left: string,
	right = left,
) {
	m.at(...at, angle, () => {
		const halves = [
			[-1, left],
			[1, right],
		] as const
		m.made('stone', () => {
			for (const [z, color] of halves) {
				const scale: P = [s, s, s]
				m.add(SKULL, [0, 0, z * 0.4 * s], color, { scale })
				m.add(JAW, [0, 0, z * 0.36 * s], color, { scale })
				const eye: P = [0.05 * s, 1.35 * s, z * 0.78 * s]
				m.add(s < 0.6 ? bead : ball, eye, C.white, {
					scale: [0.45 * s, 0.45 * s, 0.25 * s],
				})
				if (s >= 0.6)
					m.add(ring, [0.05 * s, 1.35 * s, z * 0.86 * s], color, {
						scale: [0.55 * s, 0.55 * s, 0.7 * s],
					})
			}
		})
		const box = ([x, y, z]: P, [w, h, d]: P, color: string) =>
			m.box([x * s, y * s, z * s], [w * s, h * s, d * s], color)
		box([0.2, 0.42, 0], [0.4, 0.46, 1.36], C.dark)
		box([-0.6, 0.28, 0], [1.6, 0.08, 0.5], C.red)
		box([-1.45, 0.02, 0], [0.1, 0.36, 0.4], C.red)
		m.detail(() => {
			for (const [z, color] of halves) {
				m.add(bead, [0, 1.35 * s, z * 0.91 * s], C.black, {
					scale: [0.2 * s, 0.2 * s, 0.12 * s],
				})
				for (const [x, h] of [
					[-1.12, 0.56],
					[-0.78, 0.26],
					[-0.48, 0.24],
					[-0.18, 0.22],
				] as const)
					m.add(cone, [x * s, (0.86 - h / 2) * s, z * 0.62 * s], C.white, {
						turn: [Math.PI, 0, 0],
						scale: [0.2 * s, h * s, 0.2 * s],
					})
				for (let i = 0; i < 4; i++)
					if (color === C.blue)
						m.add(
							bead,
							[(0.4 + i * 0.25) * s, (1.78 - i * i * 0.04) * s, z * 0.6 * s],
							C.jade,
							{ scale: [0.24 * s, 0.24 * s, 0.24 * s] },
						)
					else
						m.box(
							[(1.05 + i * 0.08) * s, (1.5 - i * 0.3) * s, z * 0.84 * s],
							[1.1 * s, 0.18 * s, 0.1 * s],
							i % 2 ? C.ochre : C.red,
						)
			}
		})
	})
}

/** The long undulating stucco body that runs along the front of the platform. */
function body(m: Mesher, sign: number, color: string) {
	const curve = new CatmullRomCurve3(
		Array.from(
			{ length: 11 },
			(_, i) =>
				new Vector3(
					-39.1 + Math.sin(i * 1.35) * 0.6 * Math.min(1, i / 2),
					PLATFORM + (i ? 0.42 - i * 0.018 : 0.6),
					sign * (25.2 + i * 1.2),
				),
		),
	)
	m.add(new TubeGeometry(curve, 28, 0.42, 6), [0, 0, 0], color)
	serpent(m, [-39.1, PLATFORM, sign * 25], 0, 0.6, color)
	m.detail(() => {
		for (let i = 1; i < 26; i++) {
			const p = curve.getPoint(i / 26)
			const d = curve.getTangent(i / 26)
			m.add(ring, [p.x, p.y, p.z], i % 2 ? C.red : C.white, {
				turn: [0, Math.atan2(d.x, d.z), 0],
				scale: [0.86, 0.86, 0.5],
			})
		}
	})
}

const BRAZIER = new LatheGeometry(
	[
		[0, 0],
		[0.55, 0],
		[0.4, 0.45],
		[0.36, 0.7],
		[0.68, 1.35],
		[0.72, 1.5],
		[0.56, 1.5],
		[0.5, 1.3],
		[0, 1.3],
	].map(([x, y]) => new Vector2(x, y)),
	10,
)

/** Great masonry brazier: Tlaloc's face on the north, a knotted red bow south. */
function brazier(m: Mesher, at: P, tlaloc: boolean, s: number) {
	m.at(...at, 0, () => {
		m.add(BRAZIER, [0, 0, 0], C.shade, { scale: [s, s, s] })
		m.add(disc, [0, 1.38 * s, 0], C.fire, { scale: [s, 0.08, s] })
		m.add(ring, [0, 1.12 * s, 0], tlaloc ? C.blue : C.ochre, {
			turn: [Math.PI / 2, 0, 0],
			scale: [1.2 * s, 1.2 * s, 1.2 * s],
		})
		m.detail(() => {
			for (const z of [-1, 1]) {
				if (tlaloc) {
					m.add(ring, [-0.64 * s, 1.14 * s, z * 0.2 * s], C.blue, {
						turn: [0, Math.PI / 2, 0],
						scale: [0.34 * s, 0.34 * s, 0.8 * s],
					})
					m.add(cone, [-0.6 * s, 0.82 * s, z * 0.16 * s], C.white, {
						turn: [Math.PI, 0, 0],
						scale: [0.14 * s, 0.34 * s, 0.14 * s],
					})
				} else {
					m.add(ring, [-0.66 * s, s, z * 0.25 * s], C.red, {
						turn: [z * 0.4, Math.PI / 2, 0],
						scale: [0.5 * s, 0.32 * s, 0.9 * s],
					})
					m.box(
						[-0.62 * s, 0.45 * s, z * 0.14 * s],
						[0.08 * s, 0.55 * s, 0.16 * s],
						C.red,
					)
				}
			}
			for (let i = 0; i < 5; i++)
				m.add(
					cone,
					[
						Math.sin(i * 2.5) * 0.25 * s,
						1.65 * s,
						Math.cos(i * 2.5) * 0.25 * s,
					],
					i % 2 ? C.fire : '#ffc45a',
					{ scale: [0.25 * s, (0.4 + (i % 3) * 0.15) * s, 0.25 * s] },
				)
		})
	})
}

/** Seated stone figure holding a pole with a paper banner. */
function bearer(m: Mesher, at: P, color: string) {
	m.at(...at, 0, () => {
		m.made('stone', () => {
			m.box([0, 0, 0], [0.8, 0.3, 0.8], C.basalt)
			m.box([-0.25, 0.3, 0], [0.55, 0.45, 0.65], C.basalt)
			m.frustum([0.08, 0.3, 0], [0.45, 0.6], [0.35, 0.5], 1, C.basalt)
			m.add(ball, [0.02, 1.55, 0], C.basalt, { scale: [0.48, 0.52, 0.5] })
			m.box([0, 1.76, 0], [0.4, 0.22, 0.62], color)
		})
		m.box([-0.45, 0.3, 0.42], [0.08, 3.4, 0.08], C.wood)
		m.box([-0.45, 2.3, 0.82], [0.04, 1.35, 0.72], C.white)
		m.detail(() => {
			for (let i = 0; i < 3; i++)
				m.box([-0.45, 2.4 + i * 0.42, 0.82], [0.1, 0.14, 0.74], color)
			for (let i = 0; i < 4; i++)
				m.add(bead, [-0.45, 3.85, 0.42], i % 2 ? color : C.white, {
					turn: [i * 0.8, 0, 0],
					scale: [0.08, 0.6, 0.14],
				})
		})
	})
}

/** A flat finial cut from a half outline, mirrored about its axis. */
function finial(half: [number, number][], mirrored = true) {
	const points = mirrored
		? [...half, ...half.map(([x, y]): [number, number] => [-x, y]).reverse()]
		: half
	const geometry = new ExtrudeGeometry(
		new Shape(points.map(([x, y]) => new Vector2(x, y))),
		{ depth: 0.3, bevelEnabled: false },
	)
	geometry.translate(0, 0, -0.15)
	return geometry
}

// North: clouds, jars, cut shells. South: L-shaped, butterfly and flame finials.
const NORTH_MERLONS = [
	finial([
		[0.25, 0],
		[0.25, 0.3],
		[0.62, 0.45],
		[0.6, 0.85],
		[0.32, 0.9],
		[0.34, 1.3],
		[0.1, 1.55],
	]),
	finial([
		[0.28, 0],
		[0.58, 0.4],
		[0.56, 0.85],
		[0.22, 1.1],
		[0.2, 1.3],
		[0.4, 1.55],
	]),
	finial([
		[0.2, 0],
		[0.55, 0.35],
		[0.35, 0.55],
		[0.62, 0.85],
		[0.38, 1.05],
		[0.45, 1.35],
		[0.12, 1.6],
	]),
]
const SOUTH_MERLONS = [
	finial(
		[
			[-0.45, 0],
			[0.5, 0],
			[0.5, 0.55],
			[0.02, 0.55],
			[0.02, 1.6],
			[-0.45, 1.6],
		],
		false,
	),
	finial([
		[0.15, 0],
		[0.15, 0.35],
		[0.62, 0.15],
		[0.55, 0.75],
		[0.2, 0.8],
		[0.65, 1.2],
		[0.55, 1.6],
		[0.08, 1.05],
	]),
	finial([
		[0.4, 0],
		[0.58, 0.6],
		[0.3, 0.55],
		[0.38, 1.2],
		[0.14, 0.95],
		[0.04, 1.65],
	]),
]

/** A painted skull in relief; `angle` 0 looks south, as three's own +z. */
function skull(m: Mesher, at: P, angle: number, s: number) {
	m.at(...at, angle, () => {
		m.add(bead, [0, 0.06 * s, 0], C.white, {
			scale: [0.6 * s, 0.52 * s, 0.18 * s],
		})
		m.box([0, -0.36 * s, 0.02], [0.3 * s, 0.2 * s, 0.1], C.white)
		m.detail(() => {
			for (const e of [-1, 1])
				m.box([e * 0.13 * s, 0, 0.09 * s], [0.14 * s, 0.14 * s, 0.05], C.black)
			m.box([0, -0.3 * s, 0.085 * s], [0.26 * s, 0.035 * s, 0.05], C.black)
		})
	})
}

/** A chalchihuitl: two rings on side `i`. */
function jewel(m: Mesher, at: P, i: number, s: number, inner: string) {
	const turn: P = [0, i % 2 ? Math.PI / 2 : 0, 0]
	m.add(ring, at, C.blue, { turn, scale: [s * 0.8, s * 0.8, s * 0.5] })
	m.detail(() =>
		m.add(ring, at, inner, { turn, scale: [s * 0.35, s * 0.35, s * 0.7] }),
	)
}

/** The cult image at the back of the chamber, glimpsed through the door. */
function idol(m: Mesher, floor: number, north: boolean) {
	const skin = north ? C.blue : C.ochre
	m.box([14.1, floor, 0], [1.6, 1, 4.6], C.stucco, { top: C.red })
	m.box([14.2, floor + 1, 0], [1.1, 0.5, 1.7], north ? C.white : C.blue)
	m.frustum([14.4, floor + 1.5, 0], [0.8, 1.2], [0.6, 0.9], 1.3, skin)
	m.box([13.9, floor + 1.5, 0], [0.8, 0.35, 1.3], C.black)
	m.add(ball, [14.3, floor + 3.15, 0], north ? C.blue : '#c9a23c', {
		scale: [0.75, 0.75, 0.75],
	})
	m.box([14.4, floor + 3.45, 0], [0.4, 0.7, 1.3], north ? C.white : C.blue)
	m.detail(() => {
		for (const e of [-1, 1]) {
			m.add(ring, [13.92, floor + 3.22, e * 0.17], north ? C.white : C.black, {
				turn: [0, Math.PI / 2, 0],
				scale: [0.26, 0.26, 0.4],
			})
			m.add(cone, [14.5, floor + 4.3, e * 0.35], north ? C.white : C.jade, {
				scale: [0.25, 0.8, 0.25],
			})
		}
	})
}

function shrine(m: Mesher, z: number, north: boolean) {
	const half = 8.8
	const wall = north ? C.blue : C.red
	const trim = north ? C.white : C.black
	const floor = TOP + 0.81
	const head = floor + 4.6
	const eaves = floor + 6.2
	m.at(0, 0, z, 0, () => {
		m.box([16, TOP, 0], [16, 0.81, half * 2 + 1.6], C.shade, { top: C.floor })
		for (let i = 0; i < 2; i++)
			m.box([7.83 - i * 0.35, TOP, 0], [0.35, 0.54 - i * 0.27, 7], C.stucco)
		// Chamber: back mass, two thick sides, lintel over the open front.
		m.box([19, floor, 0], [8, 6.2, half * 2], wall)
		for (const s of [-1, 1]) {
			m.box([12, floor, (s * (half + 3.2)) / 2], [6, 6.2, half - 3.2], wall)
			// Painted pillars: banded low, Tlaloc's eyes or a skull above.
			m.box([8.75, floor, s * 3.9], [0.55, 4.6, 1.4], north ? C.white : C.black)
			for (let i = 0; i < 4; i++)
				m.box(
					[8.45, floor + 0.05, s * 3.9 - 0.52 + i * 0.35],
					[0.06, 2.3, 0.17],
					north ? C.black : C.red,
				)
			m.box([8.45, floor + 2.4, s * 3.9], [0.07, 0.25, 1.42], C.ochre)
			if (north)
				for (const e of [-1, 1])
					m.add(ring, [8.42, floor + 3.6, s * 3.9 + e * 0.33], C.blue, {
						turn: [0, Math.PI / 2, 0],
						scale: [0.6, 0.6, 0.6],
					})
			else skull(m, [8.4, floor + 3.6, s * 3.9], -Math.PI / 2, 1.7)
			m.box([8.96, floor, s * 6.7], [0.1, 1.1, 4.1], trim)
			m.box([16, floor, s * (half + 0.04)], [14, 1.1, 0.1], trim)
			m.box([16, floor + 1.25, s * (half + 0.04)], [14, 0.2, 0.1], C.ochre)
			// Upper framing band round the walls.
			m.box([16, floor + 4.9, s * (half + 0.04)], [14, 0.35, 0.1], trim)
			m.box([8.96, floor + 4.9, s * 6.7], [0.1, 0.35, 4.1], trim)
		}
		for (const [y, h] of [
			[floor, 1.1],
			[floor + 4.9, 0.35],
		] as const)
			m.box([23.04, y, 0], [0.1, h, half * 2], trim)
		m.box([12, head, 0], [6, eaves - head, 6.4], wall)
		m.made('timber', () =>
			m.box([8.85, head - 0.05, 0], [0.5, 0.55, 8.6], C.wood),
		)
		m.box([14.93, floor, 0], [0.1, 4.6, 6.4], C.dark)
		m.box([12, floor, 0], [6, 0.05, 6.4], C.tezontle)
		// Rolled curtain under the lintel.
		m.add(disc, [8.65, head - 0.35, 0], north ? C.white : C.red, {
			turn: [Math.PI / 2, 0, 0],
			scale: [0.45, 6.2, 0.45],
		})
		idol(m, floor, north)

		m.box([16, eaves, 0], [15, 0.35, half * 2 + 1], trim)
		m.box([16, eaves + 0.35, 0], [15.4, 0.55, half * 2 + 1.4], C.stucco)
		// The tall upper storey of wood and lime above the chamber.
		const y0 = eaves + 0.9
		const y1 = 43.2
		const low = rect([9.6, 22.4, -8.4, 8.4], y0)
		const high = rect([11.2, 20.8, -6.8, 6.8], y1)
		m.loft(low, high, north ? C.white : C.black, C.floor)
		for (let i = 0; i < 4; i++) {
			const face = side(low, high, i)
			if (north) {
				const n = Math.round(face.length / 1.5)
				for (let k = 0; k < n; k++)
					face.panel(m, [(k + 0.25) / n, (k + 0.75) / n], [0.24, 1], C.blue)
				face.panel(m, [0, 1], [0.18, 0.23], C.black, 0.09)
				const dots = Math.round(face.length / 1.7)
				for (let k = 0; k < dots; k++)
					jewel(m, face.at((k + 0.5) / dots, 0.09, 0.08), i, 1, C.red)
			} else {
				face.panel(m, [0, 1], [0, 0.13], C.red)
				face.panel(m, [0, 1], [0.86, 1], C.red)
				const n = Math.round(face.length / 1.6)
				for (let row = 0; row < 3; row++)
					for (let k = 0; k < n; k++)
						skull(
							m,
							face.at((k + 0.5) / n, 0.27 + row * 0.23, 0.08),
							Math.PI - (i * Math.PI) / 2,
							1.45,
						)
			}
		}
		m.box([16, y1, 0], [10.2, 0.45, 14.2], north ? C.blue : C.red)
		const merlons = north ? NORTH_MERLONS : SOUTH_MERLONS
		let count = 0
		const put = (x: number, mz: number, turn: number) => {
			const i = count++ % 3
			const color = north ? (i % 2 ? C.blue : C.white) : i % 2 ? C.white : C.red
			m.add(merlons[i]!, [x, y1 + 0.43, mz], color, { turn: [0, turn, 0] })
		}
		for (let i = 0; i < 9; i++)
			for (const x of [11.2, 20.8]) put(x, -6.7 + i * 1.675, Math.PI / 2)
		for (let i = 1; i < 6; i++)
			for (const mz of [-6.8, 6.8]) put(11.2 + i * 1.6, mz, 0)
	})
}

/** Reclining figure with a vessel on its belly, his head turned to the stair. */
function chacmool(m: Mesher, at: P) {
	m.at(...at, 0, () =>
		m.made('stone', () => {
			m.box([0, 0, 0], [1.1, 0.25, 2.2], C.basalt)
			m.box([0, 0.25, 0.15], [0.65, 0.4, 0.8], C.blue)
			m.add(ball, [0, 0.78, -0.45], C.red, {
				turn: [0.5, 0, 0],
				scale: [0.66, 0.65, 0.9],
			})
			for (const x of [-0.2, 0.2]) {
				m.add(ball, [x, 0.72, 0.62], C.blue, {
					turn: [-0.75, 0, 0],
					scale: [0.28, 0.26, 0.85],
				})
				m.box([x, 0.25, 0.9], [0.24, 0.55, 0.22], C.red)
			}
			m.box([-0.02, 1.02, -0.8], [0.5, 0.5, 0.44], C.red)
			m.box([0, 1.52, -0.8], [0.62, 0.3, 0.55], C.white)
			m.box([-0.29, 1.2, -0.8], [0.06, 0.1, 0.36], C.black)
			m.add(disc, [-0.12, 0.96, -0.05], C.white, {
				scale: [0.55, 0.18, 0.55],
			})
			m.detail(() => {
				for (const e of [-1, 1]) {
					m.add(ring, [-0.3, 1.36, -0.8 + e * 0.11], C.blue, {
						turn: [0, Math.PI / 2, 0],
						scale: [0.18, 0.18, 0.4],
					})
					m.box([-0.34, 0.66, -0.25 + e * 0.12], [0.12, 0.12, 0.45], C.red)
				}
			})
		}),
	)
}

function summit(m: Mesher) {
	const n = -12.4
	const s = -n
	shrine(m, n, true)
	shrine(m, s, false)
	chacmool(m, [3.4, TOP, n])
	// Techcatl, the stone of sacrifice, near the head of the stair.
	m.made('stone', () => {
		m.box([-1.6, TOP, s], [1.2, 0.15, 1.2], C.basalt)
		m.frustum([-1.6, TOP + 0.15, s], [0.75, 0.75], [0.5, 0.5], 0.8, C.tezontle)
		// Durán: beside it stood a figure of Coyolxauhqui.
		m.box([-1.4, TOP, s + 2.6], [0.45, 1.3, 1.2], C.basalt)
		m.add(disc, [-1.66, TOP + 0.75, s + 2.6], C.ochre, {
			turn: [0, 0, Math.PI / 2],
			scale: [0.85, 0.08, 0.85],
		})
	})
	m.box([-1.6, TOP + 0.95, s], [0.52, 0.04, 0.52], C.blood)
	m.box([-2.5, TOP, s + 0.15], [1.7, 0.035, 0.9], C.blood)
	for (const [z, north] of [
		[n, true],
		[s, false],
	] as const)
		for (const e of [-1, 1]) brazier(m, [4.6, TOP, z + e * 6.2], north, 1.25)
	// The great snakeskin drum that Díaz describes beside the idols.
	m.made('timber', () =>
		m.add(disc, [5.4, TOP + 0.95, s - 3.4], C.wood, { scale: [1.3, 1.9, 1.3] }),
	)
	m.add(disc, [5.4, TOP + 1.93, s - 3.4], '#b7a878', {
		scale: [1.4, 0.1, 1.4],
	})
}

function bodies(m: Mesher) {
	const rand = random(114)
	for (let i = 0; i < 4; i++) {
		const y0 = PLATFORM + i * TIER
		const y1 = y0 + TIER
		const lip = y1 - 0.55
		const inset = i * 3.5
		const front = stairX(y0) + 5
		const high = rect(
			[front + 1.55, 37 - inset, -34.1 + inset, 34.1 - inset],
			lip,
		)
		const low = rect([front, 38.5 - inset, -35.6 + inset, 35.6 - inset], y0)
		m.made('stone', () => m.loft(low, high, '#d8ccb4'))
		m.box(
			[(front + 1.55 + 37 - inset) / 2, lip, 0],
			[37 - inset - front - 1.55 + 0.5, 0.55, 68.7 - inset * 2],
			C.stucco,
			{ top: C.floor },
		)
		// The north half carries a second moulding; the south half does not.
		for (const [face, u] of [
			[0, [0, 1]],
			[1, [0, 0.5]],
			[3, [0.5, 1]],
		] as [number, [number, number]][]) {
			const f = side(low, high, face)
			f.panel(m, u, [0.72, 0.82], C.shade, 0.14)
			f.panel(m, u, [0.83, 0.87], C.red, 0.1)
		}
		for (let face = 0; face < 4; face++) {
			const f = side(low, high, face)
			// Red foot line round sides and back.
			if (face !== 3) f.panel(m, [0, 1], [0, 0.07], i ? C.red : C.blood)
			m.detail(() => {
				const n = Math.round(f.length / 2.2)
				for (let k = 0; k < n; k++) {
					const p = f.at((k + 0.5) / n, 0.15 + rand() * 0.5, 0.06)
					if (face === 3 && Math.abs(p[2]) < 24) continue
					// Rough tenoned stones: the hill Coatepec.
					m.made('stone', () =>
						m.add(bead, p, C.basalt, {
							turn: [rand(), rand(), rand()],
							scale: [0.55, 0.45, 0.55],
						}),
					)
					if (k % 3 === 1 && face !== 3)
						jewel(m, f.at((k + 1) / n, 0.45, 0.07), face, 1, C.red)
				}
			})
			if (face === 3) continue
			const turn =
				face === 0 ? -Math.PI / 2 : face === 2 ? Math.PI / 2 : Math.PI
			const heads = 2
			for (let k = 0; k < heads; k++) {
				const p = f.at((k + 0.5) / heads, 0.28, -0.1)
				m.detail(() => serpent(m, p, turn, 0.55, p[2] < 0 ? C.blue : C.ochre))
			}
		}
		// Heads on the front margins beside the stairs.
		m.detail(() => {
			for (const z of [-1, 1])
				serpent(
					m,
					[front + 0.4, y0 + 1.6, z * (29.4 - inset * 0.75)],
					0,
					0.59,
					z < 0 ? C.blue : C.ochre,
				)
		})
	}
}

function stairs(m: Mesher) {
	const rand = random(1519)
	const riser = RISE / STEPS
	const treads = [C.stucco, C.tread, '#ddd2bc']
	const knee = PLATFORM + RISE * 0.84
	const kneeX = stairX(knee) - 0.8
	for (const sign of [-1, 1]) {
		const z = sign * 11.7
		const accent = sign < 0 ? C.blue : C.red
		for (let i = 0; i < STEPS; i++) {
			const y = PLATFORM + i * riser
			const x = stairX(y)
			const next = stairX(y + riser)
			const color = treads[Math.floor(rand() * treads.length)]!
			const step = (a: [number, number], b: [number, number]) =>
				m.face(
					[
						[a[0], a[1], z - 9.6],
						[a[0], a[1], z + 9.6],
						[b[0], b[1], z + 9.6],
						[b[0], b[1], z - 9.6],
					],
					color,
				)
			step([x, y], [x, y + riser])
			step([x, y + riser], [next, y + riser])
			// Blood run down Huitzilopochtli's stair, fading on the way.
			if (sign > 0 && rand() < 0.15 + (i / STEPS) * 0.8)
				m.box(
					[
						x + 0.08,
						y + riser,
						z + 0.7 + Math.sin(i * 0.17) * 0.6 + (rand() - 0.5) * 1.4,
					],
					[0.2, 0.035, 0.15 + rand() * (0.3 + (i / STEPS) * 1.3)],
					i > 80 ? C.blood : '#a9735c',
				)
		}
		for (const e of [-1, 1]) {
			const az = z + e * 10.55
			const cut = (x: number, y: number) =>
				rect([x, -4, az - 0.95, az + 0.95], y)
			m.loft(cut(FOOT - 0.8, PLATFORM), cut(kneeX, knee), C.shade)
			// The balustrade steepens into a block at the top.
			m.loft(cut(kneeX, knee), cut(kneeX + 0.9, TOP), accent, C.floor)
			m.box(
				[(kneeX - 3) / 2 + 0.2, TOP, az],
				[-3.6 - kneeX, 1.1, 2.1],
				C.stucco,
			)
			m.box(
				[(kneeX - 3) / 2 + 0.2, TOP + 1.1, az],
				[-3.4 - kneeX, 0.25, 2.3],
				accent,
			)
			bearer(m, [-4.8, TOP + 1.35, az], accent)
			serpent(
				m,
				[FOOT - 1.7, PLATFORM, az],
				0,
				1.15,
				sign < 0 ? C.blue : C.ochre,
			)
		}
	}
}

/** The dismembered moon goddess lying at the foot of the southern stair. */
function coyolxauhqui(m: Mesher, [x, y, z]: P) {
	m.made('stone', () => {
		m.add(disc, [x, y + 0.12, z], '#b9a58c', { scale: [3.3, 0.24, 3.3] })
		const limb = (
			dx: number,
			dz: number,
			angle: number,
			length: number,
			color: string,
		) => m.box([x + dx, y + 0.2, z + dz], [length, 0.12, 0.3], color, { angle })
		limb(0.1, 0.05, 0.5, 1.1, C.ochre)
		for (const [dx, dz, a] of [
			[-0.8, -0.55, 0.9],
			[0.7, -0.8, -0.6],
			[-0.5, 0.85, -0.8],
			[0.85, 0.65, 0.7],
		] as const) {
			limb(dx, dz, a, 0.9, C.ochre)
			limb(dx * 1.35, dz * 0.9, a + 1.4, 0.6, C.ochre)
			limb(dx * 0.75, dz * 0.75, a + 1.57, 0.4, C.red)
		}
		m.add(ball, [x - 0.9, y + 0.28, z + 0.15], C.ochre, {
			scale: [0.7, 0.3, 0.65],
		})
		m.add(ball, [x - 1.2, y + 0.28, z + 0.15], C.blue, {
			scale: [0.35, 0.28, 0.9],
		})
		m.add(ring, [x, y + 0.25, z], C.red, {
			turn: [Math.PI / 2, 0, 0],
			scale: [2.9, 2.9, 0.5],
		})
	})
}

function platform(m: Mesher) {
	m.loft(
		rect([-40.2, 40.4, -37.7, 37.7], 0),
		rect([-40.1, 40.3, -37.6, 37.6], PLATFORM),
		C.stucco,
		C.floor,
	)
	for (let i = 0; i < 4; i++)
		m.box(
			[-41.25 + i * 0.35, 0, 0],
			[0.7, (i + 1) * 0.3, 48],
			i % 2 ? C.shade : C.stucco,
		)
	for (const z of [-1, 1]) {
		m.box([-40.9, 0, z * 24.3], [1.8, PLATFORM + 0.05, 1], C.shade)
		body(m, z, z < 0 ? C.blue : C.ochre)
	}
	serpent(m, [-40.55, 0, 0], 0, 0.9, C.blue, C.ochre)
	// Heads set into the other three sides, each between two braziers.
	for (const [p, angle, north] of [
		[[6, 0.15, -37.7], -Math.PI / 2, true],
		[[40.4, 0.15, -18], Math.PI, true],
		[[40.4, 0.15, 18], Math.PI, false],
		[[6, 0.15, 37.7], Math.PI / 2, false],
	] as [P, number, boolean][])
		m.at(...p, angle, () => {
			serpent(m, [0.2, 0, 0], 0, 0.75, north ? C.blue : C.ochre)
			for (const e of [-1, 1]) brazier(m, [-0.5, -0.15, e * 2.1], north, 0.95)
		})

	// Altars of the Frogs (Tlaloc) and of the serpents (Huitzilopochtli).
	for (const z of [-11.7, 11.7]) {
		const north = z < 0
		m.box([-37.3, PLATFORM, z], [2.6, 0.55, 3.2], C.stucco)
		m.box(
			[-37.3, PLATFORM + 0.55, z],
			[2.9, 0.25, 3.5],
			north ? C.blue : C.ochre,
			{
				top: C.floor,
			},
		)
		m.made('stone', () => {
			if (!north) m.box([-37.3, PLATFORM + 0.8, z], [1.6, 0.35, 2.4], C.basalt)
			for (const e of [-1, 1]) {
				const at = z + e * 0.8
				if (!north) {
					m.add(ring, [-38.64, PLATFORM + 0.4, at], C.ochre, {
						turn: [0, Math.PI / 2, 0],
						scale: [0.6, 0.6, 0.5],
					})
					continue
				}
				m.add(ball, [-37.3, PLATFORM + 1.15, at], C.blue, {
					turn: [0, 0, -0.3],
					scale: [1.3, 0.75, 0.95],
				})
				for (const k of [-1, 1]) {
					m.add(ball, [-37.85, PLATFORM + 1.55, at + k * 0.25], C.white, {
						scale: [0.25, 0.25, 0.25],
					})
					m.add(ball, [-36.95, PLATFORM + 0.98, at + k * 0.45], C.blue, {
						scale: [0.8, 0.35, 0.3],
					})
				}
			}
		})
	}
	coyolxauhqui(m, [-33.6, PLATFORM, 11.7])
}

export const temploMayor: LandmarkModel = {
	draw(m) {
		platform(m)
		bodies(m)
		stairs(m)
		summit(m)
	},
	zones: [
		// Priests tending the fires, on the open terrace between stair and shrines.
		{
			x: 1.2,
			z: 0,
			w: 6,
			d: 9,
			y: TOP,
			people: 6,
			mix: { priest: 1 },
			still: 0.6,
			facing: Math.PI,
		},
		// Foot of the stairs: priests, a few lords and warriors on duty.
		{
			x: -36.5,
			z: 0,
			w: 3,
			d: 15,
			y: PLATFORM,
			people: 12,
			mix: { priest: 6, noble: 2, warrior: 2, porter: 1 },
			still: 0.4,
			facing: 0,
		},
	],
}
