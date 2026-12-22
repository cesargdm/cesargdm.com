import type { Locale } from '@city/locale'

import type { PackId } from '../shop/packs'

export const APP_COPY: Record<
	Locale,
	{
		loading: string
		by: string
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
		vitals: Record<'mood' | 'favour' | 'prestige' | 'unrest', string>
	}
> = {
	en: {
		loading: 'Raising the city…',
		by: 'The city of the Mexica, 1325 to 1519',
		settings: 'Menu',
		cancelOrder: 'Done',
		order: 'Tap the ground to move, or an enemy to attack',
		info: 'Details',
		shop: 'Goods to buy',
		buy: 'Buy',
		open: 'Bring into the city',
		owned: 'You have {n}',
		pending: 'The purchase is waiting for approval.',
		later: 'The App Store has not confirmed it yet. It will arrive on its own.',
		offline: 'The App Store is not available now.',
		packs: {
			canoe: {
				name: 'Builders’ canoe',
				about: 'Timber and stone for a new ward',
			},
			caravan: {
				name: 'Merchants’ caravan',
				about: 'Cacao for wages, trade and festivals',
			},
			tribute: {
				name: 'Tribute of a province',
				about: 'Cacao, food, timber, stone and fine goods',
			},
		},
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
		settings: 'Menú',
		cancelOrder: 'Listo',
		order: 'Toca el suelo para mover, o a un enemigo para atacar',
		info: 'Detalles',
		shop: 'Bienes a la venta',
		buy: 'Comprar',
		open: 'Llevar a la ciudad',
		owned: 'Tienes {n}',
		pending: 'La compra espera aprobación.',
		later: 'El App Store aún no la confirma. Llegará sola.',
		offline: 'El App Store no está disponible ahora.',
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
		vitals: {
			mood: 'Ánimo',
			favour: 'Favor',
			prestige: 'Prestigio',
			unrest: 'Descontento',
		},
	},
}
