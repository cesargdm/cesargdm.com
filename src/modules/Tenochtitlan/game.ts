import type { Locale } from '@/lib/i18n'

type GameCopy = {
	title: string
	paragraphs: string[]
	shots: { file: string; alt: string }[]
}

export const GAME_COPY: Record<Locale, GameCopy> = {
	en: {
		title: 'The game',
		paragraphs: [
			'The same city is becoming a game for iPhone and iPad, now in testing. It starts in 1325 with a few reed houses on a muddy island and follows six reigns, up to 1519. Each reign sets goals, and you win land from the lake one block at a time.',
			'It is a city builder first, in the line of Imperivm Civitas and Nova Roma. Families need maize, fresh water, a market and a temple. Workshops turn cotton, clay and obsidian into goods. Six gods expect their feasts, and neglect has a price. War exists, but envoys, marriages and trade can win every province without a battle.',
			'Everyone in the streets has a home, an age and a trade. They wake, fetch water, work, eat, pray and sleep. Tap one and the game says what they are doing and what they lack.',
			'The bad years are the recorded ones: the flood of 1449, the famine of One Rabbit in 1454, the earthquake of 1475. Small change is cacao, and larger sums are counted in quachtli, lengths of cotton cloth. There are no coins, because there were none.',
		],
		shots: [
			{ file: 'city-en', alt: 'The island city in the game, seen from above' },
			{ file: 'house-en', alt: 'A house and what its family has and lacks' },
			{ file: 'gods-en', alt: 'The six gods and how pleased each one is' },
		],
	},
	es: {
		title: 'El juego',
		paragraphs: [
			'Esta misma ciudad se está convirtiendo en un juego para iPhone y iPad, ahora en pruebas. Empieza en 1325 con unas casas de carrizo en un islote lodoso y sigue seis reinados, hasta 1519. Cada reinado pone metas, y la tierra se le gana al lago manzana por manzana.',
			'Es ante todo un juego de construir ciudad, en la línea de Imperivm Civitas y Nova Roma. Las familias necesitan maíz, agua dulce, un mercado y un templo. Los talleres convierten algodón, barro y obsidiana en bienes. Seis dioses esperan sus fiestas, y descuidarlos cuesta. Hay guerra, pero con embajadas, matrimonios y comercio se puede ganar cada provincia sin una batalla.',
			'Cada persona en la calle tiene casa, edad y oficio. Despierta, va por agua, trabaja, come, reza y duerme. Al tocarla, el juego dice qué hace y qué le falta.',
			'Los años malos son los registrados: la inundación de 1449, el hambre de Uno Conejo en 1454, el temblor de 1475. El cambio menudo es el cacao y las sumas mayores se cuentan en quachtli, mantas de algodón. No hay monedas, porque no las había.',
		],
		shots: [
			{
				file: 'city-es',
				alt: 'La ciudad en su isla dentro del juego, desde arriba',
			},
			{
				file: 'house-es',
				alt: 'Una casa y lo que su familia tiene y le falta',
			},
			{
				file: 'gods-es',
				alt: 'Los seis dioses y qué tan contento está cada uno',
			},
		],
	},
}
