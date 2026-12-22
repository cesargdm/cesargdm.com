import {
	Color,
	Group,
	InstancedMesh,
	Matrix4,
	Mesh,
	Quaternion,
	Vector3,
} from 'three'
import type { Camera, Material, Object3D } from 'three'

import { random } from '@/lib/tenochtitlan/city'
import { LANDMARKS } from '@/lib/tenochtitlan/data'
import type {
	Building,
	Ground,
	GroundKind,
	World,
} from '@/lib/tenochtitlan/world'

import { HOUSE_MODELS } from './houses'
import { LANDMARK_MODELS } from './landmarks'
import { drawWorks, linesGeometry } from './lines'
import { Mesher } from './mesher'
import { GROUND_MODELS, model, TREE, WILLOW } from './models'
import type { Model } from './models'

const CHUNK = 450
/** Metres from a chunk at which its plainer models take over. */
const NEAR = { building: 260, ground: 500, foliage: 180 }
const DETAIL = 420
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

const drawHouses = () =>
	Object.entries(HOUSE_MODELS).flatMap(([kind, { w, d, variants, plain }]) =>
		variants.map(
			(draw, i) => [`${kind}|${i}`, model(w, d, draw, plain)] as const,
		),
	)

const chunkKey = (x: number, z: number) =>
	`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`

function push<K>(map: Map<K, Item[]>, key: K, item: Item) {
	const list = map.get(key)
	if (list) list.push(item)
	else map.set(key, [item])
}

/**
 * Draws a `World`: one instanced mesh per model and chunk. A change redraws
 * only the chunk it falls in.
 */
export function createCityView(
	world: World,
	materials: { building: Material; ground: Material; foliage: Material },
	heightAt: (x: number, z: number) => number,
) {
	const root = new Group()
	const houses = new Map<string, Model>(drawHouses())
	const levels = new Map<
		InstancedMesh,
		{ plain: InstancedMesh; near: number }
	>()

	/** Fine and plain meshes on the same instances; `update` shows one. */
	const instance = (
		model: Model,
		items: Item[],
		material: Material,
		near: number,
	) => {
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
		mesh.castShadow = true
		const plain = new InstancedMesh(model.plain, material, 0)
		plain.count = items.length
		plain.instanceMatrix = mesh.instanceMatrix
		plain.instanceColor = mesh.instanceColor
		plain.receiveShadow = true
		plain.castShadow = true
		plain.visible = false
		mesh.computeBoundingSphere()
		plain.boundingSphere = mesh.boundingSphere
		levels.set(mesh, { plain, near })
		return [mesh, plain] as const
	}

	const pick = (list: string[], rand: () => number) =>
		list[Math.floor(rand() * list.length)]!

	type Chunk = { ground: Ground[]; buildings: Building[] }

	const groundIn = (pieces: Ground[]) => {
		const ground = new Map<GroundKind, Item[]>()
		const trees = new Map<Model, Item[]>()
		for (const piece of pieces) {
			const { id, kind, x, z, w, d, angle, top } = piece
			const rand = random(id)
			const plant = (tree: Model, tx: number, tz: number, size: number) => {
				push(trees, tree, {
					x: tx,
					y: top,
					z: tz,
					angle: rand() * 6.3,
					w: size,
					h: size * (0.85 + rand() * 0.3),
					d: size,
					tint: pick(TINTS.tree, rand),
				})
			}
			push(ground, kind, {
				x,
				// Overlapping pieces of one road would flicker at equal heights.
				y: top + (id % 7) * 0.004,
				z,
				angle,
				w,
				h: 1,
				d,
				tint: pick(
					kind === 'chinampa' || kind === 'lot' ? TINTS[kind] : TINTS.plain,
					rand,
				),
			})
			if (kind === 'chinampa') {
				for (let t = 6 + rand() * 9; t < w; t += 7 + rand() * 13)
					plant(WILLOW, x - w / 2 + t, z + d * 0.44, 0.7 + rand() * 0.5)
			} else if (kind === 'lot' && w > 12)
				for (let i = 0; i < (w * d) / (w > 300 ? 420 : 130); i++) {
					const tx = x + (rand() - 0.5) * (w - 4)
					const tz = z + (rand() - 0.5) * (d - 4)
					if (
						world.groundAt(tx, tz)?.top === top &&
						world.isClear({ x: tx, z: tz, w: 4, d: 4, angle: 0 })
					)
						plant(TREE, tx, tz, 0.6 + rand() * 0.5)
				}
		}
		return { ground, trees }
	}

	const chunks = new Map<string, Group>()
	const erase = (group: Group, meshes: Object3D[]) => {
		for (const child of meshes) {
			if (child instanceof InstancedMesh) {
				levels.delete(child)
				child.dispose()
			} else if (child instanceof Mesh) child.geometry.dispose()
			group.remove(child)
		}
	}
	const drawChunk = (key: string, { ground, buildings }: Chunk) => {
		const group = chunks.get(key) ?? new Group()
		erase(group, [...group.children])
		chunks.set(key, group)
		root.add(group)

		const land = groundIn(ground)
		for (const [kind, items] of land.ground)
			group.add(
				...instance(GROUND_MODELS[kind], items, materials.ground, NEAR.ground),
			)
		for (const [tree, items] of land.trees)
			group.add(...instance(tree, items, materials.foliage, NEAR.foliage))

		const mesher = new Mesher()
		drawWorks(mesher, world, ground)
		for (const [geometry, detail] of [
			[mesher.build(), false],
			[mesher.buildDetail(), true],
		] as const) {
			if (!geometry.getAttribute('position').count) continue
			const mesh = new Mesh(geometry, materials.building)
			mesh.castShadow = !detail
			mesh.receiveShadow = true
			geometry.computeBoundingSphere()
			mesh.userData['detail'] = detail
			group.add(mesh)
		}
		drawBuildings(group, buildings)
	}
	const drawBuildings = (group: Group, buildings: Building[]) => {
		const byKind = new Map<string, Item[]>()
		for (const building of buildings) {
			if (building.kind === 'landmark') continue
			const tint = random(building.id)
			const { variants } = HOUSE_MODELS[building.kind]
			push(byKind, `${building.kind}|${building.id % variants.length}`, {
				...building,
				y:
					building.district === 'mainland'
						? heightAt(building.x, building.z)
						: building.base,
				h: (0.92 + tint() * 0.2) * Math.max(0.12, building.built ?? 1),
				tint: building.kind === 'temple' ? '#ffffff' : pick(TINTS.house, tint),
				building: building.id,
			})
		}
		for (const [kind, items] of byKind) {
			const pair = instance(
				houses.get(kind)!,
				items,
				materials.building,
				NEAR.building,
			)
			const ids = items.map((item) => item.building)
			for (const mesh of pair) mesh.userData['buildings'] = ids
			group.add(...pair)
		}
	}
	const chunksOf = (only?: Set<string>) => {
		const found = new Map<string, Chunk>()
		const sort = <T extends { x: number; z: number }>(
			items: Iterable<T>,
			list: (chunk: Chunk) => T[],
		) => {
			for (const item of items) {
				const key = chunkKey(item.x, item.z)
				if (only && !only.has(key)) continue
				let chunk = found.get(key)
				if (!chunk) {
					chunk = { ground: [], buildings: [] }
					found.set(key, chunk)
				}
				list(chunk).push(item)
			}
		}
		sort(world.ground, (chunk) => chunk.ground)
		sort(world.buildings.values(), (chunk) => chunk.buildings)
		return found
	}

	const landmarks = new Map<
		number,
		{ body: Mesh; detail: Mesh; reach: number }
	>()
	const drawLandmark = (building: Building) => {
		const mark = LANDMARKS.find((item) => item.id === building.landmark)
		const drawn = landmarks.get(building.id)
		if (!mark) return
		if (!world.buildings.has(building.id)) {
			if (!drawn) return
			for (const mesh of [drawn.body, drawn.detail]) {
				mesh.geometry.dispose()
				root.remove(mesh)
			}
			landmarks.delete(building.id)
			return
		}
		let shown = drawn
		if (!shown) {
			const mesher = new Mesher()
			LANDMARK_MODELS[mark.id]?.draw(mesher, mark)
			const [body, detail] = [mesher.build(), mesher.buildDetail()].map(
				(geometry) => {
					const mesh = new Mesh(geometry, materials.building)
					mesh.position.set(building.x, building.base, building.z)
					mesh.castShadow = true
					mesh.receiveShadow = true
					mesh.userData['building'] = building.id
					root.add(mesh)
					return mesh
				},
			) as [Mesh, Mesh]
			shown = { body, detail, reach: Math.max(mark.w, mark.d) / 2 }
			landmarks.set(building.id, shown)
		}
		const { size = 1, built = 1 } = building
		for (const mesh of [shown.body, shown.detail])
			mesh.scale.set(size, size * Math.max(0.04, built), size)
	}

	let lines: Mesh | undefined
	const drawLines = () => {
		if (lines) {
			lines.geometry.dispose()
			root.remove(lines)
		}
		lines = new Mesh(linesGeometry(world.features), materials.building)
		lines.castShadow = true
		lines.receiveShadow = true
		root.add(lines)
	}

	for (const [key, chunk] of chunksOf()) drawChunk(key, chunk)
	for (const building of world.buildings.values()) drawLandmark(building)
	drawLines()

	const dirty = new Set<string>()
	/** Chunks where only how far a building has come changed. */
	const growing = new Set<string>()
	const dirtyLandmarks = new Set<Building>()
	let dirtyLines = false
	const stop = world.onChange((change) => {
		if (change.type === 'feature') dirtyLines = true
		else if (change.type === 'ground')
			dirty.add(chunkKey(change.ground.x, change.ground.z))
		else if (change.building.landmark) {
			dirtyLandmarks.add(change.building)
			// Trees make way for it.
			const { x, z } = change.building
			const floor = change.type === 'add' && world.groundAt(x, z)
			if (floor) dirty.add(chunkKey(floor.x, floor.z))
		} else
			(change.type === 'change' ? growing : dirty).add(
				chunkKey(change.building.x, change.building.z),
			)
	})

	return {
		root,
		modelOf: (kind: string) => houses.get(`${kind}|0`)!,
		pickable: () => [
			...[...landmarks.values()].map(({ body }) => body),
			...[...chunks.values()].flatMap((group) =>
				group.children.filter(
					(mesh) => mesh.visible && mesh.userData['buildings'],
				),
			),
		],
		/** Swaps far chunks to plainer models. */
		update(camera: Camera) {
			for (const [mesh, { plain, near }] of levels) {
				const { center, radius } = mesh.boundingSphere!
				mesh.visible = center.distanceTo(camera.position) - radius < near
				plain.visible = !mesh.visible
			}
			for (const { detail, reach } of landmarks.values())
				detail.visible =
					detail.position.distanceTo(camera.position) - reach < DETAIL
			for (const group of chunks.values())
				for (const mesh of group.children)
					if (mesh.userData['detail']) {
						const { center, radius } = (mesh as Mesh).geometry.boundingSphere!
						mesh.visible =
							center.distanceTo(camera.position) - radius < NEAR.building
					}
		},
		/** Redraws changed chunks; true when anything changed. */
		refresh() {
			if (!dirty.size && !growing.size && !dirtyLandmarks.size && !dirtyLines)
				return false
			for (const key of dirty) growing.delete(key)
			if (dirty.size)
				for (const [key, chunk] of chunksOf(dirty)) drawChunk(key, chunk)
			if (growing.size)
				for (const [key, { buildings }] of chunksOf(growing)) {
					const group = chunks.get(key)!
					erase(
						group,
						group.children.filter((mesh) => mesh.userData['buildings']),
					)
					drawBuildings(group, buildings)
				}
			growing.clear()
			for (const building of dirtyLandmarks) drawLandmark(building)
			if (dirtyLines) drawLines()
			dirty.clear()
			dirtyLandmarks.clear()
			dirtyLines = false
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
