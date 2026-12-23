import type { Locale } from '@city/locale'

import type { Deed, SocialClass } from '../game/rules'
import type { PackId } from '../shop/packs'

export const APP_COPY: Record<
	Locale,
	{
		loading: string
		by: string
		privacy: string
		settings: string
		cancelOrder: string
		order: string
		info: string
		shop: string
		buy: string
		open: string
		owned: string
		pending: string
		later: string
		offline: string
		packs: Record<PackId, { name: string; about: string }>
		tutorial: string
		skip: string
		deeds: Record<Deed, string>
		seeHome: string
		families: Record<SocialClass, string>
		home: string
		lacks: string
		work: string
		school: string
		household: string
		vitals: Record<'mood' | 'favour' | 'prestige' | 'unrest', string>
	}
> = {
	en: {
		loading: 'Raising the city…',
		by: 'The city of the Mexica, 1325 to 1519',
		privacy: 'Privacy',
		settings: 'Menu',
		cancelOrder: 'Done',
		order: 'Tap the ground to move, or an enemy to attack',
		info: 'Details',
		shop: 'Goods to buy',
		buy: 'Buy',
		open: 'Bring into the city',
		owned: 'You have {n}',
		pending: 'The purchase is waiting for approval.',
		later: 'The store has not confirmed it yet. It will arrive on its own.',
		offline: 'The store is not available now.',
		packs: {
			canoe: {
				name: 'Builders’ canoe',
				about: 'Timber and stone for a new ward',
			},
			caravan: {
				name: 'Merchants’ caravan',
				about: 'Cacao for wages, trade and feasts',
			},
			tribute: {
				name: 'Tribute of a province',
				about: 'Cacao, food, timber, stone and fine goods',
			},
		},
		tutorial: 'Tutorial',
		skip: 'Skip',
		deeds: {
			maize: 'Give maize',
			pottery: 'Give pottery',
			cloth: 'Give cloth',
			heal: 'Send healer',
			hear: 'Hear them',
			offer: 'Offer together',
		},
		seeHome: 'Show home',
		families: {
			macehualtin: 'Commoner family',
			tolteca: 'Artisan family',
			pipiltin: 'Noble family',
		},
		home: 'Home',
		lacks: 'Missing at home',
		work: 'Works at',
		school: 'Learns at',
		household: 'Household',
		vitals: {
			mood: 'Mood',
			favour: 'Favour',
			prestige: 'Prestige',
			unrest: 'Unrest',
		},
	},
	es: {
		loading: 'Levantando la ciudad…',
		by: 'La ciudad de los mexicas, de 1325 a 1519',
		privacy: 'Privacidad',
		settings: 'Menú',
		cancelOrder: 'Listo',
		order: 'Toca el suelo para mover, o a un enemigo para atacar',
		info: 'Detalles',
		shop: 'Bienes a la venta',
		buy: 'Comprar',
		open: 'Llevar a la ciudad',
		owned: 'Tienes {n}',
		pending: 'La compra espera aprobación.',
		later: 'La tienda aún no la confirma. Llegará sola.',
		offline: 'La tienda no está disponible ahora.',
		packs: {
			canoe: {
				name: 'Canoa de constructores',
				about: 'Madera y piedra para un barrio nuevo',
			},
			caravan: {
				name: 'Caravana de mercaderes',
				about: 'Cacao para salarios, comercio y fiestas',
			},
			tribute: {
				name: 'Tributo de una provincia',
				about: 'Cacao, alimento, madera, piedra y bienes finos',
			},
		},
		tutorial: 'Tutorial',
		skip: 'Saltar',
		deeds: {
			maize: 'Dar maíz',
			pottery: 'Dar loza',
			cloth: 'Dar tela',
			heal: 'Enviar curandero',
			hear: 'Escuchar',
			offer: 'Ofrendar',
		},
		seeHome: 'Ver casa',
		families: {
			macehualtin: 'Familia macehual',
			tolteca: 'Familia artesana',
			pipiltin: 'Familia noble',
		},
		home: 'Casa',
		lacks: 'Falta en casa',
		work: 'Trabaja en',
		school: 'Aprende en',
		household: 'Familia',
		vitals: {
			mood: 'Ánimo',
			favour: 'Favor',
			prestige: 'Prestigio',
			unrest: 'Descontento',
		},
	},
}
