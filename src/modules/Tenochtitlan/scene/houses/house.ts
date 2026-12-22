import {
	BoxGeometry,
	CylinderGeometry,
	LatheGeometry,
	SphereGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type Spot = readonly [x: number, z: number]
type Rect = readonly [x0: number, z0: number, x1: number, z1: number]

const C = {
	lime: '#e9e1d0',
	adobe: '#ad9070',
	footing: '#7f6258',
	red: '#96382a',
	clay: '#a8593a',
	soot: '#3b312a',
	mat: '#c4a869',
	yard: '#a08463',
	maize: '#d9a93a',
	chile: '#8e2a1e',
	cloth: '#e3d9c2',
	blue: '#3f7f93',
	maguey: '#66806a',
	feather: '#4a3f38',
	shadow: '#140f0b',
}

/** A wall along x or z, with doorways `[centre, width]` measured along it. */
function wall(
	m: Mesher,
	from: Spot,
	to: Spot,
	h: number,
	color: string,
	{
		doors = [] as [number, number][],
		thick = 0.36,
		dado = undefined as string | undefined,
	} = {},
) {
	const alongX = from[1] === to[1]
	const a = alongX ? from[0] : from[1]
	const b = alongX ? to[0] : to[1]
	const cross = alongX ? from[1] : from[0]
	const slab = (
		s: number,
		e: number,
		y: number,
		high: number,
		t: number,
		c: string,
	) => {
		const mid = (s + e) / 2
		m.box(
			alongX ? [mid, y, cross] : [cross, y, mid],
			alongX ? [e - s, high, t] : [t, high, e - s],
			c,
		)
	}
	const lintel = Math.min(1.75, h - 0.25)
	let start = a
	for (const [at, width] of [...doors, [b, 0] as [number, number]]) {
		const end = at - width / 2
		m.made('earth', () => slab(start, end, 0, h, thick, color))
		m.made('stone', () =>
			slab(start - 0.02, end + 0.02, 0, 0.24, thick + 0.1, C.footing),
		)
		if (dado) slab(start - 0.04, end + 0.04, 0.24, 0.42, thick + 0.06, dado)
		// A low yard wall has a plain gap: a lintel there would be at chest height.
		if (width && h > 2) {
			m.made('earth', () =>
				slab(end, at + width / 2, lintel, h - lintel, thick, color),
			)
			slab(
				end - 0.18,
				at + width / 2 + 0.18,
				lintel - 0.02,
				0.14,
				thick + 0.08,
				PAINT.timber,
			)
		}
		start = at + width / 2
	}
}

/** One flat-roofed room: adobe on stone, beams and earth overhead. */
function cell(
	m: Mesher,
	[x0, z0, x1, z1]: Rect,
	door: { side: 's' | 'e' | 'w'; at: number },
	color: string,
	dado?: string,
	h = 2.4,
) {
	const t = 0.36
	const doors = (side: string): [number, number][] =>
		door.side === side ? [[door.at, 0.9]] : []
	wall(m, [x0, z0 + t / 2], [x1, z0 + t / 2], h, color, { dado })
	wall(m, [x0, z1 - t / 2], [x1, z1 - t / 2], h, color, {
		dado,
		doors: doors('s'),
	})
	wall(m, [x0 + t / 2, z0 + t], [x0 + t / 2, z1 - t], h, color, {
		dado,
		doors: doors('w'),
	})
	wall(m, [x1 - t / 2, z0 + t], [x1 - t / 2, z1 - t], h, color, {
		dado,
		doors: doors('e'),
	})

	const cx = (x0 + x1) / 2
	const cz = (z0 + z1) / 2
	const w = x1 - x0
	const d = z1 - z0
	// Smoke-darkened inside, seen through the doorway.
	const inner: Record<typeof door.side, [number, number, number, number]> = {
		s: [door.at, z0 + t + 0.04, 2, 0.05],
		e: [x0 + t + 0.04, door.at, 0.05, 2],
		w: [x1 - t - 0.04, door.at, 0.05, 2],
	}
	const [ix, iz, iw, id] = inner[door.side]
	m.box(
		[ix, 0, iz],
		[Math.min(iw, w - 2 * t), h - 0.05, Math.min(id, d - 2 * t)],
		PAINT.dark,
	)
	m.made('plant', () =>
		m.box([cx, 0.02, cz], [w - 2 * t, 0.04, d - 2 * t], C.mat),
	)

	m.made('earth', () => {
		m.box([cx, h, cz], [w, 0.16, d], color, { top: PAINT.roof })
		for (const [x, z, pw, pd] of [
			[cx, z0 + 0.1, w, 0.2],
			[cx, z1 - 0.1, w, 0.2],
			[x0 + 0.1, cz, 0.2, d - 0.4],
			[x1 - 0.1, cz, 0.2, d - 0.4],
		] as const)
			m.box([x, h + 0.16, z], [pw, 0.24, pd], color)
	})
	if (dado) m.box([cx, h - 0.04, cz], [w + 0.06, 0.1, d + 0.06], dado)
	// Roof beams show under the eaves, across the short span.
	const alongX = w >= d
	const length = alongX ? w : d
	const count = Math.floor(length / 0.85)
	for (let i = 0; i < count; i++) {
		const s = ((i + 0.5) / count - 0.5) * (length - 0.3)
		m.box(
			alongX ? [cx + s, h - 0.22, cz] : [cx, h - 0.22, cz + s],
			alongX ? [0.13, 0.13, d + 0.3] : [w + 0.3, 0.13, 0.13],
			PAINT.timber,
		)
	}
	// Drain spout that empties the flat roof.
	m.made('stone', () =>
		m.box([x1 - 0.5, h + 0.1, z1 + 0.16], [0.14, 0.1, 0.42], PAINT.stone),
	)
	// Rolled mat that closes the doorway.
	const roll = new CylinderGeometry(0.08, 0.08, 1.05, 6)
	m.made('plant', () => {
		if (door.side === 's')
			m.add(roll, [door.at, 1.55, z1 + 0.09], C.mat, {
				turn: [0, 0, Math.PI / 2],
			})
		else
			m.add(
				roll,
				[door.side === 'e' ? x1 + 0.09 : x0 - 0.09, 1.55, door.at],
				C.mat,
				{
					turn: [Math.PI / 2, 0, 0],
				},
			)
	})
}

function pot(m: Mesher, [x, z]: Spot, size: number, color = C.clay, y = 0) {
	const profile = [
		[0.02, 0],
		[0.3, 0.14],
		[0.36, 0.38],
		[0.19, 0.64],
		[0.24, 0.74],
		[0.17, 0.73],
	].map(([r, h]) => new Vector2(r!, h!))
	m.add(new LatheGeometry(profile, 7), [x, y, z], color, {
		scale: [size, size, size],
	})
}

/** Three hearth stones, the clay griddle, a pot and the grinding stone. */
function kitchen(m: Mesher, x: number, z: number) {
	m.made('stone', () => {
		for (let i = 0; i < 3; i++) {
			const a = (i / 3) * Math.PI * 2
			m.box(
				[x + Math.cos(a) * 0.24, 0, z + Math.sin(a) * 0.24],
				[0.18, 0.2, 0.18],
				C.soot,
				{
					angle: -a,
				},
			)
		}
		// Metate, sloping, with its mano.
		m.add(new BoxGeometry(0.34, 0.09, 0.55), [x - 0.75, 0.17, z], PAINT.stone, {
			turn: [0.2, 0, 0],
		})
		m.box([x - 0.75, 0, z - 0.17], [0.3, 0.17, 0.09], PAINT.stone)
		m.box([x - 0.75, 0.2, z - 0.1], [0.42, 0.07, 0.09], C.soot)
	})
	m.round([x, 0.2, z], 0.36, 0.38, 0.05, C.clay, { sides: 8 })
	m.box([x, 0.02, z], [0.2, 0.08, 0.2], '#c8641f')
	pot(m, [x + 0.62, z + 0.1], 0.6, C.soot)
}

/** A light roof of thatch on four posts over the cooking place. */
function ramada(m: Mesher, [x0, z0, x1, z1]: Rect) {
	for (const x of [x0 + 0.12, x1 - 0.12])
		for (const z of [z0 + 0.12, z1 - 0.12])
			m.box(
				[x, 0, z],
				[0.1, z < (z0 + z1) / 2 ? 2.05 : 1.75, 0.1],
				PAINT.timber,
			)
	m.loft(
		[
			[x0, 2, z0],
			[x1, 2, z0],
			[x1, 1.7, z1],
			[x0, 1.7, z1],
		],
		[
			[x0, 2.14, z0],
			[x1, 2.14, z0],
			[x1, 1.84, z1],
			[x0, 1.84, z1],
		],
		PAINT.thatch,
	)
}

/** Backstrap loom: tied to a post, stretched to the weaver's mat. */
function loom(m: Mesher, x: number, z: number) {
	m.box([x, 0, z], [0.1, 1.5, 0.1], PAINT.timber)
	const run = 1.1
	const slope = Math.atan(0.8 / run)
	const long = Math.hypot(run, 0.8)
	const piece = (
		t: number,
		size: number,
		width: number,
		lift: number,
		color: string,
	) =>
		m.add(
			new BoxGeometry(width, 0.03, size),
			[x, 1.15 - 0.8 * t + lift, z + run * t],
			color,
			{ turn: [slope, 0, 0] },
		)
	piece(0.5, long, 0.5, 0, C.cloth)
	piece(0.72, long * 0.34, 0.5, 0.035, C.red)
	piece(0.88, long * 0.1, 0.5, 0.07, C.blue)
	for (const t of [0, 0.5, 1]) piece(t, 0.05, 0.66, 0.06, PAINT.timber)
	m.made('plant', () => m.box([x, 0, z + run + 0.25], [0.8, 0.04, 0.6], C.mat))
}

function turkey(m: Mesher, x: number, z: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.add(new SphereGeometry(0.2, 6, 4), [0, 0.34, 0], C.feather, {
			scale: [1.3, 1, 0.85],
		})
		m.box([-0.27, 0.3, 0], [0.08, 0.28, 0.34], C.soot)
		m.box([0.24, 0.38, 0], [0.07, 0.24, 0.07], C.feather)
		m.box([0.28, 0.6, 0], [0.13, 0.09, 0.08], C.red)
		for (const s of [-0.07, 0.07]) m.box([0, 0, s], [0.04, 0.18, 0.04], C.maize)
	})
}

function maguey(m: Mesher, x: number, z: number) {
	m.made('plant', () => {
		for (let i = 0; i < 7; i++) {
			const a = (i / 7) * Math.PI * 2
			m.add(
				new CylinderGeometry(0, 0.09, 0.85, 4),
				[x + Math.cos(a) * 0.22, 0.3, z - Math.sin(a) * 0.22],
				C.maguey,
				{ turn: [0, a, -0.8] },
			)
		}
		m.add(new CylinderGeometry(0, 0.08, 0.8, 4), [x, 0.4, z], C.maguey)
	})
}

/** November: the harvest dries on the roof, ears in rows and chillies on a mat. */
function drying(m: Mesher, [x, z]: Spot, y: number, seed: number) {
	const next = random(seed)
	m.made('plant', () => {
		m.box([x, y, z], [1.5, 0.03, 1.2], C.mat)
		for (let i = 0; i < 14; i++)
			m.box(
				[x + (next() - 0.5) * 1.2, y + 0.03, z + (next() - 0.5) * 0.9],
				[0.22, 0.07, 0.07],
				i % 4 ? C.maize : C.cloth,
				{ angle: next() * 3 },
			)
		m.box([x + 1.25, y, z], [0.7, 0.05, 0.9], C.chile)
	})
}

/** Notched-log ladder up to the roof, leaning towards -z. */
function ladder(m: Mesher, x: number, z: number) {
	const lean = -0.34
	m.add(new BoxGeometry(0.18, 2.95, 0.14), [x, 1.36, z], PAINT.timber, {
		turn: [lean, 0, 0],
	})
	for (let i = 1; i < 8; i++)
		m.box(
			[x, i * 0.33, z - (i * 0.33 - 1.36) * Math.tan(-lean) + 0.1],
			[0.2, 0.07, 0.1],
			C.soot,
		)
}

/** Household altar: a low bench, a clay censer and marigolds. */
function altar(m: Mesher, x: number, z: number) {
	m.box([x, 0, z], [0.8, 0.45, 0.45], C.lime)
	m.box([x, 0.45, z], [0.86, 0.07, 0.5], C.red)
	m.round([x - 0.2, 0.52, z], 0.07, 0.14, 0.2, C.clay, { sides: 6 })
	m.made('stone', () =>
		m.box([x + 0.12, 0.52, z], [0.16, 0.3, 0.12], PAINT.stone),
	)
	m.made('plant', () => m.box([x + 0.3, 0.52, z], [0.16, 0.12, 0.2], '#d8841f'))
}

function ground(m: Mesher) {
	m.made('earth', () => m.box([0, 0, 0], [9, 0.02, 7], C.yard))
}

export const house: HouseModel = {
	w: 9,
	d: 7,
	variants: [
		// Limed two-room house on the street, yard behind, entry at the side.
		(m) => {
			ground(m)
			cell(m, [-4.4, -3.4, -1.3, -0.3], { side: 's', at: -2.6 }, C.lime, C.red)
			cell(
				m,
				[-1.32, -3.4, 2.3, -0.3],
				{ side: 's', at: 0.5 },
				C.lime,
				C.red,
				2.55,
			)
			wall(m, [2.3, -3.25], [4.45, -3.25], 2.1, C.lime, {
				doors: [[3.3, 0.95]],
				dado: C.red,
			})
			wall(m, [4.3, -3.07], [4.3, 3.4], 1.6, C.lime)
			wall(m, [-4.3, -0.3], [-4.3, 3.4], 1.6, C.lime)
			wall(m, [-4.12, 3.25], [4.12, 3.25], 1.5, C.lime, { doors: [[-1, 1]] })
			ramada(m, [-4.1, 0.7, -1.9, 3.05])
			kitchen(m, -2.8, 1.9)
			pot(m, [-3.7, 0.3], 1.2)
			pot(m, [-3, 0.2], 0.85)
			loom(m, 3.4, -0.2)
			altar(m, 1.8, 0.05)
			drying(m, [-3.2, -1.9], 2.56, 3)
			pot(m, [1.4, -1.2], 0.7, C.clay, 2.71)
			ladder(m, -0.9, 0.15)
			turkey(m, 3.4, 2.3, 2.4)
		},
		// Two households of one family: rooms at right angles round the patio.
		(m) => {
			ground(m)
			cell(m, [-4.4, -3.4, -1.2, 3.4], { side: 'e', at: 0.6 }, C.lime)
			cell(m, [-1.22, -3.4, 2.4, -0.8], { side: 's', at: 0.4 }, C.adobe)
			wall(m, [2.4, -3.25], [4.45, -3.25], 2.1, C.adobe, {
				doors: [[3.3, 0.95]],
			})
			wall(m, [4.3, -3.07], [4.3, 3.4], 1.6, C.adobe)
			wall(m, [-1.2, 3.25], [4.12, 3.25], 1.5, C.adobe, { doors: [[2.6, 1]] })
			ramada(m, [2.3, -2.95, 4.12, -0.8])
			kitchen(m, 3.3, -1.8)
			pot(m, [-0.8, 3], 1.25)
			pot(m, [-0.75, 2.25], 0.9)
			pot(m, [1.9, -0.5], 0.75)
			loom(m, 3.6, 0.8)
			altar(m, -0.55, -0.5)
			drying(m, [-3.2, 1.8], 2.56, 11)
			drying(m, [-0.1, -2.1], 2.56, 5)
			ladder(m, -0.75, 1.6)
			turkey(m, 0.2, 2.9, 0.4)
		},
		// Poorer chinampa household: one bare adobe room, cane fence, maguey.
		(m) => {
			ground(m)
			cell(m, [-4.3, -3.3, 0.9, -0.2], { side: 's', at: -1.5 }, C.adobe)
			const next = random(9)
			m.made('plant', () => {
				const fence = (from: Spot, to: Spot) => {
					const length = Math.hypot(to[0] - from[0], to[1] - from[1])
					const count = Math.round(length / 0.22)
					for (let i = 0; i <= count; i++) {
						const t = i / count
						m.box(
							[
								from[0] + (to[0] - from[0]) * t,
								0,
								from[1] + (to[1] - from[1]) * t,
							],
							[0.1, 1.15 + next() * 0.25, 0.1],
							PAINT.thatch,
						)
					}
				}
				fence([0.95, -3.3], [2.6, -3.3])
				fence([3.6, -3.3], [4.35, -3.3])
				fence([4.35, -3.1], [4.35, 0.2])
				fence([-4.35, 0], [-4.35, 3.3])
			})
			ramada(m, [2.1, -2.9, 4.15, -0.5])
			kitchen(m, 3.2, -1.7)
			pot(m, [1.4, -2.7], 1.3)
			pot(m, [1.35, -1.9], 0.8)
			loom(m, -3.4, 0.5)
			drying(m, [-2.7, -1.7], 2.56, 21)
			ladder(m, 0.4, 0.25)
			maguey(m, -3.5, 2.7)
			maguey(m, 3.6, 1.2)
			maguey(m, 3.5, 2.7)
			turkey(m, -1.7, 2.4, 1.1)
			// Digging stick and canoe paddle against the wall.
			m.add(
				new BoxGeometry(0.06, 1.9, 0.06),
				[-3.9, 0.9, -0.05],
				PAINT.timber,
				{
					turn: [-0.14, 0, 0],
				},
			)
			m.add(
				new BoxGeometry(0.05, 1.7, 0.05),
				[-3.5, 0.82, -0.04],
				PAINT.timber,
				{
					turn: [-0.14, 0, 0.1],
				},
			)
			m.add(
				new BoxGeometry(0.2, 0.45, 0.04),
				[-3.42, 0.22, 0.08],
				PAINT.timber,
				{
					turn: [-0.14, 0, 0.1],
				},
			)
		},
	],
	plain(m) {
		m.box([-1.05, 0, -1.85], [6.7, 2.7, 3.1], C.lime, { top: PAINT.roof })
		m.box([4.3, 0, 0], [0.36, 1.6, 6.8], C.lime)
		m.box([0, 0, 3.25], [8.6, 1.5, 0.36], C.lime)
		m.box([-4.3, 0, 1.55], [0.36, 1.6, 3.7], C.lime)
		m.made('thatch', () =>
			m.box([-3, 1.8, 1.9], [2.2, 0.14, 2.35], PAINT.thatch),
		)
	},
	// The strip of patio left open in all three households.
	zones: [
		{
			x: 1,
			z: 1.6,
			w: 2.4,
			d: 2,
			people: 3,
			mix: { woman: 0.7, commoner: 0.3 },
			still: 0.6,
			facing: Math.PI,
		},
	],
}
