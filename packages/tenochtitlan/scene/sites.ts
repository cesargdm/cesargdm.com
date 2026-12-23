import { Color, Euler, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import type { BufferGeometry, Material } from 'three'

import { random } from '../city'
import { LANDMARKS } from '../data'
import {
	clearedAt,
	GROWN,
	LIGHT,
	PAINTED,
	PILED,
	RUBBLE,
	WALLED,
} from '../works'
import type { Building, BuildingKind } from '../world'

import { HOUSE_MODELS } from './houses'
import { LANDMARK_MODELS } from './landmarks'
import { Mesher } from './mesher'
import type { Ring, Point, Surface } from './mesher'
import { pot } from './pottery'

/** What bare walls are made of. */
type Raw = 'adobe' | 'daub' | 'stone' | 'tezontle'
const rawOf = (kind: BuildingKind): Raw =>
	PILED.has(kind)
		? 'tezontle'
		: RUBBLE.has(kind)
			? 'stone'
			: LIGHT.has(kind)
				? 'daub'
				: 'adobe'

type Course = Raw | 'basalt' | 'timber'
const COURSES: Record<Course, { surface: Surface; tones: string[] }> = {
	adobe: {
		surface: 'adobe',
		tones: ['#a98a66', '#b2936d', '#a08160', '#ad8e6b'],
	},
	daub: { surface: 'earth', tones: ['#8f7350', '#9a7d58', '#86694a'] },
	stone: {
		surface: 'stone',
		tones: ['#958a7a', '#8a7f70', '#9f9484', '#8f8474'],
	},
	tezontle: {
		surface: 'stone',
		tones: ['#5e4139', '#523a34', '#694a40', '#473430'],
	},
	basalt: { surface: 'stone', tones: ['#6b6a69', '#747371', '#61605f'] },
	timber: { surface: 'timber', tones: ['#8a6a45', '#7b5c3a'] },
}
/** Clay from the lake bed, mixed with stone. */
const FILL = '#564839'
const MUD = '#493d31'
const POLES = ['#8a6a45', '#7b5c3a', '#94744d', '#6f5233']
const PLANK = '#a58457'
const SOIL = '#7d6850'
const LIME = '#e9e3d6'
const FOOTING = 0.45
/** The beam laid between the footing and the adobe. */
const PLATE = 0.14
/** What comes with the paint. */
const LATE = new Set<Surface>(['plant', 'carved', 'goods', 'clay'])
const WALL = 0.42

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const share = (from: number, to: number, value: number) =>
	Math.max(0, Math.min(1, (value - from) / (to - from)))

const dark = new Map<string, boolean>()
function isDark(color: string) {
	let known = dark.get(color)
	if (known === undefined) {
		const { r, g, b } = new Color(color)
		// Doorways are drawn dark; dark paint is not one.
		known = Math.max(r, g, b) < 0.05
		dark.set(color, known)
	}
	return known
}

const RUBBLY = new Set<Raw>(['stone', 'tezontle'])

/** Draws a finished model as far as its walls, plaster and paint have come. */
class Rising extends Mesher {
	private held: number | undefined
	private course: Course | undefined

	constructor(
		private readonly raw: Raw,
		private readonly top: number,
		/** Plastered above this height. */
		private readonly plaster: number,
		/** Painted above this one. */
		private readonly painted: number,
	) {
		super()
	}

	/** How high the walls stand at a spot: no two rise at the same pace. */
	private cutAt(x: number, z: number) {
		if (this.held !== undefined) return this.held
		const run = this.raw === 'tezontle' ? 0.09 : 0.7
		return (
			this.top * (1 + 0.16 * Math.sin(x * run + 1) * Math.cos(z * run * 1.3))
		)
	}

	/** Paints it as it is before plaster; nothing for what comes last. */
	private paint(
		y: number,
		x: number,
		color: string,
		draw: (c: string) => void,
	) {
		if (y > this.painted) {
			draw(color)
			return
		}
		const surface = this.surfaceOf(color)
		const light = this.raw === 'daub'
		// Canes are the walls of a hut; a thatch waits for all of them.
		if (LATE.has(surface) && !(light && surface === 'plant')) return
		const open = this.plaster === Infinity
		if (open && (surface === 'thatch' || (light && isDark(color)))) return
		const daubed = light && surface === 'earth'
		if ((surface !== 'stucco' && !daubed) || isDark(color)) {
			draw(color)
			return
		}
		if (y > this.plaster) {
			draw(daubed ? color : LIME)
			return
		}
		const adobe = this.raw === 'adobe' && y < FOOTING
		const made = COURSES[this.course ?? (adobe ? 'stone' : this.raw)]
		const tone =
			made.tones[Math.abs(Math.round(x * 7 + y * 3)) % made.tones.length]!
		this.made(made.surface, () => {
			draw(tone)
		})
	}

	private laid(course: Course, draw: () => void) {
		const saved = this.course
		this.course = course
		draw()
		this.course = saved
	}

	override detail(draw: () => void) {
		if (this.plaster < 1) super.detail(draw)
	}

	override face(points: Point[], color: string) {
		const world = points.map((point) => this.toWorld(point))
		const mean = (axis: 0 | 1 | 2) =>
			world.reduce((sum, point) => sum + point[axis], 0) / world.length
		const cut = this.cutAt(mean(0), mean(2))
		const kept: Point[] = []
		for (const [i, point] of points.entries()) {
			const y = world[i]![1]
			const j = (i + 1) % points.length
			const next = world[j]![1]
			if (y <= cut) kept.push(point)
			if (y <= cut !== next <= cut) {
				const t = (cut - y) / (next - y)
				const other = points[j]!
				kept.push([
					mix(point[0], other[0], t),
					mix(point[1], other[1], t),
					mix(point[2], other[2], t),
				])
			}
		}
		if (kept.length < 3) return
		this.paint(mean(1), mean(0) + mean(2), color, (tone) => {
			super.face(kept, tone)
		})
	}

	override loft(low: Point[], high: Point[], side: string, top = side) {
		const [x, base, z] = this.toWorld([
			low.reduce((sum, point) => sum + point[0], 0) / low.length,
			Math.min(...low.map((point) => point[1])),
			low.reduce((sum, point) => sum + point[2], 0) / low.length,
		])
		const cut = this.cutAt(x, z)
		if (base >= cut) return
		const lift = base - Math.min(...low.map((point) => point[1]))
		const roof = Math.max(...high.map((point) => point[1])) + lift
		const upTo = (height: number) =>
			low.map((point, i): Point => {
				const end = high[i]!
				const t = share(point[1], end[1], height - lift)
				return [
					mix(point[0], end[0], t),
					mix(point[1], end[1], t),
					mix(point[2], end[2], t),
				]
			})
		const saved = this.held
		this.held = cut
		const tall = roof - base > 1.6 && low.length === 4
		const ring = roof <= cut ? high : upTo(cut)
		const whole = roof <= cut
		if (this.raw === 'tezontle') {
			const steps = roof - base < 0.6
			if (steps) this.laid('basalt', () => super.loft(low, ring, side, top))
			else if (whole) super.loft(low, ring, side, top)
			else {
				super.loft(low, ring, side)
				// The fill lies open until the next course goes on.
				if (base < this.plaster)
					this.made('earth', () => {
						super.face(
							ring.map(([x, y, z]): Point => [x, y + 0.04, z]).reverse(),
							FILL,
						)
					})
			}
			if (tall) this.quoins(low, ring, side)
		} else if (whole) super.loft(low, ring, side, top)
		else if (tall && this.raw !== 'stone') {
			this.walls(low, ring, side, base < FOOTING)
			if (this.raw === 'daub') this.lattice(low, high)
		} else super.loft(low, ring, side)
		this.held = saved
	}

	/** Corners of cut basalt, long and short by turns. */
	private quoins(low: Point[], high: Point[], color: string) {
		const rise = high[0]![1] - low[0]![1]
		const across = Math.hypot(low[1]![0] - low[0]![0], low[1]![2] - low[0]![2])
		if (rise < 1 || across < 6) return
		const [mx, mz] = [
			(low[0]![0] + low[2]![0]) / 2,
			(low[0]![2] + low[2]![2]) / 2,
		]
		this.laid('basalt', () => {
			for (const [i, foot] of low.entries()) {
				const head = high[i]!
				for (let y = 0.35, long = i % 2 === 0; y < rise - 0.3; y += 0.7) {
					const t = y / rise
					const [x, z] = [mix(foot[0], head[0], t), mix(foot[2], head[2], t)]
					const [w, d] = long ? [1.5, 0.8] : [0.8, 1.5]
					long = !long
					const out = 0.06
					super.box(
						[
							x + Math.sign(mx - x) * (w / 2 - out),
							foot[1] + y - 0.33,
							z + Math.sign(mz - z) * (d / 2 - out),
						],
						[w, 0.66, d],
						color,
					)
				}
			}
		})
	}

	/** Posts and canes, standing before the mud goes on. */
	private lattice(low: Point[], high: Point[]) {
		for (let i = 0; i < 4; i++) {
			const j = (i + 1) % 4
			const [a, b, c, d] = [low[i]!, low[j]!, high[i]!, high[j]!]
			const between = (p: Point, q: Point, t: number): Point => [
				mix(p[0], q[0], t),
				mix(p[1], q[1], t),
				mix(p[2], q[2], t),
			]
			const saved = this.held
			this.held = Infinity
			const posts = Math.max(
				1,
				Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.8),
			)
			for (let n = 0; n < posts; n++)
				pole(
					this,
					between(a, b, n / posts),
					between(c, d, n / posts),
					0.05,
					POLES[n % POLES.length]!,
				)
			for (let y = 0.3; y < c[1] - a[1]; y += 0.3) {
				const t = y / (c[1] - a[1])
				pole(this, between(a, c, t), between(b, d, t), 0.018, '#b39a62')
			}
			this.held = saved
		}
	}

	/** Four walls with no roof yet, round a bare floor. */
	private walls(low: Point[], high: Point[], color: string, footed: boolean) {
		const middle = (ring: Point[]) => [
			ring.reduce((sum, point) => sum + point[0], 0) / 4,
			ring.reduce((sum, point) => sum + point[2], 0) / 4,
		]
		const inset = (ring: Point[]) => {
			const [mx, mz] = middle(ring) as [number, number]
			return ring.map(([x, y, z]): Point => {
				const pull = (from: number, to: number) =>
					from -
					Math.sign(from - to) * Math.min(WALL, Math.abs(from - to) * 0.4)
				return [pull(x, mx), y, pull(z, mz)]
			})
		}
		const [inner, sill] = [inset(high), inset(low)]
		for (let i = 0; i < 4; i++) {
			const j = (i + 1) % 4
			if (this.raw === 'adobe' && footed) {
				const rise = high[i]![1] - low[i]![1]
				const at = (corner: number, y: number): Point => {
					const [from, to] = [low[corner]!, high[corner]!]
					const t = Math.min(1, y / rise)
					return [
						mix(from[0], to[0], t),
						mix(from[1], to[1], t),
						mix(from[2], to[2], t),
					]
				}
				for (const [course, from, to] of [
					['stone', 0, FOOTING],
					['timber', FOOTING, FOOTING + PLATE],
					['adobe', FOOTING + PLATE, rise],
				] as const)
					if (from < rise)
						this.laid(course, () => {
							this.face([at(j, from), at(i, from), at(i, to), at(j, to)], color)
						})
			} else this.face([low[j]!, low[i]!, high[i]!, high[j]!], color)
			this.face([high[j]!, high[i]!, inner[i]!, inner[j]!], color)
			this.face([sill[i]!, sill[j]!, inner[j]!, inner[i]!], color)
		}
		super.made('earth', () => {
			super.face(
				sill.map(([x, y, z]): Point => [x, y + 0.08, z]).reverse(),
				SOIL,
			)
		})
	}

	/** Pots, mats and the like come with whoever moves in. */
	private missing(at: Point) {
		const [x, y, z] = this.toWorld(at)
		return y >= this.cutAt(x, z) || (!RUBBLY.has(this.raw) && y <= this.painted)
	}

	override lathe(at: Point, rings: Ring[], color: string, sides?: number) {
		if (this.missing(at)) return
		const [x, y, z] = this.toWorld(at)
		// Round walls are built with the rest; what is smaller is a vessel.
		if (y <= this.painted && Math.max(...rings.map(([r]) => r)) < 2) return
		this.paint(y, x + z, color, (tone) => {
			super.lathe(at, rings, tone, sides)
		})
	}

	override add(
		source: BufferGeometry,
		at: Point,
		color: string,
		options: { turn?: Point; scale?: Point } = {},
	) {
		const [x, y, z] = this.toWorld(at)
		if (this.missing(at)) return
		// Cut off level with the walls.
		const solid = source.clone()
		solid.applyMatrix4(
			new Matrix4().compose(
				new Vector3(),
				new Quaternion().setFromEuler(
					new Euler(...(options.turn ?? [0, 0, 0])),
				),
				new Vector3(...(options.scale ?? [1, 1, 1])),
			),
		)
		const corners = solid.getAttribute('position')
		const cut = this.cutAt(x, z) - y
		for (let i = 0; i < corners.count; i++)
			corners.setY(i, Math.min(cut, corners.getY(i)))
		this.paint(y, x + z, color, (tone) => {
			super.add(solid, at, tone)
		})
		solid.dispose()
	}
}

function pole(m: Mesher, a: Point, b: Point, r: number, color: string) {
	const along = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
	const flat = Math.hypot(along[0], along[2])
	const upright = flat < Math.abs(along[1]) * 0.5
	const [sx, sz] = upright
		? [r, 0]
		: [(-along[2] / flat) * r, (along[0] / flat) * r]
	const ring = ([x, y, z]: Point): Point[] =>
		upright
			? [
					[x - r, y, z - r],
					[x + r, y, z - r],
					[x + r, y, z + r],
					[x - r, y, z + r],
				]
			: [
					[x - sx, y - r, z - sz],
					[x - sx, y + r, z - sz],
					[x + sx, y + r, z + sz],
					[x + sx, y - r, z + sz],
				]
	m.made('timber', () => {
		if (upright && along[1] < 0) m.loft(ring(b), ring(a), color)
		else m.loft(ring(a), ring(b), color)
	})
}

type Yard = { w: number; d: number; height: number; built: number }

/** Upright poles lashed to ledgers, with boards where the masons stand. */
function scaffold(
	m: Mesher,
	{ w, d, height, built }: Yard,
	reached: number,
	rand: () => number,
) {
	const lift = 1.9
	const top = Math.min(height, reached)
	const lifts = Math.max(1, Math.floor((top - 0.4) / lift))
	const paint = () => POLES[Math.floor(rand() * POLES.length)]!
	const sides: [angle: number, length: number, out: number][] = [
		[0, w, d / 2],
		[Math.PI, w, d / 2],
		[Math.PI / 2, d, w / 2],
		[-Math.PI / 2, d, w / 2],
	]
	// The first sides plastered lose theirs first.
	const standing = built > 0.93 ? 1 : 3
	for (const [side, [angle, length, out]] of sides.slice(0, standing).entries())
		m.at(0, 0, 0, angle, () => {
			const z = out + 1.05
			const gaps = Math.max(1, Math.round((length + 1.6) / 2.6))
			const at = (i: number) => ((i / gaps) * 2 - 1) * (length / 2 + 0.8)
			for (let i = 0; i <= gaps; i++) {
				const lean = (rand() - 0.5) * 0.16
				const h = lifts * lift + 0.7 + rand() * 0.9
				pole(m, [at(i), 0, z], [at(i) + lean, h, z], 0.05, paint())
				for (let j = 1; j <= lifts; j++)
					pole(
						m,
						[at(i), j * lift, z + 0.22],
						[at(i), j * lift, out - 0.3],
						0.032,
						paint(),
					)
			}
			for (let j = 1; j <= lifts; j++)
				pole(
					m,
					[at(0) - 0.35, j * lift + 0.08 + (rand() - 0.5) * 0.12, z + 0.1],
					[at(gaps) + 0.35, j * lift + 0.08 + (rand() - 0.5) * 0.12, z + 0.1],
					0.036,
					paint(),
				)
			const brace = Math.min(gaps, 2)
			pole(
				m,
				[at(0), 0.2, z + 0.16],
				[at(brace), Math.min(lifts, brace) * lift, z + 0.16],
				0.05,
				paint(),
			)
			m.made('timber', () => {
				for (let i = 0; i < gaps; i++) {
					if (rand() < 0.2) continue
					for (const row of [0.22, 0.58])
						m.box(
							[(at(i) + at(i + 1)) / 2, lifts * lift + 0.1, z - row],
							[at(i + 1) - at(i) + 0.3, 0.05, 0.32],
							PLANK,
							{ angle: (rand() - 0.5) * 0.03 },
						)
				}
			})
			if (side) return
			const x = at(gaps) - 0.7
			for (const rail of [0, 0.5])
				pole(
					m,
					[x + rail, 0, z + 1.1],
					[x + rail, lifts * lift + 0.8, z + 0.2],
					0.04,
					PLANK,
				)
			for (let y = 0.35; y < lifts * lift + 0.6; y += 0.38) {
				const rung = z + 1.1 - (0.9 * y) / (lifts * lift + 0.8)
				pole(m, [x - 0.06, y, rung], [x + 0.56, y, rung], 0.03, PLANK)
			}
		})
}

/** The way up for stone and rubble: packed earth with logs laid across. */
function ramp(m: Mesher, { w, d }: Yard, reached: number, rand: () => number) {
	if (reached < 1) return
	const wide = Math.max(1.5, Math.min(3.4, d * 0.18))
	// Hardly past the plot, where the neighbours live.
	const foot = -w / 2 - (w > 40 ? 9 : 2)
	const head = -w * 0.1
	const climb = Math.min(reached, (head - foot) * 0.5)
	m.made('earth', () => {
		m.loft(
			[
				[foot, 0, -wide * 0.75],
				[head, 0, -wide * 0.75],
				[head, 0, wide * 0.75],
				[foot, 0, wide * 0.75],
			],
			[
				[foot, 0.05, -wide / 2],
				[head, climb + 0.1, -wide / 2],
				[head, climb + 0.1, wide / 2],
				[foot, 0.05, wide / 2],
			],
			'#8d7455',
			'#9c8261',
		)
	})
	const length = Math.hypot(head - foot, climb)
	for (let along = 0.8; along < length - 0.5; along += 1.1 + rand() * 0.3) {
		const t = along / length
		const x = mix(foot, head, t)
		const y = mix(0.08, climb + 0.13, t)
		pole(
			m,
			[x, y, -wide * 0.46],
			[x + (rand() - 0.5) * 0.2, y, wide * 0.46],
			0.07,
			POLES[Math.floor(rand() * POLES.length)]!,
		)
	}
}

function heap(
	m: Mesher,
	x: number,
	z: number,
	size: number,
	surface: Surface,
	color: string,
) {
	m.made(surface, () => {
		m.round([x, 0, z], size, size * 0.62, size * 0.32, color, { sides: 9 })
		m.round([x, size * 0.32, z], size * 0.62, 0.05, size * 0.3, color, {
			sides: 9,
		})
	})
}

/** What waits to be used, drawn along the foot of a wall: x along, z out. */
function stores(
	m: Mesher,
	length: number,
	left: number,
	raw: Raw,
	big: number,
	rand: () => number,
) {
	const block = raw === 'tezontle' ? 'basalt' : raw
	const pick = (list: string[]) => list[Math.floor(rand() * list.length)]!
	const piles = [
		// Adobes stood in stacks to dry, or blocks cut at the quarry.
		(x: number) => {
			const rows = Math.ceil(5 * left)
			for (let row = 0; row < rows; row++)
				for (let i = 0; i < 3; i++) {
					if (row === rows - 1 && rand() < 0.4) continue
					m.made(COURSES[block].surface, () => {
						m.box(
							[x + (i - 1) * 0.52 * big, row * 0.24 * big, 0],
							[0.48 * big, 0.22 * big, 0.95 * big],
							pick(COURSES[block].tones),
							{ angle: (rand() - 0.5) * 0.08 },
						)
					})
				}
		},
		(x: number) => {
			for (let i = 0; i < 6 + 12 * left; i++) {
				const s = (0.2 + rand() * 0.26) * big
				const turn = rand() * 6.3
				const r = Math.sqrt(rand()) * 0.95 * big
				m.made('stone', () => {
					m.frustum(
						[
							x + Math.cos(turn) * r,
							Math.max(0, (0.55 - r * 0.5) * big * rand()),
							Math.sin(turn) * r * 0.7,
						],
						[s, s * 0.8],
						[s * 0.7, s * 0.6],
						s * 0.7,
						pick(COURSES[raw === 'tezontle' ? raw : 'stone'].tones),
						{ angle: rand() * 3 },
					)
				})
			}
		},
		(x: number) => {
			for (let i = 0; i < 2 + Math.round(7 * left); i++) {
				const row = i < 4 ? 0 : i < 7 ? 1 : 2
				const place = i - [0, 4, 7][row]!
				const z = (place - (3 - row) / 2) * 0.26
				pole(
					m,
					[x - 1.3 * big, 0.12 + row * 0.22, z],
					[x + (1.1 + rand() * 0.4) * big, 0.12 + row * 0.22, z],
					0.11,
					pick(POLES),
				)
			}
		},
		(x: number) => {
			heap(m, x, 0, 0.8 * big, 'stucco', LIME)
			// Water to slake it.
			pot(m, 'tinaja', [x + 1.15 * big, 0, 0.3], { fill: '#5d6a66' })
			pot(m, 'olla', [x + 1.25 * big, 0, -0.55])
		},
		(x: number) => {
			heap(m, x, 0, 0.95 * big, 'earth', '#a08663')
		},
	]
	const room = 3 * big
	const count = Math.min(piles.length, Math.max(1, Math.floor(length / room)))
	const first = Math.floor(rand() * piles.length)
	for (let i = 0; i < count; i++)
		m.at(
			((i + 0.5) / count - 0.5) * length,
			0,
			(rand() - 0.5) * 0.3,
			(rand() - 0.5) * 0.3,
			() => {
				piles[(first + i) % piles.length]!(0)
			},
		)
}

/**
 * Trunks 8 to 16 cm thick, bark and all, driven side by side into the lake
 * bed. Rows already down show only their heads; the last ones still stand.
 */
function stakes(
	m: Mesher,
	w: number,
	d: number,
	driven: number,
	rand: () => number,
) {
	const gap = Math.max(0.9, Math.sqrt((w * d) / 1100))
	const [rows, count] = [Math.floor(w / gap), Math.floor(d / gap)]
	const front = driven * rows
	for (let row = 0; row < Math.min(rows, front); row++)
		for (let i = 0; i < count; i++) {
			const x = (row + 0.5 + (rand() - 0.5) * 0.5) * gap - w / 2
			const z = (i + 0.5 + (rand() - 0.5) * 0.5) * gap - d / 2
			const tall =
				front - row < 3 && driven < 1
					? 0.8 + rand() * 2.6
					: 0.12 + rand() * 0.16
			pole(
				m,
				[x, 0, z],
				[x + (rand() - 0.5) * 0.08, tall, z],
				0.04 + rand() * 0.04,
				POLES[Math.floor(rand() * POLES.length)]!,
			)
		}
}

/** Everything round the walls that leaves with the masons. */
function drawYard(building: Building, yard: Yard, reached: number) {
	const m = new Mesher()
	const { w, d, height, built } = yard
	const rand = random(building.id + 7)
	const raw = rawOf(building.kind)
	const front = PILED.has(building.kind)
	const cleared = clearedAt(building.kind)
	const [hw, hd] = [w / 2 + 0.9, d / 2 + 0.9]
	m.made('earth', () => {
		m.box([0, -0.4, 0], [hw * 2, 0.46, hd * 2], front ? MUD : SOIL)
	})
	if (front && built < cleared) stakes(m, w, d, built / cleared, rand)
	if (built < 0.3) {
		const corners: Point[] = [
			[-hw, 0, -hd],
			[hw, 0, -hd],
			[hw, 0, hd],
			[-hw, 0, hd],
		]
		for (const [i, a] of corners.entries()) {
			const b = corners[(i + 1) % 4]!
			pole(m, a, [a[0], 0.95, a[2]], 0.05, PLANK)
			pole(m, [a[0], 0.62, a[2]], [b[0], 0.62, b[2]], 0.02, LIME)
		}
	}
	const left = 1 - built
	const big = Math.max(1, Math.min(2.2, Math.sqrt(w * d) / 14))
	if (built < 0.97) {
		if (front) {
			// Beside the ramp; the masons keep the other half.
			m.at(-w / 2 - 1.6 * big, 0, -d * 0.31, -Math.PI / 2, () => {
				stores(m, d * 0.36, left, raw, big, rand)
			})
		} else
			m.at(0, 0, d / 2 + 2.4, 0, () => {
				stores(m, w, left, raw, 1, rand)
			})
	}
	if (built < cleared) return m.build()
	if (front) {
		if (built < 0.95) ramp(m, yard, reached, rand)
	} else if (height > 2.4 && raw !== 'daub') scaffold(m, yard, reached, rand)
	return m.build()
}

export const isSite = ({ kind, built }: Building) =>
	built !== undefined && !GROWN.has(kind)

export type Site = { stage: number; meshes: Mesh[] }

const heights = new Map<string, number>()

/** A building going up, `lift` times as tall as its model. */
export function drawSite(
	building: Building,
	y: number,
	lift: number,
	material: Material,
	drawn?: Site,
): Site {
	const {
		id,
		kind,
		landmark,
		built = 1,
		size = 1,
		w,
		d,
		x,
		z,
		angle,
	} = building
	const stage = Math.floor(built * (landmark ? 28 : 14))
	if (drawn?.stage === stage) return drawn
	const mark = LANDMARKS.find((item) => item.id === landmark)
	const house = kind === 'landmark' ? undefined : HOUSE_MODELS[kind]
	const variant = house ? id % house.variants.length : 0
	const draw = (m: Mesher) => {
		if (house) house.variants[variant]!(m)
		else if (mark) LANDMARK_MODELS[mark.id]?.draw(m, mark)
	}
	const key = `${landmark ?? kind}|${variant}`
	let height = heights.get(key)
	if (height === undefined) {
		const whole = new Mesher()
		draw(whole)
		const geometry = whole.build()
		geometry.computeBoundingBox()
		height = geometry.boundingBox!.max.y
		geometry.dispose()
		heights.set(key, height)
	}
	const done = (stage + 0.5) / (landmark ? 28 : 14)
	const cleared = clearedAt(kind)
	const bare = PILED.has(kind) ? 0 : 0.3
	const raised = share(cleared, WALLED, done)
	const reached =
		done < cleared
			? bare
			: mix(
					0.5,
					height * 1.2,
					// Most of a pyramid lies in its lowest courses.
					PILED.has(kind) ? 1 - Math.sqrt(1 - raised) : raised,
				)
	const shell = new Rising(
		rawOf(kind),
		reached,
		done < WALLED ? Infinity : height * (1 - share(WALLED, PAINTED, done)),
		done < PAINTED ? Infinity : height * (1 - share(PAINTED, 1, done)),
	)
	draw(shell)
	const body = new Mesh(shell.build(), material)
	if (house) body.scale.set(w / house.w, lift, d / house.d)
	else body.scale.setScalar(size)
	const tall = house ? lift : size
	const yard = new Mesh(
		drawYard(
			building,
			{ w: w * size, d: d * size, height: height * tall, built: done },
			Math.min(reached, height) * tall,
		),
		material,
	)
	for (const mesh of [body, yard]) {
		mesh.position.set(x, y, z)
		mesh.rotation.y = angle
		mesh.castShadow = true
		mesh.receiveShadow = true
		mesh.userData['building'] = id
	}
	return { stage, meshes: [body, yard] }
}
