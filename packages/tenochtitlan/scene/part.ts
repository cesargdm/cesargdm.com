import type { Buffers, Point } from './mesher'

/** A flat face already written to `out`, from its `start`th corner on. */
export type Face = {
	out: Buffers
	start: number
	points: Point[]
	normal: Point
	area: number
	look: string
}

/** Closer than this, two surfaces take turns showing through each other. */
const APART = 0.012
const TOUCHING = 0.01

type Flat = readonly [number, number][]

/** Whether flat convex shapes cover any of the same ground. */
function overlap(a: Flat, b: Flat) {
	for (const shape of [a, b])
		for (const [i, [x, y]] of shape.entries()) {
			const [x1, y1] = shape[(i + 1) % shape.length]!
			const length = Math.hypot(x1 - x, y1 - y)
			if (length < 1e-6) continue
			const [nx, ny] = [(y1 - y) / length, (x - x1) / length]
			const reach = (points: Flat) => {
				const along = points.map((p) => p[0] * nx + p[1] * ny)
				return [Math.min(...along), Math.max(...along)] as const
			}
			const [a0, a1] = reach(a)
			const [b0, b1] = reach(b)
			if (Math.min(a1, b1) - Math.max(a0, b0) < TOUCHING) return false
		}
	return true
}

/**
 * Lifts faces off others that share their plane, small ones to the front:
 * bands, frames and panels painted on a wall would flicker against it.
 */
export function part(faces: Face[]) {
	type Laid = { flat: Flat; box: number[]; depth: number; look: string }
	const planes = new Map<string, Laid[]>()
	for (const face of [...faces].sort((a, b) => b.area - a.area)) {
		const { normal, points } = face
		// Seen from below only, and nobody looks.
		if (normal[1] < -0.7) continue
		const size = normal.map(Math.abs) as [number, number, number]
		const axis = size.indexOf(Math.max(...size))
		const [e, f] = [(axis + 1) % 3, (axis + 2) % 3] as [number, number]
		const flat = points.map((p) => [p[e]!, p[f]!] as [number, number])
		const xs = flat.map((p) => p[0])
		const ys = flat.map((p) => p[1])
		const box = [
			Math.min(...xs),
			Math.max(...xs),
			Math.min(...ys),
			Math.max(...ys),
		] as const
		const first = points[0]!
		const depth =
			first[0] * normal[0] + first[1] * normal[1] + first[2] * normal[2]
		const lean = normal.map((part) => Math.round(part * 50)).join(',')
		const near = [-1, 0, 1].flatMap(
			(step) => planes.get(`${lean}|${Math.round(depth * 8) + step}`) ?? [],
		)
		const under = near
			.filter(
				(laid) =>
					laid.look !== face.look &&
					Math.abs(laid.depth - depth) < 0.1 &&
					laid.box[0]! < box[1] &&
					laid.box[1]! > box[0] &&
					laid.box[2]! < box[3] &&
					laid.box[3]! > box[2] &&
					overlap(laid.flat, flat),
			)
			.map((laid) => laid.depth)
			.sort((a, b) => a - b)
		let lifted = depth
		for (const other of under)
			if (Math.abs(other - lifted) < APART * 0.9) lifted = other + APART
		const key = `${lean}|${Math.round(lifted * 8)}`
		const laid = { flat, box: [...box], depth: lifted, look: face.look }
		const plane = planes.get(key)
		if (plane) plane.push(laid)
		else planes.set(key, [laid])
		if (lifted === depth) continue
		const end = face.start + (points.length - 2) * 3
		for (let i = face.start; i < end; i++)
			for (let k = 0; k < 3; k++)
				face.out.position[i * 3 + k]! += normal[k]! * (lifted - depth)
	}
}
