import { BufferAttribute, BufferGeometry, Color } from 'three'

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

/** Collects flat-shaded, vertex-coloured solids into one geometry. */
export class Mesher {
	private readonly positions: number[] = []
	private readonly normals: number[] = []
	private readonly colors: number[] = []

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
		for (let i = 2; i < p.length; i++)
			for (const point of [a, p[i - 1]!, p[i]!]) {
				this.positions.push(...point)
				this.normals.push(n[0] / length, n[1] / length, n[2] / length)
				this.colors.push(r, g, blue)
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
		this.loft(ring(r0, y), ring(r1, y + h), color, top)
	}

	build() {
		const geometry = new BufferGeometry()
		for (const [name, values] of [
			['position', this.positions],
			['normal', this.normals],
			['color', this.colors],
		] as const)
			geometry.setAttribute(
				name,
				new BufferAttribute(new Float32Array(values), 3),
			)
		return geometry
	}
}
