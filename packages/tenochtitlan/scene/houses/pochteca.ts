import { IcosahedronGeometry } from 'three'

import { random } from '../../city'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { SOOTY, ware } from './wares'

// A long-distance merchant's house (Sahagún, book 9): high bare walls outside,
// the goods, porters' gear and travellers' staves out of sight round the court.

const WHITE = '#e9e1d0'
const SHADE = '#d8cbb0'
const ROOF = '#c4ae8a'
const RED = '#96382a'
const OCHRE = '#c08a3a'
const BLUE = '#3f7f93'
const STONE = '#8d8274'
const TIMBER = '#6b4a2f'
const EARTH = '#9b8262'
const DARK = '#241b15'
const REED = '#bda268'
const COTTON = '#e4dac1'
const HIDE = '#8c7048'
const CACAO = '#5a3525'
const BLACK = '#211d1a'
const QUETZAL = '#2f7a55'
const PELT = '#c79a4c'
const WATER = '#3e5a55'

/** Court floor above the lot. */
const G = 0.2
/** Roof of the inner ranges, and the higher wall that hides them. */
const ROOM = 3
const WALL = 4.1
const DOOR = 2

const lump = new IcosahedronGeometry(1, 0)

type V = [number, number, number]

function quad(m: Mesher, a: V, b: V, c: V, e: V, color: string, both = false) {
	m.face([a, b, c, e], color)
	if (both) m.face([e, c, b, a], color)
}

/** Upright quad facing +z. */
function pane(
	m: Mesher,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	z: number,
	color: string,
) {
	quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color)
}

/** A flat-roofed range whose doorways face local +z, the court. */
function range(
	m: Mesher,
	[x, z]: [number, number],
	angle: number,
	len: number,
	depth: number,
	doors: number[],
	dado = RED,
) {
	const r = 0.7
	const front = depth / 2
	const half = 0.6
	m.at(x, G, z, angle, () => {
		m.box([0, 0, -r / 2], [len, ROOM, depth - r], WHITE, { top: ROOF })
		m.box([0, DOOR, front - r / 2], [len, ROOM - DOOR, r], WHITE, { top: ROOF })
		let from = -len / 2
		for (const door of [...doors, len / 2 + half]) {
			const to = door - half
			m.box(
				[(from + to) / 2, 0, front - r / 2],
				[to - from, DOOR, r - 0.02],
				WHITE,
			)
			pane(m, from, to, 0, 0.6, front + 0.03, dado)
			from = door + half
		}
		for (const door of doors) {
			pane(m, door - half, door + half, 0, DOOR, front - r + 0.04, DARK)
			m.box([door, DOOR - 0.14, front - 0.1], [1.45, 0.2, 0.28], TIMBER)
		}
		pane(m, -len / 2, len / 2, ROOM - 0.5, ROOM - 0.22, front + 0.03, dado)
	})
}

/** A run of the bare outer wall: stone footing, rain splash and a coping. */
function wall(m: Mesher, x0: number, x1: number, z0: number, z1: number) {
	const [w, d] = [x1 - x0, z1 - z0]
	const at = (y: number): V => [(x0 + x1) / 2, G + y, (z0 + z1) / 2]
	m.box(at(0), [w - 0.1, WALL, d - 0.1], WHITE)
	m.made('stone', () => m.box(at(0), [w, 0.5, d], STONE))
	m.made('earth', () => m.box(at(0.5), [w - 0.04, 0.45, d - 0.04], '#bfa888'))
	m.box(at(WALL), [w, 0.16, d], '#a98d6a')
}

/** The narrow street door, and the back gate to the water. */
function gate(m: Mesher, x: number, z: number, width: number) {
	const head = 2.1
	m.box([x, G + head, z], [width + 0.1, WALL - head, 0.4], WHITE)
	m.box([x, G + WALL, z], [width, 0.16, 0.5], '#a98d6a')
	m.box([x, G + head - 0.2, z], [width + 0.5, 0.22, 0.5], TIMBER)
	for (const s of [-1, 1])
		m.box([x + s * (width / 2 - 0.06), G, z], [0.16, head, 0.58], TIMBER)
	// Rolled mat: houses had no door leaf.
	m.made('thatch', () =>
		m.box([x, G + head - 0.46, z + 0.1], [width - 0.2, 0.24, 0.2], REED),
	)
}

/** Lot, bare walls, the ranges round the court, canal and landing behind. */
function shell(m: Mesher, dado: string) {
	m.made('earth', () => m.box([0, 0, -0.8], [22, G, 16.4], EARTH))
	quad(
		m,
		[-11, 0.04, 7.4],
		[-11, 0.04, 9],
		[11, 0.04, 9],
		[11, 0.04, 7.4],
		WATER,
	)
	m.made('stone', () => {
		m.box([0, 0, 7.4], [22, 0.3, 0.24], STONE)
		m.box([3, 0, 7.75], [3, 0.16, 0.6], STONE)
	})
	// Street front, door off centre so little is seen from outside.
	wall(m, -11, -3.7, -9, -8.5)
	wall(m, -2.3, 11, -9, -8.5)
	gate(m, -3, -8.75, 1.4)
	wall(m, -11, -10.5, -8.5, 7.2)
	wall(m, 10.5, 11, -8.5, 7.2)
	wall(m, -10.5, 2.2, 6.7, 7.2)
	wall(m, 3.8, 10.5, 6.7, 7.2)
	gate(m, 3, 6.95, 1.6)

	// Roof drains, the only thing that breaks the street face.
	m.made('earth', () => {
		for (const x of [-7.5, 0.8, 4.6, 8.4])
			m.box([x, G + ROOM, -8.9], [0.2, 0.14, 0.2], '#9a5b3a')
	})

	range(m, [-7.1, -6.55], 0, 6.8, 3.9, [-1.7, 1.6], dado)
	range(m, [4.1, -6.55], 0, 12.8, 3.9, [-4.6, -0.6, 3.4], dado)
	// Roof over the entry passage, beamed underneath.
	m.box([-3, G + DOOR + 0.2, -6.55], [1.4, ROOM - DOOR - 0.2, 3.9], WHITE, {
		top: ROOF,
	})
	const low = G + DOOR + 0.17
	quad(
		m,
		[-3.7, low, -8.5],
		[-2.3, low, -8.5],
		[-2.3, low, -4.6],
		[-3.7, low, -4.6],
		TIMBER,
	)
	range(m, [-8.7, 1.05], Math.PI / 2, 11.3, 3.6, [-3.3, 0, 3.3], dado)
	range(m, [8.7, 1.05], -Math.PI / 2, 11.3, 3.6, [-3.3, 0, 3.3], dado)
}

/** A corded bale of goods in a reed mat. */
function bale(m: Mesher, x: number, y: number, z: number, angle = 0) {
	m.made('thatch', () => m.box([x, y, z], [1.05, 0.55, 0.7], REED, { angle }))
	m.box([x, y + 0.2, z], [1.11, 0.1, 0.76], TIMBER, { angle })
}

function bales(m: Mesher, x: number, z: number, angle = 0) {
	m.at(x, G, z, angle, () => {
		bale(m, -0.6, 0, 0)
		bale(m, 0.6, 0, 0.05, 0.08)
		bale(m, 0, 0.55, 0, -0.12)
	})
}

/** Cacao sacks, slumped and tied at the neck. */
function sacks(m: Mesher, x: number, z: number, count: number) {
	const rand = random(count * 7 + 3)
	for (let i = 0; i < count; i++) {
		const sx = x + (i % 2) * 0.65 + rand() * 0.15
		const sz = z + Math.floor(i / 2) * 0.65 + rand() * 0.15
		m.add(lump, [sx, G + 0.34, sz], HIDE, {
			scale: [0.38, 0.42, 0.38],
			turn: [0, rand() * 3, 0],
		})
		m.box([sx, G + 0.66, sz], [0.16, 0.18, 0.16], CACAO)
	}
}

/** A petlacalli: lidded wicker chest. Open ones show quetzal feathers. */
function chest(m: Mesher, x: number, z: number, open = false) {
	m.made('thatch', () => {
		m.box([x, G, z], [0.8, 0.45, 0.55], '#a98a52', {
			top: open ? DARK : undefined,
		})
		if (!open) m.box([x, G + 0.45, z], [0.88, 0.14, 0.62], REED)
	})
	if (!open) return
	for (let i = -2; i <= 2; i++) {
		const tip = G + 1.1 - Math.abs(i) * 0.1
		quad(
			m,
			[x - 0.05, G + 0.47, z],
			[x + 0.05, G + 0.47, z],
			[x + i * 0.22 + 0.08, tip - 0.07, z - 0.15],
			[x + i * 0.22 - 0.04, tip, z - 0.15],
			i % 2 ? '#3f9a6a' : QUETZAL,
			true,
		)
	}
}

/** The porter's cacaxtli: a ladder-like frame, its load and the tumpline. */
function frame(m: Mesher, x: number, z: number, angle: number, load?: string) {
	m.at(x, G, z, angle, () => {
		m.made('timber', () => {
			for (const s of [-1, 1]) m.box([s * 0.3, 0, 0], [0.08, 1.4, 0.08], TIMBER)
			for (const h of [0.3, 1.3]) m.box([0, h, 0], [0.72, 0.07, 0.07], TIMBER)
		})
		if (!load) return
		m.box([0, 0.37, 0.27], [0.66, 0.8, 0.46], load)
		m.box([0, 0.68, 0.27], [0.7, 0.08, 0.5], TIMBER)
		// Tumpline, the band that goes across the forehead.
		quad(
			m,
			[-0.3, 1.34, -0.06],
			[0.3, 1.34, -0.06],
			[0.12, 0.6, -0.3],
			[-0.12, 0.6, -0.3],
			COTTON,
			true,
		)
	})
}

/** Folded cotton mantles, the merchants' coin along with cacao. */
function mantles(m: Mesher, x: number, z: number, hem: string) {
	m.made('thatch', () => m.box([x, G, z], [1.2, 0.12, 0.9], REED))
	for (let i = 0; i < 4; i++)
		m.box(
			[x + (i % 2) * 0.05, G + 0.12 + i * 0.17, z],
			[0.9, 0.17, 0.65],
			i === 3 ? hem : i % 2 ? COTTON : WHITE,
		)
}

/**
 * Yacatecuhtli: the bundle of black cane staffs, dressed in paper spotted with
 * rubber, set up with a brazier and food. Faces -z, into the court.
 */
function staves(m: Mesher, x: number, z: number) {
	m.box([x, G, z], [2.4, 0.3, 1], SHADE)
	m.box([x, G + 0.3, z + 0.15], [1.7, 0.25, 0.65], RED)
	const y = G + 0.55
	for (let i = 0; i < 6; i++)
		m.box(
			[x + (i - 2.5) * 0.11, y, z + 0.15 + (i % 2) * 0.1],
			[0.07, 1.9 - Math.abs(i - 2.5) * 0.08, 0.07],
			BLACK,
		)
	const front = z + 0.05
	quad(
		m,
		[x - 0.42, y + 1.25, front],
		[x + 0.42, y + 1.25, front],
		[x + 0.3, y + 0.35, front],
		[x - 0.3, y + 0.35, front],
		'#f3eee2',
	)
	for (const [dx, dy] of [
		[-0.16, 0.95],
		[0.17, 0.75],
		[-0.04, 0.55],
	] as const)
		m.box([x + dx, y + dy, front - 0.04], [0.12, 0.12, 0.02], BLACK)
	m.box([x, y + 1.25, z + 0.18], [0.84, 0.14, 0.32], RED)
	ware(m, 'olla', [x - 0.9, G + 0.3, z - 0.2], { color: SOOTY, bare: true })
	ware(m, 'bowl', [x - 0.62, G + 0.3, z - 0.28])
	m.made('plant', () =>
		m.box([x + 0.9, G + 0.3, z - 0.2], [0.4, 0.14, 0.4], OCHRE),
	)
}

/** A reed mat of cacao or chillies spread in the sun. */
function mat(m: Mesher, [x, y, z]: V, [w, d]: [number, number], heap: string) {
	m.made('thatch', () => m.box([x, y, z], [w, 0.07, d], REED))
	m.made('plant', () =>
		m.frustum(
			[x, y + 0.07, z],
			[w * 0.8, d * 0.75],
			[w * 0.45, d * 0.35],
			0.16,
			heap,
		),
	)
}

/** A dyed cotton or a spotted pelt hung from a pole to air. */
function hanging(
	m: Mesher,
	x: number,
	z: number,
	color: string,
	spots = false,
) {
	m.made('timber', () => {
		for (const s of [-1, 1]) m.box([x + s * 0.8, G, z], [0.1, 2, 0.1], TIMBER)
		m.box([x, G + 1.95, z], [1.8, 0.08, 0.08], TIMBER)
	})
	const [y0, y1] = [G + 0.55, G + 1.95]
	quad(
		m,
		[x - 0.6, y0, z + 0.06],
		[x + 0.6, y0, z + 0.06],
		[x + 0.6, y1, z + 0.06],
		[x - 0.6, y1, z + 0.06],
		color,
	)
	quad(
		m,
		[x + 0.6, y0, z - 0.06],
		[x - 0.6, y0, z - 0.06],
		[x - 0.6, y1, z - 0.06],
		[x + 0.6, y1, z - 0.06],
		color,
	)
	if (!spots) return
	for (let i = 0; i < 7; i++) {
		const sx = x - 0.4 + (i % 3) * 0.4
		const sy = G + 0.75 + Math.floor(i / 3) * 0.4
		for (const s of [-1, 1])
			quad(
				m,
				[sx - s * 0.07, sy, z + s * 0.1],
				[sx, sy - 0.08, z + s * 0.1],
				[sx + s * 0.07, sy, z + s * 0.1],
				[sx, sy + 0.08, z + s * 0.1],
				BLACK,
			)
	}
}

/** A moored dugout; loaded ones carry mat-covered bales. */
function canoe(m: Mesher, x: number, loaded: boolean) {
	const hull = (l: number, w: number, y: number): V[] =>
		[
			[-l / 2, 0],
			[-l * 0.32, -w / 2],
			[l * 0.32, -w / 2],
			[l / 2, 0],
			[l * 0.32, w / 2],
			[-l * 0.32, w / 2],
		].map(([px, pz]) => [x + px!, y, 8.45 + pz!])
	m.made('timber', () => {
		m.loft(hull(5.2, 0.5, 0.05), hull(6.2, 0.95, 0.5), '#75552f', DARK)
		for (const s of [-1, 1])
			m.box([x + s * 3.3, 0, 8.05], [0.14, 1.2, 0.14], TIMBER)
	})
	if (!loaded) return
	m.made('thatch', () => {
		for (let i = -1; i <= 1; i++)
			m.frustum([x + i * 1.15, 0.5, 8.45], [1, 0.7], [0.75, 0.4], 0.45, REED)
	})
}

export const pochteca: HouseModel = {
	w: 22,
	d: 18,
	zones: [
		{
			x: 0,
			z: 0.4,
			w: 7,
			d: 5.4,
			y: G,
			people: 5,
			mix: { porter: 45, commoner: 25, woman: 25, noble: 5 },
			still: 0.6,
		},
	],
	variants: [
		// Home by night: the canoe still loaded, staves set up, loads coming in.
		(m) => {
			shell(m, RED)
			canoe(m, 4, true)
			staves(m, -1.6, 6)
			bales(m, 5.2, 5.5)
			bales(m, -5.9, -2.2, Math.PI / 2)
			sacks(m, 5.3, -3.8, 6)
			for (const [i, load] of [HIDE, REED, COTTON].entries())
				frame(m, -6, 1.2 + i, Math.PI / 2, load)
			frame(m, 6, 2.2, -Math.PI / 2)
			chest(m, -5.8, 5.4)
			chest(m, -4.8, 5.9, true)
			chest(m, 2.2, -4)
			mantles(m, 0.6, -3.9, RED)
			mat(m, [6, G + ROOM, -6.6], [4, 2.4], CACAO)
		},
		// Setting out: a file of loaded frames waits by the water gate.
		(m) => {
			shell(m, OCHRE)
			canoe(m, -1, true)
			staves(m, -5.6, 5.9)
			for (const [i, load] of [REED, HIDE, COTTON, REED].entries())
				frame(m, -1.8 + i * 1.15, 4.8, 0, load)
			bales(m, 5.4, 5.4)
			bales(m, 5.9, -0.4, Math.PI / 2)
			sacks(m, -6.2, -3.6, 4)
			for (let i = 0; i < 3; i++) chest(m, -0.4 + i, -4, i === 2)
			mantles(m, -5.9, 0.4, BLUE)
			mantles(m, -5.9, 1.6, OCHRE)
			hanging(m, 5.6, -3.4, BLUE)
			mat(m, [-8.7, G + ROOM, -0.6], [2.4, 3.6], CACAO)
			mat(m, [-8.7, G + ROOM, 3.8], [2.4, 3], RED)
		},
		// Storehouse: a strongroom upstairs, cacao and fine goods airing.
		(m) => {
			shell(m, RED)
			canoe(m, 1, false)
			m.at(0, ROOM, 0, 0, () =>
				range(m, [8.7, 2.8], -Math.PI / 2, 7.4, 3.5, [-1.6, 1.6]),
			)
			staves(m, 5.6, 5.9)
			hanging(m, -5.4, 4.6, PELT, true)
			hanging(m, -5.4, -2.6, BLUE)
			mat(m, [-2.2, G, 5.3], [2.6, 1.6], CACAO)
			mat(m, [0.8, G, 5.3], [2.6, 1.6], CACAO)
			sacks(m, -6.4, 0, 6)
			bales(m, 5.9, -1.4, Math.PI / 2)
			chest(m, 5.9, 1)
			chest(m, 5.9, 2.2, true)
			frame(m, -0.6, -4.1, 0, REED)
			frame(m, 0.6, -4.1, 0)
			mat(m, [-8.7, G + ROOM, 1], [2.6, 5], CACAO)
			mat(m, [6, G + ROOM, -6.6], [4, 2.4], COTTON)
		},
	],
	plain(m) {
		m.box([0, 0, -0.8], [22, G, 16.4], EARTH)
		quad(
			m,
			[-11, 0.04, 7.4],
			[-11, 0.04, 9],
			[11, 0.04, 9],
			[11, 0.04, 7.4],
			WATER,
		)
		m.box([0, G, -6.8], [22, WALL, 4.4], WHITE, { top: ROOF })
		for (const s of [-1, 1])
			m.box([s * 8.95, G, 1.05], [4.1, ROOM + 0.4, 11.3], WHITE, { top: ROOF })
		m.box([0, G, 6.95], [22, WALL, 0.5], WHITE, { top: SHADE })
	},
}
