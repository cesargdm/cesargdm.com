import {
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	TorusGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type Point = [number, number, number]

const C = {
	lime: '#e9e1d0',
	grime: '#cfc2a8',
	floor: '#d3c7ad',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	stone: '#8d8172',
	rock: '#766b5e',
	rockDark: '#5d544a',
	dark: '#1f1a16',
	soot: '#6d6153',
	paper: '#e6dfce',
	hide: '#b59a72',
}

// Pyramid: four tiers of 2 m, stair of 28 risers on the west.
const TIER = 2
const TOP = TIER * 4
const FOOT = -3
const HEAD = 4.4
const STEPS = 28
const STAIR = 8.4

/** The Yopi cone: pointed, banded red and white, with two forked ribbons. */
function cone(m: Mesher, x: number, y: number, z: number, s: number) {
	for (let i = 0; i < 5; i++)
		m.round(
			[x, y + i * 0.36 * s, z],
			0.5 * s * (1 - i / 5),
			0.5 * s * (1 - (i + 1) / 5),
			0.36 * s,
			i % 2 ? C.paper : C.red,
			{ sides: 10 },
		)
	m.round([x, y - 0.1 * s, z], 0.58 * s, 0.58 * s, 0.12 * s, C.paper, {
		sides: 10,
	})
	for (const side of [-1, 1])
		for (const fork of [-1, 1])
			m.box(
				[x, y - 0.9 * s, z + side * (0.55 + fork * 0.07) * s],
				[0.04, (fork > 0 ? 0.95 : 0.8) * s, 0.12 * s],
				side > 0 ? C.red : C.paper,
			)
}

/** Paper banner on a pole, red and white halves, topped by a small cone. */
function standard(m: Mesher, x: number, y: number, z: number, high: number) {
	m.made('timber', () =>
		m.round([x, y, z], 0.07, 0.05, high, PAINT.timber, { sides: 6 }),
	)
	for (let i = 0; i < 4; i++)
		m.box(
			[x, y + high - 2.2 + i * 0.45, z + 0.42],
			[0.04, 0.45, 0.7],
			i % 2 ? C.paper : C.red,
		)
	cone(m, x, y + high, z, 0.6)
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0.001, 0],
		[0.42, 0],
		[0.38, 0.12],
		[0.22, 0.5],
		[0.24, 0.6],
		[0.48, 0.98],
		[0.5, 1.1],
		[0.38, 1.1],
		[0.32, 0.98],
		[0.001, 0.98],
	].map(([r, up]) => new Vector2(r, up))
	m.add(new LatheGeometry(profile, 10), [x, y, z], C.lime)
	m.round([x, y + 0.5, z], 0.27, 0.27, 0.11, C.red, { sides: 10 })
	m.round([x, y + 0.99, z], 0.32, 0.18, 0.08, C.dark, { sides: 8 })
}

function pyramid(m: Mesher) {
	for (let i = 0; i < 4; i++) {
		const front = -2 + i * 1.8
		const back = 21 - i * 1.4
		const half = 13 - i * 1.8
		const y = i * TIER
		m.frustum(
			[(front + back) / 2, y, 0],
			[back - front, half * 2],
			[back - front - 1, half * 2 - 1],
			TIER - 0.45,
			C.lime,
		)
		// Projecting cornice with a painted band under it.
		const x = (front + back) / 2
		m.box(
			[x, y + TIER - 0.45, 0],
			[back - front - 0.85, 0.12, half * 2 - 0.85],
			C.red,
		)
		m.box(
			[x, y + TIER - 0.33, 0],
			[back - front - 0.55, 0.33, half * 2 - 0.55],
			C.grime,
			{ top: C.floor },
		)
		m.box([x, y, 0], [back - front + 0.12, 0.22, half * 2 + 0.12], C.soot)
	}
	// Stone spouts that drain each tier, with the stain under them.
	for (let i = 0; i < 4; i++) {
		const x = 21 - i * 1.4
		for (const z of [-1, 1].map((side) => side * (9 - i * 1.6))) {
			m.made('stone', () =>
				m.box([x - 0.1, (i + 1) * TIER - 0.62, z], [0.8, 0.18, 0.3], C.stone),
			)
			m.detail(() =>
				m.face(
					[
						[x + 0.02, i * TIER + 0.22, z + 0.2],
						[x + 0.02, i * TIER + 0.22, z - 0.25],
						[x - 0.33, (i + 1) * TIER - 0.65, z - 0.12],
						[x - 0.33, (i + 1) * TIER - 0.65, z + 0.12],
					],
					C.grime,
				),
			)
		}
	}
	const rise = TOP / STEPS
	const tread = (HEAD - FOOT) / STEPS
	m.made('stone', () => {
		for (let i = 0; i < STEPS; i++) {
			const x = FOOT + i * tread
			m.box(
				[(x + HEAD + 0.6) / 2, i * rise, 0],
				[HEAD + 0.6 - x, rise, STAIR],
				i % 2 ? '#b9ab98' : '#c9bca6',
			)
		}
	})
	// Balustrades: the slope, then a vertical block at the head.
	for (const side of [-1, 1]) {
		const z0 = side * (STAIR / 2)
		const z1 = side * (STAIR / 2 + 0.9)
		const [a, b] = [Math.min(z0, z1), Math.max(z0, z1)]
		const profile: [number, number][] = [
			[FOOT - 0.1, 0],
			[FOOT - 0.1, 0.45],
			[HEAD - 0.9, TOP - 0.7],
			[HEAD - 0.9, TOP + 0.9],
			[HEAD + 0.5, TOP + 0.9],
			[HEAD + 0.5, 0],
		]
		const at = (z: number) => profile.map(([x, y]): Point => [x, y, z])
		m.face(at(b).reverse(), C.lime)
		m.face(at(a), C.lime)
		profile.forEach(([x, y], i) => {
			const [nx, ny] = profile[(i + 1) % profile.length]!
			m.face(
				[
					[x, y, a],
					[x, y, b],
					[nx, ny, b],
					[nx, ny, a],
				],
				i === 1 ? C.red : C.lime,
			)
		})
		m.box([HEAD - 0.2, TOP + 0.9, (a + b) / 2], [1.6, 0.18, 1.05], C.red)
		cone(m, HEAD - 0.2, TOP + 1.16, (a + b) / 2, 0.8)
		brazier(m, -4.2, 0, side * 6)
		brazier(m, 5.5, TOP, side * 5.8)
		standard(m, 4.9, TOP, side * 7, 3.6)
	}
}

/** The shrine on top, door to the west, with its tall Yopi roof. */
function temple(m: Mesher) {
	const y = TOP
	m.box([11.6, y, 0], [8.8, 0.3, 10.8], C.grime, { top: C.floor })
	const floor = y + 0.3
	const wall = 2.7
	m.box([15.1, floor, 0], [0.8, wall, 9.6], C.lime)
	for (const side of [-1, 1]) {
		m.box([11.4, floor, side * 4.4], [6.6, wall, 0.8], C.lime)
		// Front wall either side of the door, red dado and painted jambs.
		m.box([8.45, floor, side * 2.8], [0.7, wall, 2.4], C.lime)
		m.box([8.07, floor, side * 2.95], [0.06, 0.9, 2.15], C.red)
		m.box([11.4, floor, side * 4.82], [6.7, 0.9, 0.06], C.red)
		m.made('timber', () =>
			m.box([8.45, floor, side * 1.5], [0.8, wall, 0.22], PAINT.timber),
		)
	}
	m.box([11.5, floor, 0], [6.4, 0.04, 8], C.soot)
	// Back of the room in shadow, an altar with the god's cone and rattle staff.
	m.box([14.66, floor, 0], [0.06, wall, 8], C.dark)
	m.box([13.9, floor, 0], [1.2, 0.9, 2.2], C.red)
	cone(m, 13.9, floor + 1.9, 0, 0.7)
	m.made('timber', () => {
		m.round([13.5, floor, 1.6], 0.05, 0.05, 2.3, PAINT.timber, { sides: 6 })
		m.round([13.5, floor + 1.7, 1.6], 0.13, 0.13, 0.45, C.ochre, { sides: 8 })
		m.box([8.45, floor + wall, 0], [0.9, 0.3, 3.8], PAINT.timber)
	})
	const eave = floor + wall + 0.3
	m.box([11.6, floor + wall, 0], [7.8, 0.3, 9.6], C.lime)
	m.box([11.6, eave, 0], [8.3, 0.22, 10.1], C.red)
	// Tall battered roof in red and white courses, ending in the great cone.
	for (let i = 0; i < 5; i++)
		m.frustum(
			[11.9, eave + 0.22 + i * 0.36, 0],
			[6.2 - i * 1.05, 8.2 - i * 1.4],
			[5.5 - i * 1.05, 7.2 - i * 1.4],
			0.36,
			i % 2 ? C.lime : C.red,
		)
	cone(m, 11.9, eave + 2.1, 0, 0.72)
	// Painted cones along the closed back of the shrine.
	for (const z of [-3, 0, 3])
		for (let i = 0; i < 4; i++)
			m.box(
				[15.53, floor + 0.5 + i * 0.4, z],
				[0.05, 0.4, 0.9 - i * 0.24],
				i % 2 ? C.ochre : C.red,
			)
	for (const side of [-1, 1]) {
		for (const x of [8.3, 15]) cone(m, x, eave + 1.2, side * 4.4, 0.62)
	}
}

/** Netlatiloyan: a small man-made cave of rough stone, its mouth to the west. */
function cave(m: Mesher) {
	const rand = random(1425)
	const z = -11.6
	const boulder = (x: number, y: number, bz: number, s: number) =>
		m.add(
			new IcosahedronGeometry(s, 0),
			[x, y, bz],
			rand() < 0.5 ? C.rock : C.rockDark,
			{
				turn: [rand() * 3, rand() * 3, rand() * 3],
				scale: [1, 0.72 + rand() * 0.25, 1],
			},
		)
	m.made('stone', () => {
		// Jambs, lintel rock and the mound behind; the mouth stays open.
		for (const side of [-1, 1])
			for (let k = 0; k < 4; k++)
				boulder(
					-6.6 + rand() * 0.3 + k * 0.12,
					0.35 + k * 0.6,
					z + side * (1.65 - k * 0.12),
					0.72,
				)
		for (let k = -2; k <= 2; k++)
			boulder(-6.2 + rand() * 0.3, 2.75 - Math.abs(k) * 0.14, z + k * 0.62, 0.7)
		for (let i = 0; i < 60; i++) {
			const u = rand()
			const side = rand() * 2 - 1
			const x = -5.2 + u * 4
			const out = Math.abs(side)
			// Keep the passage clear near the front.
			const y =
				out < 0.4 && x < -3.4
					? 2.6 + rand() * 0.5
					: 0.3 + rand() * 3 * (1 - out * 0.8)
			boulder(x, y, z + side * 2.8, 0.75 + rand() * 0.45)
		}
		m.box([-3.2, 0, z], [0.3, 2.4, 2.4], C.dark)
	})
	m.box([-4.8, 0, z], [3.2, 0.05, 2], C.dark)
	m.detail(() => {
		m.made('plant', () => {
			for (let i = 0; i < 26; i++)
				m.add(
					new IcosahedronGeometry(0.22 + rand() * 0.2, 0),
					[-5 + rand() * 3.4, 2.9 + rand() * 0.7, z + (rand() - 0.5) * 3.4],
					i % 2 ? '#4c5a2c' : '#66702f',
					{ scale: [1, 0.5, 1] },
				)
		})
		// Covered jars set by the mouth.
		for (const [dz, s] of [
			[2.6, 0.34],
			[3.2, 0.26],
		] as const) {
			m.made('earth', () =>
				m.add(new IcosahedronGeometry(s, 1), [-7, s * 0.9, z + dz], '#a1633f'),
			)
			m.round([-7, s * 1.75, z + dz], s * 0.55, s * 0.5, 0.08, C.hide, {
				sides: 10,
			})
		}
	})
}

/** Temalacatl on its round stepped platform. Empty: the feast is in spring. */
function temalacatl(m: Mesher) {
	const x = -13.5
	m.made('stone', () => {
		for (let i = 0; i < 3; i++)
			m.round([x, i * 0.3, 0], 4.6 - i * 0.6, 4.55 - i * 0.6, 0.3, C.grime, {
				sides: 32,
				top: C.floor,
			})
		m.round([x, 0.9, 0], 1.3, 1.27, 0.42, C.stone, { sides: 32 })
		// Sun disc carved on the face, pierced in the middle for the rope.
		for (const [r, tube] of [
			[1.16, 0.05],
			[0.82, 0.04],
			[0.42, 0.05],
		] as const)
			m.add(new TorusGeometry(r, tube, 4, 32), [x, 1.33, 0], C.rockDark, {
				turn: [Math.PI / 2, 0, 0],
			})
		m.round([x, 1.32, 0], 0.24, 0.24, 0.035, C.dark, { sides: 14 })
		m.box([x, 1.35, 0], [0.09, 0.08, 0.56], C.stone)
	})
	m.round([x, 1.02, 0], 1.32, 1.32, 0.16, C.red, { sides: 32 })
	m.detail(() => {
		for (let i = 0; i < 8; i++)
			m.at(x, 1.32, 0, (i / 8) * Math.PI * 2, () => {
				m.face(
					[
						[0.83, 0.02, 0.17],
						[1.13, 0.02, 0],
						[0.83, 0.02, -0.17],
					],
					C.ochre,
				)
				m.box([0.63, 0, 0], [0.16, 0.04, 0.16], C.blue, { angle: 0.8 })
			})
		for (let i = 0; i < 24; i++)
			m.at(x, 0, 0, (i / 24) * Math.PI * 2, () =>
				m.box([1.31, 1.04, 0], [0.04, 0.12, 0.16], C.paper),
			)
	})
}

/** Upright huehuetl and the two-toned slit drum on its cradle. */
function drums(m: Mesher, x: number, z: number) {
	m.made('timber', () => {
		for (let i = 0; i < 3; i++) {
			const a = (i / 3) * Math.PI * 2
			m.box(
				[x + Math.cos(a) * 0.28, 0, z + Math.sin(a) * 0.28],
				[0.18, 0.35, 0.18],
				PAINT.timber,
			)
		}
		m.round([x, 0.35, z], 0.4, 0.44, 0.85, PAINT.timber, { sides: 14 })
		m.round([x, 0.7, z], 0.44, 0.45, 0.14, C.red, { sides: 14 })
		m.round([x, 1.2, z], 0.47, 0.47, 0.07, C.hide, { sides: 14 })
		for (const side of [-1, 1])
			m.box([x + 1.6, 0, z + side * 0.35], [0.5, 0.4, 0.14], PAINT.timber)
		m.add(
			new CylinderGeometry(0.22, 0.22, 1.1, 10),
			[x + 1.6, 0.6, z],
			'#5a3a26',
			{ turn: [Math.PI / 2, 0, 0] },
		)
		for (const side of [-1, 1])
			m.box([x + 1.6, 0.81, z + side * 0.17], [0.09, 0.03, 0.26], C.dark)
	})
}

export const yopico: LandmarkModel = {
	draw(m) {
		pyramid(m)
		temple(m)
		cave(m)
		temalacatl(m)
		drums(m, -10, 10.5)
		for (const z of [-7.5, 7.5]) standard(m, -20, 0, z, 4.6)
		for (const z of [-5.5, 5.5]) standard(m, -13.5, 0, z, 4)
		m.detail(() => {
			// Wear of the paving: slabs of slightly different lime round the stone.
			const rand = random(14)
			for (let i = 0; i < 90; i++) {
				const x = -21 + rand() * 16
				const z = -8 + rand() * 24
				if (Math.hypot(x + 13.5, z) < 5.6) continue
				m.box(
					[x, 0, z],
					[0.6 + rand(), 0.035, 0.6 + rand()],
					i % 3 ? C.floor : C.grime,
				)
			}
		})
	},
	zones: [
		// Priests tending the fires above and the drums below; few others.
		{
			x: 6,
			z: 0,
			w: 1.6,
			d: 6,
			y: TOP,
			people: 2,
			mix: { priest: 1 },
			still: 0.6,
		},
		{
			x: -9,
			z: 13.5,
			w: 6,
			d: 3,
			y: 0,
			people: 3,
			mix: { priest: 1 },
			still: 0.7,
		},
		{
			x: -20,
			z: 0,
			w: 2.6,
			d: 10,
			y: 0,
			people: 4,
			mix: { priest: 2, noble: 1, warrior: 1 },
			still: 0.4,
		},
	],
}
