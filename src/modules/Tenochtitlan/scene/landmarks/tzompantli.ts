import { LatheGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type Point = [number, number, number]
type Facing = readonly [x: number, z: number]

const BONE = ['#d8cbab', '#cfc09c', '#e0d5b9', '#c4b28d']
const SOCKET = '#3b3128'
const MORTAR = '#948871'
const PLASTER = '#e9e1d0'
const RED = '#96382a'

const FLOOR = 0.7
// INAH: post holes 25 cm across, in lines about 80 cm apart.
const PITCH = 0.8
const POSTS = 30
const ROWS = [-0.5, 1.5] as const
const RACK = ((POSTS - 1) * PITCH) / 2
const RODS = 11
const rodY = (i: number) => 1.5 + i * 0.37
const TOP = 6
// INAH / Arqueología Mexicana: the excavated tower grew to about 4.7 m across.
const RADIUS = 2.35
const TOWER = { x: 0.5, z: RACK + 0.4 + RADIUS }
const COURSES = 12
const COURSE = 0.24

// Counter-clockwise seen from the front: two jaw corners, cheek, crown, cheek.
const SKULL = [
	[-0.034, -0.095],
	[0.034, -0.095],
	[0.068, 0.042],
	[0, 0.092],
	[-0.068, 0.042],
] as const

/** A face looking along `facing`; `solid` adds the cranium behind it. */
function skull(
	m: Mesher,
	[x, y, z]: Point,
	[fx, fz]: Facing,
	color: string,
	solid: boolean,
) {
	const at = (u: number, v: number, o: number): Point => [
		x + fz * u + fx * o,
		y + v,
		z - fx * u + fz * o,
	]
	const front = SKULL.map(([u, v]) => at(u, v, 0.06))
	m.face(front, color)
	for (const side of [-0.029, 0.029])
		m.face(
			[
				at(side - 0.019, 0.028, 0.073),
				at(side, -0.01, 0.073),
				at(side + 0.019, 0.028, 0.073),
			],
			SOCKET,
		)
	if (!solid) return
	const back = at(0, 0.02, -0.11)
	front.forEach((p, i) => m.face([front[(i + 1) % 5]!, p, back], color))
}

function platform(m: Mesher, w: number, d: number) {
	const east = w / 2 - 0.66
	const centre = (east - w / 2) / 2
	const wide = east + w / 2
	m.box([centre, 0, 0], [wide, FLOOR, d - 0.1], PLASTER, { top: PLASTER })
	// Two steps up on the side that faces the Templo Mayor.
	for (const [i, out] of [0.66, 0.33].entries())
		m.box(
			[east + out / 2, i * 0.233, 0],
			[out, 0.233, d - 7],
			i ? PLASTER : PAINT.stuccoShade,
		)
	m.box([centre, 0, 0], [wide + 0.06, 0.16, d - 0.04], RED)
	m.box([centre, FLOOR - 0.14, 0], [wide + 0.08, 0.1, d - 0.02], RED)
	// Wear on the plaster along the rack.
	const next = random(24)
	m.made('earth', () => {
		for (let i = 0; i < 30; i++) {
			const x = (i % 2 ? ROWS[0] - 0.9 : ROWS[1] + 0.9) + (next() - 0.5)
			const z = (next() - 0.5) * RACK * 1.9
			const r = 0.12 + next() * 0.28
			m.round([x, FLOOR, z], r, r * 0.9, 0.01 + i * 0.0006, '#d6cbb6', {
				sides: 11,
			})
		}
	})
}

function rack(m: Mesher) {
	const next = random(1519)
	const bone = () => BONE[Math.floor(next() * BONE.length)]!
	for (const [row, x] of ROWS.entries()) {
		const facing: Facing = [row ? 1 : -1, 0]
		m.made('timber', () => {
			for (let i = 0; i < POSTS; i++) {
				const z = -RACK + i * PITCH
				const top = TOP + next() * 0.3
				m.box([x, FLOOR, z], [0.2, top - FLOOR, 0.2], PAINT.timber)
				m.detail(() =>
					m.round([x, FLOOR, z], 0.18, 0.15, 0.05, PAINT.stuccoShade, {
						sides: 8,
					}),
				)
			}
			for (let r = 0; r < RODS; r++)
				m.box([x, rodY(r) - 0.022, 0], [0.045, 0.045, RACK * 2], PAINT.timber)
			m.box([x, TOP - 0.3, 0], [0.26, 0.16, RACK * 2 + 0.5], PAINT.timber)
		})
		for (let i = 0; i < POSTS - 1; i++)
			for (let r = 0; r < RODS; r++) {
				const z = -RACK + (i + 0.5) * PITCH
				const y = rodY(r)
				// Seen from afar: the row of skulls as one bar, hidden inside them close up.
				const color = bone()
				const [a, b, lo, hi] = [z - 0.29, z + 0.29, y - 0.06, y + 0.065]
				const [w, e] = [x - 0.035, x + 0.035]
				const [lowEast, highEast, highWest, lowWest]: Point[][] = [
					[
						[e, lo, b],
						[e, lo, a],
					],
					[
						[e, hi, a],
						[e, hi, b],
					],
					[
						[w, hi, a],
						[w, hi, b],
					],
					[
						[w, lo, a],
						[w, lo, b],
					],
				]
				m.face([...lowEast!, ...highEast!], color)
				m.face([...lowWest!, highWest![1]!, highWest![0]!], color)
				m.face(
					[highWest![0]!, highWest![1]!, highEast![1]!, highEast![0]!],
					color,
				)
				m.detail(() => {
					for (let k = 0; k < 4; k++)
						skull(
							m,
							[x, y + (next() - 0.5) * 0.03, z + (k - 1.5) * 0.152],
							facing,
							bone(),
							true,
						)
				})
			}
	}
	const [a, b] = ROWS
	m.made('timber', () => {
		// Cross ties holding the two rows upright.
		for (let i = 1; i < POSTS; i += 3)
			m.box(
				[(a + b) / 2, TOP - 0.14, -RACK + i * PITCH],
				[b - a + 0.5, 0.12, 0.14],
				PAINT.timber,
			)
		// A ladder for setting and replacing skulls.
		m.detail(() => {
			const lean = (t: number) => 3.1 - t * 1.4
			for (let i = 1; i < 14; i++)
				m.box(
					[lean(i / 14), FLOOR + (i / 14) * 4.6, 4.4],
					[0.07, 0.05, 0.56],
					PAINT.timber,
				)
			for (const z of [4.1, 4.7]) {
				const rail = (x: number, y: number): Point[] => [
					[x - 0.05, y, z - 0.04],
					[x + 0.05, y, z - 0.04],
					[x + 0.05, y, z + 0.04],
					[x - 0.05, y, z + 0.04],
				]
				m.loft(rail(lean(0), FLOOR), rail(lean(1), FLOOR + 4.6), PAINT.timber)
			}
		})
	})
}

function tower(m: Mesher, z: number, seed: number) {
	const next = random(seed)
	const top = FLOOR + COURSES * COURSE
	const sides = { sides: 32 }
	m.round(
		[TOWER.x, FLOOR, z],
		RADIUS + 0.18,
		RADIUS + 0.14,
		0.14,
		PLASTER,
		sides,
	)
	m.made('earth', () =>
		m.round([TOWER.x, FLOOR, z], RADIUS, RADIUS, top - FLOOR, MORTAR, sides),
	)
	m.round([TOWER.x, top, z], RADIUS + 0.16, RADIUS + 0.12, 0.2, PLASTER, {
		...sides,
		top: PAINT.paving,
	})
	const count = 64
	for (let row = 0; row < COURSES; row++)
		for (let i = 0; i < count; i++) {
			const angle = ((i + (row % 2) / 2) / count) * Math.PI * 2
			const out: Facing = [Math.cos(angle), Math.sin(angle)]
			const y = FLOOR + (row + 0.55) * COURSE + (next() - 0.5) * 0.02
			const color = BONE[Math.floor(next() * BONE.length)]!
			// From afar, a pale lozenge per skull on the mortar.
			const at = (u: number, v: number): Point => [
				TOWER.x + out[0] * (RADIUS + 0.03) + out[1] * u,
				y + v,
				z + out[1] * (RADIUS + 0.03) - out[0] * u,
			]
			m.face(
				[at(0, -0.09), at(0.065, 0.01), at(0, 0.085), at(-0.065, 0.01)],
				color,
			)
			const r = RADIUS + 0.015 + next() * 0.02
			m.detail(() =>
				skull(m, [TOWER.x + out[0] * r, y, z + out[1] * r], out, color, false),
			)
		}
}

function brazier(m: Mesher, x: number, z: number) {
	const lathe = new LatheGeometry(
		[
			[0, 0],
			[0.34, 0],
			[0.2, 0.34],
			[0.24, 0.55],
			[0.46, 0.95],
			[0.4, 0.95],
			[0, 0.82],
		].map(([r, y]) => new Vector2(r, y)),
		10,
	)
	m.add(lathe, [x, FLOOR, z], PLASTER)
	lathe.dispose()
	m.round([x, FLOOR + 0.6, z], 0.33, 0.38, 0.09, RED, { sides: 10 })
	m.round([x, FLOOR + 0.84, z], 0.34, 0.18, 0.08, SOCKET, { sides: 10 })
}

export const tzompantli: LandmarkModel = {
	draw(m, { w, d }) {
		platform(m, w, d)
		rack(m)
		tower(m, -TOWER.z, 7)
		tower(m, TOWER.z, 13)
		for (const z of [-9, 9]) brazier(m, 4.8, z)
	},
	zones: [
		// Temple servants tending the rack; not a place open to passers-by.
		{
			x: 3.6,
			z: -3,
			w: 1.4,
			d: 9,
			y: FLOOR,
			people: 4,
			mix: { priest: 1 },
			still: 0.5,
			facing: Math.PI,
		},
		{
			x: -3.6,
			z: 2,
			w: 3,
			d: 16,
			y: FLOOR,
			people: 2,
			mix: { priest: 1 },
			still: 0.3,
			facing: 0,
		},
	],
}
