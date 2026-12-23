import type { Drive, Kin, Need, Portrait, Reason, Task, Trade } from './life'
import type { Locale } from './locale'
import { NAHUATL_SIGNS, NAHUATL_TRADES } from './nahuatl'

type LifeCopy = {
	/** Each trade of a man and of a woman. */
	trades: Record<Trade, string | readonly [string, string]>
	tasks: Record<Task, string>
	reasons: Record<Reason, string>
	/** Names for a drive turned round: a full bar is a content person. */
	wellbeing: Record<Drive, string>
	lacks: Record<Need, string>
	/** What someone of the household is to a person, a man and a woman. */
	kin: Record<Kin, readonly [string, string]>
	/** The twenty day signs, from the first. */
	signs: readonly string[]
	born: string
	years: (age: number) => string
	walking: (task: string) => string
}

export const LIFE_COPY: Record<Locale, LifeCopy> = {
	en: {
		trades: {
			infant: 'Small child',
			child: 'Child',
			pupil: 'Pupil of the youths’ house',
			novice: 'Pupil of the calmecac',
			elder: 'Elder',
			homemaker: 'Runs the household',
			farmer: 'Chinampa farmer',
			builder: 'Builder on labour duty',
			porter: 'Porter',
			matmaker: 'Mat maker',
			seller: 'Market seller',
			priest: 'Priest',
			lord: 'Lord',
			fisher: 'Fisher',
			salter: 'Salt maker',
			steward: 'Granary steward',
			woodworker: 'Carpenter',
			mason: 'Stoneworker',
			potter: 'Potter',
			weaver: 'Weaver',
			armourer: 'Weapon maker',
			featherworker: 'Featherworker',
			merchant: 'Long-distance merchant',
			bathkeeper: 'Steam bath keeper',
			singer: 'Singer',
			gardener: 'Gardener',
			judge: 'Judge',
			watchman: 'Watchman',
			teacher: 'Master of the youths’ house',
			boatwright: 'Canoe maker',
			warrior: 'Warrior',
			healer: 'Healer',
			goldsmith: 'Goldsmith',
			scribe: 'Painter of books',
		},
		tasks: {
			sleep: 'Sleeping',
			atole: 'Drinking atole',
			eat: 'Eating tortillas and chilli',
			drink: 'Fetching water',
			work: 'Working',
			study: 'Learning',
			pray: 'At prayer',
			bathe: 'In the steam bath',
			shop: 'At the market',
			talk: 'Talking with neighbours',
			sing: 'Singing and dancing',
			grind: 'Grinding maize',
			spin: 'Weaving',
			mend: 'Mending tools',
			sweep: 'Sweeping the yard',
			firewood: 'Bringing firewood',
			play: 'Playing',
			rest: 'Resting',
		},
		reasons: {
			night: 'It is late',
			hunger: 'Hungry',
			thirst: 'Thirsty',
			duty: 'Hours of work',
			devotion: 'Owes the gods an offering',
			dirt: 'Wants to be clean',
			market: 'Market day for the household',
			company: 'Wants company',
			household: 'The house needs it',
			age: 'At their age, time to spare',
		},
		wellbeing: {
			hunger: 'Food',
			thirst: 'Water',
			tiredness: 'Rest',
			devotion: 'Peace with the gods',
			dirt: 'Cleanliness',
			company: 'Company',
		},
		lacks: {
			water: 'No water nearby',
			faith: 'No temple nearby',
			market: 'No market nearby',
			bath: 'No steam bath nearby',
			leisure: 'No house of song nearby',
			learning: 'No school nearby',
		},
		kin: {
			spouse: ['Husband', 'Wife'],
			parent: ['Father', 'Mother'],
			child: ['Son', 'Daughter'],
			sibling: ['Brother', 'Sister'],
			grandparent: ['Grandfather', 'Grandmother'],
			grandchild: ['Grandson', 'Granddaughter'],
			uncle: ['Uncle', 'Aunt'],
			nephew: ['Nephew', 'Niece'],
			inlaw: ['In-law', 'In-law'],
		},
		signs:
			'Crocodile Wind House Lizard Serpent Death Deer Rabbit Water Dog Monkey Grass Reed Jaguar Eagle Vulture Movement Flint Rain Flower'.split(
				' ',
			),
		born: 'Born on',
		years: (age) => (age === 1 ? '1 year old' : `${age} years old`),
		walking: (task) => `On the way: ${task.toLowerCase()}`,
	},
	es: {
		trades: {
			infant: ['Niño pequeño', 'Niña pequeña'],
			child: ['Niño', 'Niña'],
			pupil: ['Alumno del telpochcalli', 'Alumna del telpochcalli'],
			novice: 'Alumno del calmécac',
			elder: ['Anciano', 'Anciana'],
			homemaker: 'Lleva la casa',
			farmer: ['Chinampero', 'Chinampera'],
			builder: 'En obra por tequio',
			porter: 'Tameme',
			matmaker: ['Petatero', 'Petatera'],
			seller: ['Vendedor del tianguis', 'Vendedora del tianguis'],
			priest: 'Sacerdote',
			lord: ['Señor', 'Señora'],
			fisher: ['Pescador', 'Pescadora'],
			salter: ['Salinero', 'Salinera'],
			steward: 'Mayordomo del granero',
			woodworker: 'Carpintero',
			mason: 'Cantero',
			potter: ['Alfarero', 'Alfarera'],
			weaver: ['Tejedor', 'Tejedora'],
			armourer: 'Armero',
			featherworker: ['Amanteca', 'Amanteca'],
			merchant: 'Pochteca',
			bathkeeper: ['Encargado del temazcal', 'Encargada del temazcal'],
			singer: ['Cantor', 'Cantora'],
			gardener: ['Jardinero', 'Jardinera'],
			judge: 'Juez',
			watchman: 'Vigía',
			teacher: 'Maestro del telpochcalli',
			boatwright: 'Constructor de canoas',
			warrior: 'Guerrero',
			healer: ['Curandero', 'Curandera'],
			goldsmith: 'Orfebre',
			scribe: 'Pintor de libros',
		},
		tasks: {
			sleep: 'Duerme',
			atole: 'Toma atole',
			eat: 'Come tortillas con chile',
			drink: 'Va por agua',
			work: 'Trabaja',
			study: 'Aprende',
			pray: 'Reza',
			bathe: 'En el temazcal',
			shop: 'En el tianguis',
			talk: 'Platica con vecinos',
			sing: 'Canta y baila',
			grind: 'Muele maíz',
			spin: 'Teje',
			mend: 'Repara herramientas',
			sweep: 'Barre el patio',
			firewood: 'Trae leña',
			play: 'Juega',
			rest: 'Descansa',
		},
		reasons: {
			night: 'Ya es tarde',
			hunger: 'Tiene hambre',
			thirst: 'Tiene sed',
			duty: 'Horas de trabajo',
			devotion: 'Debe una ofrenda a los dioses',
			dirt: 'Quiere bañarse',
			market: 'Día de tianguis para la casa',
			company: 'Quiere compañía',
			household: 'La casa lo necesita',
			age: 'A su edad le sobra tiempo',
		},
		wellbeing: {
			hunger: 'Alimento',
			thirst: 'Agua',
			tiredness: 'Descanso',
			devotion: 'En paz con los dioses',
			dirt: 'Limpieza',
			company: 'Compañía',
		},
		lacks: {
			water: 'Sin agua cerca',
			faith: 'Sin templo cerca',
			market: 'Sin tianguis cerca',
			bath: 'Sin temazcal cerca',
			leisure: 'Sin casa de canto cerca',
			learning: 'Sin escuela cerca',
		},
		kin: {
			spouse: ['Esposo', 'Esposa'],
			parent: ['Padre', 'Madre'],
			child: ['Hijo', 'Hija'],
			sibling: ['Hermano', 'Hermana'],
			grandparent: ['Abuelo', 'Abuela'],
			grandchild: ['Nieto', 'Nieta'],
			uncle: ['Tío', 'Tía'],
			nephew: ['Sobrino', 'Sobrina'],
			inlaw: ['Pariente político', 'Pariente política'],
		},
		signs:
			'Lagarto Viento Casa Lagartija Serpiente Muerte Venado Conejo Agua Perro Mono Hierba Caña Jaguar Águila Zopilote Movimiento Pedernal Lluvia Flor'.split(
				' ',
			),
		born: 'Nació en',
		years: (age) => (age === 1 ? '1 año' : `${age} años`),
		walking: (task) => `En camino: ${task.toLowerCase()}`,
	},
}

export function tradeOf(locale: Locale, { trade, woman }: Portrait) {
	const name = LIFE_COPY[locale].trades[trade]
	const word = NAHUATL_TRADES[trade]
	return `${typeof name === 'string' ? name : name[woman ? 1 : 0]}${word ? ` (${word})` : ''}`
}

/** The day someone was born on, as in 4 Ehecatl (Wind). */
export function birthday(locale: Locale, { sign: [count, sign] }: Portrait) {
	const { born, signs } = LIFE_COPY[locale]
	return `${born} ${count} ${NAHUATL_SIGNS[sign]} (${signs[sign]})`
}

export function doingNow(locale: Locale, { task, walking }: Portrait) {
	const copy = LIFE_COPY[locale]
	return walking ? copy.walking(copy.tasks[task]) : copy.tasks[task]
}
