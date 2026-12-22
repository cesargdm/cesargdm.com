import {
	ConeGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
	LatheGeometry,
	SphereGeometry,
	Vector2,
} from 'three'

import { random } from '@/lib/tenochtitlan/city'

import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Sahagún, book 2 appendix: a walled wood with made crags and the plants of dry country,
// sacred to Mixcoatl; the hunting procession set out from it.

const C = {
	lime: '#e9e1d0',
	shade: '#d3c6ac',
	red: '#96382a',
	black: '#2a2522',
	ochre: '#c08a3a',
	timber: '#6b4a2f',
	earth: '#9a7c58',
	path: '#b9a27e',
	rock: ['#948069', '#857260', '#a18a70', '#776857'],
	maguey: ['#6d8272', '#7b8f78', '#5f7662'],
	nopal: ['#66793c', '#748544', '#58703a'],
	cactus: ['#4e6b3a', '#5b7542'],
	scrub: ['#6f7245', '#83804e', '#5f6a3c', '#8d7f55'],
	straw: '#b9a064',
}

type Rand = () => number
type Point = [number, number, number]
const pick = <T>(rand: Rand, list: readonly T[]) =>
	list[Math.floor(rand() * list.length)]!

const rock = new IcosahedronGeometry(1, 1)
// Jagged: push each shared corner in or out by a hash of where it is.
{
	const p = rock.attributes.position!
	for (let i = 0; i < p.count; i++) {
		const s =
			Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758
		const k = 0.72 + (s - Math.floor(s)) * 0.55
		p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k)
	}
	rock.computeVertexNormals()
}
const blob = new IcosahedronGeometry(1, 0)
/** A spike with its foot at the origin. */
const blade = new ConeGeometry(1, 1, 3, 1, true).translate(0, 0.5, 0)
const pad = new SphereGeometry(1, 6, 4)
const stem = new CylinderGeometry(0.8, 1, 1, 5, 1, true).translate(0, 0.5, 0)
const dome = new SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2)
const barrel = new LatheGeometry(
	[
		[0.6, 0],
		[0.95, 0.25],
		[1, 0.6],
		[0.75, 0.95],
		[0.01, 1.05],
	].map(([x, y]) => new Vector2(x, y)),
	10,
)
// Ribs.
{
	const p = barrel.attributes.position!
	for (let i = 0; i < p.count; i++) {
		const rib = Math.round(
			(Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2)) * 10,
		)
		if (rib % 2) p.setXYZ(i, p.getX(i) * 0.82, p.getY(i), p.getZ(i) * 0.82)
	}
}

/** Floor of the enclosure. */
const FLOOR = 0.15

const spike = (
	m: Mesher,
	at: Point,
	yaw: number,
	tilt: number,
	length: number,
	wide: number,
	color: string,
) =>
	m.add(blade, at, color, {
		turn: [0, yaw, -tilt],
		scale: [wide * 0.35, length, wide],
	})

function maguey(
	m: Mesher,
	rand: Rand,
	x: number,
	y: number,
	z: number,
	s = 1.25,
) {
	const green = pick(rand, C.maguey)
	for (let i = 0; i < 13; i++) {
		const yaw = i * 2.4
		const tilt = 0.15 + (i / 13) * 1.15
		spike(m, [x, y, z], yaw, tilt, (1.1 + rand() * 0.5) * s, 0.17 * s, green)
	}
}

function nopal(m: Mesher, rand: Rand, x: number, y: number, z: number) {
	const grow = (at: Point, yaw: number, lean: number, r: number, n: number) => {
		const up: Point = [
			at[0] - Math.sin(lean) * r * Math.cos(yaw),
			at[1] + Math.cos(lean) * r,
			at[2] + Math.sin(lean) * r * Math.sin(yaw),
		]
		const green = pick(rand, C.nopal)
		m.made('stucco', () =>
			m.add(pad, up, green, {
				turn: [0, yaw, lean],
				scale: [r * 0.75, r, r * 0.17],
			}),
		)
		const top: Point = [2 * up[0] - at[0], 2 * up[1] - at[1], 2 * up[2] - at[2]]
		if (n > 0)
			for (const side of [-1, 1])
				if (side < 0 || rand() < 0.7)
					grow(
						top,
						yaw + (rand() - 0.5) * 1.6,
						side * (0.3 + rand() * 0.5),
						r * 0.82,
						n - 1,
					)
		if (n === 0)
			m.detail(() =>
				m.add(blob, [top[0], top[1] + 0.05, top[2]], C.red, {
					scale: [0.08, 0.11, 0.08],
				}),
			)
	}
	for (let i = 0; i < 2; i++)
		grow(
			[x + i * 0.5 - 0.25, y, z + (rand() - 0.5) * 0.5],
			rand() * 6,
			(i - 0.5) * 0.6,
			0.42 + rand() * 0.12,
			2,
		)
}

/** Columnar cactus (pitayo, órgano). */
function organ(m: Mesher, rand: Rand, x: number, y: number, z: number) {
	const green = pick(rand, C.cactus)
	const n = 3 + Math.floor(rand() * 4)
	for (let i = 0; i < n; i++) {
		const a = i * 2.4
		const off = i ? 0.45 : 0
		const h = i ? 1.6 + rand() * 1.8 : 3.6 + rand()
		const px = x + Math.cos(a) * off
		const pz = z + Math.sin(a) * off
		const base = y + (i ? 0.3 + rand() * 0.3 : 0)
		m.add(stem, [px, base, pz], green, { scale: [0.2, h, 0.2] })
		m.add(dome, [px, base + h, pz], green, { scale: [0.16, 0.2, 0.16] })
		if (i)
			m.add(stem, [x, base, z], green, {
				turn: [0, -a, -Math.PI / 2],
				scale: [0.14, off, 0.14],
			})
	}
}

function biznaga(m: Mesher, rand: Rand, x: number, y: number, z: number) {
	const r = 0.25 + rand() * 0.35
	m.add(barrel, [x, y, z], pick(rand, C.cactus), {
		scale: [r, r * (1 + rand() * 0.5), r],
	})
	m.detail(() => {
		for (let i = 0; i < 6; i++)
			spike(m, [x, y + r * 1.15, z], i, 0.7, r * 0.7, 0.03, C.straw)
	})
}

function yucca(m: Mesher, rand: Rand, x: number, y: number, z: number) {
	const h = 2.4 + rand() * 1.8
	const lean = (rand() - 0.5) * 0.2
	m.made('timber', () =>
		m.add(stem, [x, y, z], '#7d6748', {
			turn: [0, 0, lean],
			scale: [0.24, h, 0.24],
		}),
	)
	const top: Point = [x - Math.sin(lean) * h, y + Math.cos(lean) * h, z]
	for (let i = 0; i < 24; i++)
		spike(
			m,
			top,
			i * 2.4,
			0.1 + (i / 24) * 2.3,
			0.8 + rand() * 0.35,
			0.07,
			i > 19 ? C.straw : C.maguey[2]!,
		)
}

/** Thorn tree or bush (mezquite, huizache). */
function scrub(
	m: Mesher,
	rand: Rand,
	x: number,
	y: number,
	z: number,
	h: number,
) {
	const leaf = pick(rand, C.scrub)
	for (let i = 0; i < 3; i++) {
		const yaw = i * 2.1 + rand()
		const tilt = 0.25 + rand() * 0.4
		m.made('timber', () =>
			m.add(stem, [x, y, z], C.timber, {
				turn: [0, yaw, -tilt],
				scale: [0.09, h, 0.09],
			}),
		)
		const cx = x + Math.sin(tilt) * h * Math.cos(yaw)
		const cz = z - Math.sin(tilt) * h * Math.sin(yaw)
		const cy = y + Math.cos(tilt) * h
		for (let k = 0; k < 3; k++)
			m.add(
				blob,
				[cx + (rand() - 0.5) * h * 0.6, cy + rand() * 0.3, cz + (rand() - 0.5)],
				leaf,
				{
					turn: [rand(), rand() * 6, 0],
					scale: [h * 0.25, h * 0.11, h * 0.25],
				},
			)
		m.detail(() => {
			for (let k = 0; k < 14; k++)
				spike(
					m,
					[cx, cy, cz],
					rand() * 6,
					rand() * 2.2,
					h * (0.3 + rand() * 0.25),
					0.02,
					C.timber,
				)
		})
	}
}

/** Crag of piled boulders: x, z, radius, height. */
const CRAGS = [
	[9, -2, 4.2, 6.2],
	[14, 4, 3, 3.8],
	[6, 6.5, 2.2, 2.4],
	[-6, -9, 2.6, 3],
	[-13, 9, 2.2, 2.2],
	[17, -10, 2.4, 3.2],
] as const

function crag(m: Mesher, rand: Rand, [x, z, r, h]: (typeof CRAGS)[number]) {
	const stone = (px: number, py: number, pz: number, s: Point) =>
		m.add(rock, [px, py, pz], pick(rand, C.rock), {
			turn: [rand() * 0.5, rand() * 6, rand() * 0.5],
			scale: s,
		})
	m.made('stucco', () => {
		// Leaning pinnacles, tallest in the middle.
		stone(x, h * 0.3, z, [r * 0.55, h * 0.56, r * 0.5])
		for (let i = 0; i < 7; i++) {
			const a = i * 0.9 + rand()
			const tall = h * (0.18 + rand() * 0.25)
			stone(
				x + Math.cos(a) * r * 0.55,
				tall * 0.55,
				z + Math.sin(a) * r * 0.55,
				[r * (0.28 + rand() * 0.15), tall, r * (0.28 + rand() * 0.15)],
			)
		}
	})
	// Plants rooted in the ledges.
	m.made('plant', () => {
		for (let i = 0; i < 3; i++) {
			const a = i * 2.3 + rand()
			maguey(
				m,
				rand,
				x + Math.cos(a) * r * 0.6,
				h * 0.36,
				z + Math.sin(a) * r * 0.6,
				0.5,
			)
		}
	})
}

/** Enclosure wall with merlons, open to the west. */
function wall(m: Mesher) {
	const runs = [
		[0, -14.4, 43.6, 0.9],
		[0, 14.4, 43.6, 0.9],
		[21.35, 0, 0.9, 27.86],
		[-21.35, -8.2, 0.9, 11.46],
		[-21.35, 8.2, 0.9, 11.46],
	] as const
	for (const [x, z, w, d] of runs) {
		const alongX = w > d
		const long = alongX ? w : d
		m.box([x, 0, z], [w, 2.6, d], C.lime)
		m.box([x, 0, z], [w + 0.08, 0.8, d + 0.08], C.red)
		m.box([x, 2.6, z], [w + 0.14, 0.18, d + 0.14], C.shade)
		const n = Math.floor(long / 1.7)
		for (let i = 0; i < n; i++) {
			const t = ((i + 0.5) / n - 0.5) * long
			const px = x + (alongX ? t : 0)
			const pz = z + (alongX ? 0 : t)
			// Two-step merlon.
			for (const [y, s, high] of [
				[2.78, 0.8, 0.35],
				[3.13, 0.4, 0.35],
			] as const)
				m.box([px, y, pz], alongX ? [s, high, 0.4] : [0.4, high, s], C.lime)
		}
	}
	for (const side of [-1, 1]) {
		m.box([-21.3, 0, side * 2.75], [1.3, 3.3, 0.9], C.lime)
		m.box([-21.3, 0, side * 2.75], [1.38, 0.8, 0.98], C.red)
	}
	m.made('timber', () => m.box([-21.3, 3.3, 0], [1.1, 0.35, 6.4], C.timber))
	m.box([-21.3, 3.65, 0], [1.3, 0.55, 6.6], C.lime, { top: C.shade })
	m.box([-21.3, 3.82, 0], [1.36, 0.22, 6.66], C.red)
}

/** A bound sheaf of hunting arrows, fletching up. */
function arrows(m: Mesher, x: number, y: number, z: number) {
	m.made('timber', () => {
		for (let i = 0; i < 9; i++) {
			const yaw = i * 2.4
			spike(m, [x, y, z], yaw, 0.04 + (i % 3) * 0.05, 1.5, 0.035, C.straw)
		}
		m.box([x, y + 0.6, z], [0.2, 0.08, 0.2], C.red)
		for (let i = 0; i < 5; i++)
			m.box(
				[x + Math.cos(i * 1.3) * 0.11, y + 1.3, z + Math.sin(i * 1.3) * 0.11],
				[0.07, 0.22, 0.02],
				i % 2 ? C.lime : C.black,
				{ angle: i },
			)
	})
}

/** Low stone altar to Mixcoatl under the great crag. */
function altar(m: Mesher) {
	m.made('stone', () => {
		m.frustum([1.6, FLOOR, 0], [3.4, 4.6], [3, 4.2], 0.6, '#9d9080')
		m.box([1.6, 0.75, 0], [3.2, 0.14, 4.4], '#8a7d6e')
		for (let i = 0; i < 2; i++)
			m.box([-0.35 - i * 0.3, FLOOR, 0], [0.3, 0.5 - i * 0.25, 2.2], '#9d9080')
		m.box([2.2, 0.89, 0], [0.9, 0.7, 1.1], '#776b60')
	})
	// Mixcoatl's banners: red and white stripes, black eye mask.
	for (const z of [-1.7, 1.7]) {
		m.made('timber', () => m.box([2.6, 0.89, z], [0.1, 3.4, 0.1], C.timber))
		for (let i = 0; i < 5; i++)
			m.box(
				[2.6, 2.5, z - 0.4 + i * 0.2],
				[0.05, 1.5, 0.2],
				i % 2 ? C.lime : C.red,
			)
		m.box([2.6, 3.55, z], [0.09, 0.22, 1.04], C.black)
		for (let i = 0; i < 5; i++)
			spike(
				m,
				[2.6, 4.25, z],
				i * 1.26,
				0.6,
				0.55,
				0.08,
				i % 2 ? C.lime : C.black,
			)
	}
	for (const z of [-0.9, 0.9]) arrows(m, 0.9, 0.89, z)
	m.detail(() => {
		// Grass ball stuck with spines, and a deer skull.
		m.made('thatch', () =>
			m.add(pad, [0.7, 1.1, 0], C.straw, { scale: [0.3, 0.22, 0.3] }),
		)
		for (let i = 0; i < 4; i++)
			spike(m, [0.7, 1.2, 0], i * 1.7, 0.5, 0.45, 0.02, C.lime)
		m.add(blob, [2.2, 1.72, 0], C.lime, { scale: [0.3, 0.15, 0.14] })
		for (const side of [-1, 1])
			for (const [tilt, long] of [
				[0.7, 0.65],
				[0.15, 0.4],
			] as const)
				spike(
					m,
					[2.3, 1.8, side * 0.1],
					(-side * Math.PI) / 2,
					tilt,
					long,
					0.04,
					C.shade,
				)
	})
}

function brazier(m: Mesher, z: number) {
	m.made('stone', () => {
		m.round([-0.6, FLOOR, z], 0.38, 0.2, 0.5, '#a2603e', { sides: 8 })
		m.round([-0.6, FLOOR + 0.5, z], 0.2, 0.48, 0.5, '#a2603e', {
			sides: 8,
			top: C.black,
		})
	})
}

/** Ground kept free of scrub: the way in, the altar and the crags. */
function free(x: number, z: number, margin: number) {
	if (x < 4.5 && Math.abs(z) < 4 + margin) return false
	return CRAGS.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r + margin)
}

export const teotlalpan: LandmarkModel = {
	draw(m) {
		const rand = random(1519)
		m.made('earth', () => {
			m.box([0, 0, 0], [43.4, FLOOR - 0.03, 29.4], C.earth)
			m.box([-10.5, 0, 0], [21.8, FLOOR, 4.4], C.path)
		})
		wall(m)
		for (const c of CRAGS) crag(m, rand, c)
		altar(m)
		for (const z of [-2.9, 2.9]) brazier(m, z)

		// A jittered grid, one plant to a cell.
		const kinds = [
			maguey,
			nopal,
			maguey,
			organ,
			biznaga,
			yucca,
			undefined,
			nopal,
		]
		let n = 0
		for (let i = 0; i < 11; i++)
			for (let j = 0; j < 7; j++) {
				const x = -18.6 + i * 3.7 + (rand() - 0.5) * 2
				const z = -12 + j * 4 + (rand() - 0.5) * 1.8
				if (!free(x, z, 0.6)) continue
				const kind = kinds[(n++ * 3 + j) % kinds.length]
				m.made('plant', () => {
					if (!kind) scrub(m, rand, x, FLOOR, z, 1.8 + rand() * 1.4)
					else kind(m, rand, x, FLOOR, z)
				})
			}
		// Stones and tufts of dry grass between.
		m.detail(() => {
			for (let i = 0; i < 260; i++) {
				const x = -20 + rand() * 40
				const z = -13 + rand() * 26
				if (!free(x, z, 0)) continue
				if (i % 3)
					m.made('plant', () => {
						for (let k = 0; k < 7; k++)
							spike(
								m,
								[x, FLOOR, z],
								k * 2.4,
								rand() * 0.8,
								0.45,
								0.035,
								C.straw,
							)
					})
				else
					m.made('stone', () =>
						m.add(blob, [x, FLOOR + 0.05, z], pick(rand, C.rock), {
							turn: [rand(), rand() * 6, 0],
							scale: [0.3 * rand() + 0.1, 0.16, 0.25],
						}),
					)
			}
			// Arrows made for Quecholli, stacked by the way in.
			for (let i = 0; i < 4; i++)
				for (const side of [-1, 1]) arrows(m, -18 + i * 1.1, FLOOR, side * 3.2)
		})
	},
	// A few keepers of Mixcoatl's wood and hunters making ready.
	zones: [
		{
			x: -3.8,
			z: 0,
			w: 4,
			d: 4,
			y: FLOOR,
			people: 4,
			mix: { priest: 1 },
			still: 0.8,
			facing: 0,
		},
		{
			x: -13,
			z: 0,
			w: 11,
			d: 3.6,
			y: FLOOR,
			people: 5,
			mix: { warrior: 2, priest: 2, noble: 1 },
			still: 0.5,
		},
	],
}
