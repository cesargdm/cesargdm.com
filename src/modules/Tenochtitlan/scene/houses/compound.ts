import { LatheGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

// Plan after Calnek (1972, 1974): a walled lot, one-room dwellings with their
// own doors on an open patio, one entrance from the street, canal behind.

const WHITE = '#e9e1d0'
const RED = '#96382a'
const OCHRE = '#c08a3a'
const ADOBE = '#ad9070'
const ADOBE_DARK = '#8d7356'
const STONE = '#8d8274'
const TIMBER = '#6b4a2f'
const THATCH = '#a98a4f'
const DRY = '#b9a066'
const EARTH = '#8a7055'
const ROOF = '#c4ae8a'
const PAVING = '#cbbd9f'
const DARK = '#241b15'
const CLAY = '#9a5b3a'
const WATER = '#3e5a55'
const LEAF = '#5d7040'

/** Top of the yard, above the lot. */
const G = 0.2

type Side = 's' | 'e' | 'n' | 'w'
const TURN: Record<Side, number> = {
	s: 0,
	e: Math.PI / 2,
	n: Math.PI,
	w: -Math.PI / 2,
}

type Finish = {
	wall: string
	base: string
	baseH: number
	band?: string
	surface: 'stucco' | 'earth'
}

type Room = {
	x: number
	z: number
	/** Length of the door face, then the depth behind it. */
	w: number
	d: number
	h: number
	door: Side
	y?: number
	thatch?: boolean
}

/** One room, one doorway: walls you can see into, beam ends, flat roof. */
function dwelling(m: Mesher, f: Finish, room: Room) {
	const { x, z, w, d, h, door, y = G, thatch } = room
	const open = 1.05
	const head = 1.95
	const recess = 1.3
	const front = d / 2
	const back = front - recess
	const pier = (w - open) / 2
	m.at(x, y, z, TURN[door], () => {
		const top = { top: thatch ? DARK : ROOF }
		m.made(f.surface, () => {
			m.box([0, 0, -recess / 2], [w, h, d - recess], f.wall, top)
			for (const s of [-1, 1])
				m.box(
					[(s * (open + pier)) / 2, 0, back + recess / 2],
					[pier, h, recess],
					f.wall,
					top,
				)
			m.box([0, head, back + recess / 2], [open, h - head, recess], f.wall, top)
		})
		m.made(f.base === STONE ? 'stone' : 'stucco', () => {
			if (!f.baseH) return
			m.box(
				[0, 0, -recess / 2 - 0.035],
				[w + 0.1, f.baseH, d - recess + 0.03],
				f.base,
			)
			for (const s of [-1, 1])
				m.box(
					[(s * (open + pier + 0.11)) / 2, 0, back + recess / 2 + 0.025],
					[pier - 0.01, f.baseH, recess + 0.05],
					f.base,
				)
		})
		// The dark inside of the room.
		const o = open / 2 - 0.02
		const z0 = back + 0.02
		const z1 = front - 0.4
		const up = head - 0.02
		m.face(
			[
				[-o, 0.02, z0],
				[o, 0.02, z0],
				[o, up, z0],
				[-o, up, z0],
			],
			DARK,
		)
		for (const s of [-1, 1]) {
			const [a, b] = s < 0 ? [z1, z0] : [z0, z1]
			m.face(
				[
					[s * o, 0.02, a],
					[s * o, 0.02, b],
					[s * o, up, b],
					[s * o, up, a],
				],
				DARK,
			)
		}
		m.face(
			[
				[-o, up, z0],
				[o, up, z0],
				[o, up, z1],
				[-o, up, z1],
			],
			DARK,
		)
		m.made('timber', () => {
			m.box([0, head, front - 0.1], [open + 0.5, 0.18, 0.32], TIMBER)
		})
		if (thatch) {
			thatchRoof(m, w, d, h)
			return
		}
		if (f.band) m.box([0, h - 0.24, 0], [w + 0.1, 0.16, d + 0.1], f.band)
		m.made(f.surface, () => {
			for (const s of [-1, 1]) {
				m.box([0, h, s * (d / 2 - 0.11)], [w, 0.34, 0.22], f.wall)
				m.box([s * (w / 2 - 0.11), h, 0], [0.22, 0.34, d - 0.44], f.wall)
			}
		})
		m.made('timber', () => {
			const beams = Math.max(3, Math.floor(w / 1.8))
			for (let i = 0; i < beams; i++)
				m.box(
					[((i + 0.5) / beams - 0.5) * w, h - 0.46, front + 0.1],
					[0.16, 0.16, 0.26],
					TIMBER,
				)
		})
	})
}

/** Hipped grass roof over a room centred on the current frame. */
function thatchRoof(m: Mesher, w: number, d: number, h: number) {
	m.made('thatch', () => {
		m.box([0, h, 0], [w + 0.6, 0.14, d + 0.6], '#8d7342')
		m.frustum([0, h + 0.14, 0], [w + 0.5, d + 0.5], [w * 0.5, 0.2], 1.4, THATCH)
	})
}

/** A plain run of wall along x or z, on a footing. */
function wall(
	m: Mesher,
	f: Finish,
	[x0, z0]: [number, number],
	[x1, z1]: [number, number],
	h: number,
) {
	const along = Math.abs(x1 - x0) > Math.abs(z1 - z0)
	const length = along ? x1 - x0 : z1 - z0
	const at: [number, number, number] = [(x0 + x1) / 2, G, (z0 + z1) / 2]
	const size = (t: number, y: number): [number, number, number] =>
		along ? [length, y, t] : [t, y, length]
	m.made(f.surface, () => m.box(at, size(0.4, h), f.wall, { top: ROOF }))
	m.made(f.base === STONE ? 'stone' : 'stucco', () =>
		m.box(at, size(0.5, f.baseH), f.base),
	)
}

/** The one way in from the street, its cane screen rolled up (no door leaf). */
function entrance(m: Mesher, f: Finish, x: number, h: number) {
	m.made('timber', () => {
		for (const s of [-1, 1])
			m.box([x + s * 0.72, G, -7.75], [0.18, 2.25, 0.48], TIMBER)
		m.box([x, G + 2.25, -7.75], [2.1, 0.22, 0.5], TIMBER)
	})
	m.made(f.surface, () =>
		m.box([x, G + 2.47, -7.75], [1.62, h - 2.47, 0.4], f.wall, { top: ROOF }),
	)
	m.made('thatch', () => m.box([x, G + 1.98, -7.62], [1.2, 0.26, 0.2], THATCH))
}

function lathe(points: [r: number, y: number][], sides: number) {
	return new LatheGeometry(
		points.map(([r, y]) => new Vector2(r, y)),
		sides,
	)
}

function jar(m: Mesher, x: number, z: number, s: number, y = G) {
	const pot = lathe(
		[
			[0.18, 0],
			[0.36, 0.3],
			[0.17, 0.62],
			[0.23, 0.72],
		],
		5,
	)
	m.made('earth', () => m.add(pot, [x, y, z], CLAY, { scale: [s, s, s] }))
	pot.dispose()
}

/** Maize cobs and chillies laid to dry after the November harvest. */
function drying(m: Mesher, x: number, y: number, z: number, seed: number) {
	const rand = random(seed)
	m.made('thatch', () => m.box([x, y, z], [2.8, 0.07, 1.8], '#c2ab76'))
	m.made('plant', () => {
		for (let i = 0; i < 2; i++)
			m.frustum(
				[x + (i ? 0.65 : -0.6), y + 0.07, z + (rand() - 0.5) * 0.4],
				[1 + rand() * 0.3, 1.1 + rand() * 0.4],
				[0.45, 0.5],
				0.22,
				i ? (seed % 2 ? RED : '#d2ae55') : OCHRE,
			)
	})
}

/** Clay spouts that drain a flat roof into the street. */
function spouts(m: Mesher, y: number, xs: number[]) {
	m.made('earth', () => {
		for (const x of xs) m.box([x, y, -7.95], [0.18, 0.12, 0.34], CLAY)
	})
}

/** Grinding stone and three-stone hearth with its clay griddle. */
function kitchen(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		m.box([x, G, z], [0.55, 0.16, 0.8], STONE)
		m.box([x, G + 0.16, z - 0.1], [0.62, 0.1, 0.14], '#6f675c')
		for (let i = 0; i < 3; i++)
			m.box(
				[x + 1 + Math.cos(i * 2.1) * 0.28, G, z + Math.sin(i * 2.1) * 0.28],
				[0.2, 0.2, 0.2],
				'#5d554b',
			)
	})
	m.made('earth', () =>
		m.round([x + 1, G + 0.2, z], 0.42, 0.42, 0.06, CLAY, {
			sides: 8,
			top: DARK,
		}),
	)
}

/** Backstrap loom slung from a post, as in the Codex Mendoza. */
function loom(m: Mesher, x: number, z: number) {
	m.made('timber', () => {
		m.box([x, G, z], [0.12, 1.5, 0.12], TIMBER)
		m.box([x, G + 1.3, z], [0.1, 0.08, 0.8], TIMBER)
		m.box([x - 1.1, G + 0.4, z], [0.1, 0.08, 0.8], TIMBER)
	})
	const web: [number, number, number][] = [
		[x - 1.1, G + 0.45, z - 0.3],
		[x - 1.1, G + 0.45, z + 0.3],
		[x, G + 1.35, z + 0.3],
		[x, G + 1.35, z - 0.3],
	]
	m.face(web, '#e4d9c0')
	m.face([...web].reverse(), '#c9bda2')
}

/** Sweat bath: low vaulted cell, crawl-in door and a firebox on its flank. */
function temazcal(
	m: Mesher,
	f: Finish,
	x: number,
	z: number,
	door: Side,
	trim: string,
) {
	m.at(x, G, z, TURN[door], () => {
		m.made(f.surface, () => {
			m.box([0, 0, 0], [2.3, 1.35, 2.2], f.wall)
			m.frustum([0, 1.35, 0], [2.3, 2.2], [1.1, 1], 0.5, f.wall)
		})
		m.box([0, 1.2, 0], [2.38, 0.14, 2.28], trim)
		m.box([0, 0, 1.11], [0.66, 0.78, 0.05], DARK)
		m.made('stone', () => {
			m.box([0, 0.78, 1.15], [0.95, 0.18, 0.14], STONE)
			m.box([-1.5, 0, 0], [0.7, 0.85, 1.1], STONE, { top: DARK })
		})
		m.box([-1.87, 0.05, 0], [0.05, 0.45, 0.5], DARK)
	})
}

/** Household altar: two steps, a painted block and a smoking brazier. */
function shrine(m: Mesher, x: number, z: number, body: string) {
	m.box([x, G, z], [1.7, 0.25, 1.7], body, { top: PAVING })
	m.box([x, G + 0.25, z], [1.15, 0.45, 1.15], body)
	m.box([x, G + 0.7, z], [1.27, 0.14, 1.27], RED)
	m.made('earth', () => {
		m.round([x, G + 0.84, z], 0.14, 0.3, 0.42, CLAY, { sides: 8, top: DARK })
	})
	m.made('plant', () => {
		for (const s of [-1, 1])
			m.box([x + s * 0.42, G + 0.84, z], [0.18, 0.14, 0.6], '#d38a24')
	})
}

/** Wooden crib for maize, off the ground on stones. */
function crib(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		for (const s of [-1, 1]) m.box([x + s * 0.6, G, z], [0.3, 0.25, 1.3], STONE)
	})
	m.made('timber', () => {
		m.box([x, G + 0.25, z], [1.6, 1.5, 1.2], '#80603e')
		for (let i = 0; i < 3; i++)
			m.box([x, G + 0.55 + i * 0.45, z], [1.72, 0.1, 1.32], TIMBER)
	})
	m.made('thatch', () => {
		m.frustum([x, G + 1.75, z], [2, 1.6], [0.9, 0.3], 0.55, THATCH)
	})
}

/** Jar-shaped clay granary with a grass cap. */
function cuezcomatl(m: Mesher, x: number, z: number) {
	const belly = lathe(
		[
			[0.55, 0],
			[1, 0.9],
			[0.85, 1.6],
			[0.55, 1.95],
		],
		8,
	)
	const cap = lathe(
		[
			[1.05, 0],
			[0.05, 0.95],
		],
		8,
	)
	m.made('stone', () => m.box([x, G, z], [1.3, 0.3, 1.3], STONE))
	m.made('earth', () => m.add(belly, [x, G + 0.3, z], ADOBE_DARK))
	m.made('thatch', () => m.add(cap, [x, G + 2.15, z], THATCH))
	belly.dispose()
	cap.dispose()
}

/** Lot, acequia behind it with a stone landing, and a moored dugout. */
function ground(
	m: Mesher,
	yard: string,
	surface: 'stucco' | 'earth',
	boat: number,
) {
	m.made(surface, () => m.box([0, 0, -0.75], [20, G, 14.5], yard))
	m.box([0, 0, 7.25], [20, 0.04, 1.5], WATER)
	m.made('stone', () => {
		m.box([0, 0, 6.55], [20, 0.3, 0.14], STONE)
		m.box([boat, 0, 6.75], [2.4, 0.16, 0.4], STONE)
	})
	m.made('timber', () => {
		for (const s of [-1, 1])
			m.round([boat + s * 2.4, 0, 6.85], 0.09, 0.07, 1.1, TIMBER, { sides: 5 })
		const hull = (l: number, w: number, y: number) =>
			[
				[-l / 2, 0],
				[-l * 0.32, -w / 2],
				[l * 0.32, -w / 2],
				[l / 2, 0],
				[l * 0.32, w / 2],
				[-l * 0.32, w / 2],
			].map(([x, z]): [number, number, number] => [
				boat + 0.4 + x!,
				y,
				7.4 + z!,
			])
		m.loft(hull(3.8, 0.45, 0.02), hull(4.6, 0.85, 0.42), '#75552f', DARK)
	})
}

/** Masonry stair up to an upper door, climbing toward +z. */
function stair(m: Mesher, x: number, z: number, rise: number) {
	const steps = Math.round(rise / 0.35)
	m.made('stone', () => {
		for (let i = 0; i < steps; i++)
			m.box(
				[x, G, z + i * 0.3],
				[1, ((i + 1) * rise) / steps, 0.32],
				i % 2 ? WHITE : PAVING,
			)
	})
}

/** Whitewashed household: five rooms, the main one raised and facing the gate. */
function whitewashed(m: Mesher) {
	const f: Finish = {
		wall: WHITE,
		base: STONE,
		baseH: 0.35,
		surface: 'stucco',
	}
	ground(m, PAVING, 'stucco', -3)
	dwelling(m, f, { x: -6.55, z: -5.9, w: 6.7, d: 4, h: 3, door: 's' })
	dwelling(m, f, { x: 5.55, z: -5.9, w: 8.7, d: 4, h: 3.2, door: 's' })
	dwelling(m, f, { x: -7.8, z: -0.7, w: 6, d: 4.2, h: 2.75, door: 'e' })
	dwelling(m, f, { x: 7.8, z: -1.5, w: 4.6, d: 4.2, h: 2.85, door: 'w' })
	// The cihuacalli, main house of the family.
	m.box([0.4, G, 3.95], [8.4, 0.45, 4.7], WHITE, { top: PAVING })
	m.box([0.4, G, 1.45], [2.4, 0.22, 0.4], PAVING)
	dwelling(
		m,
		{ ...f, band: RED },
		{ x: 0.4, z: 4.1, w: 7.6, d: 4, h: 3.35, door: 'n', y: G + 0.45 },
	)
	wall(m, f, [-3.2, -7.75], [-2.22, -7.75], 3)
	wall(m, f, [-0.58, -7.75], [1.2, -7.75], 3)
	entrance(m, f, -1.4, 3)
	spouts(m, 3.05, [-6.5, 3, 8])
	wall(m, f, [-9.7, 2.3], [-9.7, 6.2], 2.4)
	wall(m, f, [9.7, 0.8], [9.7, 6.2], 2.4)
	wall(m, f, [-9.9, 6.2], [-6, 6.2], 2.2)
	wall(m, f, [-4.6, 6.2], [9.9, 6.2], 2.2)
	temazcal(m, f, 7.7, 2.7, 'w', RED)
	shrine(m, -4.9, 3, WHITE)
	crib(m, -7.6, 4.4)
	kitchen(m, -5.2, -2.9)
	jar(m, 5, -3.5, 1.1)
	jar(m, 5.6, -3.45, 0.8)
	jar(m, 5.3, 1.6, 1)
	loom(m, 5.2, -0.4)
	drying(m, 5.6, G + 3.2, -5.9, 1)
	drying(m, 0.4, G + 3.8, 4.3, 2)
}

/** Better-off household: red dado, one wing of two storeys with its stair. */
function redDado(m: Mesher) {
	const f: Finish = {
		wall: WHITE,
		base: RED,
		baseH: 0.95,
		band: RED,
		surface: 'stucco',
	}
	ground(m, PAVING, 'stucco', 3.5)
	// Front range: a long blank street face with the gate right of centre.
	dwelling(m, f, { x: -3.75, z: -5.9, w: 12.3, d: 4, h: 3.4, door: 's' })
	dwelling(m, f, { x: 6.98, z: -5.9, w: 5.84, d: 4, h: 3.1, door: 's' })
	entrance(m, f, 3.25, 3.1)
	spouts(m, 3.3, [-7.5, -1, 7])
	// Two storeys on the west side, a terrace in front of the upper room.
	dwelling(m, f, { x: -7.7, z: 1.1, w: 7.4, d: 4.4, h: 2.8, door: 'e' })
	dwelling(
		m,
		{ ...f, baseH: 0 },
		{
			x: -8.3,
			z: 2.2,
			w: 5.2,
			d: 3.2,
			h: 2.6,
			door: 'e',
			y: G + 2.82,
		},
	)
	stair(m, -4.95, -2.5, 2.82)
	dwelling(m, f, { x: 0.2, z: 4.2, w: 7.6, d: 3.8, h: 3.1, door: 'n' })
	dwelling(m, f, { x: 7.8, z: -0.6, w: 5.4, d: 4.2, h: 2.8, door: 'w' })
	wall(m, f, [-9.7, -3.9], [-9.7, -2.6], 3)
	wall(m, f, [-9.9, 6.2], [1, 6.2], 2.7)
	wall(m, f, [2.4, 6.2], [9.9, 6.2], 2.7)
	wall(m, f, [9.7, 2.1], [9.7, 6.2], 2.7)
	temazcal(m, f, 7.7, 4.5, 'n', OCHRE)
	shrine(m, 5.1, 1.9, WHITE)
	crib(m, -5.6, 5.1)
	kitchen(m, 4.6, -3.3)
	jar(m, -3.2, -3.4, 1.2)
	// Flowers in pots on the terrace, and a feather standard over the upper room.
	jar(m, -6.1, -1.6, 0.9, G + 2.8)
	m.made('plant', () =>
		m.frustum([-6.1, G + 3.4, -1.6], [0.5, 0.5], [0.2, 0.2], 0.45, LEAF),
	)
	m.made('timber', () => m.box([-9.4, G + 5.4, 3.2], [0.1, 2, 0.1], TIMBER))
	m.box([-9.05, G + 6.4, 3.2], [0.6, 0.9, 0.06], RED)
	drying(m, -3.95, G + 3.4, -5.9, 3)
	drying(m, 0.2, G + 3.1, 4.2, 4)
}

/** Chinampa family: bare mud plaster, a grass-roofed room, a garden bed. */
function bareAdobe(m: Mesher) {
	const f: Finish = {
		wall: ADOBE,
		base: STONE,
		baseH: 0.4,
		surface: 'earth',
	}
	ground(m, EARTH, 'earth', -1)
	dwelling(m, f, { x: -5, z: -5.9, w: 9.8, d: 3.8, h: 2.7, door: 's' })
	dwelling(m, f, { x: 6.7, z: -5.9, w: 6.4, d: 3.8, h: 2.5, door: 's' })
	entrance(m, f, 1.3, 2.7)
	spouts(m, 2.55, [-5, 7])
	wall(m, f, [-0.1, -7.75], [0.48, -7.75], 2.7)
	wall(m, f, [2.12, -7.75], [3.5, -7.75], 2.7)
	dwelling(m, f, { x: 7.8, z: -0.4, w: 6, d: 4.2, h: 2.85, door: 'w' })
	dwelling(m, f, {
		x: -7.4,
		z: 0,
		w: 4.4,
		d: 3.8,
		h: 2.2,
		door: 'e',
		thatch: true,
	})
	dwelling(m, f, { x: 0.8, z: 4.1, w: 6.4, d: 3.6, h: 2.8, door: 'n' })
	wall(m, f, [-9.7, -4], [-9.7, -2.2], 2.5)
	wall(m, f, [-9.7, 2.2], [-9.7, 6.2], 2)
	wall(m, f, [9.7, 2.6], [9.7, 6.2], 2)
	wall(m, f, [-9.9, 6.2], [-4, 6.2], 1.7)
	wall(m, f, [-2.6, 6.2], [9.9, 6.2], 1.7)
	temazcal(m, f, 7.8, 4.5, 'w', ADOBE_DARK)
	shrine(m, 4.9, 2.2, ADOBE)
	cuezcomatl(m, -4.3, 3.6)
	kitchen(m, -5.6, -3)
	jar(m, -4, -3.5, 1.1)
	jar(m, 4.6, -3.5, 1)
	loom(m, 5.1, -0.4)
	// Garden bed of dry maize and marigolds.
	m.made('earth', () => m.box([-7.7, G, 4.1], [3.4, 0.12, 3.4], '#4f3d2c'))
	const rand = random(7)
	m.made('plant', () => {
		for (let i = 0; i < 16; i++) {
			const flower = i >= 12
			m.frustum(
				[
					-9 + (i % 4) * 0.85 + rand() * 0.2,
					G + 0.12,
					2.8 + Math.floor(i / 4) * 0.8,
				],
				flower ? [0.3, 0.3] : [0.22, 0.22],
				flower ? [0.45, 0.45] : [0.04, 0.04],
				flower ? 0.35 : 1.1 + rand() * 0.7,
				flower ? '#d38a24' : DRY,
			)
		}
	})
	drying(m, -5, G + 2.7, -5.9, 5)
	drying(m, 7.8, G + 2.85, -0.4, 6)
}

export const compound: HouseModel = {
	w: 20,
	d: 16,
	zones: [
		{
			x: 0,
			z: -0.9,
			w: 7,
			d: 4.4,
			y: G,
			people: 4,
			mix: { woman: 70, commoner: 30 },
			still: 0.75,
		},
	],
	variants: [whitewashed, redDado, bareAdobe],
	plain(m) {
		const top = { top: ROOF }
		m.box([-6.6, 0, -5.9], [6.8, 3.2, 4], WHITE, top)
		m.box([5.6, 0, -5.9], [8.8, 3.4, 4], WHITE, top)
		m.box([-7.8, 0, -0.7], [4.2, 3, 6], WHITE, top)
		m.box([7.8, 0, -1.5], [4.2, 3, 4.6], WHITE, top)
		m.box([0.4, 0, 4.1], [7.6, 4, 4], WHITE, top)
		m.box([-1.4, 0, -7.75], [3.6, 3.1, 0.4], WHITE, top)
	},
}
