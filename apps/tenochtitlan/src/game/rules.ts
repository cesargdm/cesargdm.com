import type { TravelMode } from '@city/world'

import type { God } from './gods'
import type { Province } from './provinces'

/**
 * Every number a designer would tune. Quantities are per veintena, the
 * twenty-day month, at full staffing.
 */
export const GOODS = [
	'maize',
	'greens',
	'fish',
	'salt',
	'timber',
	'stone',
	'lime',
	'maguey',
	'obsidian',
	'cotton',
	'cloth',
	'pottery',
	'feathers',
	'finery',
	'copal',
	'weapons',
] as const
export type Good = (typeof GOODS)[number]
/** Cacao beans are the small change of the market, so they serve as money. */
export type Stock = Good | 'cacao'
export type Amounts = Partial<Record<Stock, number>>

export const CLASSES = ['macehualtin', 'tolteca', 'pipiltin'] as const
export type SocialClass = (typeof CLASSES)[number]

export const NEEDS = [
	'food',
	'variety',
	'water',
	'faith',
	'market',
	'bath',
	'leisure',
	'order',
	'learning',
	'garden',
] as const
export type Need = (typeof NEEDS)[number]

export const BUILDINGS = {
	hut: {
		menu: 'homes',
		w: 9,
		d: 6,
		cost: { cacao: 20, timber: 4 },
		home: { class: 'macehualtin', people: 8 },
		near: { kinds: ['hut', 'house'], count: 4, radius: 24, gain: 5 },
	},
	house: {
		menu: 'homes',
		w: 9,
		d: 7,
		cost: { cacao: 40, timber: 5, stone: 3 },
		home: { class: 'macehualtin', people: 14 },
		near: { kinds: ['hut', 'house'], count: 4, radius: 24, gain: 5 },
	},
	compound: {
		menu: 'homes',
		w: 22,
		d: 18,
		cost: { cacao: 140, timber: 14, stone: 14, lime: 4 },
		home: { class: 'tolteca', people: 36 },
		near: { kinds: ['compound'], count: 2, radius: 50, gain: 5 },
	},
	noble: {
		menu: 'homes',
		w: 30,
		d: 26,
		cost: { cacao: 480, timber: 30, stone: 50, lime: 10 },
		home: { class: 'pipiltin', people: 22 },
		near: { kinds: ['garden'], count: 1, radius: 60, gain: 6 },
	},
	farm: {
		menu: 'food',
		w: 14,
		d: 12,
		cost: { cacao: 40, timber: 6 },
		jobs: { class: 'macehualtin', count: 8 },
		makes: { out: { maize: 14, greens: 6 }, site: 'fields' },
		near: { kinds: ['farm'], count: 2, radius: 45, gain: 10 },
	},
	fishery: {
		menu: 'food',
		w: 14,
		d: 12,
		cost: { cacao: 40, timber: 6 },
		jobs: { class: 'macehualtin', count: 7 },
		makes: { out: { fish: 13 }, site: 'water' },
	},
	saltworks: {
		menu: 'food',
		w: 18,
		d: 14,
		cost: { cacao: 60, timber: 6 },
		jobs: { class: 'macehualtin', count: 6 },
		makes: { out: { salt: 7 }, site: 'water' },
	},
	granary: {
		menu: 'food',
		w: 16,
		d: 12,
		cost: { cacao: 90, timber: 16, stone: 6 },
		jobs: { class: 'macehualtin', count: 4 },
		stores: 400,
	},
	woodyard: {
		menu: 'crafts',
		w: 18,
		d: 16,
		cost: { cacao: 50 },
		jobs: { class: 'macehualtin', count: 8 },
		// The founders had neither, and paid the shore towns in fish and frogs.
		makes: { in: { fish: 2 }, out: { timber: 9 }, site: 'water' },
	},
	stoneyard: {
		menu: 'crafts',
		w: 18,
		d: 16,
		cost: { cacao: 60, timber: 4 },
		jobs: { class: 'macehualtin', count: 10 },
		makes: { in: { fish: 2 }, out: { stone: 9, lime: 3 }, site: 'water' },
	},
	magueyes: {
		menu: 'crafts',
		w: 12,
		d: 12,
		cost: { cacao: 40 },
		jobs: { class: 'macehualtin', count: 5 },
		makes: { out: { maguey: 8 } },
	},
	potter: {
		menu: 'crafts',
		w: 16,
		d: 14,
		cost: { cacao: 70, timber: 8 },
		jobs: { class: 'macehualtin', count: 5 },
		makes: { in: { timber: 1 }, out: { pottery: 9 } },
		near: { kinds: ['woodyard'], count: 1, radius: 80, gain: 20 },
	},
	weaver: {
		menu: 'crafts',
		w: 16,
		d: 14,
		cost: { cacao: 90, timber: 8, stone: 4 },
		jobs: { class: 'macehualtin', count: 7 },
		makes: { in: { cotton: 2, maguey: 2 }, out: { cloth: 7 } },
		near: { kinds: ['tianquiztli'], count: 1, radius: 90, gain: 15 },
	},
	armoury: {
		menu: 'war',
		w: 18,
		d: 16,
		cost: { cacao: 160, timber: 16, stone: 16 },
		jobs: { class: 'tolteca', count: 8 },
		makes: { in: { obsidian: 3, timber: 2 }, out: { weapons: 6 } },
		near: { kinds: ['telpochcalli'], count: 1, radius: 100, gain: 20 },
	},
	amantla: {
		menu: 'crafts',
		w: 18,
		d: 16,
		cost: { cacao: 220, timber: 14, stone: 14 },
		jobs: { class: 'tolteca', count: 8 },
		makes: { in: { feathers: 2, cotton: 1 }, out: { finery: 4 } },
		near: { kinds: ['pochteca'], count: 1, radius: 90, gain: 20 },
	},
	tianquiztli: {
		menu: 'crafts',
		w: 24,
		d: 22,
		cost: { cacao: 120, timber: 10 },
		jobs: { class: 'macehualtin', count: 8 },
		serves: { need: 'market', radius: 260 },
	},
	pochteca: {
		menu: 'crafts',
		w: 22,
		d: 18,
		cost: { cacao: 260, timber: 18, stone: 20 },
		jobs: { class: 'tolteca', count: 8 },
		routes: 2,
	},
	temple: {
		menu: 'life',
		w: 22,
		d: 22,
		cost: { cacao: 140, timber: 10, stone: 30, lime: 6 },
		jobs: { class: 'macehualtin', count: 4 },
		serves: { need: 'faith', radius: 280 },
		favour: 1,
	},
	fountain: {
		menu: 'life',
		w: 8,
		d: 8,
		cost: { cacao: 40, stone: 10 },
		serves: { need: 'water', radius: 200 },
	},
	temazcal: {
		menu: 'life',
		w: 12,
		d: 10,
		cost: { cacao: 60, stone: 12, timber: 4 },
		jobs: { class: 'macehualtin', count: 3 },
		serves: { need: 'bath', radius: 190 },
	},
	cuicacalli: {
		menu: 'life',
		w: 24,
		d: 20,
		cost: { cacao: 180, timber: 18, stone: 24, lime: 6 },
		jobs: { class: 'tolteca', count: 6 },
		serves: { need: 'leisure', radius: 300 },
	},
	garden: {
		menu: 'life',
		w: 12,
		d: 12,
		cost: { cacao: 60, timber: 2 },
		jobs: { class: 'macehualtin', count: 2 },
		serves: { need: 'garden', radius: 170 },
	},
	teccalli: {
		menu: 'life',
		w: 22,
		d: 18,
		cost: { cacao: 200, timber: 16, stone: 26, lime: 6 },
		jobs: { class: 'pipiltin', count: 4 },
		serves: { need: 'order', radius: 380 },
	},
	watchtower: {
		menu: 'war',
		w: 8,
		d: 8,
		cost: { cacao: 90, timber: 12, stone: 16 },
		jobs: { class: 'macehualtin', count: 4 },
		serves: { need: 'order', radius: 200 },
	},
	telpochcalli: {
		menu: 'war',
		w: 24,
		d: 20,
		cost: { cacao: 160, timber: 18, stone: 18 },
		jobs: { class: 'macehualtin', count: 6 },
		serves: { need: 'learning', radius: 320 },
		trains: 2,
	},
	shipyard: {
		menu: 'war',
		w: 22,
		d: 16,
		cost: { cacao: 140, timber: 30 },
		jobs: { class: 'macehualtin', count: 8 },
		site: 'water',
		trains: 1,
	},
	ahuehuete: {
		menu: 'beauty',
		w: 5,
		d: 5,
		cost: { cacao: 15 },
		charm: { radius: 45, gain: 1.5 },
	},
	brazier: {
		menu: 'beauty',
		w: 4,
		d: 4,
		cost: { cacao: 35, stone: 4, timber: 2 },
		charm: { radius: 55, gain: 2 },
	},
	statue: {
		menu: 'beauty',
		w: 5,
		d: 5,
		cost: { cacao: 120, stone: 24 },
		charm: { radius: 90, gain: 4 },
	},
} as const satisfies Record<string, BuildingRule>

export type Site = 'fields' | 'water'
type BuildingRule = {
	menu: 'homes' | 'food' | 'crafts' | 'life' | 'war' | 'beauty'
	w: number
	d: number
	cost: Amounts
	home?: { class: SocialClass; people: number }
	jobs?: { class: SocialClass; count: number }
	makes?: {
		in?: Partial<Record<Good, number>>
		out: Partial<Record<Good, number>>
		site?: Site
	}
	serves?: { need: Need; radius: number }
	stores?: number
	routes?: number
	favour?: number
	/** Squads it can keep under arms. */
	trains?: number
	site?: Site
	/** Gains from company: points of mood for a home, percent for a workshop. */
	near?: {
		kinds: readonly string[]
		count: number
		radius: number
		gain: number
	}
	/** Points of mood it adds to the homes round it. */
	charm?: { radius: number; gain: number }
}
/** Most points of mood fine surroundings can add. */
export const CHARM = 8
export type GameBuilding = keyof typeof BUILDINGS
export const GAME_BUILDINGS = Object.keys(BUILDINGS) as GameBuilding[]
export const rule = (kind: GameBuilding): BuildingRule => BUILDINGS[kind]

/**
 * Days a job takes. Ten times the bulk takes two and a half times as long, as
 * a larger site gives more hands room to work. No source tells how long any
 * building took; the bulk is reckoned from its measures.
 */
const daysFor = (bulk: number) => Math.round(3.5 * bulk ** 0.4)
/** Cubic metres of earth, stone, adobe and timber in each building. */
const BULK: Record<GameBuilding, number> = {
	hut: 25,
	house: 45,
	compound: 320,
	noble: 800,
	farm: 120,
	fishery: 60,
	saltworks: 100,
	granary: 110,
	woodyard: 90,
	stoneyard: 110,
	magueyes: 40,
	potter: 110,
	weaver: 130,
	armoury: 230,
	amantla: 220,
	tianquiztli: 160,
	pochteca: 320,
	temple: 1900,
	fountain: 40,
	temazcal: 70,
	cuicacalli: 480,
	garden: 60,
	teccalli: 420,
	watchtower: 150,
	telpochcalli: 420,
	shipyard: 160,
	ahuehuete: 5,
	brazier: 12,
	statue: 30,
}
export const buildDays = (kind: GameBuilding) => daysFor(BULK[kind])

/** What a household of each class expects before it is content. */
export const WANTS: Record<
	SocialClass,
	{ needs: Partial<Record<Need, number>>; uses: Partial<Record<Good, number>> }
> = {
	macehualtin: {
		needs: {
			food: 5,
			variety: 1,
			water: 2,
			faith: 2,
			market: 1.5,
			bath: 1,
			order: 1,
			leisure: 1,
		},
		uses: { salt: 0.008, pottery: 0.01, lime: 0.006, maguey: 0.008 },
	},
	tolteca: {
		needs: {
			food: 5,
			variety: 2,
			water: 2,
			faith: 2,
			market: 2,
			bath: 1.5,
			order: 1.5,
			leisure: 1.5,
			learning: 1.5,
		},
		uses: { salt: 0.01, pottery: 0.014, lime: 0.006, cloth: 0.02 },
	},
	pipiltin: {
		needs: {
			food: 4,
			variety: 2,
			water: 2,
			faith: 3,
			market: 2,
			bath: 2,
			order: 2,
			leisure: 2,
			learning: 2,
			garden: 2,
		},
		uses: {
			salt: 0.012,
			pottery: 0.02,
			lime: 0.006,
			cloth: 0.05,
			finery: 0.03,
		},
	},
}
/** Maize, greens or fish one person eats in a veintena. */
export const APPETITE = 0.11
/** Cacao one contented person pays in a veintena. */
export const TAX: Record<SocialClass, number> = {
	macehualtin: 0.2,
	tolteca: 0.5,
	// Nobles paid no tribute.
	pipiltin: 0,
}
/** Share of a building's price in cacao its keep takes each veintena. */
export const UPKEEP = 0.025
export const SQUAD_UPKEEP = 5
/** The larger, the more the court costs each month: people squared over this. */
export const COURT = 15_000
/** How heavy the wards' turn at public work is, the coatequitl. */
export const ROTA = [
	/** `labour` is the share of a household left for paid work. */
	{ labour: 0.6, pace: 0.7, mood: 3 },
	{ labour: 0.55, pace: 1, mood: 0 },
	{ labour: 0.47, pace: 1.5, mood: -5 },
] as const

/** Share of the finished temple's size each builder king left. */
export const TEMPLE_STAGES = [0.24, 0.4, 0.52, 0.66, 0.78, 0.9, 1]

export type WorkRule = {
	cost: Amounts
	/** Cubic metres of earth, stone, adobe and timber, all stages together. */
	bulk: number
	/** Chapter that opens it, counted from 0. */
	chapter: number
	stages?: number
	tech?: Tech
	needs?: Work[]
	/** Ground of the plan it lays: a causeway or the dike. */
	lays?: string
	serves?: { need: Need; radius: number }
	jobs?: { class: SocialClass; count: number }
	favour?: number
	/** Whose favour it brings; every god's when left out. */
	gods?: readonly God[]
	learning?: number
	prestige: number
	routes?: number
	trains?: number
}

export const WORKS = {
	'templo-mayor': {
		cost: { cacao: 160, timber: 24, stone: 70, lime: 14 },
		bulk: 106_000,
		chapter: 0,
		stages: 7,
		serves: { need: 'faith', radius: 420 },
		favour: 3,
		gods: ['tlaloc', 'huitzilopochtli'],
		prestige: 12,
	},
	tlacopan: {
		cost: { cacao: 420, timber: 90, stone: 120 },
		bulk: 60_000,
		chapter: 1,
		lays: 'tlacopan',
		prestige: 15,
	},
	tepeyac: {
		cost: { cacao: 380, timber: 80, stone: 110 },
		bulk: 50_000,
		chapter: 1,
		lays: 'tepeyac',
		prestige: 15,
	},
	calmecac: {
		cost: { cacao: 320, timber: 40, stone: 70, lime: 14 },
		bulk: 9700,
		chapter: 1,
		serves: { need: 'learning', radius: 420 },
		jobs: { class: 'pipiltin', count: 8 },
		learning: 5,
		prestige: 10,
	},
	ehecatl: {
		cost: { cacao: 280, timber: 20, stone: 80, lime: 16 },
		bulk: 10_000,
		chapter: 1,
		serves: { need: 'faith', radius: 320 },
		favour: 2,
		gods: ['quetzalcoatl'],
		prestige: 8,
	},
	ballcourt: {
		cost: { cacao: 300, timber: 10, stone: 90, lime: 18 },
		bulk: 5000,
		chapter: 1,
		serves: { need: 'leisure', radius: 460 },
		prestige: 10,
	},
	iztapalapa: {
		cost: { cacao: 700, timber: 150, stone: 220 },
		bulk: 130_000,
		chapter: 2,
		lays: 'iztapalapa',
		prestige: 20,
	},
	eagles: {
		cost: { cacao: 700, timber: 60, stone: 130, lime: 26, finery: 10 },
		bulk: 5000,
		chapter: 2,
		jobs: { class: 'pipiltin', count: 6 },
		trains: 3,
		prestige: 15,
	},
	tezcatlipoca: {
		cost: { cacao: 900, timber: 40, stone: 220, lime: 44 },
		bulk: 15_500,
		chapter: 2,
		serves: { need: 'faith', radius: 380 },
		favour: 3,
		gods: ['tezcatlipoca'],
		prestige: 15,
	},
	dike: {
		cost: { cacao: 900, timber: 260, stone: 260 },
		bulk: 200_000,
		chapter: 3,
		tech: 'hydraulics',
		lays: 'dike',
		prestige: 30,
	},
	aqueduct: {
		cost: { cacao: 1000, timber: 120, stone: 320, lime: 64 },
		bulk: 60_000,
		chapter: 3,
		tech: 'hydraulics',
		needs: ['tlacopan'],
		prestige: 30,
	},
	cuauhxicalco: {
		cost: { cacao: 400, stone: 90, lime: 18 },
		bulk: 750,
		chapter: 3,
		favour: 2,
		gods: ['huitzilopochtli'],
		prestige: 8,
	},
	tzompantli: {
		cost: { cacao: 300, timber: 70, stone: 40, lime: 8 },
		bulk: 900,
		chapter: 3,
		serves: { need: 'order', radius: 420 },
		prestige: 8,
	},
	'sun-temple': {
		cost: { cacao: 900, timber: 40, stone: 220, lime: 44 },
		bulk: 21_700,
		chapter: 3,
		favour: 3,
		gods: ['huitzilopochtli'],
		trains: 1,
		prestige: 15,
	},
	'red-temple-north': {
		cost: { cacao: 350, stone: 70, lime: 14 },
		bulk: 400,
		chapter: 3,
		serves: { need: 'faith', radius: 260 },
		favour: 1,
		prestige: 6,
	},
	'red-temple-south': {
		cost: { cacao: 350, stone: 70, lime: 14 },
		bulk: 400,
		chapter: 3,
		serves: { need: 'faith', radius: 260 },
		favour: 1,
		prestige: 6,
	},
	axayacatl: {
		cost: { cacao: 2200, timber: 200, stone: 420, lime: 84, finery: 30 },
		bulk: 53_000,
		chapter: 4,
		serves: { need: 'order', radius: 700 },
		jobs: { class: 'pipiltin', count: 12 },
		prestige: 25,
	},
	market: {
		cost: { cacao: 1500, timber: 120, stone: 200, lime: 40 },
		bulk: 32_000,
		chapter: 4,
		serves: { need: 'market', radius: 900 },
		jobs: { class: 'macehualtin', count: 30 },
		routes: 4,
		prestige: 25,
	},
	'tlatelolco-temple': {
		cost: { cacao: 1800, timber: 120, stone: 480, lime: 96 },
		bulk: 80_000,
		chapter: 4,
		serves: { need: 'faith', radius: 600 },
		favour: 4,
		gods: ['tlaloc', 'huitzilopochtli'],
		prestige: 25,
	},
	acachinanco: {
		cost: { cacao: 700, timber: 60, stone: 180, lime: 36 },
		bulk: 6700,
		chapter: 4,
		needs: ['iztapalapa'],
		trains: 2,
		prestige: 12,
	},
	moctezuma: {
		cost: { cacao: 3600, timber: 300, stone: 700, lime: 140, finery: 80 },
		bulk: 104_000,
		chapter: 5,
		serves: { need: 'order', radius: 900 },
		jobs: { class: 'pipiltin', count: 20 },
		learning: 4,
		prestige: 50,
	},
	totocalli: {
		cost: { cacao: 2200, timber: 200, stone: 260, lime: 52, feathers: 60 },
		bulk: 37_000,
		chapter: 5,
		serves: { need: 'garden', radius: 900 },
		jobs: { class: 'tolteca', count: 12 },
		prestige: 35,
	},
	tozpalatl: {
		cost: { cacao: 220, stone: 50, lime: 10 },
		bulk: 475,
		chapter: 1,
		serves: { need: 'water', radius: 360 },
		favour: 1,
		gods: ['tlaloc'],
		prestige: 6,
	},
	teotlalpan: {
		cost: { cacao: 380, timber: 20, stone: 60, lime: 12 },
		bulk: 2000,
		chapter: 3,
		serves: { need: 'garden', radius: 420 },
		favour: 1,
		prestige: 8,
	},
	tlacochcalco: {
		cost: { cacao: 700, timber: 90, stone: 120, lime: 24 },
		bulk: 2900,
		chapter: 3,
		serves: { need: 'order', radius: 360 },
		trains: 2,
		prestige: 10,
	},
	yopico: {
		cost: { cacao: 800, timber: 40, stone: 200, lime: 40 },
		bulk: 8400,
		chapter: 4,
		favour: 3,
		gods: ['xipe'],
		prestige: 12,
	},
	coacalco: {
		cost: { cacao: 1200, timber: 60, stone: 200, lime: 40, finery: 20 },
		bulk: 5100,
		chapter: 4,
		favour: 2,
		prestige: 20,
	},
	'serpent-temple': {
		cost: { cacao: 700, timber: 30, stone: 160, lime: 32 },
		bulk: 3400,
		chapter: 4,
		serves: { need: 'faith', radius: 360 },
		favour: 2,
		prestige: 10,
	},
} as const satisfies Record<string, RawWork>
type RawWork = Omit<WorkRule, 'needs' | 'tech'> & {
	needs?: readonly string[]
	tech?: string
}
export type Work = keyof typeof WORKS
export const WORK_IDS = Object.keys(WORKS) as Work[]
export const workRule = (id: Work) => WORKS[id] as WorkRule
/** Each king's temple swallowed the last, so only what it added counts. */
export function workDays(id: Work, stage: number) {
	const { bulk, stages = 1 } = workRule(id)
	if (stages === 1) return daysFor(bulk)
	const size = (at: number) => (TEMPLE_STAGES[at] ?? 0) ** 3
	return daysFor(bulk * (size(stage) - size(stage - 1)))
}

type RawTech = {
	/** Points of learning. */
	cost: number
	chapter: number
	after?: readonly string[]
	/** Goods it takes to try out. */
	pays?: Amounts
	/** A kind of building with people at work in it. */
	staffed?: GameBuilding
	work?: Work
	/** The province it was learned from. */
	held?: Province
}
export type TechRule = Omit<RawTech, 'after'> & { after?: readonly Tech[] }

export const TECHS = {
	seedbeds: { cost: 30, chapter: 0, staffed: 'farm', pays: { timber: 4 } },
	nets: { cost: 30, chapter: 0 },
	piles: { cost: 40, chapter: 0, staffed: 'woodyard', pays: { timber: 10 } },
	kilns: { cost: 50, chapter: 1, after: ['piles'] },
	calendar: { cost: 60, chapter: 1 },
	slings: { cost: 60, chapter: 1 },
	stewards: { cost: 90, chapter: 1, after: ['calendar'] },
	porters: {
		cost: 100,
		chapter: 2,
		after: ['kilns'],
		staffed: 'tianquiztli',
		pays: { maguey: 20 },
	},
	hydraulics: {
		cost: 120,
		chapter: 2,
		after: ['piles'],
		pays: { timber: 30, stone: 30 },
	},
	chinampas: {
		cost: 120,
		chapter: 2,
		after: ['seedbeds'],
		held: 'xochimilco',
		pays: { timber: 40 },
	},
	lists: {
		cost: 130,
		chapter: 2,
		after: ['calendar'],
		work: 'calmecac',
		pays: { cacao: 120 },
	},
	armour: { cost: 120, chapter: 2, after: ['slings'] },
	atlatl: { cost: 130, chapter: 2, after: ['slings'] },
	masonry: {
		cost: 140,
		chapter: 3,
		after: ['hydraulics'],
		staffed: 'stoneyard',
		pays: { stone: 60, lime: 20 },
	},
	healers: {
		cost: 150,
		chapter: 3,
		after: ['calendar'],
		held: 'huaxtepec',
		pays: { cacao: 200 },
	},
	schools: {
		cost: 150,
		chapter: 3,
		staffed: 'telpochcalli',
		pays: { timber: 30, stone: 30 },
	},
	axes: {
		cost: 160,
		chapter: 3,
		held: 'tepequacuilco',
		pays: { cacao: 200 },
	},
	goldwork: {
		cost: 180,
		chapter: 3,
		held: 'coaixtlahuacan',
		pays: { cacao: 250, copal: 10 },
	},
	law: { cost: 160, chapter: 3, after: ['stewards'] },
	channels: {
		cost: 200,
		chapter: 4,
		after: ['hydraulics'],
		work: 'aqueduct',
		pays: { stone: 80, lime: 30 },
	},
	shorn: { cost: 220, chapter: 4, after: ['armour'] },
	garrisons: { cost: 220, chapter: 4, after: ['law'] },
	featherwork: {
		cost: 240,
		chapter: 4,
		after: ['porters'],
		staffed: 'amantla',
		pays: { feathers: 20 },
	},
	sweeping: {
		cost: 240,
		chapter: 5,
		staffed: 'temazcal',
		pays: { timber: 40 },
	},
} as const satisfies Record<string, RawTech>
export type Tech = keyof typeof TECHS
export const TECH_IDS = Object.keys(TECHS) as Tech[]
export const techRule = (id: Tech) => TECHS[id] as TechRule

export type UnitRule = {
	from: 'telpochcalli' | 'eagles' | 'shipyard'
	cost: Amounts
	class: SocialClass
	chapter: number
	tech?: Tech
	men: number
	hp: number
	attack: number
	armour: number
	/** Metres; hand to hand is 4. */
	range: number
	speed: number
	mode: TravelMode
	/** Multiplies the attack or guard for a few seconds. */
	skill: 'volley' | 'charge' | 'hold' | 'capture'
}
export const UNITS = {
	levy: {
		from: 'telpochcalli',
		cost: { cacao: 40, weapons: 6 },
		class: 'macehualtin',
		chapter: 0,
		men: 20,
		hp: 10,
		attack: 1,
		armour: 0.05,
		range: 4,
		speed: 7,
		mode: 'walk',
		skill: 'capture',
	},
	slinger: {
		from: 'telpochcalli',
		cost: { cacao: 45, weapons: 4 },
		class: 'macehualtin',
		chapter: 0,
		men: 20,
		hp: 7,
		attack: 0.8,
		armour: 0,
		range: 60,
		speed: 7.5,
		mode: 'walk',
		skill: 'volley',
	},
	spear: {
		from: 'telpochcalli',
		cost: { cacao: 80, weapons: 10, cloth: 6 },
		class: 'macehualtin',
		chapter: 1,
		tech: 'slings',
		men: 20,
		hp: 13,
		attack: 1.25,
		armour: 0.2,
		range: 5,
		speed: 6.5,
		mode: 'walk',
		skill: 'hold',
	},
	eagle: {
		from: 'eagles',
		cost: { cacao: 220, weapons: 14, cloth: 10, finery: 6 },
		class: 'pipiltin',
		chapter: 2,
		tech: 'armour',
		men: 16,
		hp: 20,
		attack: 2.2,
		armour: 0.32,
		range: 26,
		speed: 7.5,
		mode: 'walk',
		skill: 'volley',
	},
	jaguar: {
		from: 'eagles',
		cost: { cacao: 220, weapons: 16, cloth: 10, finery: 6 },
		class: 'pipiltin',
		chapter: 2,
		tech: 'armour',
		men: 16,
		hp: 24,
		attack: 2.4,
		armour: 0.36,
		range: 4,
		speed: 7.5,
		mode: 'walk',
		skill: 'charge',
	},
	shorn: {
		from: 'eagles',
		cost: { cacao: 420, weapons: 20, cloth: 14, finery: 12 },
		class: 'pipiltin',
		chapter: 4,
		tech: 'shorn',
		men: 12,
		hp: 34,
		attack: 3.4,
		armour: 0.42,
		range: 4,
		speed: 8,
		mode: 'walk',
		skill: 'charge',
	},
	canoe: {
		from: 'shipyard',
		cost: { cacao: 120, timber: 24, weapons: 8 },
		class: 'macehualtin',
		chapter: 1,
		men: 16,
		hp: 14,
		attack: 1.2,
		armour: 0.25,
		range: 55,
		speed: 9,
		mode: 'canoe',
		skill: 'volley',
	},
} as const satisfies Record<string, UnitRule>
export type Unit = keyof typeof UNITS
export const UNIT_IDS = Object.keys(UNITS) as Unit[]
export const unitRule = (id: Unit): UnitRule => UNITS[id]

/** Captives a squad has taken, and what its veterans become. */
export const RANKS = [0, 6, 16, 32, 60]

/** Warriors with this many captives earned the eagle suit, whatever their birth. */
export const RISE = RANKS[3]!

/** What the city can do for a citizen's home. Deeds of one turn share their wait. */
export type DeedRule = {
	turn: 'gift' | 'heal' | 'hear' | 'offer'
	/** Days until the city can do another of the same turn. */
	wait: number
	cost: (people: number) => Amounts
	/** Mood of the home for `CARE_DAYS`. */
	care?: number
}
export const CARE_DAYS = 120
export const DEEDS = {
	maize: {
		turn: 'gift',
		wait: 20,
		cost: (people) => ({ maize: Math.ceil(people / 4) }),
		care: 6,
	},
	pottery: {
		turn: 'gift',
		wait: 20,
		cost: (people) => ({ pottery: Math.ceil(people / 8) }),
		care: 8,
	},
	cloth: {
		turn: 'gift',
		wait: 20,
		cost: (people) => ({ cloth: Math.ceil(people / 8) }),
		care: 10,
	},
	heal: { turn: 'heal', wait: 60, cost: () => ({ cacao: 30, maguey: 2 }) },
	hear: { turn: 'hear', wait: 180, cost: () => ({ cacao: 40 }) },
	offer: { turn: 'offer', wait: 365, cost: () => ({ cacao: 20 }) },
} as const satisfies Record<string, DeedRule>
export type Deed = keyof typeof DEEDS
export const DEED_IDS = Object.keys(DEEDS) as Deed[]
export const deedRule = (id: Deed): DeedRule => DEEDS[id]
/** Unrest below which there is nothing to hear. */
export const CALM = 5

/** Cacao for ten: `buy` what the shore and the merchants bring, `sell` ours. */
export const PRICES: Record<Good, { buy: number; sell: number }> = {
	maize: { buy: 14, sell: 6 },
	greens: { buy: 16, sell: 7 },
	fish: { buy: 16, sell: 8 },
	salt: { buy: 20, sell: 11 },
	timber: { buy: 22, sell: 8 },
	stone: { buy: 22, sell: 8 },
	lime: { buy: 18, sell: 8 },
	maguey: { buy: 12, sell: 5 },
	obsidian: { buy: 26, sell: 12 },
	cotton: { buy: 24, sell: 12 },
	pottery: { buy: 30, sell: 15 },
	cloth: { buy: 56, sell: 34 },
	weapons: { buy: 80, sell: 40 },
	feathers: { buy: 90, sell: 45 },
	copal: { buy: 60, sell: 30 },
	finery: { buy: 190, sell: 120 },
}
/** Moved by one trade route in a veintena. */
export const ROUTE = 10

/** The founding groups Tezozomoc names, and what each brings. */
export const CLANS = [
	'cihuatecpan',
	'yopico',
	'chalman',
	'tlacochcalco',
	'huitznahuac',
] as const
export type Clan = (typeof CLANS)[number]

export const DIFFICULTIES = { calm: 0.6, even: 1, harsh: 1.5 } as const
export type Difficulty = keyof typeof DIFFICULTIES

/** Chapter that opens a building, when it is not there from the start. */
export const OPENS: Partial<Record<GameBuilding, number>> = {
	compound: 1,
	noble: 1,
	weaver: 1,
	pochteca: 1,
	temazcal: 1,
	cuicacalli: 1,
	teccalli: 1,
	watchtower: 1,
	shipyard: 1,
	garden: 2,
	amantla: 2,
	statue: 1,
}

export type Goal =
	| { type: 'people'; count: number }
	| { type: 'class'; class: SocialClass; count: number }
	| { type: 'building'; kind: GameBuilding; count: number }
	| { type: 'work'; id: Work; stage?: number }
	| { type: 'mood'; count: number }
	| { type: 'favour'; count: number }
	| { type: 'prestige'; count: number }
	| { type: 'province'; id: Province }
	| { type: 'provinces'; count: number }
	| { type: 'captives'; count: number }
	| { type: 'stock'; good: Stock; count: number }

/** `goals` finish a chapter; `extra` ones pay `reward` in cacao each. */
export const CHAPTERS: {
	year: number
	goals: Goal[]
	extra: Goal[]
	reward: number
}[] = [
	{
		year: 1325,
		goals: [
			{ type: 'people', count: 260 },
			{ type: 'building', kind: 'farm', count: 4 },
			{ type: 'work', id: 'templo-mayor' },
		],
		extra: [
			{ type: 'mood', count: 60 },
			{ type: 'stock', good: 'fish', count: 150 },
		],
		reward: 200,
	},
	{
		year: 1367,
		goals: [
			{ type: 'people', count: 650 },
			{ type: 'work', id: 'tlacopan' },
			{ type: 'work', id: 'templo-mayor', stage: 2 },
			{ type: 'class', class: 'tolteca', count: 70 },
		],
		extra: [
			{ type: 'work', id: 'calmecac' },
			{ type: 'work', id: 'ballcourt' },
			{ type: 'mood', count: 62 },
		],
		reward: 350,
	},
	{
		year: 1428,
		goals: [
			{ type: 'provinces', count: 3 },
			{ type: 'people', count: 1100 },
			{ type: 'work', id: 'templo-mayor', stage: 3 },
		],
		extra: [
			{ type: 'province', id: 'azcapotzalco' },
			{ type: 'work', id: 'iztapalapa' },
			{ type: 'work', id: 'calmecac' },
		],
		reward: 500,
	},
	{
		year: 1449,
		goals: [
			{ type: 'work', id: 'dike' },
			{ type: 'work', id: 'aqueduct' },
			{ type: 'people', count: 1700 },
			{ type: 'favour', count: 55 },
		],
		extra: [
			{ type: 'provinces', count: 6 },
			{ type: 'work', id: 'templo-mayor', stage: 4 },
			{ type: 'stock', good: 'maize', count: 1200 },
		],
		reward: 800,
	},
	{
		year: 1473,
		goals: [
			{ type: 'province', id: 'tlatelolco' },
			{ type: 'work', id: 'market' },
			{ type: 'people', count: 2400 },
			{ type: 'class', class: 'pipiltin', count: 150 },
		],
		extra: [
			{ type: 'work', id: 'axayacatl' },
			{ type: 'work', id: 'tlatelolco-temple' },
			{ type: 'provinces', count: 9 },
		],
		reward: 1200,
	},
	{
		year: 1502,
		goals: [
			{ type: 'work', id: 'templo-mayor', stage: 7 },
			{ type: 'work', id: 'moctezuma' },
			{ type: 'work', id: 'totocalli' },
			{ type: 'people', count: 3200 },
			{ type: 'mood', count: 60 },
		],
		extra: [
			{ type: 'provinces', count: 14 },
			{ type: 'prestige', count: 700 },
			{ type: 'favour', count: 70 },
		],
		reward: 2000,
	},
]
