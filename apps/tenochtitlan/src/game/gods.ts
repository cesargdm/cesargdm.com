import type { Amounts, GameBuilding } from './rules'

export const GODS = [
	'tlaloc',
	'huitzilopochtli',
	'quetzalcoatl',
	'tezcatlipoca',
	'xipe',
	'yacatecuhtli',
] as const
export type God = (typeof GODS)[number]

type GodRule = {
	/** Chapter from which the god expects a cult of its own. */
	chapter: number
	/** What a temple of the god gains from standing beside. */
	near: readonly GameBuilding[]
	/** What the god asks for, for a hundred people. */
	gift: Amounts
}
/** Patrons as Sahagún's first book gives them: farmers, warriors, priests, youth, goldsmiths, merchants. */
export const GOD_RULES: Record<God, GodRule> = {
	tlaloc: {
		chapter: 0,
		near: ['farm', 'fishery'],
		gift: { greens: 8, fish: 8 },
	},
	huitzilopochtli: {
		chapter: 0,
		near: ['armoury'],
		gift: { maize: 10, greens: 6 },
	},
	quetzalcoatl: {
		chapter: 1,
		near: ['compound'],
		gift: { copal: 2, cloth: 2 },
	},
	tezcatlipoca: {
		chapter: 1,
		near: ['telpochcalli'],
		gift: { copal: 2, pottery: 4 },
	},
	xipe: {
		chapter: 2,
		near: ['amantla'],
		gift: { maize: 10, maguey: 6 },
	},
	yacatecuhtli: {
		chapter: 2,
		near: ['tianquiztli', 'pochteca'],
		gift: { copal: 2, cacao: 40 },
	},
}
export const NEAR_GAIN = 1.3
export const NEAR_RADIUS = 100

type FeastRule = {
	/** Its place among the eighteen months of twenty days. */
	veintena: number
	gods: readonly God[]
	/** For a hundred people. */
	cost: Amounts
	/** Unrest it takes away beyond what any feast does. */
	calms?: number
}
/** Order and patrons follow Sahagún, whose year begins with Atlcahualo. */
export const FEASTS = {
	atlcahualo: {
		veintena: 0,
		gods: ['tlaloc', 'quetzalcoatl'],
		cost: { cacao: 12, greens: 4 },
	},
	tlacaxipehualiztli: {
		veintena: 1,
		gods: ['xipe'],
		cost: { cacao: 14, maize: 8 },
	},
	toxcatl: {
		veintena: 4,
		gods: ['tezcatlipoca'],
		cost: { cacao: 14, maize: 6 },
	},
	etzalcualiztli: {
		veintena: 5,
		gods: ['tlaloc'],
		cost: { cacao: 8, maize: 6, greens: 6 },
	},
	hueytecuilhuitl: {
		veintena: 7,
		gods: [],
		cost: { maize: 14 },
		calms: 10,
	},
	tlaxochimaco: {
		veintena: 8,
		gods: ['huitzilopochtli', 'yacatecuhtli'],
		cost: { cacao: 12, maguey: 3 },
	},
	panquetzaliztli: {
		veintena: 14,
		gods: ['huitzilopochtli'],
		cost: { cacao: 14, maize: 8, maguey: 3 },
	},
} as const satisfies Record<string, FeastRule>
export type Feast = keyof typeof FEASTS
export const FEAST_IDS = Object.keys(FEASTS) as Feast[]
export const feastRule = (id: Feast): FeastRule => FEASTS[id]
export const FEAST_FAVOUR = 15

/** Days a god waits for a gift, and what the answer brings. */
export const WISH_DAYS = 150
export const WISH = { granted: 22, spurned: -15 }
