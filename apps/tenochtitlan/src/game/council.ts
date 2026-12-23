import { provinceRule } from './provinces'
import type { Province } from './provinces'
import type { Amounts, Stock } from './rules'

/** Offices of the palace. Each reign fills one more, or raises one again. */
export const SEATS = [
	'tlacateccatl',
	'cihuacoatl',
	'calpixqui',
	'pochtecatl',
	'priest',
] as const
export type Seat = (typeof SEATS)[number]
export const SEAT_RANKS = 3

/** What a decision brings; goods below nought are paid. */
export type Effect = {
	goods?: Amounts
	people?: number
	favour?: number
	prestige?: number
	unrest?: number
	/** Loyalty of every province held. */
	loyalty?: number
	/** War parties it brings upon the city. */
	raid?: number
	/** A town that joins the city's side. */
	takes?: Province
}
type PetitionRule = {
	/** First and last chapter it may come in. */
	from: number
	to: number
	/** First year it may come in. */
	since?: number
	/** Only while this town is held, or is not. */
	held?: Province
	unheld?: Province
	/** Only once the city holds anything. */
	empire?: boolean
	/** The second is what happens when no one answers. */
	choices: readonly [Effect, Effect]
}

/** Days a petitioner waits. */
export const PATIENCE = 120

/**
 * Drawn from what Durán, Sahagún, Tezozomoc and Ixtlilxochitl tell of each
 * reign; the amounts are for the game.
 */
export const PETITIONS = {
	fishers: {
		from: 0,
		to: 1,
		choices: [{ goods: { timber: -20, fish: 70 }, unrest: -4 }, { unrest: 6 }],
	},
	newcomers: {
		from: 0,
		to: 2,
		choices: [
			{ goods: { maize: -30 }, people: 24, prestige: 3 },
			{ goods: { cacao: 60 }, prestige: -2 },
		],
	},
	culhuacan: {
		from: 1,
		to: 1,
		since: 1370,
		choices: [{ goods: { cacao: -150 }, prestige: 16 }, { favour: 6 }],
	},
	'lake-shrine': {
		from: 0,
		to: 1,
		choices: [
			{ goods: { stone: -25, timber: -10 }, favour: 14 },
			{ favour: -5 },
		],
	},
	raft: {
		from: 1,
		to: 1,
		choices: [
			{ goods: { maize: -60, greens: -30 }, prestige: 14 },
			{ prestige: 4, raid: 1 },
		],
	},
	cuauhnahuac: {
		from: 1,
		to: 1,
		since: 1391,
		choices: [
			{ goods: { cacao: -180, cotton: 90 }, prestige: 8 },
			{ goods: { cacao: 40 } },
		],
	},
	envoys: {
		from: 1,
		to: 1,
		since: 1391,
		choices: [
			{ goods: { cacao: -220 }, prestige: 10, unrest: -10 },
			{ unrest: 10 },
		],
	},
	alliance: {
		from: 2,
		to: 2,
		unheld: 'azcapotzalco',
		choices: [
			{
				goods: { cacao: -300, cloth: -20 },
				prestige: 10,
				takes: 'azcapotzalco',
			},
			{ prestige: 4 },
		],
	},
	lands: {
		from: 2,
		to: 3,
		held: 'azcapotzalco',
		choices: [
			{ goods: { cacao: 350 }, prestige: 12, unrest: 16 },
			{ goods: { maize: 120 }, unrest: -16 },
		],
	},
	books: {
		from: 2,
		to: 2,
		choices: [{ prestige: 14, favour: -8 }, { favour: 8 }],
	},
	songs: {
		from: 2,
		to: 5,
		choices: [{ goods: { cacao: -160 }, prestige: 6, unrest: -14 }, {}],
	},
	merchants: {
		from: 2,
		to: 5,
		choices: [
			{ goods: { weapons: -20 }, prestige: 12 },
			{ goods: { cacao: -200, feathers: 10 }, prestige: -3 },
		],
	},
	'chalco-stone': {
		from: 3,
		to: 3,
		unheld: 'chalco',
		choices: [
			{ goods: { cacao: -280, stone: 140 } },
			{ prestige: 8, loyalty: -6 },
		],
	},
	nezahualcoyotl: {
		from: 3,
		to: 3,
		choices: [
			{ goods: { cacao: -350, timber: 140, stone: 140 }, prestige: 8 },
			{ prestige: -4 },
		],
	},
	totonacs: {
		from: 3,
		to: 3,
		choices: [
			{ goods: { maize: -200 }, prestige: 12, unrest: -14 },
			{ goods: { maize: 120 }, people: -45, unrest: 12 },
		],
	},
	granaries: {
		from: 3,
		to: 3,
		choices: [
			{ goods: { maize: -250 }, people: 30, unrest: -20 },
			{ people: -60, unrest: 14 },
		],
	},
	harvest: {
		from: 3,
		to: 5,
		empire: true,
		choices: [{ goods: { maize: -160 }, loyalty: 18 }, { loyalty: -8 }],
	},
	counterfeit: {
		from: 3,
		to: 5,
		choices: [
			{ goods: { cacao: -60 }, prestige: 4, unrest: -8 },
			{ goods: { cacao: -180 }, unrest: 6 },
		],
	},
	measures: {
		from: 3,
		to: 5,
		choices: [
			{ unrest: -12, prestige: 4 },
			{ goods: { cacao: 220 }, unrest: 10 },
		],
	},
	moquihuix: {
		from: 4,
		to: 4,
		unheld: 'tlatelolco',
		choices: [{ goods: { weapons: -25 }, prestige: 16 }, { raid: 2 }],
	},
	'round-stone': {
		from: 4,
		to: 5,
		choices: [
			{ goods: { stone: -150, cacao: -250 }, favour: 16, prestige: 16 },
			{ favour: -4 },
		],
	},
	spring: {
		from: 4,
		to: 4,
		since: 1499,
		held: 'coyoacan',
		choices: [
			{ goods: { stone: -100, fish: 160 }, prestige: 14, unrest: 18 },
			{ loyalty: 6 },
		],
	},
	guests: {
		from: 4,
		to: 5,
		choices: [
			{ goods: { cacao: -500, finery: -10 }, prestige: 26, loyalty: 6 },
			{ prestige: -4 },
		],
	},
	household: {
		from: 5,
		to: 5,
		choices: [{ prestige: 18, unrest: 14 }, { unrest: -8 }],
	},
	comet: {
		from: 5,
		to: 5,
		choices: [
			{ goods: { cacao: -500, maize: -150 }, favour: 22 },
			{ unrest: 16, favour: -8 },
		],
	},
	strangers: {
		from: 5,
		to: 5,
		choices: [{ goods: { finery: -15 }, prestige: 22 }, { unrest: 10 }],
	},
} as const satisfies Record<string, PetitionRule>
export type Petition = keyof typeof PETITIONS
export const PETITION_IDS = Object.keys(PETITIONS) as Petition[]
export const petitionRule = (id: Petition): PetitionRule => PETITIONS[id]

/** How a beaten town is treated. */
export const TERMS = ['tribute', 'sack', 'ally'] as const
export type Terms = (typeof TERMS)[number]
/** Months of tribute a sack carries off at once. */
const LOOT = 12
/** Share of an ally's own strength that marches with ours. */
export const LEVY = 0.07

/** What an embassy carries, and the renown a town must have heard of. */
export function embassy(id: Province) {
	const { strength, march } = provinceRule(id)
	return {
		cost: { cacao: strength * 2, cloth: Math.ceil(strength / 8) } as Amounts,
		prestige: Math.round(strength * 0.4),
		days: march * 2,
	}
}

/** What a choice would take, as a price. */
export const priceOf = ({ goods = {} }: Effect): Amounts =>
	Object.fromEntries(
		(Object.entries(goods) as [Stock, number][])
			.filter(([, count]) => count < 0)
			.map(([good, count]) => [good, -count]),
	)

/** Loot and captives a sack would bring. */
export function spoils(id: Province) {
	const { tribute, strength } = provinceRule(id)
	const goods: Amounts = Object.fromEntries(
		Object.entries(tribute).map(([good, n]) => [good, n * LOOT]),
	)
	return { goods, captives: Math.round(strength / 10) }
}

/** Conditions of the whole city, good ones first. */
export const CONDITIONS = {
	plenty: true,
	devout: true,
	content: true,
	renown: true,
	shunned: false,
	restless: false,
	thieves: false,
} as const
export type Condition = keyof typeof CONDITIONS
