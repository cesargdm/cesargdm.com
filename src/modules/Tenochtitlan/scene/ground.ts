import { BufferAttribute, BufferGeometry, Color, Mesh } from 'three'
import type { Material } from 'three'

import type { TerrainPatch } from '@/lib/tenochtitlan/terrain'
import { decodeHeights } from '@/lib/tenochtitlan/terrain'

export async function loadHeights(patch: TerrainPatch, signal: AbortSignal) {
	const response = await fetch(patch.url, { signal })
	if (!response.ok || !response.body)
		throw new Error(`Terrain ${patch.url}: ${response.status}`)
	const bytes = await new Response(
		response.body.pipeThrough(new DecompressionStream('gzip')),
	).arrayBuffer()
	return decodeHeights(bytes, patch.size)
}

export function heightSampler(patch: TerrainPatch, heights: Float32Array) {
	const { size, half, center } = patch
	return (x: number, z: number) => {
		const at = (value: number) =>
			Math.max(0, Math.min(size - 1.001, value * (size - 1)))
		const u = at((x - center[0] + half) / (half * 2))
		const v = at((z - center[1] + half) / (half * 2))
		const i = Math.floor(u)
		const j = Math.floor(v)
		const h = (a: number, b: number) => heights[b * size + a]!
		const top = h(i, j) + (h(i + 1, j) - h(i, j)) * (u - i)
		const low = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * (u - i)
		return top + (low - top) * (v - j)
	}
}

const hash = (i: number, j: number) => {
	const value = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
	return value - Math.floor(value)
}

const TONES = {
	bed: new Color('#3f4a38'),
	reeds: new Color('#6f8345'),
	fields: [
		new Color('#a0985a'),
		new Color('#8f8d50'),
		new Color('#ad9e68'),
		new Color('#83874a'),
	],
	scrub: new Color('#7f7650'),
	forest: new Color('#2f4a2b'),
	rock: new Color('#7b6d5f'),
	snow: new Color('#f4f6f8'),
}

export function terrainMesh(
	patch: TerrainPatch,
	heights: Float32Array,
	material: Material,
	/** A square left out because a finer patch covers it. */
	hole?: TerrainPatch,
) {
	const { size, half, center } = patch
	const cell = (half * 2) / (size - 1)
	const positions = new Float32Array(size * size * 3)
	const colors = new Float32Array(size * size * 3)
	const color = new Color()
	const at = (i: number, j: number) =>
		heights[
			Math.min(size - 1, Math.max(0, j)) * size +
				Math.min(size - 1, Math.max(0, i))
		]!
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			const k = j * size + i
			const y = at(i, j)
			const px = center[0] - half + i * cell
			const pz = center[1] - half + j * cell
			positions.set([px, y, pz], k * 3)
			const slope =
				Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) /
				(cell * 2)
			const n = hash(i, j)
			// Groves and clearings a few hundred metres wide.
			const grove =
				Math.sin(px / 410 + Math.sin(pz / 530) * 2) * Math.cos(pz / 370)
			if (y < 0) color.copy(TONES.bed)
			else {
				color.copy(
					TONES.fields[
						Math.floor(hash(Math.floor(i / 2), Math.floor(j / 2)) * 4)
					]!,
				)
				color.lerp(TONES.reeds, Math.max(0, 1 - y / 4))
				color.lerp(TONES.scrub, Math.min(1, slope * 7))
				const wood = Math.min(
					1,
					Math.max(0, (y - 70 + n * 120 - grove * 130) / 220),
				)
				color.lerp(TONES.forest, wood * 0.9)
				color.lerp(
					TONES.rock,
					Math.min(1, Math.max(0, (y - 1700 + n * 200) / 350)),
				)
				color.lerp(
					TONES.snow,
					Math.min(1, Math.max(0, (y - 2480 + n * 160) / 220)),
				)
				color.multiplyScalar(0.92 + n * 0.16)
			}
			color.toArray(colors, k * 3)
		}
	const index: number[] = []
	const covered = (i: number, j: number) => {
		if (!hole) return false
		const inside = hole.half - cell
		const x = center[0] - half + i * cell - hole.center[0]
		const z = center[1] - half + j * cell - hole.center[1]
		return Math.abs(x) < inside && Math.abs(z) < inside
	}
	for (let j = 0; j + 1 < size; j++)
		for (let i = 0; i + 1 < size; i++) {
			if (
				covered(i, j) &&
				covered(i + 1, j) &&
				covered(i, j + 1) &&
				covered(i + 1, j + 1)
			)
				continue
			const a = j * size + i
			index.push(a, a + size, a + 1, a + 1, a + size, a + size + 1)
		}
	const geometry = new BufferGeometry()
	geometry.setAttribute('position', new BufferAttribute(positions, 3))
	geometry.setAttribute('color', new BufferAttribute(colors, 3))
	geometry.setIndex(index)
	geometry.computeVertexNormals()
	const mesh = new Mesh(geometry, material)
	mesh.receiveShadow = !hole
	return mesh
}
