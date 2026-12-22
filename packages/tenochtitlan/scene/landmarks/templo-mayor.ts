import {
	CatmullRomCurve3,
	Color,
	CylinderGeometry,
	ExtrudeGeometry,
	Shape,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from 'three'

import { random } from '../../city'
import { merlons, room } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]
type Rect = [x0: number, x1: number, z0: number, z1: number]

const C = {
	stucco: '#e9e1d0',
	/** The lime skin of the whole pyramid, weathered off white. */
	lime: '#e3dbc9',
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
	m.piece(
		sign < 0 ? 'serpent-blue-tongue' : 'serpent-ochre-tongue',
		[-39.1, PLATFORM, sign * 25],
		0,
		1.3,
	)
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

function summit(m: Mesher) {
	const n = -12.4
	const s = -n
	shrine(m, n, true)
	shrine(m, s, false)
	m.piece('chacmool', [3.4, TOP, n], 0, 1.1)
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
		for (const e of [-1, 1]) {
			m.piece(
				north ? 'brazier-tlaloc' : 'brazier-bow',
				[4.6, TOP, z + e * 6.2],
				0,
				1.3,
			)
			// The Coatlicue and her sisters, thought to have stood round the shrines.
			if (e < 0 === north) {
				m.piece('coatlicue', [5.2, TOP, z + e * 9.5])
				m.piece('coatlicue', [25, TOP, z + e * 10], Math.PI)
			}
		}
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
		m.loft(low, high, C.lime)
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
			// The lime has come off in places and shows the masonry.
			m.made('stone', () => {
				for (let k = 0; k < 5; k++) {
					const u = rand()
					const v = rand() < 0.6 ? 0.08 : 0.45
					const size = 0.5 + rand() * 1.1
					const edge = Array.from({ length: 7 }, (_, j) => {
						const a = (j / 7) * Math.PI * 2
						const r = size * (0.6 + rand() * 0.6)
						return f.at(
							Math.min(1, Math.max(0, u + (Math.cos(a) * r * 1.5) / f.length)),
							Math.max(0.01, v + (Math.sin(a) * r) / TIER),
							0.03,
						)
					})
					if (face === 3 && edge.some((p) => Math.abs(p[2]) < 23.5)) continue
					m.face(edge, '#b3a48c')
				}
			})
		}
	}
}

/** Runs of blood: place across the stair, half width at the top, how far down. */
const BLOOD = [
	[0.3, 1.5, 0.85],
	[-1.7, 0.45, 0.45],
	[2.2, 0.55, 0.6],
] as const

function stairs(m: Mesher) {
	const riser = RISE / STEPS
	const knee = PLATFORM + RISE * 0.84
	const kneeX = stairX(knee) - 0.8
	for (const sign of [-1, 1]) {
		const z = sign * 11.7
		const accent = sign < 0 ? C.blue : C.red
		for (let i = 0; i < STEPS; i++) {
			const y = PLATFORM + i * riser
			const x = stairX(y)
			const next = stairX(y + riser)
			const strip = (
				[ax, ay]: [number, number],
				[bx, by]: [number, number],
				[a0, a1]: [number, number],
				[b0, b1]: [number, number],
				color: string,
			) =>
				m.face(
					[
						[ax, ay, z + a0],
						[ax, ay, z + a1],
						[bx, by, z + b1],
						[bx, by, z + b0],
					],
					color,
				)
			const all: [number, number] = [-9.6, 9.6]
			strip([x, y], [x, y + riser], all, all, C.lime)
			// Feet have worn the middle of each tread pale.
			for (const [from, to, color] of [
				[-9.6, -3.4, C.tread],
				[-3.4, 3.4, '#ddd3bd'],
				[3.4, 9.6, C.tread],
			] as const)
				strip([x, y + riser], [next, y + riser], [from, to], [from, to], color)
			if (sign < 0) continue
			// Blood run down Huitzilopochtli's stair, thinning and fading on the way.
			for (const [middle, half, end] of BLOOD) {
				const down = (STEPS - i) / STEPS
				if (down > end) continue
				const edge = (step: number): [number, number] => {
					const t = Math.min(1, (STEPS - step) / STEPS / end)
					const centre =
						middle +
						Math.sin(step * 0.05 + middle) * 0.3 +
						Math.sin(step * 0.13 + middle * 3) * 0.1
					const wide =
						half *
						(1 - t) ** 0.7 *
						(1 +
							0.16 * Math.sin(step * 0.19 + middle * 5) +
							0.08 * Math.sin(step * 0.47))
					return [centre - wide, centre + wide]
				}
				const color = `#${new Color(C.blood).lerp(new Color(C.lime), (down / end) * 0.75).getHexString()}`
				strip(
					[x - 0.02, y],
					[x - 0.02, y + riser],
					edge(i),
					edge(i + 0.5),
					color,
				)
				strip(
					[x - 0.02, y + riser + 0.012],
					[next, y + riser + 0.012],
					edge(i + 0.5),
					edge(i + 1),
					color,
				)
			}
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
			m.piece('bearer', [-4.8, TOP + 1.35, az])
			m.piece(
				sign < 0 ? 'serpent-blue' : 'serpent-plumed',
				[FOOT - 1.7, PLATFORM, az],
				0,
				1.6,
			)
		}
	}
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
	m.piece('serpent-half', [-40.55, 0, 0], 0, 1.4)
	// Heads set into the other three sides, each between two braziers.
	for (const [p, angle, north] of [
		[[6, 0.15, -37.7], -Math.PI / 2, true],
		[[40.4, 0.15, -18], Math.PI, true],
		[[40.4, 0.15, 18], Math.PI, false],
		[[6, 0.15, 37.7], Math.PI / 2, false],
	] as [P, number, boolean][])
		m.at(...p, angle, () => {
			m.piece(north ? 'viper-blue' : 'viper-ochre', [0, 0, 0], 0, 1.4)
			for (const e of [-1, 1])
				m.piece(north ? 'brazier-tlaloc' : 'brazier-bow', [
					-0.85,
					-0.15,
					e * 2.1,
				])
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
				m.piece('frog', [-37.3, PLATFORM + 0.8, at], 0, 1.15)
			}
		})
	}
	// Rooms at the western corners of the platform.
	for (const s of [-1, 1])
		m.at(-32.5, PLATFORM, s * 32.5, 0, () => {
			room(m, [0, 0], [8, 7.5], 3.6, 'w')
			m.box([0, 3.1, 0], [8.2, 0.25, 7.7], s < 0 ? C.blue : C.red)
			for (const e of [-1, 1]) merlons(m, [e * 3.3, -3], [e * 3.3, 3], 3.6, 2)
		})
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
