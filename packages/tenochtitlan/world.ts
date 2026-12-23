import type { Vec2 } from './geo'

/**
 * The state a game would act on: ground, buildings and a network to move on.
 * Nothing here knows about three.js or the DOM, so it can run in a worker, on
 * a server or in a test.
 */
export type Rect = {
	x: number
	z: number
	/** Size along the rectangle's own x and z axes, metres. */
	w: number
	d: number
	/** Counter-clockwise turn seen from above, radians. */
	angle: number
}

export type GroundKind =
	| 'street'
	| 'causeway'
	| 'bridge'
	| 'dike'
	| 'lot'
	| 'chinampa'
	| 'plaza'
export type Ground = Rect & {
	id: number
	kind: GroundKind
	top: number
	/** The public work it belongs to, such as one causeway or the dike. */
	work?: string
}

export type BuildingKind =
	| 'hut'
	| 'house'
	| 'compound'
	| 'noble'
	| 'temple'
	| 'farm'
	| 'fishery'
	| 'saltworks'
	| 'granary'
	| 'woodyard'
	| 'stoneyard'
	| 'magueyes'
	| 'weaver'
	| 'potter'
	| 'armoury'
	| 'amantla'
	| 'pochteca'
	| 'tianquiztli'
	| 'fountain'
	| 'temazcal'
	| 'telpochcalli'
	| 'cuicacalli'
	| 'teccalli'
	| 'shipyard'
	| 'garden'
	| 'watchtower'
	| 'ahuehuete'
	| 'brazier'
	| 'statue'
	| 'landmark'
export type District =
	| 'cuepopan'
	| 'atzacoalco'
	| 'moyotlan'
	| 'teopan'
	| 'tlatelolco'
	| 'mainland'
export type Building = Rect & {
	id: number
	kind: BuildingKind
	/** Height of the ground it stands on. */
	base: number
	district: District
	/** Set when `kind` is `landmark`. */
	landmark?: string
	/** Share of the work done while it goes up; absent once finished. */
	built?: number
	/** Share of its full size, for a temple enlarged reign by reign. */
	size?: number
	/** While it is enlarged, the size of the old one inside. */
	core?: number
}

export type TravelMode = 'walk' | 'canoe'
export type PathNode = { id: number; x: number; z: number }
/**
 * A lane is present when that mode can use the way; its value is how far the
 * lane runs from the straight line between the nodes, since many ways are half
 * street and half canal.
 */
export type Lanes = Partial<Record<TravelMode, Vec2>>
export type Edge = { to: number; length: number; lanes: Lanes }

/** Long works no single footprint describes. */
export type Feature = 'precinct' | 'tlatelolco' | 'aqueduct'

export type WorldChange =
	| { type: 'add' | 'remove' | 'change'; building: Building }
	| { type: 'ground'; ground: Ground }
	| { type: 'feature'; feature: Feature }
	| { type: 'way'; from: number; to: number; lanes: Lanes }

const CELL = 64

function corners({ x, z, w, d, angle }: Rect): Vec2[] {
	const c = Math.cos(angle)
	const s = Math.sin(angle)
	return [
		[-w / 2, -d / 2],
		[w / 2, -d / 2],
		[w / 2, d / 2],
		[-w / 2, d / 2],
	].map(([a, b]) => [x + a! * c + b! * s, z - a! * s + b! * c])
}

/** Separating-axis test; rectangles that only touch do not overlap. */
export function overlaps(a: Rect, b: Rect) {
	const reach = (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2
	if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return false
	const ca = corners(a)
	const cb = corners(b)
	for (const angle of [a.angle, b.angle])
		for (const [nx, nz] of [
			[Math.cos(angle), -Math.sin(angle)],
			[Math.sin(angle), Math.cos(angle)],
		] as const) {
			const pa = ca.map(([x, z]) => x * nx + z * nz)
			const pb = cb.map(([x, z]) => x * nx + z * nz)
			const gap = 1e-6
			if (
				Math.max(...pa) <= Math.min(...pb) + gap ||
				Math.max(...pb) <= Math.min(...pa) + gap
			)
				return false
		}
	return true
}

export function contains(rect: Rect, x: number, z: number) {
	const c = Math.cos(rect.angle)
	const s = Math.sin(rect.angle)
	const dx = x - rect.x
	const dz = z - rect.z
	return (
		Math.abs(dx * c - dz * s) <= rect.w / 2 &&
		Math.abs(dx * s + dz * c) <= rect.d / 2
	)
}

class SpatialHash<T extends Rect> {
	private readonly cells = new Map<string, Set<T>>()

	private static *keys(rect: Rect) {
		const points = corners(rect)
		const xs = points.map((p) => p[0])
		const zs = points.map((p) => p[1])
		for (
			let i = Math.floor(Math.min(...xs) / CELL);
			i <= Math.floor(Math.max(...xs) / CELL);
			i++
		)
			for (
				let j = Math.floor(Math.min(...zs) / CELL);
				j <= Math.floor(Math.max(...zs) / CELL);
				j++
			)
				yield `${i},${j}`
	}

	add(item: T) {
		for (const key of SpatialHash.keys(item)) {
			const cell = this.cells.get(key)
			if (cell) cell.add(item)
			else this.cells.set(key, new Set([item]))
		}
	}

	remove(item: T) {
		for (const key of SpatialHash.keys(item)) this.cells.get(key)?.delete(item)
	}

	at(x: number, z: number) {
		return this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`)
	}

	query(rect: Rect) {
		const found = new Set<T>()
		for (const key of SpatialHash.keys(rect))
			for (const item of this.cells.get(key) ?? []) found.add(item)
		return found
	}
}

export class World {
	readonly ground: Ground[] = []
	readonly buildings = new Map<number, Building>()
	readonly nodes: PathNode[] = []
	readonly edges: Edge[][] = []
	readonly features = new Set<Feature>()

	private nextBuilding = 0
	private readonly groundIndex = new SpatialHash<Ground>()
	private readonly buildingIndex = new SpatialHash<Building>()
	private readonly listeners = new Set<(change: WorldChange) => void>()

	addGround(ground: Omit<Ground, 'id'>) {
		const added = { ...ground, id: this.ground.length }
		this.ground.push(added)
		this.groundIndex.add(added)
		this.emit({ type: 'ground', ground: added })
		return added
	}

	addFeature(feature: Feature) {
		this.features.add(feature)
		this.emit({ type: 'feature', feature })
	}

	private emit(change: WorldChange) {
		for (const listener of this.listeners) listener(change)
	}

	/** Changes how far a building has come, and tells whoever draws it. */
	update(
		id: number,
		change: Partial<Pick<Building, 'built' | 'size' | 'core'>>,
	) {
		const building = this.buildings.get(id)
		if (building)
			this.emit({ type: 'change', building: Object.assign(building, change) })
	}

	/** Adds without checking the site; callers with user input want `place`. */
	addBuilding(building: Omit<Building, 'id'>) {
		const added = { ...building, id: this.nextBuilding++ }
		this.buildings.set(added.id, added)
		this.buildingIndex.add(added)
		this.emit({ type: 'add', building: added })
		return added
	}

	/** The highest ground under a point, or undefined over open water. */
	groundAt(x: number, z: number) {
		let best: Ground | undefined
		for (const item of this.groundIndex.at(x, z) ?? [])
			if (contains(item, x, z) && (!best || item.top > best.top)) best = item
		return best
	}

	/** Ground that touches a rectangle, lowest first. */
	groundIn(rect: Rect) {
		return [...this.groundIndex.query(rect)]
			.filter((item) => overlaps(rect, item))
			.sort((a, b) => a.top - b.top)
	}

	buildingsIn(rect: Rect) {
		return [...this.buildingIndex.query(rect)].filter((item) =>
			overlaps(rect, item),
		)
	}

	buildingAt(x: number, z: number) {
		for (const item of this.buildingIndex.at(x, z) ?? [])
			if (contains(item, x, z)) return item
		return undefined
	}

	/** True when no ground has been laid under any part of the rectangle. */
	isWater(rect: Rect) {
		for (const other of this.groundIndex.query(rect))
			if (overlaps(rect, other)) return false
		return true
	}

	/** Buildable: one level of private ground underneath, nothing built on it. */
	canPlace(rect: Rect) {
		const top = this.groundAt(rect.x, rect.z)?.top
		const cos = Math.cos(rect.angle)
		const sin = Math.sin(rect.angle)
		// Finer than the narrowest canal, so no footprint can straddle one.
		const across = Math.ceil(rect.w / 1.5)
		const along = Math.ceil(rect.d / 1.5)
		for (let i = 0; i <= across; i++)
			for (let j = 0; j <= along; j++) {
				const u = (i / across - 0.5) * rect.w
				const v = (j / along - 0.5) * rect.d
				const ground = this.groundAt(
					rect.x + u * cos + v * sin,
					rect.z - u * sin + v * cos,
				)
				if (!ground || ground.top !== top) return false
				if (ground.kind !== 'lot' && ground.kind !== 'chinampa') return false
			}
		return this.isClear(rect)
	}

	/** True when no building stands on any part of the rectangle. */
	isClear(rect: Rect) {
		for (const other of this.buildingIndex.query(rect))
			if (overlaps(rect, other)) return false
		return true
	}

	place(building: Omit<Building, 'id' | 'base'>) {
		if (!this.canPlace(building)) return undefined
		const base = this.groundAt(building.x, building.z)!.top
		return this.addBuilding({ ...building, base })
	}

	remove(id: number) {
		const building = this.buildings.get(id)
		if (!building) return false
		this.buildings.delete(id)
		this.buildingIndex.remove(building)
		this.emit({ type: 'remove', building })
		return true
	}

	/** Buildings whose centre is within `radius`: service areas, adjacency. */
	near(x: number, z: number, radius: number) {
		const box = { x, z, w: radius * 2, d: radius * 2, angle: 0 }
		return [...this.buildingIndex.query(box)].filter(
			(b) => Math.hypot(b.x - x, b.z - z) <= radius,
		)
	}

	onChange(listener: (change: WorldChange) => void) {
		this.listeners.add(listener)
		return () => {
			this.listeners.delete(listener)
		}
	}

	addNode(x: number, z: number) {
		const node = { id: this.nodes.length, x, z }
		this.nodes.push(node)
		this.edges.push([])
		return node.id
	}

	connect(a: number, b: number, lanes: Lanes) {
		const from = this.nodes[a]!
		const to = this.nodes[b]!
		const length = Math.hypot(from.x - to.x, from.z - to.z)
		this.edges[a]!.push({ to: b, length, lanes })
		this.edges[b]!.push({ to: a, length, lanes })
		this.emit({ type: 'way', from: a, to: b, lanes })
	}

	nearestNode(x: number, z: number, mode: TravelMode) {
		let best = -1
		let distance = Infinity
		for (const node of this.nodes) {
			const d = Math.hypot(node.x - x, node.z - z)
			if (d < distance && this.edges[node.id]!.some((e) => e.lanes[mode])) {
				best = node.id
				distance = d
			}
		}
		return best
	}

	/**
	 * Shortest route as node ids, or undefined when the mode cannot get there.
	 * ponytail: array-scan A*, ~1 ms across this city; use a heap if a game
	 * plans hundreds of routes per tick.
	 */
	findPath(from: number, to: number, mode: TravelMode) {
		const goal = this.nodes[to]
		if (!goal || !this.nodes[from]) return undefined
		const cost = new Map([[from, 0]])
		const previous = new Map<number, number>()
		const open = new Set([from])
		const estimate = (id: number) => {
			const node = this.nodes[id]!
			return cost.get(id)! + Math.hypot(node.x - goal.x, node.z - goal.z)
		}
		while (open.size) {
			let current = -1
			let best = Infinity
			for (const id of open) {
				const f = estimate(id)
				if (f < best) {
					best = f
					current = id
				}
			}
			if (current === to) {
				const path = [to]
				while (path[0] !== from) path.unshift(previous.get(path[0]!)!)
				return path
			}
			open.delete(current)
			for (const edge of this.edges[current]!) {
				if (!edge.lanes[mode]) continue
				const next = cost.get(current)! + edge.length
				if (next < (cost.get(edge.to) ?? Infinity)) {
					cost.set(edge.to, next)
					previous.set(edge.to, current)
					open.add(edge.to)
				}
			}
		}
		return undefined
	}
}
