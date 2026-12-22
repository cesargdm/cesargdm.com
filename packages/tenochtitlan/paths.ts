import type { Vec2 } from './geo'
import { contains } from './world'
import type { GroundKind, Rect, World } from './world'

/** Metres across one square of the walking grid. */
const CELL = 1.5
const TILE = 64
/** Squares from a door as far as anyone walks to it, and to one close by. */
const REACH = 160
const CLOSE = 48
/** Metres as the crow flies that a walk may cover, and one to a door close by. */
export const WALK = REACH * CELL * 0.8
export const STROLL = CLOSE * CELL * 0.7

/** How hard each kind of ground is to walk, so people keep to the streets. */
const EFFORT: Record<GroundKind, number> = {
	street: 2,
	causeway: 2,
	bridge: 2,
	dike: 2,
	plaza: 2,
	lot: 3,
	chinampa: 5,
}
/** Metres of ditch between two plots that a person steps across, and its effort. */
const STEP = 1.1
const OVER = 12
/** A straight and a slanted step, in fifths of a square. */
const STRAIGHT = 5
const SLANTED = 7
const FAR = 65_535
const BUCKETS = 128
const NEIGHBOURS = [
	[1, 0, STRAIGHT],
	[-1, 0, STRAIGHT],
	[0, 1, STRAIGHT],
	[0, -1, STRAIGHT],
	[1, 1, SLANTED],
	[1, -1, SLANTED],
	[-1, 1, SLANTED],
	[-1, -1, SLANTED],
] as const

const cellOf = (metres: number) => Math.floor(metres / CELL)
const centreOf = (cell: number) => (cell + 0.5) * CELL

/** Cost of walking to one door from every square round it. */
type Field = {
	/** Squares along each side. */
	side: number
	i0: number
	j0: number
	cost: Uint16Array
	buckets: number[][]
	at: number
	left: number
	used: number
}

/** Routes on foot between doors, worked out a little at a time. */
export function createPaths(world: World) {
	const tiles = new Map<number, Uint8Array>()
	const fields = new Map<string, Field>()
	const pending: Field[] = []
	let clock = 0

	const keyOf = (ti: number, tj: number) => ti * 100_000 + tj
	const tile = (ti: number, tj: number) => {
		const key = keyOf(ti, tj)
		const known = tiles.get(key)
		if (known) return known
		const cells = new Uint8Array(TILE * TILE)
		const size = TILE * CELL
		const box: Rect = {
			x: (ti + 0.5) * size,
			z: (tj + 0.5) * size,
			w: size,
			d: size,
			angle: 0,
		}
		const paint = (rect: Rect, value: number) => {
			const reach = Math.hypot(rect.w, rect.d) / 2
			const low = (centre: number, from: number) =>
				Math.max(0, cellOf(centre - reach) - from * TILE)
			const high = (centre: number, from: number) =>
				Math.min(TILE - 1, cellOf(centre + reach) - from * TILE)
			for (let j = low(rect.z, tj); j <= high(rect.z, tj); j++)
				for (let i = low(rect.x, ti); i <= high(rect.x, ti); i++)
					if (contains(rect, centreOf(ti * TILE + i), centreOf(tj * TILE + j)))
						cells[j * TILE + i] = value
		}
		const near = world.groundIn({
			...box,
			w: size + STEP * 2,
			d: size + STEP * 2,
		})
		for (const ground of near)
			paint({ ...ground, w: ground.w + STEP * 2, d: ground.d + STEP * 2 }, OVER)
		for (const ground of near) paint(ground, EFFORT[ground.kind])
		for (const building of world.buildingsIn(box)) paint(building, 0)
		tiles.set(key, cells)
		return cells
	}
	let lastKey = Number.NaN
	let lastTile: Uint8Array = new Uint8Array()
	/** Nought where no one can walk. */
	const effort = (i: number, j: number) => {
		const ti = Math.floor(i / TILE)
		const tj = Math.floor(j / TILE)
		const key = keyOf(ti, tj)
		if (key !== lastKey) {
			lastKey = key
			lastTile = tile(ti, tj)
		}
		return lastTile[(j - tj * TILE) * TILE + i - ti * TILE]!
	}

	/** The nearest square to a point that can be walked. */
	const footing = (x: number, z: number): Vec2 | undefined => {
		const ci = cellOf(x)
		const cj = cellOf(z)
		for (let ring = 0; ring < 5; ring++) {
			let best: Vec2 | undefined
			let gap = Infinity
			for (let j = cj - ring; j <= cj + ring; j++)
				for (let i = ci - ring; i <= ci + ring; i++) {
					if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue
					if (!effort(i, j)) continue
					const away = Math.hypot(centreOf(i) - x, centreOf(j) - z)
					if (away < gap) {
						gap = away
						best = [i, j]
					}
				}
			if (best) return best
		}
		return undefined
	}

	const spread = (field: Field, squares: number) => {
		const { i0, j0, cost, buckets, side } = field
		let budget = squares
		while (field.left && budget > 0) {
			const bucket = buckets[field.at % BUCKETS]!
			const here = bucket.pop()
			if (here === undefined) {
				field.at++
				continue
			}
			field.left--
			budget--
			if (cost[here] !== field.at) continue
			const i = here % side
			const j = (here - i) / side
			for (const [di, dj, step] of NEIGHBOURS) {
				const ni = i + di
				const nj = j + dj
				if (ni < 0 || nj < 0 || ni >= side || nj >= side) continue
				const heavy = effort(i0 + ni, j0 + nj)
				if (!heavy) continue
				// No slipping between two corners that touch.
				if (
					step === SLANTED &&
					!(effort(i0 + ni, j0 + j) && effort(i0 + i, j0 + nj))
				)
					continue
				const next = field.at + heavy * step
				const there = nj * side + ni
				if (next >= cost[there]!) continue
				cost[there] = next
				buckets[next % BUCKETS]!.push(there)
				field.left++
			}
		}
	}

	/** Undefined while it is still being worked out; null where none leads. */
	const fieldOf = (door: Vec2, close: boolean) => {
		const goal = footing(...door)
		if (!goal) return null
		const reach = close ? CLOSE : REACH
		const side = reach * 2 + 1
		const key = `${goal.join(',')},${side}`
		let field = fields.get(key)
		if (!field) {
			field = {
				side,
				i0: goal[0] - reach,
				j0: goal[1] - reach,
				cost: new Uint16Array(side * side).fill(FAR),
				buckets: Array.from({ length: BUCKETS }, () => []),
				at: 0,
				left: 1,
				used: 0,
			}
			const middle = reach * side + reach
			field.cost[middle] = 0
			field.buckets[0]!.push(middle)
			fields.set(key, field)
			pending.push(field)
		}
		field.used = ++clock
		return field.left ? undefined : field
	}
	const costAt = ({ i0, j0, cost, side }: Field, i: number, j: number) => {
		const u = i - i0
		const v = j - j0
		return u < 0 || v < 0 || u >= side || v >= side ? FAR : cost[v * side + u]!
	}

	/** True when the straight way is as easy all along as at its start. */
	const open = (a: Vec2, b: Vec2) => {
		const most = Math.max(effort(...a), effort(...b))
		const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)
		for (let n = 1; n < steps; n++) {
			const x = a[0] + ((b[0] - a[0]) * n) / steps
			const z = a[1] + ((b[1] - a[1]) * n) / steps
			const here = effort(Math.round(x), Math.round(z))
			if (!here || here > most) return false
		}
		return true
	}

	return {
		/** Whether the way to a door is known yet; asking has it worked out. */
		ready: (door: Vec2, close: boolean) => fieldOf(door, close) !== undefined,
		/** Corners of the way from a point to a door that is `ready`, if any leads. */
		route(from: Vec2, door: Vec2, close: boolean): Vec2[] | undefined {
			const field = fieldOf(door, close)
			let here: Vec2 | null | undefined = field && footing(...from)
			if (!field || !here || costAt(field, ...here) === FAR) return undefined
			const cells: Vec2[] = [here]
			for (let cost = costAt(field, ...here); cost > 0 && cost < FAR;) {
				const [i, j] = cells.at(-1)!
				let best = cost
				for (const [di, dj, step] of NEIGHBOURS) {
					const next = costAt(field, i + di, j + dj)
					if (next >= best) continue
					if (step === SLANTED && !(effort(i + di, j) && effort(i, j + dj)))
						continue
					best = next
					here = [i + di, j + dj]
				}
				if (best === cost) break
				cost = best
				cells.push(here)
			}
			const corners = [cells[0]!]
			for (let at = 0; at < cells.length - 1;) {
				let next = at + 1
				// Doubling back is rare, so the first corner hidden ends the search.
				while (next + 1 < cells.length && open(cells[at]!, cells[next + 1]!))
					next++
				corners.push(cells[next]!)
				at = next
			}
			return [
				from,
				...corners
					.slice(1, -1)
					.map(([i, j]): Vec2 => [centreOf(i), centreOf(j)]),
				door,
			]
		},
		/** Works on routes still wanted for about this many milliseconds. */
		work(milliseconds: number) {
			const end = performance.now() + milliseconds
			while (pending.length && performance.now() < end) {
				spread(pending[0]!, 2000)
				if (!pending[0]!.left) pending.shift()!.buckets.length = 0
			}
			if (fields.size > 160)
				for (const [key] of [...fields]
					.filter(([, field]) => !field.left)
					.sort((a, b) => a[1].used - b[1].used)
					.slice(0, 60))
					fields.delete(key)
			return pending.length === 0
		},
		/** Ground or a building changed here. */
		forget({ x, z, w, d }: Rect) {
			const reach = Math.hypot(w, d) / 2 + CELL
			for (
				let ti = cellOf(x - reach);
				ti <= cellOf(x + reach) + TILE;
				ti += TILE
			)
				for (
					let tj = cellOf(z - reach);
					tj <= cellOf(z + reach) + TILE;
					tj += TILE
				)
					tiles.delete(keyOf(Math.floor(ti / TILE), Math.floor(tj / TILE)))
			lastKey = Number.NaN
			for (const [key, field] of fields) {
				const u = cellOf(x) - field.i0
				const v = cellOf(z) - field.j0
				if (u < 0 || v < 0 || u >= field.side || v >= field.side) continue
				fields.delete(key)
				const at = pending.indexOf(field)
				if (at !== -1) pending.splice(at, 1)
			}
		},
	}
}
export type Paths = ReturnType<typeof createPaths>
