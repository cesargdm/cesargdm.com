import { Group, Mesh } from 'three'
import type { Camera, Frustum, Material, Vector3 } from 'three'

import { breathe } from '../breathe'
import { random } from '../city'
import { LANDMARKS } from '../data'
import type { Building, Ground, GroundKind, World } from '../world'

import { SMALL } from './device'
import type { createFires, Fire } from './fires'
import { HOUSE_MODELS } from './houses'
import { LANDMARK_MODELS } from './landmarks'
import { drawWorks, linesGeometry } from './lines'
import { Mesher } from './mesher'
import type { Placement, Point, Tree } from './mesher'
import {
	CROPS,
	GROUND_MODELS,
	model,
	REEDS,
	TREE,
	WEEDS,
	WILLOW,
	matchShades,
} from './models'
import type { Model } from './models'
import { createPool } from './pool'
import type { Item } from './pool'
import { roofOver } from './roofs'
import { drawSite, isSite } from './sites'
import type { Site } from './sites'
import { createStatues } from './statues'

const CHUNK = 450
/** Metres from a chunk at which its plainer models take over. */
const NEAR = SMALL
	? { building: 150, ground: 200, foliage: 80 }
	: { building: 280, ground: 380, foliage: 180 }
const DETAIL = SMALL ? 130 : 260

const TINTS = {
	house: ['#ffffff', '#fbf1e2', '#f3e2cb', '#ecd3b4', '#f7ecdf', '#e6c9a6'],
	lot: ['#ffffff', '#e8e0c8', '#c3cf94', '#d2d59c', '#f2dfc0'],
	chinampa: ['#ffffff', '#f0ead0', '#dde6c4', '#efdcc0', '#cfdcc2', '#e2cdba'],
	tree: ['#ffffff', '#dfe8b8', '#c4dca6', '#f0e6a8'],
	plain: ['#ffffff'],
}

async function drawHouses() {
	const houses = new Map<string, Model>()
	for (const [kind, { w, d, variants, plain }] of Object.entries(HOUSE_MODELS))
		for (const [i, draw] of variants.entries()) {
			const house = model(w, d, draw, plain)
			matchShades(house)
			houses.set(`${kind}|${i}`, house)
			await breathe()
		}
	return houses
}

/** Nothing here moves by itself, so no frame need work out where it is. */
const settle = (mesh: Mesh) => {
	mesh.matrixAutoUpdate = false
	mesh.updateMatrix()
	mesh.updateMatrixWorld()
}

const chunkKey = (x: number, z: number) =>
	`${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`

function push<K>(map: Map<K, Item[]>, key: K, item: Item) {
	const list = map.get(key)
	if (list) list.push(item)
	else map.set(key, [item])
}

/**
 * Draws a `World`: one pool per model, and one mesh of odd pieces per chunk. A
 * change redraws only the chunk it falls in.
 */
export async function createCityView(
	world: World,
	materials: { building: Material; ground: Material; foliage: Material },
	heightAt: (x: number, z: number) => number,
	fires: Pick<ReturnType<typeof createFires>, 'set'>,
	carver?: Worker,
) {
	const root = new Group()
	const statues = createStatues(materials.building, carver)
	root.add(statues.root)
	const houses = await drawHouses()
	const poolsOf = <K>(
		models: Iterable<readonly [K, Model]>,
		material: Material,
		near: number,
	) =>
		new Map(
			[...models].map(([key, item]) => {
				const pool = createPool(item, material, near)
				root.add(...pool.meshes)
				return [key, pool] as const
			}),
		)
	const housePools = poolsOf(houses, materials.building, NEAR.building)
	const groundPools = poolsOf(
		Object.entries(GROUND_MODELS) as [GroundKind, Model][],
		materials.ground,
		NEAR.ground,
	)
	const treePools = poolsOf(
		[TREE, WILLOW, CROPS, WEEDS, REEDS].map((tree) => [tree, tree] as const),
		materials.foliage,
		NEAR.foliage,
	)
	const pools = [housePools, groundPools, treePools].flatMap((map) => [
		...map.values(),
	])

	/** The trees that stand in a building, `spot` being where it stands. */
	const planted = (
		trees: Tree[],
		spot: (at: Point) => readonly [x: number, y: number, z: number],
		scale = 1,
	) => {
		const found = new Map<Model, Item[]>()
		for (const { kind, at, h } of trees) {
			const [tree, tall] = kind === 'broad' ? [TREE, 6.4] : [WILLOW, 10.2]
			const [x, y, z] = spot(at)
			const size = (h * scale) / tall
			const angle = (x * 7.3 + z * 3.1) % 6.3
			const item = { x, y, z, angle, w: size, h: size, d: size }
			push(found, tree, { ...item, tint: '#ffffff' })
		}
		return found
	}
	const plantAll = (key: string, trees?: Map<Model, Item[]>) => {
		for (const [tree, pool] of treePools) pool.set(key, trees?.get(tree))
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
			const plant = (
				tree: Model,
				tx: number,
				tz: number,
				size: number,
				sunk = 0,
			) => {
				push(trees, tree, {
					x: tx,
					y: top + sunk,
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
				y: top + (id % 7) * 0.012,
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
				const lengths = Math.floor(w / CROPS.w)
				for (let i = 0; i < lengths; i++)
					push(trees, CROPS, {
						x: x + ((i + 0.5) / lengths - 0.5) * w,
						y: top,
						z,
						angle: rand() < 0.5 ? 0 : Math.PI,
						w: CROPS.w,
						h: 0.8 + rand() * 0.35,
						d: d * 0.95,
						tint: pick(TINTS.tree, rand),
					})
				for (let t = 6 + rand() * 9; t < w; t += 7 + rand() * 13)
					plant(WILLOW, x - w / 2 + t, z + d * 0.44, 0.7 + rand() * 0.5)
			} else if (kind === 'lot' && w > 12) {
				// Reeds where the bank meets a canal.
				for (const side of [-1, 1])
					for (const [length, across, turned] of [
						[w, d, false],
						[d, w, true],
					] as const)
						for (let t = 2 + rand() * 6; t < length; t += 3 + rand() * 9) {
							const edge = side * (across / 2)
							const at = (out: number) =>
								turned
									? ([x + edge + side * out, z - d / 2 + t] as const)
									: ([x - w / 2 + t, z + edge + side * out] as const)
							if (!world.groundAt(...at(1.5)) && world.groundAt(...at(-0.5)))
								plant(REEDS, ...at(0.1), 0.7 + rand() * 0.6, -1)
						}
				for (let i = 0; i < (w * d) / (w > 300 ? 420 : 55); i++) {
					const tx = x + (rand() - 0.5) * (w - 4)
					const tz = z + (rand() - 0.5) * (d - 4)
					if (
						world.groundAt(tx, tz)?.top === top &&
						world.isClear({ x: tx, z: tz, w: 4, d: 4, angle: 0 })
					)
						plant(rand() < 0.4 ? TREE : WEEDS, tx, tz, 0.6 + rand() * 0.5)
				}
			}
		}
		return { ground, trees }
	}

	const chunks = new Map<string, Group>()
	const drawChunk = (key: string, { ground, buildings }: Chunk) => {
		const group = chunks.get(key) ?? new Group()
		for (const mesh of [...group.children] as Mesh[]) {
			mesh.geometry.dispose()
			group.remove(mesh)
		}
		chunks.set(key, group)
		root.add(group)

		const land = groundIn(ground)
		for (const [kind, pool] of groundPools) pool.set(key, land.ground.get(kind))
		plantAll(key, land.trees)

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
			settle(mesh)
			group.add(mesh)
		}
		drawBuildings(key, buildings)
	}
	const floorOf = ({ district, x, z, base }: Building) =>
		district === 'mainland' ? heightAt(x, z) : base
	const sites = new Map<number, Site>()
	const raiseSite = (building: Building) => {
		const { id } = building
		const drawn = sites.get(id)
		const going = world.buildings.has(id) && isSite(building)
		const next = going
			? drawSite(
					building,
					floorOf(building),
					0.92 + random(id)() * 0.2,
					materials.building,
					drawn,
				)
			: undefined
		if (next === drawn) return false
		for (const mesh of drawn?.meshes ?? []) {
			mesh.geometry.dispose()
			root.remove(mesh)
		}
		sites.delete(id)
		if (!next) return true
		sites.set(id, next)
		for (const mesh of next.meshes) {
			settle(mesh)
			root.add(mesh)
		}
		return true
	}
	const drawBuildings = (key: string, buildings: Building[]) => {
		const byKind = new Map<string, Item[]>()
		for (const building of buildings) {
			if (building.kind === 'landmark' || isSite(building)) continue
			const tint = random(building.id)
			const { variants } = HOUSE_MODELS[building.kind]
			push(byKind, `${building.kind}|${building.id % variants.length}`, {
				...building,
				y: floorOf(building),
				h: (0.92 + tint() * 0.2) * Math.max(0.12, building.built ?? 1),
				tint: building.kind === 'temple' ? '#ffffff' : pick(TINTS.house, tint),
				building: building.id,
			})
		}
		const lit: Fire[] = []
		const trees = new Map<Model, Item[]>()
		for (const [kind, pool] of housePools) {
			const items = byKind.get(kind)
			pool.set(key, items)
			const model = houses.get(kind)!
			for (const item of items ?? []) {
				// Nobody cooks in a house still going up.
				if ((world.buildings.get(item.building!)?.built ?? 1) < 1) continue
				const cos = Math.cos(item.angle)
				const sin = Math.sin(item.angle)
				const spot = (at: Point) => {
					const x = (at[0] * item.w) / model.w
					const z = (at[2] * item.d) / model.d
					return [
						item.x + x * cos + z * sin,
						item.y + at[1] * item.h,
						item.z - x * sin + z * cos,
					] as const
				}
				for (const { at, ...fire } of model.fires)
					lit.push({ ...fire, at: spot(at) })
				for (const [tree, found] of planted(model.trees, spot))
					for (const one of found) push(trees, tree, one)
			}
		}
		plantAll(`${key} yards`, trees)
		fires.set(key, lit)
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
		{
			body: Mesh
			detail: Mesh
			reach: number
			pieces: Placement[]
			fires: Fire[]
			trees: Tree[]
		}
	>()
	const drawLandmark = (building: Building) => {
		const mark = LANDMARKS.find((item) => item.id === building.landmark)
		const drawn = landmarks.get(building.id)
		if (!mark) return
		// An old temple stays in sight until the new one closes over it.
		const { built, size = 1, core } = building
		const scale = built === undefined ? size : core
		if (!world.buildings.has(building.id) || scale === undefined) {
			if (!drawn) return
			for (const mesh of [drawn.body, drawn.detail]) {
				mesh.geometry.dispose()
				root.remove(mesh)
			}
			landmarks.delete(building.id)
			statues.set(building.id, [], { x: 0, y: 0, z: 0, scale: 1 })
			fires.set(building.id, [])
			plantAll(`landmark ${building.id}`)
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
			shown = {
				body,
				detail,
				reach: Math.max(mark.w, mark.d) / 2,
				pieces: mesher.pieces,
				fires: mesher.fires,
				trees: mesher.trees,
			}
			landmarks.set(building.id, shown)
		}
		for (const mesh of [shown.body, shown.detail]) {
			mesh.scale.setScalar(scale)
			settle(mesh)
		}
		const { x, base: y, z } = building
		statues.set(building.id, shown.pieces, { x, y, z, scale })
		const spot = (at: Point) =>
			[x + at[0] * scale, y + at[1] * scale, z + at[2] * scale] as const
		fires.set(
			building.id,
			shown.fires.map(({ at, size: tall, kind }) => ({
				at: spot(at),
				size: tall * scale,
				kind,
			})),
		)
		plantAll(`landmark ${building.id}`, planted(shown.trees, spot, scale))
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
		settle(lines)
		root.add(lines)
	}

	for (const [key, chunk] of chunksOf()) {
		drawChunk(key, chunk)
		await breathe()
	}
	for (const building of world.buildings.values()) {
		if (raiseSite(building)) await breathe()
		if (!building.landmark) continue
		drawLandmark(building)
		await breathe()
	}
	drawLines()

	const dirty = new Set<string>()
	/** Chunks where only how far a building has come changed. */
	const growing = new Set<string>()
	const dirtyLandmarks = new Set<Building>()
	const dirtySites = new Set<Building>()
	let dirtyLines = false
	const stop = world.onChange((change) => {
		if (change.type === 'way') return
		if (change.type === 'feature') dirtyLines = true
		else if (change.type === 'ground')
			dirty.add(chunkKey(change.ground.x, change.ground.z))
		else if (sites.has(change.building.id) && isSite(change.building))
			dirtySites.add(change.building)
		else if (change.building.landmark) {
			dirtySites.add(change.building)
			dirtyLandmarks.add(change.building)
			// Trees make way for it.
			const { x, z } = change.building
			const floor = change.type === 'add' && world.groundAt(x, z)
			if (floor) dirty.add(chunkKey(floor.x, floor.z))
		} else {
			dirtySites.add(change.building)
			;(change.type === 'change' ? growing : dirty).add(
				chunkKey(change.building.x, change.building.z),
			)
		}
	})

	return {
		root,
		foliage: [...treePools.values()].flatMap(({ meshes }) => meshes),
		/** Height of whatever is built at a spot. */
		roofAt(x: number, z: number) {
			const building = world.buildingAt(x, z)
			if (!building) return -Infinity
			const cos = Math.cos(building.angle)
			const sin = Math.sin(building.angle)
			const [dx, dz] = [x - building.x, z - building.z]
			const [u, w] = [dx * cos - dz * sin, dx * sin + dz * cos]
			const mark = landmarks.get(building.id)
			if (mark) {
				const { x: scale } = mark.body.scale
				return (
					building.base +
					roofOver(mark.body.geometry, u / scale, w / scale) * scale
				)
			}
			if (building.kind === 'landmark') return -Infinity
			const { variants } = HOUSE_MODELS[building.kind]
			const model = houses.get(
				`${building.kind}|${building.id % variants.length}`,
			)!
			return (
				floorOf(building) +
				roofOver(
					model.geometry,
					(u * model.w) / building.w,
					(w * model.d) / building.d,
				)
			)
		},
		modelOf: (kind: string) => houses.get(`${kind}|0`)!,
		pickable: () => [
			...[...sites.values()].flatMap(({ meshes }) => meshes),
			...[...landmarks.values()].map(({ body }) => body),
			...[...housePools.values()].flatMap(({ meshes }) =>
				meshes.filter((mesh) => mesh.count),
			),
		],
		/**
		 * Picks what is drawn, and how finely. `light` is what the shadow map
		 * covers, when it is about to be drawn.
		 */
		update(camera: Camera, view: Frustum, light?: Frustum) {
			for (const pool of pools) pool.update(camera.position, view, light)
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
		refresh(eye: Vector3, bound?: Vector3) {
			let raised = statues.update(eye, bound)
			for (const building of dirtySites) {
				dirtySites.delete(building)
				// One redrawn a frame is as many as nobody notices.
				if (raiseSite(building)) {
					raised = true
					break
				}
			}
			if (!dirty.size && !growing.size && !dirtyLandmarks.size && !dirtyLines)
				return raised
			for (const key of dirty) growing.delete(key)
			if (dirty.size)
				for (const [key, chunk] of chunksOf(dirty)) drawChunk(key, chunk)
			if (growing.size)
				for (const [key, { buildings }] of chunksOf(growing))
					drawBuildings(key, buildings)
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
			for (const pool of pools) pool.dispose()
			statues.dispose()
			root.traverse((object) => {
				if (object instanceof Mesh) object.geometry.dispose()
			})
		},
	}
}
