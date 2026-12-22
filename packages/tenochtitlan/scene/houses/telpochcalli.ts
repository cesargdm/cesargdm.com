import { CylinderGeometry, OctahedronGeometry } from 'three'

import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

// The youths' house of a ward: Sahagún III app. 4-6 (sweeping, fire, firewood), Codex Mendoza f.61r-63r.

const STUCCO = '#e9e1d0'
const SHADE = '#d8cbb0'
const RED = '#96382a'
const OCHRE = '#c08a3a'
const BLUE = '#3f7f93'
const ROOF = '#c4ae8a'
const STONE = '#8d8274'
const EARTH = '#9b8161'
const TIMBER = '#6b4a2f'
const BARK = '#7d5f42'
const THATCH = '#a98a4f'
const DARK = '#241b15'
const OBSIDIAN = '#1f1d22'
const SKIN = '#8f5a3c'
const COTTON = '#ded3bb'
const LEAF = '#4f6b35'

/** Top of the yard and of the dormitory platform. */
const G = 0.06
const BASE = 0.8

const log = new CylinderGeometry(0.15, 0.15, 1.5, 4)
const disc = new CylinderGeometry(1, 1, 1, 6)
const clump = new OctahedronGeometry(1)

type Point = [number, number, number]

/** Upright disc facing -z: shields, targets, the mirror. */
function roundel(m: Mesher, at: Point, r: number, color: string, deep = 0.08) {
	m.add(disc, at, color, { turn: [Math.PI / 2, 0, 0], scale: [r, deep, r] })
}

/** Chimalli with its feather fringe. */
function shield(m: Mesher, [x, y, z]: Point, color: string, boss = false) {
	roundel(m, [x, y, z], 0.34, color)
	if (boss) roundel(m, [x, y, z - 0.05], 0.13, COTTON, 0.05)
	m.box([x, y - 0.56, z], [0.42, 0.24, 0.04], color === RED ? OCHRE : RED)
}

/** Macuahuitl standing on its grip: an oak paddle with obsidian down both edges. */
function club(m: Mesher, x: number, y: number, z: number) {
	m.box([x, y, z], [0.1, 0.9, 0.09], TIMBER)
	m.box([x, y + 0.32, z], [0.21, 0.54, 0.02], OBSIDIAN)
}

/** Practice arms: clubs leaning on a rail, shields hung at the ends. */
function rack(m: Mesher, x: number, z: number, color: string) {
	for (const side of [-1, 1])
		m.box([x + side * 1.6, G, z], [0.14, 1.55, 0.14], TIMBER)
	shield(m, [x + 1.6, 1.22, z - 0.13], color, true)
	m.box([x, 0.78, z + 0.1], [3.3, 0.09, 0.09], TIMBER)
	for (let i = 0; i < 4; i++) club(m, x - 0.9 + i * 0.6, G + 0.22, z)
}

/** A youth at drill, facing +x of his own frame: breechcloth, shield up, club raised. */
function fighter(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	color: string,
) {
	m.at(x, G, z, angle, () => {
		m.box([0.2, 0, -0.12], [0.16, 0.74, 0.16], SKIN)
		m.box([-0.22, 0, 0.14], [0.16, 0.74, 0.16], SKIN)
		m.box([0, 0.72, 0], [0.3, 0.2, 0.44], COTTON)
		m.box([0, 0.92, 0], [0.26, 0.52, 0.42], SKIN)
		m.add(clump, [0.02, 1.62, 0], SKIN, { scale: [0.19, 0.22, 0.19] })
		m.box([-0.04, 1.68, 0], [0.26, 0.14, 0.28], DARK)
		// Shield arm forward, club arm cocked over the shoulder.
		m.box([0.22, 1.16, -0.26], [0.42, 0.11, 0.11], SKIN)
		m.add(disc, [0.48, 1.18, -0.2], color, {
			turn: [0, 0, Math.PI / 2],
			scale: [0.3, 0.07, 0.3],
		})
		m.box([-0.12, 1.3, 0.28], [0.12, 0.36, 0.11], SKIN)
		club(m, -0.14, 1.46, 0.28)
	})
}

/** Firewood the youths brought down from the hills, stacked between two stakes. */
function firewood(m: Mesher, x: number, z: number) {
	for (let row = 0; row < 3; row++)
		for (let i = 0; i < 4 - row; i++)
			m.add(log, [x, G + 0.14 + row * 0.24, z + (i + row / 2) * 0.29], BARK, {
				turn: [0, 0, Math.PI / 2],
			})
	for (const end of [-0.22, 1.1])
		m.box([x, G, z + end], [0.1, 0.9, 0.1], TIMBER)
}

/** Momoztli of Tezcatlipoca, patron of the house: stone seat, mirror, fresh boughs. */
function altar(m: Mesher, x: number, z: number) {
	m.box([x, G, z], [2.2, 0.35, 1.8], STUCCO, { top: SHADE })
	m.box([x, G + 0.35, z + 0.1], [1.6, 0.35, 1.2], STUCCO, { top: RED })
	m.made('stone', () => {
		m.box([x, G + 0.7, z + 0.1], [0.8, 0.35, 0.55], STONE)
		m.box([x, G + 1.05, z + 0.32], [0.8, 0.8, 0.13], STONE)
		roundel(m, [x, G + 1.48, z + 0.22], 0.27, OCHRE, 0.05)
		roundel(m, [x, G + 1.48, z + 0.17], 0.19, OBSIDIAN, 0.05)
	})
	for (const side of [-1, 1]) {
		m.round([x + side * 0.85, G + 0.35, z - 0.55], 0.13, 0.24, 0.45, RED, {
			sides: 6,
			top: DARK,
		})
		m.made('plant', () =>
			m.add(clump, [x + side * 0.55, G + 0.88, z + 0.25], LEAF, {
				scale: [0.24, 0.45, 0.24],
			}),
		)
	}
}

/** Straw butt on a post, for darts thrown with the atlatl. */
function target(m: Mesher, x: number, z: number) {
	m.at(x, G, z, Math.PI / 2, () => {
		m.box([0, 0, 0.1], [0.14, 1.1, 0.14], TIMBER)
		m.made('thatch', () => roundel(m, [0, 1.3, 0], 0.55, THATCH, 0.22))
		roundel(m, [0, 1.3, -0.14], 0.22, RED, 0.04)
		m.box([0.14, 1.36, -0.45], [0.03, 0.03, 0.7], TIMBER)
	})
}

/** Low street wall on a stone footing, open in the north for the gate. */
function enclosure(m: Mesher, coping: string, cane = false) {
	m.made('earth', () => m.box([0, 0, 0], [23.8, G, 19.8], EARTH))
	const wall = (x: number, z: number, w: number, d: number) => {
		if (cane) {
			m.made('thatch', () => m.box([x, 0, z], [w, 1.3, d], THATCH))
			m.box([x, 1.05, z], [w + 0.08, 0.1, d + 0.08], TIMBER)
			return
		}
		m.made('stone', () => m.box([x, 0, z], [w + 0.1, 0.4, d + 0.1], STONE))
		m.box([x, 0.4, z], [w, 1, d], STUCCO)
		m.box([x, 1.4, z], [w + 0.14, 0.16, d + 0.14], coping)
	}
	for (const side of [-1, 1]) {
		wall(side * 6.85, -9.65, 9.9, 0.4)
		wall(side * 11.65, -3.9, 0.4, 11)
		// Painted gate posts.
		m.box([side * 1.75, 0, -9.65], [0.55, 2.1, 0.55], coping)
		m.box([side * 1.75, 2.1, -9.65], [0.72, 0.18, 0.72], STUCCO)
	}
}

/** The platform and its three steps up from the drill yard. */
function platform(m: Mesher) {
	m.made('stone', () => m.box([0, 0, 5.9], [23.2, BASE - 0.14, 7.8], STONE))
	m.box([0, BASE - 0.14, 5.9], [23.4, 0.14, 8], STUCCO, { top: SHADE })
	for (let i = 0; i < 2; i++)
		m.box(
			[0, 0, 1.45 + i * 0.14],
			[8, (BASE * (i + 1)) / 3, 0.9 - i * 0.28],
			i ? SHADE : STUCCO,
		)
}

/** Long sleeping hall: a wall of doorways behind a porch of square pillars. */
function dormitory(m: Mesher, band: string, thatch = false) {
	const H = 3
	const front = 4.9
	const back = 9.6
	const doors = [-8, -4, 0, 4, 8]
	const half = 10.8
	m.box(
		[0, BASE, (front + 0.45 + back) / 2],
		[half * 2, H, back - front - 0.45],
		STUCCO,
		{ top: ROOF },
	)
	let from = -half
	for (const x of [...doors, half + 0.65]) {
		const to = x - 0.65
		m.box([(from + to) / 2, BASE, front + 0.24], [to - from, 2.1, 0.48], STUCCO)
		m.face(
			[
				[from, BASE, front - 0.04],
				[from, BASE + 0.65, front - 0.04],
				[to, BASE + 0.65, front - 0.04],
				[to, BASE, front - 0.04],
			],
			band,
		)
		from = x + 0.65
	}
	m.box([0, BASE + 2.1, front + 0.23], [half * 2, H - 2.1, 0.5], STUCCO, {
		top: ROOF,
	})
	for (const x of doors) {
		m.box([x, BASE, front + 0.42], [1.3, 2.1, 0.02], DARK)
		m.box([x, BASE + 1.95, front + 0.2], [1.5, 0.16, 0.56], TIMBER)
	}
	// Pillars and the porch roof.
	for (let i = 0; i < 6; i++) {
		const x = (i / 5 - 0.5) * 21.2
		if (thatch) m.box([x, BASE, 2.5], [0.24, 2.4, 0.24], TIMBER)
		else {
			m.box([x, BASE, 2.5], [0.46, 2.4, 0.46], STUCCO)
			m.box([x, BASE, 2.5], [0.54, 0.65, 0.54], band)
		}
	}
	m.box([0, BASE + 2.4, 2.5], [21.8, 0.2, 0.36], TIMBER)
	if (thatch) {
		m.made('thatch', () => {
			const porch: Point[] = [
				[-11.3, BASE + 2.5, 1.9],
				[-11.3, BASE + 3.02, front],
				[11.3, BASE + 3.02, front],
				[11.3, BASE + 2.5, 1.9],
			]
			m.face(porch, THATCH)
			m.face(porch.toReversed(), BARK)
			m.frustum(
				[0, BASE + H, (front + back) / 2],
				[22.6, back - front + 0.7],
				[18, 0.3],
				2.3,
				THATCH,
			)
		})
		return
	}
	m.box([0, BASE + 2.6, (2.2 + front) / 2], [21.9, 0.22, front - 2.2], STUCCO, {
		top: ROOF,
	})
	m.box([0, BASE + 2.63, 2.19], [21.96, 0.16, 0.08], band)
	// Painted band and parapet.
	m.box([0, BASE + H - 0.12, (front + back) / 2], [21.8, 0.3, 4.9], band, {
		top: ROOF,
	})
	for (const z of [front + 0.14, back - 0.14])
		m.box([0, BASE + H + 0.18, z], [21.7, 0.4, 0.28], STUCCO)
	for (const side of [-1, 1])
		m.box(
			[side * 10.73, BASE + H + 0.18, (front + back) / 2],
			[0.28, 0.4, back - front - 0.56],
			STUCCO,
		)
	// Merlons over the street side of the hall.
	for (let i = 0; i < 7; i++)
		m.frustum(
			[(i - 3) * 3.4, BASE + H + 0.58, front + 0.14],
			[0.7, 0.24],
			[0.3, 0.24],
			0.55,
			band,
		)
}

/** Shields on the porch wall and the master's reed seat. */
function porch(m: Mesher, color: string) {
	for (const x of [-6, 6]) shield(m, [x, BASE + 1.6, 4.8], color)
	m.box([10, BASE, 3.9], [0.8, 0.3, 0.7], OCHRE)
	m.box([10, BASE + 0.3, 4.2], [0.8, 0.85, 0.12], OCHRE)
}

/** What every telpochcalli has in its yard. */
function yard(m: Mesher, color: string) {
	for (const side of [-1, 1]) rack(m, side * 4.4, -8.3, color)
	fighter(m, -7.6, -5.6, 0, RED)
	fighter(m, -6, -5.5, Math.PI, OCHRE)
	altar(m, 7.3, -0.3)
	firewood(m, 10.5, -1.4)
}

export const telpochcalli: HouseModel = {
	w: 24,
	d: 20,
	zones: [
		{
			x: 0.5,
			z: -3.4,
			w: 9,
			d: 7,
			y: G,
			people: 12,
			mix: { commoner: 65, warrior: 30, porter: 5 },
			still: 0.6,
			facing: -Math.PI / 2,
		},
		{
			x: 7.6,
			z: 3.7,
			w: 3,
			d: 1.6,
			y: BASE,
			people: 2,
			mix: { warrior: 100 },
			still: 1,
			facing: Math.PI / 2,
		},
	],
	variants: [
		// Flat-roofed house of a central ward.
		(m) => {
			enclosure(m, RED)
			platform(m)
			dormitory(m, RED)
			porch(m, RED)
			yard(m, OCHRE)
			for (const z of [-7.2, -4.6]) target(m, 10.4, z)
		},
		// Outer ward: thatch, timber posts, cane fence.
		(m) => {
			enclosure(m, TIMBER, true)
			platform(m)
			dormitory(m, OCHRE, true)
			porch(m, BLUE)
			yard(m, RED)
			firewood(m, 10.5, -4)
			target(m, 10.4, -7.2)
		},
		// Richer ward, with an arms store closing the west side of the yard.
		(m) => {
			enclosure(m, BLUE)
			platform(m)
			dormitory(m, BLUE)
			porch(m, OCHRE)
			yard(m, RED)
			m.box([-10.2, 0, -3.9], [2.9, 2.7, 8], STUCCO, { top: ROOF })
			m.box([-10.2, 2.25, -3.9], [3.1, 0.25, 8.2], BLUE)
			m.box([-10.2, 2.7, -3.9], [2.7, 0.3, 7.8], STUCCO, { top: ROOF })
			for (const z of [-5.9, -1.9]) {
				m.box([-8.74, G, z], [0.06, 1.95, 1.2], DARK)
				m.box([-8.72, 2.01, z], [0.14, 0.18, 1.5], TIMBER)
			}
			target(m, 10.4, -6)
		},
	],
	plain(m) {
		m.box([0, 0, 0], [23.8, G, 19.8], EARTH)
		m.box([0, 0, 5.9], [23.4, BASE, 8], STUCCO, { top: SHADE })
		m.box([0, BASE, 7.25], [21.8, 3.2, 4.7], STUCCO, { top: ROOF })
		m.box([0, BASE + 2.4, 3.5], [21.9, 0.4, 2.7], RED, { top: ROOF })
		for (const side of [-1, 1])
			m.box([side * 11.65, 0, -3.9], [0.4, 1.56, 11], STUCCO)
	},
}
