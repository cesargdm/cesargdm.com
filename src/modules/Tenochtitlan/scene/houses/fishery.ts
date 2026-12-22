import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

type P = [number, number, number]

const C = {
	yard: '#96795a',
	mud: '#62513c',
	reed: '#b39a5c',
	reedDark: '#8c7440',
	thatch2: '#96793f',
	cane: '#6f5a35',
	wood: '#7a5536',
	hull: '#5f4028',
	inside: '#83603f',
	net: '#d6c9a4',
	fish: '#a7a294',
	fishDry: '#b18a4e',
	algae: '#3e7062',
	eggs: '#d9c58c',
	green: '#71803f',
	clay: '#a4573a',
	flint: '#4a4744',
}

/** A pole, three-sided unless thicker, between any two points. */
function rod(m: Mesher, a: P, b: P, r: number, color: string, sides = 3) {
	const d: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
	const l = Math.hypot(...d)
	const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l]
	// u = d × up (or d × east for an upright pole), v = d × u.
	const raw: P = Math.abs(y) > 0.9 ? [0, z, -y] : [-z, 0, x]
	const n = Math.hypot(...raw)
	const u: P = [raw[0] / n, raw[1] / n, raw[2] / n]
	const v: P = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]]
	const ring = (c: P) =>
		Array.from({ length: sides }, (_, k): P => {
			const cos = Math.cos((k * Math.PI * 2) / sides) * r
			const sin = Math.sin((k * Math.PI * 2) / sides) * r
			return [
				c[0] + u[0] * cos + v[0] * sin,
				c[1] + u[1] * cos + v[1] * sin,
				c[2] + u[2] * cos + v[2] * sin,
			]
		})
	const low = ring(a)
	const high = ring(b)
	for (let i = 0; i < sides; i++) {
		const j = (i + 1) % sides
		m.face([low[i]!, low[j]!, high[j]!, high[i]!], color)
	}
}

/** A flat shape seen from both sides. */
function leaf(m: Mesher, points: P[], color: string) {
	m.face(points, color)
	m.face([...points].reverse(), color)
}

/** Diamond mesh of ixtle cord hung between two head points, sagging. */
function net(m: Mesher, a: P, b: P, drop: number, mesh: number) {
	const at = (s: number, t: number): P => {
		const sag = Math.sin(Math.PI * s)
		return [
			a[0] + (b[0] - a[0]) * s,
			a[1] + (b[1] - a[1]) * s - t * drop - sag * (0.12 + t * 0.18),
			a[2] + (b[2] - a[2]) * s + sag * t * 0.15,
		]
	}
	const cord = (p: P, q: P) =>
		leaf(m, [p, q, [q[0], q[1] - 0.04, q[2]], [p[0], p[1] - 0.04, p[2]]], C.net)
	const rows = 3
	for (let k = 1 - rows; k < mesh; k++) {
		const s0 = Math.max(0, k) / mesh
		const s1 = Math.min(mesh, k + rows) / mesh
		const t0 = (Math.max(0, k) - k) / rows
		const t1 = (Math.min(mesh, k + rows) - k) / rows
		cord(at(s0, t0), at(s1, t1))
		cord(at(s0, 1 - t0), at(s1, 1 - t1))
	}
	// Head and foot ropes, in two straight runs each.
	for (const t of [0, 1]) {
		cord(at(0, t), at(0.5, t))
		cord(at(0.5, t), at(1, t))
	}
}

/** Poles with nets hung between them: low to dry, tall to take ducks. */
function nets(m: Mesher, posts: P[], drop: number, mesh: number) {
	for (const [i, p] of posts.entries()) {
		rod(m, [p[0], 0, p[2]], [p[0], p[1] + 0.3, p[2]], 0.08, C.wood)
		const next = posts[i + 1]
		if (next) net(m, p, next, drop, mesh)
	}
}

/** Flat-bottomed dugout, one hollowed trunk, lying along z. */
function canoe(m: Mesher, x: number, z: number, angle: number, length = 4.8) {
	const h = length / 2
	const outline: [number, number][] = [
		[-0.17, -h],
		[0.17, -h],
		[0.43, -h + 0.9],
		[0.43, h - 0.9],
		[0.17, h],
		[-0.17, h],
		[-0.43, h - 0.9],
		[-0.43, -h + 0.9],
	]
	const ring = (wide: number, long: number, y: number) =>
		outline.map(([px, pz]): P => [px * wide, y, pz * long])
	const outLow = ring(0.7, 0.9, 0.04)
	const outHigh = ring(1, 1, 0.5)
	const inHigh = ring(0.76, 0.93, 0.5)
	const inLow = ring(0.6, 0.86, 0.16)
	m.at(x, 0, z, angle, () => {
		m.made('timber', () => {
			for (let i = 0; i < 8; i++) {
				const j = (i + 1) % 8
				m.face([outLow[j]!, outLow[i]!, outHigh[i]!, outHigh[j]!], C.hull)
				m.face([outHigh[j]!, outHigh[i]!, inHigh[i]!, inHigh[j]!], C.wood)
				m.face([inLow[i]!, inLow[j]!, inHigh[j]!, inHigh[i]!], C.inside)
			}
			m.face([...inLow].reverse(), C.inside)
			// Paddle lying across the gunwales.
			rod(m, [-0.55, 0.54, 0.5], [0.75, 0.54, -0.5], 0.035, C.wood)
			leaf(
				m,
				[
					[0.7, 0.55, -0.35],
					[1.15, 0.55, -0.65],
					[1, 0.55, -0.85],
					[0.6, 0.55, -0.55],
				],
				C.wood,
			)
		})
	})
}

function basket(m: Mesher, x: number, z: number, r: number, fill?: string) {
	m.made('thatch', () => {
		m.round([x, 0.04, z], r * 0.72, r, r * 1.1, C.reedDark, {
			sides: 7,
			top: fill ?? PAINT.dark,
		})
		if (fill)
			m.round([x, 0.04 + r * 1.1, z], r * 0.85, 0, r * 0.45, fill, { sides: 7 })
	})
}

/** A petate with cakes of tecuitlatl setting in the sun. */
function cakes(m: Mesher, x: number, z: number) {
	m.made('thatch', () => m.box([x, 0.04, z], [2.1, 0.05, 1.5], C.reed))
	m.made('earth', () => {
		for (let i = 0; i < 12; i++)
			m.box(
				[x - 0.72 + (i % 4) * 0.48, 0.09, z - 0.45 + Math.floor(i / 4) * 0.45],
				[0.36, 0.09, 0.32],
				C.algae,
			)
	})
}

/** Fish hung by the tail from the rails of a trestle. */
function fishRack(m: Mesher, x: number, z: number, w: number, seed: number) {
	const rand = random(seed)
	m.made('timber', () => {
		for (const side of [-1, 1]) {
			const px = x + (side * w) / 2
			rod(m, [px, 0, z - 0.55], [px, 1.85, z], 0.06, C.wood)
			rod(m, [px, 0, z + 0.55], [px, 1.85, z], 0.06, C.wood)
		}
		for (const [y, dz] of [
			[1.78, 0],
			[1.15, -0.22],
			[1.15, 0.22],
		] as const) {
			const rz = z + dz
			rod(m, [x - w / 2 - 0.2, y, rz], [x + w / 2 + 0.2, y, rz], 0.035, C.wood)
			const count = Math.floor(w / 0.27)
			for (let i = 0; i < count; i++) {
				const fx = x - w / 2 + 0.18 + (i * (w - 0.36)) / (count - 1)
				const long = 0.28 + rand() * 0.18
				leaf(
					m,
					[
						[fx, y, rz],
						[fx - 0.08, y - long * 0.55, rz],
						[fx, y - long, rz],
						[fx + 0.08, y - long * 0.55, rz],
					],
					rand() < 0.5 ? C.fish : C.fishDry,
				)
			}
		}
	})
}

/** Three-pronged fish spears (minacachalli) and a dart, stood against a rail. */
function spears(m: Mesher, x: number, z: number) {
	m.made('timber', () => {
		rod(m, [x - 0.2, 1.6, z + 0.15], [x + 0.9, 1.6, z + 0.15], 0.05, C.wood)
		for (const px of [x - 0.15, x + 0.85])
			rod(m, [px, 0, z + 0.12], [px, 1.65, z + 0.12], 0.05, C.wood)
		for (let i = 0; i < 4; i++) {
			const sx = x + i * 0.22
			const top: P = [sx, 2.5, z]
			rod(m, [sx, 0.04, z + 0.6], top, 0.025, C.cane)
			if (i < 3)
				for (const side of [-1, 0, 1])
					rod(m, top, [sx + side * 0.09, 2.85, z - 0.1], 0.018, C.hull)
			else
				leaf(
					m,
					[
						top,
						[sx + 0.05, 2.62, z - 0.03],
						[sx, 2.8, z - 0.08],
						[sx - 0.05, 2.62, z - 0.03],
					],
					C.flint,
				)
		}
	})
}

/** Clumps of tule at the water's edge. */
function reeds(m: Mesher, clumps: [number, number][], seed: number) {
	const rand = random(seed)
	m.made('plant', () => {
		for (const [x, z] of clumps)
			for (let i = 0; i < 7; i++) {
				const px = x + (rand() - 0.5) * 0.7
				const pz = z + (rand() - 0.5) * 0.4
				const h = 0.7 + rand() * 0.8
				leaf(
					m,
					[
						[px - 0.05, 0.04, pz],
						[px + 0.05, 0.04, pz],
						[px + (rand() - 0.5) * 0.4, h, pz],
					],
					C.green,
				)
			}
	})
}

function ground(m: Mesher) {
	const flat = (z0: number, z1: number, color: string) =>
		m.face(
			[
				[-7, 0.04, z1],
				[7, 0.04, z1],
				[7, 0.04, z0],
				[-7, 0.04, z0],
			],
			color,
		)
	m.made('earth', () => {
		flat(-6, 4.3, C.yard)
		flat(4.3, 6, C.mud)
	})
}

/** Thatch in two courses under a ridge along x. */
function thatch(m: Mesher, w: number, d: number, y: number, rise: number) {
	const ring = (rw: number, rd: number, h: number): P[] => [
		[-rw / 2, h, -rd / 2],
		[rw / 2, h, -rd / 2],
		[rw / 2, h, rd / 2],
		[-rw / 2, h, rd / 2],
	]
	m.made('thatch', () => {
		// The underside, seen from beneath the eaves.
		m.face(ring(w, d, y), C.reedDark)
		m.loft(
			ring(w, d, y),
			ring(w * 0.86, d * 0.56, y + rise * 0.5),
			PAINT.thatch,
		)
		m.loft(
			ring(w * 0.9, d * 0.62, y + rise * 0.44),
			ring(w * 0.7, 0.2, y + rise),
			C.thatch2,
		)
		// Ragged ends of the grass along both eaves.
		for (const side of [-1, 1])
			for (let i = 0; i < 16; i++) {
				const x = -w / 2 + (i * w) / 16
				leaf(
					m,
					[
						[x, y + 0.02, (side * d) / 2],
						[x + w / 16, y + 0.02, (side * d) / 2],
						[x + w / 32, y - 0.14 - (i % 3) * 0.06, side * (d / 2 + 0.04)],
					],
					C.reedDark,
				)
			}
		rod(m, [-w * 0.39, y + rise, 0], [w * 0.39, y + rise, 0], 0.14, C.reedDark)
	})
}

/** A xacalli of reed walls on a stone footing, doorway to the street. */
function reedHouse(m: Mesher, x: number, z: number) {
	const w = 5.4
	const d = 3.6
	const h = 2.15
	m.at(x, 0, z, 0, () => {
		const wall = (cx: number, cz: number, ww: number, wd: number) => {
			m.made('stone', () =>
				m.box([cx, 0, cz], [ww + 0.1, 0.3, wd + 0.1], PAINT.stone),
			)
			m.made('thatch', () => m.box([cx, 0.3, cz], [ww, h - 0.3, wd], C.reed))
		}
		wall(0, d / 2, w, 0.18)
		for (const side of [-1, 1]) {
			wall((side * w) / 2, 0, 0.18, d - 0.2)
			wall(side * 1.65, -d / 2, 2.1, 0.18)
		}
		m.made('earth', () =>
			m.box([0, 0, 0], [w - 0.2, 0.08, d - 0.2], PAINT.dark),
		)
		m.made('timber', () => {
			for (const side of [-1, 1]) {
				const px = (side * w) / 2
				m.box([side * 0.62, 0, -d / 2], [0.16, 1.85, 0.3], C.wood)
				rod(m, [px, 0, -d / 2 - 0.1], [px, h, -d / 2 - 0.1], 0.08, C.wood)
				rod(m, [px, 0, d / 2 + 0.1], [px, h, d / 2 + 0.1], 0.08, C.wood)
			}
			m.box([0, 1.85, -d / 2], [1.7, 0.18, 0.32], C.wood)
			// Lashing canes that hold the reeds.
			for (const y of [0.9, 1.65]) {
				for (const side of [-1, 1]) {
					const front = -d / 2 - 0.12
					const flank = side * (w / 2 + 0.12)
					rod(
						m,
						[side * 0.7, y, front],
						[(side * w) / 2, y, front],
						0.035,
						C.cane,
					)
					rod(m, [flank, y, -d / 2], [flank, y, d / 2], 0.035, C.cane)
				}
				rod(
					m,
					[-w / 2, y, d / 2 + 0.12],
					[w / 2, y, d / 2 + 0.12],
					0.035,
					C.cane,
				)
			}
		})
		// Joints between the upright reeds.
		m.made('thatch', () => {
			for (const side of [-1, 1])
				for (let i = 0; i < 6; i++) {
					const sx = side * (0.85 + i * 0.32)
					const fz = -d / 2 - 0.095
					m.face(
						[
							[sx + 0.04, 0.3, fz],
							[sx, 0.3, fz],
							[sx, h, fz],
							[sx + 0.04, h, fz],
						],
						C.reedDark,
					)
				}
		})
		thatch(m, w + 1.1, d + 1.3, h, 1.9)
	})
}

/** Limewashed adobe with a flat earth roof behind a parapet. */
function adobeHouse(m: Mesher, x: number, z: number) {
	const w = 5
	const d = 3.6
	const h = 2.4
	m.at(x, 0, z, 0, () => {
		m.made('stone', () => {
			m.box([0, 0, d / 2 - 0.2], [w + 0.1, 0.35, 0.5], PAINT.stone)
			for (const side of [-1, 1])
				m.box([side * 1.55, 0, -d / 2 + 0.2], [2, 0.35, 0.5], PAINT.stone)
		})
		m.box([0, 0, d / 2 - 0.2], [w, h, 0.4], PAINT.stucco)
		for (const side of [-1, 1]) {
			m.box([side * (w / 2 - 0.2), 0, 0], [0.4, h, d - 0.8], PAINT.stucco)
			m.box([side * 1.55, 0, -d / 2 + 0.2], [1.9, h, 0.4], PAINT.stucco)
			m.box([side * 1.55, 0.35, -d / 2 - 0.02], [1.92, 0.55, 0.06], PAINT.red)
		}
		m.made('earth', () =>
			m.box([0, 0, 0], [w - 0.8, 0.08, d - 0.8], PAINT.dark),
		)
		m.made('timber', () => {
			m.box([0, 1.85, -d / 2 + 0.2], [1.6, 0.2, 0.52], C.wood)
			for (let i = 0; i < 6; i++)
				m.box([-1.9 + i * 0.76, h - 0.22, -d / 2], [0.17, 0.17, 0.35], C.wood)
		})
		m.box([0, 2.05, -d / 2 + 0.2], [1.2, h - 2.05, 0.4], PAINT.stucco)
		m.made('earth', () => m.box([0, h, 0], [w - 0.1, 0.1, d - 0.1], PAINT.roof))
		for (const side of [-1, 1]) {
			const edge = side * (d / 2 - 0.12)
			m.box([0, h, edge], [w + 0.08, 0.4, 0.28], PAINT.stuccoShade)
			m.box(
				[side * (w / 2 - 0.12), h, 0],
				[0.28, 0.36, d - 0.4],
				PAINT.stuccoShade,
			)
		}
	})
}

/** Flat shade of reeds on four posts, open all round. */
function shade(m: Mesher, x: number, z: number, w: number, d: number) {
	m.made('timber', () => {
		for (const sz of [-1, 1]) {
			const pz = z + (sz * d) / 2
			for (const sx of [-1, 1]) {
				const px = x + (sx * w) / 2
				rod(m, [px, 0, pz], [px, 2.15, pz], 0.09, C.wood)
			}
			rod(
				m,
				[x - w / 2 - 0.2, 2.1, pz],
				[x + w / 2 + 0.2, 2.1, pz],
				0.07,
				C.wood,
			)
		}
	})
	m.made('thatch', () => {
		for (let i = 0; i < 5; i++)
			m.box(
				[x - w / 2 + ((i + 0.5) * w) / 5, 2.18 + (i % 2) * 0.04, z],
				[w / 5 + 0.04, 0.12, d + 0.5],
				i % 2 ? C.reed : PAINT.thatch,
			)
	})
}

/** Sheaves of cut tule, for mats and walls. */
function bundles(m: Mesher, x: number, z: number) {
	m.made('thatch', () => {
		for (const [dx, y] of [
			[-0.32, 0.4],
			[0.32, 0.4],
			[0, 0.9],
		] as const) {
			const px = x + dx
			rod(m, [px, y, z - 0.9], [px, y, z + 0.9], 0.3, C.reed, 6)
			rod(m, [px, y, z - 0.3], [px, y, z - 0.18], 0.33, C.cane, 6)
			// Cut ends.
			for (const end of [-0.91, 0.91])
				leaf(
					m,
					[
						[px - 0.2, y - 0.15, z + end],
						[px + 0.2, y - 0.15, z + end],
						[px, y + 0.25, z + end],
					],
					C.reedDark,
				)
		}
	})
}

function jar(m: Mesher, x: number, z: number) {
	const sides = 7
	m.made('earth', () => {
		m.round([x, 0.04, z], 0.18, 0.34, 0.3, C.clay, { sides })
		m.round([x, 0.34, z], 0.34, 0.16, 0.28, C.clay, { sides })
		m.round([x, 0.62, z], 0.16, 0.2, 0.1, C.clay, { sides, top: PAINT.dark })
	})
}

export const fishery: HouseModel = {
	w: 14,
	d: 12,
	variants: [
		(m) => {
			ground(m)
			reedHouse(m, -3.3, -3)
			fishRack(m, 3.9, -3.9, 2.8, 11)
			fishRack(m, 3.9, -2, 2.8, 12)
			nets(
				m,
				[
					[3.3, 1.7, -0.4],
					[6.5, 1.7, 0.9],
					[4.6, 1.7, 3],
				],
				1.35,
				9,
			)
			canoe(m, -5.6, 3.3, 0.08)
			canoe(m, -3.6, 3.5, -0.12, 4.4)
			nets(
				m,
				[
					[-1.9, 4.3, 5.5],
					[2, 4.3, 5.7],
					[5.9, 4.3, 5.4],
				],
				2.5,
				9,
			)
			spears(m, 0.2, -3.3)
			cakes(m, -5.1, 0.1)
			basket(m, -2.9, -0.3, 0.38, C.eggs)
			basket(m, -2.2, 0.4, 0.3, C.fish)
			basket(m, 2.9, 3.4, 0.42)
			jar(m, -0.2, -4.6)
			reeds(
				m,
				[
					[-6.3, 5.6],
					[-0.6, 5.7],
					[1.1, 5.5],
					[6.4, 4.9],
				],
				3,
			)
		},
		(m) => {
			ground(m)
			adobeHouse(m, 3.8, -3.3)
			shade(m, -4.3, -2.7, 3.8, 3)
			fishRack(m, -4.3, -2.7, 2.6, 21)
			bundles(m, -5.9, 1.4)
			canoe(m, 5.7, 3.3, -0.06)
			canoe(m, 3.8, 3.2, 0.14, 4.2)
			nets(
				m,
				[
					[-6.5, 4.3, 5.3],
					[-2.6, 4.3, 5.7],
					[1.3, 4.3, 5.4],
				],
				2.5,
				9,
			)
			nets(
				m,
				[
					[-4.9, 1.7, 3],
					[-2.1, 1.7, 3.8],
				],
				1.35,
				11,
			)
			cakes(m, 4.3, -0.4)
			basket(m, -2.5, -0.9, 0.4, C.fishDry)
			basket(m, -3.4, 0.1, 0.34, C.eggs)
			basket(m, -2.9, 0.9, 0.3, C.algae)
			jar(m, 0.8, -4.4)
			jar(m, 6.3, -0.9)
			spears(m, -1.6, -3.5)
			reeds(
				m,
				[
					[-0.2, 5.7],
					[2.2, 5.5],
					[6.5, 5.7],
					[-6.3, 5.6],
				],
				4,
			)
		},
	],
	plain(m) {
		ground(m)
		m.made('thatch', () => {
			m.box([-3.3, 0, -3], [5.4, 2.15, 3.6], C.reed)
			m.frustum([-3.3, 2.15, -3], [6.5, 4.9], [4.6, 0.2], 1.9, PAINT.thatch)
		})
		m.made('timber', () => {
			m.box([-5.6, 0, 3.3], [0.8, 0.5, 4.6], C.hull)
			m.box([-3.6, 0, 3.5], [0.8, 0.5, 4.2], C.hull)
			leaf(
				m,
				[
					[2.5, 1.7, -3],
					[2.5, 0.8, -3],
					[5.3, 0.8, -3],
					[5.3, 1.7, -3],
				],
				C.fishDry,
			)
			leaf(
				m,
				[
					[-1.9, 4.3, 5.6],
					[-1.9, 3.6, 5.6],
					[5.9, 3.6, 5.5],
					[5.9, 4.3, 5.5],
				],
				C.net,
			)
		})
	},
	zones: [
		{
			x: 0.4,
			z: 1.2,
			w: 3.6,
			d: 3.4,
			y: 0.04,
			people: 4,
			mix: { commoner: 60, woman: 40 },
			still: 0.6,
		},
	],
}
