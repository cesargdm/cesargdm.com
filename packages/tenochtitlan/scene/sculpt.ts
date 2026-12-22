import { BufferAttribute, BufferGeometry, Color } from 'three'

import { breathe } from '../breathe'

import { NO_EDGE, SURFACES } from './mesher'
import type { Point, Surface } from './mesher'

/** Distance to a solid, negative inside; `at` and `reach` bound it. */
export type Solid = {
	d: (x: number, y: number, z: number) => number
	at: Point
	reach: number
}

type Op = Solid & {
	kind: 'add' | 'cut' | 'paint' | 'carve'
	color?: string
	/** Metres over which it melts into what is there. */
	soft: number
	depth?: (x: number, y: number, z: number) => number
}

/** A solid carved from an axis-aligned block, standing on y 0. */
export type Sculpture = {
	from: Point
	to: Point
	ops: Op[]
	/** Both sides of z 0 alike. */
	mirrored: boolean
	surface: Surface
	/** Colours swapped on the south side, z > 0. */
	south?: Record<string, string>
}

const { hypot, max, min, abs, sqrt } = Math

export const ball = (at: Point, [a, b, c]: Point): Solid => ({
	at,
	reach: max(a, b, c),
	d(x, y, z) {
		const [px, py, pz] = [x - at[0], y - at[1], z - at[2]]
		const k0 = hypot(px / a, py / b, pz / c)
		const k1 = hypot(px / (a * a), py / (b * b), pz / (c * c))
		return k1 ? (k0 * (k0 - 1)) / k1 : -min(a, b, c)
	},
})

const middle = (points: Point[], thick: number) => {
	const at = [0, 1, 2].map((axis) => {
		const values = points.map((point) => point[axis]!)
		return (min(...values) + max(...values)) / 2
	}) as [number, number, number]
	return {
		at,
		reach:
			max(
				...points.map((p) => hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2])),
			) + thick,
	}
}

/** A round line through points, tapering evenly from one end to the other. */
export function tube(points: Point[], r0: number, r1 = r0): Solid {
	const last = points.length - 1
	return {
		...middle(points, max(r0, r1)),
		d(x, y, z) {
			let nearest = Infinity
			for (let i = 0; i < last; i++) {
				const a = points[i]!
				const b = points[i + 1]!
				const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
				const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]
				const t = max(
					0,
					min(
						1,
						(px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz || 1),
					),
				)
				const r = r0 + ((r1 - r0) * (i + t)) / last
				nearest = min(nearest, hypot(px - ux * t, py - uy * t, pz - uz * t) - r)
			}
			return nearest
		},
	}
}

/** Points of a spiral in a plane of constant z, or of constant x. */
export function spiral(
	[x, y, z]: Point,
	[r0, r1]: readonly [number, number],
	[a0, a1]: readonly [number, number],
	plane: 'x' | 'z' = 'z',
): Point[] {
	const count = Math.ceil(abs(a1 - a0) / 0.45)
	return Array.from({ length: count + 1 }, (_, i) => {
		const t = i / count
		const a = a0 + (a1 - a0) * t
		const r = r0 + (r1 - r0) * t
		const u = Math.cos(a) * r
		const v = y + Math.sin(a) * r
		return plane === 'z' ? [x + u, v, z] : [x, v, z + u]
	})
}

const TAU = Math.PI * 2
export const loop = (at: Point, r: number, plane: 'x' | 'z' = 'z') =>
	spiral(at, [r, r], [0, TAU], plane)

export function block(
	at: Point,
	[a, b, c]: Point,
	round = 0.02,
	/** Turned round z, so that its x leans up. */
	lean = 0,
): Solid {
	const cos = Math.cos(lean)
	const sin = Math.sin(lean)
	return {
		at,
		reach: hypot(a, b, c),
		d(x, y, z) {
			const px = x - at[0]
			const py = y - at[1]
			const qx = abs(px * cos + py * sin) - a + round
			const qy = abs(py * cos - px * sin) - b + round
			const qz = abs(z - at[2]) - c + round
			return (
				hypot(max(qx, 0), max(qy, 0), max(qz, 0)) +
				min(max(qx, qy, qz), 0) -
				round
			)
		},
	}
}

type Outline = readonly (readonly [number, number])[]

/** Signed distance to a closed outline. */
function inside(outline: Outline, x: number, y: number) {
	let nearest = Infinity
	let sign = 1
	for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
		const [ax, ay] = outline[i]!
		const [bx, by] = outline[j]!
		const [ex, ey] = [bx - ax, by - ay]
		const [wx, wy] = [x - ax, y - ay]
		const t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)))
		const [dx, dy] = [wx - ex * t, wy - ey * t]
		nearest = min(nearest, dx * dx + dy * dy)
		if (y >= ay !== y >= by && ex * wy > ey * wx === by > ay) sign = -sign
	}
	return sign * sqrt(nearest)
}

/** A side outline (x, y) of `half` thickness either way of `z`. */
export function slab(
	outline: Outline,
	half: number,
	{
		z = 0,
		round = 0.02,
		taper = 0,
	}: {
		z?: number
		round?: number
		/** How much thinner per metre toward -x. */
		taper?: number
	} = {},
): Solid {
	const points = outline.map(([x, y]) => [x, y, z] as const)
	return {
		...middle(points, half * 1.5 + round),
		d(x, y, pz) {
			const a = inside(outline, x, y) + round
			const b = abs(pz - z) - half * (1 + x * taper) + round
			return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - round
		},
	}
}

/** The same drawn from the front: (z, y), `half` thick either way of `x`. */
export function front(
	outline: Outline,
	x: number,
	half: number,
	round = 0.02,
): Solid {
	const points = outline.map(([z, y]) => [x, y, z] as const)
	return {
		...middle(points, half + round),
		d(px, y, z) {
			const a = inside(outline, z, y) + round
			const b = abs(px - x) - half + round
			return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - round
		},
	}
}

/** Turned on a wheel: radius and height, joined smoothly by the caller's points. */
export function turned(profile: Outline): Solid {
	const outline: Outline = [
		[-1e-3, profile[0]![1]],
		...profile,
		[-1e-3, profile.at(-1)![1]],
	]
	const r = max(...profile.map(([a]) => a))
	const ys = profile.map(([, y]) => y)
	const y0 = (min(...ys) + max(...ys)) / 2
	return {
		at: [0, y0, 0],
		reach: hypot(r, max(...ys) - y0),
		d: (x, y, z) => inside(outline, hypot(x, z), y),
	}
}

/** Drawn from above, (x, z), with its top at `y`. */
export function flat(
	outline: Outline,
	y: number,
	thick: number,
	round = 0.015,
): Solid {
	const points = outline.map(([x, z]) => [x, y - thick / 2, z] as const)
	return {
		...middle(points, thick / 2 + round),
		d(x, py, z) {
			const a = inside(outline, x, z) + round
			const b = abs(py - y + thick / 2) - thick / 2 + round
			return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - round
		},
	}
}

/** A ring about the y axis, `r` metres out and 2 `width` thick. */
export const hoop = (r: number, y: number, width: number): Solid => ({
	at: [0, y, 0],
	reach: r + width,
	d: (x, py, z) => hypot(hypot(x, z) - r, py - y) - width,
})

/** Pressed flat: `times` lower above and below `y`. */
export const pressed = (solid: Solid, y: number, times: number): Solid => ({
	...solid,
	d: (x, py, z) => solid.d(x, y + (py - y) * times, z) / times,
})

/** `count` copies in a ring about the y axis, the first where it is drawn. */
export function around(count: number, solid: Solid): Solid {
	const [ax, ay, az] = solid.at
	const first = Math.atan2(az, ax)
	const step = TAU / count
	return {
		at: [0, ay, 0],
		reach: hypot(ax, az) + solid.reach,
		d(x, y, z) {
			const angle = Math.atan2(z, x)
			const turn = Math.round((angle - first) / step) * step
			const cos = Math.cos(turn)
			const sin = Math.sin(turn)
			return solid.d(x * cos + z * sin, y, z * cos - x * sin)
		},
	}
}

/** Takes the solids in order: later ones cover, cut and paint earlier ones. */
export function sculpture(
	from: Point,
	to: Point,
	surface: Surface,
	draw: (tools: {
		add: (color: string, solid: Solid, soft?: number) => void
		cut: (color: string, solid: Solid, soft?: number) => void
		paint: (color: string, solid: Solid) => void
		/** Cuts `depth(x, y, z)` metres into the surface inside a solid. */
		carve: (
			solid: Solid,
			depth: NonNullable<Op['depth']>,
			color?: string,
		) => void
	}) => void,
	{
		mirrored = true,
		south,
	}: Partial<Pick<Sculpture, 'mirrored' | 'south'>> = {},
): Sculpture {
	const ops: Op[] = []
	draw({
		add: (color, solid, soft = 0.02) =>
			ops.push({ ...solid, kind: 'add', color, soft }),
		cut: (color, solid, soft = 0.01) =>
			ops.push({ ...solid, kind: 'cut', color, soft }),
		paint: (color, solid) =>
			ops.push({ ...solid, kind: 'paint', color, soft: 0 }),
		carve: (solid, depth, color) =>
			ops.push({
				...solid,
				kind: 'carve',
				depth,
				soft: 0,
				...(color && { color }),
			}),
	})
	return { from, to, ops, mirrored, surface, ...(south && { south }) }
}

/** Distance to the finished stone; `colorAt` also tells whose paint is there. */
function distance({ mirrored }: Sculpture, ops: Op[]) {
	let color = '#ffffff'
	const measure = (x: number, y: number, side: number, painting: boolean) => {
		const z = mirrored ? abs(side) : side
		let d = 1e3
		for (const op of ops) {
			const { at, kind, soft } = op
			const far = hypot(x - at[0], y - at[1], z - at[2]) - op.reach
			if (kind === 'add' ? far > d + soft : far > soft + 0.02) continue
			const own = op.d(x, y, z)
			if (kind === 'add') {
				if (painting && own < d) color = op.color!
				const mix = max(soft - abs(d - own), 0)
				d = min(d, own) - (soft ? (mix * mix) / (4 * soft) : 0)
			} else if (kind === 'cut') {
				if (painting && -own > d - 0.004) color = op.color!
				const mix = max(soft - abs(d + own), 0)
				d = max(d, -own) + (soft ? (mix * mix) / (4 * soft) : 0)
			} else if (own < 0) {
				if (kind === 'carve') d += op.depth!(x, y, z)
				if (painting && op.color) color = op.color
			}
		}
		return d
	}
	return {
		at: (x: number, y: number, z: number) => measure(x, y, z, false),
		colorAt(x: number, y: number, z: number) {
			measure(x, y, z, true)
			return color
		},
	}
}

const BLOCK = 8
const AROUND = [
	[1, 1, 1],
	[1, -1, -1],
	[-1, 1, -1],
	[-1, -1, 1],
] as const

/**
 * Meshes a sculpture by naive surface nets with cells `size` metres wide: one
 * vertex in each cell that the surface crosses.
 */
export async function sculpt(shape: Sculpture, size: number) {
	const whole = distance(shape, shape.ops)
	type Near = ReturnType<typeof distance>
	/** What matters in each block; most solids are nowhere near it. */
	const blocks = new Map<number, Near>()
	const start = shape.from.map((value) => value - size * 1.5) as [
		number,
		number,
		number,
	]
	const [nx, ny, nz] = shape.to.map(
		(value, i) => Math.ceil((value - start[i]!) / size) + 2,
	) as [number, number, number]
	const values = new Float32Array(nx * ny * nz)
	const place = (axis: 0 | 1 | 2, i: number) => start[axis] + i * size
	const blockOf = (x: number, y: number, z: number) =>
		Math.floor(x / BLOCK) +
		nx * (Math.floor(y / BLOCK) + ny * Math.floor(z / BLOCK))
	const skip = BLOCK * size * 0.5 * Math.sqrt(3) * 1.3
	for (let bz = 0; bz < nz; bz += BLOCK) {
		for (let by = 0; by < ny; by += BLOCK) {
			await breathe()
			for (let bx = 0; bx < nx; bx += BLOCK) {
				const half = (BLOCK - 1) / 2
				const [cx, cy, cz] = [
					place(0, bx + half),
					place(1, by + half),
					place(2, bz + half),
				]
				const near = whole.at(cx, cy, cz)
				if (abs(near) <= skip)
					blocks.set(
						blockOf(bx, by, bz),
						distance(
							shape,
							shape.ops.filter(({ at: [x, y, z], reach, d }) => {
								const pz = shape.mirrored ? abs(cz) : cz
								const margin = skip + size * 2 + 0.06
								return (
									hypot(cx - x, cy - y, pz - z) - reach < margin &&
									d(cx, cy, pz) < margin
								)
							}),
						),
					)
				const { at } = blocks.get(blockOf(bx, by, bz)) ?? whole
				for (let z = bz; z < min(bz + BLOCK, nz); z++)
					for (let y = by; y < min(by + BLOCK, ny); y++)
						for (let x = bx; x < min(bx + BLOCK, nx); x++)
							values[x + nx * (y + ny * z)] =
								abs(near) > skip
									? near
									: at(place(0, x), place(1, y), place(2, z))
			}
		}
	}

	const cells = new Int32Array(values.length).fill(-1)
	const positions: number[] = []
	const nears: Near[] = []
	const step = [1, nx, nx * ny] as const
	for (let z = 0; z < nz - 1; z++) {
		await breathe()
		for (let y = 0; y < ny - 1; y++)
			for (let x = 0; x < nx - 1; x++) {
				const cell = x + nx * (y + ny * z)
				let crossings = 0
				const sum = [0, 0, 0]
				for (const [axis, along] of step.entries()) {
					const [u, v] = [(axis + 1) % 3, (axis + 2) % 3]
					for (let corner = 0; corner < 4; corner++) {
						const cu = corner % 2
						const cv = corner < 2 ? 0 : 1
						const from = cell + cu * step[u]! + cv * step[v]!
						const a = values[from]!
						const b = values[from + along]!
						if (a < 0 === b < 0) continue
						sum[axis]! += a / (a - b)
						sum[u]! += cu
						sum[v]! += cv
						crossings++
					}
				}
				if (!crossings) continue
				cells[cell] = positions.length / 3
				nears.push(blocks.get(blockOf(x, y, z)) ?? whole)
				positions.push(
					place(0, x + sum[0]! / crossings),
					place(1, y + sum[1]! / crossings),
					place(2, z + sum[2]! / crossings),
				)
			}
	}

	const index: number[] = []
	for (let z = 1; z < nz - 1; z++) {
		await breathe()
		for (let y = 1; y < ny - 1; y++)
			for (let x = 1; x < nx - 1; x++) {
				const cell = x + nx * (y + ny * z)
				const a = values[cell]! < 0
				for (const [axis, along] of step.entries()) {
					if (a === values[cell + along]! < 0) continue
					const u = step[(axis + 1) % 3]!
					const v = step[(axis + 2) % 3]!
					const [p, q, r, s] = [
						cells[cell - u - v]!,
						cells[cell - v]!,
						cells[cell]!,
						cells[cell - u]!,
					]
					// Nobody sees what a stone stands on.
					if (
						shape.from[1] === 0 &&
						positions[p * 3 + 1]! < size * 0.3 &&
						axis === 1 &&
						!a
					)
						continue
					if (a) index.push(p, q, r, p, r, s)
					else index.push(p, r, q, p, s, r)
				}
			}
	}

	const count = positions.length / 3
	const normal = new Int8Array(count * 4)
	const color = new Uint16Array(count * 4).fill(65_535)
	const surface = new Uint8Array(count * 4).fill(
		SURFACES.indexOf(shape.surface),
	)
	const paints = new Map<string, Color>()
	const paint = new Color()
	const e = size * 0.6
	for (let i = 0; i < count; i++) {
		const [x, y, z] = [
			positions[i * 3]!,
			positions[i * 3 + 1]!,
			positions[i * 3 + 2]!,
		]
		const near = nears[i]!
		const n = [
			near.at(x + e, y, z) - near.at(x - e, y, z),
			near.at(x, y + e, z) - near.at(x, y - e, z),
			near.at(x, y, z + e) - near.at(x, y, z - e),
		]
		const length = hypot(...n) || 1
		// Four looks a little apart, or the edges of the paint come out in steps.
		paint.setRGB(0, 0, 0)
		for (const [a, b, c] of AROUND) {
			const pz = z + c * e
			let name = near.colorAt(x + a * e, y + b * e, pz)
			if (pz > 0) name = shape.south?.[name] ?? name
			let own = paints.get(name)
			if (!own) paints.set(name, (own = new Color(name)))
			paint.add(own)
		}
		paint.multiplyScalar(1 / AROUND.length)
		// Dust and soot settle where the chisel went deep.
		const [ox, oy, oz] = n.map((value) => (value / length) * 0.05)
		const open = min(
			1,
			max(0.45, 0.45 + near.at(x + ox!, y + oy!, z + oz!) * 12),
		)
		for (const [axis, value] of [paint.r, paint.g, paint.b].entries()) {
			normal[i * 4 + axis] = Math.round((n[axis]! / length) * 127)
			color[i * 4 + axis] = Math.round(value * open * 65_535)
		}
		if (i % 64 === 0) await breathe()
	}
	return {
		position: new Float32Array(positions),
		normal,
		color,
		surface,
		index: new Uint32Array(index),
	}
}

export type Carving = Awaited<ReturnType<typeof sculpt>>

export function shapeOf({ position, normal, color, surface, index }: Carving) {
	const geometry = new BufferGeometry()
	geometry.setAttribute('position', new BufferAttribute(position, 3))
	geometry.setAttribute('normal', new BufferAttribute(normal, 4, true))
	geometry.setAttribute('color', new BufferAttribute(color, 4, true))
	geometry.setAttribute('surface', new BufferAttribute(surface, 4))
	geometry.setAttribute(
		'edge',
		new BufferAttribute(
			new Uint8Array(normal.length).map((_, i) => NO_EDGE[i % 4]!),
			4,
			true,
		),
	)
	geometry.setIndex(new BufferAttribute(index, 1))
	return geometry
}
