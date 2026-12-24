import type { Locale } from '@/lib/i18n'

export const PLAY_URL =
	'https://play.google.com/store/apps/details?id=com.cesargdm.tenochtitlan'

type GameCopy = {
	tagline: string
	play: string
	parts: { title: string; text: string; file: string; alt: string }[]
}

export const GAME_COPY: Record<Locale, GameCopy> = {
	en: {
		tagline:
			'Build the Mexica capital on a lake. Out now on Android, coming soon to iPhone and iPad.',
		play: 'Get it on Google Play',
		parts: [
			{
				title: 'Win a city from the lake',
				text: 'You start in 1325 with a few reed houses on a muddy island and play through six reigns, up to 1519. Each reign sets goals, and you win land from the water one block at a time. Families need maize, fresh water, a market and a temple. Workshops turn cotton, clay and obsidian into goods. War exists, but envoys, marriages and trade can win every province without a battle.',
				file: 'city-en',
				alt: 'The island city in the game, seen from above',
			},
			{
				title: 'Everyone has a life',
				text: 'Everyone in the streets has a home, an age and a trade. They wake, fetch water, work, eat, pray and sleep. Tap one and the game says what they are doing and what they lack.',
				file: 'house-en',
				alt: 'A house and what its family has and lacks',
			},
			{
				title: 'Keep six gods and a hard century',
				text: 'Six gods expect their feasts, and neglect has a price. The bad years are the recorded ones: the flood of 1449, the famine of One Rabbit in 1454, the earthquake of 1475. Small change is cacao, and larger sums are counted in quachtli, lengths of cotton cloth. There are no coins, because there were none.',
				file: 'gods-en',
				alt: 'The six gods and how pleased each one is',
			},
		],
	},
	es: {
		tagline:
			'Construye la capital mexica sobre un lago. Ya está en Android y muy pronto en iPhone y iPad.',
		play: 'Disponible en Google Play',
		parts: [
			{
				title: 'Gánale una ciudad al lago',
				text: 'Empiezas en 1325 con unas casas de carrizo en un islote lodoso y juegas seis reinados, hasta 1519. Cada reinado pone metas, y la tierra se le gana al agua manzana por manzana. Las familias necesitan maíz, agua dulce, un mercado y un templo. Los talleres convierten algodón, barro y obsidiana en bienes. Hay guerra, pero con embajadas, matrimonios y comercio se puede ganar cada provincia sin una batalla.',
				file: 'city-es',
				alt: 'La ciudad en su isla dentro del juego, desde arriba',
			},
			{
				title: 'Cada persona tiene una vida',
				text: 'Cada persona en la calle tiene casa, edad y oficio. Despierta, va por agua, trabaja, come, reza y duerme. Al tocarla, el juego dice qué hace y qué le falta.',
				file: 'house-es',
				alt: 'Una casa y lo que su familia tiene y le falta',
			},
			{
				title: 'Seis dioses y un siglo difícil',
				text: 'Seis dioses esperan sus fiestas, y descuidarlos cuesta. Los años malos son los registrados: la inundación de 1449, el hambre de Uno Conejo en 1454, el temblor de 1475. El cambio menudo es el cacao y las sumas mayores se cuentan en quachtli, mantas de algodón. No hay monedas, porque no las había.',
				file: 'gods-es',
				alt: 'Los seis dioses y qué tan contento está cada uno',
			},
		],
	},
}
