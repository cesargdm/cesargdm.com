import {
	ConeGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

type Point = [number, number, number]

// Diameter 16.44 m: López Luján and Barrera 2011.
const R = 8.2
const BATTER = 0.12
// Half width of each stair with its balustrades; 9 risers of 0.28 m.
const HALF = 2
const RAIL = 0.45
const STEPS = 9
const TREAD = 0.25
const RUN = STEPS * TREAD

const C = {
	lime: '#e9e1d0',
	grime: '#cfc2a8',
	floor: '#d3c7ad',
	head: '#c9bea6',
	headDark: '#9d917c',
	red: '#96382a',
	blue: '#3f7f93',
	ochre: '#c08a3a',
	soot: '#6d6153',
	blood: '#7a4636',
	leaf: '#4c5a2c',
	leafLight: '#66702f',
	bark: '#5a4632',
	ember: '#d2641e',
	paper: '#e6dfce',
}

/** One flank of the drum, outside the stairs: a circular segment, so convex. */
function segment(side: number, y: number, r: number): Point[] {
	const from = Math.asin(HALF / r)
	const count = 30
	const ring = Array.from({ length: count + 1 }, (_, i): Point => {
		const a = from + ((Math.PI - 2 * from) * i) / count
		return [Math.cos(a) * r, y, side * Math.sin(a) * r]
	})
	return side > 0 ? ring : ring.reverse()
}

/** Extrudes a side profile (x, y; clockwise seen from the south) across z. */
function slab(
	m: Mesher,
	profile: [number, number][],
	z0: number,
	z1: number,
	color: string,
) {
	const at = (z: number) => profile.map(([x, y]): Point => [x, y, z])
	m.face(at(z1).reverse(), color)
	m.face(at(z0), color)
	profile.forEach(([x, y], i) => {
		const [nx, ny] = profile[(i + 1) % profile.length]!
		m.face(
			[
				[x, y, z0],
				[x, y, z1],
				[nx, ny, z1],
				[nx, ny, z0],
			],
			color,
		)
	})
}

/** Stair climbing east from the west edge; `foot` is its distance from the centre. */
function stair(m: Mesher, foot: number, h: number) {
	const top = foot - RUN
	const rise = h / STEPS
	for (let i = 0; i < STEPS; i++) {
		const x = -foot + i * TREAD
		m.box(
			[(x - top) / 2, i * rise, 0],
			[-top - x, rise, (HALF - RAIL) * 2],
			i % 2 ? C.grime : C.floor,
		)
	}
	// Two slopes and a knot on top, as in Primeros Memoriales f. 269r.
	const bend = -foot + RUN * 0.72
	for (const side of [-1, 1]) {
		const z0 = side * HALF
		const z1 = side * (HALF - RAIL)
		slab(
			m,
			[
				[-foot, 0],
				[-foot, 0.3],
				[bend, h * 0.74],
				[-top - 0.06, h + 0.2],
				[-top + 0.3, h + 0.2],
				[-top + 0.3, 0],
			],
			Math.min(z0, z1),
			Math.max(z0, z1),
			C.lime,
		)
		m.box(
			[-top + 0.07, h + 0.2, (z0 + z1) / 2],
			[0.55, 0.34, RAIL + 0.1],
			C.red,
		)
		m.box([-top + 0.07, h + 0.54, (z0 + z1) / 2], [0.42, 0.12, RAIL], C.lime)
	}
}

/** Tenoned serpent head, jaws open, facing local +x: the big ones basalt, the rest tuff. */
function head(m: Mesher, big: boolean) {
	const s = big ? 1.05 : 0.9
	const stone = big ? '#8b8173' : '#b3a58d'
	const part = (profile: [number, number][], wide: number, color = stone) =>
		slab(
			m,
			profile.map(([x, y]) => [x * s, y * s]),
			(-wide / 2) * s,
			(wide / 2) * s,
			color,
		)
	m.made('stone', () => {
		// Collar of the tenon, then skull, snout and the upturned nose.
		part(
			[
				[-0.04, -0.23],
				[-0.04, 0.22],
				[0.08, 0.2],
				[0.08, -0.21],
			],
			0.46,
		)
		part(
			[
				[0.08, -0.04],
				[0.08, 0.16],
				[0.17, 0.22],
				[0.25, 0.15],
				[0.25, -0.04],
			],
			0.4,
		)
		part(
			[
				[0.25, -0.04],
				[0.25, 0.13],
				[0.41, 0.09],
				[0.46, -0.04],
			],
			0.3,
		)
		part(
			[
				[0.38, 0.07],
				[0.41, 0.19],
				[0.48, 0.2],
				[0.49, 0.1],
				[0.45, 0.04],
			],
			0.18,
		)
		part(
			[
				[0.08, -0.21],
				[0.08, -0.13],
				[0.42, -0.14],
				[0.39, -0.21],
			],
			0.32,
		)
		part(
			[
				[0.08, -0.13],
				[0.08, -0.04],
				[0.2, -0.04],
				[0.2, -0.135],
			],
			0.26,
			'#4a3a30',
		)
		for (const side of [-1, 1])
			m.box(
				[0.19 * s, 0.17 * s, side * 0.15 * s],
				[0.17 * s, 0.06, 0.11 * s],
				stone,
			)
	})
	m.detail(() => {
		for (const side of [-1, 1]) {
			// Ringed round eye.
			for (const [radius, depth, color] of [
				[0.06, 0.04, C.lime],
				[0.028, 0.07, PAINT.black],
			] as const)
				m.add(
					new CylinderGeometry(radius * s, radius * s, depth, 8),
					[0.18 * s, 0.07 * s, side * 0.2 * s],
					color,
					{ turn: [Math.PI / 2, 0, 0] },
				)
			for (const x of [0.25, 0.32, 0.41]) {
				const fang = x > 0.4
				m.add(
					new ConeGeometry(fang ? 0.025 : 0.022, fang ? 0.11 : 0.055, 4),
					[x * s, (fang ? -0.09 : -0.065) * s, side * 0.12 * s],
					C.lime,
					{ turn: [Math.PI, 0, 0] },
				)
			}
		}
		m.box([0.44 * s, -0.135 * s, 0], [0.11, 0.035, 0.09 * s], C.red)
	})
}

function brazier(m: Mesher, x: number, y: number, z: number) {
	const profile = [
		[0.001, 0],
		[0.38, 0],
		[0.36, 0.1],
		[0.2, 0.42],
		[0.22, 0.52],
		[0.44, 0.88],
		[0.46, 0.98],
		[0.36, 0.98],
		[0.3, 0.86],
		[0.001, 0.86],
	].map(([r, up]) => new Vector2(r, up))
	m.add(new LatheGeometry(profile, 10), [x, y, z], C.lime)
	m.round([x, y + 0.42, z], 0.25, 0.25, 0.11, C.red, { sides: 10 })
	m.round([x, y + 0.87, z], 0.3, 0.14, 0.08, PAINT.black, { sides: 8 })
	m.detail(() => {
		for (let i = 0; i < 5; i++)
			m.box(
				[x + Math.cos(i * 2.4) * 0.14, y + 0.93, z + Math.sin(i * 2.4) * 0.14],
				[0.07, 0.05, 0.07],
				C.ember,
				{ angle: i },
			)
		// The bow knot tied round Mexica braziers.
		for (const side of [-1, 1])
			m.box([x - 0.29, y + 0.3, z + side * 0.1], [0.05, 0.24, 0.14], C.paper)
	})
}

/** The pierced "eagle vessel" stone that gives the platform its name. */
function cuauhxicalli(m: Mesher, y: number) {
	const profile = [
		[0.001, 0],
		[1.02, 0],
		[1.02, 0.12],
		[0.9, 0.16],
		[0.9, 0.66],
		[0.98, 0.72],
		[0.96, 0.8],
		[0.34, 0.8],
		[0.26, 0.5],
		[0.001, 0.5],
	].map(([r, up]) => new Vector2(r, up))
	m.made('stone', () =>
		m.add(new LatheGeometry(profile, 24), [0, y, 0], '#8d8172'),
	)
	m.round([0, y + 0.3, 0], 0.93, 0.93, 0.14, C.red, { sides: 24 })
	m.round([0, y + 0.5, 0], 0.25, 0.2, 0.08, PAINT.black, { sides: 10 })
	m.detail(() => {
		for (let i = 0; i < 24; i++) {
			m.at(0, y, 0, (i / 24) * Math.PI * 2, () => {
				// Eagle feathers above, jade beads below (Taube 2009).
				m.box([0.93, 0.47, 0], [0.04, 0.2, 0.14], i % 2 ? C.paper : C.ochre)
				m.box([0.93, 0.19, 0], [0.05, 0.09, 0.09], C.blue)
				if (i % 3 === 0) {
					m.box([0.62, 0.8, 0], [0.4, 0.035, 0.09], C.ochre)
					m.box([0.48, 0.8, 0], [0.09, 0.05, 0.22], C.red)
				}
			})
		}
		for (let i = 0; i < 4; i++)
			m.box(
				[Math.cos(i * 1.7) * 0.11, y + 0.58, Math.sin(i * 1.7) * 0.11],
				[0.07, 0.04, 0.07],
				C.ember,
				{ angle: i },
			)
	})
}

/** The sacred oak in its round stuccoed planter, found in front of the platform. */
function oak(m: Mesher, x: number, z: number) {
	const ring = (cx: number, cz: number, y: number, r: number): Point[] =>
		Array.from({ length: 7 }, (_, i) => {
			const a = (i / 7) * Math.PI * 2
			return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]
		})
	m.round([x, 0, z], 0.82, 0.8, 0.55, C.lime, { sides: 20, top: C.grime })
	m.round([x, 0.55, z], 0.66, 0.6, 0.05, PAINT.earth, { sides: 16 })
	m.made('timber', () => {
		m.loft(ring(x, z, 0.55, 0.3), ring(x, z, 2.3, 0.2), C.bark)
		// The excavated trunk forks in two.
		for (const [dx, dz, up] of [
			[-0.9, 0, 3],
			[0, -0.9, 3.4],
		] as const)
			m.loft(
				ring(x, z, 2.1, 0.19),
				ring(x + dx, z + dz, 2.1 + up, 0.07),
				C.bark,
			)
	})
	const rand = random(1519)
	// Clumps of leaves round the two forks, clear of the platform's floor.
	const clumps = Array.from({ length: 18 }, (_, i) => {
		const a = i * 2.4
		const r = Math.sqrt((i + 0.5) / 18) * 1.5
		return [
			x - 0.6 + Math.cos(a) * r,
			5.6 - r * 0.55 + rand() * 0.8,
			z - 0.6 + Math.sin(a) * r,
		] as Point
	})
	m.made('plant', () => {
		clumps.forEach((at, i) =>
			m.add(
				new IcosahedronGeometry(0.42 + rand() * 0.25, 1),
				at,
				i % 3 ? C.leaf : C.leafLight,
				{ scale: [1, 0.66, 1], turn: [rand(), rand() * 3, 0] },
			),
		)
		m.detail(() => {
			for (const [cx, cy, cz] of clumps)
				for (let i = 0; i < 36; i++) {
					const a = rand() * Math.PI * 2
					const up = rand() * 2 - 1
					const flat = Math.sqrt(1 - up * up) * 0.7
					m.add(
						new ConeGeometry(0.11, 0.03, 3),
						[cx + Math.cos(a) * flat, cy + up * 0.5, cz + Math.sin(a) * flat],
						i % 2 ? C.leaf : C.leafLight,
						{ turn: [rand() * 3, rand() * 3, rand() * 3] },
					)
				}
		})
	})
}

export const cuauhxicalco: LandmarkModel = {
	draw(m, { w, d, h }) {
		const r = Math.min(R, w / 2, d / 2)
		// The stairs stand out as far as the footprint allows, else cut into the drum.
		const foot = r + Math.min(RUN, Math.max(0, w / 2 - r))
		const inner = foot - RUN
		const radius = (y: number) => r - (BATTER * y) / h
		const lip = h - 0.2
		const courses = [
			[0, 0.3, radius(0), radius(0.3), C.grime],
			[0.3, lip, radius(0.3), radius(lip), C.lime],
			[lip, h, radius(lip), radius(h), C.grime],
		] as const
		for (const side of [-1, 1])
			for (const [y0, y1, r0, r1, color] of courses)
				m.loft(
					segment(side, y0, r0),
					segment(side, y1, r1),
					color,
					y1 === h ? C.floor : color,
				)
		m.box([0, 0, 0], [inner * 2, h, HALF * 2 + 0.01], C.lime, { top: C.floor })
		// West stair excavated; the east one is Durán's "other stair" (I, 23-24).
		stair(m, foot, h)
		m.at(0, 0, 0, Math.PI, () => stair(m, foot, h))

		// Heads tenoned alternately high and low, without paint.
		const count = 44
		for (let i = 0; i < count; i++) {
			const a = ((i + 0.5) / count) * Math.PI * 2
			const y = i % 2 ? h * 0.72 : h * 0.34
			const rr = radius(y)
			if (Math.abs(Math.sin(a)) * rr < HALF + 0.25) continue
			m.at(Math.cos(a) * rr, y, Math.sin(a) * rr, -a, () => head(m, i % 4 < 2))
		}

		// Soot and old blood round the stone; paper is burnt up here.
		m.round([0, h, 0], 2.5, 2.5, 0.035, C.grime, { sides: 28 })
		m.round([0.3, h, -0.1], 1.5, 1.5, 0.07, C.soot, { sides: 20 })
		m.round([-1.3, h, 0.25], 0.55, 0.55, 0.1, C.blood, { sides: 11 })
		cuauhxicalli(m, h)
		for (const side of [-1, 1]) {
			brazier(m, -inner + 0.9, h, side * 2.7)
			// Paper banners on poles, flanking the side towards the temple.
			m.at(inner - 0.2, h, side * 2.7, 0, () => {
				m.made('timber', () =>
					m.round([0, 0, 0], 0.06, 0.04, 3.2, PAINT.timber, { sides: 6 }),
				)
				m.box([0, 1.7, side * 0.34], [0.04, 1.3, 0.58], C.paper)
				m.box([0, 2.05, side * 0.34], [0.11, 0.18, 0.6], C.red)
				m.box([0, 3.2, 0], [0.12, 0.4, 0.12], C.blue)
			})
		}

		m.detail(() => {
			// Joints of the slabs that floor the top.
			for (let ring = 3.4; ring < r - 0.6; ring += 1.5) {
				const n = Math.round(ring * 5)
				for (let i = 0; i < n; i++) {
					const a = (i / n) * Math.PI * 2
					// None over the stair wells.
					if (
						Math.abs(Math.sin(a)) * ring < HALF + 0.8 &&
						Math.abs(Math.cos(a)) * ring > inner - 1.6
					)
						continue
					m.at(Math.cos(a) * ring, h, Math.sin(a) * ring, -a, () => {
						m.box([0, 0, 0], [0.025, 0.03, ((Math.PI * 2) / n) * ring], C.grime)
						m.box([0.75, 0, 0], [1.4, 0.03, 0.025], C.grime)
					})
				}
			}
			// Ash and scraps of burnt paper.
			const rand = random(36)
			for (let i = 0; i < 60; i++) {
				const a = rand() * Math.PI * 2
				const far = 1.1 + rand() * 1.6
				m.box(
					[Math.cos(a) * far, h + 0.1, Math.sin(a) * far],
					[0.05 + rand() * 0.12, 0.02, 0.05 + rand() * 0.1],
					i % 4 ? PAINT.black : C.paper,
					{ angle: rand() * 3 },
				)
			}
		})

		// South-east corner: towards Huitzilopochtli's shrine, inside the footprint.
		oak(m, Math.min(w / 2, r) - 0.85, Math.min(d / 2, r) - 0.85)
	},
	zones: [
		// On top, priests only; below, the foot of the western stair.
		{
			x: 0,
			z: -4.4,
			w: 6,
			d: 2.8,
			y: 2.5,
			people: 2,
			mix: { priest: 1 },
			still: 0.6,
		},
		{
			x: 0,
			z: 4.4,
			w: 5,
			d: 2.4,
			y: 2.5,
			people: 1,
			mix: { priest: 1 },
			still: 0.3,
		},
		{
			x: -11.8,
			z: 0,
			w: 3,
			d: 7,
			y: 0,
			people: 5,
			mix: { priest: 3, noble: 2 },
			still: 0.6,
			facing: 0,
		},
	],
}
