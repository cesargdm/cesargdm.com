import type { Block, Box, City } from '@city/city'
import { TOP, toRect, touches } from '@city/city'
import { overlaps, World } from '@city/world'

/** Two long house sites, or a house site with raised fields on both sides. */
export type Use = 'lots' | 'fields'

/** Width of the house site between raised fields. */
export const FIELD_LOT = 34

/** Places of the walled compounds in `City.blocks`. */
export const COMPOUND = {
	precinct: 0,
	tlatelolco: 1,
	plaza: 2,
	moctezuma: 3,
	axayacatl: 4,
	totocalli: 5,
	market: 6,
} as const

/** Causeways one work lays. */
const LAYS: Record<string, string[]> = {
	tlacopan: ['tlacopan'],
	iztapalapa: ['iztapalapa', 'mexicaltzingo'],
	tepeyac: ['tepeyac', 'tenayuca'],
	dike: ['dike'],
}

const grow = (box: Box, by: number): Box => ({
	x0: box.x0 - by,
	z0: box.z0 - by,
	x1: box.x1 + by,
	z1: box.z1 + by,
})
const boxOf = ({
	x,
	z,
	w,
	d,
}: {
	x: number
	z: number
	w: number
	d: number
}) => ({
	x0: x - w / 2,
	z0: z - d / 2,
	x1: x + w / 2,
	z1: z + d / 2,
})

/**
 * The lake as the founders found it, with the finished city as its plan.
 * Claiming a block lays its ground and the streets round it.
 */
export class Land {
	readonly world = new World()
	readonly claimed = new Map<number, Use | 'plaza'>()
	private readonly laid = new Set<number>()
	private readonly joined = new Set<string>()
	private readonly roads: Set<string>
	private readonly barred: boolean[]

	constructor(readonly plan: City) {
		const { world: whole, blocks, roads } = plan
		for (const { x, z } of whole.nodes) this.world.addNode(x, z)
		for (const [from, edges] of whole.edges.entries())
			for (const { to, lanes } of edges)
				if (from < to && lanes.canoe)
					this.world.connect(from, to, { canoe: lanes.canoe })
		for (const building of whole.buildings.values())
			if (building.district === 'mainland' && !building.landmark)
				this.world.addBuilding(building)
		this.roads = new Set(
			Object.values(roads)
				.flat()
				.flatMap(([a, b]) => [`${a}-${b}`, `${b}-${a}`]),
		)
		const works = whole.ground.filter((piece) => piece.work)
		this.barred = blocks.map(
			(block) =>
				!block.reserved &&
				works.some((piece) => overlaps(piece, toRect(block))),
		)
		this.claim(COMPOUND.precinct)
	}

	blockAt(x: number, z: number) {
		return this.plan.blocks.findIndex(
			(block) => x > block.x0 && x < block.x1 && z > block.z0 && z < block.z1,
		)
	}

	/** Free, dry-able and next to land the city already holds. */
	canClaim(index: number, tlatelolco: boolean) {
		const block = this.plan.blocks[index]
		if (!block || block.reserved || this.barred[index]) return false
		if (this.claimed.has(index)) return false
		if (block.district === 'tlatelolco' && !tlatelolco) return false
		const reach = grow(block, 24)
		return [...this.claimed.keys()].some((id) =>
			touches(reach, this.plan.blocks[id]!),
		)
	}

	claim(index: number, use: Use = 'lots') {
		const block = this.plan.blocks[index]!
		if (this.claimed.has(index)) return
		this.claimed.set(index, block.reserved ? 'plaza' : use)
		// The founders' shrine stood on bare ground; `pave` comes later.
		if (index === COMPOUND.precinct)
			this.world.addGround({ ...this.plan.world.ground[index]!, kind: 'lot' })
		else if (block.reserved) this.lay(index)
		else if (use === 'lots') this.layLots(block)
		else this.layFields(block)
		const reach = grow(block, 16)
		for (const piece of this.plan.world.ground)
			if (
				(piece.kind === 'street' || piece.kind === 'bridge') &&
				!piece.work &&
				touches(boxOf(piece), reach)
			)
				this.lay(piece.id)
		for (const [a, edges] of this.plan.world.edges.entries())
			for (const { to } of edges) if (a < to) this.joinIfTouching(a, to, reach)
	}

	/** Lays the stone floor of the sacred precinct over the founders' ground. */
	pave() {
		const floor = this.plan.world.ground[COMPOUND.precinct]!
		this.world.addGround({ ...floor, top: floor.top + 0.05 })
	}

	/** Finishes a causeway or the dike, and the street that leads to it. */
	layWork(id: string) {
		const works = LAYS[id] ?? []
		for (const piece of this.plan.world.ground)
			if (piece.work && works.includes(piece.work)) this.lay(piece.id)
		for (const work of works) {
			const stretches = this.plan.roads[work]
			if (!stretches) continue
			for (const [a, b] of stretches) this.join(a, b)
			this.layStreet(stretches[0]![0])
		}
	}

	/** Lays the shortest planned street from the precinct to a crossing. */
	layStreet(to: number) {
		const { world: whole } = this.plan
		const path = whole.findPath(whole.nearestNode(-264, 12, 'walk'), to, 'walk')
		for (let i = 1; i < (path?.length ?? 0); i++) {
			const [a, b] = [path![i - 1]!, path![i]!]
			const [from, end] = [whole.nodes[a]!, whole.nodes[b]!]
			const box = grow(
				{
					x0: Math.min(from.x, end.x),
					z0: Math.min(from.z, end.z),
					x1: Math.max(from.x, end.x),
					z1: Math.max(from.z, end.z),
				},
				1,
			)
			for (const piece of whole.ground)
				if (piece.kind !== 'lot' && !piece.work && touches(boxOf(piece), box))
					if (piece.kind === 'street' || piece.kind === 'bridge')
						this.lay(piece.id)
			this.join(a, b)
		}
	}

	private lay(id: number) {
		if (this.laid.has(id)) return
		this.laid.add(id)
		this.world.addGround(this.plan.world.ground[id]!)
	}

	private joinIfTouching(a: number, b: number, box: Box) {
		if (this.roads.has(`${a}-${b}`)) return
		const [from, to] = [this.plan.world.nodes[a]!, this.plan.world.nodes[b]!]
		// The middle of a street decides, or crossings would join half streets.
		const [x, z] = [(from.x + to.x) / 2, (from.z + to.z) / 2]
		if (x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1) this.join(a, b)
	}

	private join(a: number, b: number) {
		const key = `${Math.min(a, b)}-${Math.max(a, b)}`
		const walk = this.plan.world.edges[a]?.find((edge) => edge.to === b)?.lanes
			.walk
		if (!walk || this.joined.has(key)) return
		this.joined.add(key)
		this.world.connect(a, b, { walk })
	}

	private strip(kind: 'lot' | 'chinampa', box: Box) {
		this.world.addGround({ ...toRect(box), kind, top: TOP[kind] })
	}

	private layLots(block: Block) {
		const middle = (block.z0 + block.z1) / 2
		this.strip('lot', { ...block, z1: middle - 0.8 })
		this.strip('lot', { ...block, z0: middle + 0.8 })
	}

	private layFields(block: Block) {
		const middle = (block.x0 + block.x1) / 2
		const site = {
			...block,
			x0: middle - FIELD_LOT / 2,
			x1: middle + FIELD_LOT / 2,
		}
		this.strip('lot', site)
		const count = Math.round((block.z1 - block.z0) / 9.5)
		const pitch = (block.z1 - block.z0) / count
		for (let i = 0; i < count; i++) {
			const z0 = block.z0 + i * pitch
			const z1 = z0 + pitch - 2
			this.strip('chinampa', { x0: block.x0, x1: site.x0 - 2, z0, z1 })
			this.strip('chinampa', { x0: site.x1 + 2, x1: block.x1, z0, z1 })
		}
	}
}
