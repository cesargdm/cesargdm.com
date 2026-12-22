import {
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

const WHITE = '#e9e1d0'
const SHADE = '#d6cab2'
const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const BLACK = '#2a2522'
const DARK = '#241c17'
const FLOOR = '#c2b499'
const PORPHYRY = '#6e3b33'
const WATER = '#3d6664'
const CEDAR = '#6e4128'
const EAGLE = '#5a3a22'

/** Platform height, and the lower storey of the hall of Moctezuma above it. */
const P = 1.8
const LOW = 4.4

const NORTH = -Math.PI / 2
const SOUTH = Math.PI / 2
const EAST = Math.PI

/** A chalchihuitl: a jade disc, flat on a wall that faces -x. */
function disc(
	m: Mesher,
	x: number,
	y: number,
	z: number,
	r: number,
	color: string,
) {
	m.face(
		Array.from({ length: 6 }, (_, i) => {
			const a = (i / 6) * Math.PI * 2
			return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]
		}),
		color,
	)
}

/** Disc frieze, cornice, beam ends, parapet and merlons of a wall facing -x. */
function trim(m: Mesher, len: number, h: number, merlons = true) {
	m.box([-0.02, h - 1.15, 0], [0.12, 0.7, len - 0.04], BLACK)
	const count = Math.floor(len / 2)
	for (let i = 0; i < count; i++) {
		const z = (i - (count - 1) / 2) * 2
		disc(m, -0.11, h - 0.8, z, 0.3, WHITE)
		m.detail(() => disc(m, -0.14, h - 0.8, z, 0.12, BLUE))
	}
	m.box([0.1, h - 0.28, 0], [0.8, 0.33, len + 0.1], RED)
	m.detail(() => {
		for (let z = -len / 2 + 0.5; z < len / 2; z += 1.9)
			m.box([-0.3, h - 0.45, z], [0.5, 0.17, 0.2], CEDAR)
	})
	m.box([0.24, h + 0.05, 0], [0.45, 0.45, len - 0.06], WHITE)
	// Stone spouts that drain the flat roof.
	m.detail(() => {
		for (let z = -len / 2 + 4; z < len / 2; z += 9)
			m.box([-0.55, h + 0.02, z], [0.9, 0.16, 0.3], PAINT.stone)
	})
	if (!merlons) return
	const teeth = Math.floor(len / 6.6)
	for (let i = 0; i < teeth; i++) {
		const z = (i - (teeth - 1) / 2) * 6.6
		m.box([0.24, h + 0.5, z], [0.3, 0.42, 1.5], WHITE)
		m.box([0.24, h + 0.92, z], [0.3, 0.42, 0.7], RED)
	}
}

/**
 * A range whose front is at x = 0 looking -x, running along z: `n` doorways, or
 * a portico of `n` bays with pillars, and a dark room behind.
 */
function hall(
	m: Mesher,
	{
		len,
		depth,
		h,
		n,
		portico = false,
		merlons = true,
		roof = PAINT.roof,
	}: {
		len: number
		depth: number
		h: number
		n: number
		portico?: boolean
		merlons?: boolean
		roof?: string
	},
) {
	const reveal = portico ? Math.min(3.4, depth * 0.45) : 1.2
	const bay = len / n
	const open = portico ? bay - 0.85 : Math.min(2.6, bay * 0.6)
	const dh = Math.min(h - 1.4, portico ? 3.6 : 3)
	m.box([(reveal + depth) / 2, 0, 0], [depth - reveal, h, len], WHITE, {
		top: roof,
	})
	m.box([reveal / 2, dh, 0], [reveal, h - dh, len], WHITE, { top: roof })
	for (let i = 0; i <= n; i++) {
		const end = i === 0 || i === n
		const solid = bay - open
		const width = end ? solid / 2 : solid
		const z =
			-len / 2 + i * bay + (i === 0 ? width / 2 : i === n ? -width / 2 : 0)
		const deep = portico && !end ? 0.75 : reveal
		m.box([deep / 2, 0, z], [deep, dh, width], portico && !end ? RED : WHITE)
		if (!portico || end)
			m.box([deep / 2 - 0.03, 0, z], [deep, 0.95, width + 0.06], RED)
		if (portico && !end)
			m.detail(() => {
				m.box([deep / 2, 0, z], [1.05, 0.22, 1.05], PAINT.stone)
				m.box([deep / 2, dh - 0.3, z], [1.1, 0.3, 1.25], CEDAR)
			})
	}
	m.box([0.14, dh - 0.02, 0], [0.4, 0.34, len - 0.1], CEDAR)
	for (let i = 0; i < n; i++) {
		const z = -len / 2 + (i + 0.5) * bay
		const w = portico ? Math.min(1.8, open * 0.5) : open - 0.05
		m.box([reveal - 0.02, 0, z], [0.08, portico ? 2.7 : dh - 0.05, w], DARK)
		if (portico) {
			m.box([reveal - 0.04, 2.7, z], [0.12, 0.28, w + 0.7], CEDAR)
			m.detail(() => {
				for (const side of [-1, 1])
					m.box(
						[reveal - 0.06, 0, z + side * (w / 2 + 0.17)],
						[0.14, 2.7, 0.3],
						RED,
					)
				m.box([reveal - 0.01, 0, z], [0.06, 0.95, open], OCHRE)
			})
		} else
			m.detail(() => {
				// Red jambs, and a cotton door curtain rolled up under the lintel.
				for (const side of [-1, 1])
					m.box(
						[0.5, 0, z + side * (w / 2 - 0.1)],
						[1.05, dh - 0.05, 0.22],
						RED,
					)
				m.box([0.45, dh - 0.45, z], [0.3, 0.36, w - 0.4], i % 3 ? SHADE : OCHRE)
			})
	}
	trim(m, len, h, merlons)
}

/** Draws with its front (-x) turned to `angle`, standing on `y`. */
function place(
	m: Mesher,
	x: number,
	z: number,
	angle: number,
	draw: () => void,
	y = P,
) {
	m.at(x, y, z, angle, draw)
}

/** A stair down from x = 0 towards -x, between ramps ending in cubes. */
function stair(m: Mesher, width: number, rise: number, tread: number) {
	const count = Math.round(rise / 0.3)
	const run = count * tread
	for (let i = 0; i < count; i++) {
		const x = -run + i * tread
		m.box(
			[x / 2, (i * rise) / count, 0],
			[-x, rise / count, width],
			i % 2 ? SHADE : WHITE,
		)
	}
	for (const side of [-1, 1]) {
		const z = side * (width / 2 + 0.55)
		const ring = (x0: number, y: number): [number, number, number][] => [
			[x0, y, z - 0.55],
			[0.02, y, z - 0.55],
			[0.02, y, z + 0.55],
			[x0, y, z + 0.55],
		]
		m.loft(ring(-run - 0.02, 0.02), ring(-tread * 1.5, rise), RED)
		m.box([-tread * 0.75, rise, z], [tread * 1.6, 0.55, 1.2], WHITE)
	}
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0, 0],
		[0.55, 0],
		[0.32, 0.55],
		[0.75, 1.25],
		[0.62, 1.3],
		[0, 1.15],
	].map(([r, h]) => new Vector2(r, h))
	m.add(new LatheGeometry(profile, 8), [x, y, z], '#a4633f')
	m.detail(() =>
		m.add(new IcosahedronGeometry(0.4, 0), [x, y + 1.25, z], '#3b332e'),
	)
}

/** Cloth banner on a pole, with a feather tuft. */
function standard(m: Mesher, x: number, y: number, z: number, color: string) {
	m.detail(() => {
		m.round([x, y, z], 0.1, 0.07, 6, CEDAR, { sides: 6 })
		m.box([x, y + 3.6, z + 0.55], [0.07, 2, 0.95], color)
		m.box([x, y + 4.2, z + 0.55], [0.11, 0.3, 0.97], WHITE)
		m.made('plant', () =>
			m.add(new IcosahedronGeometry(0.4, 0), [x, y + 6.3, z], '#3f6b4a', {
				scale: [1, 1.6, 1],
			}),
		)
	})
}

const GREENS = ['#4f6b33', '#5d7a3a', '#44602f', '#6c8440']
const blob = new IcosahedronGeometry(1, 0)

/** A willow of the chinampas (tall, narrow) or a broad shade tree. */
function tree(
	m: Mesher,
	x: number,
	z: number,
	s: number,
	tall: boolean,
	seed: number,
) {
	const rand = random(seed)
	m.made('timber', () =>
		m.round([x, P, z], 0.3 * s, 0.18 * s, (tall ? 3 : 2.8) * s, '#5a4330', {
			sides: 5,
		}),
	)
	m.made('plant', () => {
		const blobs = tall ? 3 : 4
		for (let i = 0; i < blobs; i++) {
			const spread = tall ? 0.4 : 1.7
			const at: [number, number, number] = [
				x + (rand() - 0.5) * spread * 2 * s,
				P + (tall ? 3 + i * 1.5 : 3.3 + rand() * 1.4) * s,
				z + (rand() - 0.5) * spread * 2 * s,
			]
			const r = (tall ? 1.35 - i * 0.22 : 1.4 + rand() * 0.6) * s
			m.add(blob, at, GREENS[Math.floor(rand() * GREENS.length)]!, {
				scale: [r, r * (tall ? 1.6 : 0.8), r],
				turn: [0, rand() * 3, 0],
			})
		}
	})
}

/** A raised garden bed with its stone kerb and flowers. */
function bed(
	m: Mesher,
	x: number,
	z: number,
	w: number,
	d: number,
	seed: number,
) {
	m.box([x, P, z], [w, 0.28, d], PAINT.stone)
	m.made('earth', () =>
		m.box([x, P + 0.28, z], [w - 0.5, 0.06, d - 0.5], PAINT.earth),
	)
	m.detail(() => {
		const rand = random(seed)
		const flowers = ['#b03a2e', '#d39a2c', '#e8d9b5', '#8c4a6e']
		m.made('plant', () => {
			for (let i = 0; i < Math.round((w * d) / 5); i++) {
				const fx = x + (rand() - 0.5) * (w - 0.9)
				const fz = z + (rand() - 0.5) * (d - 0.9)
				const r = 0.22 + rand() * 0.25
				m.add(blob, [fx, P + 0.34 + r * 0.6, fz], GREENS[i % 4]!, {
					scale: [r, r, r],
				})
				if (i % 2)
					m.add(
						blob,
						[fx, P + 0.34 + r * 1.5, fz],
						flowers[Math.floor(rand() * 4)]!,
						{
							scale: [0.11, 0.09, 0.11],
						},
					)
			}
		})
	})
}

/** A pool down two steps of dressed stone to the water. */
function pool(m: Mesher, x: number, z: number, w: number, d: number) {
	m.box([x, P, z], [w + 4, 0.24, d + 4], PAINT.stone)
	const ring = (grow: number, h: number, t: number, color: string) => {
		for (const s of [-1, 1]) {
			m.box(
				[x, P + 0.24, z + (s * (d + grow - t)) / 2],
				[w + grow, h, t],
				color,
			)
			m.box(
				[x + (s * (w + grow - t)) / 2, P + 0.24, z],
				[t, h, d + grow - t * 2],
				color,
			)
		}
	}
	ring(2.4, 0.3, 0.7, SHADE)
	ring(1, 0.62, 0.55, WHITE)
	m.box([x, P + 0.24, z], [w - 0.1, 0.4, d - 0.1], WATER)
	m.detail(() => {
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				m.box(
					[x + (sx * (w + 0.45)) / 2, P + 0.86, z + (sz * (d + 0.45)) / 2],
					[0.7, 0.45, 0.7],
					RED,
				)
	})
}

/** Sweat bath: a low domed room with its firebox. */
function bath(m: Mesher, x: number, z: number) {
	const dome = [
		[2.5, 0],
		[2.45, 1.1],
		[2, 1.9],
		[1.1, 2.4],
		[0, 2.55],
	].map(([r, h]) => new Vector2(r, h))
	m.add(new LatheGeometry(dome, 10), [x, P, z], WHITE)
	m.round([x, P, z], 2.58, 2.55, 0.5, RED, { sides: 10 })
	m.box([x - 2.4, P, z], [0.7, 1.45, 1.4], WHITE)
	m.box([x - 2.77, P, z], [0.06, 1.15, 0.8], DARK)
	m.box([x + 2.6, P, z], [1.1, 1.1, 1.5], PAINT.stone)
	m.detail(() => m.box([x + 3.17, P + 0.2, z], [0.06, 0.6, 0.7], BLACK))
}

/** Eagle over jaguar, the arms reported above the doors; faces -x, on y = 0. */
function arms(m: Mesher) {
	const coin = (x: number, r: number, color: string) =>
		m.add(new CylinderGeometry(r, r, 0.12, 14), [x, 0, 0], color, {
			turn: [0, 0, Math.PI / 2],
		})
	coin(-0.1, 1.55, RED)
	coin(-0.18, 1.32, WHITE)
	// Jaguar crouched below: body, head, ear, tail and spots.
	m.box([-0.28, -0.85, 0.1], [0.1, 0.4, 1.2], OCHRE)
	m.box([-0.3, -0.7, -0.65], [0.12, 0.45, 0.45], OCHRE)
	m.box([-0.3, -0.3, -0.75], [0.12, 0.16, 0.14], OCHRE)
	m.box([-0.3, -0.6, 0.8], [0.12, 0.55, 0.14], OCHRE)
	for (const z of [-0.2, 0.15, 0.45])
		m.box([-0.35, -0.72, z], [0.05, 0.14, 0.14], BLACK)
	// Eagle stooping on it, wings raised.
	for (const s of [-1, 1]) {
		const wing: [number, number, number][] = [
			[-0.3, -0.05, s * 0.16],
			[-0.3, 0.35, s * 1.15],
			[-0.3, 1, s],
			[-0.3, 0.6, s * 0.75],
			[-0.3, 0.45, s * 0.16],
		]
		m.face(s > 0 ? wing : wing.reverse(), EAGLE)
	}
	m.box([-0.32, -0.35, 0], [0.12, 0.9, 0.4], EAGLE)
	m.box([-0.34, 0.5, -0.1], [0.14, 0.34, 0.34], EAGLE)
	m.box([-0.36, 0.55, -0.38], [0.1, 0.14, 0.24], OCHRE)
}

/** Stacked tribute: bales of cloth, baskets and jars on a mat. */
function tribute(m: Mesher, x: number, z: number, seed: number) {
	const rand = random(seed)
	m.made('thatch', () => m.box([x, P, z], [5, 0.05, 4], PAINT.thatch))
	for (let i = 0; i < 5; i++) {
		const bx = x + (i % 3) * 1.5 - 1.5
		const bz = z + Math.floor(i / 3) * 1.6 - 0.8
		const layers = 1 + Math.floor(rand() * 4)
		for (let k = 0; k < layers; k++)
			m.box(
				[bx, P + 0.05 + k * 0.26, bz],
				[1.1, 0.23, 1.1],
				k % 2 ? WHITE : SHADE,
				{
					angle: (rand() - 0.5) * 0.25,
				},
			)
	}
	m.detail(() => {
		for (let i = 0; i < 6; i++)
			m.round(
				[x + rand() * 4 - 2, P, z + 2.3 + rand()],
				0.35,
				0.25,
				0.5 + rand() * 0.3,
				i % 2 ? '#a4633f' : PAINT.thatch,
				{
					sides: 7,
					top: DARK,
				},
			)
	})
}

function draw(m: Mesher) {
	// The platform, stepped, with a red moulding.
	m.frustum([0, 0, 0], [195.2, 195.2], [193.6, 193.6], 0.75, WHITE)
	m.box([0, 0.75, 0], [194.6, 0.16, 194.6], RED)
	m.frustum([0, 0.91, 0], [193.8, 193.8], [193, 193], 0.62, WHITE)
	m.box([0, 1.53, 0], [194.2, P - 1.53, 194.2], SHADE, { top: FLOOR })
	place(m, -97.1, 0, 0, () => stair(m, 34, P, 0.48), 0)
	place(m, 12, -97.1, NORTH, () => stair(m, 9, P, 0.46), 0)
	place(m, 54, 97.1, SOUTH, () => stair(m, 9, P, 0.46), 0)
	for (const z of [-40, 40])
		place(m, 97.1, z, EAST, () => stair(m, 9, P, 0.46), 0)

	// West range, two storeys: 4 + 4 doors, and 5 ways through the entrance.
	for (const s of [-1, 1]) {
		place(m, -90, s * 53, 0, () =>
			hall(m, { len: 82, depth: 10, h: 4.8, n: 4, merlons: false }),
		)
		place(m, -72, s * 53, EAST, () =>
			hall(m, {
				len: 82,
				depth: 8,
				h: 4.8,
				n: 14,
				portico: true,
				merlons: false,
			}),
		)
		place(
			m,
			-85.5,
			s * 53,
			0,
			() => hall(m, { len: 81, depth: 11.5, h: 4.2, n: 13 }),
			P + 4.8,
		)
		// The back of the upper rooms, over the court.
		place(m, -74, s * 53, EAST, () => trim(m, 81, 4.2), P + 4.8)
		// Ends of the west range, seen from the side streets.
		place(m, -81, s * 94, s < 0 ? NORTH : SOUTH, () => trim(m, 18, 4.8, false))
		place(
			m,
			-79.75,
			s * 93.5,
			s < 0 ? NORTH : SOUTH,
			() => trim(m, 11.4, 4.2),
			P + 4.8,
		)
		standard(m, -92, P, s * 13.5, s < 0 ? RED : OCHRE)
		brazier(m, -94.5, P, s * 10)
	}
	// Painted base of the west range's two end walls.
	for (const s of [-1, 1]) m.box([-81, P, s * 94], [18.1, 0.95, 0.1], RED)
	// The entrance: a deep pillared passage straight into the great court.
	for (const x of [-89.4, -83, -77, -72.6])
		for (const z of [-11.4, -6.8, -2.3, 2.3, 6.8, 11.4]) {
			const end = Math.abs(z) > 11
			m.box([x, P, z], [1.1, 4.1, end ? 1.2 : 1], end ? WHITE : RED)
			m.box([x, P, z], [1.3, 0.3, 1.4], PAINT.stone)
			m.detail(() => m.box([x, P + 3.75, z], [1.5, 0.35, 1.5], CEDAR))
		}
	for (const x of [-89.4, -83, -77, -72.6])
		m.box([x, P + 4.1, 0], [0.8, 0.45, 24], CEDAR)
	m.detail(() => {
		for (let z = -11; z <= 11; z += 1.1)
			m.box([-81, P + 4.5, z], [17.6, 0.22, 0.24], CEDAR)
	})
	m.box([-81, P + 4.72, 0], [18, 0.6, 24], WHITE, { top: PAINT.roof })
	place(m, -90.05, 0, 0, () => trim(m, 24, 5.32, false))
	place(m, -71.95, 0, EAST, () => trim(m, 24, 5.32, false))
	place(
		m,
		-86.5,
		0,
		0,
		() => hall(m, { len: 22, depth: 11, h: 5, n: 5, portico: true }),
		P + 5.32,
	)
	place(m, -75.5, 0, EAST, () => trim(m, 22, 5), P + 5.32)
	place(m, -90.46, 0, 0, () => arms(m), P + 5.1)

	// North and south ranges: rooms to the street, council and guest halls to the courts.
	for (const s of [-1, 1]) {
		const out = s < 0 ? NORTH : SOUTH
		const inward = s < 0 ? SOUTH : NORTH
		place(m, 12, s * 94, out, () =>
			// 20 doors in all; the south side, on the royal canal, has one fewer.
			hall(m, { len: 168, depth: 7, h: 4.8, n: s < 0 ? 3 : 2 }),
		)
		place(m, -38, s * 80, inward, () =>
			hall(m, { len: 68, depth: 7, h: 4.8, n: 13, portico: true }),
		)
		place(m, 10, s * 80, inward, () =>
			hall(m, { len: 28, depth: 7, h: 4.8, n: 1 }),
		)
		place(m, 53, s * 80, inward, () =>
			hall(m, { len: 58, depth: 7, h: 4.8, n: 11, portico: true }),
		)
		place(m, 89, s * 80, inward, () =>
			hall(m, { len: 14, depth: 7, h: 4.8, n: 2 }),
		)
		place(m, 96, s * 87, EAST, () => trim(m, 14, 4.8))
	}
	// East range.
	place(m, 96, 0, EAST, () => hall(m, { len: 160, depth: 7, h: 4.4, n: 2 }))
	for (const s of [-1, 1])
		place(m, 82, s * 42.5, 0, () =>
			hall(m, { len: 75, depth: 7, h: 4.4, n: 14, portico: true }),
		)
	place(m, 82, 0, 0, () => hall(m, { len: 10, depth: 7, h: 4.4, n: 1 }))

	// The hall of Moctezuma (Codex Mendoza 69r): council halls below, a stair between.
	for (const s of [-1, 1]) {
		place(m, -4, s * 44.5, 0, () =>
			hall(m, {
				len: 71,
				depth: 14,
				h: LOW,
				n: 13,
				portico: true,
				merlons: false,
				roof: FLOOR,
			}),
		)
		place(m, 24, s * 42.5, EAST, () =>
			hall(m, {
				len: 75,
				depth: 14,
				h: LOW,
				n: 14,
				portico: true,
				merlons: false,
				roof: FLOOR,
			}),
		)
		// Lords of Tenayuca, Chiconauhtla and Colhuacan lodged beside the ruler.
		place(
			m,
			5,
			s * 42,
			0,
			() => hall(m, { len: 48, depth: 13, h: 4.2, n: 8 }),
			P + LOW,
		)
		place(m, 18, s * 42, EAST, () => trim(m, 48, 4.2), P + LOW)
		brazier(m, -10, P, s * 11.5)
		standard(m, -2.5, P + LOW, s * 17.5, s < 0 ? BLUE : RED)
		brazier(m, -1.5, P + LOW, s * 8.6)
	}
	m.box([10, P, 0], [28, LOW, 18], WHITE, { top: FLOOR })
	place(m, -4, 0, 0, () => stair(m, 15.6, LOW, 0.3))
	place(m, 24, 0, EAST, () => m.box([-0.05, 0, 0], [0.1, 0.95, 10], RED))

	// Throne hall: taller, a wide portico and a black and white crest.
	m.at(5, P + LOW, 0, 0, () => {
		const h = 5.7
		m.box([10, 0, 0], [6, h, 32], WHITE, { top: PAINT.roof })
		m.box([3.5, 4, 0], [7, h - 4, 32], WHITE, { top: PAINT.roof })
		for (const z of [-15.4, -9.6, -3.4, 3.4, 9.6, 15.4]) {
			const end = Math.abs(z) > 15
			m.box(
				[end ? 3.5 : 0.55, 0, z],
				[end ? 7 : 1.1, 4, 1.2],
				end ? WHITE : PORPHYRY,
			)
			m.detail(() => {
				m.box([0.55, 0, z], [1.4, 0.3, 1.45], PAINT.stone)
				m.box([0.55, 3.65, z], [1.45, 0.35, 1.6], CEDAR)
			})
		}
		m.box([0.2, 3.98, 0], [0.55, 0.42, 31.8], CEDAR)
		// Back wall with a painted cloth, and the dais with the reed seat.
		m.box([6.95, 0, 0], [0.08, 4, 29.6], DARK)
		m.box([6.85, 1.3, 0], [0.08, 1.9, 9], RED)
		m.box([5.6, 0, 0], [2.6, 0.45, 6], PAINT.stone)
		m.made('thatch', () => {
			m.box([5.8, 0.45, 0], [1.1, 0.4, 1.2], PAINT.thatch)
			m.box([6.3, 0.45, 0], [0.2, 1.5, 1.2], PAINT.thatch)
		})
		m.detail(() => {
			m.box([5.5, 0.45, 0], [2, 0.05, 2.6], OCHRE)
			for (let z = -14; z <= 14; z += 4)
				if (Math.abs(z) > 4)
					m.box([6.8, 0, z], [0.1, 3.2, 2.2], z % 8 ? OCHRE : BLUE)
		})
		trim(m, 32, h)
		for (const s of [-1, 1])
			m.at(6.5, 0, s * 16, s < 0 ? NORTH : SOUTH, () => trim(m, 12.8, h, false))
		m.at(13, 0, 0, EAST, () => trim(m, 32, h))
	})

	// Divider of the two eastern courts.
	for (const s of [-1, 1])
		place(m, 53, s * 4, s < 0 ? NORTH : SOUTH, () =>
			hall(m, { len: 58, depth: 4, h: 4.2, n: 9, merlons: false }),
		)

	// Great court: trees along its sides, beds, two pools.
	for (const s of [-1, 1]) {
		for (let i = 0; i < 5; i++) {
			const x = -62 + i * 12
			bed(m, x, s * 67, 6, 6, 11 + i + s)
			tree(m, x, s * 67, 1.15 + (i % 2) * 0.25, false, 40 + i + s * 7)
		}
		bed(m, -64, s * 24, 6, 18, 70 + s)
		for (const z of [18, 30]) tree(m, -64, s * z, 1.1, true, 80 + z + s)
		pool(m, -22, s * 27, 9, 12)
	}
	// A paved way from the entrance to the stair, edged in red stone.
	m.box([-40.5, P, 0], [63, 0.05, 7], '#8f8578')
	for (const s of [-1, 1]) m.box([-40.5, P, s * 3.8], [63, 0.08, 0.6], PORPHYRY)
	for (const [x, z] of [
		[-50, -39],
		[-35, -52],
		[-22, -44],
		[-50, 33],
		[-22, 46],
	] as const) {
		bed(m, x, z, 5, 5, x - z)
		tree(m, x, z, 1.2, false, x * 5 + z)
	}
	tribute(m, -58, 50, 3)
	tribute(m, -46, 52, 4)
	tribute(m, -55, 41, 5)

	// North-east: the ruler's garden, with stepped pools and shade.
	pool(m, 53, -43, 18, 24)
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const x = 53 + sx * 20
			const z = -43 + sz * 23
			bed(m, x, z, 11, 18, 100 + sx * 3 + sz)
			for (let i = 0; i < 3; i++)
				tree(
					m,
					x + (i - 1) * 2.6,
					z + (i - 1) * 5.5,
					1 + (i % 2) * 0.3,
					i === 1,
					120 + sx * 9 + sz * 3 + i,
				)
		}
	for (const sz of [-1, 1]) {
		bed(m, 53, -43 + sz * 24, 16, 5, 140 + sz)
		for (const x of [48, 58]) tree(m, x, -43 + sz * 24, 0.9, true, x + sz)
	}

	// South-east: sweat baths, washing pool, kitchen yard.
	for (let i = 0; i < 4; i++) bath(m, 34 + i * 11, 66)
	pool(m, 66, 40, 9, 9)
	for (const [x, z] of [
		[31, 14],
		[31, 36],
		[75, 14],
		[75, 34],
		[75, 54],
	] as const) {
		bed(m, x, z, 5, 5, x + z)
		tree(m, x, z, 1, false, x * 3 + z)
	}
	tribute(m, 35, 23, 6)
	m.detail(() => {
		// Grinding stones, cooking pots and cotton awnings over the cooks.
		for (let i = 0; i < 9; i++) {
			const x = 34 + i * 4.4
			m.box([x, P, 11], [0.9, 0.22, 0.55], '#6c635a')
			m.box([x, P + 0.22, 11], [0.2, 0.14, 0.75], '#544c45')
			m.round([x + 1.8, P, 11.2], 0.45, 0.3, 0.7, '#8d5036', {
				sides: 8,
				top: DARK,
			})
		}
		for (const x of [40, 62]) {
			for (const px of [-5, 5])
				for (const pz of [-2, 2])
					m.round([x + px, P, 12 + pz], 0.09, 0.08, 2.8, CEDAR, { sides: 5 })
			m.box([x, P + 2.8, 12], [10.4, 0.07, 4.4], SHADE)
		}
	})
}

export const moctezuma: LandmarkModel = {
	draw,
	zones: [
		// Gate guards on the west terrace.
		{
			x: -93.6,
			z: 0,
			w: 5,
			d: 30,
			y: P,
			people: 16,
			mix: { warrior: 85, noble: 15 },
			still: 0.85,
			facing: EAST,
		},
		// Nobles and petitioners waiting, barefoot, before the stair.
		{
			x: -38,
			z: 0,
			w: 36,
			d: 34,
			y: P,
			people: 55,
			mix: { noble: 75, warrior: 12, commoner: 9, priest: 4 },
			still: 0.75,
			facing: 0,
		},
		// Litigants at the judges' hall, and captains at the war council.
		{
			x: -10,
			z: -47,
			w: 7,
			d: 28,
			y: P,
			people: 22,
			mix: { commoner: 45, noble: 35, woman: 20 },
			still: 0.7,
			facing: 0,
		},
		{
			x: -10,
			z: 47,
			w: 7,
			d: 28,
			y: P,
			people: 16,
			mix: { noble: 55, warrior: 35, commoner: 10 },
			still: 0.7,
			facing: 0,
		},
		// Tribute porters.
		{
			x: -36,
			z: 48,
			w: 14,
			d: 22,
			y: P,
			people: 26,
			mix: { porter: 72, commoner: 18, noble: 10 },
			still: 0.35,
		},
		// Lords and guard on the upper terrace.
		{
			x: 0,
			z: 0,
			w: 6,
			d: 14,
			y: P + LOW,
			people: 10,
			mix: { noble: 65, warrior: 35 },
			still: 0.85,
			facing: EAST,
		},
		// The garden: few, women of the household.
		{
			x: 38,
			z: -43,
			w: 6,
			d: 22,
			y: P,
			people: 6,
			mix: { woman: 70, noble: 25, commoner: 5 },
			still: 0.4,
		},
		{
			x: 68,
			z: -43,
			w: 6,
			d: 22,
			y: P,
			people: 4,
			mix: { woman: 50, commoner: 50 },
			still: 0.3,
		},
		// Kitchen and bath yard.
		{
			x: 49,
			z: 27,
			w: 16,
			d: 18,
			y: P,
			people: 30,
			mix: { woman: 58, commoner: 34, porter: 8 },
			still: 0.45,
		},
		{
			x: 45,
			z: 54,
			w: 30,
			d: 8,
			y: P,
			people: 10,
			mix: { woman: 40, commoner: 55, noble: 5 },
			still: 0.4,
		},
	],
}
