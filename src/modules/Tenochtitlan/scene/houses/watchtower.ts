import { CylinderGeometry, SphereGeometry } from 'three'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const WHITE = '#e9e1d0'
const SHADE = '#d6cbb3'
const BLACK = '#2a2522'
const DARK = '#2e241c'
const SKIN = '#8d5a3b'
const BONE = '#d9cfb4'
const FIRE = '#d9762c'
const SOOT = '#8f8778'

const FLOOR = 0.08
const TOP = FLOOR + 2.4

type Point = [number, number, number]

/** Yard, two battered tiers and a north stair with its balustrades. */
function platform(m: Mesher, band: string) {
	m.made('earth', () => m.box([0, 0, 0], [7.9, FLOOR, 7.9], '#9c8264'))
	for (let i = 0; i < 2; i++) {
		const y = FLOOR + i * 1.2
		const w = 6.2 - i * 0.6
		const d = 4.5 - i * 0.6
		m.made('stone', () =>
			m.frustum([0, y, 1], [w + 0.08, d + 0.08], [w, d], 0.3, PAINT.stone),
		)
		m.frustum([0, y + 0.3, 1], [w, d], [w - 0.25, d - 0.25], 0.65, WHITE)
		m.box([0, y + 0.95, 1], [w - 0.1, 0.25, d - 0.1], band, {
			top: PAINT.paving,
		})
	}
	// Nine risers of 27 cm.
	for (let i = 0; i < 9; i++) {
		const z = -3.7 + i * 0.29
		m.box(
			[0, FLOOR + i * (2.4 / 9), (z - 0.7) / 2],
			[2, 2.4 / 9, -0.7 - z],
			i % 2 ? SHADE : WHITE,
		)
	}
	for (const x of [-1.2, 1.2]) {
		const ring = (z: number, y: number): Point[] => [
			[x - 0.2, y, z],
			[x + 0.2, y, z],
			[x + 0.2, y, -0.7],
			[x - 0.2, y, -0.7],
		]
		m.loft(ring(-3.95, FLOOR), ring(-1.55, TOP - 0.3), WHITE)
		m.box([x, TOP - 0.3, -1.12], [0.4, 0.55, 0.85], WHITE)
		m.box([x, TOP + 0.25, -1.12], [0.52, 0.13, 0.97], band)
	}
}

/** Tripod-waisted brazier heaped with burning pine. */
export function brazier(m: Mesher, x: number, y: number, z: number, s = 1) {
	m.round([x, y, z], 0.3 * s, 0.18 * s, 0.4 * s, SHADE, { sides: 8 })
	m.round([x, y + 0.4 * s, z], 0.18 * s, 0.4 * s, 0.4 * s, RED, { sides: 8 })
	m.round([x, y + 0.8 * s, z], 0.43 * s, 0.43 * s, 0.08 * s, BLACK, {
		sides: 8,
	})
	for (const [dx, dz, r, h] of [
		[0, 0, 0.22, 0.6],
		[0.18, 0.08, 0.12, 0.35],
		[-0.15, -0.1, 0.13, 0.42],
	] as const)
		m.round([x + dx * s, y + 0.86 * s, z + dz * s], r * s, 0, h * s, FIRE, {
			sides: 5,
		})
}

/** Feathered round shield hung facing north, or west when `side`. */
function shield(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	color: string,
	side = 0,
) {
	const disc = (r: number, out: number, c: string) =>
		m.add(
			new CylinderGeometry(r, r, 0.05, 9),
			[x - side * out, y, z - (side ? 0 : out)],
			c,
			{ turn: side ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0] },
		)
	disc(0.34, 0, color)
	disc(0.14, 0.04, BONE)
	for (let i = -2; i <= 2; i++) {
		const t = i * 0.12
		m.box(
			[x, y - 0.55, z + (side ? t : 0)].map((v, k) =>
				k === 0 && !side ? v + t : v,
			) as Point,
			side ? [0.04, 0.26, 0.09] : [0.09, 0.26, 0.04],
			i % 2 ? RED : OCHRE,
		)
	}
}

/** Long spears with obsidian-set heads standing against a rail. */
function spears(m: Mesher, x: number, z: number) {
	m.made('timber', () => {
		for (const dx of [-0.65, 0.65])
			m.box([x + dx, FLOOR, z], [0.1, 1.1, 0.1], PAINT.timber)
		m.box([x, FLOOR + 1, z], [1.5, 0.08, 0.08], PAINT.timber)
		for (let i = 0; i < 5; i++)
			m.round(
				[x - 0.44 + i * 0.22, FLOOR, z - 0.09],
				0.03,
				0.025,
				2.2,
				PAINT.timber,
				{ sides: 4 },
			)
	})
	for (let i = 0; i < 5; i++)
		m.box(
			[x - 0.44 + i * 0.22, FLOOR + 2.2, z - 0.09],
			[0.09, 0.3, 0.03],
			BLACK,
		)
}

export function banner(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	h: number,
	color: string,
) {
	m.made('timber', () =>
		m.round([x, y, z], 0.06, 0.045, h, PAINT.timber, { sides: 5 }),
	)
	for (let i = 0; i < 4; i++)
		m.box(
			[x + 0.29, y + h - 0.45 - i * 0.36, z + (i % 2) * 0.04],
			[0.52, 0.36, 0.04],
			i % 2 ? WHITE : color,
		)
	for (const dx of [-0.14, 0, 0.14])
		m.round([x + dx, y + h - (dx ? 0.05 : 0), z], 0.09, 0, 0.55, '#3f7a55', {
			sides: 5,
		})
}

/** Watchman sounding a conch, facing north. */
function trumpeter(m: Mesher, x: number, y: number, z: number) {
	for (const dx of [-0.11, 0.11])
		m.box([x + dx, y, z], [0.14, 0.75, 0.16], SKIN)
	m.box([x, y + 0.7, z], [0.42, 0.22, 0.27], WHITE)
	m.box([x, y + 0.92, z], [0.4, 0.52, 0.22], SKIN)
	// Cloak knotted at the shoulder, hanging behind.
	m.frustum([x, y + 0.55, z + 0.17], [0.62, 0.08], [0.46, 0.08], 0.9, RED)
	m.box([x, y + 1.48, z], [0.25, 0.27, 0.25], SKIN)
	m.box([x, y + 1.68, z + 0.02], [0.28, 0.12, 0.29], BLACK)
	for (const dx of [-0.24, 0.24]) {
		m.box([x + dx, y + 1.05, z - 0.03], [0.1, 0.36, 0.11], SKIN)
		m.box([x + dx * 0.7, y + 1.32, z - 0.23], [0.09, 0.09, 0.36], SKIN)
	}
	m.add(new SphereGeometry(0.14, 7, 5), [x, y + 1.52, z - 0.44], '#d99a85', {
		scale: [0.85, 0.85, 1.6],
	})
	m.round([x, y + 1.52, z - 0.68], 0.07, 0.11, 0.1, BONE, { sides: 6 })
}

export function firewood(m: Mesher, x: number, y: number, z: number) {
	m.made('timber', () => {
		for (const [dx, dy] of [
			[-0.16, 0],
			[0, 0],
			[0.16, 0],
			[-0.08, 0.14],
			[0.08, 0.14],
		] as const)
			m.box([x + dx, y + dy, z], [0.13, 0.13, 0.75], PAINT.timber)
	})
}

/** Plastered guard room with a merloned flat roof and a signal brazier. */
function room(m: Mesher) {
	platform(m, RED)
	m.box([0, TOP, 2.6], [4.2, 2.1, 0.25], WHITE)
	// Painted dado, a lookout slit and two roof spouts on the back.
	m.box([0, TOP, 2.74], [4.2, 0.55, 0.03], RED)
	m.box([0, TOP + 1.2, 2.73], [0.7, 0.4, 0.02], DARK)
	m.made('timber', () => {
		for (const x of [-1.4, 1.4])
			m.box([x, TOP + 2.15, 2.95], [0.16, 0.12, 0.45], PAINT.timber)
	})
	for (const s of [-1, 1]) {
		m.box([s * 1.975, TOP, 1.85], [0.25, 2.1, 1.25], WHITE)
		m.box([s * 1.35, TOP, 1.35], [1.5, 2.1, 0.25], WHITE)
		m.box([s * 1.35, TOP, 1.21], [1.5, 0.55, 0.03], RED)
		shield(m, s * 1.4, TOP + 1.5, 1.17, s < 0 ? RED : BLUE)
	}
	m.box([0, TOP, 2.45], [3.7, 2.05, 0.04], DARK)
	m.made('timber', () => {
		m.box([0, TOP + 1.8, 1.35], [1.5, 0.18, 0.34], PAINT.timber)
		for (let i = 0; i < 6; i++)
			m.box(
				[-1.75 + i * 0.7, TOP + 2.12, 1.15],
				[0.14, 0.14, 0.3],
				PAINT.timber,
			)
	})
	const y = TOP + 2.1
	m.box([0, y, 2], [4.45, 0.25, 1.6], RED, { top: PAINT.roof })
	for (let i = 0; i < 5; i++)
		for (const z of [1.3, 2.7]) {
			const x = (i - 2) * 0.98
			m.box([x, y + 0.25, z], [0.55, 0.28, 0.18], WHITE)
			m.box([x, y + 0.53, z], [0.25, 0.25, 0.18], WHITE)
		}
	brazier(m, 1, y + 0.25, 2, 0.9)
	firewood(m, -1, y + 0.25, 2)
	brazier(m, 2.15, TOP, -0.45)
	trumpeter(m, -2.1, TOP, -0.45)
	banner(m, -3.45, FLOOR, -2.3, 5.6, RED)
	spears(m, -2.4, -1.6)
}

/** Timber lookout with a thatched hip roof over the platform. */
function lookout(m: Mesher) {
	platform(m, OCHRE)
	const deck = TOP + 1.9
	m.made('timber', () => {
		for (const x of [-1.5, 1.5]) {
			for (const z of [1.25, 2.65])
				m.box([x, TOP, z], [0.18, 3.8, 0.18], PAINT.timber)
			m.box([x, deck - 0.16, 1.95], [0.14, 0.16, 1.7], PAINT.timber)
			m.box([x, deck + 0.85, 1.95], [0.08, 0.08, 1.4], PAINT.timber)
		}
		for (let i = 0; i < 8; i++)
			m.box([0, deck, 1.24 + i * 0.205], [3.4, 0.09, 0.18], PAINT.timber)
		for (const z of [1.25, 2.65]) {
			m.box([0, deck - 0.16, z], [3.4, 0.16, 0.14], PAINT.timber)
			m.box([0, TOP + 3.7, z], [3.4, 0.14, 0.14], PAINT.timber)
		}
		m.box([0, deck + 0.85, 2.65], [3, 0.08, 0.08], PAINT.timber)
		m.box([-0.65, deck + 0.85, 1.25], [1.7, 0.08, 0.08], PAINT.timber)
		// Ladder up the front of the deck.
		for (const x of [0.65, 1.15])
			m.loft(
				[
					[x - 0.04, TOP, 0.45],
					[x + 0.04, TOP, 0.45],
					[x + 0.04, TOP, 0.55],
					[x - 0.04, TOP, 0.55],
				],
				[
					[x - 0.04, deck + 0.4, 1.12],
					[x + 0.04, deck + 0.4, 1.12],
					[x + 0.04, deck + 0.4, 1.22],
					[x - 0.04, deck + 0.4, 1.22],
				],
				PAINT.timber,
			)
		for (let i = 1; i < 7; i++)
			m.box(
				[0.9, TOP + i * 0.28, 0.5 + i * 0.0975],
				[0.5, 0.05, 0.07],
				PAINT.timber,
			)
	})
	m.made('thatch', () => {
		m.frustum([0, TOP + 3.75, 1.95], [4.4, 2.9], [3.9, 2.4], 0.3, '#96794a')
		m.frustum([0, TOP + 4.05, 1.95], [3.9, 2.4], [1.7, 0.2], 1.25, PAINT.thatch)
	})
	trumpeter(m, -0.6, deck + 0.09, 1.65)
	shield(m, -1.5, TOP + 1.2, 1.13, RED)
	shield(m, 1.5, TOP + 3, 1.13, BLUE)
	brazier(m, -2.15, TOP, -0.4, 1.15)
	firewood(m, 2.2, TOP, 0)
	banner(m, 3.45, FLOOR, -2.3, 5.4, OCHRE)
	spears(m, -2.4, -2.4)
}

/** Canal guard post: parapeted terrace, grass hut, great brazier and canoe. */
function canal(m: Mesher) {
	platform(m, BLUE)
	const merlon = (x: number, z: number, along: boolean) => {
		m.box([x, TOP, z], along ? [0.6, 0.35, 0.22] : [0.22, 0.35, 0.6], WHITE)
		m.box(
			[x, TOP + 0.35, z],
			along ? [0.28, 0.25, 0.22] : [0.22, 0.25, 0.28],
			BLUE,
		)
	}
	for (let i = 0; i < 4; i++)
		for (const s of [-1, 1]) merlon(s * 2.55, -0.45 + i * 0.95, false)
	for (let i = -2; i <= 2; i++) merlon(i * 0.95, 2.75, true)
	// Hut: cane-and-mud walls, open to the north.
	m.box([-0.7, TOP, 2.4], [2.5, 1.7, 0.16], PAINT.adobe)
	for (const x of [-1.87, 0.47])
		m.box([x, TOP, 1.85], [0.16, 1.7, 1], PAINT.adobe)
	m.box([-0.7, TOP, 2.3], [2.2, 1.65, 0.03], DARK)
	m.made('timber', () =>
		m.box([-0.7, TOP + 1.6, 1.38], [2.6, 0.15, 0.15], PAINT.timber),
	)
	m.made('thatch', () => {
		m.frustum([-0.7, TOP + 1.7, 1.85], [3.1, 1.8], [2.8, 1.5], 0.25, '#96794a')
		m.frustum(
			[-0.7, TOP + 1.95, 1.85],
			[2.8, 1.5],
			[2.3, 0.15],
			1.1,
			PAINT.thatch,
		)
	})
	m.made('stone', () => m.box([1.65, TOP, 1.9], [0.9, 0.55, 0.9], PAINT.stone))
	brazier(m, 1.65, TOP + 0.55, 1.9, 1.25)
	m.round([1.65, TOP + 0.56, 1.9], 0.6, 0.6, 0.03, SOOT, { sides: 8 })
	firewood(m, 2.05, TOP, 0.8)
	trumpeter(m, -2.05, TOP, -0.45)
	shield(m, -2.81, 1.75, 0.2, BLUE, 1)
	shield(m, -2.81, 1.75, 1.4, RED, 1)
	// Dugout with its paddles along the east side.
	m.made('timber', () => {
		const x = 3.5
		m.box([x, FLOOR, 1], [0.6, 0.08, 3], PAINT.timber)
		for (const s of [-1, 1]) {
			m.box([x + s * 0.3, FLOOR, 1], [0.08, 0.38, 3], PAINT.timber)
			m.frustum(
				[x, FLOOR, 1 + s * 1.72],
				[0.6, 0.45],
				[0.25, 0.3],
				0.38,
				PAINT.timber,
			)
		}
		m.box([x, FLOOR + 0.3, 0.6], [0.6, 0.05, 0.2], PAINT.timber)
		for (const dx of [-0.1, 0.1]) {
			m.box([x + dx, FLOOR + 0.39, 1.2], [0.05, 0.05, 1.7], PAINT.timber)
			m.box([x + dx, FLOOR + 0.39, 2.2], [0.17, 0.04, 0.45], PAINT.timber)
		}
	})
	banner(m, -3.45, FLOOR, -2.3, 5.2, BLUE)
	spears(m, -2.4, -1.6)
}

export const watchtower: HouseModel = {
	w: 8,
	d: 8,
	variants: [room, lookout, canal],
	plain(m) {
		m.frustum([0, 0, 1], [6.2, 4.5], [5.5, 3.8], TOP, WHITE, {
			top: PAINT.paving,
		})
		m.frustum([0, 0, -2.3], [2.6, 2.7], [2.6, 0.1], TOP, SHADE)
		m.box([0, TOP, 2], [4.2, 2.1, 1.6], WHITE, { top: PAINT.roof })
		m.box([0, TOP + 2.1, 2], [4.45, 0.45, 1.65], RED, { top: PAINT.roof })
		m.box([-3.45, 0, -2.3], [0.15, 5.6, 0.15], PAINT.timber)
	},
	// Two warriors on the terrace and youths of the ward at the stair foot.
	zones: [
		{
			x: 0,
			z: -0.2,
			w: 3,
			d: 0.9,
			y: TOP,
			people: 2,
			mix: { warrior: 1 },
			still: 0.8,
		},
		{
			x: 2.55,
			z: -2.4,
			w: 2,
			d: 2,
			y: FLOOR,
			people: 2,
			mix: { warrior: 1, commoner: 2 },
			still: 0.6,
		},
	],
}
