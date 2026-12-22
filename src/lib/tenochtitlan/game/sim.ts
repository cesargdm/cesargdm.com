import type { City } from '../city'
import type { Rect } from '../world'

import { COMPOUND, Land } from './land'
import type { Use } from './land'
import { PROVINCE_IDS, provinceRule } from './provinces'
import type { Province } from './provinces'
import {
	APPETITE,
	BUILDINGS,
	CHAPTERS,
	CLASSES,
	DIFFICULTIES,
	GAME_BUILDINGS,
	GOODS,
	LABOUR,
	OPENS,
	PRICES,
	ROUTE,
	SQUAD_UPKEEP,
	rule,
	TAX,
	techRule,
	TEMPLE_STAGES,
	unitRule,
	COURT,
	UPKEEP,
	WANTS,
	WORK_IDS,
	workRule,
} from './rules'
import type {
	Amounts,
	Clan,
	Difficulty,
	GameBuilding,
	Goal,
	Good,
	Need,
	SocialClass,
	Stock,
	Tech,
	Unit,
	Work,
} from './rules'
import { battle, mustered, strengthOf, TEMPLE } from './war'
import type { Expedition, Squad } from './war'

export const VERSION = 1
export const MONTH = 20
export const YEAR = 365
/** Real seconds a day lasts at normal speed. */
export const DAY_SECONDS = 0.25
const FOODS = ['maize', 'greens', 'fish'] as const
/** Farms one block of raised fields can keep busy. */
const FARMS_PER_BLOCK = 4

export type Placed = {
	id: number
	kind: GameBuilding
	x: number
	z: number
	angle: number
	/** Share of the building work done; 1 when it stands. */
	built: number
	/** Who lives there, and how content they are from 0 to 100. */
	people: number
	mood: number
	/** Share of its jobs filled. */
	staff: number
	paused?: boolean
	/** Days a fire or sickness still lasts. */
	fire?: number
	sick?: number
}
export type WorkState = { stage: number; progress?: number }
export type ProvinceState = {
	status: 'free' | 'held' | 'rebel'
	loyalty: number
	burden: 'light' | 'heavy'
}
export type TradeRoute = { good: Good; way: 'buy' | 'sell' }

export type Refusal =
	| 'cost'
	| 'land'
	| 'taken'
	| 'fields'
	| 'water'
	| 'chapter'
	| 'tech'
	| 'works'
	| 'tlatelolco'
	| 'room'
	| 'people'
	| 'done'
	| 'wait'

export type News = {
	day: number
	id:
		| 'work'
		| 'chapter'
		| 'extra'
		| 'tech'
		| 'fire'
		| 'burnt'
		| 'sick'
		| 'riot'
		| 'raid'
		| 'repelled'
		| 'sacked'
		| 'won'
		| 'lost'
		| 'rebel'
		| 'flood'
		| 'dike'
		| 'famine'
		| 'rains'
		| 'due'
		| 'paid'
		| 'unpaid'
		| 'festival'
		| 'fallen'
		| 'flower'
	/** What it is about: a work, a technique, a province or a building. */
	about?: string
	at?: [x: number, z: number]
}

export type State = {
	version: number
	seed: number
	/** Where the dice stand, so a saved game rolls the same. */
	dice: number
	clan: Clan
	difficulty: Difficulty
	day: number
	chapter: number
	/** Day the chapter began. */
	since: number
	extras: number[]
	won: boolean
	stocks: Record<Stock, number>
	favour: number
	prestige: number
	unrest: number
	captives: number
	tax: number
	festival: number
	famine: number
	events: string[]
	blocks: [index: number, use: Use][]
	buildings: Placed[]
	works: Partial<Record<Work, WorkState>>
	techs: Tech[]
	research?: { id: Tech; done: number }
	routes: TradeRoute[]
	provinces: Record<Province, ProvinceState>
	squads: Squad[]
	expeditions: Expedition[]
	/** Seconds the enemy has held the foot of the great temple. */
	siege: number
	nextId: number
	news: News[]
}

export type Alert = {
	id:
		| 'hungry'
		| 'homes'
		| 'workers'
		| 'idle'
		| 'full'
		| 'unrest'
		| 'enemy'
		| 'fire'
		| 'sick'
		| 'favour'
		| Exclude<Need, 'food' | 'variety'>
	at?: [x: number, z: number]
	count?: number
}

const PRIORITY: Partial<Record<GameBuilding, number>> = {
	farm: 0,
	fishery: 0,
	granary: 1,
	woodyard: 2,
	stoneyard: 2,
	temple: 2,
	tianquiztli: 2,
	telpochcalli: 5,
	armoury: 5,
	shipyard: 6,
}

const zeroes = <K extends string>(keys: readonly K[]) =>
	Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>
const clamp = (value: number, low: number, high: number) =>
	Math.min(high, Math.max(low, value))
const entries = <K extends string, V>(record: Partial<Record<K, V>>) =>
	Object.entries(record) as [K, V][]

export function newState(
	seed: number,
	clan: Clan,
	difficulty: Difficulty,
): State {
	return {
		version: VERSION,
		seed,
		dice: seed,
		clan,
		difficulty,
		day: 0,
		chapter: 0,
		since: 0,
		extras: [],
		won: false,
		stocks: {
			...zeroes([...GOODS, 'cacao']),
			cacao: 900,
			maize: 90,
			fish: 60,
			timber: 110,
			stone: 70,
			weapons: 8,
		},
		favour: 40,
		prestige: 0,
		unrest: 0,
		captives: 0,
		tax: 1,
		festival: 0,
		famine: 0,
		events: [],
		blocks: [],
		buildings: [],
		works: {},
		techs: [],
		routes: [],
		provinces: Object.fromEntries(
			PROVINCE_IDS.map((id) => [
				id,
				{ status: 'free', loyalty: 100, burden: 'light' },
			]),
		) as Record<Province, ProvinceState>,
		squads: [],
		expeditions: [],
		siege: 0,
		nextId: 1,
		news: [],
	}
}

/** Rules and state of one game. The interface reads it; only methods write. */
export class Game {
	readonly land: Land
	/** Net change of each stock over the last day, as a rate per month. */
	readonly rates = zeroes([...GOODS, 'cacao'])
	/** World ids of the buildings and great works that stand. */
	readonly placed = new Map<number, number>()
	readonly standing = new Map<Work, number>()
	workers: Record<SocialClass, { have: number; need: number }> = {
		macehualtin: { have: 0, need: 0 },
		tolteca: { have: 0, need: 0 },
		pipiltin: { have: 0, need: 0 },
	}
	private clock = 0
	private readonly cover = new Map<
		number,
		Partial<Record<Need, (Placed | Work)[]>>
	>()
	private stale = true
	private fields = new Map<number, number>()
	private readonly missing = new Map<
		Need,
		{ count: number; at: [number, number] }
	>()

	constructor(
		readonly plan: City,
		readonly state: State,
	) {
		this.land = new Land(plan)
		if (!state.blocks.length) state.blocks = this.founding()
		for (const [index, use] of state.blocks) this.land.claim(index, use)
		for (const [id, work] of entries(state.works)) this.raise(id, work)
		for (const building of state.buildings) this.raiseBuilding(building)
		if (state.chapter >= 2) this.land.pave()
		if (state.chapter >= 3) this.world.addFeature('precinct')
		this.assign()
	}

	/** Houses, then fields, beside the west gate of the precinct. */
	private founding(): State['blocks'] {
		const near = this.plan.blocks
			.map((block, index) => ({
				index,
				gap: Math.hypot(
					(block.x0 + block.x1) / 2 - TEMPLE[0],
					(block.z0 + block.z1) / 2 - TEMPLE[1],
				),
			}))
			.filter(({ index }) => this.land.canClaim(index, false))
			.toSorted((a, b) => a.gap - b.gap)
		return [
			[near[0]!.index, 'lots'],
			[near[1]!.index, 'fields'],
		]
	}

	get world() {
		return this.land.world
	}

	get people() {
		return this.state.buildings.reduce((sum, b) => sum + b.people, 0)
	}

	get mood() {
		const { people } = this
		if (!people) return 60
		return (
			this.state.buildings.reduce((sum, b) => sum + b.people * b.mood, 0) /
			people
		)
	}

	get room() {
		return this.state.buildings.reduce(
			(sum, b) => sum + (b.built === 1 ? (rule(b.kind).home?.people ?? 0) : 0),
			0,
		)
	}

	/** Most of any one good the city can keep. */
	get capacity() {
		return this.state.buildings.reduce(
			(sum, b) => sum + (b.built === 1 ? (rule(b.kind).stores ?? 0) : 0),
			250,
		)
	}

	get routeSlots() {
		const works = this.finished().reduce(
			(sum, id) => sum + (workRule(id).routes ?? (workRule(id).lays ? 1 : 0)),
			0,
		)
		return this.state.buildings.reduce(
			(sum, b) => sum + (b.built === 1 ? (rule(b.kind).routes ?? 0) : 0),
			1 + works,
		)
	}

	get year() {
		return 1325 + Math.floor(this.state.day / YEAR)
	}

	get tlatelolco() {
		return this.state.provinces.tlatelolco.status === 'held'
	}

	peopleOf(kind: SocialClass) {
		return this.state.buildings.reduce(
			(sum, b) => sum + (rule(b.kind).home?.class === kind ? b.people : 0),
			0,
		)
	}

	has(tech: Tech) {
		return this.state.techs.includes(tech)
	}

	finished() {
		return WORK_IDS.filter((id) => (this.state.works[id]?.stage ?? 0) > 0)
	}

	roll() {
		/* oxlint-disable no-bitwise -- the algorithm is 32-bit integer mixing */
		const { state } = this
		state.dice = (state.dice + 1_831_565_813) | 0
		let t = Math.imul(state.dice ^ (state.dice >>> 15), 1 | state.dice)
		t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
		return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
		/* oxlint-enable no-bitwise */
	}

	tell(id: News['id'], about?: string, at?: News['at']) {
		this.state.news.push({
			day: this.state.day,
			id,
			...(about && { about }),
			...(at && { at }),
		})
		if (this.state.news.length > 60) this.state.news.shift()
	}

	affords(cost: Amounts) {
		return entries(cost).every(([id, count]) => this.state.stocks[id] >= count)
	}

	pay(cost: Amounts) {
		for (const [id, count] of entries(cost)) this.state.stocks[id] -= count
	}

	// Land and buildings

	get claimCost(): Amounts {
		const thrift = this.has('piles') ? 0.75 : 1
		const more = 1 + (this.state.blocks.length - 2) * 0.06
		return {
			cacao: Math.round(50 * more * thrift),
			timber: Math.round(12 * thrift),
		}
	}

	checkClaim(index: number): Refusal | undefined {
		const block = this.plan.blocks[index]
		if (block?.district === 'tlatelolco' && !this.tlatelolco)
			return 'tlatelolco'
		if (!this.land.canClaim(index, this.tlatelolco)) return 'land'
		return this.affords(this.claimCost) ? undefined : 'cost'
	}

	claim(index: number, use: Use) {
		const refusal = this.checkClaim(index)
		if (refusal) return refusal
		this.pay(this.claimCost)
		this.state.blocks.push([index, use])
		this.land.claim(index, use)
		return undefined
	}

	check(kind: GameBuilding, rect: Rect): Refusal | undefined {
		const { site, makes, cost } = rule(kind)
		if ((OPENS[kind] ?? 0) > this.state.chapter) return 'chapter'
		const ground = this.world.groundAt(rect.x, rect.z)
		const plot = this.land.claimed.get(this.land.blockAt(rect.x, rect.z))
		if (ground?.kind !== 'lot' || !plot || plot === 'plaza') return 'land'
		if (!this.world.isClear(rect)) return 'taken'
		if (!this.world.canPlace(rect)) return 'land'
		const needs = site ?? makes?.site
		if (needs === 'fields' && !this.fieldsAt(rect.x, rect.z)) return 'fields'
		if (needs === 'water' && !this.byWater(rect)) return 'water'
		return this.affords(cost) ? undefined : 'cost'
	}

	private fieldsAt(x: number, z: number) {
		return this.land.claimed.get(this.land.blockAt(x, z)) === 'fields'
	}

	private byWater({ x, z, w, d, angle }: Rect) {
		const cos = Math.cos(angle)
		const sin = Math.sin(angle)
		for (let reach = 2; reach <= 14; reach += 3)
			for (const [u, v] of [
				[w / 2 + reach, 0],
				[-w / 2 - reach, 0],
				[0, d / 2 + reach],
				[0, -d / 2 - reach],
			] as const)
				if (!this.world.groundAt(x + u * cos + v * sin, z - u * sin + v * cos))
					return true
		return false
	}

	build(kind: GameBuilding, x: number, z: number, angle: number) {
		const { w, d, cost } = BUILDINGS[kind]
		const refusal = this.check(kind, { x, z, w, d, angle })
		if (refusal) return refusal
		this.pay(cost)
		const building: Placed = {
			id: this.state.nextId++,
			kind,
			x,
			z,
			angle,
			built: 0,
			people: 0,
			mood: 60,
			staff: 0,
		}
		this.state.buildings.push(building)
		this.raiseBuilding(building)
		return undefined
	}

	private raiseBuilding(building: Placed) {
		const { kind, x, z, angle, built, id } = building
		const { w, d } = BUILDINGS[kind]
		const block = this.plan.blocks[this.land.blockAt(x, z)]
		const added = this.world.addBuilding({
			kind,
			x,
			z,
			w,
			d,
			angle,
			base: this.world.groundAt(x, z)?.top ?? 0,
			district: block?.district ?? 'moyotlan',
			...(built < 1 && { built }),
		})
		this.placed.set(id, added.id)
		this.stale = true
	}

	/** The building of the game behind one of the world's. */
	byWorld(worldId: number) {
		return this.state.buildings.find((b) => this.placed.get(b.id) === worldId)
	}

	demolish(id: number, refund = 0.4) {
		const { buildings, stocks } = this.state
		const index = buildings.findIndex((b) => b.id === id)
		const building = buildings[index]
		if (!building) return
		for (const [good, count] of entries<Stock, number>(
			rule(building.kind).cost,
		))
			stocks[good] += Math.floor(count * refund)
		this.world.remove(this.placed.get(id)!)
		this.placed.delete(id)
		buildings.splice(index, 1)
		this.stale = true
	}

	pause(id: number) {
		const building = this.state.buildings.find((b) => b.id === id)
		if (building) building.paused = !building.paused
		this.assign()
	}

	// Great works

	workCost(id: Work): Amounts {
		const next = (this.state.works[id]?.stage ?? 0) + 1
		return Object.fromEntries(
			entries(workRule(id).cost).map(([good, count]) => [
				good,
				Math.round(count * (1 + (next - 1) * 0.9)),
			]),
		)
	}

	checkWork(id: Work): Refusal | undefined {
		const { chapter, tech, needs, stages = 1 } = workRule(id)
		const state = this.state.works[id]
		const stage = state?.stage ?? 0
		if (state?.progress !== undefined) return 'wait'
		if (stage >= stages) return 'done'
		if (
			chapter > this.state.chapter ||
			// One stage a reign, and the last kings two.
			(stages > 1 && stage > this.state.chapter * 1.25)
		)
			return 'chapter'
		if (tech && !this.has(tech)) return 'tech'
		if (needs?.some((need) => !this.state.works[need]?.stage)) return 'works'
		const site = this.site(id)
		if (site) {
			const block = this.land.blockAt(site.x, site.z)
			if (
				this.plan.blocks[block]?.district === 'tlatelolco' &&
				!this.tlatelolco
			)
				return 'tlatelolco'
			if (!stage && !this.world.isClear(site)) return 'taken'
		}
		return this.affords(this.workCost(id)) ? undefined : 'cost'
	}

	/** The place the finished city gives a great building. */
	private site(id: Work) {
		for (const building of this.plan.world.buildings.values())
			if (building.landmark === id) return building
		return undefined
	}

	startWork(id: Work) {
		const refusal = this.checkWork(id)
		if (refusal) return refusal
		this.pay(this.workCost(id))
		this.state.works[id] ??= { stage: 0 }
		const work = this.state.works[id]
		work.progress = 0
		this.raise(id, work)
		return undefined
	}

	/** Puts a work on the map as far as it has come. */
	private raise(id: Work, { stage, progress }: WorkState) {
		const { world } = this
		const site = this.site(id)
		if (site) {
			const block = this.land.blockAt(site.x, site.z)
			if (block >= 0) {
				if (block === COMPOUND.tlatelolco && !world.features.has('tlatelolco'))
					world.addFeature('tlatelolco')
				this.land.claim(block)
			}
			const size =
				id === 'templo-mayor'
					? TEMPLE_STAGES[Math.max(0, stage - (progress === undefined ? 1 : 0))]
					: undefined
			const looks = {
				built: progress,
				...(size !== undefined && { size }),
			} as { built?: number; size?: number }
			const standing = this.standing.get(id)
			if (standing === undefined) {
				const { id: _, ...building } = site
				this.standing.set(id, world.addBuilding({ ...building, ...looks }).id)
			} else world.update(standing, looks)
		}
		if (stage) {
			if (workRule(id).lays) this.land.layWork(id)
			if (id === 'aqueduct' && !world.features.has('aqueduct'))
				world.addFeature('aqueduct')
		}
		this.stale = true
	}

	// Learning, trade, rites and rule

	checkTech(id: Tech): Refusal | undefined {
		const { chapter, after } = techRule(id)
		if (this.has(id)) return 'done'
		if (chapter > this.state.chapter) return 'chapter'
		return after?.some((tech) => !this.has(tech)) ? 'tech' : undefined
	}

	study(id: Tech) {
		const refusal = this.checkTech(id)
		if (refusal) return refusal
		if (this.state.research?.id !== id) this.state.research = { id, done: 0 }
		return undefined
	}

	/** Points of learning a month. */
	get learning() {
		const works = this.finished().reduce(
			(sum, id) => sum + (workRule(id).learning ?? 0),
			0,
		)
		return (
			2 +
			works +
			this.state.buildings.reduce(
				(sum, b) =>
					sum +
					(b.kind === 'telpochcalli' || b.kind === 'cuicacalli'
						? b.staff * 0.6
						: 0),
				0,
			)
		)
	}

	setRoutes(routes: TradeRoute[]) {
		this.state.routes = routes.slice(0, this.routeSlots)
	}

	get festivalCost(): Amounts {
		const size = Math.max(1, this.people / 100)
		return {
			cacao: Math.round(30 * size),
			maize: Math.round(8 * size),
		}
	}

	celebrate(): Refusal | undefined {
		if (this.state.festival > MONTH * 4) return 'wait'
		if (!this.affords(this.festivalCost)) return 'cost'
		this.pay(this.festivalCost)
		this.state.festival = MONTH * 6
		this.state.favour = Math.min(100, this.state.favour + 10)
		this.tell('festival')
		return undefined
	}

	/** Gives the captives to the gods, as the state religion demanded. */
	offer() {
		const { state } = this
		if (!state.captives) return 'people'
		state.favour = Math.min(100, state.favour + state.captives * 0.8)
		state.prestige += state.captives * 0.2
		for (const province of Object.values(state.provinces))
			province.loyalty -= province.status === 'held' ? 2 : 0
		state.captives = 0
		return undefined
	}

	setTax(level: number) {
		this.state.tax = clamp(level, 0, 2)
	}

	setBurden(id: Province, burden: ProvinceState['burden']) {
		this.state.provinces[id].burden = burden
	}

	// War

	get armySlots() {
		return (
			this.state.buildings.reduce(
				(sum, b) => sum + (b.built === 1 ? (rule(b.kind).trains ?? 0) : 0),
				0,
			) +
			this.finished().reduce((sum, id) => sum + (workRule(id).trains ?? 0), 0)
		)
	}

	checkRecruit(unit: Unit): Refusal | undefined {
		const { from, chapter, tech, cost, men, class: kind } = unitRule(unit)
		if (chapter > this.state.chapter) return 'chapter'
		if (tech && !this.has(tech)) return 'tech'
		if (!this.quarters(from)) return 'works'
		if (mustered(this).length >= this.armySlots) return 'room'
		if (this.peopleOf(kind) < men * 2) return 'people'
		return this.affords(cost) ? undefined : 'cost'
	}

	/** Where a unit musters. */
	private quarters(from: 'telpochcalli' | 'eagles' | 'shipyard') {
		if (from === 'eagles')
			return this.state.works.eagles?.stage ? { x: -274, z: 13 } : undefined
		return this.state.buildings.find((b) => b.kind === from && b.built === 1)
	}

	recruit(unit: Unit) {
		const refusal = this.checkRecruit(unit)
		if (refusal) return refusal
		const { cost, men, hp, class: kind, mode, from } = unitRule(unit)
		this.pay(cost)
		let left = men
		for (const home of this.state.buildings)
			if (left > 0 && rule(home.kind).home?.class === kind) {
				const taken = Math.min(left, home.people * 0.5)
				home.people -= taken
				left -= taken
			}
		const at = this.quarters(from)!
		const node = this.world.nodes[this.world.nearestNode(at.x, at.z, mode)]
		this.state.squads.push({
			id: this.state.nextId++,
			unit,
			side: 'mexica',
			x: node?.x ?? at.x,
			z: node?.z ?? at.z,
			men,
			health: men * hp,
			morale: 80,
			captives: 0,
			path: [],
			rest: 0,
			skill: 0,
		})
		return undefined
	}

	disband(id: number) {
		const squad = this.state.squads.find((s) => s.id === id)
		if (!squad || squad.side !== 'mexica') return
		this.state.squads = this.state.squads.filter((s) => s !== squad)
		let left = squad.men
		for (const home of this.state.buildings) {
			const { home: dwelling } = rule(home.kind)
			if (dwelling?.class !== unitRule(squad.unit).class) continue
			const room = Math.min(left, dwelling.people - home.people)
			home.people += Math.max(0, room)
			left -= Math.max(0, room)
		}
	}

	checkMarch(ids: number[], to: Province): Refusal | undefined {
		if (provinceRule(to).chapter > this.state.chapter) return 'chapter'
		if (this.state.provinces[to].status === 'held') return 'done'
		if (!ids.length) return 'people'
		if (this.state.expeditions.some((e) => e.to === to)) return 'wait'
		return this.affords(this.supplies(ids, to)) ? undefined : 'cost'
	}

	/** Toasted maize the porters carry. */
	supplies(ids: number[], to: Province): Amounts {
		const men = this.state.squads.reduce(
			(sum, s) => sum + (ids.includes(s.id) ? s.men : 0),
			0,
		)
		return { maize: Math.ceil((men * provinceRule(to).march) / 60) }
	}

	march(ids: number[], to: Province) {
		const refusal = this.checkMarch(ids, to)
		if (refusal) return refusal
		this.pay(this.supplies(ids, to))
		const { march } = provinceRule(to)
		this.state.expeditions.push({
			to,
			squads: ids,
			arrives: this.state.day + march,
			returns: this.state.day + march * 2,
		})
		for (const squad of this.state.squads)
			if (ids.includes(squad.id)) {
				squad.away = true
				squad.path = []
			}
		return undefined
	}

	// Time

	/** Moves the game on; `seconds` are already scaled by the chosen speed. */
	tick(seconds: number) {
		battle(this, seconds)
		this.clock += seconds
		while (this.clock >= DAY_SECONDS) {
			this.clock -= DAY_SECONDS
			this.day()
		}
	}

	/** One day of the economy. */
	day() {
		const { state } = this
		state.day++
		const before = { ...state.stocks }
		this.construct()
		if (this.stale) this.survey()
		if (state.day % 3 === 0) this.assign()
		this.produce()
		const fed = this.feed()
		this.earn()
		if (state.day % 5 === 0) this.settle(fed)
		this.believe()
		this.learn()
		if (state.day % MONTH === 0) this.month()
		this.misfortune()
		this.campaigns()
		this.goals()
		for (const id of [...GOODS, 'cacao'] as const) {
			const rate = (state.stocks[id] - before[id]) * MONTH
			this.rates[id] += (rate - this.rates[id]) * 0.12
		}
	}

	private construct() {
		const { state } = this
		for (const building of state.buildings)
			if (building.built < 1) {
				const { w, d } = BUILDINGS[building.kind]
				building.built = Math.min(1, building.built + 1 / (5 + (w * d) / 25))
				const id = this.placed.get(building.id)!
				if (building.built === 1) {
					this.world.update(id, { built: undefined } as object)
					this.stale = true
				} else if (state.day % 3 === 0)
					this.world.update(id, { built: building.built })
			}
		const going = entries(state.works).filter(
			([, work]) => work.progress !== undefined,
		)
		for (const [id, work] of going) {
			const rule = workRule(id)
			const pace =
				(this.has('masonry') ? 1.3 : 1) / Math.sqrt(going.length) / rule.days
			work.progress = Math.min(1, work.progress! + pace)
			if (work.progress < 1) {
				const standing = this.standing.get(id)
				if (standing !== undefined && state.day % 4 === 0)
					this.world.update(standing, { built: work.progress })
				continue
			}
			work.stage++
			delete work.progress
			state.prestige += rule.prestige
			this.raise(id, work)
			const site = this.site(id)
			this.tell('work', id, site && [site.x, site.z])
		}
	}

	/** Works out who is within reach of which service. */
	private survey() {
		this.stale = false
		this.cover.clear()
		const farms = Map.groupBy(
			this.state.buildings.filter((b) => b.kind === 'farm'),
			(b) => this.land.blockAt(b.x, b.z),
		)
		this.fields = new Map(
			[...farms.values()].flatMap((shared) =>
				shared.map((b) => [b.id, Math.min(1, FARMS_PER_BLOCK / shared.length)]),
			),
		)
		const homes = this.state.buildings.filter(
			(b) => rule(b.kind).home && b.built === 1,
		)
		const serve = (
			from: Placed | Work,
			at: { x: number; z: number },
			{ need, radius }: { need: Need; radius: number },
		) => {
			for (const home of homes) {
				if (Math.hypot(home.x - at.x, home.z - at.z) > radius) continue
				const cover = this.cover.get(home.id) ?? {}
				;(cover[need] ??= []).push(from)
				this.cover.set(home.id, cover)
			}
		}
		for (const building of this.state.buildings) {
			const { serves } = rule(building.kind)
			if (serves && building.built === 1) serve(building, building, serves)
		}
		for (const id of this.finished()) {
			const { serves } = workRule(id)
			const site = this.site(id)
			if (serves && site) serve(id, site, serves)
		}
	}

	/** Shares each class's hands out, food first. */
	private assign() {
		const { buildings } = this.state
		const jobs = buildings
			.filter((b) => rule(b.kind).jobs && b.built === 1)
			.toSorted((a, b) => (PRIORITY[a.kind] ?? 4) - (PRIORITY[b.kind] ?? 4))
		for (const kind of CLASSES) {
			let left = this.peopleOf(kind) * LABOUR
			let need = 0
			const have = left
			// The great houses keep their own people, before the wards'.
			for (const id of this.finished()) {
				const post = workRule(id).jobs
				if (post?.class !== kind) continue
				need += post.count
				left = Math.max(0, left - post.count)
			}
			for (const building of jobs) {
				const post = rule(building.kind).jobs!
				if (post.class !== kind) continue
				if (building.paused || building.fire) {
					building.staff = 0
					continue
				}
				need += post.count
				const taken = Math.min(left, post.count)
				left -= taken
				building.staff = taken / post.count
			}
			this.workers[kind] = { have, need }
		}
	}

	private skillOf(kind: GameBuilding) {
		const { clan, famine } = this.state
		let skill = 1
		if (kind === 'farm') {
			if (this.has('seedbeds')) skill *= 1.3
			if (famine) skill *= 0.35
		}
		if ((kind === 'fishery' || kind === 'saltworks') && this.has('nets'))
			skill *= 1.3
		if (kind === 'potter' && this.has('kilns')) skill *= 1.4
		if (kind === 'amantla' && this.has('featherwork')) skill *= 1.4
		if (kind === 'armoury' && clan === 'tlacochcalco') skill *= 1.3
		if (kind === 'weaver' && clan === 'cihuatecpan') skill *= 1.3
		return skill
	}

	/** Share of full output a farm gets from the fields it shares. */
	fieldShare(building: Placed) {
		return this.fields.get(building.id) ?? 1
	}

	private produce() {
		const { stocks, buildings } = this.state
		const { capacity } = this
		for (const building of buildings) {
			const { makes } = rule(building.kind)
			if (!makes || !building.staff) continue
			let rate = building.staff / MONTH
			for (const [good, count] of entries(makes.in ?? {}))
				rate = Math.min(rate, stocks[good] / count)
			const made = entries(makes.out)
			if (rate <= 0 || made.every(([good]) => stocks[good] >= capacity))
				continue
			for (const [good, count] of entries(makes.in ?? {}))
				stocks[good] = Math.max(0, stocks[good] - count * rate)
			const yielded =
				rate *
				this.skillOf(building.kind) *
				(building.kind === 'farm' ? this.fieldShare(building) : 1)
			for (const [good, count] of made)
				if (stocks[good] < capacity)
					stocks[good] = Math.min(capacity, stocks[good] + count * yielded)
		}
	}

	/** Meals for the city and its warriors; returns the share who ate. */
	private feed() {
		const { stocks, squads } = this.state
		const men = squads.reduce(
			(sum, s) => sum + (s.side === 'mexica' ? s.men : 0),
			0,
		)
		const hungry = ((this.people + men) * APPETITE) / MONTH
		const larder = FOODS.reduce((sum, food) => sum + stocks[food], 0)
		if (hungry <= 0) return 1
		const share = Math.min(1, larder / hungry)
		if (larder > 0)
			for (const food of FOODS)
				stocks[food] -= (stocks[food] / larder) * hungry * share
		for (const kind of CLASSES) {
			const count = this.peopleOf(kind)
			for (const [good, each] of entries(WANTS[kind].uses))
				stocks[good] = Math.max(0, stocks[good] - (each * count) / MONTH)
		}
		return share
	}

	get income() {
		const { buildings, tax } = this.state
		return (
			buildings.reduce((sum, b) => {
				const kind = rule(b.kind).home?.class
				return kind
					? sum + b.people * TAX[kind] * tax * (0.4 + b.mood / 100)
					: sum
			}, 0) * (this.has('stewards') ? 1.2 : 1)
		)
	}

	/** Cacao a month for the wards, the squads and a court that grows with both. */
	get upkeep() {
		return (
			this.state.buildings.reduce(
				(sum, { kind, built, paused }) =>
					sum +
					(rule(kind).home || built < 1 || paused
						? 0
						: (rule(kind).cost.cacao ?? 0) * UPKEEP),
				0,
			) +
			mustered(this).length * SQUAD_UPKEEP +
			this.people ** 2 / COURT
		)
	}

	private earn() {
		const { state, capacity } = this
		const { stocks } = state
		stocks.cacao = Math.max(
			0,
			stocks.cacao + (this.income - this.upkeep) / MONTH,
		)
		const keep = (this.state.clan === 'chalman' ? 1.2 : 1) / MONTH
		const load =
			(ROUTE * (this.has('porters') ? 1.5 : 1) * (state.chapter + 2)) /
			2 /
			MONTH
		for (const { good, way } of state.routes.slice(0, this.routeSlots)) {
			const price = PRICES[good][way] / 10
			if (way === 'sell') {
				const moved = Math.min(load, stocks[good])
				stocks[good] -= moved
				stocks.cacao += moved * price * keep * MONTH
			} else {
				const moved = Math.min(
					load,
					Math.max(0, capacity - stocks[good]),
					Math.max(0, stocks.cacao / price),
				)
				stocks[good] += moved
				stocks.cacao -= (moved * price) / (keep * MONTH)
			}
		}
	}

	/** How well one need of a home is met, 0 to 1. */
	meets(home: Placed, need: Need, fed = 1): number {
		const { stocks, favour } = this.state
		const { class: kind } = rule(home.kind).home!
		if (need === 'food') return fed
		if (need === 'variety')
			return FOODS.filter((food) => stocks[food] > 1).length / 3
		const best = Math.max(
			0,
			...(this.cover.get(home.id)?.[need] ?? []).map((from) =>
				typeof from === 'string'
					? 1
					: from.fire
						? 0
						: rule(from.kind).jobs
							? from.staff
							: 1,
			),
		)
		if (need === 'water')
			return best * (this.state.works.aqueduct?.stage ? 1 : 0.75)
		if (need === 'faith') return best * (0.5 + favour / 200)
		if (need === 'market') {
			const uses = entries(WANTS[kind].uses)
			const got = uses.filter(([good]) => stocks[good] > 0.5).length
			return best * (0.4 + (0.6 * got) / uses.length)
		}
		return best
	}

	/** People come, stay or leave by how well they live. */
	private settle(fed: number) {
		const { state } = this
		this.missing.clear()
		const { stocks } = state
		const larder = FOODS.reduce((sum, food) => sum + stocks[food], 0)
		const plenty = larder > this.people * APPETITE * 0.8
		const pull = this.pull()
		for (const home of state.buildings) {
			const { home: dwelling } = rule(home.kind)
			if (!dwelling || home.built < 1) continue
			const { needs } = WANTS[dwelling.class]
			let sum = 0
			let weight = 0
			for (const [need, share] of entries(needs)) {
				// Early villages do not miss what no one there has seen.
				if (!this.expects(need)) continue
				const met = this.meets(home, need, fed)
				sum += met * share
				weight += share
				if (met < 0.3 && home.people > 1) {
					const gap = this.missing.get(need)
					if (gap) gap.count++
					else this.missing.set(need, { count: 1, at: [home.x, home.z] })
				}
			}
			let target = 2 + (sum / weight) * 82
			target += (1 - state.tax) * 14
			target += state.festival ? 6 : 0
			target += Math.min(6, state.prestige / 80)
			target -= state.unrest / 8 + (home.sick ? 15 : 0) + (home.fire ? 20 : 0)
			if (fed < 0.95) target -= 25
			home.mood = clamp(home.mood + (target - home.mood) * 0.14, 0, 100)
			const room = dwelling.people - home.people
			if (home.mood > 42 && plenty && room > 0 && !home.fire)
				home.people += Math.min(
					room,
					dwelling.people * 0.05 * (home.mood / 60) * pull,
				)
			else if (home.mood < 28 || fed < 0.7)
				home.people = Math.max(0, home.people - dwelling.people * 0.04)
		}
		const anger = clamp((52 - this.mood) * 2.4, 0, 100)
		const calm = this.has('law') ? 1.5 : 1
		state.unrest += (anger / calm - state.unrest) * 0.05
	}

	expects(need: Need) {
		const from = { bath: 1, leisure: 1, order: 1, learning: 2, garden: 2 }
		return (from[need as keyof typeof from] ?? 0) <= this.state.chapter
	}

	private pull() {
		const { clan, difficulty, prestige } = this.state
		const idle = this.workers.macehualtin
		// Too few jobs, and word gets round.
		const work = idle.have > idle.need * 1.6 + 60 ? 0.4 : 1
		return (
			(work * (clan === 'cihuatecpan' ? 1.25 : 1) * (1 + prestige / 400)) /
			Math.sqrt(DIFFICULTIES[difficulty])
		)
	}

	private believe() {
		const { state } = this
		if (state.festival) state.festival--
		let given = 0
		for (const b of state.buildings)
			given += (rule(b.kind).favour ?? 0) * b.staff
		for (const id of this.finished())
			given +=
				(workRule(id).favour ?? 0) * Math.sqrt(this.state.works[id]!.stage)
		if (this.has('calendar')) given *= 1.25
		if (state.clan === 'yopico') given *= 1.2
		const owed = 1.5 + this.people / 170 + state.chapter * 1.2
		const target = clamp((given / owed) * 62, 0, 100)
		state.favour += (target - state.favour) * 0.008
	}

	private learn() {
		const { research, techs } = this.state
		if (!research) return
		research.done += this.learning / MONTH
		if (research.done < techRule(research.id).cost) return
		techs.push(research.id)
		this.tell('tech', research.id)
		delete this.state.research
	}

	private month() {
		const { state } = this
		for (const id of PROVINCE_IDS) {
			const province = state.provinces[id]
			if (province.status !== 'held') continue
			const heavy = province.burden === 'heavy'
			for (const [good, count] of entries(provinceRule(id).tribute))
				state.stocks[good] = Math.min(
					good === 'cacao' ? Infinity : this.capacity,
					state.stocks[good] + count * (heavy ? 2 : 1),
				)
			const steady = this.has('garrisons') ? 1 : 0
			const awe = Math.min(1.5, state.prestige / 250)
			province.loyalty = clamp(
				province.loyalty + (heavy ? -3.4 : 0.6) + steady + awe * 0.4,
				0,
				100,
			)
			if (province.loyalty < 25 && this.roll() < 0.15) {
				province.status = 'rebel'
				this.tell('rebel', id)
			}
		}
		if (state.routes.length > this.routeSlots)
			state.routes.length = this.routeSlots
	}

	private misfortune() {
		const { state } = this
		const harsh = DIFFICULTIES[state.difficulty]
		if (state.famine && --state.famine === 0) this.tell('rains')
		for (const building of state.buildings.slice()) {
			if (building.sick) {
				building.people = Math.max(0, building.people - 0.02 * building.people)
				if (--building.sick === 0) delete building.sick
			}
			if (!building.fire) continue
			const watched = this.orderAt(building)
			if (--building.fire === 0) {
				delete building.fire
				if (this.roll() > 0.45 + watched * 0.5) {
					this.tell('burnt', building.kind, [building.x, building.z])
					this.demolish(building.id, 0)
				}
			}
		}
		const { buildings } = state
		if (buildings.length < 12) return
		const chance = (buildings.length / 9000) * harsh
		if (this.roll() < chance) {
			const at = buildings[Math.floor(this.roll() * buildings.length)]!
			if (at.built === 1 && !at.fire && this.roll() > this.orderAt(at) * 0.6) {
				at.fire = 12
				this.tell('fire', at.kind, [at.x, at.z])
			}
		}
		if (state.chapter && this.roll() < chance * 0.5) {
			const homes = buildings.filter(
				(b) =>
					b.people > 2 && this.meets(b, 'bath') + this.meets(b, 'water') < 1,
			)
			const at = homes[Math.floor(this.roll() * homes.length)]
			if (at) {
				for (const home of homes)
					if (Math.hypot(home.x - at.x, home.z - at.z) < 60)
						home.sick = this.has('healers') ? 10 : 25
				this.tell('sick', at.kind, [at.x, at.z])
			}
		}
		if (
			state.unrest > 45 &&
			this.roll() < ((state.unrest - 40) / 6000) * harsh
		) {
			const homes = buildings.filter((b) => b.people > 2 && b.mood < 40)
			const at = homes[Math.floor(this.roll() * homes.length)]
			if (at) {
				at.fire = 10
				state.stocks.cacao *= 0.92
				state.unrest -= 12
				this.tell('riot', undefined, [at.x, at.z])
			}
		}
	}

	private orderAt(building: Placed) {
		return Math.max(
			0,
			...this.state.buildings.map((b) => {
				const { serves } = rule(b.kind)
				return serves?.need === 'order' &&
					Math.hypot(b.x - building.x, b.z - building.z) < serves.radius
					? b.staff
					: 0
			}),
		)
	}

	// The story

	private once(id: string, after: number) {
		const { events, day, since, chapter } = this.state
		const key = `${chapter}-${id}`
		if (day - since < after || events.includes(key)) return false
		events.push(key)
		return true
	}

	private campaigns() {
		const { state } = this
		const harsh = DIFFICULTIES[state.difficulty]
		const age = state.day - state.since
		if (state.chapter === 1 && !state.won) {
			// Tenochtitlan paid the Tepanecs of Azcapotzalco for the island.
			if (age % 180 === 120) this.tell('due')
			if (age % 180 === 0 && age) {
				const due = { maize: 40 * harsh, fish: 25 * harsh }
				if (this.affords(due)) {
					this.pay(due)
					this.tell('paid')
				} else {
					this.tell('unpaid')
					this.raid(2)
				}
			}
		}
		if (state.chapter === 2 && state.provinces.azcapotzalco.status !== 'held') {
			if (this.once('siege', 150)) this.raid(3)
			if (this.once('siege-2', 420)) this.raid(5)
		}
		if (state.chapter === 3) {
			if (this.once('flood', 520)) this.flood()
			if (this.once('famine', 760)) {
				state.famine = Math.round(300 * harsh)
				this.tell('famine')
			}
		}
		if (
			state.chapter &&
			this.roll() < (harsh * 0.0012 * (state.chapter + 2)) / 3
		)
			this.raid(1 + Math.ceil(state.chapter * (0.6 + this.roll())))
	}

	private flood() {
		const { state } = this
		if (state.works.dike?.stage) {
			this.tell('dike')
			state.prestige += 20
			return
		}
		this.tell('flood')
		for (const building of state.buildings.slice())
			if (this.roll() < 0.12) this.demolish(building.id, 0)
		for (const food of FOODS) state.stocks[food] *= 0.4
		state.favour = Math.max(0, state.favour - 15)
	}

	/** War parties come by any causeway, or else over the water. */
	raid(parties: number) {
		const { state } = this
		if (state.squads.some((s) => s.side === 'enemy')) return
		const gates = [
			state.works.tlacopan?.stage && { x: -1500, z: 13 },
			state.works.tepeyac?.stage && { x: -200, z: -2600 },
			state.works.iztapalapa?.stage && { x: -68, z: 1900 },
		].filter((gate) => gate !== undefined && gate !== 0)
		const gate = gates[Math.floor(this.roll() * gates.length)]
		const mode = gate ? 'walk' : 'canoe'
		const from = gate ?? { x: -1300, z: 400 }
		const count = Math.max(
			1,
			Math.round(parties * DIFFICULTIES[state.difficulty]),
		)
		const node = this.world.nodes[this.world.nearestNode(from.x, from.z, mode)]
		if (!node) return
		for (let i = 0; i < count; i++) {
			const unit: Unit =
				mode === 'canoe'
					? 'canoe'
					: i % 3 === 1
						? 'slinger'
						: state.chapter > 2 && i % 3 === 2
							? 'spear'
							: 'levy'
			const { men, hp } = unitRule(unit)
			state.squads.push({
				id: state.nextId++,
				unit,
				side: 'enemy',
				x: node.x + (i % 2) * 8,
				z: node.z + Math.floor(i / 2) * 8,
				men,
				health: men * hp,
				morale: 70 + state.chapter * 3,
				captives: 0,
				path: [],
				rest: 0,
				skill: 0,
			})
		}
		this.tell('raid', undefined, [node.x, node.z])
	}

	progress(goal: Goal): { now: number; of: number } {
		const { state } = this
		switch (goal.type) {
			case 'people': {
				return { now: Math.floor(this.people), of: goal.count }
			}
			case 'class': {
				return { now: Math.floor(this.peopleOf(goal.class)), of: goal.count }
			}
			case 'building': {
				return {
					now: state.buildings.filter(
						(b) => b.kind === goal.kind && b.built === 1,
					).length,
					of: goal.count,
				}
			}
			case 'work': {
				return { now: state.works[goal.id]?.stage ?? 0, of: goal.stage ?? 1 }
			}
			case 'province': {
				return {
					now: Number(state.provinces[goal.id].status === 'held'),
					of: 1,
				}
			}
			case 'provinces': {
				return { now: this.held().length, of: goal.count }
			}
			case 'stock': {
				return { now: Math.floor(state.stocks[goal.good]), of: goal.count }
			}
			case 'mood': {
				return { now: Math.floor(this.mood), of: goal.count }
			}
			case 'favour':
			case 'prestige':
			case 'captives':
			default: {
				return { now: Math.floor(state[goal.type]), of: goal.count }
			}
		}
	}

	held() {
		return PROVINCE_IDS.filter(
			(id) => this.state.provinces[id].status === 'held',
		)
	}

	private met(goal: Goal) {
		const { now, of } = this.progress(goal)
		return now >= of
	}

	private goals() {
		const { state } = this
		const chapter = CHAPTERS[state.chapter]!
		for (const [i, goal] of chapter.extra.entries())
			if (!state.extras.includes(i) && this.met(goal)) {
				// A full store or a good mood counts once the city has some life.
				if (state.day - state.since < 60) continue
				state.extras.push(i)
				state.stocks.cacao += chapter.reward
				state.prestige += 10
				this.tell('extra')
			}
	}

	/** True once the chapter's goals are met and the next can begin. */
	get ready() {
		return (
			!this.state.won &&
			CHAPTERS[this.state.chapter]!.goals.every((g) => this.met(g))
		)
	}

	/** Moves on to the next reign the story tells, some years later. */
	advance() {
		const { state } = this
		if (!this.ready) return
		this.tell('chapter')
		state.prestige += 25
		state.stocks.cacao += CHAPTERS[state.chapter]!.reward
		if (state.chapter === CHAPTERS.length - 1) {
			state.won = true
			return
		}
		state.chapter++
		state.extras = []
		state.day = Math.max(
			state.day,
			(CHAPTERS[state.chapter]!.year - 1325) * YEAR,
		)
		state.since = state.day
		for (const expedition of state.expeditions) {
			expedition.arrives = Math.min(expedition.arrives, state.day + 1)
			expedition.returns = Math.min(expedition.returns, state.day + 2)
		}
		if (state.chapter === 2) this.land.pave()
		if (state.chapter === 3) this.world.addFeature('precinct')
	}

	/** What needs looking at, worst first. */
	alerts(): Alert[] {
		const { state } = this
		const list: Alert[] = []
		const enemy = state.squads.find((s) => s.side === 'enemy')
		if (enemy) list.push({ id: 'enemy', at: [enemy.x, enemy.z] })
		const burning = state.buildings.find((b) => b.fire)
		if (burning) list.push({ id: 'fire', at: [burning.x, burning.z] })
		const larder = FOODS.reduce((sum, food) => sum + state.stocks[food], 0)
		if (this.people && larder < this.people * APPETITE)
			list.push({ id: 'hungry' })
		if (state.unrest > 40)
			list.push({ id: 'unrest', count: Math.round(state.unrest) })
		const ill = state.buildings.filter((b) => b.sick)
		if (ill[0])
			list.push({ id: 'sick', at: [ill[0].x, ill[0].z], count: ill.length })
		for (const [need, { count, at }] of this.missing)
			if (need !== 'food' && need !== 'variety')
				list.push({ id: need, at, count })
		if (this.people > this.room * 0.96) list.push({ id: 'homes' })
		const { have, need } = this.workers.macehualtin
		if (need > have + 6)
			list.push({ id: 'workers', count: Math.round(need - have) })
		else if (have > need * 1.5 + 30)
			list.push({ id: 'idle', count: Math.round(have - need) })
		if (state.favour < 25) list.push({ id: 'favour' })
		if (GOODS.some((good) => state.stocks[good] >= this.capacity))
			list.push({ id: 'full' })
		return list
	}

	/** Everything the great temple's fall costs. */
	sack() {
		const { state } = this
		state.stocks.cacao *= 0.6
		for (const food of FOODS) state.stocks[food] *= 0.6
		state.favour = Math.max(0, state.favour - 25)
		state.prestige = Math.max(0, state.prestige - 20)
		state.unrest = Math.min(100, state.unrest + 25)
		state.squads = state.squads.filter((s) => s.side === 'mexica')
		state.siege = 0
		this.tell('sacked')
	}

	arrive(expedition: Expedition) {
		const { state } = this
		const target = provinceRule(expedition.to)
		const squads = state.squads.filter((s) => expedition.squads.includes(s.id))
		const ours =
			squads.reduce((sum, s) => sum + strengthOf(this, s), 0) *
			(0.85 + this.roll() * 0.3)
		const rebel = state.provinces[expedition.to].status === 'rebel' ? 0.7 : 1
		const theirs = target.strength * rebel * DIFFICULTIES[state.difficulty]
		const ratio = ours / theirs
		const won = ratio >= 1
		const loss = clamp(0.32 / Math.max(0.35, ratio), 0.05, 0.8)
		for (const squad of squads) {
			const { hp } = unitRule(squad.unit)
			squad.men = Math.max(0, Math.round(squad.men * (1 - loss)))
			squad.health = squad.men * hp
			squad.morale = clamp(squad.morale + (won ? 10 : -30), 10, 100)
			if (won) {
				const taken = Math.round(squad.men * (target.flower ? 0.5 : 0.25))
				squad.captives += taken
				state.captives += taken
			}
		}
		state.squads = state.squads.filter((s) => s.men > 0)
		if (!won) {
			this.tell('lost', expedition.to)
			state.prestige = Math.max(0, state.prestige - 5)
			return
		}
		state.prestige += target.prestige
		if (target.flower) {
			this.tell('flower', expedition.to)
			return
		}
		state.provinces[expedition.to] = {
			status: 'held',
			loyalty: 70,
			burden: 'light',
		}
		this.tell('won', expedition.to)
		if (expedition.to === 'tlatelolco') {
			this.land.claim(COMPOUND.tlatelolco)
			if (!this.world.features.has('tlatelolco'))
				this.world.addFeature('tlatelolco')
		}
	}
}

export const HOME_KINDS = GAME_BUILDINGS.filter((kind) => rule(kind).home)
