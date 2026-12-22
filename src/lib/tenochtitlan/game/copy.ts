import type { Locale } from '@/lib/i18n'

import type { Use } from './land'
import type {
	Clan,
	Difficulty,
	Need,
	SocialClass,
	Stock,
	Tech,
	Unit,
	UnitRule,
} from './rules'
import type { Alert, News, Refusal } from './sim'

export type Menu =
	| 'homes'
	| 'food'
	| 'crafts'
	| 'life'
	| 'war'
	| 'land'
	| 'works'
	| 'learning'
	| 'trade'
	| 'empire'
	| 'army'
	| 'city'

export type Step =
	| 'homes'
	| 'food'
	| 'wood'
	| 'faith'
	| 'water'
	| 'market'
	| 'land'
	| 'temple'

type GameCopy = {
	play: string
	newGame: string
	continue: string
	/** `{year}` is filled in. */
	saved: string
	replaces: string
	leave: string
	clan: string
	difficulty: string
	start: string
	failed: string
	menus: Record<Menu, string>
	stocks: Record<Stock, string>
	classes: Record<SocialClass, string>
	needs: Record<Need, string>
	clans: Record<Clan, { name: string; gift: string }>
	difficulties: Record<Difficulty, string>
	refusals: Record<Refusal, string>
	uses: Record<Use, { name: string; about: string }>
	techs: Record<Tech, { name: string; about: string }>
	units: Record<Unit, string>
	skills: Record<UnitRule['skill'], { name: string; about: string }>
	ranks: string[]
	/** `{x}` is what the news is about. */
	news: Record<News['id'], string>
	alerts: Record<Alert['id'], string>
	chapters: { title: string; story: string }[]
	steps: Record<Step, string>
	taxes: [string, string, string]
	/** Words round the numbers, `{n}` and `{x}` filled in. */
	ui: Record<
		| 'pause'
		| 'speed'
		| 'fullscreen'
		| 'close'
		| 'population'
		| 'people'
		| 'mood'
		| 'favour'
		| 'prestige'
		| 'captives'
		| 'unrest'
		| 'month'
		| 'build'
		| 'demolish'
		| 'closeBuilding'
		| 'openBuilding'
		| 'residents'
		| 'workers'
		| 'makes'
		| 'uses'
		| 'serves'
		| 'stores'
		| 'room'
		| 'routes'
		| 'squadRoom'
		| 'underway'
		| 'onFire'
		| 'sick'
		| 'place'
		| 'placeTouch'
		| 'claim'
		| 'claimHint'
		| 'cancel'
		| 'turn'
		| 'goals'
		| 'extras'
		| 'nextReign'
		| 'won'
		| 'wonStory'
		| 'news'
		| 'noNews'
		| 'nextSteps'
		| 'show'
		| 'stage'
		| 'begin'
		| 'days'
		| 'done'
		| 'study'
		| 'studying'
		| 'learned'
		| 'points'
		| 'tradeHint'
		| 'buy'
		| 'sell'
		| 'addRoute'
		| 'remove'
		| 'strength'
		| 'ours'
		| 'tribute'
		| 'march'
		| 'marching'
		| 'held'
		| 'rebel'
		| 'free'
		| 'flower'
		| 'loyalty'
		| 'light'
		| 'heavy'
		| 'recruit'
		| 'squads'
		| 'noSquads'
		| 'selectAll'
		| 'disband'
		| 'away'
		| 'morale'
		| 'orderHint'
		| 'enemy'
		| 'men'
		| 'summary'
		| 'income'
		| 'upkeep'
		| 'tax'
		| 'rites'
		| 'festival'
		| 'festivalOn'
		| 'offer'
		| 'jobs'
		| 'hands'
		| 'view'
		| 'viewNone'
		| 'viewStaff'
		| 'capacity'
		| 'net'
		| 'stock'
		| 'opens'
		| 'burdenHint',
		string
	>
}

/** The eighteen months of twenty days, in Sahagún's order. */
const VEINTENAS = [
	'Atlcahualo',
	'Tlacaxipehualiztli',
	'Tozoztontli',
	'Huey Tozoztli',
	'Toxcatl',
	'Etzalcualiztli',
	'Tecuilhuitontli',
	'Huey Tecuilhuitl',
	'Tlaxochimaco',
	'Xocotl Huetzi',
	'Ochpaniztli',
	'Teotleco',
	'Tepeilhuitl',
	'Quecholli',
	'Panquetzaliztli',
	'Atemoztli',
	'Tititl',
	'Izcalli',
	'Nemontemi',
]
export const veintena = (day: number) =>
	VEINTENAS[Math.floor((day % 365) / 20)]!

/** Names a year as the Mexica counted it, so 1519 is 1 Acatl. */
export function yearName(year: number) {
	const from = (cycle: number) => (((year - 1519) % cycle) + cycle) % cycle
	return `${from(13) + 1} ${['Acatl', 'Tecpatl', 'Calli', 'Tochtli'][from(4)]}`
}

const RULERS: [from: number, name: string][] = [
	[1325, 'Tenoch'],
	[1372, 'Acamapichtli'],
	[1391, 'Huitzilihuitl'],
	[1415, 'Chimalpopoca'],
	[1427, 'Itzcoatl'],
	[1440, 'Motecuhzoma Ilhuicamina'],
	[1469, 'Axayacatl'],
	[1481, 'Tizoc'],
	[1486, 'Ahuitzotl'],
	[1502, 'Motecuhzoma Xocoyotzin'],
]
export const rulerOf = (year: number) =>
	RULERS.findLast(([from]) => year >= from)?.[1] ?? 'Tenoch'

export const GAME_COPY: Record<Locale, GameCopy> = {
	en: {
		play: 'Play',
		newGame: 'New game',
		continue: 'Continue',
		saved: 'Saved city, year {year}',
		replaces: 'A new game replaces the saved city.',
		leave: 'Save and leave',
		clan: 'Your calpulli',
		difficulty: 'Difficulty',
		start: 'Found the city',
		failed: 'The game could not start.',
		menus: {
			homes: 'Homes',
			food: 'Food',
			crafts: 'Crafts and trade',
			life: 'Ward life',
			war: 'War and watch',
			land: 'New land',
			works: 'Great works',
			learning: 'Knowledge',
			trade: 'Trade routes',
			empire: 'Provinces',
			army: 'Army',
			city: 'City council',
		},
		stocks: {
			cacao: 'Cacao',
			maize: 'Maize',
			greens: 'Greens and chile',
			fish: 'Fish and fowl',
			salt: 'Salt',
			timber: 'Timber',
			stone: 'Stone',
			obsidian: 'Obsidian',
			cotton: 'Cotton',
			cloth: 'Cloth',
			pottery: 'Pottery',
			feathers: 'Feathers',
			finery: 'Featherwork',
			weapons: 'Weapons',
		},
		classes: {
			macehualtin: 'Commoners',
			tolteca: 'Artisans',
			pipiltin: 'Nobles',
		},
		needs: {
			food: 'Food',
			variety: 'Varied diet',
			water: 'Fresh water',
			faith: 'Temple',
			market: 'Market',
			bath: 'Steam bath',
			leisure: 'Song and play',
			order: 'Order',
			learning: 'Schooling',
			garden: 'Gardens',
		},
		clans: {
			huitznahuac: { name: 'Huitznahuac', gift: 'Squads fight 10% harder' },
			yopico: { name: 'Yopico', gift: 'Temples win 20% more favour' },
			tlacochcalco: {
				name: 'Tlacochcalco',
				gift: 'Armouries make 30% more weapons',
			},
			cihuatecpan: {
				name: 'Cihuatecpan',
				gift: 'More newcomers; weavers make 30% more cloth',
			},
			chalman: { name: 'Chalman', gift: 'Trade pays 20% better' },
		},
		difficulties: { calm: 'Calm', even: 'Even', harsh: 'Harsh' },
		refusals: {
			cost: 'Not enough goods',
			land: 'Needs firm ground you hold',
			taken: 'Something stands here',
			fields: 'Needs a block with raised fields',
			water: 'Needs to touch the water',
			chapter: 'Opens in a later reign',
			tech: 'Needs more knowledge first',
			works: 'Needs another building first',
			tlatelolco: 'Belongs to Tlatelolco',
			room: 'No room for another squad',
			people: 'Not enough people',
			done: 'Done',
			wait: 'Already under way',
		},
		uses: {
			lots: { name: 'House lots', about: 'The most room to build' },
			fields: {
				name: 'Chinampas',
				about: 'Raised fields for four farms, and a strip of lots',
			},
		},
		techs: {
			seedbeds: { name: 'Seedbeds', about: 'Farms yield 30% more' },
			nets: { name: 'Fine nets', about: 'Fishing and salt yield 30% more' },
			piles: { name: 'Pile foundations', about: 'New land costs 25% less' },
			kilns: { name: 'Better kilns', about: 'Potters make 40% more' },
			calendar: { name: 'Count of days', about: 'Temples win 25% more favour' },
			slings: { name: 'Spear and shield', about: 'Opens spearmen' },
			stewards: { name: 'Stewards', about: 'Tax brings 20% more' },
			porters: { name: 'Porters’ relays', about: 'Routes carry 50% more' },
			hydraulics: { name: 'Water works', about: 'Opens the dike and aqueduct' },
			armour: {
				name: 'Quilted armour',
				about: 'Squads last longer; opens eagle and jaguar warriors',
			},
			atlatl: { name: 'Dart throwers', about: 'Squads hit 20% harder' },
			masonry: { name: 'Fine masonry', about: 'Great works rise 30% faster' },
			healers: { name: 'Healers', about: 'Sickness passes much sooner' },
			law: { name: 'Courts of law', about: 'Unrest grows a third slower' },
			shorn: { name: 'The shorn ones', about: 'Opens the cuachicque' },
			garrisons: { name: 'Garrisons', about: 'Provinces grow more loyal' },
			featherwork: {
				name: 'Royal featherwork',
				about: 'Featherworkers make 40% more',
			},
		},
		units: {
			levy: 'Ward levy',
			slinger: 'Slingers',
			spear: 'Spearmen',
			eagle: 'Eagle warriors',
			jaguar: 'Jaguar warriors',
			shorn: 'Cuachicque',
			canoe: 'War canoes',
		},
		skills: {
			volley: { name: 'Volley', about: 'Shoots much harder for a moment' },
			charge: { name: 'Charge', about: 'Runs faster and hits much harder' },
			hold: { name: 'Shield wall', about: 'Takes far less harm' },
			capture: { name: 'Take captives', about: 'Seizes most fallen enemies' },
		},
		ranks: ['Recruits', 'Captors', 'Seasoned', 'Veterans', 'Renowned'],
		news: {
			work: 'Finished: {x}',
			chapter: 'A new reign begins',
			extra: 'A side goal is met',
			tech: 'Learned: {x}',
			fire: 'Fire: {x}',
			burnt: 'Burnt down: {x}',
			sick: 'Sickness spreads among the houses',
			riot: 'A crowd riots and sets a house alight',
			raid: 'Enemies approach the city',
			repelled: 'The attack is beaten off',
			sacked: 'The great temple was sacked',
			won: '{x} submits and will send tribute',
			lost: 'The army was beaten at {x}',
			rebel: '{x} refuses to pay tribute',
			flood: 'The lake floods the city',
			dike: 'The dike holds back the flood',
			famine: 'Frost and drought: the harvests fail',
			rains: 'The rains return',
			due: 'Azcapotzalco will ask for maize and fish within three months',
			paid: 'Tribute paid to Azcapotzalco',
			unpaid: 'Tribute unpaid: Azcapotzalco sends warriors',
			festival: 'A festival begins',
			fallen: 'A squad has fallen: {x}',
			flower: 'Captives come home from the flower war with {x}',
		},
		alerts: {
			hungry: 'Food is running out',
			homes: 'Homes are full',
			workers: 'Hands missing: {n}',
			idle: 'People without work: {n}',
			full: 'A store is full',
			unrest: 'Unrest is high',
			enemy: 'Enemies in sight',
			fire: 'A building burns',
			sick: 'Homes with sickness: {n}',
			favour: 'The gods are displeased',
			water: 'Homes without fresh water: {n}',
			faith: 'Homes without a temple: {n}',
			market: 'Homes without a market: {n}',
			bath: 'Homes without a steam bath: {n}',
			leisure: 'Homes without song and play: {n}',
			order: 'Homes without order: {n}',
			learning: 'Homes without schooling: {n}',
			garden: 'Homes without gardens: {n}',
		},
		chapters: [
			{
				title: 'An island of reeds',
				story:
					'1325. The Mexica settle a marshy island no one else wants. Raise a shrine to Huitzilopochtli and learn to live from the lake.',
			},
			{
				title: 'Tributaries of Azcapotzalco',
				story:
					'1367. The Tepanecs own the shore and take their share. Pay them, draw artisans to the city and build a causeway to Tlacopan.',
			},
			{
				title: 'The Triple Alliance',
				story:
					'1428. Chimalpopoca is dead and the Tepanecs close in. Itzcoatl calls the wards to arms: take Azcapotzalco.',
			},
			{
				title: 'Water and hunger',
				story:
					'1446. Motecuhzoma Ilhuicamina rules. Rains swell the lake and frost is coming. Build the dike and the aqueduct, and fill the granaries.',
			},
			{
				title: 'The twin city',
				story:
					'1473. Axayacatl quarrels with Tlatelolco, whose market feeds half the valley. Bring it under your rule.',
			},
			{
				title: 'Heart of the One World',
				story:
					'1502. Motecuhzoma Xocoyotzin takes the throne. Finish the Templo Mayor and the palaces of the greatest city in the land.',
			},
		],
		steps: {
			homes: 'Build five thatched houses so families can settle.',
			food: 'Build a fishers’ landing by the water and a farm on the chinampas.',
			wood: 'Build a timber landing and a stone yard by the water.',
			water: 'Build a water basin near the houses.',
			faith: 'Build a neighbourhood temple near the houses.',
			market: 'Build a ward market near the houses.',
			land: 'Reclaim another block from the lake.',
			temple: 'Begin the Templo Mayor.',
		},
		taxes: ['No tax', 'Fair tax', 'Double tax'],
		ui: {
			pause: 'Pause',
			speed: 'Speed',
			fullscreen: 'Full screen',
			close: 'Close',
			population: 'People and room',
			people: 'People',
			mood: 'Mood',
			favour: 'Favour of the gods',
			prestige: 'Prestige',
			captives: 'Captives',
			unrest: 'Unrest',
			month: 'a month',
			build: 'Build',
			demolish: 'Demolish',
			closeBuilding: 'Stop work',
			openBuilding: 'Resume work',
			residents: 'Residents',
			workers: 'Workers',
			makes: 'Makes',
			uses: 'Uses',
			serves: 'Serves',
			stores: 'Stores',
			room: 'Houses',
			routes: 'Trade routes',
			squadRoom: 'Squads',
			underway: 'Being built',
			onFire: 'On fire',
			sick: 'Sickness',
			place: 'Click to build · X turns · Esc stops',
			placeTouch: 'Tap where to build',
			claim: 'Claim',
			claimHint: 'Choose a golden block next to your land.',
			cancel: 'Cancel',
			turn: 'Turn',
			goals: 'Goals',
			extras: 'Side goals',
			nextReign: 'Begin the next reign',
			won: 'The city is complete',
			wonStory:
				'Tenochtitlan stands as strangers will see it in 1519. You can keep ruling for as long as you like.',
			news: 'News',
			noNews: 'No news yet',
			nextSteps: 'Next step',
			show: 'Show',
			stage: 'Stage {n} of {x}',
			begin: 'Begin',
			days: '{n} days',
			done: 'Built',
			study: 'Study',
			studying: 'Studying',
			learned: 'Learned',
			points: '{n} learning a month',
			tradeHint: 'Each route moves {n} a month. Routes in use: {x}',
			buy: 'Buy',
			sell: 'Sell',
			addRoute: 'Add route',
			remove: 'Remove',
			strength: 'Their strength',
			ours: 'Your chosen squads',
			tribute: 'Tribute a month',
			march: 'March · {n} days each way',
			marching: 'Your army is on the road',
			held: 'Pays tribute',
			rebel: 'In revolt',
			free: 'Independent',
			flower: 'Flower war: fought for captives, never held',
			loyalty: 'Loyalty',
			light: 'Light tribute',
			heavy: 'Double tribute',
			recruit: 'Recruit',
			squads: 'Squads',
			noSquads: 'No squads yet. A youths’ house trains the first ones.',
			selectAll: 'Select all',
			disband: 'Send home',
			away: 'On campaign',
			morale: 'Morale',
			orderHint: 'Click the ground to move, or an enemy to attack.',
			enemy: 'Enemy',
			men: '{n} men',
			summary: 'Goods',
			income: 'Taxes',
			upkeep: 'Upkeep',
			tax: 'Tax',
			rites: 'Rites',
			festival: 'Hold a festival',
			festivalOn: 'Festival under way',
			offer: 'Offer the captives',
			jobs: 'Jobs',
			hands: 'Hands',
			view: 'Colour the homes by',
			viewNone: 'Nothing',
			viewStaff: 'Workers at work',
			capacity: 'Room for each good',
			net: 'A month',
			stock: 'In store',
			opens: 'Opens',
			burdenHint: 'Double tribute wears loyalty down.',
		},
	},
	es: {
		play: 'Jugar',
		newGame: 'Partida nueva',
		continue: 'Continuar',
		saved: 'Ciudad guardada, año {year}',
		replaces: 'Una partida nueva reemplaza la ciudad guardada.',
		leave: 'Guardar y salir',
		clan: 'Tu calpulli',
		difficulty: 'Dificultad',
		start: 'Fundar la ciudad',
		failed: 'No se pudo iniciar el juego.',
		menus: {
			homes: 'Casas',
			food: 'Alimento',
			crafts: 'Oficios y comercio',
			life: 'Vida del barrio',
			war: 'Guerra y guardia',
			land: 'Tierra nueva',
			works: 'Grandes obras',
			learning: 'Saberes',
			trade: 'Rutas de comercio',
			empire: 'Provincias',
			army: 'Ejército',
			city: 'Consejo de la ciudad',
		},
		stocks: {
			cacao: 'Cacao',
			maize: 'Maíz',
			greens: 'Verduras y chile',
			fish: 'Pescado y aves',
			salt: 'Sal',
			timber: 'Madera',
			stone: 'Piedra',
			obsidian: 'Obsidiana',
			cotton: 'Algodón',
			cloth: 'Mantas',
			pottery: 'Loza',
			feathers: 'Plumas',
			finery: 'Arte plumario',
			weapons: 'Armas',
		},
		classes: {
			macehualtin: 'Macehuales',
			tolteca: 'Artesanos',
			pipiltin: 'Nobles',
		},
		needs: {
			food: 'Alimento',
			variety: 'Dieta variada',
			water: 'Agua dulce',
			faith: 'Templo',
			market: 'Mercado',
			bath: 'Temazcal',
			leisure: 'Canto y juego',
			order: 'Orden',
			learning: 'Escuela',
			garden: 'Jardines',
		},
		clans: {
			huitznahuac: {
				name: 'Huitznáhuac',
				gift: 'Los escuadrones pelean 10% mejor',
			},
			yopico: { name: 'Yopico', gift: 'Los templos ganan 20% más favor' },
			tlacochcalco: {
				name: 'Tlacochcalco',
				gift: 'Las armerías hacen 30% más armas',
			},
			cihuatecpan: {
				name: 'Cihuatecpan',
				gift: 'Llega más gente; las tejedoras hacen 30% más mantas',
			},
			chalman: { name: 'Chalman', gift: 'El comercio rinde 20% más' },
		},
		difficulties: { calm: 'Tranquila', even: 'Pareja', harsh: 'Dura' },
		refusals: {
			cost: 'Faltan bienes',
			land: 'Necesita tierra firme tuya',
			taken: 'Aquí ya hay algo',
			fields: 'Necesita una manzana con chinampas',
			water: 'Necesita tocar el agua',
			chapter: 'Se abre en otro reinado',
			tech: 'Primero hace falta otro saber',
			works: 'Primero hace falta otro edificio',
			tlatelolco: 'Pertenece a Tlatelolco',
			room: 'No cabe otro escuadrón',
			people: 'Falta gente',
			done: 'Hecho',
			wait: 'Ya está en marcha',
		},
		uses: {
			lots: { name: 'Solares', about: 'El mayor espacio para construir' },
			fields: {
				name: 'Chinampas',
				about:
					'Campos para cuatro casas de chinamperos y una franja de solares',
			},
		},
		techs: {
			seedbeds: { name: 'Almácigos', about: 'Las chinampas rinden 30% más' },
			nets: { name: 'Redes finas', about: 'La pesca y la sal rinden 30% más' },
			piles: {
				name: 'Cimientos de pilotes',
				about: 'La tierra nueva cuesta 25% menos',
			},
			kilns: {
				name: 'Mejores hornos',
				about: 'Los alfareros hacen 40% más',
			},
			calendar: {
				name: 'Cuenta de los días',
				about: 'Los templos ganan 25% más favor',
			},
			slings: { name: 'Lanza y escudo', about: 'Abre los lanceros' },
			stewards: { name: 'Calpixques', about: 'El tributo interno da 20% más' },
			porters: {
				name: 'Relevos de tamemes',
				about: 'Las rutas llevan 50% más',
			},
			hydraulics: {
				name: 'Obras de agua',
				about: 'Abre el albarradón y el acueducto',
			},
			armour: {
				name: 'Ichcahuipilli',
				about: 'Los escuadrones aguantan más; abre guerreros águila y jaguar',
			},
			atlatl: { name: 'Átlatl', about: 'Los escuadrones pegan 20% más' },
			masonry: {
				name: 'Cantería fina',
				about: 'Las grandes obras avanzan 30% más rápido',
			},
			healers: {
				name: 'Curanderos',
				about: 'La enfermedad pasa mucho antes',
			},
			law: {
				name: 'Tribunales',
				about: 'El descontento crece un tercio más lento',
			},
			shorn: { name: 'Los rapados', about: 'Abre los cuachicque' },
			garrisons: {
				name: 'Guarniciones',
				about: 'Las provincias son más leales',
			},
			featherwork: {
				name: 'Plumaria real',
				about: 'Los amantecas hacen 40% más',
			},
		},
		units: {
			levy: 'Leva del barrio',
			slinger: 'Honderos',
			spear: 'Lanceros',
			eagle: 'Guerreros águila',
			jaguar: 'Guerreros jaguar',
			shorn: 'Cuachicque',
			canoe: 'Canoas de guerra',
		},
		skills: {
			volley: { name: 'Descarga', about: 'Dispara mucho más por un momento' },
			charge: { name: 'Carga', about: 'Corre más y pega mucho más' },
			hold: { name: 'Muro de escudos', about: 'Recibe mucho menos daño' },
			capture: {
				name: 'Tomar cautivos',
				about: 'Captura a casi todos los caídos',
			},
		},
		ranks: ['Reclutas', 'Captores', 'Curtidos', 'Veteranos', 'Afamados'],
		news: {
			work: 'Terminado: {x}',
			chapter: 'Empieza un nuevo reinado',
			extra: 'Meta secundaria cumplida',
			tech: 'Aprendido: {x}',
			fire: 'Incendio: {x}',
			burnt: 'Se quemó: {x}',
			sick: 'La enfermedad corre entre las casas',
			riot: 'Una multitud se amotina e incendia una casa',
			raid: 'Se acercan enemigos',
			repelled: 'El ataque fue rechazado',
			sacked: 'Saquearon el Templo Mayor',
			won: '{x} se somete y enviará tributo',
			lost: 'El ejército fue vencido en {x}',
			rebel: '{x} se niega a pagar tributo',
			flood: 'El lago inunda la ciudad',
			dike: 'El albarradón detiene la inundación',
			famine: 'Heladas y sequía: se pierden las cosechas',
			rains: 'Vuelven las lluvias',
			due: 'Azcapotzalco pedirá maíz y pescado en menos de tres meses',
			paid: 'Tributo pagado a Azcapotzalco',
			unpaid: 'Tributo sin pagar: Azcapotzalco manda guerreros',
			festival: 'Empieza una fiesta',
			fallen: 'Cayó un escuadrón: {x}',
			flower: 'Llegan cautivos de la guerra florida con {x}',
		},
		alerts: {
			hungry: 'Se acaba el alimento',
			homes: 'Las casas están llenas',
			workers: 'Faltan manos: {n}',
			idle: 'Gente sin trabajo: {n}',
			full: 'Un almacén está lleno',
			unrest: 'Hay mucho descontento',
			enemy: 'Enemigos a la vista',
			fire: 'Se quema un edificio',
			sick: 'Casas con enfermedad: {n}',
			favour: 'Los dioses están disgustados',
			water: 'Casas sin agua dulce: {n}',
			faith: 'Casas sin templo: {n}',
			market: 'Casas sin mercado: {n}',
			bath: 'Casas sin temazcal: {n}',
			leisure: 'Casas sin canto ni juego: {n}',
			order: 'Casas sin orden: {n}',
			learning: 'Casas sin escuela: {n}',
			garden: 'Casas sin jardines: {n}',
		},
		chapters: [
			{
				title: 'Una isla de tules',
				story:
					'1325. Los mexicas se asientan en una isla pantanosa que nadie quiere. Levanta un adoratorio a Huitzilopochtli y aprende a vivir del lago.',
			},
			{
				title: 'Tributarios de Azcapotzalco',
				story:
					'1367. Los tepanecas son dueños de la orilla y cobran su parte. Págales, atrae artesanos y construye la calzada a Tlacopan.',
			},
			{
				title: 'La Triple Alianza',
				story:
					'1428. Chimalpopoca ha muerto y los tepanecas cierran el cerco. Itzcóatl llama a los barrios a las armas: toma Azcapotzalco.',
			},
			{
				title: 'Agua y hambre',
				story:
					'1446. Gobierna Motecuhzoma Ilhuicamina. Las lluvias hinchan el lago y vienen heladas. Haz el albarradón y el acueducto, y llena los graneros.',
			},
			{
				title: 'La ciudad gemela',
				story:
					'1473. Axayácatl riñe con Tlatelolco, cuyo mercado alimenta a medio valle. Ponla bajo tu mando.',
			},
			{
				title: 'Corazón del Único Mundo',
				story:
					'1502. Motecuhzoma Xocoyotzin sube al trono. Termina el Templo Mayor y los palacios de la mayor ciudad de estas tierras.',
			},
		],
		steps: {
			homes:
				'Construye cinco casas de techo de palma para que lleguen familias.',
			food: 'Construye un embarcadero de pescadores junto al agua y una casa de chinamperos en las chinampas.',
			wood: 'Construye un embarcadero de madera y un patio de cantería junto al agua.',
			water: 'Construye una fuente cerca de las casas.',
			faith: 'Construye un templo de barrio cerca de las casas.',
			market: 'Construye un mercado de barrio cerca de las casas.',
			land: 'Gana otra manzana al lago.',
			temple: 'Empieza el Templo Mayor.',
		},
		taxes: ['Sin tributo', 'Tributo justo', 'Tributo doble'],
		ui: {
			pause: 'Pausa',
			speed: 'Velocidad',
			fullscreen: 'Pantalla completa',
			close: 'Cerrar',
			population: 'Gente y cupo',
			people: 'Gente',
			mood: 'Ánimo',
			favour: 'Favor de los dioses',
			prestige: 'Prestigio',
			captives: 'Cautivos',
			unrest: 'Descontento',
			month: 'al mes',
			build: 'Construir',
			demolish: 'Demoler',
			closeBuilding: 'Detener trabajo',
			openBuilding: 'Reanudar trabajo',
			residents: 'Habitantes',
			workers: 'Trabajadores',
			makes: 'Produce',
			uses: 'Gasta',
			serves: 'Atiende',
			stores: 'Almacena',
			room: 'Aloja',
			routes: 'Rutas de comercio',
			squadRoom: 'Escuadrones',
			underway: 'En obra',
			onFire: 'En llamas',
			sick: 'Enfermedad',
			place: 'Clic para construir · X gira · Esc termina',
			placeTouch: 'Toca dónde construir',
			claim: 'Ganar',
			claimHint: 'Elige una manzana dorada junto a tu tierra.',
			cancel: 'Cancelar',
			turn: 'Girar',
			goals: 'Metas',
			extras: 'Metas secundarias',
			nextReign: 'Empezar el siguiente reinado',
			won: 'La ciudad está completa',
			wonStory:
				'Tenochtitlan está como la verán los extranjeros en 1519. Puedes seguir gobernando cuanto quieras.',
			news: 'Noticias',
			noNews: 'Aún no hay noticias',
			nextSteps: 'Siguiente paso',
			show: 'Ver',
			stage: 'Etapa {n} de {x}',
			begin: 'Empezar',
			days: '{n} días',
			done: 'Construido',
			study: 'Estudiar',
			studying: 'En estudio',
			learned: 'Aprendido',
			points: '{n} de saber al mes',
			tradeHint: 'Cada ruta mueve {n} al mes. Rutas en uso: {x}',
			buy: 'Comprar',
			sell: 'Vender',
			addRoute: 'Agregar ruta',
			remove: 'Quitar',
			strength: 'Su fuerza',
			ours: 'Tus escuadrones elegidos',
			tribute: 'Tributo al mes',
			march: 'Marchar · {n} días de ida',
			marching: 'Tu ejército va en camino',
			held: 'Paga tributo',
			rebel: 'En rebeldía',
			free: 'Independiente',
			flower: 'Guerra florida: por cautivos, no se conquista',
			loyalty: 'Lealtad',
			light: 'Tributo ligero',
			heavy: 'Tributo doble',
			recruit: 'Reclutar',
			squads: 'Escuadrones',
			noSquads:
				'Aún no hay escuadrones. Una casa de jóvenes entrena a los primeros.',
			selectAll: 'Elegir todos',
			disband: 'Mandar a casa',
			away: 'En campaña',
			morale: 'Moral',
			orderHint: 'Haz clic en el suelo para mover o en un enemigo para atacar.',
			enemy: 'Enemigo',
			men: '{n} hombres',
			summary: 'Bienes',
			income: 'Tributo interno',
			upkeep: 'Mantenimiento',
			tax: 'Tributo interno',
			rites: 'Ritos',
			festival: 'Hacer una fiesta',
			festivalOn: 'Fiesta en curso',
			offer: 'Ofrendar a los cautivos',
			jobs: 'Puestos',
			hands: 'Manos',
			view: 'Colorear las casas por',
			viewNone: 'Nada',
			viewStaff: 'Gente trabajando',
			capacity: 'Cupo para cada bien',
			net: 'Al mes',
			stock: 'En almacén',
			opens: 'Se abre',
			burdenHint: 'El tributo doble desgasta la lealtad.',
		},
	},
}
