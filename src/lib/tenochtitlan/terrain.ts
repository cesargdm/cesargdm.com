import type { Vec2 } from './geo'

export type TerrainPatch = {
	url: string
	/** Samples per side. */
	size: number
	/** Half the side of the square, metres. */
	half: number
	center: Vec2
	zoom: number
}

export const TERRAIN = {
	near: {
		url: '/tenochtitlan/near.bin',
		size: 401,
		half: 14_000,
		center: [0, 1_000],
		zoom: 12,
	},
	far: {
		url: '/tenochtitlan/far.bin',
		size: 321,
		half: 64_000,
		center: [8_000, 0],
		zoom: 10,
	},
} satisfies Record<string, TerrainPatch>

/** Int16 fifths of a metre, each row delta-coded so gzip has something to bite on. */
export function encodeHeights(heights: Float32Array, size: number) {
	const out = new DataView(new ArrayBuffer(heights.length * 2))
	for (let i = 0; i < heights.length; i++) {
		const value = Math.round(heights[i]! * 5)
		const previous = i % size ? Math.round(heights[i - 1]! * 5) : 0
		out.setInt16(i * 2, value - previous, true)
	}
	return new Uint8Array(out.buffer)
}

export function decodeHeights(bytes: ArrayBuffer, size: number) {
	const view = new DataView(bytes)
	const heights = new Float32Array(bytes.byteLength / 2)
	let value = 0
	for (let i = 0; i < heights.length; i++) {
		value = (i % size ? value : 0) + view.getInt16(i * 2, true)
		heights[i] = value / 5
	}
	return heights
}
