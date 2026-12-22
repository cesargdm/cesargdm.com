/* oxlint-disable no-bitwise -- figure kinds are bit flags */
import { breathe } from './breathe'
import { PRECINCT, random, TLATELOLCO_PRECINCT } from './city'
import type { Vec2 } from './geo'
import type { Building, TravelMode, World } from './world'

/** Bits, so one figure model can carry the parts of every kind. */
export const KIND = {
	commoner: 1,
	noble: 2,
	woman: 4,
	porter: 8,
	priest: 16,
	warrior: 32,
	seller: 64,
	cargo: 128,
	ferry: 256,
	jar: 512,
	staff: 1024,
	stick: 2048,
	elder: 4096,
	metate: 8192,
	loom: 16384,
	child: 1 << 15,
	/** Unmarried, her hair loose. */
	maiden: 1 << 16,
	/** Has taken a captive: topknot and sandals. */
	captor: 1 << 17,
	/** Dressed and armed for war. */
	armed: 1 << 18,
	broom: 1 << 19,
	/** Head shaved but for the nape. */
	youth: 1 << 20,
} as const

/** Shares of each kind of person; they need not add up to 1. */
export type Mix = Partial<
	Record<
		'commoner' | 'noble' | 'woman' | 'porter' | 'priest' | 'warrior',
		number
	>
>

/** A clear, level rectangle inside a building where people gather. */
export type Zone = {
	/** Centre and size in the building's own axes, metres. */
	x: number
	z: number
	w: number
	d: number
	/** Floor above the building's base. */
	y?: number
	people: number
	mix: Mix
	/** Share who stand still. */
	still?: number
	/** Way those standing look, radians counter-clockwise from the x axis. */
	facing?: number
	/** They sit behind goods laid on a mat. */
	selling?: boolean
}

const STREET: Mix = {
	commoner: 42,
	woman: 37,
	porter: 16,
	noble: 4,
	warrior: 1,
}
const ROAD: Mix = { porter: 50, commoner: 30, woman: 17, noble: 1, warrior: 2 }
const SACRED: Mix = {
	priest: 50,
	noble: 23,
	warrior: 11,
	commoner: 6,
	woman: 10,
}
const SQUARE: Mix = {
	noble: 22,
	commoner: 35,
	woman: 25,
	warrior: 10,
	priest: 8,
}
const HOME: Mix = { woman: 60, commoner: 40 }
const BUILDERS: Mix = { porter: 60, commoner: 40 }

/** Where the masons of an unfinished building work: before its front. */
export function yardOf({ kind, w, d }: Building): Zone {
	const crew = { people: 5, mix: BUILDERS }
	return kind === 'temple' || kind === 'landmark'
		? { x: -w / 2 - 2.2, z: d * 0.32, w: 3, d: d * 0.32, ...crew }
		: { x: 0, z: -d / 2 - 2.2, w: w * 0.9, d: 1.6, ...crew }
}
const FIELD: Mix = { commoner: 65, woman: 35 }

/**
 * Someone, or a canoe, going back and forth between two points. Where they are
 * follows from the clock alone, so a renderer can move everyone on the GPU.
 */
export type Walker = {
	from: Vec2
	to: Vec2
	/** Height of the ground at each end. */
	lift: readonly [number, number]
	/** Metres a second; 0 stays at `from`, facing `to`. */
	speed: number
	/** 0 to 1, how far round the trip they start. */
	phase: number
	/** Bits of `KIND`. */
	kind: number
	/** Gives way to the citizens whose lives are followed close to the camera. */
	local: boolean
}

/** Longest stretch one walker covers, which bounds how far they stray. */
export const SPAN = 90

const inBox = (box: typeof PRECINCT, x: number, z: number) =>
	x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1

export async function buildCrowd(
	world: World,
	/** Where people gather in each landmark, by id, and each kind of house. */
	zones: Partial<Record<string, Zone[]>> = {},
) {
	const rand = random(1519)
	const walkers: Walker[] = []

	const roleOf = (mix: Mix) => {
		const entries = Object.entries(mix) as [keyof Mix, number][]
		let roll = rand() * entries.reduce((sum, [, share]) => sum + share, 0)
		for (const [name, share] of entries) {
			roll -= share
			if (roll < 0) return KIND[name]
		}
		return KIND.commoner
	}

	/** Someone of that mix, with an age and what goes with it. */
	const person = (mix: Mix, still = false) => {
		const kind = roleOf(mix)
		const roll = rand()
		if (kind === KIND.warrior) return kind | (roll < 0.5 ? KIND.captor : 0)
		if (kind === KIND.woman) {
			// Priestesses and girls given to the temple keep its courts swept.
			if (mix === SACRED)
				return kind | KIND.maiden | (still || roll < 0.3 ? KIND.broom : 0)
			if (mix === FIELD || mix === BUILDERS) return kind
			if (roll < 0.3) return kind | KIND.child
			if (roll < 0.42) return kind | KIND.maiden
			if (roll < 0.5) return kind | KIND.elder | KIND.staff
			if (still) return kind | (mix === HOME && roll < 0.75 ? KIND.metate : 0)
			return kind | (roll < 0.66 ? KIND.jar : 0)
		}
		if (kind !== KIND.commoner || mix === FIELD || mix === BUILDERS) return kind
		if (mix === SACRED) return kind | KIND.youth
		if (roll < 0.3) return kind | KIND.child
		if (roll < 0.4) return kind | KIND.youth
		return kind | (roll < 0.48 ? KIND.elder | KIND.staff : 0)
	}

	/** Adds a walker if the whole way is dry, level and clear of buildings. */
	const walk = (
		from: Vec2,
		to: Vec2,
		kind: number,
		speed?: number,
		local = true,
	) => {
		const dx = to[0] - from[0]
		const dz = to[1] - from[1]
		const length = Math.hypot(dx, dz)
		const samples = Math.ceil(length / 4)
		const lifts: number[] = []
		for (let i = 0; i <= samples; i++) {
			const t = i / Math.max(1, samples)
			const ground = world.groundAt(from[0] + dx * t, from[1] + dz * t)
			if (!ground) return false
			lifts.push(ground.top)
		}
		const lift = [lifts[0]!, lifts.at(-1)!] as const
		if (lifts.some((top) => top !== lift[0])) return false
		const way = {
			x: (from[0] + to[0]) / 2,
			z: (from[1] + to[1]) / 2,
			w: length + 0.8,
			d: 0.8,
			angle: Math.atan2(-dz, dx),
		}
		if (!world.isClear(way)) return false
		walkers.push({
			from,
			to,
			lift,
			speed: speed ?? 0.8 + rand() * 0.6,
			phase: rand(),
			kind,
			local,
		})
		return true
	}

	const along = async (
		mode: TravelMode,
		density: (x: number, z: number) => number,
	) => {
		for (const [a, edges] of world.edges.entries()) {
			await breathe()
			for (const { to, length, lanes } of edges) {
				const lane = lanes[mode]
				if (!lane || to < a) continue
				const start = world.nodes[a]!
				const end = world.nodes[to]!
				const dx = (end.x - start.x) / length
				const dz = (end.z - start.z) / length
				const pieces = Math.ceil(length / SPAN)
				const piece = length / pieces
				for (let i = 0; i < pieces; i++) {
					const at = (t: number, aside: number): Vec2 => [
						start.x + lane[0] + dx * (i + t) * piece - dz * aside,
						start.z + lane[1] + dz * (i + t) * piece + dx * aside,
					]
					const middle = at(0.5, 0)
					const wanted = density(...middle) * piece
					const count = Math.floor(wanted + rand())
					const ground = world.groundAt(...middle)
					const mix = ground?.kind === 'causeway' ? ROAD : STREET
					const room =
						mode === 'canoe' || !ground
							? 0.6
							: Math.min(5, Math.min(ground.w, ground.d) / 2 - 0.7)
					for (let n = 0; n < count; n++) {
						const aside = (rand() * 2 - 1) * room
						const t0 = rand() * 0.5
						const t1 = t0 + 0.25 + rand() * (0.75 - t0)
						if (mode === 'walk')
							walk(
								at(t0, aside),
								at(t1, aside),
								person(mix),
								undefined,
								mix === STREET,
							)
						else
							walkers.push({
								from: at(t0, aside),
								to: at(t1, aside),
								lift: [0, 0],
								speed: 0.7 + rand() * 0.6,
								phase: rand(),
								kind: rand() < 0.65 ? KIND.cargo : KIND.ferry,
								local: false,
							})
					}
				}
			}
		}
	}
	const near = (x: number, z: number, reach: number) =>
		Math.exp(
			-Math.min(Math.hypot(x + 75, z + 20), Math.hypot(x + 690, z + 1570)) /
				reach,
		)
	await along('walk', (x, z) => 0.03 + 0.42 * near(x, z, 900))
	await along('canoe', (x, z) => 0.014 * near(x, z, 1900))

	for (const { kind, x, z, w, d, angle } of world.ground) {
		await breathe()
		const within = (margin: number): Vec2 => {
			const u = (rand() - 0.5) * (w - margin)
			const v = (rand() - 0.5) * (d - margin)
			const cos = Math.cos(angle)
			const sin = Math.sin(angle)
			return [x + u * cos + v * sin, z - u * sin + v * cos]
		}
		const nearby = ([px, pz]: Vec2, reach: number): Vec2 => {
			const turn = rand() * Math.PI * 2
			const r = reach * (0.3 + rand() * 0.7)
			return [px + Math.cos(turn) * r, pz + Math.sin(turn) * r]
		}
		if (kind === 'plaza') {
			const sacred = inBox(PRECINCT, x, z) || inBox(TLATELOLCO_PRECINCT, x, z)
			const mix = sacred ? SACRED : SQUARE
			/** Only a ward's own square empties into the houses around it. */
			const local = !sacred && w * d < 20_000
			const count = Math.min(900, w * d * (sacred ? 0.004 : 0.014))
			for (let i = 0; i < count; i++) {
				const from = within(4)
				if (rand() < 0.4)
					walk(from, nearby(from, 1.5), person(mix, true), 0, local)
				else walk(from, nearby(from, 60), person(mix), undefined, local)
			}
		} else if (kind === 'lot') {
			for (let i = 0; i < 3; i++) {
				const from = within(2)
				if (rand() < 0.6) walk(from, nearby(from, 1.5), person(HOME, true), 0)
				else walk(from, nearby(from, 9), person(HOME))
			}
		} else if (kind === 'chinampa' && rand() < 0.35) {
			const from = within(2)
			walk(from, nearby(from, 1.2), person(FIELD), 0)
		}
	}

	const gather = (building: Building, zone: Zone) => {
		const cos = Math.cos(building.angle)
		const sin = Math.sin(building.angle)
		const place = (u: number, v: number): Vec2 => [
			building.x + u * cos + v * sin,
			building.z - u * sin + v * cos,
		]
		const { still = 0.5, facing, selling } = zone
		const { size = 1 } = building
		const y = building.base + (zone.y ?? 0) * size
		const count = Math.floor(zone.people + rand())
		for (let i = 0; i < count; i++) {
			const u = (zone.x + (rand() - 0.5) * zone.w) * size
			const v = (zone.z + (rand() - 0.5) * zone.d) * size
			const stands = selling || rand() < still
			const turn = facing ?? rand() * Math.PI * 2
			const kind = selling
				? roleOf(zone.mix) | KIND.seller
				: person(zone.mix, stands)
			const clamp = (value: number, centre: number, size: number) =>
				Math.max(centre - size / 2, Math.min(centre + size / 2, value))
			const to = stands
				? place(u + Math.cos(turn), v - Math.sin(turn))
				: place(
						clamp(u + (rand() - 0.5) * SPAN, zone.x * size, zone.w * size),
						clamp(v + (rand() - 0.5) * SPAN, zone.z * size, zone.d * size),
					)
			walkers.push({
				from: place(u, v),
				to,
				lift: [y, y],
				speed: stands ? 0 : 0.5 + rand() * 0.6,
				phase: stands ? 0 : rand(),
				kind,
				local: !building.landmark && building.kind !== 'temple',
			})
		}
	}
	for (const building of world.buildings.values()) {
		await breathe()
		if (building.district === 'mainland') continue
		if (building.built !== undefined) {
			gather(building, yardOf(building))
			continue
		}
		for (const zone of zones[building.landmark ?? building.kind] ?? [])
			gather(building, zone)
	}
	return walkers
}
