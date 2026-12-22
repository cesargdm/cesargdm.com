import {
	CatmullRomCurve3,
	IcosahedronGeometry,
	LatheGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Díaz del Castillo, ch. 88: "muy lucidos y encalados y barridos y enramados".
const LIME = '#ece5d5'
const SHADE = '#d8ceb8'
const ROOF = '#c6b598'
const INNER = '#726657'
const RED = '#96382a'
const OCHRE = '#c08a3a'
const BLUE = '#3f7f93'
const BLACK = '#2b2623'
const TIMBER = '#67472d'
const STONE = '#8d8478'
const TEZONTLE = '#8a4a3c'
const LEAF = '#4f6b36'
const MAT = '#b39a5e'

/** Height of the platform the whole house stands on. */
const BASE = 1.2

type Point = [number, number, number]

/** A stepped merlon, broad side along local x. */
function merlon(m: Mesher, x: number, y: number, z: number) {
	m.box([x, y, z], [1.1, 0.45, 0.4], LIME)
	m.box([x, y + 0.45, z], [0.55, 0.45, 0.4], LIME)
}

function battlement(m: Mesher, length: number, y: number, z: number) {
	const count = Math.floor(length / 5.1)
	for (let i = 0; i < count; i++)
		merlon(m, ((i + 0.5) / count - 0.5) * length, y, z)
}

/** Cloth at a doorway, gathered to one side. */
function hanging(m: Mesher, x: number, z: number, h: number, color: string) {
	m.box([x, h - 0.16, z], [2.3, 0.1, 0.1], TIMBER)
	m.loft(
		[
			[x - 1.1, h - 1.9, z - 0.04],
			[x - 0.65, h - 1.9, z - 0.04],
			[x - 0.65, h - 1.9, z + 0.04],
			[x - 1.1, h - 1.9, z + 0.04],
		],
		[
			[x - 1.15, h - 0.16, z - 0.04],
			[x + 0.3, h - 0.16, z - 0.04],
			[x + 0.3, h - 0.16, z + 0.04],
			[x - 1.15, h - 0.16, z + 0.04],
		],
		SHADE,
	)
	m.box([x - 0.88, h - 1.72, z], [0.5, 0.22, 0.12], color)
}

/** Sleeping mats under a small canopy, as Díaz describes the beds. */
function bed(m: Mesher, x: number, z: number, color: string) {
	m.made('thatch', () => m.box([x, 0.02, z], [1.3, 0.18, 2.1], MAT))
	for (const sx of [-0.65, 0.65])
		for (const sz of [-1.05, 1.05])
			m.box([x + sx, 0, z + sz], [0.07, 1.7, 0.07], TIMBER)
	m.box([x, 1.7, z], [1.5, 0.08, 2.3], LIME)
	m.box([x, 1.56, z + 1.15], [1.5, 0.14, 0.04], color)
}

/** A swag of green branches. */
function garland(m: Mesher, from: number, to: number, y: number, z: number) {
	m.made('plant', () => {
		for (let i = 0; i <= 6; i++) {
			const t = i / 6
			const sag = 4 * t * (1 - t) * 0.45
			m.add(
				new IcosahedronGeometry(0.19, 0),
				[from + (to - from) * t, y - sag, z],
				i === 3 ? '#c4862f' : LEAF,
				{ turn: [i, i * 2, 0] },
			)
		}
	})
}

function jar(m: Mesher, x: number, y: number, z: number, size = 1) {
	const profile = [
		[0.16, 0],
		[0.36, 0.28],
		[0.34, 0.55],
		[0.15, 0.72],
		[0.21, 0.82],
	].map(([r, h]) => new Vector2(r, h))
	m.made('earth', () =>
		m.add(new LatheGeometry(profile, 8), [x, y, z], '#9a5b3c', {
			scale: [size, size, size],
		}),
	)
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0.45, 0],
		[0.28, 0.5],
		[0.55, 1.05],
		[0.62, 1.15],
		[0.4, 1.1],
	].map(([r, h]) => new Vector2(r, h))
	m.add(new LatheGeometry(profile, 10), [x, y, z], SHADE)
	m.box([x, y + 1.02, z], [0.55, 0.14, 0.55], BLACK)
}

type Hall = {
	length: number
	depth: number
	h: number
	/** Room whose door has been walled up and limed over. */
	sealed?: number
	beds?: boolean
	/** Merlons over the court front too. */
	crown?: boolean
}

/**
 * A range of rooms behind a pillared portico, centred on the origin, floor at 0,
 * front toward local +z.
 */
function hall(m: Mesher, { length, depth, h, sealed, beds, crown }: Hall) {
	const back = -depth / 2
	const front = depth / 2
	const porch = Math.min(4.2, depth * 0.34)
	const line = front - porch
	const wall = 0.8
	const doorH = 3
	const doorW = 2.4

	m.box([0, 0, back + wall / 2], [length, h, wall], LIME)
	for (const side of [-1, 1])
		m.box([side * (length / 2 - wall / 2), 0, 0], [wall, h, depth - 0.02], LIME)
	// Dim linings so the openings read as rooms.
	m.box([0, 0, back + wall + 0.05], [length - 1.7, h, 0.1], INNER)
	m.made('earth', () =>
		m.box(
			[0, 0, (back + wall + line) / 2],
			[length - 1.7, 0.04, line - back - wall],
			'#5e4f3f',
		),
	)

	const rooms = Math.max(1, Math.round((length - 2 * wall) / 8))
	const bay = (length - 2 * wall) / rooms
	for (let i = 0; i < rooms; i++) {
		const x = -length / 2 + wall + bay * (i + 0.5)
		const side = (bay - doorW) / 2
		for (const s of [-1, 1])
			m.box([x + (s * (doorW + side)) / 2, 0, line], [side, h, wall], LIME)
		m.box([x, doorH + 0.3, line], [doorW, h - doorH - 0.3, wall], LIME)
		m.box([x, doorH, line], [doorW + 0.7, 0.3, wall + 0.14], TIMBER)
		// Partition between rooms.
		if (i)
			m.box(
				[x - bay / 2, 0, (back + line) / 2],
				[0.5, h - 0.1, line - back - wall],
				INNER,
			)
		if (i === sealed) {
			// Díaz ch. 93: the treasure room's door, freshly walled up and limed.
			m.box([x, 0, line + 0.1], [doorW, doorH, 0.5], '#f8f5ec')
			continue
		}
		for (const s of [-1, 1])
			m.box(
				[x + s * (doorW / 2 + 0.12), 0, line + wall / 2 + 0.05],
				[0.24, doorH, 0.1],
				RED,
			)
		m.detail(() => {
			hanging(m, x, line + wall / 2 + 0.16, doorH, i % 2 ? RED : BLUE)
			if (beds) bed(m, x + 0.8, (back + line) / 2 + 0.2, i % 2 ? OCHRE : RED)
			m.made('thatch', () =>
				m.box([x - bay * 0.2, 0.05, line + 1.7], [1.6, 0.04, 2], MAT),
			)
			if (i % 2) jar(m, x + bay * 0.42, 0, line + 0.9)
		})
	}

	// Portico: square pillars on stone bases, wooden capitals and a long beam.
	const spans = Math.max(1, Math.round((length - wall) / 4))
	const span = (length - wall) / spans
	const beam = h - 1.15
	for (let i = 0; i <= spans; i++) {
		const x = -(length - wall) / 2 + i * span
		m.made('stone', () =>
			m.box([x, 0, front - 0.45], [0.95, 0.25, 0.95], STONE),
		)
		m.box([x, 0.25, front - 0.45], [0.7, beam - 0.5, 0.7], LIME)
		m.box([x, 0.25, front - 0.45], [0.76, 0.85, 0.76], RED)
		m.box([x, beam - 0.25, front - 0.45], [1.3, 0.25, 0.8], TIMBER)
		if (i < spans)
			m.detail(() => {
				garland(m, x + 0.4, x + span - 0.4, beam - 0.05, front - 0.05)
			})
	}
	m.box([0, beam, front - 0.45], [length, 0.35, 0.75], TIMBER)
	m.box([0, beam + 0.35, front - 0.45], [length, h - beam - 0.35, 0.72], LIME)

	// Flat roof, cornice and parapet.
	m.box([0, h, 0], [length, 0.3, depth], SHADE, { top: ROOF })
	for (const [z, out] of [
		[front, 1],
		[back, -1],
	] as const) {
		m.box([0, h - 0.45, z + out * 0.02], [length + 0.16, 0.3, 0.2], RED)
		m.box([0, h - 0.15, z + out * 0.08], [length + 0.3, 0.45, 0.3], LIME)
		m.box([0, h + 0.3, z - out * 0.22], [length, 0.55, 0.44], LIME)
		// The blind back of a range is the outer wall; merlons show strength there
		// and on the court front only where the eye goes.
		if (out < 0 || crown) battlement(m, length, h + 0.85, z - out * 0.22)
	}
	for (const s of [-1, 1])
		m.box([s * (length / 2 - 0.22), h + 0.3, 0], [0.44, 0.55, depth - 1], LIME)

	// Painted dado, beam ends and roof spouts on the back.
	m.box([0, 0, back - 0.03], [length + 0.08, 0.9, 0.1], RED)
	m.box([0, 0.9, back - 0.03], [length + 0.08, 0.14, 0.1], BLACK)
	m.detail(() => {
		for (let x = -length / 2 + 1; x < length / 2 - 0.5; x += 1.6)
			m.box([x, h - 0.8, back - 0.2], [0.24, 0.24, 0.45], TIMBER)
		m.made('stone', () => {
			for (let x = -length / 2 + 5; x < length / 2 - 3; x += 11) {
				m.box([x, h + 0.14, back - 0.5], [0.34, 0.2, 1.1], STONE)
				// Rain stain under the spout.
				m.box([x, 1.1, back - 0.04], [0.3, h - 1.6, 0.06], '#d3c9b4')
			}
		})
	})
}

function tower(m: Mesher, x: number, z: number) {
	const h = 8
	m.frustum([x, 0, z], [6.4, 6.4], [5.8, 5.8], h, LIME, { top: ROOF })
	m.box([x, 0, z], [6.5, 1, 6.5], RED)
	m.box([x, h - 1.5, z], [6.1, 0.25, 6.1], BLACK)
	m.box([x, h - 1.25, z], [6.2, 0.6, 6.2], RED)
	m.box([x, h - 0.3, z], [6.5, 0.45, 6.5], LIME)
	for (let side = 0; side < 4; side++)
		m.at(x, 0, z, (side * Math.PI) / 2, () => {
			m.box([0, h + 0.15, 2.7], [5.8, 0.4, 0.4], LIME)
			for (const t of [-2, 0, 2]) merlon(m, t, h + 0.55, 2.7)
			m.box([0, 4.6, 3], [0.8, 1.3, 0.14], BLACK)
			m.detail(() => {
				for (const t of [-1.9, 0, 1.9]) disc(m, t, h - 0.95, 3.14)
			})
		})
}

/** The stone roundels of a lordly house (Codex Mendoza, f. 69r), facing +z. */
function disc(m: Mesher, x: number, y: number, z: number) {
	m.box([x, y - 0.22, z], [0.44, 0.44, 0.08], LIME)
	m.box([x, y - 0.11, z + 0.06], [0.22, 0.22, 0.08], BLUE)
}

/** A plumed serpent in relief, head toward local -x, wall behind at z = 0. */
function serpent(m: Mesher) {
	const points = Array.from(
		{ length: 9 },
		(_, i) =>
			new Vector3(-2.4 + i * 0.6, Math.sin(i * 1.55) * 0.34 + 0.55, 0.16),
	)
	m.made('stone', () => {
		m.add(
			new TubeGeometry(new CatmullRomCurve3(points), 24, 0.19, 6),
			[0, 0, 0],
			'#b7ad9c',
		)
		m.box([-2.7, 0.3, 0.2], [0.75, 0.32, 0.42], '#b7ad9c')
		m.box([-2.75, 0.74, 0.2], [0.65, 0.2, 0.42], '#b7ad9c')
		m.box([-2.88, 0.62, 0.23], [0.12, 0.12, 0.3], LIME)
		for (const [i, p] of points.entries())
			m.box([p.x, p.y + 0.14, 0.12], [0.16, 0.36, 0.14], i % 2 ? BLUE : OCHRE)
	})
}

/** The one great door, on the east toward the precinct. */
function gate(m: Mesher) {
	const h = 6.4
	// Piers at both faces of the passage leave three openings.
	for (const x of [52.6, 65.4]) {
		for (const [z, width] of [
			[-7.1, 1.8],
			[-2.7, 1.4],
			[2.7, 1.4],
			[7.1, 1.8],
		] as const) {
			m.box([x, BASE, z], [1.2, 4, width], LIME)
			m.box([x, BASE, z], [1.3, 1, width + 0.08], RED)
		}
		m.box([x, BASE + 4, 0], [1.34, 0.45, 16.1], TIMBER)
		m.box([x, BASE + 4.45, 0], [1.2, h - 4.45, 16], LIME)
	}
	for (const z of [-7.6, 7.6])
		m.box([59, BASE, z], [11.6, h, 0.8], LIME, { top: ROOF })
	m.box([59, BASE + h, 0], [14.2, 0.35, 16.4], SHADE, { top: ROOF })
	// Raised attic with the carvings found under the Monte de Piedad.
	const y = BASE + h + 0.35
	m.box([64.9, y, 0], [2.2, 2.1, 17], LIME)
	m.box([64.9, y + 2.1, 0], [2.6, 0.4, 17.4], RED)
	m.made('stone', () => m.box([66.02, y + 0.2, 0], [0.1, 1.7, 15.6], TEZONTLE))
	m.at(66.1, y + 0.3, 0, Math.PI / 2, () => {
		// Local x runs north to south reversed, so the two heads face outward.
		m.at(-4.6, 0, 0, 0, () => serpent(m))
		m.at(4.6, 0, 0, Math.PI, () => m.at(0, 0, -0.34, 0, () => serpent(m)))
		// The second carving: a fan of feathers, a headdress.
		m.made('stone', () => {
			for (let i = -3; i <= 3; i++) {
				const top = 1.45 - Math.abs(i) * 0.12
				const ring = (x: number, height: number, w: number): Point[] => [
					[x - w, height, 0],
					[x + w, height, 0],
					[x + w, height, 0.18],
					[x - w, height, 0.18],
				]
				m.loft(
					ring(i * 0.1, 0.35, 0.06),
					ring(i * 0.36, top, 0.15),
					i % 2 ? BLUE : '#b7ad9c',
				)
			}
		})
		m.box([0, 0.1, 0.1], [1.2, 0.35, 0.22], OCHRE)
	})
	for (let z = -7; z <= 7; z += 2.8)
		m.at(65.6, 0, z, Math.PI / 2, () => merlon(m, 0, y + 2.5, 0))
	// Stair to the street.
	for (let i = 0; i < 4; i++)
		m.made('stone', () =>
			m.box(
				[66 + (4 - i) * 0.19, i * 0.3, 0],
				[(4 - i) * 0.38, 0.3, 18],
				i % 2 ? STONE : '#9b9284',
			),
		)
	m.detail(() => {
		for (const z of [-10.2, 10.2]) brazier(m, 67.2, 0, z)
		for (const z of [-4.9, 0, 4.9])
			m.at(66.15, 0, z, Math.PI / 2, () => garland(m, -1.8, 1.8, BASE + 4.3, 0))
	})
}

/** The house's own shrine, facing east. */
function oratory(m: Mesher) {
	const tiers = [
		[14, 17],
		[12, 14.6],
		[10, 12.2],
	] as const
	tiers.forEach(([w, d], i) => {
		const y = i * 1.5
		m.frustum([-i, y, 0], [w, d], [w - 0.5, d - 0.5], 1.2, LIME)
		m.box([-i, y + 1.2, 0], [w - 0.2, 0.3, d - 0.2], i === 1 ? OCHRE : RED, {
			top: SHADE,
		})
	})
	// Stair and balustrades, rising west to 4.5 m.
	for (let i = 0; i < 15; i++) {
		const east = 9.2 - i * 0.3
		m.box(
			[(2.5 + east) / 2, i * 0.3, 0],
			[east - 2.5, 0.3, 4.4],
			i % 2 ? SHADE : LIME,
		)
	}
	for (const z of [-2.55, 2.55])
		m.loft(
			[
				[2.4, 0, z - 0.35],
				[9.6, 0, z - 0.35],
				[9.6, 0, z + 0.35],
				[2.4, 0, z + 0.35],
			],
			[
				[2.4, 5, z - 0.35],
				[4.3, 5, z - 0.35],
				[4.3, 5, z + 0.35],
				[2.4, 5, z + 0.35],
			],
			RED,
		)
	const y = 4.5
	m.box([-5.2, y, 0], [0.6, 3, 7], LIME)
	for (const z of [-3.2, 3.2]) {
		m.box([-2.9, y, z], [4.6, 3, 0.6], LIME)
		m.box([-0.6, y, z * 0.66], [0.6, 3, 2.3], LIME)
		m.box([-0.55, y, z * 0.66], [0.62, 0.8, 2.34], RED)
	}
	m.box([-4.85, y, 0], [0.1, 3, 5.8], BLACK)
	m.made('stone', () => {
		m.box([-4, y, 0], [1.1, 0.7, 1.6], STONE)
		m.frustum([-4, y + 0.7, 0], [0.8, 1.1], [0.5, 0.6], 1, STONE)
		m.box([-3.9, y + 1.7, 0], [0.55, 0.5, 0.65], STONE)
	})
	m.box([-0.6, y + 2.55, 0], [0.75, 0.35, 2.2], TIMBER)
	m.box([-2.9, y + 3, 0], [5.4, 0.45, 7.4], RED)
	m.frustum([-2.9, y + 3.45, 0], [5.6, 7.6], [2.6, 5.4], 2.6, LIME, {
		top: ROOF,
	})
	m.box([-2.9, y + 6.05, 0], [2.9, 0.3, 5.7], BLACK)
	for (let i = -2; i <= 2; i++)
		m.box([-2.9, y + 6.35, i * 1.1], [0.4, 0.75, 0.5], i % 2 ? LIME : RED)
	m.detail(() => {
		for (const z of [-3.6, 3.6]) brazier(m, 0.9, y, z)
		for (const side of [0, Math.PI])
			m.at(-2.9, 0, 0, side, () => {
				for (let i = -2; i <= 2; i++) disc(m, i, y + 3.22, 3.75)
			})
	})
}

/** A small planted court with a basin of water. */
function garden(m: Mesher) {
	const next = random(1469)
	m.made('stone', () => {
		for (const [x, z, w, d] of [
			[0, -2.2, 6.4, 0.5],
			[0, 2.2, 6.4, 0.5],
			[-3, 0, 0.5, 3.9],
			[3, 0, 0.5, 3.9],
		] as const)
			m.box([x, 0, z], [w, 0.55, d], STONE)
	})
	m.box([0, 0, 0], [5.6, 0.3, 4], BLUE)
	for (const x of [-10, 10])
		for (const z of [-12, 12]) {
			m.made('earth', () => m.box([x, 0, z], [8, 0.25, 10], '#5c4630'))
			m.made('timber', () =>
				m.round([x, 0, z], 0.35, 0.2, 3.2, TIMBER, { sides: 6 }),
			)
			m.made('plant', () => {
				for (let i = 0; i < 6; i++)
					m.add(
						new IcosahedronGeometry(1.1 + next() * 0.7, 1),
						[
							x + (next() - 0.5) * 2.6,
							3.4 + next() * 2,
							z + (next() - 0.5) * 2.6,
						],
						i % 2 ? LEAF : '#5f7a3a',
						{ scale: [1, 0.75, 1] },
					)
			})
			m.detail(() => {
				m.made('plant', () => {
					for (let i = 0; i < 20; i++)
						m.add(
							new IcosahedronGeometry(0.25, 0),
							[x + (next() - 0.5) * 7, 0.4, z + (next() - 0.5) * 9],
							i % 5 ? LEAF : i % 2 ? '#b8452f' : '#d9a12f',
						)
				})
			})
		}
}

/** Dark basalt flags, as INAH found them in an open court of the house. */
function paving(
	m: Mesher,
	[x0, x1]: [number, number],
	[z0, z1]: [number, number],
) {
	const next = random(2020)
	m.made('stone', () => {
		m.box(
			[(x0 + x1) / 2, BASE, (z0 + z1) / 2],
			[x1 - x0, 0.02, z1 - z0],
			'#6c675f',
		)
		const columns = Math.round((x1 - x0) / 2.6)
		const rows = Math.round((z1 - z0) / 3.4)
		const w = (x1 - x0) / columns
		const d = (z1 - z0) / rows
		const y = BASE + 0.05
		for (let i = 0; i < columns; i++) {
			// Courses are staggered, with part slabs closing each end.
			const shift = i % 2 ? d * 0.45 : 0
			for (let j = 0; j <= rows; j++) {
				const near = Math.max(z0, z0 + (j - 1) * d + shift)
				const far = Math.min(z1, z0 + j * d + shift)
				if (far - near < 0.3) continue
				const x = x0 + i * w
				const pick = next()
				m.face(
					[
						[x + 0.05, y, near + 0.05],
						[x + 0.05, y, far - 0.05],
						[x + w - 0.05, y, far - 0.05],
						[x + w - 0.05, y, near + 0.05],
					],
					pick < 0.33 ? '#8b857b' : pick < 0.66 ? '#96907f' : '#7f7a70',
				)
			}
		}
	})
}

export const axayacatl: LandmarkModel = {
	draw(m) {
		m.box([-1, 0, 0], [134, BASE, 114], SHADE, { top: '#d5cab2' })
		m.made('stone', () => m.box([-1, 0, 0], [134.12, 0.5, 114.12], STONE))

		const range = (
			x: number,
			z: number,
			angle: number,
			options: Hall,
			y = BASE,
		) => m.at(x, y, z, angle, () => hall(m, options))

		// Great court: halls north and south, the door range to the east.
		range(14, -48.5, 0, { length: 76, depth: 17, h: 5, sealed: 3 })
		range(14, 48.5, Math.PI, { length: 76, depth: 17, h: 5 })
		for (const side of [-1, 1])
			range(59, side * 32.5, -Math.PI / 2, { length: 49, depth: 14, h: 5 })
		gate(m)

		// The lord's hall on the west side, raised, with rooms above.
		m.box([-15, BASE, 0], [18, 1.2, 80], LIME)
		m.box([-6, BASE, 0], [0.12, 0.3, 80.1], RED)
		range(
			-15,
			0,
			Math.PI / 2,
			{ length: 80, depth: 18, h: 5.2, beds: true, crown: true },
			BASE + 1.2,
		)
		for (let i = 0; i < 3; i++)
			m.box(
				[-6 + (3 - i) * 0.17, BASE + i * 0.3, 0],
				[(3 - i) * 0.34, 0.3, 30],
				i % 2 ? SHADE : LIME,
			)
		range(
			-17,
			0,
			Math.PI / 2,
			{ length: 34, depth: 12, h: 3.6, beds: true, crown: true },
			BASE + 6.7,
		)

		// Inner courts behind: the shrine to the north, a garden to the south.
		range(-62, 0, Math.PI / 2, { length: 114, depth: 12, h: 4.6, beds: true })
		for (const [z, angle] of [
			[-51, 0],
			[0, Math.PI],
			[51, Math.PI],
		] as const)
			range(-40, z, angle, { length: 32, depth: 12, h: 4.6 })
		m.at(-42, BASE, -25.5, 0, () => oratory(m))
		m.at(-40, BASE, 25.5, 0, () => garden(m))

		paving(m, [-6, 52], [-40, 40])
		paving(m, [52, 66], [-7.2, 7.2])
		paving(m, [-56, -24], [-45, -6])

		for (const x of [-66.2, -24, 22, 64.4])
			for (const z of [-55.6, 55.6]) tower(m, x, z)
		for (const z of [-19, 19]) tower(m, -66.2, z)
		for (const z of [-12.5, 12.5]) tower(m, 64.4, z)

		m.detail(() => {
			for (const z of [-17, 17]) brazier(m, -3, BASE, z)
			// Firewood, rolled mats and water jars: the house is being made ready.
			m.made('timber', () => {
				for (let i = 0; i < 24; i++)
					m.box(
						[40 + (i % 8) * 0.3, BASE + Math.floor(i / 8) * 0.22, -37.5],
						[0.22, 0.2, 1.6],
						TIMBER,
					)
			})
			m.made('thatch', () => {
				for (let i = 0; i < 7; i++)
					m.round(
						[30 + i * 0.75, BASE, 37.8 + (i % 2) * 0.5],
						0.32,
						0.3,
						1.1 + (i % 3) * 0.3,
						MAT,
						{ sides: 8 },
					)
			})
			for (let i = 0; i < 6; i++) jar(m, 46 + i * 0.9, BASE, 38, 1.2)
			// Feather standards on the door towers.
			for (const z of [-12.5, 12.5]) {
				m.box([64.4, 8, z], [0.14, 4.6, 0.14], TIMBER)
				m.made('plant', () => {
					for (let i = 0; i < 9; i++)
						m.add(
							new IcosahedronGeometry(0.28, 0),
							[
								64.4,
								12.4 + Math.sin((i / 8) * Math.PI) * 0.6,
								z - 0.9 + i * 0.22,
							],
							i % 2 ? '#2f7a55' : OCHRE,
							{ scale: [0.5, 1.8, 0.7] },
						)
				})
				m.box([64.4, 10.2, z + 0.55], [0.06, 1.8, 0.95], RED)
				m.box([64.4, 10.9, z + 0.55], [0.09, 0.3, 0.97], LIME)
			}
		})
	},
	zones: [
		{
			x: 22,
			z: 0,
			w: 48,
			d: 62,
			y: BASE + 0.05,
			people: 44,
			mix: { porter: 30, commoner: 30, woman: 24, noble: 14, priest: 2 },
			still: 0.35,
			facing: 0,
		},
		{
			x: -28.5,
			z: -25.5,
			w: 6,
			d: 26,
			y: BASE + 0.05,
			people: 6,
			mix: { priest: 75, noble: 25 },
			still: 0.6,
			facing: Math.PI,
		},
	],
}
