import {
	BufferAttribute,
	BufferGeometry,
	Color,
	Euler,
	Matrix4,
	Quaternion,
	Vector3,
} from 'three'

import { PAINT } from './kit'

type Point = readonly [x: number, y: number, z: number]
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

export const SURFACES = [
	'stucco',
	'stone',
	'timber',
	'thatch',
	'earth',
	'plant',
] as const
export type Surface = (typeof SURFACES)[number]

/** What a colour is made of when `made` does not say; stucco otherwise. */
const MADE_OF: Record<string, Surface> = {
	[PAINT.stone]: 'stone',
	[PAINT.timber]: 'timber',
	[PAINT.thatch]: 'thatch',
	[PAINT.adobe]: 'earth',
	[PAINT.earth]: 'earth',
}

class Buffers {
	readonly position: number[] = []
	readonly normal: number[] = []
	readonly color: number[] = []
	readonly surface: number[] = []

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
		}
		geometry.setAttribute(
			'position',
			new BufferAttribute(new Float32Array(this.position), 3),
		)
		geometry.setAttribute('normal', new BufferAttribute(normal, 4, true))
		geometry.setAttribute('color', new BufferAttribute(color, 4, true))
		geometry.setAttribute('surface', new BufferAttribute(surface, 4))
		return geometry
	}
}

/** Collects flat-shaded, vertex-coloured solids into one geometry. */
export class Mesher {
	private readonly base = new Buffers()
	private readonly fine = new Buffers()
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

	private toWorld([x, y, z]: Point): Point {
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
		const surface = this.surfaceOf(color)
		for (let i = 2; i < p.length; i++)
			for (const point of [a, p[i - 1]!, p[i]!]) {
				out.position.push(...point)
				out.normal.push(n[0] / length, n[1] / length, n[2] / length)
				out.color.push(r, g, blue)
				out.surface.push(surface)
			}
	}

	private surfaceOf(color: string) {
		return SURFACES.indexOf(this.surface ?? MADE_OF[color] ?? 'stucco')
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
		const surface = this.surfaceOf(color)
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
		}
		geometry.dispose()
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
		this.loft(ring(r0, y), ring(r1, y + h), color, top)
	}

	build() {
		return this.base.geometry()
	}

	buildDetail() {
		return this.fine.geometry()
	}
}
