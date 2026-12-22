import {
	Color,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	Quaternion,
	Vector3,
} from 'three'
import type { Material, Object3D } from 'three'

import { random, TOP } from '@/lib/tenochtitlan/city'
import { LANDMARKS } from '@/lib/tenochtitlan/data'
import type { Building, World } from '@/lib/tenochtitlan/world'
import { overlaps } from '@/lib/tenochtitlan/world'

import { landmarkGeometry, linesGeometry } from './landmarks'
import { BUILDING_MODELS, GROUND_MODELS, TREE, WILLOW } from './models'
import type { Model } from './models'

const CHUNK = 900
const UP = new Vector3(0, 1, 0)

const TINTS = {
	house: ['#ffffff', '#fbf1e2', '#f3e2cb', '#ecd3b4', '#f7ecdf', '#e6c9a6'],
	lot: ['#ffffff', '#e8e0c8', '#c3cf94', '#d2d59c', '#f2dfc0'],
	chinampa: ['#ffffff', '#e9e29a', '#c9e08a', '#f0c987', '#a9cf8e', '#d8a884'],
	tree: ['#ffffff', '#dfe8b8', '#c4dca6', '#f0e6a8'],
	plain: ['#ffffff'],
}

type Item = {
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

const chunkKey = (x: number, z: number) =>
	`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`

/**
 * Draws a `World`: one instanced mesh per model and chunk. Adding or removing
 * a building redraws only the chunk it stands in.
 */
export function createCityView(
	world: World,
	materials: { building: Material; ground: Material; foliage: Material },
	heightAt: (x: number, z: number) => number,
) {
	const root = new Group()
	const greenery: Object3D[] = []

	const instance = (model: Model, items: Item[], material: Material) => {
		const mesh = new InstancedMesh(model.geometry, material, items.length)
		const matrix = new Matrix4()
		const position = new Vector3()
		const turn = new Quaternion()
		const scale = new Vector3()
		const color = new Color()
		for (const [i, item] of items.entries()) {
			mesh.setMatrixAt(
				i,
				matrix.compose(
					position.set(item.x, item.y, item.z),
					turn.setFromAxisAngle(UP, item.angle),
					scale.set(item.w / model.w, item.h, item.d / model.d),
				),
			)
			mesh.setColorAt(i, color.set(item.tint))
		}
		mesh.receiveShadow = true
		return mesh
	}

	const pick = (list: string[], rand: () => number) =>
		list[Math.floor(rand() * list.length)]!

	// Ground never changes, so it is laid once.
	const groundItems = new Map<string, Item[]>()
	const trees = new Map<string, Item[]>()
	const push = (map: Map<string, Item[]>, key: string, item: Item) => {
		const list = map.get(key)
		if (list) list.push(item)
		else map.set(key, [item])
	}
	const rand = random(8)
	const plant = (
		kind: 'willow' | 'tree',
		x: number,
		y: number,
		z: number,
		size: number,
	) => {
		push(trees, `${kind}|${chunkKey(x, z)}`, {
			x,
			y,
			z,
			angle: rand() * 6.3,
			w: size,
			h: size * (0.85 + rand() * 0.3),
			d: size,
			tint: pick(TINTS.tree, rand),
		})
	}
	for (const ground of world.ground) {
		const { kind, x, z, w, d, angle, top } = ground
		const tints =
			kind === 'chinampa' || kind === 'lot' ? TINTS[kind] : TINTS.plain
		push(groundItems, `${kind}|${chunkKey(x, z)}`, {
			x,
			// Overlapping pieces of one road would flicker at equal heights.
			y: top + (ground.id % 7) * 0.004,
			z,
			angle,
			w,
			h: 1,
			d,
			tint: pick(tints, rand),
		})
		if (kind === 'chinampa') {
			for (let t = 6 + rand() * 9; t < w; t += 7 + rand() * 13)
				plant('willow', x - w / 2 + t, top, z + d * 0.44, 0.7 + rand() * 0.5)
		} else if (kind === 'lot' && w > 12)
			for (let i = 0; i < 5; i++) {
				const tx = x + (rand() - 0.5) * (w - 4)
				const tz = z + (rand() - 0.5) * (d - 4)
				const crown = { x: tx, z: tz, w: 4, d: 4, angle: 0 }
				if (!world.near(tx, tz, 30).some((b) => overlaps(b, crown)))
					plant('tree', tx, top, tz, 0.6 + rand() * 0.5)
			}
	}
	for (const [key, items] of groundItems) {
		const kind = key.split('|')[0] as keyof typeof GROUND_MODELS
		const mesh = instance(GROUND_MODELS[kind], items, materials.ground)
		mesh.castShadow = kind !== 'chinampa'
		root.add(mesh)
	}

	const chunks = new Map<string, Group>()
	const drawChunk = (key: string, buildings: Building[]) => {
		const old = chunks.get(key)
		if (old) {
			for (const child of old.children) (child as InstancedMesh).dispose()
			root.remove(old)
		}
		const group = new Group()
		chunks.set(key, group)
		root.add(group)
		const byKind = new Map<string, Item[]>()
		for (const building of buildings) {
			if (building.kind === 'landmark') continue
			const tint = random(building.id)
			push(byKind, building.kind, {
				...building,
				y:
					building.district === 'mainland'
						? heightAt(building.x, building.z)
						: building.base,
				h: 0.92 + tint() * 0.2,
				tint: building.kind === 'temple' ? '#ffffff' : pick(TINTS.house, tint),
				building: building.id,
			})
		}
		for (const [kind, items] of byKind) {
			const mesh = instance(
				BUILDING_MODELS[kind as keyof typeof BUILDING_MODELS],
				items,
				materials.building,
			)
			mesh.castShadow = true
			mesh.userData['buildings'] = items.map((item) => item.building)
			group.add(mesh)
		}
	}
	const buildingsIn = (key?: string) => {
		const found = new Map<string, Building[]>()
		for (const building of world.buildings.values()) {
			const at = chunkKey(building.x, building.z)
			if (key && at !== key) continue
			const list = found.get(at)
			if (list) list.push(building)
			else found.set(at, [building])
		}
		return found
	}
	for (const [key, buildings] of buildingsIn()) drawChunk(key, buildings)

	const dirty = new Set<string>()
	const stop = world.onChange(({ building }) => {
		dirty.add(chunkKey(building.x, building.z))
	})

	const landmarkMeshes: Mesh[] = []
	for (const building of world.buildings.values()) {
		const mark = LANDMARKS.find((item) => item.id === building.landmark)
		if (!mark) continue
		const mesh = new Mesh(landmarkGeometry(mark), materials.building)
		mesh.position.set(building.x, building.base, building.z)
		mesh.castShadow = true
		mesh.receiveShadow = true
		mesh.userData['building'] = building.id
		landmarkMeshes.push(mesh)
		root.add(mesh)
		if (mark.id === 'totocalli' || mark.id === 'moctezuma')
			for (let i = 0; i < 26; i++) {
				const side = i % 2 ? 1 : -1
				const along = (Math.floor(i / 2) / 12 - 0.5) * (mark.w - 16)
				plant(
					'tree',
					mark.x + along,
					TOP.plaza,
					mark.z + side * (mark.id === 'totocalli' ? 5 : mark.d * 0.13),
					0.7 + rand() * 0.4,
				)
			}
	}
	for (const [key, items] of trees) {
		const mesh = instance(
			key.startsWith('willow') ? WILLOW : TREE,
			items,
			materials.foliage,
		)
		mesh.castShadow = true
		greenery.push(mesh)
		root.add(mesh)
	}
	const lines = new Mesh(linesGeometry(), materials.building)
	lines.castShadow = true
	lines.receiveShadow = true
	root.add(lines)

	return {
		root,
		greenery,
		pickable: () => [
			...landmarkMeshes,
			...[...chunks.values()].flatMap((group) => group.children),
		],
		/** Redraws changed chunks; true when anything changed. */
		refresh() {
			if (!dirty.size) return false
			for (const key of dirty) drawChunk(key, buildingsIn(key).get(key) ?? [])
			dirty.clear()
			return true
		},
		dispose() {
			stop()
			root.traverse((object) => {
				if (object instanceof InstancedMesh) object.dispose()
				else if (object instanceof Mesh) object.geometry.dispose()
			})
		},
	}
}
