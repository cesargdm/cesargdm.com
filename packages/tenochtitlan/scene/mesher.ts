import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Euler,
	Matrix4,
	Quaternion,
	Vector3,
} from 'three'

import type { Fire, FireKind } from './fires'
import { PAINT } from './kit'
import { part } from './part'
import type { Face } from './part'
import type { PieceName } from './pieces'

export type Point = readonly [x: number, y: number, z: number]
export type Ring = readonly [
	radius: number,
	height: number,
	color?: string | readonly string[],
]
type BoxOptions = {
	/** Turn round the vertical axis, radians. */
	angle?: number
	/** Colour of the upward face. */
	top?: string
}

const cache = new Map<string, Color>()
function rgb(color: string) {
	let value = cache.get(color)
	if (!value) {
		value = new Color(color)
		cache.set(color, value)
	}
	return value
}

/** In the order of the layers of `surfaces.webp`; clay borrows one. */
export const SURFACES = [
	'stucco',
	'stone',
	'timber',
	'thatch',
	'earth',
	'plant',
	'adobe',
	'paving',
	'carved',
	'mud',
	'goods',
	'clay',
] as const
export type Surface = (typeof SURFACES)[number]

/** What a colour is made of when `made` does not say; stucco otherwise. */
const MADE_OF: Record<string, Surface> = {
	[PAINT.stone]: 'stone',
	[PAINT.timber]: 'timber',
	[PAINT.thatch]: 'thatch',
	[PAINT.adobe]: 'adobe',
	[PAINT.earth]: 'earth',
}

/** The middle of a face too large to have edges. */
export const NO_EDGE = [128, 128, 255, 255] as const

/** Lower left corners of the pictures on `leaves.webp`, in halves. */
const CELLS = {
	broad: [0, 1],
	willow: [1, 1],
	maize: [0, 0],
	reeds: [1, 0],
} as const
export type Leaves = keyof typeof CELLS

/** A leafy tree `h` metres tall. */
export type Tree = { kind: 'broad' | 'willow'; at: Point; h: number }

export class Buffers {
	readonly position: number[] = []
	readonly normal: number[] = []
	readonly color: number[] = []
	readonly surface: number[] = []
	/**
	 * Where each corner lies on its face, then the square roots of the face's
	 * width and height: tells the shader how far an edge is.
	 */
	readonly edge: number[] = []
	/** Where each corner lies on `leaves.webp`; left empty by all but plants. */
	readonly uv: number[] = []
	/** Metres from which it is drawn at all; 0 is any distance. */
	reach = 0

	/** Small integers, a third less for the graphics card to read. */
	geometry() {
		const geometry = new BufferGeometry()
		const count = this.surface.length
		// Metal reads attributes in steps of four bytes, hence the fourth values.
		const normal = new Int8Array(count * 4)
		const color = new Uint16Array(count * 4).fill(65_535)
		const surface = new Uint8Array(count * 4)
		for (let i = 0; i < count; i++) {
			for (let axis = 0; axis < 3; axis++) {
				normal[i * 4 + axis] = Math.round(this.normal[i * 3 + axis]! * 127)
				color[i * 4 + axis] = Math.round(this.color[i * 3 + axis]! * 65_535)
			}
			surface[i * 4] = this.surface[i]!
			surface[i * 4 + 1] = this.reach / 2
		}
		geometry.setAttribute(
			'position',
			new BufferAttribute(new Float32Array(this.position), 3),
		)
		geometry.setAttribute('normal', new BufferAttribute(normal, 4, true))
		geometry.setAttribute('color', new BufferAttribute(color, 4, true))
		geometry.setAttribute('surface', new BufferAttribute(surface, 4))
		geometry.setAttribute(
			'edge',
			new BufferAttribute(new Uint8Array(this.edge), 4, true),
		)
		if (this.uv.length) {
			const uv = new Uint16Array(count * 2)
			for (const [i, value] of this.uv.entries())
				uv[i] = Math.round((value ?? 0) * 65_535)
			geometry.setAttribute('uv', new BufferAttribute(uv, 2, true))
		}
		return geometry
	}
}

/** Collects flat-shaded, vertex-coloured solids into one geometry. */
export type Placement = {
	name: PieceName
	at: Point
	angle: number
	scale: number
}

export class Mesher {
	readonly pieces: Placement[] = []
	readonly fires: Fire[] = []
	readonly trees: Tree[] = []
	private rounded = false
	private readonly base = new Buffers()
	private readonly fine: Buffers
	private faces: Face[] = []
	private out = this.base
	private surface: Surface | undefined

	private frame = { x: 0, y: 0, z: 0, cos: 1, sin: 0 }

	/** Places everything `draw` adds at a spot, turned by `angle`. */
	at(x: number, y: number, z: number, angle: number, draw: () => void) {
		const saved = this.frame
		const [wx, wy, wz] = this.toWorld([x, y, z])
		const cos = Math.cos(angle)
		const sin = Math.sin(angle)
		this.frame = {
			x: wx,
			y: wy,
			z: wz,
			cos: saved.cos * cos - saved.sin * sin,
			sin: saved.sin * cos + saved.cos * sin,
		}
		draw()
		this.frame = saved
	}

	/** `whole` keeps the fine detail in the one geometry. */
	constructor(whole = false) {
		this.fine = whole ? this.base : new Buffers()
	}

	protected toWorld([x, y, z]: Point): Point {
		const f = this.frame
		return [f.x + x * f.cos + z * f.sin, f.y + y, f.z - x * f.sin + z * f.cos]
	}

	/** Counter-clockwise seen from outside. */
	face(points: Point[], color: string) {
		const p = points.map((point) => this.toWorld(point))
		const [a, b, c] = p as [Point, Point, Point]
		const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
		const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
		const n = [
			u[1] * v[2] - u[2] * v[1],
			u[2] * v[0] - u[0] * v[2],
			u[0] * v[1] - u[1] * v[0],
		] as const
		const length = Math.hypot(...n) || 1
		const { r, g, b: blue } = rgb(color)
		const { out } = this
		const surface = SURFACES.indexOf(this.surfaceOf(color))
		const normal = [n[0] / length, n[1] / length, n[2] / length] as const
		this.faces.push({
			out,
			start: out.surface.length,
			points: p,
			normal,
			area: length,
			look: `${color}${surface}`,
		})
		const span = (from: Point, to: Point) =>
			Math.min(
				255,
				25 *
					Math.sqrt(
						Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]),
					),
			)
		const quad = p.length === 4
		const wide = quad && !this.rounded ? span(a, p[1]!) : 255
		const tall = quad ? span(p[1]!, p[2]!) : 255
		for (let i = 2; i < p.length; i++)
			for (const k of [0, i - 1, i]) {
				out.position.push(...p[k]!)
				if (quad)
					out.edge.push(
						k === 1 || k === 2 ? 255 : 0,
						k > 1 ? 255 : 0,
						wide,
						tall,
					)
				else out.edge.push(...NO_EDGE)
				out.normal.push(...normal)
				out.color.push(r, g, blue)
				out.surface.push(surface)
			}
	}

	/** A picture of leaves on a leaning square, lit as part of a round crown. */
	card(
		cell: Leaves,
		at: Vector3,
		across: Vector3,
		up: Vector3,
		normalAt: (corner: Vector3) => Vector3,
		color: string,
	) {
		const { out } = this
		const { r, g, b } = rgb(color)
		const { cos, sin } = this.frame
		const surface = SURFACES.indexOf('plant')
		const [u, v] = CELLS[cell]
		const corner = new Vector3()
		for (const [x, y] of [
			[0, 0],
			[1, 0],
			[1, 1],
			[0, 0],
			[1, 1],
			[0, 1],
		] as const) {
			corner
				.copy(at)
				.addScaledVector(across, x - 0.5)
				.addScaledVector(up, y)
			const { x: nx, y: ny, z: nz } = normalAt(corner)
			const start = out.surface.length * 2
			out.position.push(...this.toWorld([corner.x, corner.y, corner.z]))
			out.normal.push(nx * cos + nz * sin, ny, nz * cos - nx * sin)
			out.color.push(r, g, b)
			out.surface.push(surface)
			out.edge.push(...NO_EDGE)
			out.uv[start] = (u + x) / 2
			out.uv[start + 1] = (v + y) / 2
		}
	}

	protected surfaceOf(color: string) {
		return this.surface ?? MADE_OF[color] ?? 'stucco'
	}

	/** Everything `draw` adds is made of `surface`, whatever its colour. */
	made(surface: Surface, draw: () => void) {
		const saved = this.surface
		this.surface = surface
		draw()
		this.surface = saved
	}

	/** Small things, drawn only when the camera is close. */
	detail(draw: () => void) {
		const saved = this.out
		this.out = this.fine
		draw()
		this.out = saved
	}

	/** A sculpture from pieces.ts, facing west unless turned; drawn apart. */
	piece(name: PieceName, at: Point, angle = 0, scale = 1) {
		const { sin, cos } = this.frame
		if (name.startsWith('brazier'))
			this.fire([at[0], at[1] + 1.25 * scale, at[2]], 0.75 * scale, 'altar')
		this.pieces.push({
			name,
			at: this.toWorld(at),
			angle: Math.atan2(sin, cos) + angle,
			scale,
		})
	}

	/** Flames `size` metres tall, with their light and their smoke. */
	fire(at: Point, size: number, kind: FireKind) {
		this.fires.push({ at: this.toWorld(at), size, kind })
	}

	/** Leaves need a material of their own, so the city plants these itself. */
	tree(kind: Tree['kind'], at: Point, h: number) {
		this.trees.push({ kind, at: this.toWorld(at), h })
	}

	/** Any three.js geometry, for rounded or sculpted shapes. */
	add(
		source: BufferGeometry,
		[x, y, z]: Point,
		color: string,
		{
			turn = [0, 0, 0],
			scale = [1, 1, 1],
		}: { turn?: Point; scale?: Point } = {},
	) {
		const geometry = source.index ? source.toNonIndexed() : source.clone()
		geometry.applyMatrix4(
			new Matrix4().compose(
				new Vector3(x, y, z),
				new Quaternion().setFromEuler(new Euler(...turn)),
				new Vector3(...scale),
			),
		)
		const { r, g, b } = rgb(color)
		const surface = SURFACES.indexOf(this.surfaceOf(color))
		const { position, normal } = geometry.attributes
		const { cos, sin } = this.frame
		for (let i = 0; i < position!.count; i++) {
			this.out.position.push(
				...this.toWorld([
					position!.getX(i),
					position!.getY(i),
					position!.getZ(i),
				]),
			)
			const nx = normal!.getX(i)
			const nz = normal!.getZ(i)
			this.out.normal.push(
				nx * cos + nz * sin,
				normal!.getY(i),
				nz * cos - nx * sin,
			)
			this.out.color.push(r, g, b)
			this.out.surface.push(surface)
			this.out.edge.push(...NO_EDGE)
		}
		geometry.dispose()
	}

	/**
	 * A thrown or moulded vessel: rings from the foot up the outside, over the
	 * rim and down the inside, rounded smooth. A ring's colour paints the band
	 * that ends at it; a list of colours goes round it stroke by stroke.
	 */
	lathe([x, y, z]: Point, rings: Ring[], color: string, sides = 10) {
		const { out } = this
		const { cos, sin } = this.frame
		const surface = SURFACES.indexOf(this.surfaceOf(color))
		const slopes = rings.slice(1).map(([r, h], i) => {
			const [r0, h0] = rings[i]!
			const length = Math.hypot(r - r0, h - h0) || 1
			return [(h - h0) / length, (r0 - r) / length] as const
		})
		/** Shared by two bands unless they meet at a sharp edge. */
		const normalAt = (ring: number, band: number) => {
			const own = slopes[band]!
			const other = slopes[ring === band ? band - 1 : band + 1]
			if (!other || own[0] * other[0] + own[1] * other[1] < 0.4) return own
			const sum = [own[0] + other[0], own[1] + other[1]] as const
			const length = Math.hypot(...sum)
			return [sum[0] / length, sum[1] / length] as const
		}
		const spokes = Array.from({ length: sides + 1 }, (_, i) => {
			const a = (i / sides) * Math.PI * 2
			return [Math.cos(a), Math.sin(a)] as const
		})
		for (const band of slopes.keys()) {
			const paint = rings[band + 1]![2] ?? color
			const normals = [normalAt(band, band), normalAt(band + 1, band)] as const
			for (let i = 0; i < sides; i++) {
				const { r, g, b } = rgb(
					typeof paint === 'string' ? paint : paint[i % paint.length]!,
				)
				for (const [up, along] of [
					[0, 1],
					[0, 0],
					[1, 0],
					[0, 1],
					[1, 0],
					[1, 1],
				] as const) {
					const [radius, h] = rings[band + up]!
					const [c, s] = spokes[i + along]!
					const [outward, upward] = normals[up]
					out.position.push(
						...this.toWorld([x + c * radius, y + h, z + s * radius]),
					)
					const [nx, nz] = [c * outward, s * outward]
					out.normal.push(nx * cos + nz * sin, upward, nz * cos - nx * sin)
					out.color.push(r, g, b)
					out.surface.push(surface)
					out.edge.push(...NO_EDGE)
				}
			}
		}
	}

	/** Joins two rings of equal length, listed clockwise seen from above. */
	loft(low: Point[], high: Point[], side: string, top = side) {
		for (let i = 0; i < low.length; i++) {
			const j = (i + 1) % low.length
			this.face([low[j]!, low[i]!, high[i]!, high[j]!], side)
		}
		this.face([...high].reverse(), top)
	}

	/** A box standing on `y`, shrinking to `w1` by `d1` at the top. */
	frustum(
		[x, y, z]: Point,
		[w0, d0]: readonly [number, number],
		[w1, d1]: readonly [number, number],
		h: number,
		color: string,
		{ angle = 0, top }: BoxOptions = {},
	) {
		const ring = (w: number, d: number, height: number): Point[] => [
			[-w / 2, height, -d / 2],
			[w / 2, height, -d / 2],
			[w / 2, height, d / 2],
			[-w / 2, height, d / 2],
		]
		this.at(x, y, z, angle, () => {
			this.loft(ring(w0, d0, 0), ring(w1, d1, h), color, top)
		})
	}

	box(at: Point, size: Point, color: string, options?: BoxOptions) {
		const flat = [size[0], size[2]] as const
		this.frustum(at, flat, flat, size[1], color, options)
	}

	/** Upright round solid; `r1` 0 makes a cone. */
	round(
		[x, y, z]: Point,
		r0: number,
		r1: number,
		h: number,
		color: string,
		{ sides = 16, top }: { sides?: number; top?: string } = {},
	) {
		const ring = (r: number, height: number): Point[] =>
			Array.from({ length: sides }, (_, i) => {
				const a = (i / sides) * Math.PI * 2
				return [x + Math.cos(a) * r, height, z + Math.sin(a) * r]
			})
		this.rounded = true
		this.loft(ring(r0, y), ring(r1, y + h), color, top)
		this.rounded = false
	}

	private settle() {
		part(this.faces)
		this.faces = []
	}

	build(reach = 0) {
		this.settle()
		this.base.reach = reach
		return this.base.geometry()
	}

	buildDetail() {
		this.settle()
		return this.fine.geometry()
	}
}
