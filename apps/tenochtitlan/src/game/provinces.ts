import type { LatLon } from '@city/geo'

import type { Amounts } from './rules'

export type ProvinceRule = {
	name: string
	at: LatLon
	/** What its army weighs against ours. */
	strength: number
	/** Days on the road. */
	march: number
	chapter: number
	/** Sent every veintena under a light burden; a heavy one doubles it. */
	tribute: Amounts
	/** Fought for captives by agreement; it cannot be held. */
	flower?: boolean
	prestige: number
}

/** Names and tribute follow the Codex Mendoza; strengths are for the game. */
export const PROVINCES = {
	coyoacan: {
		name: 'Coyohuacan',
		at: [19.35, -99.162],
		strength: 60,
		march: 6,
		chapter: 2,
		tribute: { stone: 5, timber: 3 },
		prestige: 6,
	},
	azcapotzalco: {
		name: 'Azcapotzalco',
		at: [19.484, -99.184],
		strength: 130,
		march: 6,
		chapter: 2,
		tribute: { maize: 8, cacao: 40 },
		prestige: 20,
	},
	xochimilco: {
		name: 'Xochimilco',
		at: [19.257, -99.104],
		strength: 90,
		march: 8,
		chapter: 2,
		tribute: { greens: 9, maize: 6 },
		prestige: 8,
	},
	quauhnahuac: {
		name: 'Cuauhnahuac',
		at: [18.922, -99.234],
		strength: 170,
		march: 14,
		chapter: 2,
		tribute: { cotton: 6, cloth: 3 },
		prestige: 8,
	},
	chalco: {
		name: 'Chalco',
		at: [19.262, -98.897],
		strength: 240,
		march: 10,
		chapter: 3,
		tribute: { maize: 14, timber: 5 },
		prestige: 14,
	},
	huaxtepec: {
		name: 'Huaxtepec',
		at: [18.885, -98.967],
		strength: 210,
		march: 16,
		chapter: 3,
		tribute: { cotton: 8, cloth: 3 },
		prestige: 8,
	},
	atotonilco: {
		name: 'Atotonilco',
		at: [20, -99.22],
		strength: 200,
		march: 18,
		chapter: 3,
		tribute: { stone: 9, maize: 4 },
		prestige: 8,
	},
	tepequacuilco: {
		name: 'Tepequacuilco',
		at: [18.3, -99.476],
		strength: 260,
		march: 26,
		chapter: 3,
		tribute: { cloth: 5, cacao: 30 },
		prestige: 9,
	},
	coaixtlahuacan: {
		name: 'Coaixtlahuacan',
		at: [17.72, -97.32],
		strength: 420,
		march: 40,
		chapter: 3,
		tribute: { feathers: 3, cloth: 4 },
		prestige: 14,
	},
	cuetlaxtlan: {
		name: 'Cuetlaxtlan',
		at: [18.9, -96.2],
		strength: 400,
		march: 38,
		chapter: 3,
		tribute: { cacao: 120, feathers: 2 },
		prestige: 13,
	},
	tepeacac: {
		name: 'Tepeyacac',
		at: [18.965, -97.9],
		strength: 360,
		march: 26,
		chapter: 3,
		tribute: { stone: 6, weapons: 3 },
		prestige: 12,
	},
	tlatelolco: {
		name: 'Tlatelolco',
		at: [19.451, -99.137],
		strength: 320,
		march: 2,
		chapter: 4,
		tribute: { cacao: 80 },
		prestige: 25,
	},
	tuluca: {
		name: 'Tolocan',
		at: [19.292, -99.654],
		strength: 420,
		march: 14,
		chapter: 4,
		tribute: { maize: 16, cloth: 3 },
		prestige: 12,
	},
	quahuacan: {
		name: 'Cuahuacan',
		at: [19.66, -99.42],
		strength: 300,
		march: 12,
		chapter: 4,
		tribute: { timber: 14 },
		prestige: 8,
	},
	tochpan: {
		name: 'Tochpan',
		at: [20.95, -97.4],
		strength: 520,
		march: 44,
		chapter: 4,
		tribute: { cloth: 7, cotton: 6 },
		prestige: 13,
	},
	tochtepec: {
		name: 'Tochtepec',
		at: [18.09, -96.12],
		strength: 560,
		march: 46,
		chapter: 4,
		tribute: { cacao: 150, feathers: 5 },
		prestige: 16,
	},
	michhuacan: {
		name: 'Michhuacan',
		at: [19.62, -101.58],
		strength: 1900,
		march: 40,
		chapter: 4,
		tribute: { obsidian: 10, cacao: 160 },
		prestige: 60,
	},
	coyolapan: {
		name: 'Coyolapan',
		at: [17, -96.77],
		strength: 640,
		march: 52,
		chapter: 5,
		tribute: { maize: 8, cloth: 8 },
		prestige: 15,
	},
	cihuatlan: {
		name: 'Cihuatlan',
		at: [17.64, -101.55],
		strength: 600,
		march: 54,
		chapter: 5,
		tribute: { cacao: 90, cotton: 14 },
		prestige: 15,
	},
	xoconochco: {
		name: 'Xoconochco',
		at: [14.9, -92.45],
		strength: 820,
		march: 96,
		chapter: 5,
		tribute: { cacao: 220, feathers: 9 },
		prestige: 24,
	},
	huexotzinco: {
		name: 'Huexotzinco',
		at: [19.16, -98.4],
		strength: 420,
		march: 16,
		chapter: 3,
		tribute: {},
		flower: true,
		prestige: 2,
	},
	tlaxcallan: {
		name: 'Tlaxcallan',
		at: [19.33, -98.17],
		strength: 640,
		march: 18,
		chapter: 3,
		tribute: {},
		flower: true,
		prestige: 3,
	},
} as const satisfies Record<string, ProvinceRule>

export type Province = keyof typeof PROVINCES
export const PROVINCE_IDS = Object.keys(PROVINCES) as Province[]
export const provinceRule = (id: Province): ProvinceRule => PROVINCES[id]
