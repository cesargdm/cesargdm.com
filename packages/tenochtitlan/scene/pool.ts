import {
	DynamicDrawUsage,
	Color,
	InstancedBufferAttribute,
	InstancedMesh,
	Matrix4,
	Quaternion,
	Sphere,
	Vector3,
} from 'three'
import type { BufferGeometry, Frustum, Material } from 'three'

import { groupBy } from '../group'

import type { Model } from './models'

/**
 * Metres a side of the patches that are shown, hidden or simplified whole:
 * tighter for what is only drawn from close by.
 */
const PATCH = 120
const NEAR_PATCH = 45
const UP = new Vector3(0, 1, 0)

export type Item = {
	x: number
	y: number
	z: number
	angle: number
	w: number
	h: number
	d: number
	tint: string
	building?: number
}

type Patch = {
	matrices: Float32Array
	colors: Float32Array
	buildings: (number | undefined)[]
	sphere: Sphere
	level: 'fine' | 'plain' | 'shadow' | 'hidden'
}

const matrix = new Matrix4()
const position = new Vector3()
const turn = new Quaternion()
const scale = new Vector3()
const color = new Color()

function patchOf(model: Model, items: Item[]): Patch {
	const matrices = new Float32Array(items.length * 16)
	const colors = new Float32Array(items.length * 3)
	const { center, radius } = model.geometry.boundingSphere!
	const spheres = items.map((item, i) => {
		matrix
			.compose(
				position.set(item.x, item.y, item.z),
				turn.setFromAxisAngle(UP, item.angle),
				scale.set(item.w / model.w, item.h, item.d / model.d),
			)
			.toArray(matrices, i * 16)
		color.set(item.tint).toArray(colors, i * 3)
		return new Sphere(center.clone(), radius).applyMatrix4(matrix)
	})
	const sphere = spheres[0]!
	for (const other of spheres) sphere.union(other)
	return {
		matrices,
		colors,
		buildings: items.map(({ building }) => building),
		sphere,
		level: 'hidden',
	}
}

/**
 * Every copy of one model in the city, drawn in one call for each level of
 * detail. The visible patches are packed together whenever which ones they are
 * changes; those that only cast a shadow into view go last, out of the count.
 */
export function createPool(model: Model, material: Material, far: number) {
	const near = model.reach ?? far
	const size = model.reach ? NEAR_PATCH : PATCH
	model.geometry.computeBoundingSphere()
	const chunks = new Map<string, Patch[]>()
	let patches: Patch[] = []
	let stale = false

	const level = (geometry: BufferGeometry, casts: boolean) => {
		const mesh = new InstancedMesh(geometry, material, 0)
		let seen = 0
		let all = 0
		mesh.receiveShadow = true
		mesh.castShadow = casts
		mesh.frustumCulled = false
		mesh.matrixAutoUpdate = false
		mesh.onBeforeShadow = () => {
			mesh.count = all
		}
		mesh.onAfterShadow = () => {
			mesh.count = seen
		}
		const reserve = (count: number) => {
			if (mesh.instanceColor && mesh.instanceMatrix.count >= count) return
			const room = Math.ceil(count * 1.5) + 16
			mesh.dispose()
			mesh.instanceMatrix = new InstancedBufferAttribute(
				new Float32Array(room * 16),
				16,
			).setUsage(DynamicDrawUsage)
			mesh.instanceColor = new InstancedBufferAttribute(
				new Float32Array(room * 3),
				3,
			).setUsage(DynamicDrawUsage)
		}
		reserve(0)
		return {
			mesh,
			pack(shown: Patch[], shadows: Patch[]) {
				const count = (list: Patch[]) =>
					list.reduce((sum, { buildings }) => sum + buildings.length, 0)
				seen = count(shown)
				all = seen + count(shadows)
				reserve(all)
				let at = 0
				for (const patch of [...shown, ...shadows]) {
					mesh.instanceMatrix.array.set(patch.matrices, at * 16)
					mesh.instanceColor!.array.set(patch.colors, at * 3)
					at += patch.buildings.length
				}
				for (const attribute of [mesh.instanceMatrix, mesh.instanceColor!]) {
					attribute.clearUpdateRanges()
					attribute.addUpdateRange(0, all * attribute.itemSize)
					attribute.needsUpdate = true
				}
				mesh.count = seen
				mesh.visible = all > 0
				mesh.boundingSphere = null
				mesh.userData['buildings'] = shown.flatMap(({ buildings }) => buildings)
			},
		}
	}
	const fine = level(model.geometry, false)
	const plain = level(model.plain, true)

	return {
		meshes: [fine.mesh, plain.mesh],
		/** Replaces what stands in a chunk. */
		set(chunk: string, items: Item[] = []) {
			if (!items.length && !chunks.has(chunk)) return
			const found = groupBy(
				items,
				({ x, z }) => `${Math.floor(x / size)},${Math.floor(z / size)}`,
			)
			chunks.set(
				chunk,
				[...found.values()].map((list) => patchOf(model, list)),
			)
			stale = true
		},
		/** `light` is what the shadow map covers, when it is about to be drawn. */
		update(eye: Vector3, view: Frustum, light?: Frustum) {
			let changed = stale
			if (stale) patches = [...chunks.values()].flat()
			stale = false
			for (const patch of patches) {
				const { sphere, level: before } = patch
				const close = sphere.center.distanceTo(eye) - sphere.radius < near
				if (model.reach && !close) patch.level = 'hidden'
				else if (view.intersectsSphere(sphere))
					patch.level = close ? 'fine' : 'plain'
				else if (light)
					patch.level = light.intersectsSphere(sphere) ? 'shadow' : 'hidden'
				else if (before !== 'shadow') patch.level = 'hidden'
				if (patch.level !== before) changed = true
			}
			if (!changed) return
			const at = (level: Patch['level']) =>
				patches.filter((patch) => patch.level === level)
			fine.pack(at('fine'), [])
			// The plain model casts the shadow of the fine one too.
			plain.pack(at('plain'), [...at('shadow'), ...at('fine')])
		},
		dispose() {
			fine.mesh.dispose()
			plain.mesh.dispose()
		},
	}
}
