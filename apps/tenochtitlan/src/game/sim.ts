import type { City } from '@city/city'
import { groupBy } from '@city/group'
import type { Rect } from '@city/world'

import { CHRONICLE, DATED } from './chronicle'
import type { Omen } from './chronicle'
import {
	embassy,
	priceOf,
	spoils,
	CONDITIONS,
	LEVY,
	PATIENCE,
	PETITION_IDS,
	petitionRule,
	SEAT_RANKS,
	SEATS,
} from './council'
import type { Condition, Petition, Seat, Terms } from './council'
import {
	FEAST_FAVOUR,
	FEAST_IDS,
	feastRule,
	GOD_RULES,
	GODS,
	NEAR_GAIN,
	NEAR_RADIUS,
	WISH,
	WISH_DAYS,
} from './gods'
import type { Feast, God } from './gods'
import { COMPOUND, Land } from './land'
import type { Use } from './land'
import { PROVINCE_IDS, provinceRule } from './provinces'
import type { Province } from './provinces'
import {
	APPETITE,
	buildDays,
	BUILDINGS,
	CALM,
	CARE_DAYS,
	CHAPTERS,
	CHARM,
	CLASSES,
	deedRule,
	DIFFICULTIES,
	GOODS,
	OPENS,
	PRICES,
	RISE,
	ROTA,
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
	workDays,
	workRule,
} from './rules'
import type {
	Amounts,
	Clan,
	Deed,
	DeedRule,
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
import { lessonOf } from './tutorial'
import { battle, mustered, strengthOf, TEMPLE } from './war'
import type { Expedition, Squad } from './war'

export const VERSION = 3

/** Brings a saved game up to date; undefined when it cannot be played. */
export function upgrade(state: State | null): State | undefined {
	if (state?.version !== 2 && state?.version !== VERSION) return undefined
	return {
		...state,
		version: VERSION,
		...(state.version === 2 && { tutor: { off: true } }),
		// The annals of a year used to be marked once for each reign.
		events: state.events.map((key) => key.replace(/^\d-(?=\d{4}-)/, '')),
	}
}

export const MONTH = 20
export const YEAR = 365
/** Real seconds a day lasts at normal speed. */
export const DAY_SECONDS = 0.25
const FOODS = ['maize', 'greens', 'fish'] as const
/** Farms one block of raised fields can keep busy. */
const FARMS_PER_BLOCK = 4
/** Cacao a reign saves in full; the court spends all it takes past twice this. */
const HOARD = 3000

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
	/** Days a fire still lasts. */
	fire?: number
	sick?: { id: Ailment; days: number }
	/** What a gift adds to its mood, and the day it wears off. */
	care?: { points: number; until: number }
	/** Whose temple it is. */
	god?: God
}
/** Bloody flux, chest cough and skin sores: tlaelli, tlatlaciztli, xiyotl. */
export type Ailment = 'flux' | 'cough' | 'sores'
export type WorkState = { stage: number; progress?: number }
export type ProvinceState = {
	status: 'free' | 'held' | 'rebel'
	loyalty: number
	/** An ally sends half, never turns, and lends its warriors. */
	burden: 'light' | 'heavy' | 'ally'
}
const BURDENS = { ally: 0.5, light: 1, heavy: 2 } as const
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
	| 'province'
	| 'tlatelolco'
	| 'room'
	| 'people'
	| 'done'
	| 'wait'
	| 'prestige'
	| 'calm'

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
		| Omen
		| 'dike'
		| 'rains'
		| 'due'
		| 'paid'
		| 'unpaid'
		| 'feast'
		| 'missed'
		| 'wish'
		| 'granted'
		| 'spurned'
		| 'embassy'
		| 'ally'
		| 'insult'
		| 'fallen'
		| 'flower'
		| 'petition'
		| 'lapsed'
	/** What it is about: a work, a technique, a province, a petition… */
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
	gods: Record<God, number>
	/** Feasts the city keeps each year. */
	feasts: Feast[]
	wish?: { god: God; gift: Amounts; until: number }
	prestige: number
	unrest: number
	captives: number
	tax: number
	/** Which of `ROTA` the wards work. */
	rota: number
	/** Days people still remember the last feast. */
	festival: number
	/** Days the fields still fail. */
	dearth: number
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
	embassy?: { to: Province; until: number }
	/** Seconds the enemy has held the foot of the great temple. */
	siege: number
	nextId: number
	news: News[]
	petition?: { id: Petition; until: number }
	council?: Partial<Record<Seat, number>>
	/** Towns beaten and waiting to hear their terms, oldest first. */
	verdicts?: Province[]
	/** First day the city can do each kind of deed again. */
	next?: Partial<Record<DeedRule['turn'], number>>
	/** `base` is what stood when the tutorial was started over. */
	tutor?: {
		off?: true
		met?: true
		base?: Partial<Record<GameBuilding | 'blocks', number>>
	}
}

/** Why a home feels as it does. */
export type Reason = {
	id:
		| Need
		| 'tax'
		| 'rota'
		| 'festival'
		| 'prestige'
		| 'near'
		| 'charm'
		| 'unrest'
		| 'sick'
		| 'fire'
		| 'care'
	points: number
}
export type LedgerRow = {
	from: GameBuilding | 'meals' | 'homes' | 'trade' | 'tribute'
	amount: number
}

export type Alert = {
	id:
		| 'hungry'
		| 'cacao'
		| 'timber'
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
	magueyes: 2,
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
			greens: 30,
			fish: 60,
			timber: 110,
			stone: 70,
			lime: 40,
			maguey: 20,
			weapons: 8,
		},
		gods: Object.fromEntries(GODS.map((god) => [god, 40])) as Record<
			God,
			number
		>,
		feasts: ['etzalcualiztli', 'panquetzaliztli'],
		prestige: 0,
		unrest: 0,
		captives: 0,
		tax: 1,
		rota: 1,
		festival: 0,
		dearth: 0,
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
	/** What the routes bring in cacao a month, as smooth as `rates`. */
	traded = 0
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
	/** Buildings that gain from what stands beside them. */
	private readonly company = new Set<number>()
	private readonly charm = new Map<number, number>()
	readonly conditions = new Set<Condition>()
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
		if (this.land.claimed.has(COMPOUND.tlatelolco))
			this.world.addFeature('tlatelolco')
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
			250 + this.rank('calpixqui') * 150,
		)
	}

	get routeSlots() {
		const works = this.finished().reduce(
			(sum, id) => sum + (workRule(id).routes ?? (workRule(id).lays ? 1 : 0)),
			0,
		)
		return this.state.buildings.reduce(
			(sum, b) => sum + (b.built === 1 ? (rule(b.kind).routes ?? 0) : 0),
			1 + works + this.rank('pochtecatl'),
		)
	}

	/** Day of the year, from 0. */
	get dayOfYear() {
		return this.state.day % YEAR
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

	/** Takes in bought goods, past what the stores hold, so none are lost. */
	receive(goods: Amounts) {
		for (const [id, count] of entries(goods)) this.state.stocks[id] += count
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
		const needs = site ?? makes?.site
		const off = needs ?? 'land'
		if (ground?.kind !== 'lot' || !plot || plot === 'plaza') return off
		if (!this.world.isClear(rect)) return 'taken'
		if (!this.world.canPlace(rect)) return off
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
			...(kind === 'temple' && { god: this.neglected }),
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

	/** What comes back when a building is taken down. */
	refund(id: number): Amounts {
		const building = this.state.buildings.find((b) => b.id === id)
		if (!building) return {}
		return Object.fromEntries(
			entries<Stock, number>(rule(building.kind).cost).map(([good, count]) => [
				good,
				Math.floor(count * 0.4),
			]),
		)
	}

	demolish(id: number, goods = this.refund(id)) {
		const { buildings, stocks } = this.state
		const index = buildings.findIndex((b) => b.id === id)
		if (index === -1) return
		for (const [good, count] of entries<Stock, number>(goods))
			stocks[good] += count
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
			if (block >= 0) this.land.claim(block)
			const size =
				id === 'templo-mayor'
					? TEMPLE_STAGES[Math.max(0, stage - (progress === undefined ? 1 : 0))]
					: undefined
			const looks = {
				built: progress,
				...(size !== undefined && { size }),
				...(size !== undefined && stage && { core: TEMPLE_STAGES[stage - 1] }),
			} as { built?: number; size?: number; core?: number }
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
		const { chapter, after, staffed, work, held, pays = {} } = techRule(id)
		const { buildings, works, provinces, research } = this.state
		if (this.has(id)) return 'done'
		if (chapter > this.state.chapter) return 'chapter'
		if (after?.some((tech) => !this.has(tech))) return 'tech'
		if (work && !works[work]?.stage) return 'works'
		if (held && provinces[held].status !== 'held') return 'province'
		if (staffed) {
			const shops = buildings.filter((b) => b.kind === staffed && b.built === 1)
			if (!shops.length) return 'works'
			if (!shops.some((b) => b.staff)) return 'people'
		}
		// Leaving a study gives its goods back.
		const back = research ? (techRule(research.id).pays ?? {}) : {}
		const short = entries(pays).some(
			([good, amount]) =>
				this.state.stocks[good] + (back[good] ?? 0) < (amount ?? 0),
		)
		return short ? 'cost' : undefined
	}

	study(id: Tech) {
		const { research } = this.state
		if (research?.id === id) return undefined
		const refusal = this.checkTech(id)
		if (refusal) return refusal
		if (research) this.receive(techRule(research.id).pays ?? {})
		this.pay(techRule(id).pays ?? {})
		this.state.research = { id, done: 0 }
		return undefined
	}

	/** Points of learning a month. */
	get learning() {
		const works = this.finished().reduce(
			(sum, id) => sum + (workRule(id).learning ?? 0),
			0,
		)
		return (
			this.boon('quetzalcoatl') *
			(2 +
				works +
				this.state.buildings.reduce(
					(sum, b) =>
						sum +
						(b.kind === 'telpochcalli' || b.kind === 'cuicacalli'
							? b.staff * 0.6
							: 0),
					0,
				) *
					(this.has('schools') ? 1.5 : 1))
		)
	}

	setRoutes(routes: TradeRoute[]) {
		this.state.routes = routes.slice(0, this.routeSlots)
	}

	/** Gods the city already keeps a cult of. */
	get pantheon() {
		return GODS.filter((god) => GOD_RULES[god].chapter <= this.state.chapter)
	}

	private get neglected() {
		const { gods } = this.state
		return this.pantheon.reduce((a, b) => (gods[b] < gods[a] ? b : a))
	}

	/** How the gods look on the city, taken together. */
	get favour() {
		const { pantheon } = this
		return (
			pantheon.reduce((sum, god) => sum + this.state.gods[god], 0) /
			pantheon.length
		)
	}

	private please(gods: readonly God[], points: number) {
		for (const god of gods)
			this.state.gods[god] = clamp(this.state.gods[god] + points, 0, 100)
	}

	/** What a god's pleasure or anger does to the work under its care. */
	boon(god: God) {
		if (!this.pantheon.includes(god)) return 1
		if (this.state.gods[god] > 70) return 1.15
		return this.state.gods[god] < 20 && this.state.difficulty !== 'calm'
			? 0.85
			: 1
	}

	dedicate(id: number, god: God) {
		const temple = this.state.buildings.find((b) => b.id === id)
		if (temple?.kind !== 'temple' || !this.pantheon.includes(god)) return
		temple.god = god
		this.stale = true
	}

	/** Scales an amount given for a hundred people to the city. */
	private forAll(amounts: Amounts, thrift = 1): Amounts {
		const size = Math.max(1, this.people / 100) * thrift
		return Object.fromEntries(
			entries(amounts).map(([good, count]) => [good, Math.ceil(count * size)]),
		)
	}

	feastCost(id: Feast): Amounts {
		const { cost } = feastRule(id)
		return this.forAll(
			this.state.chapter ? { ...cost, copal: 0.3 } : cost,
			1 - this.rank('priest') * 0.2,
		)
	}

	/** Gods of a feast the city already honours. */
	feastGods(id: Feast) {
		return feastRule(id).gods.filter((god) => this.pantheon.includes(god))
	}

	keepFeast(id: Feast, keep: boolean) {
		this.state.feasts = FEAST_IDS.filter((feast) =>
			feast === id ? keep : this.state.feasts.includes(feast),
		)
	}

	private feasts() {
		const { state, dayOfYear } = this
		const id = state.feasts.find(
			(feast) => feastRule(feast).veintena * MONTH === dayOfYear,
		)
		if (!id) return
		const cost = this.feastCost(id)
		const gods = this.feastGods(id)
		if (!this.affords(cost)) {
			this.please(gods, -5)
			this.tell('missed', id)
			return
		}
		this.pay(cost)
		this.please(gods, FEAST_FAVOUR)
		state.festival = MONTH * 2
		state.unrest = Math.max(0, state.unrest - 5 - (feastRule(id).calms ?? 0))
		this.tell('feast', id)
	}

	private wishes() {
		const { state } = this
		const { wish } = state
		if (lessonOf(this)) {
			if (wish) wish.until++
			return
		}
		if (wish) {
			if (state.day < wish.until) return
			delete state.wish
			this.please([wish.god], WISH.spurned)
			this.tell('spurned', wish.god)
			return
		}
		if (state.day - state.since < 60 || this.roll() > 0.006) return
		const { pantheon } = this
		const god = pantheon[Math.floor(this.roll() * pantheon.length)]!
		state.wish = {
			god,
			gift: this.forAll(GOD_RULES[god].gift),
			until: state.day + WISH_DAYS,
		}
		this.tell('wish', god)
	}

	grant(): Refusal | undefined {
		const { wish } = this.state
		if (!wish) return 'done'
		if (!this.affords(wish.gift)) return 'cost'
		this.pay(wish.gift)
		delete this.state.wish
		this.please([wish.god], WISH.granted)
		this.tell('granted', wish.god)
		return undefined
	}

	/** Gives the captives to the gods, as the state religion demanded. */
	offer() {
		const { state } = this
		if (!state.captives) return 'people'
		this.please(['huitzilopochtli'], state.captives * 0.8)
		state.prestige += state.captives * 0.2
		for (const province of Object.values(state.provinces))
			province.loyalty -= province.status === 'held' ? 2 : 0
		state.captives = 0
		return undefined
	}

	// Citizens

	private caring({ care }: Placed) {
		return Boolean(care && this.state.day < care.until)
	}

	/** Days until a deed can be done for a home. */
	deedWait(home: Placed, id: Deed) {
		const { turn } = deedRule(id)
		const until = Math.max(
			this.state.next?.[turn] ?? 0,
			turn === 'gift' ? (home.care?.until ?? 0) : 0,
		)
		return Math.max(0, Math.ceil(until - this.state.day))
	}

	checkDeed(home: Placed, id: Deed): Refusal | undefined {
		if (home.people < 1) return 'people'
		if (id === 'heal' && !home.sick) return 'done'
		if (this.deedWait(home, id)) return 'wait'
		if (id === 'hear' && this.state.unrest < CALM) return 'calm'
		return this.affords(deedRule(id).cost(home.people)) ? undefined : 'cost'
	}

	doDeed(home: Placed, id: Deed) {
		const refusal = this.checkDeed(home, id)
		if (refusal) return refusal
		const { state } = this
		const { turn, wait, cost, care } = deedRule(id)
		this.pay(cost(home.people))
		state.next = { ...state.next, [turn]: state.day + wait }
		if (care) home.care = { points: care, until: state.day + CARE_DAYS }
		if (id === 'heal') delete home.sick
		if (id === 'hear') state.unrest = Math.max(0, state.unrest - 3)
		if (id === 'offer') this.please(['huitzilopochtli'], 2)
		return undefined
	}

	/** Ends the tutorial, starts it over from the city as it stands, or notes that a citizen was met. */
	teach(how: 'off' | 'again' | 'met') {
		const { state } = this
		if (how === 'off') state.tutor = { off: true }
		else if (how === 'met') state.tutor = { ...state.tutor, met: true }
		else {
			const base: NonNullable<State['tutor']>['base'] = {
				blocks: state.blocks.length,
			}
			for (const { kind } of state.buildings) base[kind] = (base[kind] ?? 0) + 1
			state.tutor = { base }
		}
	}

	setTax(level: number) {
		this.state.tax = clamp(level, 0, 2)
	}

	setRota(level: number) {
		this.state.rota = clamp(level, 0, ROTA.length - 1)
		this.assign()
	}

	setBurden(id: Province, burden: ProvinceState['burden']) {
		this.state.provinces[id].burden = burden
	}

	// The council, petitions and beaten towns

	rank(seat: Seat) {
		return this.state.council?.[seat] ?? 0
	}

	/** Offices the ruler may still fill: one for every reign begun. */
	get seats() {
		return (
			this.state.chapter - SEATS.reduce((sum, seat) => sum + this.rank(seat), 0)
		)
	}

	appoint(seat: Seat): Refusal | undefined {
		const rank = this.rank(seat)
		if (this.seats < 1) return 'chapter'
		if (rank >= SEAT_RANKS) return 'done'
		this.state.council = { ...this.state.council, [seat]: rank + 1 }
		return undefined
	}

	private petitions() {
		const { state } = this
		if (lessonOf(this)) {
			if (state.petition) state.petition.until++
			return
		}
		if (state.petition) {
			if (state.day < state.petition.until) return
			this.tell('lapsed', state.petition.id)
			this.decide(1)
			return
		}
		if (this.chronicled()) return
		if (state.day - state.since < 60 || this.roll() > 0.007) return
		const open = PETITION_IDS.filter(
			(id) =>
				!DATED.has(id) &&
				this.fits(id) &&
				!state.events.includes(`${state.chapter}-${id}`),
		)
		const id = open[Math.floor(this.roll() * open.length)]
		if (!id) return
		state.events.push(`${state.chapter}-${id}`)
		this.hear(id)
	}

	private fits(id: Petition) {
		const { from, to, since = 0, held, unheld, empire } = petitionRule(id)
		const { chapter, provinces } = this.state
		return (
			chapter >= from &&
			chapter <= to &&
			this.year >= since &&
			(!held || provinces[held].status === 'held') &&
			(!unheld || provinces[unheld].status !== 'held') &&
			(!empire || this.held().length > 0)
		)
	}

	private hear(id: Petition) {
		this.state.petition = { id, until: this.state.day + PATIENCE }
		this.tell('petition', id)
	}

	/** Brings the petition the annals set in this season, if one is due. */
	private chronicled() {
		for (const entry of CHRONICLE)
			if (
				'petition' in entry &&
				this.due(entry, entry.petition) &&
				this.fits(entry.petition)
			) {
				this.hear(entry.petition)
				return true
			}
		return false
	}

	/** True once, when a year and day of the annals come. */
	private due({ year, day }: { year: number; day: number }, id: string) {
		if (this.year !== year || this.dayOfYear < day) return false
		return this.first(`${year}-${id}`)
	}

	answer(choice: 0 | 1): Refusal | undefined {
		const { petition } = this.state
		if (!petition) return 'done'
		const effect = petitionRule(petition.id).choices[choice]
		if (!this.affords(priceOf(effect))) return 'cost'
		this.decide(choice)
		return undefined
	}

	private decide(choice: 0 | 1) {
		const { state } = this
		const {
			goods = {},
			people = 0,
			favour = 0,
			prestige = 0,
			unrest = 0,
			loyalty = 0,
			raid,
			takes,
		} = petitionRule(state.petition!.id).choices[choice]
		delete state.petition
		for (const [good, count] of entries<Stock, number>(goods))
			this.gain(good, count)
		this.please(this.pantheon, favour)
		state.prestige = Math.max(0, state.prestige + prestige)
		state.unrest = clamp(state.unrest + unrest, 0, 100)
		for (const id of this.held()) {
			const province = state.provinces[id]
			province.loyalty = clamp(province.loyalty + loyalty, 0, 100)
		}
		this.move('macehualtin', people)
		if (takes) this.befriend(takes)
		if (raid) this.raid(raid)
	}

	private gain(good: Stock, count: number) {
		const { stocks } = this.state
		const most =
			good === 'cacao' ? Infinity : Math.max(this.capacity, stocks[good])
		stocks[good] = clamp(stocks[good] + count, 0, most)
	}

	/** Settles people in free rooms of their class, or takes them away. */
	private move(kind: SocialClass, count: number) {
		for (const [home, moved] of this.moves(kind, count)) home.people += moved
	}

	/** How many of those who would come or go really do. */
	moved(count: number) {
		return this.moves('macehualtin', count).reduce((sum, [, n]) => sum + n, 0)
	}

	private moves(kind: SocialClass, count: number) {
		const list: [home: Placed, moved: number][] = []
		let left = count
		for (const home of this.state.buildings) {
			const { home: dwelling } = rule(home.kind)
			if (dwelling?.class !== kind || home.built < 1) continue
			const moved = clamp(
				left,
				-home.people * 0.5,
				Math.max(0, dwelling.people - home.people),
			)
			list.push([home, moved])
			left -= moved
		}
		return list
	}

	impose(terms: Terms) {
		const { state } = this
		const id = state.verdicts?.shift()
		if (!id) return
		const province = state.provinces[id]
		if (province.status !== 'held') return
		if (terms === 'ally') {
			province.burden = 'ally'
			province.loyalty = 100
		}
		if (terms === 'sack') {
			const { goods, captives } = spoils(id)
			for (const [good, count] of entries<Stock, number>(goods))
				this.gain(good, count)
			state.captives += captives
			province.loyalty = 35
			for (const other of this.held())
				if (other !== id) state.provinces[other].loyalty -= 3
		}
	}

	checkEmbassy(id: Province): Refusal | undefined {
		const { state } = this
		const { chapter, flower } = provinceRule(id)
		const { cost, prestige } = embassy(id)
		if (flower || state.provinces[id].status === 'held') return 'done'
		if (chapter > state.chapter) return 'chapter'
		if (state.embassy) return 'wait'
		if (state.prestige < prestige) return 'prestige'
		return this.affords(cost) ? undefined : 'cost'
	}

	sendEmbassy(id: Province) {
		const refusal = this.checkEmbassy(id)
		if (refusal) return refusal
		const { cost, days } = embassy(id)
		this.pay(cost)
		this.state.embassy = { to: id, until: this.state.day + days }
		this.tell('embassy', id)
		return undefined
	}

	private embassies() {
		const { embassy: sent, day } = this.state
		if (!sent || day < sent.until) return
		delete this.state.embassy
		if (this.state.provinces[sent.to].status !== 'held') this.befriend(sent.to)
	}

	/** Warriors the allies add to a campaign. */
	get allied() {
		return this.held().reduce(
			(sum, id) =>
				sum +
				(this.state.provinces[id].burden === 'ally'
					? provinceRule(id).strength * LEVY
					: 0),
			0,
		)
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

	/** Commoners rose to the eagle warriors by the captives they took. */
	checkRise(squad: Squad): Refusal | undefined {
		const { class: kind, mode } = unitRule(squad.unit)
		const { chapter, tech, from, cost } = unitRule('eagle')
		if (
			squad.side !== 'mexica' ||
			squad.away ||
			kind !== 'macehualtin' ||
			mode !== 'walk'
		)
			return 'done'
		if (squad.captives < RISE) return 'people'
		if (chapter > this.state.chapter) return 'chapter'
		if (tech && !this.has(tech)) return 'tech'
		if (!this.quarters(from)) return 'works'
		return this.affords(cost) ? undefined : 'cost'
	}

	rise(squad: Squad) {
		const refusal = this.checkRise(squad)
		if (refusal) return refusal
		const { cost, hp, men } = unitRule('eagle')
		this.pay(cost)
		// The few past a full squad go home.
		this.move('macehualtin', Math.max(0, squad.men - men))
		squad.unit = 'eagle'
		squad.risen = true
		squad.men = Math.min(squad.men, men)
		squad.health = squad.men * hp
		return undefined
	}

	/** Squads without a youth house go home, the newest first. */
	private billet() {
		const own = mustered(this)
		for (const { id } of own
			.slice(Math.min(this.armySlots, own.length))
			.filter(({ away }) => !away))
			this.disband(id)
	}

	disband(id: number) {
		const squad = this.state.squads.find((s) => s.id === id)
		if (!squad || squad.side !== 'mexica') return
		this.state.squads = this.state.squads.filter((s) => s !== squad)
		this.move(
			squad.risen ? 'macehualtin' : unitRule(squad.unit).class,
			squad.men,
		)
	}

	checkMarch(ids: number[], to: Province): Refusal | undefined {
		if (provinceRule(to).chapter > this.state.chapter) return 'chapter'
		if (this.state.provinces[to].status === 'held') return 'done'
		if (!this.mustered(ids).length) return 'people'
		if (this.state.expeditions.some((e) => e.to === to)) return 'wait'
		return this.affords(this.supplies(ids, to)) ? undefined : 'cost'
	}

	/** Those of the city's squads that are alive and at home. */
	mustered(ids: number[]) {
		return this.state.squads.filter(
			(s) => s.side === 'mexica' && !s.away && ids.includes(s.id),
		)
	}

	/** Toasted maize the porters carry. */
	supplies(ids: number[], to: Province): Amounts {
		const men = this.mustered(ids).reduce((sum, s) => sum + s.men, 0)
		return { maize: Math.ceil((men * provinceRule(to).march) / 60) }
	}

	march(ids: number[], to: Province) {
		const refusal = this.checkMarch(ids, to)
		if (refusal) return refusal
		this.pay(this.supplies(ids, to))
		const squads = this.mustered(ids)
		const { march } = provinceRule(to)
		this.state.expeditions.push({
			to,
			squads: squads.map((s) => s.id),
			arrives: this.state.day + march,
			returns: this.state.day + march * 2,
		})
		for (const squad of squads) {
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
		this.assign()
		this.judge()
		this.produce()
		const fed = this.feed()
		this.earn()
		if (state.day % 5 === 0) this.settle(fed)
		this.believe()
		this.learn()
		if (state.day % MONTH === 0) this.month()
		const taken = Math.max(0, state.stocks.cacao - before.cacao)
		state.stocks.cacao -= taken * this.splendour
		this.billet()
		this.misfortune()
		this.campaigns()
		this.embassies()
		this.annals()
		this.feasts()
		this.wishes()
		this.petitions()
		this.goals()
		for (const id of [...GOODS, 'cacao'] as const) {
			const rate = (state.stocks[id] - before[id]) * MONTH
			this.rates[id] += (rate - this.rates[id]) * 0.12
		}
	}

	private get underway() {
		return entries(this.state.works).filter(
			([, work]) => work.progress !== undefined,
		)
	}
	/** Days' worth of work done in a day on each of so many great works. */
	private workPace(works: number) {
		return (
			((this.has('masonry') ? 1.3 : 1) * ROTA[this.state.rota]!.pace) /
			Math.sqrt(works)
		)
	}
	/** Days until a work is done at the pace of today, if begun now or before. */
	daysLeft(id: Work) {
		const { stage = 0, progress } = this.state.works[id] ?? {}
		const works = this.underway.length + (progress === undefined ? 1 : 0)
		return Math.ceil(
			((1 - (progress ?? 0)) * workDays(id, stage)) / this.workPace(works),
		)
	}

	/** Days until a building stands. */
	daysToBuild({ kind, built }: Pick<Placed, 'kind' | 'built'>) {
		return Math.ceil((1 - built) * buildDays(kind))
	}

	private construct() {
		const { state } = this
		for (const building of state.buildings)
			if (building.built < 1) {
				building.built = Math.min(
					1,
					building.built + 1 / buildDays(building.kind),
				)
				const id = this.placed.get(building.id)!
				if (building.built === 1) {
					this.world.update(id, { built: undefined } as object)
					this.stale = true
				} else if (state.day % 3 === 0)
					this.world.update(id, { built: building.built })
			}
		const works = this.underway
		const pace = this.workPace(works.length)
		for (const [id, work] of works) {
			work.progress = Math.min(
				1,
				work.progress! + pace / workDays(id, work.stage),
			)
			if (work.progress < 1) {
				const standing = this.standing.get(id)
				if (standing !== undefined && state.day % 4 === 0)
					this.world.update(standing, { built: work.progress })
				continue
			}
			work.stage++
			delete work.progress
			state.prestige += workRule(id).prestige
			this.raise(id, work)
			const site = this.site(id)
			this.tell('work', id, site && [site.x, site.z])
		}
	}

	/** Notes the conditions the whole city is under. */
	private judge() {
		const { prestige, unrest } = this.state
		const { have, need } = this.workers.macehualtin
		const { people, favour } = this
		const now: Record<Condition, boolean> = {
			plenty: people > 0 && this.larder > people * APPETITE * 4,
			devout: favour > 75,
			content: people > 0 && this.mood > 66,
			renown: prestige > 200,
			shunned: favour < 15,
			restless: unrest > 40,
			thieves: have > need * 1.6 + 60,
		}
		this.conditions.clear()
		for (const id of Object.keys(CONDITIONS) as Condition[])
			if (now[id]) this.conditions.add(id)
	}

	/** How far a building is felt, in metres. */
	reach(kind: GameBuilding) {
		const { serves, charm, near } = rule(kind)
		const spread = serves?.need === 'water' && this.has('channels') ? 1.3 : 1
		return serves ? serves.radius * spread : (charm?.radius ?? near?.radius)
	}

	/** Works out who is within reach of which service. */
	private survey() {
		this.stale = false
		const room = FARMS_PER_BLOCK + (this.has('chinampas') ? 1 : 0)
		this.cover.clear()
		const farms = groupBy(
			this.state.buildings.filter((b) => b.kind === 'farm'),
			(b) => this.land.blockAt(b.x, b.z),
		)
		this.fields = new Map(
			[...farms.values()].flatMap((shared) =>
				shared.map((b) => [b.id, Math.min(1, room / shared.length)]),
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
			if (serves && building.built === 1)
				serve(building, building, {
					need: serves.need,
					radius: this.reach(building.kind)!,
				})
		}
		for (const id of this.finished()) {
			const { serves } = workRule(id)
			const site = this.site(id)
			if (serves && site) serve(id, site, serves)
		}
		this.company.clear()
		this.charm.clear()
		for (const building of this.state.buildings) {
			const { charm } = rule(building.kind)
			if (this.hasCompany(building.kind, building))
				this.company.add(building.id)
			if (!charm || building.built < 1) continue
			for (const home of homes)
				if (Math.hypot(home.x - building.x, home.z - building.z) < charm.radius)
					this.charm.set(
						home.id,
						Math.min(CHARM, (this.charm.get(home.id) ?? 0) + charm.gain),
					)
		}
	}

	/** Whether a building here would gain from its neighbours. */
	hasCompany(
		kind: GameBuilding,
		at: { id?: number; x: number; z: number; god?: God },
	) {
		const near =
			kind === 'temple'
				? {
						kinds: GOD_RULES[at.god ?? this.neglected]
							.near as readonly string[],
						count: 1,
						radius: NEAR_RADIUS,
					}
				: rule(kind).near
		if (!near) return false
		let left = near.count
		for (const { id, kind: other, x, z, built } of this.state.buildings)
			if (
				id !== at.id &&
				built === 1 &&
				near.kinds.includes(other) &&
				Math.hypot(x - at.x, z - at.z) < near.radius &&
				--left === 0
			)
				return true
		return false
	}

	/** Shares each class's hands out, food first. */
	private assign() {
		const { buildings, stocks } = this.state
		const { capacity } = this
		/** A shop whose stores are full waits behind all the others. */
		const rank = (kind: GameBuilding) => {
			const goods = Object.keys(rule(kind).makes?.out ?? {}) as Good[]
			const full =
				goods.length > 0 && goods.every((good) => stocks[good] >= capacity - 1)
			return (PRIORITY[kind] ?? 4) + (full ? 10 : 0)
		}
		const jobs = buildings
			.filter((b) => rule(b.kind).jobs && b.built === 1)
			.toSorted((a, b) => rank(a.kind) - rank(b.kind))
		for (const kind of CLASSES) {
			let left = this.peopleOf(kind) * ROTA[this.state.rota]!.labour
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

	private skillOf(building: Placed) {
		const { id, kind } = building
		const { clan, dearth } = this.state
		const { conditions } = this
		let skill = 1 + this.rank('calpixqui') * 0.06
		if (this.company.has(id)) skill *= 1 + rule(kind).near!.gain / 100
		if (conditions.has('devout')) skill *= 1.05
		if (conditions.has('content')) skill *= 1.05
		if (conditions.has('shunned')) skill *= 0.92
		if (conditions.has('restless')) skill *= 0.92
		if (kind === 'farm') {
			if (this.has('seedbeds')) skill *= 1.3
			if (dearth) skill *= 0.35
		}
		if (kind === 'farm' || kind === 'fishery') skill *= this.boon('tlaloc')
		if ((kind === 'fishery' || kind === 'saltworks') && this.has('nets'))
			skill *= 1.3
		if (kind === 'woodyard' && this.has('axes')) skill *= 1.3
		if (kind === 'potter' && this.has('kilns')) skill *= 1.4
		if (kind === 'amantla' && this.has('featherwork')) skill *= 1.4
		if (kind === 'armoury' && clan === 'tlacochcalco') skill *= 1.3
		if (kind === 'weaver' && clan === 'cihuatecpan') skill *= 1.3
		if (rule(kind).menu === 'crafts') skill *= this.boon('xipe')
		if (this.brackish(building)) skill *= 0.8
		return kind === 'farm' ? skill * this.fieldShare(id) : skill
	}

	/** Fields to the east take salt from the lake until the dike holds it off. */
	brackish({ kind, x }: Placed) {
		return kind === 'farm' && x > 0 && !this.state.works.dike?.stage
	}

	/** Share of full output a farm gets from the fields it shares. */
	fieldShare(id: number) {
		return this.fields.get(id) ?? 1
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
			const yielded = rate * this.skillOf(building)
			for (const [good, count] of made)
				if (stocks[good] < capacity)
					stocks[good] = Math.min(capacity, stocks[good] + count * yielded)
		}
	}

	get larder() {
		return FOODS.reduce((sum, food) => sum + this.state.stocks[food], 0)
	}

	private get eaters() {
		return mustered(this).reduce((sum, s) => sum + s.men, this.people)
	}

	/** How many times its listed tribute a province sends. */
	dues(id: Province) {
		return (
			BURDENS[this.state.provinces[id].burden] * (this.has('lists') ? 1.2 : 1)
		)
	}

	/** Who makes and who uses a good, a month, the largest first. */
	ledger(good: Good): LedgerRow[] {
		const { state } = this
		const sums = new Map<LedgerRow['from'], number>()
		const add = (from: LedgerRow['from'], count: number) => {
			if (count) sums.set(from, (sums.get(from) ?? 0) + count)
		}
		for (const building of state.buildings) {
			const { makes } = rule(building.kind)
			if (!makes || !building.staff) continue
			add(
				building.kind,
				(makes.out[good] ?? 0) * building.staff * this.skillOf(building),
			)
			add(building.kind, -(makes.in?.[good] ?? 0) * building.staff)
		}
		if ((FOODS as readonly Good[]).includes(good) && this.larder)
			add('meals', (-this.eaters * APPETITE * state.stocks[good]) / this.larder)
		for (const kind of CLASSES)
			add('homes', -(WANTS[kind].uses[good] ?? 0) * this.peopleOf(kind))
		for (const { good: moved, way } of state.routes)
			if (moved === good) add('trade', way === 'buy' ? this.load : -this.load)
		for (const id of this.held())
			add('tribute', (provinceRule(id).tribute[good] ?? 0) * this.dues(id))
		return [...sums]
			.map(([from, count]) => ({ from, amount: count }))
			.toSorted((a, b) => b.amount - a.amount)
	}

	/** Meals for the city and its warriors; returns the share who ate. */
	private feed() {
		const { stocks } = this.state
		const { larder } = this
		const hungry = (this.eaters * APPETITE) / MONTH
		if (hungry <= 0) return 1
		const share = Math.min(1, larder / hungry)
		if (larder > 0)
			for (const food of FOODS) stocks[food] *= 1 - (hungry * share) / larder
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
			}, 0) *
			(this.has('stewards') ? 1.2 : 1) *
			(this.conditions.has('thieves') ? 0.9 : 1)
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
			mustered(this).length *
				SQUAD_UPKEEP *
				(1 - this.rank('tlacateccatl') * 0.15) +
			this.people ** 2 / COURT
		)
	}

	/** Share of the takings the court spends once the city has plenty. */
	get splendour() {
		const { stocks, chapter } = this.state
		return clamp(stocks.cacao / (HOARD * (chapter + 1)) - 1, 0, 1)
	}

	/** Moved by one route in a month. */
	get load() {
		return (
			(ROUTE * (this.has('porters') ? 1.5 : 1) * (this.state.chapter + 2)) / 2
		)
	}

	/** Cacao a month from the provinces. */
	get levies() {
		return this.held().reduce(
			(sum, id) => sum + (provinceRule(id).tribute.cacao ?? 0) * this.dues(id),
			0,
		)
	}

	/** Cacao for ten of a good, with all that makes trade pay better. */
	price(good: Good, way: TradeRoute['way']) {
		const { clan } = this.state
		const thrift =
			(clan === 'chalman' ? 1.2 : 1) *
			(1 + this.rank('pochtecatl') * 0.1) *
			(this.conditions.has('renown') ? 1.1 : 1) *
			this.boon('yacatecuhtli')
		const dearer =
			good === 'finery' && way === 'sell' && this.has('goldwork') ? 1.3 : 1
		const price = PRICES[good][way] * dearer
		return way === 'sell' ? price * thrift : price / thrift
	}

	private earn() {
		const { state, capacity } = this
		const { stocks } = state
		stocks.cacao = Math.max(
			0,
			stocks.cacao + (this.income - this.upkeep) / MONTH,
		)
		const before = stocks.cacao
		const load = this.load / MONTH
		for (const { good, way } of state.routes.slice(0, this.routeSlots)) {
			const price = this.price(good, way) / 10
			if (way === 'sell') {
				const moved = Math.min(load, stocks[good])
				stocks[good] -= moved
				stocks.cacao += moved * price
			} else {
				const moved = Math.min(
					load,
					Math.max(0, capacity - stocks[good]),
					stocks.cacao / price,
				)
				stocks[good] += moved
				stocks.cacao = Math.max(0, stocks.cacao - moved * price)
			}
		}
		this.traded += ((stocks.cacao - before) * MONTH - this.traded) * 0.12
	}

	/** How well one need of a home is met, 0 to 1. */
	meets(home: Placed, need: Need, fed = 1): number {
		const { stocks } = this.state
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
		if (need === 'faith') return best * (0.5 + this.favour / 200)
		if (need === 'market') {
			const uses = entries(WANTS[kind].uses)
			const got = uses.filter(([good]) => stocks[good] > 0.5).length
			return best * (0.4 + (0.6 * got) / uses.length)
		}
		return best
	}

	/** All that lifts or lowers a home's mood, as points out of a hundred. */
	reasons(home: Placed, fed = 1): Reason[] {
		const { state } = this
		const list: Reason[] = []
		const wanted = entries(WANTS[rule(home.kind).home!.class].needs).filter(
			// Early villages do not miss what no one there has seen.
			([need]) => this.expects(need),
		)
		const weight = wanted.reduce((sum, [, share]) => sum + share, 0)
		for (const [need, share] of wanted)
			list.push({
				id: need,
				points: (this.meets(home, need, fed) * share * 82) / weight,
			})
		const add = (id: Reason['id'], points: number) => {
			if (points) list.push({ id, points })
		}
		add('tax', (1 - state.tax) * 14)
		add('rota', ROTA[state.rota]!.mood)
		add('festival', state.festival ? 6 : 0)
		add('prestige', Math.min(6, state.prestige / 80))
		add('near', this.company.has(home.id) ? rule(home.kind).near!.gain : 0)
		add('charm', this.charm.get(home.id) ?? 0)
		add('unrest', -state.unrest / 8)
		add('sick', home.sick ? -15 : 0)
		add('fire', home.fire ? -20 : 0)
		add('care', this.caring(home) ? home.care!.points : 0)
		return list
	}

	/** People come, stay or leave by how well they live. */
	private settle(fed: number) {
		const { state } = this
		this.missing.clear()
		// The first to come to an empty city bring their own food.
		const plenty = this.people < 1 || this.larder > this.people * APPETITE * 0.8
		const pull = this.pull()
		for (const home of state.buildings) {
			const { home: dwelling } = rule(home.kind)
			if (!dwelling || home.built < 1) continue
			for (const [need] of entries(WANTS[dwelling.class].needs))
				if (
					home.people > 1 &&
					this.expects(need) &&
					this.meets(home, need, fed) < 0.3
				) {
					const gap = this.missing.get(need)
					if (gap) gap.count++
					else this.missing.set(need, { count: 1, at: [home.x, home.z] })
				}
			let target = 2
			for (const { points } of this.reasons(home, fed)) target += points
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
		const calm = (this.has('law') ? 1.5 : 1) + this.rank('cihuacoatl') * 0.25
		state.unrest +=
			(anger / calm / this.boon('tezcatlipoca') - state.unrest) * 0.05
	}

	expects(need: Need) {
		const from = { bath: 1, leisure: 1, order: 1, learning: 2, garden: 2 }
		return (from[need as keyof typeof from] ?? 0) <= this.state.chapter
	}

	private pull() {
		const { clan, difficulty, prestige } = this.state
		const { conditions } = this
		// Too few jobs, and word gets round.
		const work =
			(conditions.has('thieves') ? 0.4 : 1) *
			(conditions.has('plenty') ? 1.2 : 1)
		return (
			(work * (clan === 'cihuatecpan' ? 1.25 : 1) * (1 + prestige / 400)) /
			Math.sqrt(DIFFICULTIES[difficulty])
		)
	}

	private believe() {
		const { state } = this
		if (state.festival) state.festival--
		const { pantheon } = this
		const given = zeroes(GODS)
		for (const b of state.buildings)
			if (b.god)
				given[b.god] += b.staff * (this.company.has(b.id) ? NEAR_GAIN : 1)
		for (const id of this.finished()) {
			const { favour = 0, gods = pantheon } = workRule(id)
			for (const god of gods)
				given[god] += (favour * Math.sqrt(state.works[id]!.stage)) / gods.length
		}
		const zeal =
			(this.has('calendar') ? 1.25 : 1) *
			(state.clan === 'yopico' ? 1.2 : 1) *
			(1 + this.rank('priest') * 0.12)
		const owed =
			(1.5 + this.people / 170 + state.chapter * 1.2) / pantheon.length
		for (const god of pantheon) {
			const target = clamp(((given[god] * zeal) / owed) * 62, 0, 100)
			state.gods[god] += (target - state.gods[god]) * 0.005
		}
	}

	private learn() {
		const { research, techs } = this.state
		if (!research) return
		research.done += this.learning / MONTH
		if (research.done < techRule(research.id).cost) return
		techs.push(research.id)
		this.tell('tech', research.id)
		delete this.state.research
		this.stale = true
	}

	private month() {
		const { state } = this
		for (const id of PROVINCE_IDS) {
			const province = state.provinces[id]
			if (province.status !== 'held') continue
			const { burden } = province
			for (const [good, count] of entries(provinceRule(id).tribute))
				this.gain(good, count * this.dues(id))
			const steady =
				(this.has('garrisons') ? 1 : 0) + this.rank('cihuacoatl') * 0.5
			const awe = Math.min(1.5, state.prestige / 250)
			province.loyalty = clamp(
				province.loyalty +
					(burden === 'heavy' ? -3.4 : 0.6) +
					steady +
					awe * 0.4,
				0,
				100,
			)
			if (burden !== 'ally' && province.loyalty < 25 && this.roll() < 0.15) {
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
		if (state.dearth && --state.dearth === 0) this.tell('rains')
		for (const building of state.buildings.slice()) {
			if (building.sick) {
				building.people = Math.max(0, building.people - 0.02 * building.people)
				if (--building.sick.days <= 0) delete building.sick
			}
			if (!building.fire) continue
			const watched = this.orderAt(building)
			if (--building.fire === 0) {
				delete building.fire
				if (this.roll() > 0.45 + watched * 0.5) {
					this.tell('burnt', building.kind, [building.x, building.z])
					this.demolish(building.id, {})
				}
			}
		}
		const { buildings } = state
		if (buildings.length < 12) return
		const chance = (buildings.length / 9000) * harsh
		if (this.roll() < chance / this.boon('tezcatlipoca')) {
			const at = buildings[Math.floor(this.roll() * buildings.length)]!
			if (at.built === 1 && !at.fire && this.roll() > this.orderAt(at) * 0.6) {
				at.fire = 12
				this.tell('fire', at.kind, [at.x, at.z])
			}
		}
		const foul = this.has('sweeping') ? 0.25 : 0.5
		if (state.chapter && this.roll() < chance * foul) {
			const homes = buildings.filter((b) => b.people > 2 && this.prone(b))
			const at = homes[Math.floor(this.roll() * homes.length)]
			if (at) {
				const ailment = this.prone(at)!
				for (const home of homes)
					if (Math.hypot(home.x - at.x, home.z - at.z) < 60)
						this.sicken(home, ailment)
				this.tell('sick', ailment, [at.x, at.z])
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

	/** What the people of a home are likely to fall ill with, if anything. */
	private prone(home: Placed): Ailment | undefined {
		if (this.meets(home, 'water') < 0.3) return 'flux'
		// Xipe Totec sent the sores of the skin, and a vow to him lifted them.
		if (this.boon('xipe') < 1) return 'sores'
		if (this.meets(home, 'bath') >= 0.3) return undefined
		return this.dayOfYear >= 280 ? 'cough' : 'sores'
	}

	private sicken(home: Placed, id: Ailment) {
		const days =
			(this.meets(home, 'bath') < 0.3 ? 25 : 12) / (this.has('healers') ? 2 : 1)
		home.sick = { id, days: Math.ceil(days) }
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

	private once(id: string, after = 0) {
		const { day, since, chapter } = this.state
		return day - since >= after && this.first(`${chapter}-${id}`)
	}

	private first(key: string) {
		const { events } = this.state
		if (events.includes(key)) return false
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
					this.raid(1)
				}
			}
		}
		if (
			state.chapter === 2 &&
			state.provinces.azcapotzalco.status !== 'held' &&
			!state.squads.some(({ side }) => side === 'enemy')
		) {
			if (this.once('siege', 150)) this.raid(2)
			if (this.once('siege-2', 420)) this.raid(4)
		}
	}

	/** Brings what the annals set in this season. */
	private annals() {
		for (const entry of CHRONICLE)
			if ('omen' in entry && this.due(entry, entry.omen))
				this.befall(entry.omen)
	}

	private befall(omen: Omen) {
		const { state } = this
		const harsh = DIFFICULTIES[state.difficulty]
		if (omen === 'flood') {
			this.flood()
			return
		}
		this.tell(omen)
		switch (omen) {
			case 'frost': {
				state.dearth = Math.round(300 * harsh)
				for (const home of state.buildings)
					if (home.people && this.roll() < 0.1) this.sicken(home, 'cough')
				break
			}
			case 'drought': {
				state.dearth = Math.round(200 * harsh)
				break
			}
			case 'locusts': {
				state.stocks.maize *= 0.7
				state.stocks.greens *= 0.7
				break
			}
			case 'rats': {
				state.stocks.maize *= 0.7
				break
			}
			case 'quake': {
				for (const building of state.buildings.slice())
					if (this.roll() < 0.07 * harsh) this.demolish(building.id, {})
				break
			}
			case 'eclipse': {
				this.please(this.pantheon, -6)
				state.unrest = Math.min(100, state.unrest + 6)
				break
			}
			case 'newfire': {
				// Every fire in the valley was put out until the new one was drilled.
				for (const building of state.buildings) delete building.fire
				this.please(this.pantheon, 12)
				state.prestige += 15
				state.festival = MONTH * 2
				break
			}
			default: {
				omen satisfies never
			}
		}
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
			if (this.roll() < 0.12) this.demolish(building.id, {})
		for (const food of FOODS) state.stocks[food] *= 0.4
		this.please(['tlaloc'], -15)
	}

	/** War parties come by any causeway, or else over the water. */
	raid(parties: number) {
		const { state } = this
		if (state.squads.some((s) => s.side === 'enemy')) return
		if (state.difficulty === 'calm') {
			state.prestige = Math.max(0, state.prestige - 8)
			this.tell('insult')
			return
		}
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
				return { now: this.people && Math.floor(this.mood), of: goal.count }
			}
			case 'favour': {
				return { now: Math.floor(this.favour), of: goal.count }
			}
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
		state.prestige += 25
		state.stocks.cacao += CHAPTERS[state.chapter]!.reward
		if (state.chapter === CHAPTERS.length - 1) {
			state.won = true
			return
		}
		state.chapter++
		const day = Math.max(
			state.day,
			(CHAPTERS[state.chapter]!.year - 1325) * YEAR,
		)
		// Those who wait for an answer do not wait out the years between.
		for (const waiting of [state.petition, state.wish])
			if (waiting) waiting.until += day - state.day
		state.day = day
		state.since = day
		this.tell('chapter')
		// Nothing to win by what the city already has.
		state.extras = CHAPTERS[state.chapter]!.extra.flatMap((goal, i) =>
			this.met(goal) ? [i] : [],
		)
		if (state.embassy)
			state.embassy.until = Math.min(state.embassy.until, day + 1)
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
		// An empty city must feed the first ten who come.
		const mouths = Math.max(this.people, this.room && 10)
		if (this.larder < mouths * APPETITE) list.push({ id: 'hungry' })
		const { cacao, timber } = state.stocks
		if (
			cacao < 1 ||
			(this.income < this.upkeep && cacao + this.rates.cacao * 5 < 0)
		)
			list.push({ id: 'cacao' })
		if (
			timber < rule('hut').cost.timber! &&
			this.rates.timber <= 0 &&
			!state.routes.some(({ good, way }) => good === 'timber' && way === 'buy')
		)
			list.push({ id: 'timber' })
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
		if (this.pantheon.some((god) => state.gods[god] < 20))
			list.push({ id: 'favour' })
		if (GOODS.some((good) => state.stocks[good] >= this.capacity))
			list.push({ id: 'full' })
		return list
	}

	/** Everything the great temple's fall costs. */
	sack() {
		const { state } = this
		state.stocks.cacao *= 0.6
		for (const food of FOODS) state.stocks[food] *= 0.6
		this.please(this.pantheon, -25)
		state.prestige = Math.max(0, state.prestige - 20)
		state.unrest = Math.min(100, state.unrest + 25)
		state.squads = state.squads.filter((s) => s.side === 'mexica')
		state.siege = 0
		this.tell('sacked')
	}

	arrive(expedition: Expedition) {
		const { state } = this
		// An embassy may have won the town over while the army was on the road.
		if (state.provinces[expedition.to].status === 'held') return
		const target = provinceRule(expedition.to)
		const squads = state.squads.filter((s) => expedition.squads.includes(s.id))
		const ours =
			squads.reduce((sum, s) => sum + strengthOf(this, s), this.allied) *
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
		this.hold(expedition.to, { loyalty: 70, burden: 'light' })
		;(state.verdicts ??= []).push(expedition.to)
		this.tell('won', expedition.to)
	}

	private befriend(id: Province) {
		this.hold(id, { loyalty: 100, burden: 'ally' })
		this.state.prestige += provinceRule(id).prestige / 2
		this.tell('ally', id)
	}

	private hold(id: Province, terms: Omit<ProvinceState, 'status'>) {
		this.state.provinces[id] = { status: 'held', ...terms }
		if (id !== 'tlatelolco' || this.land.claimed.has(COMPOUND.tlatelolco))
			return
		this.state.blocks.push([COMPOUND.tlatelolco, 'lots'])
		this.land.claim(COMPOUND.tlatelolco)
		this.world.addFeature('tlatelolco')
	}
}
