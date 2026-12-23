import { Vector3 } from 'three'
import type { BufferGeometry } from 'three'

type Roofs = { x: number; z: number; w: number; high: Float32Array }

const known = new WeakMap<BufferGeometry, Roofs>()
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]

/** The highest roof or floor over each square metre, and a metre beyond it. */
function roofsOf(geometry: BufferGeometry): Roofs {
	const found = known.get(geometry)
	if (found) return found
	if (!geometry.boundingBox) geometry.computeBoundingBox()
	const { min, max } = geometry.boundingBox!
	const x = Math.floor(min.x)
	const z = Math.floor(min.z)
	const w = Math.ceil(max.x) - x + 1
	const d = Math.ceil(max.z) - z + 1
	const high = new Float32Array(w * d)
	const position = geometry.getAttribute('position')
	for (let i = 0; i < position.count; i += 3) {
		a.fromBufferAttribute(position, i)
		b.fromBufferAttribute(position, i + 1)
		c.fromBufferAttribute(position, i + 2)
		const across = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)
		// Walls, and the tips of poles, hold nobody up.
		if (across < 0.4) continue
		const top = Math.max(a.y, b.y, c.y)
		const left = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)) - x - 1)
		const right = Math.min(w - 1, Math.floor(Math.max(a.x, b.x, c.x)) - x + 1)
		const back = Math.max(0, Math.floor(Math.min(a.z, b.z, c.z)) - z - 1)
		const front = Math.min(d - 1, Math.floor(Math.max(a.z, b.z, c.z)) - z + 1)
		for (let row = back; row <= front; row++)
			for (let at = row * w + left; at <= row * w + right; at++)
				if (high[at]! < top) high[at] = top
	}
	const roofs = { x, z, w, high }
	known.set(geometry, roofs)
	return roofs
}

/** How high a model stands over a spot in its own metres. */
export function roofOver(geometry: BufferGeometry, x: number, z: number) {
	const roofs = roofsOf(geometry)
	const column = Math.floor(x) - roofs.x
	if (column < 0 || column >= roofs.w) return 0
	return roofs.high[(Math.floor(z) - roofs.z) * roofs.w + column] ?? 0
}
