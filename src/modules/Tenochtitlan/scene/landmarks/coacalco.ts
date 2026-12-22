import {
	BoxGeometry,
	CatmullRomCurve3,
	ConeGeometry,
	CylinderGeometry,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector3,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Sahagún: Coacalco was a barred room "like a prison" for the gods of conquered towns.
// Durán, Historia ch. 58: Motecuhzoma II's Coateocalli, within the precinct of Huitzilopochtli.
const C = {
	stucco: '#e9e1d0',
	shade: '#d6cab0',
	floor: '#cabda2',
	roof: '#d9cdb2',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	black: '#2b2421',
	dim: '#4a372b',
	timber: '#6b4a2f',
	basalt: '#6f6a63',
	sandstone: '#c3b193',
	andesite: '#9d8178',
	greenstone: '#5f7f68',
	clay: '#a66a48',
	clayLight: '#c49a72',
	white: '#f1ece0',
	green: '#47705a',
}

/** Floor of the platform. */
const P = 1.6
/** Courtyard wall, and the hall up to its roof beams. */
const WALL = 2.3
const HALL = 4.4
/** Line of the wooden grille. */
const FRONT = 4

const ball = new SphereGeometry(1, 6, 4)
const cone = new ConeGeometry(1, 1, 5)
const tube = new CylinderGeometry(1, 1, 1, 6)
const ring = new TorusGeometry(1, 0.28, 4, 8)

/** A box given by its edges. */
function block(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z0: number,
	z1: number,
	color: string,
	top?: string,
) {
	m.box(
		[(x0 + x1) / 2, y0, (z0 + z1) / 2],
		[x1 - x0, y1 - y0, z1 - z0],
		color,
		{ top },
	)
}

/** A feathered serpent's head with open jaws, looking along local +x. */
function serpentHead(m: Mesher, s: number) {
	m.made('stone', () => {
		const part = (
			x: number,
			y: number,
			z: number,
			w: number,
			h: number,
			d: number,
			color: string,
		) => m.box([x * s, y * s, z * s], [w * s, h * s, d * s], color)
		part(0.15, 0, 0, 0.9, 0.2, 0.66, C.basalt)
		part(0.05, 0.2, 0, 0.6, 0.2, 0.56, C.red)
		m.frustum(
			[0.2 * s, 0.4 * s, 0],
			[1.05 * s, 0.72 * s],
			[0.75 * s, 0.56 * s],
			0.34 * s,
			C.green,
		)
		// Snout curled up, forked tongue hanging over the lower jaw.
		part(0.7, 0.62, 0, 0.18, 0.24, 0.4, C.green)
		part(0.66, 0.2, 0, 0.3, 0.06, 0.2, C.red)
		for (const side of [-1, 1]) {
			m.add(ball, [0.28 * s, 0.66 * s, side * 0.34 * s], C.white, {
				scale: [0.13 * s, 0.13 * s, 0.08 * s],
			})
			m.add(ball, [0.31 * s, 0.66 * s, side * 0.41 * s], C.black, {
				scale: [0.06 * s, 0.06 * s, 0.04 * s],
			})
			part(0.22, 0.76, side * 0.29, 0.5, 0.1, 0.16, C.ochre)
			m.add(cone, [0.55 * s, 0.31 * s, side * 0.22 * s], C.white, {
				turn: [Math.PI, 0, 0],
				scale: [0.06 * s, 0.22 * s, 0.06 * s],
			})
			// Collar of feathers.
			for (let i = 0; i < 3; i++)
				m.add(
					cone,
					[-0.4 * s, (0.25 + i * 0.2) * s, side * 0.34 * s],
					i % 2 ? C.ochre : C.green,
					{
						turn: [0, 0, 1.75 - i * 0.2],
						scale: [0.13 * s, 0.6 * s, 0.07 * s],
					},
				)
		}
	})
}

/** An undulating feathered body between two points at the foot of a wall. */
function serpentBody(
	m: Mesher,
	from: readonly [number, number],
	to: readonly [number, number],
) {
	const length = Math.hypot(to[0] - from[0], to[1] - from[1])
	const waves = Math.max(2, Math.round(length / 3))
	const curve = new CatmullRomCurve3(
		Array.from({ length: waves * 4 + 1 }, (_, i) => {
			const t = i / (waves * 4)
			return new Vector3(
				from[0] + (to[0] - from[0]) * t,
				0.42 + Math.sin((i * Math.PI) / 2) * 0.17,
				from[1] + (to[1] - from[1]) * t,
			)
		}),
	)
	const geometry = new TubeGeometry(curve, waves * 8, 0.2, 5)
	m.made('stone', () => m.add(geometry, [0, 0, 0], C.green))
	geometry.dispose()
	m.detail(() => {
		const angle = Math.atan2(-(to[1] - from[1]), to[0] - from[0])
		for (let i = 1; i < waves * 9; i++) {
			const p = curve.getPoint(i / (waves * 9))
			m.at(p.x, p.y, p.z, angle, () => {
				m.box([0, 0.15, 0], [0.22, 0.11, 0.2], i % 2 ? C.ochre : C.blue)
				m.box([0, -0.06, 0], [0.09, 0.12, 0.46], C.red)
			})
		}
	})
}

type God =
	| 'huastec'
	| 'mixtec'
	| 'matlatzinca'
	| 'totonac'
	| 'zapotec'
	| 'camaxtli'

/** A captured image on its plinth, looking along -x turned by `turn`. */
function idol(m: Mesher, x: number, y: number, z: number, god: God, turn = 0) {
	m.at(x, y, z, Math.PI + turn, () => {
		block(m, -0.7, 0.7, 0, 0.45, -0.75, 0.75, C.stucco)
		block(m, -0.76, 0.76, 0.45, 0.6, -0.81, 0.81, C.red, C.shade)
		// From here local +x is the way the image looks.
		m.at(0, 0.6, 0, 0, () => figure(m, god))
		m.detail(() => {
			// A little offering left at its feet: copal bowl and paper.
			m.round([0.55, 0.6, 0.45], 0.1, 0.16, 0.12, C.clay, { sides: 7 })
			block(m, 0.76, 0.79, 0.12, 0.45, -0.35, 0.1, C.white)
		})
	})
}

function figure(m: Mesher, god: God) {
	const orb = (
		x: number,
		y: number,
		z: number,
		scale: [number, number, number],
		color: string,
	) => m.add(ball, [x, y, z], color, { scale })
	const eyes = (x: number, y: number, z = 0) => {
		for (const side of [-1, 1])
			block(
				m,
				x - 0.02,
				x + 0.02,
				y,
				y + 0.05,
				z + side * 0.09 - 0.035,
				z + side * 0.09 + 0.035,
				C.black,
			)
		block(m, x - 0.02, x + 0.02, y - 0.12, y - 0.08, z - 0.08, z + 0.08, C.dim)
	}
	const legs = (color: string, h: number) => {
		for (const side of [-1, 1]) {
			const z = side * 0.14
			m.round([0, 0, z], 0.09, 0.11, h, color, { sides: 7 })
			block(m, -0.1, 0.22, 0, 0.08, z - 0.09, z + 0.09, color)
		}
	}
	const arms = (color: string, y: number) => {
		for (const side of [-1, 1]) {
			m.add(tube, [0.05, y, side * 0.32], color, {
				turn: [side * -0.18, 0, 0.25],
				scale: [0.07, 0.55, 0.07],
			})
			orb(0.14, y - 0.3, side * 0.36, [0.08, 0.08, 0.08], color)
		}
	}
	m.made('stone', () => {
		switch (god) {
			case 'huastec': {
				// Pale sandstone, conical cap, half-round fan behind the head.
				const s = C.sandstone
				legs(s, 0.5)
				m.frustum([0, 0.5, 0], [0.26, 0.4], [0.28, 0.52], 0.55, s)
				arms(s, 0.83)
				orb(0.02, 1.22, 0, [0.17, 0.19, 0.17], s)
				eyes(0.19, 1.24)
				for (let i = 0; i < 9; i++) {
					const a = ((i - 4) / 4) * 1.5
					m.add(
						new BoxGeometry(0.08, 0.34, 0.13),
						[-0.13, 1.3 + Math.cos(a) * 0.27, Math.sin(a) * 0.3],
						i % 2 ? s : C.white,
						{ turn: [a, 0, 0] },
					)
				}
				block(m, -0.14, 0.17, 1.36, 1.45, -0.19, 0.19, C.shade)
				m.round([0, 1.45, 0], 0.14, 0.02, 0.45, s, { sides: 9 })
				for (const side of [-1, 1])
					m.add(ring, [0.02, 1.14, side * 0.2], C.shade, {
						scale: [0.07, 0.07, 0.07],
					})
				break
			}
			case 'mixtec': {
				// Seated, painted, with a tall fan of plumes.
				block(m, -0.3, 0.32, 0, 0.22, -0.38, 0.38, C.greenstone)
				for (const side of [-1, 1])
					orb(0.22, 0.32, side * 0.2, [0.22, 0.14, 0.15], C.greenstone)
				m.frustum([-0.05, 0.22, 0], [0.34, 0.46], [0.28, 0.52], 0.55, C.red)
				arms(C.greenstone, 0.55)
				orb(0, 0.96, 0, [0.2, 0.2, 0.2], C.ochre)
				eyes(0.2, 0.98)
				block(m, -0.16, 0.2, 1.1, 1.24, -0.27, 0.27, C.blue)
				for (let i = 0; i < 7; i++) {
					const a = ((i - 3) / 3) * 0.95
					m.add(
						cone,
						[-0.08, 1.2 + Math.cos(a) * 0.34, Math.sin(a) * 0.4],
						i % 2 ? C.green : C.red,
						{ turn: [a, 0, 0], scale: [0.05, 0.68, 0.11] },
					)
				}
				for (const side of [-1, 1])
					orb(0, 0.92, side * 0.23, [0.05, 0.09, 0.09], C.blue)
				break
			}
			case 'matlatzinca': {
				// Coltzin, the bent one: a crooked seated body hung with paper.
				const s = C.andesite
				block(m, -0.32, 0.34, 0, 0.3, -0.34, 0.34, s)
				for (const side of [-1, 1]) {
					const z = side * 0.17
					block(m, 0.05, 0.34, 0.3, 0.72, z - 0.1, z + 0.1, s)
				}
				m.add(tube, [-0.06, 0.66, 0.05], s, {
					turn: [0.3, 0, -0.2],
					scale: [0.23, 0.72, 0.23],
				})
				orb(0.08, 1.14, -0.12, [0.2, 0.19, 0.19], s)
				eyes(0.28, 1.15, -0.12)
				block(m, -0.1, 0.24, 1.3, 1.42, -0.34, 0.1, C.white)
				for (const z of [-0.36, 0.12])
					block(m, -0.02, 0.06, 0.82, 1.32, z - 0.08, z + 0.08, C.white)
				block(m, 0.17, 0.22, 0.36, 0.86, -0.08, 0.14, C.white)
				break
			}
			case 'totonac': {
				// Fired clay with broad headdress and the ball player's yoke.
				const s = C.clayLight
				m.made('earth', () => {
					legs(s, 0.55)
					m.frustum([0, 0.55, 0], [0.36, 0.48], [0.28, 0.5], 0.52, s)
					m.add(ring, [0.03, 0.62, 0], C.greenstone, {
						turn: [Math.PI / 2, 0, 0],
						scale: [0.24, 0.29, 0.5],
					})
					arms(s, 0.86)
					orb(0.02, 1.25, 0, [0.19, 0.2, 0.2], s)
					eyes(0.21, 1.27)
					block(m, -0.14, 0.14, 1.4, 1.62, -0.46, 0.46, s)
					block(m, -0.12, 0.16, 1.62, 1.72, -0.34, 0.34, C.ochre)
					for (const side of [-1, 1])
						m.add(ring, [0.03, 1.17, side * 0.26], C.red, {
							scale: [0.09, 0.09, 0.09],
						})
				})
				break
			}
			case 'zapotec': {
				// Urn-like seated Cocijo: a mask and headdress far too big for him.
				const s = C.basalt
				m.round([-0.1, 0, 0], 0.32, 0.32, 0.9, s, { sides: 10 })
				for (const side of [-1, 1])
					orb(0.16, 0.16, side * 0.2, [0.2, 0.14, 0.17], s)
				arms(s, 0.56)
				block(m, 0, 0.3, 0.75, 1.15, -0.24, 0.24, s)
				eyes(0.31, 0.99)
				block(m, 0.28, 0.4, 0.82, 0.94, -0.16, 0.16, C.red)
				block(m, 0.34, 0.39, 0.55, 0.86, -0.06, 0.06, C.red)
				block(m, -0.1, 0.28, 1.15, 1.32, -0.44, 0.44, C.shade)
				for (let i = -2; i <= 2; i++) {
					const z = i * 0.17
					const high = 1.62 - Math.abs(i) * 0.08
					block(
						m,
						-0.06,
						0.12,
						1.32,
						high,
						z - 0.07,
						z + 0.07,
						i % 2 ? C.red : s,
					)
				}
				break
			}
			case 'camaxtli':
			default: {
				// Tlaxcala's hunting god: red and white stripes, black eye mask, bow.
				for (let i = 0; i < 5; i++) {
					const color = i % 2 ? C.red : C.white
					for (const side of [-1, 1])
						m.round([0, i * 0.11, side * 0.14], 0.095, 0.095, 0.11, color, {
							sides: 7,
						})
					const y = 0.55 + i * 0.11
					block(m, -0.14, 0.14, y, y + 0.11, -0.25, 0.25, color)
				}
				block(m, -0.17, 0.17, 0.5, 0.66, -0.28, 0.28, C.ochre)
				arms(C.white, 0.86)
				orb(0.02, 1.26, 0, [0.18, 0.2, 0.18], C.white)
				block(m, 0.14, 0.215, 1.24, 1.33, -0.17, 0.17, C.black)
				for (let i = -2; i <= 2; i++)
					m.add(cone, [-0.04, 1.62, i * 0.09], i % 2 ? C.white : C.black, {
						turn: [i * 0.22, 0, 0],
						scale: [0.04, 0.42, 0.07],
					})
				m.made('timber', () =>
					m.round([0.2, 0.05, 0.42], 0.025, 0.025, 1.5, C.timber, { sides: 5 }),
				)
				break
			}
		}
	})
}

/** A stepped merlon standing on `y`, thin along local x. */
function merlon(m: Mesher, x: number, y: number, z: number, angle: number) {
	m.at(x, y, z, angle, () => {
		block(m, -0.14, 0.14, 0, 0.3, -0.5, 0.5, C.stucco)
		block(m, -0.14, 0.14, 0.3, 0.6, -0.32, 0.32, C.stucco)
		block(m, -0.14, 0.14, 0.6, 0.9, -0.15, 0.15, C.red)
	})
}

/** Courtyard wall with red dado, blue frieze and small merlons. */
function courtWall(m: Mesher, x0: number, x1: number, z0: number, z1: number) {
	const band = (y0: number, y1: number, proud: number, color: string) =>
		block(m, x0 - proud, x1 + proud, y0, y1, z0 - proud, z1 + proud, color)
	band(P, P + 0.8, 0.05, C.red)
	band(P + 0.8, P + WALL - 0.45, 0, C.stucco)
	band(P + WALL - 0.45, P + WALL - 0.2, 0.05, C.blue)
	band(P + WALL - 0.2, P + WALL, 0.1, C.stucco)
	const alongX = x1 - x0 > z1 - z0
	const length = alongX ? x1 - x0 : z1 - z0
	const count = Math.floor(length / 1.9)
	for (let i = 0; i < count; i++) {
		const t = ((i + 0.5) / count) * length
		m.at(
			alongX ? x0 + t : (x0 + x1) / 2,
			P + WALL,
			alongX ? (z0 + z1) / 2 : z0 + t,
			alongX ? Math.PI / 2 : 0,
			() => {
				block(m, -0.16, 0.16, 0, 0.22, -0.36, 0.36, C.stucco)
				block(m, -0.16, 0.16, 0.22, 0.45, -0.18, 0.18, C.red)
			},
		)
	}
}

function platform(m: Mesher) {
	const x0 = -14.8
	const x1 = 17.1
	const z = 16.1
	const cx = (x0 + x1) / 2
	const w = x1 - x0
	m.made('stone', () =>
		m.box([cx, 0, 0], [w + 0.3, 0.2, z * 2 + 0.3], C.basalt),
	)
	m.frustum([cx, 0.2, 0], [w, z * 2], [w - 0.5, z * 2 - 0.5], 0.85, C.stucco)
	m.box([cx, 1.05, 0], [w - 0.2, 0.12, z * 2 - 0.2], C.stucco)
	m.box([cx, 1.17, 0], [w - 0.4, 0.3, z * 2 - 0.4], C.red)
	m.box([cx, 1.47, 0], [w, P - 1.47, z * 2], C.stucco, { top: C.floor })

	// West stair between balustrades that end in serpent heads.
	const tread = 0.29
	const foot = x0 - 6 * tread
	for (let i = 0; i < 6; i++) {
		const y = (i * P) / 6
		const high = y + P / 6 - (i === 5 ? 0.01 : 0)
		const color = i % 2 ? C.shade : C.stucco
		block(m, foot + i * tread, x0 + 0.3, y, high, -4.5, 4.5, color)
	}
	for (const side of [-1, 1]) {
		const zz = side * 4.95
		const run = (from: number, y: number) =>
			[
				[from, y, zz - 0.42],
				[x0 + 0.3, y, zz - 0.42],
				[x0 + 0.3, y, zz + 0.42],
				[from, y, zz + 0.42],
			] as [number, number, number][]
		m.loft(run(foot, 0), run(x0 - 0.3, P + 0.1), C.stucco)
		block(m, x0 - 0.4, x0 + 0.4, P + 0.1, P + 0.6, zz - 0.48, zz + 0.48, C.red)
		m.at(foot - 0.15, 0, zz, Math.PI, () => serpentHead(m, 1.05))
		// Bodies along the platform foot; heads rear at the west corners.
		serpentBody(m, [x0 - 0.15, side * 15.2], [x0 - 0.15, side * 5.6])
		serpentBody(m, [x1 - 0.5, side * (z + 0.15)], [x0 + 0.2, side * (z + 0.15)])
		m.at(x0 - 0.6, 0, side * 15.9, Math.PI - side * 0.6, () =>
			serpentHead(m, 0.95),
		)
	}
	serpentBody(m, [x1 + 0.15, 15.6], [x1 + 0.15, -15.6])
}

function court(m: Mesher) {
	courtWall(m, -14.3, 2.2, -15.6, -14.9)
	courtWall(m, -14.3, 2.2, 14.9, 15.6)
	courtWall(m, -14.3, -13.6, -14.9, -3.6)
	courtWall(m, -14.3, -13.6, 3.6, 14.9)
	for (const side of [-1, 1]) {
		const jamb = (y0: number, y1: number, half: number, color: string) => {
			const z = side * 3.45
			block(m, -13.95 - half, -13.95 + half, y0, y1, z - half, z + half, color)
		}
		jamb(P, P + 3.1, 0.52, C.stucco)
		jamb(P, P + 0.9, 0.58, C.red)
		jamb(P + 3.1, P + 3.35, 0.66, C.red)
		merlon(m, -13.95, P + 3.35, side * 3.45, 0)
		// Paper-hung standards beside the gate.
		const z = side * 5
		m.made('timber', () =>
			m.round([-14.1, P, z], 0.07, 0.05, 5.2, C.timber, { sides: 6 }),
		)
		const flag = z + side * 0.5
		block(m, -14.13, -14.07, P + 3, P + 4.8, flag - 0.42, flag + 0.42, C.white)
		block(
			m,
			-14.17,
			-14.03,
			P + 4.1,
			P + 4.35,
			flag - 0.45,
			flag + 0.45,
			C.blue,
		)
		m.add(ball, [-14.1, P + 5.35, z], C.green, { scale: [0.25, 0.4, 0.25] })
	}

	// Images with no room under the roof stand in the court, turned to the aisle.
	const north: God[] = ['huastec', 'totonac', 'camaxtli', 'mixtec']
	const south: God[] = ['mixtec', 'zapotec', 'huastec', 'matlatzinca']
	for (let i = 0; i < 4; i++) {
		const x = -10.6 + i * 3.5
		idol(m, x, P, -10.6, north[i]!, -Math.PI / 2)
		idol(m, x, P, 10.6, south[i]!, Math.PI / 2)
	}
	idol(m, -9, P, -6, 'zapotec')
	idol(m, -9, P, 6, 'matlatzinca')

	// The hearth of this house (Durán's "divine brazier").
	m.made('stone', () => {
		m.round([-5, P, 0], 1.25, 1.15, 0.3, C.basalt, { sides: 12 })
		m.round([-5, P + 0.3, 0], 0.8, 0.65, 0.5, C.stucco, { sides: 12 })
		m.round([-5, P + 0.8, 0], 0.7, 1, 0.45, C.red, { sides: 12 })
		m.round([-5, P + 1.25, 0], 0.85, 0.85, 0.04, C.black, { sides: 12 })
	})
	m.detail(() => {
		const rand = random(515)
		for (let i = 0; i < 9; i++)
			m.add(
				cone,
				[-5 + rand() - 0.5, P + 1.45, rand() - 0.5],
				i % 3 ? '#d9822b' : '#e5b54a',
				{ scale: [0.14, 0.3 + rand() * 0.35, 0.14] },
			)
		// Firewood, water jars and a broom against the walls.
		m.made('timber', () => {
			for (let i = 0; i < 12; i++)
				m.add(
					tube,
					[-11.5 + (i % 4) * 0.21, P + 0.1 + Math.floor(i / 4) * 0.18, -14.2],
					C.timber,
					{ turn: [Math.PI / 2, 0, 0], scale: [0.09, 1.2, 0.09] },
				)
			m.add(tube, [-6, P + 0.85, 14.65], C.timber, {
				turn: [0.25, 0, 0],
				scale: [0.03, 1.6, 0.03],
			})
		})
		m.made('plant', () =>
			m.round([-6, P, 14.45], 0.22, 0.05, 0.45, '#8c7a45', { sides: 7 }),
		)
		for (const [x, z] of [
			[-12.9, -13.8],
			[-12.2, -14],
			[-12.8, 13.9],
		] as const) {
			m.round([x, P, z], 0.18, 0.36, 0.4, C.clay, { sides: 9 })
			m.round([x, P + 0.4, z], 0.36, 0.14, 0.3, C.clay, { sides: 9 })
		}
		// Hand and splash grime on the dado.
		for (let i = 0; i < 24; i++) {
			const z = i % 2 ? -14.84 : 14.84
			const x = -13 + i * 0.6
			const high = P + 0.1 + rand() * 0.25
			block(
				m,
				x,
				x + 0.2 + rand() * 0.5,
				P,
				high,
				z - 0.02,
				z + 0.02,
				'#7d5443',
			)
		}
	})
}

function hall(m: Mesher) {
	const x1 = 16.8
	const z = 15.6
	const top = P + HALL
	const paint = (
		ax: number,
		bx: number,
		az: number,
		bz: number,
		proud: number,
	) => {
		const band = (y0: number, y1: number, color: string) =>
			block(m, ax - proud, bx + proud, y0, y1, az - proud, bz + proud, color)
		band(P, P + 0.9, C.red)
		band(P + 0.9, P + 1.1, C.ochre)
		band(top - 0.6, top - 0.3, C.blue)
	}

	// Back and end walls, painted outside, dim plaster within.
	block(m, x1 - 1, x1, P, top, -z + 1, z - 1, C.stucco)
	block(m, x1 - 1.04, x1 - 1, P, top, -z + 1, z - 1, C.dim)
	paint(x1 - 0.5, x1, -z + 1, z - 1, 0.04)
	for (const side of [-1, 1]) {
		const a = Math.min(side * z, side * (z - 1))
		block(m, 2.6, x1, P, top, a, a + 1, C.stucco)
		paint(2.6, x1, a, a + 1, 0.05)
		const inner = side * (z - 1.02)
		block(m, FRONT + 0.4, x1 - 1, P, top, inner - 0.02, inner + 0.02, C.dim)
	}
	block(m, FRONT - 0.4, x1 - 1, P, P + 0.03, -z + 1, z - 1, '#9d8c73')

	// Pillars with the wooden grille between them; the middle bay is the gate.
	const bays = 9
	const span = (z * 2 - 1.2) / bays
	for (let i = 0; i <= bays; i++) {
		const pz = -z + 0.6 + i * span
		const pillar = (y0: number, y1: number, half: number, color: string) =>
			block(m, FRONT - half, FRONT + half, y0, y1, pz - half, pz + half, color)
		pillar(P, top - 0.3, 0.45, C.stucco)
		pillar(P, P + 0.8, 0.5, C.red)
		pillar(top - 0.55, top - 0.3, 0.52, C.blue)
		if (i === bays) continue
		const a = pz + 0.45
		const b = pz + span - 0.45
		const gate = i === (bays - 1) / 2
		m.made('timber', () => {
			block(m, FRONT - 0.14, FRONT + 0.14, P + 2.9, P + 3.15, a, b, C.timber)
			const bars = Math.round((b - a) / 0.3)
			for (let k = 1; k < bars; k++) {
				const bz = a + ((b - a) * k) / bars
				const from = gate ? P + 3.15 : P
				block(
					m,
					FRONT - 0.045,
					FRONT + 0.045,
					from,
					top - 0.3,
					bz - 0.045,
					bz + 0.045,
					C.timber,
				)
			}
			if (gate) return
			for (const y of [0.15, 1.15, 2.1])
				block(
					m,
					FRONT - 0.075,
					FRONT + 0.075,
					P + y,
					P + y + 0.12,
					a,
					b,
					C.timber,
				)
		})
	}
	// Boxes have no underside, so the ceiling is its own face.
	m.made('timber', () =>
		m.face(
			[
				[FRONT - 0.9, top, -z - 0.3],
				[x1 + 0.3, top, -z - 0.3],
				[x1 + 0.3, top, z + 0.3],
				[FRONT - 0.9, top, z + 0.3],
			],
			C.timber,
		),
	)
	m.made('timber', () => {
		block(
			m,
			FRONT - 0.3,
			FRONT + 0.3,
			top - 0.3,
			top,
			-z + 0.1,
			z - 0.1,
			C.timber,
		)
		// Ceiling joists, seen through the bars.
		for (let jz = -z + 1.6; jz < z - 1; jz += 1.3)
			block(m, FRONT, x1 - 1, top - 0.26, top, jz - 0.11, jz + 0.11, C.timber)
	})

	// Stepped bench of captives along the back wall, more on the floor.
	block(m, x1 - 3.2, x1 - 1.05, P + 0.03, P + 0.5, -z + 1.1, z - 1.1, C.stucco)
	block(m, x1 - 3.24, x1 - 1.05, P + 0.5, P + 0.62, -z + 1.1, z - 1.1, C.red)
	const gods: God[] = [
		'mixtec',
		'huastec',
		'zapotec',
		'matlatzinca',
		'totonac',
		'camaxtli',
	]
	// Behind the bars, so only drawn up close.
	m.detail(() => {
		for (let i = 0; i < 10; i++)
			idol(m, x1 - 2.1, P + 0.62, -12.6 + i * 2.8, gods[i % 6]!)
		for (let i = 0; i < 8; i++) {
			const jz = (i < 4 ? -12 : 4.5) + (i % 4) * 2.5
			idol(m, 9, P + 0.03, jz, gods[(i * 5 + 1) % 6]!)
		}
	})

	// Roof slab, tablero frieze with stone discs, parapet and merlons.
	const roof = (y0: number, y1: number, proud: number, color: string) =>
		block(
			m,
			FRONT - 0.6 - proud,
			x1 + proud,
			y0,
			y1,
			-z - proud,
			z + proud,
			color,
		)
	roof(top, top + 0.35, 0.3, C.stucco)
	roof(top + 0.35, top + 0.55, 0.4, C.red)
	roof(top + 0.55, top + 1.6, 0.05, C.stucco)
	roof(top + 1.6, top + 1.8, 0.35, C.blue)
	roof(top + 1.8, top + 1.95, 0.45, C.stucco)
	const deck = top + 1.95
	block(m, FRONT - 0.5, x1 - 0.4, deck, deck + 0.05, -z + 0.4, z - 0.4, C.roof)
	block(m, FRONT - 1, FRONT - 0.5, deck, deck + 0.35, -z, z, C.red)
	block(m, x1 - 0.4, x1 + 0.1, deck, deck + 0.35, -z, z, C.red)
	for (const side of [-1, 1]) {
		const a = side * (z - 0.15) - 0.25
		block(m, FRONT - 0.5, x1 - 0.4, deck, deck + 0.35, a, a + 0.5, C.red)
		for (let i = 1; i < 8; i++)
			merlon(
				m,
				FRONT - 0.5 + i * 1.6,
				deck + 0.35,
				side * (z - 0.15),
				Math.PI / 2,
			)
	}
	for (let i = 0; i < 16; i++) {
		const mz = -z + 0.8 + (i * (z * 2 - 1.6)) / 15
		merlon(m, FRONT - 0.75, deck + 0.35, mz, 0)
		merlon(m, x1 - 0.15, deck + 0.35, mz, 0)
	}
	const disc = (x: number, zz: number, turn: number) =>
		m.at(x, top + 1.08, zz, turn, () =>
			m.made('stone', () => {
				m.add(tube, [0, 0, 0], C.ochre, {
					turn: [0, 0, Math.PI / 2],
					scale: [0.34, 0.1, 0.34],
				})
				m.detail(() =>
					m.add(tube, [0, 0, 0], C.blue, {
						turn: [0, 0, Math.PI / 2],
						scale: [0.17, 0.18, 0.17],
					}),
				)
			}),
		)
	for (let i = 0; i < 13; i++) {
		disc(FRONT - 0.66, -14.4 + i * 2.4, 0)
		disc(x1 + 0.06, -14.4 + i * 2.4, 0)
	}
	for (let i = 0; i < 5; i++)
		for (const side of [-1, 1])
			disc(5 + i * 2.6, side * (z + 0.06), Math.PI / 2)

	// Attic over the middle of the hall, with its own crest.
	block(m, 8.5, 14, deck, deck + 1.5, -5, 5, C.stucco)
	block(m, 8.35, 14.15, deck + 1.5, deck + 1.8, -5.15, 5.15, C.red)
	block(m, 8.4, 8.5, deck + 0.4, deck + 1.1, -4.4, 4.4, C.black)
	for (let i = -3; i <= 3; i++) {
		const jz = i * 1.2
		block(m, 8.34, 8.4, deck + 0.55, deck + 0.95, jz - 0.2, jz + 0.2, C.white)
		merlon(m, 8.6, deck + 1.8, i * 1.5, 0)
		merlon(m, 13.9, deck + 1.8, i * 1.5, 0)
	}

	m.detail(() => {
		m.made('timber', () => {
			for (let jz = -z + 1; jz < z - 0.5; jz += 1.1)
				block(
					m,
					FRONT - 0.95,
					FRONT - 0.6,
					top + 0.05,
					top + 0.25,
					jz - 0.1,
					jz + 0.1,
					C.timber,
				)
		})
		// Rain spouts at the back and the streaks under them.
		for (const sz of [-10, 0, 10]) {
			m.made('stone', () =>
				block(
					m,
					x1 + 0.1,
					x1 + 0.9,
					deck - 0.1,
					deck + 0.08,
					sz - 0.16,
					sz + 0.16,
					C.basalt,
				),
			)
			block(
				m,
				x1 + 0.05,
				x1 + 0.08,
				P + 1.2,
				top - 0.7,
				sz - 0.12,
				sz + 0.12,
				'#bcae92',
			)
		}
	})
}

export const coacalco: LandmarkModel = {
	draw(m) {
		platform(m)
		court(m)
		hall(m)
	},
	zones: [
		// Guards just inside the gate.
		{
			x: -12,
			z: 0,
			w: 1.8,
			d: 5,
			y: P,
			people: 3,
			mix: { warrior: 1 },
			still: 0.9,
		},
		// Priests and visiting lords between the hearth and the grille.
		{
			x: -0.5,
			z: 0,
			w: 5,
			d: 14,
			y: P,
			people: 7,
			mix: { priest: 4, noble: 2, porter: 1 },
			still: 0.5,
		},
		{
			x: 6.3,
			z: 0,
			w: 2.6,
			d: 20,
			y: P + 0.03,
			people: 3,
			mix: { priest: 1 },
			still: 0.7,
		},
	],
}
