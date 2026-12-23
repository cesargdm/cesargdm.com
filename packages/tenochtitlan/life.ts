/* oxlint-disable no-bitwise -- poses and what is carried are bit flags */
import { KIND, yardOf } from './crowd'
import type { Zone } from './crowd'
import type { Vec2 } from './geo'
import { createPaths, STROLL, WALK } from './paths'
import type { Paths } from './paths'
import type { Building, BuildingKind, Ground, Rect, World } from './world'

/** Life hours that pass in a second by day; the night goes quicker. */
const DAY_RATE = 30 / 3600
const NIGHT_RATE = 500 / 3600
const NIGHT = [20.5, 4.6] as const
/** Hour at which everyone is asleep, so a day is planned from here. */
const DAWN = 4
/** Metres a second. */
const PACE = 1.15
const PER_HOUR = PACE / DAY_RATE
/** Most people followed at once. */
const MOST = 900

export const TRADES = [
	'infant',
	'child',
	'pupil',
	'novice',
	'elder',
	'homemaker',
	'farmer',
	'builder',
	'porter',
	'matmaker',
	'seller',
	'priest',
	'lord',
	'fisher',
	'salter',
	'steward',
	'woodworker',
	'mason',
	'potter',
	'weaver',
	'armourer',
	'featherworker',
	'merchant',
	'bathkeeper',
	'singer',
	'gardener',
	'judge',
	'watchman',
	'teacher',
	'boatwright',
	'warrior',
	'healer',
	'goldsmith',
	'scribe',
] as const
export type Trade = (typeof TRADES)[number]

export const TASKS = [
	'sleep',
	'atole',
	'eat',
	'drink',
	'work',
	'study',
	'pray',
	'bathe',
	'shop',
	'talk',
	'sing',
	'grind',
	'spin',
	'mend',
	'sweep',
	'firewood',
	'play',
	'rest',
] as const
export type Task = (typeof TASKS)[number]

/** What makes someone do what they do. */
export const REASONS = [
	'night',
	'hunger',
	'thirst',
	'duty',
	'devotion',
	'dirt',
	'market',
	'company',
	'household',
	'age',
] as const
export type Reason = (typeof REASONS)[number]

export const DRIVES = [
	'hunger',
	'thirst',
	'tiredness',
	'devotion',
	'dirt',
	'company',
] as const
export type Drive = (typeof DRIVES)[number]
export type Drives = Record<Drive, number>

/** Share by which each grows in an hour awake; at 1 it cannot wait. */
const GROWTH: Drives = {
	hunger: 1 / 11,
	thirst: 1 / 6,
	tiredness: 1 / 17,
	devotion: 1 / 40,
	dirt: 1 / 60,
	company: 1 / 14,
}

/** Most people ate twice a day; those at heavy work, three times. */
const LABOURERS = new Set<Trade>([
	'farmer',
	'builder',
	'porter',
	'woodworker',
	'mason',
	'boatwright',
])
const growthOf = (drive: Drive, trade: Trade) =>
	GROWTH[drive] * (drive === 'hunger' && LABOURERS.has(trade) ? 1.5 : 1)

export type Need =
	| 'water'
	| 'faith'
	| 'market'
	| 'bath'
	| 'leisure'
	| 'learning'
/** What a building offers those who live within `radius` metres of it. */
export type Service = { need: string; radius: number }

const WORK: Partial<
	Record<BuildingKind, { trade: Trade; hands: number; who?: 'man' | 'woman' }>
> = {
	farm: { trade: 'farmer', hands: 8 },
	fishery: { trade: 'fisher', hands: 7, who: 'man' },
	saltworks: { trade: 'salter', hands: 6 },
	granary: { trade: 'steward', hands: 4, who: 'man' },
	woodyard: { trade: 'woodworker', hands: 8, who: 'man' },
	stoneyard: { trade: 'mason', hands: 10, who: 'man' },
	magueyes: { trade: 'gardener', hands: 5 },
	potter: { trade: 'potter', hands: 5 },
	weaver: { trade: 'weaver', hands: 7, who: 'woman' },
	armoury: { trade: 'armourer', hands: 8, who: 'man' },
	amantla: { trade: 'featherworker', hands: 8 },
	pochteca: { trade: 'merchant', hands: 8 },
	tianquiztli: { trade: 'seller', hands: 8 },
	temple: { trade: 'priest', hands: 4, who: 'man' },
	temazcal: { trade: 'bathkeeper', hands: 3 },
	cuicacalli: { trade: 'singer', hands: 6 },
	garden: { trade: 'gardener', hands: 2 },
	teccalli: { trade: 'judge', hands: 4, who: 'man' },
	watchtower: { trade: 'watchman', hands: 4, who: 'man' },
	telpochcalli: { trade: 'teacher', hands: 6, who: 'man' },
	shipyard: { trade: 'boatwright', hands: 8, who: 'man' },
}
/** Trades lords take. Of these, only the judge's is closed to commoners. */
const LORDLY = new Set<Trade>(['judge', 'priest'])
/** Other callings found under the same roof. */
const BESIDE: Partial<Record<Trade, Trade>> = {
	bathkeeper: 'healer',
	featherworker: 'goldsmith',
	judge: 'scribe',
}

/** Hours between which each trade is at work. */
const SHIFTS: Partial<Record<Trade, readonly [number, number]>> = {
	farmer: [5.4, 14.5],
	fisher: [5, 13],
	priest: [5, 18],
	watchman: [6, 19.5],
	seller: [6.6, 16.5],
	pupil: [7, 15],
	novice: [6, 16],
	scribe: [7, 14],
	singer: [12, 19.5],
	judge: [7, 14],
	lord: [8, 13],
}
const SHIFT = [6.3, 15.5] as const

const HOMES: Partial<Record<BuildingKind, number>> = {
	hut: 3,
	house: 4,
	compound: 6,
	noble: 6,
}

/** Names of men in Nahua censuses and annals; women mostly bore birth order. */
const MEN =
	'Cuauhtli Tototl Yaotl Matlal Nochhuetl Tochtli Coatl Itzcuin Quiauh Tecolotl Zolin Huitzil Cipac Ollin Acol Mazatl Xiuhcozcatl Tepetl Chimal Ocelotl Tlacotl Ehecatl Cozcacuauh Citlal'.split(
		' ',
	)
const BIRTHS = ['Teyacapan', 'Tlaco', 'Teicuh', 'Xoco'] as const
const WOMEN = [...BIRTHS, 'Necahual', 'Papan', 'Xilotl', 'Centehua', ...BIRTHS]

/** Place in the household, seen from the couple who keep it. */
type Role = 'couple' | 'child' | 'parent' | 'sibling'
type Member = {
	role: Role
	woman: boolean
	age: number
	name: string
	/** Sets their own dice apart. */
	key: number
}
/** Years a couple keeps the house before the next one does. */
const TERM = 34

/** Who lives in a home: a couple, their children, and older kin while there is room. */
function membersOf(id: number, size: number, year: number): Member[] {
	const lived = year + chance(id, 1) * TERM
	const term = Math.floor(lived / TERM)
	const into = lived % TERM
	const roll = (key: number, n: number) => chance(id, term, key, n)
	const member = (
		key: number,
		role: Role,
		woman: boolean,
		age: number,
	): Member => ({
		key,
		role,
		woman,
		age: Math.floor(age),
		name: woman
			? WOMEN[Math.floor(roll(key, 1) * WOMEN.length)]!
			: MEN[
					(Math.floor(chance(id, term, 9) * MEN.length) + key * 5) % MEN.length
				]!,
	})
	const man = 20 + roll(0, 2) * 6 + into
	const wife = 16 + roll(1, 2) * 6 + into
	const children = Array.from({ length: 6 }, (_, i) =>
		member(
			i + 6,
			'child',
			roll(i + 6, 3) < 0.5,
			into - 1 - i * 3 - roll(i + 6, 2) * 2,
		),
	)
	// Daughters bore the order of their birth.
	for (const [i, girl] of children.filter(({ woman }) => woman).entries())
		girl.name = BIRTHS[Math.min(i, 3)]!
	// The grown leave to marry, about twenty years old.
	const young = children.filter(({ age }) => age >= 0 && age < 21)
	const elders = [
		member(2, 'parent', true, man + 20 + roll(2, 2) * 4),
		member(3, 'parent', false, man + 22 + roll(3, 2) * 6),
	].filter(({ age }) => age < 74)
	const early = roll(2, 4) < 0.35 ? 1 : 2
	return [
		member(0, 'couple', false, man),
		member(1, 'couple', true, wife),
		...young.slice(0, early),
		...elders.slice(0, 1),
		...young.slice(early),
		...elders.slice(1),
		member(4, 'sibling', false, Math.max(18, man - 2 - roll(4, 2) * 3)),
		member(5, 'sibling', true, Math.max(17, wife - 1 - roll(5, 2) * 3)),
	].slice(0, size)
}

export const KIN = [
	'spouse',
	'parent',
	'child',
	'sibling',
	'grandparent',
	'grandchild',
	'uncle',
	'nephew',
	'inlaw',
] as const
export type Kin = (typeof KIN)[number]
const TIES: Record<Role, Record<Role, Kin>> = {
	couple: {
		couple: 'spouse',
		child: 'child',
		parent: 'parent',
		sibling: 'sibling',
	},
	child: {
		couple: 'parent',
		child: 'sibling',
		parent: 'grandparent',
		sibling: 'uncle',
	},
	parent: {
		couple: 'child',
		child: 'grandchild',
		parent: 'spouse',
		sibling: 'child',
	},
	sibling: {
		couple: 'sibling',
		child: 'nephew',
		parent: 'parent',
		sibling: 'spouse',
	},
}
type Placing = Pick<Member, 'role' | 'woman'>
const marriedIn = ({ role, woman }: Placing) =>
	woman && (role === 'couple' || role === 'sibling')

/** What `other` is to `person`; both live in the same home. */
function kinOf(person: Placing, other: Placing): Kin {
	const tie = TIES[person.role][other.role]
	return tie !== 'spouse' &&
		person.role !== 'child' &&
		other.role !== 'child' &&
		(marriedIn(person) || marriedIn(other))
		? 'inlaw'
		: tie
}

type Area = Rect & { y: number; facing?: number | undefined; still?: boolean }
export type Spot = {
	building?: Building
	/** Where the way on foot ends. */
	door: Vec2
	/** Where they stay; without one they are out of sight indoors. */
	area?: Area
}
export type Leg = {
	task: Task
	reason: Reason
	to: Spot
	/** Hours since midnight, past 24 after it. */
	leaves: number
	arrives: number
	until: number
	/** Wants as they set out. */
	drives: Drives
}
export type Citizen = {
	id: string
	name: string
	woman: boolean
	age: number
	trade: Trade
	noble: boolean
	home: Building
	role: Role
	/** Count from 1 to 13 and which of the twenty signs, from 0. */
	sign: readonly [number, number]
	/** Where they work or learn. */
	post: Building | undefined
	/** Needs that nothing within reach meets. */
	lacks: Need[]
	day: Leg[]
}

const { jar, staff, stick, elder, metate, loom, seller } = KIND
/** Arms and legs: added together. */
export const POSE = { kneel: 1, bend: 2, work: 4, talk: 8, pray: 16 } as const

/** Where someone is on the map this moment, for whoever draws them. */
export type Figure = {
	citizen: Citizen
	leg: Leg
	x: number
	y: number
	z: number
	/** Radians counter-clockwise from the x axis. */
	facing: number
	walking: boolean
	/** Metres walked, which their stride follows. */
	gone: number
	pose: number
	prop: number
	seen: boolean
	/** Sets each person apart. */
	seed: number
}

/** An even spread of numbers from 0 to 1 that only depend on what is asked. */
function chance(...parts: number[]) {
	let hash = 2166136261
	for (const part of parts) {
		hash = Math.imul(hash ^ Math.floor(part), 16777619)
		hash = Math.imul(hash ^ (hash >>> 15), 2246822519)
		hash ^= hash >>> 13
	}
	return (hash >>> 0) / 4294967296
}

const at = (rect: Rect, u: number, v: number): Vec2 => {
	const cos = Math.cos(rect.angle)
	const sin = Math.sin(rect.angle)
	return [rect.x + u * cos + v * sin, rect.z - u * sin + v * cos]
}
const gapTo = ([x, z]: Vec2, [u, v]: Vec2) => Math.hypot(x - u, z - v)

/** What a card about someone says, plain enough to send as JSON. */
export type Portrait = Pick<
	Citizen,
	'id' | 'name' | 'woman' | 'age' | 'trade' | 'noble' | 'lacks' | 'sign'
> & {
	home: BuildingKind
	district: Building['district']
	/** The kind of building or, in 1519, the landmark where they work or learn. */
	post: PlaceName | undefined
	/** The rest of the household. */
	family: (Pick<Citizen, 'id' | 'name' | 'woman' | 'age'> & { kin: Kin })[]
	task: Task
	reason: Reason
	walking: boolean
	drives: Drives
	/** Where they are or are going. */
	place: PlaceName | undefined
}
type PlaceName = { kind: BuildingKind; landmark?: string | undefined }
const nameOf = (building: Building | undefined): PlaceName | undefined =>
	building && { kind: building.kind, landmark: building.landmark }

export type LifeOptions = {
	/** Where people gather in each landmark, by id, and each kind of house. */
	zones: Partial<Record<string, Zone[]>>
	/** Christian year, which gives everyone their age. */
	year: number
	serves: (building: Building) => Service | undefined
	/** Most people followed at once. */
	most?: number
	/** Water sellers in canoes reach every bridge, as they did in 1519. */
	peddlers: boolean
}

/** The front of temples looks west; houses and workshops open to their north. */
function doorOf(building: Building): Vec2 {
	const { kind, landmark, w, d } = building
	return kind === 'temple' || landmark
		? at(building, -w / 2 - 1.2, 0)
		: at(building, 0, -d / 2 - 0.8)
}

function placeIn(
	building: Building,
	zones: Zone[] | undefined,
	roll: number,
	selling = false,
): Spot {
	const fit = zones?.filter((zone) => Boolean(zone.selling) === selling)
	const zone = fit?.[Math.floor(roll * fit.length)] ?? zones?.[0]
	const spot: Spot = { building, door: doorOf(building) }
	if (!zone) return spot
	const { size = 1, angle, base } = building
	const [x, z] = at(building, zone.x * size, zone.z * size)
	spot.area = {
		x,
		z,
		w: zone.w * size,
		d: zone.d * size,
		angle,
		y: base + (zone.y ?? 0) * size,
		facing: zone.facing === undefined ? undefined : zone.facing + angle,
		still: selling,
	}
	return spot
}

/** Plans one person's day from what they need and the rules they live by. */
export function planDay(
	person: Pick<Citizen, 'age' | 'trade' | 'woman'>,
	day: number,
	places: {
		home: Spot
		work?: Spot | undefined
		school?: Spot | undefined
	} & Partial<Record<Need, Spot>>,
	roll: (n: number) => number,
): Leg[] {
	const { age, trade, woman } = person
	const legs: Leg[] = []
	const drives: Drives = {
		hunger: 0.1 + roll(1) * 0.15,
		thirst: 0.4 + roll(2) * 0.2,
		tiredness: 0.05,
		devotion: roll(day * 7 + 3),
		dirt: roll(day * 7 + 4),
		company: 0.2 + roll(5) * 0.4,
	}
	const grown = age >= 15
	const small = age < 7
	const rises = DAWN + 0.6 + roll(6) * 0.8 + (grown ? 0 : 0.9)
	const retires = NIGHT[0] - (grown ? 0.2 : 1.4) - roll(7) * 0.9
	const shift = SHIFTS[trade] ?? SHIFT
	const learns = trade === 'pupil' || trade === 'novice'
	const duty = learns
		? places.school
		: trade === 'child'
			? undefined
			: places.work
	const shifted = roll(8) * 0.6
	// A market fell every fifth day, and each household went.
	const shops = grown && (day + Math.floor(roll(9) * 5)) % 5 === 0
	let shopped = !shops || !places.market
	let sung = false
	let fasting = true
	let now = DAWN
	let from = places.home

	const go = (
		task: Task,
		reason: Reason,
		to: Spot,
		hours: number,
		meets?: Drive,
	) => {
		const crow = gapTo(from.door, to.door)
		const [dx, dz] = [to.door[0] - from.door[0], to.door[1] - from.door[1]]
		// Streets run square to each other, so a walk is seldom straight.
		const walk = (crow * 0.4 + (Math.abs(dx) + Math.abs(dz)) * 0.65) / PER_HOUR
		const arrives = now + (to === from ? 0.02 : walk + 0.03)
		const until = Math.max(arrives, Math.min(28, arrives + hours))
		legs.push({
			task,
			reason,
			to,
			leaves: now,
			arrives,
			until,
			drives: { ...drives },
		})
		for (const drive of DRIVES)
			drives[drive] = Math.min(
				1,
				drives[drive] + growthOf(drive, trade) * (until - now),
			)
		if (meets) drives[meets] = meets === 'hunger' ? 0.05 : 0
		// They drink with every meal, and seldom eat alone.
		if (meets === 'hunger') {
			drives.thirst = Math.min(drives.thirst, 0.2)
			drives.company /= 2
		}
		now = until
		from = to
	}

	go('sleep', 'night', places.home, rises - DAWN)
	drives.tiredness = 0
	// oxlint-disable-next-line no-unmodified-loop-condition -- `go` moves it on
	while (now < 27.9) {
		const n = legs.length * 11 + 20
		const { home } = places
		if (now >= retires || drives.tiredness >= 0.98) {
			go('sleep', 'night', home, 28 - now, 'tiredness')
			continue
		}
		const onDuty = duty && now >= shift[0] + shifted && now < shift[1] - 0.4
		if (drives.hunger > 0.62) {
			// Those at work eat the tortillas they brought.
			go(
				fasting ? 'atole' : 'eat',
				'hunger',
				onDuty && from === duty ? from : home,
				0.4,
				'hunger',
			)
			fasting = false
		} else if (drives.thirst > 0.7) {
			const water = small || !places.water ? home : places.water
			go('drink', 'thirst', water, 0.12, 'thirst')
		} else if (onDuty) {
			const wait = Math.min(
				(0.72 - drives.thirst) / GROWTH.thirst,
				(0.64 - drives.hunger) / growthOf('hunger', trade),
				shift[1] - now,
			)
			const task = learns ? 'study' : 'work'
			go(task, 'duty', duty, Math.max(0.3, wait))
		} else if (drives.devotion > 0.8 && places.faith && !small)
			go('pray', 'devotion', places.faith, 0.35, 'devotion')
		else if (!shopped && now > 8) {
			shopped = true
			go('shop', 'market', places.market!, 0.6 + roll(n) * 0.5)
		} else if (drives.dirt > 0.8 && places.bath && now > 13 && !small)
			go('bathe', 'dirt', places.bath, 0.7, 'dirt')
		else if (
			// The young learnt songs and dances from sunset at the house of song.
			!sung &&
			places.leisure &&
			now > 16.5 &&
			age >= 12 &&
			(age < 21 || roll(n) < 0.25)
		) {
			sung = true
			go('sing', 'company', places.leisure, 1.6, 'company')
		} else if (drives.company > 0.6 && !small && now > 9)
			go(
				'talk',
				'company',
				places.market ?? home,
				0.5 + roll(n) * 0.6,
				'company',
			)
		else if (!grown && (small || now > 15 || roll(n) < 0.3))
			go('play', 'age', home, 0.6 + roll(n) * 0.8, 'company')
		else if (!grown && !woman) {
			// Boys fetched firewood, and from about eleven went with their father.
			if (age > 10 && places.work && roll(n + 1) < 0.6)
				go('work', 'household', places.work, 1.5)
			else go('firewood', 'household', home, 0.7 + roll(n) * 0.5)
		} else if (!grown && (age < 12 || roll(n + 1) < 0.4))
			go('sweep', 'household', home, 0.4 + roll(n) * 0.4)
		else if (trade === 'elder' && roll(n) < 0.7)
			go('rest', 'age', home, 0.8 + roll(n + 1))
		else
			go(
				woman ? (now < 9 || now > 16 ? 'grind' : 'spin') : 'mend',
				'household',
				home,
				0.5 + roll(n) * 0.7,
			)
	}
	return legs
}

const POSES: Record<Task, number> = {
	sleep: 0,
	atole: POSE.kneel,
	eat: POSE.kneel,
	drink: POSE.bend,
	work: POSE.work,
	study: POSE.kneel,
	pray: POSE.pray,
	bathe: 0,
	shop: POSE.talk,
	talk: POSE.talk,
	sing: POSE.pray,
	grind: POSE.kneel | POSE.bend | POSE.work,
	spin: POSE.kneel | POSE.work,
	mend: POSE.kneel | POSE.work,
	sweep: POSE.bend | POSE.work,
	firewood: POSE.bend | POSE.work,
	play: 0,
	rest: POSE.kneel,
}
const BENT = new Set<Trade>(['farmer', 'gardener', 'salter', 'builder'])
const SEATED = new Set<Trade>([
	'weaver',
	'potter',
	'featherworker',
	'armourer',
	'matmaker',
	'seller',
	'judge',
	'goldsmith',
	'scribe',
])

/** Someone on their way: the corners of it and the metres to each. */
type Track = { leg: Leg; points: Vec2[]; reach: number[] }
type Resident = Figure & {
	track?: Track | undefined
	/** Seconds since the ground under them was looked up. */
	lift: number
	/** Place among those of the house. */
	nth: number
	/** Where they stood when `leg` brought them to its place. */
	came?: { leg: Leg; spot: Vec2 }
}
type Household = {
	building: Building
	people: Resident[]
	day: number
}

export function createLife(world: World, options: LifeOptions) {
	const paths: Paths = createPaths(world)
	const households = new Map<number, Household>()
	const plazas = () => world.ground.filter(({ kind }) => kind === 'plaza')
	let squares = plazas()
	let hour = 12
	let day = 0
	let rest = 0
	let clock = 0
	/** Metres round the centre in which every home has come to life. */
	let reach = 0
	const { most = MOST } = options

	const stop = world.onChange((change) => {
		if (change.type === 'ground') {
			paths.forget(change.ground)
			if (change.ground.kind === 'plaza') squares = plazas()
		} else if (change.type === 'add' || change.type === 'remove')
			paths.forget(change.building)
		// What stands decides where they work and what they lack.
		for (const household of households.values()) household.day = -1
		if (change.type === 'remove')
			for (const [id, { building, people }] of households)
				if (
					building.id === change.building.id ||
					people.some(({ leg }) => leg.to.building?.id === change.building.id)
				)
					households.delete(id)
	})

	let { year } = options
	const zonesOf = ({ landmark, kind }: Building) =>
		options.zones[landmark ?? kind]
	const nearest = <T extends { x: number; z: number }>(
		{ x, z }: Building,
		list: T[],
	) => {
		let best: T | undefined
		let gap = Infinity
		for (const item of list) {
			const away = Math.hypot(item.x - x, item.z - z)
			if (away < gap) {
				gap = away
				best = item
			}
		}
		return best && { item: best, gap }
	}
	const groundSpot = (ground: Ground, roll: (n: number) => number): Spot => {
		const { w, d, top, angle } = ground
		const [x, z] = at(
			ground,
			(roll(31) - 0.5) * Math.max(0, w - 9),
			(roll(32) - 0.5) * Math.max(0, d - 4),
		)
		const area = {
			x,
			z,
			w: Math.min(w - 1.5, 7),
			d: Math.min(d - 1.5, 5),
			angle,
			y: top,
		}
		return { door: [x, z], area }
	}

	const settle = (building: Building): Household => {
		const around = world.near(building.x, building.z, WALK)
		const reach: Rect = {
			x: building.x,
			z: building.z,
			w: STROLL * 1.4,
			d: STROLL * 1.4,
			angle: 0,
		}
		const close = world.groundIn(reach)
		const fields = close.filter(({ kind }) => kind === 'chinampa')
		const bridges = close.filter(({ kind }) => kind === 'bridge')
		const jobs = around.filter(
			({ kind, built }) => built !== undefined || WORK[kind],
		)
		const stalls = around.filter(({ landmark }) => landmark === 'market')
		const offers = around.flatMap((place) => {
			const service =
				place.built === undefined ? options.serves(place) : undefined
			return service &&
				Math.hypot(place.x - building.x, place.z - building.z) <= service.radius
				? [{ ...service, x: place.x, z: place.z, place }]
				: []
		})
		const square = nearest(building, squares)
		const noble = building.kind === 'noble'
		const calling: { trade?: Trade; work?: Spot | undefined } = {}
		const people = membersOf(building.id, HOMES[building.kind] ?? 0, year).map(
			({ role, woman, age, name, key }, index): Resident => {
				const seed = building.id * 16 + key
				const roll = (n: number) => chance(seed, n)
				const home = placeIn(building, zonesOf(building), roll(11))
				const who = woman ? 'woman' : 'man'

				const offer = (need: Need) => {
					const best = nearest(
						building,
						offers.filter((item) => item.need === need),
					)?.item.place
					return best && placeIn(best, zonesOf(best), roll(12))
				}
				const bridge = nearest(building, bridges)?.item
				const places = {
					home,
					water:
						offer('water') ??
						(options.peddlers && bridge ? groundSpot(bridge, roll) : undefined),
					faith: offer('faith'),
					bath: offer('bath'),
					leisure: offer('leisure'),
					learning: offer('learning'),
					market:
						offer('market') ??
						(square && square.gap < WALK
							? groundSpot(square.item, roll)
							: undefined),
				}

				let trade: Trade = woman ? 'homemaker' : 'porter'
				let work: Spot | undefined
				if (age < 5) trade = 'infant'
				else if (noble && !woman && places.learning && age >= 10 && age < 21)
					trade = 'novice'
				else if (age < 15) {
					// Before the youths' house they learn at home, by helping.
					trade = 'child'
					if (!woman && age >= 7) ({ work } = calling)
				} else if (role === 'child' && !woman && places.learning && !noble)
					trade = 'pupil'
				else if (age > 58) trade = 'elder'
				else if (role === 'child' && !woman && calling.trade)
					({ trade, work } = calling as { trade: Trade; work?: Spot })
				else {
					const open = jobs.filter(({ kind, built }) => {
						if (built !== undefined) return !noble && !woman
						const job = WORK[kind]!
						return (
							(!job.who || job.who === who) &&
							(noble ? LORDLY.has(job.trade) : job.trade !== 'judge')
						)
					})
					// Close and large workplaces draw more hands.
					let best = woman ? 0.5 : 0.3
					for (const place of open) {
						const hands =
							place.built === undefined ? WORK[place.kind]!.hands : 10
						const pull =
							((hands / 10) * chance(seed, place.id, 5)) /
							(1 + Math.hypot(place.x - building.x, place.z - building.z) / 90)
						if (pull * 3 < best) continue
						best = pull * 3
						trade =
							place.built === undefined ? WORK[place.kind]!.trade : 'builder'
						work =
							place.built === undefined
								? placeIn(place, zonesOf(place), roll(13), trade === 'seller')
								: placeIn(place, [yardOf(place)], roll(13))
					}
					if (!work && noble && !woman) trade = 'lord'
					else if (!work && !noble) {
						const stall = nearest(building, stalls)?.item
						const plot = fields[Math.floor(roll(14) * fields.length)]
						if (stall && roll(15) < 0.35) {
							trade = 'seller'
							work = placeIn(stall, zonesOf(stall), roll(13), true)
						} else if (plot && (!woman || roll(15) < 0.35)) {
							trade = 'farmer'
							work = groundSpot(plot, roll)
						} else if (!woman && roll(16) < 0.6) {
							trade = 'matmaker'
							work = home
						} else if (!woman) work = places.market
					}
					if (roll(18) < 0.4) trade = BESIDE[trade] ?? trade
					if (!index) Object.assign(calling, { trade, work })
				}
				const learns = trade === 'pupil' || trade === 'novice'
				const person = {
					id: `${building.id}-${index}`,
					name,
					role,
					sign: [
						1 + Math.floor(roll(19) * 13),
						Math.floor(roll(20) * 20),
					] as const,
					post: (learns ? places.learning : work)?.building,
					woman,
					age,
					trade,
					noble,
					home: building,
				}
				const needs = ['water', 'faith', 'bath', 'leisure'] as const
				const citizen: Citizen = {
					...person,
					lacks: needs.filter((need) => !places[need]),
					day: planDay(
						person,
						day,
						{ ...places, work, school: places.learning },
						roll,
					),
				}
				return {
					citizen,
					leg: citizen.day[0]!,
					x: building.x,
					y: building.base,
					z: building.z,
					facing: 0,
					walking: false,
					gone: 0,
					pose: 0,
					prop: 0,
					seen: false,
					seed,
					lift: 0,
					nth: index,
				}
			},
		)
		return { building, people, day }
	}

	/** Where they stay in a place, moving about it now and then. */
	const stay = (person: Resident, leg: Leg, seconds: number) => {
		const { area } = leg.to
		if (!area) return undefined
		const { seed } = person
		const lively = leg.task === 'play' ? 5 : 34 + chance(seed, 41) * 40
		const turn = area.still
			? 0
			: Math.floor(seconds / lively + chance(seed, 42))
		const spot = (n: number): Vec2 => {
			// Those who talk stand in small rings.
			if (leg.task === 'talk') {
				const ring = Math.floor(chance(seed, 43) * 4)
				const angle = chance(seed, 44) * Math.PI * 2
				return at(
					area,
					((ring % 2) - 0.5) * area.w * 0.5 + Math.cos(angle) * 0.75,
					(Math.floor(ring / 2) - 0.5) * area.d * 0.5 + Math.sin(angle) * 0.75,
				)
			}
			// Evenly scattered (Roberts, R2), so no two of a house stand in one spot.
			const k = person.nth + n * 13
			const start = person.citizen.home.id
			return at(
				area,
				(((chance(start, 45) + k * 0.754_877_7) % 1) - 0.5) * area.w * 0.86,
				(((chance(start, 46) + k * 0.569_840_3) % 1) - 0.5) * area.d * 0.86,
			)
		}
		const to = spot(turn)
		const since =
			(seconds / lively +
				chance(seed, 42) -
				Math.floor(seconds / lively + chance(seed, 42))) *
			lively
		return { from: turn ? spot(turn - 1) : undefined, to, since, turn }
	}

	const secondsAt = (time: number) => time / DAY_RATE

	const move = (person: Resident, time: number, elapsed: number) => {
		const { citizen, seed } = person
		const last = person.leg
		let index = citizen.day.indexOf(last)
		if (time < last.leaves) index = 0
		while (index + 1 < citizen.day.length && time >= citizen.day[index]!.until)
			index++
		const leg = citizen.day[index]!
		person.leg = leg
		const before = citizen.day[index - 1]
		const next = citizen.day[index + 1]
		const { trade, age } = citizen
		person.prop = (age > 52 ? elder : 0) | (age > 62 ? staff : 0)

		if (time < leg.arrives && before && before.to !== leg.to) {
			const track = follow(person, before, leg)
			if (track) {
				const total = track.reach.at(-1)!
				const share = (time - leg.leaves) / (leg.arrives - leg.leaves)
				const gone = total * share
				along(person, track, gone, 0.35 + chance(seed, 51) * 0.5)
				person.walking = true
				person.gone = gone
				person.pose = 0
				person.seen = true
				if (leg.task === 'drink' || before.task === 'drink')
					person.prop |= citizen.woman ? jar : 0
				if (trade === 'farmer' && leg.task === 'work') person.prop |= stick
				settleHeight(person, elapsed)
				return
			}
			person.seen = false
			return
		}
		// Have the next way ready by the time they leave.
		if (next && next.to !== leg.to && next.leaves - time < 0.4)
			ask(leg.to, next.to)
		if (leg.task === 'sleep' || leg.task === 'bathe') {
			person.seen = false
			return
		}
		const place = stay(person, leg, secondsAt(time - leg.arrives))
		if (!place || !leg.to.area) {
			person.seen = false
			return
		}
		if (person.came?.leg !== leg) {
			const near = person.seen && gapTo([person.x, person.z], place.to) < 40
			person.came = { leg, spot: near ? [person.x, person.z] : place.to }
		}
		const { to, since, turn } = place
		const from = place.from ?? person.came.spot
		const length = gapTo(from, to)
		const pace = leg.task === 'play' ? 2 : 0.7
		const share = Math.min(1, length ? (since * pace) / length : 1)
		person.walking = share < 1
		person.gone = share * length
		person.x = from[0] + (to[0] - from[0]) * share
		person.z = from[1] + (to[1] - from[1]) * share
		const { area } = leg.to
		person.y = area.y
		const wanted =
			share < 1
				? Math.atan2(from[1] - to[1], to[0] - from[0])
				: leg.task === 'talk'
					? // Towards the middle of the ring.
						chance(seed, 44) * -Math.PI * 2 + Math.PI + area.angle
					: (area.facing ?? chance(seed, 47, turn) * Math.PI * 2)
		face(person, wanted, elapsed)
		person.pose = share < 1 ? 0 : POSES[leg.task]
		if (leg.task === 'work' && share === 1)
			person.pose = SEATED.has(trade)
				? POSE.kneel | POSE.work
				: BENT.has(trade)
					? POSE.bend | POSE.work
					: trade === 'priest'
						? POSE.pray
						: trade === 'watchman' || trade === 'lord' || trade === 'teacher'
							? POSE.talk
							: POSE.work
		if (trade === 'farmer' && leg.task === 'work') person.prop |= stick
		if (leg.task === 'drink' && citizen.woman) person.prop |= jar
		if (leg.task === 'grind') person.prop |= metate
		if (leg.task === 'spin' || (trade === 'weaver' && leg.task === 'work'))
			person.prop |= loom
		if (trade === 'seller' && leg.task === 'work') person.prop |= seller
		person.seen = true
	}

	const face = (person: Resident, wanted: number, elapsed: number) => {
		const turn = Math.atan2(
			Math.sin(wanted - person.facing),
			Math.cos(wanted - person.facing),
		)
		person.facing += turn * Math.min(1, elapsed * 5)
	}
	const settleHeight = (person: Resident, elapsed: number) => {
		person.lift -= elapsed
		if (person.lift > 0) return
		person.lift = 0.15
		const top = world.groundAt(person.x, person.z)?.top
		if (top !== undefined) person.y = top
	}

	/** Ways home are ways out walked backwards, so one door's map serves both. */
	const doors = (from: Spot, to: Spot) => {
		const back = Boolean(to.building && HOMES[to.building.kind])
		const [start, goal] = back ? [to, from] : [from, to]
		return {
			back,
			start: start.door,
			goal: goal.door,
			close: gapTo(start.door, goal.door) < STROLL,
		}
	}
	const ask = (from: Spot, to: Spot) => {
		const { goal, close } = doors(from, to)
		return paths.ready(goal, close)
	}
	const follow = (person: Resident, before: Leg, leg: Leg) => {
		if (person.track?.leg === leg) return person.track
		const { back, start, goal, close } = doors(before.to, leg.to)
		if (!paths.ready(goal, close)) return undefined
		let way = paths.route(start, goal, close)
		if (!way && close) {
			// Round a canal the way can be longer than the near map is wide.
			if (!paths.ready(goal, false)) return undefined
			way = paths.route(start, goal, false)
		}
		// No street leads there: they go by canoe, out of sight.
		if (!way) return undefined
		const points = back ? way.toReversed() : way
		const stood = stay(person, before, secondsAt(before.until - before.arrives))
		if (stood && before.task !== 'sleep') points.unshift(stood.to)
		const ahead = stay(person, leg, 0)
		if (ahead) points.push(ahead.to)
		const reach = [0]
		for (let i = 1; i < points.length; i++)
			reach.push(reach[i - 1]! + gapTo(points[i - 1]!, points[i]!))
		person.track = { leg, points, reach }
		return person.track
	}
	const pointAt = ({ points, reach }: Track, gone: number): Vec2 => {
		if (gone <= 0) return points[0]!
		let i = 1
		while (i < points.length - 1 && reach[i]! < gone) i++
		const [a, b] = [points[i - 1]!, points[i]!]
		const span = reach[i]! - reach[i - 1]! || 1
		const share = Math.min(1, (gone - reach[i - 1]!) / span)
		return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]
	}
	/** Rounds the corners, and keeps to the right so people pass each other. */
	const along = (
		person: Resident,
		track: Track,
		gone: number,
		aside: number,
	) => {
		const total = track.reach.at(-1)!
		const back = pointAt(track, gone - 1.3)
		const here = pointAt(track, gone)
		const ahead = pointAt(track, gone + 1.3)
		const [dx, dz] = [ahead[0] - back[0], ahead[1] - back[1]]
		const length = Math.hypot(dx, dz) || 1
		const wander = aside + Math.sin(gone * 0.13 + aside * 40) * 0.22
		const side = wander * Math.min(1, gone / 3, (total - gone) / 3)
		const x = (back[0] + here[0] * 2 + ahead[0]) / 4 - (dz / length) * side
		const z = (back[1] + here[1] * 2 + ahead[1]) / 4 + (dx / length) * side
		const tight = side > 0 && world.buildingAt(x, z)
		person.x = tight ? here[0] : x
		person.z = tight ? here[1] : z
		person.facing = Math.atan2(-dz, dx)
	}

	return {
		get hour() {
			return hour
		},
		get reach() {
			return reach
		},
		setHour(next: number) {
			hour = next
		},
		/** Everyone is a year older from the next dawn. */
		setYear(next: number) {
			year = next
		},
		/** Brings the homes round a point to life and moves everyone on. */
		update(seconds: number, centre: Vec2, radius: number) {
			const night = hour >= NIGHT[0] || hour < NIGHT[1]
			hour += seconds * (night ? NIGHT_RATE : DAY_RATE)
			if (hour >= 24) hour -= 24
			// A day runs from one dawn to the next.
			const time = hour < DAWN ? hour + 24 : hour
			rest -= seconds
			const start = performance.now()
			if (rest < 0) {
				rest = 0.25
				const homes = radius
					? world
							.near(centre[0], centre[1], radius)
							.filter(
								({ kind, built, district }) =>
									HOMES[kind] && built === undefined && district !== 'mainland',
							)
							.map((home) => ({ home, gap: gapTo([home.x, home.z], centre) }))
							.sort((a, b) => a.gap - b.gap)
					: []
				reach = radius
				let count = 0
				for (const { home, gap } of homes) {
					count += HOMES[home.kind]!
					const late = performance.now() - start > 5
					if (count > most || (late && !households.has(home.id))) {
						reach = gap
						if (late) rest = 0
						break
					}
					if (!households.has(home.id)) households.set(home.id, settle(home))
				}
				for (const [id, { building }] of households)
					if (gapTo([building.x, building.z], centre) > reach * 1.1 + 10)
						households.delete(id)
			}
			if (clock > DAWN + 20 && time < DAWN + 2) day++
			clock = time
			for (const household of households.values()) {
				if (household.day !== day && performance.now() - start < 6)
					Object.assign(household, settle(household.building))
				for (const person of household.people) move(person, time, seconds)
			}
			paths.work(3)
		},
		*[Symbol.iterator](): Generator<Figure> {
			for (const { people } of households.values())
				for (const person of people) if (person.seen) yield person
		},
		/** Everyone the map follows, asleep or not. */
		get people() {
			return [...households.values()].flatMap(({ people }) => people)
		},
		find(id: string): Figure | undefined {
			const [home = ''] = id.split('-')
			return households
				.get(Number(home))
				?.people.find(({ citizen }) => citizen.id === id)
		},
		describe({ citizen, leg, walking }: Figure): Portrait {
			const { id, name, woman, age, trade, noble, lacks, home, sign, post } =
				citizen
			const spent = (hour < DAWN ? hour + 24 : hour) - leg.leaves
			const now = (drive: Drive) => {
				const grown =
					leg.task === 'sleep' && drive === 'tiredness'
						? leg.drives.tiredness - spent / 7
						: leg.drives[drive] + growthOf(drive, trade) * spent
				return Math.max(0, Math.min(1, grown))
			}
			return {
				id,
				name,
				woman,
				age,
				trade,
				noble,
				lacks,
				sign,
				home: home.kind,
				district: home.district,
				post: nameOf(post),
				family: (households.get(home.id)?.people ?? []).flatMap(
					({ citizen: other }) =>
						other.id === id
							? []
							: [
									{
										id: other.id,
										name: other.name,
										woman: other.woman,
										age: other.age,
										kin: kinOf(citizen, other),
									},
								],
				),
				task: leg.task,
				reason: leg.reason,
				walking,
				drives: {
					hunger: now('hunger'),
					thirst: now('thirst'),
					tiredness: now('tiredness'),
					devotion: now('devotion'),
					dirt: now('dirt'),
					company: now('company'),
				},
				place: nameOf(leg.to.building),
			}
		},
		dispose() {
			stop()
			households.clear()
		},
	}
}
export type Life = ReturnType<typeof createLife>
