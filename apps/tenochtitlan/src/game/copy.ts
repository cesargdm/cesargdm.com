import type { Locale } from '@city/locale'
import type { Phase } from '@city/works'

import type { Condition, Petition, Seat, Terms } from './council'
import type { Feast, God } from './gods'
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
import type { Ailment, Alert, LedgerRow, News, Reason, Refusal } from './sim'

export type Menu =
	| 'homes'
	| 'food'
	| 'crafts'
	| 'life'
	| 'beauty'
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
	| 'meet'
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
	/** `note` tells what the record says of an invention. */
	techs: Record<Tech, { name: string; about: string; note?: string }>
	units: Record<Unit, string>
	skills: Record<UnitRule['skill'], { name: string; about: string }>
	ranks: string[]
	/** `{x}` is what the news is about. */
	news: Record<News['id'], string>
	alerts: Record<Alert['id'], string>
	/** The first choice does something, the second lets it be. */
	petitions: Record<
		Petition,
		{ title: string; story: string; choices: [string, string] }
	>
	seats: Record<Seat, { name: string; about: string }>
	conditions: Record<Condition, { name: string; about: string }>
	terms: Record<Terms, { name: string; about: string }>
	reasons: Record<Exclude<Reason['id'], Need>, string>
	flows: Record<
		Extract<LedgerRow['from'], 'meals' | 'homes' | 'trade' | 'tribute'>,
		string
	>
	chapters: { title: string; story: string }[]
	steps: Record<Step, string>
	taxes: [string, string, string]
	rota: [string, string, string]
	gods: Record<God, { name: string; about: string }>
	feasts: Record<Feast, string>
	ailments: Record<Ailment, { name: string; cure: string }>
	/** What the builders are at. */
	phases: Record<Phase, string>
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
		| 'finish'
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
		| 'requires'
		| 'inventions'
		| 'knowledge'
		| 'points'
		| 'tradeHint'
		| 'buy'
		| 'sell'
		| 'addRoute'
		| 'remove'
		| 'strength'
		| 'ours'
		| 'tributaries'
		| 'inValley'
		| 'pickSquads'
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
		| 'disbandSure'
		| 'rise'
		| 'away'
		| 'morale'
		| 'orderHint'
		| 'enemy'
		| 'men'
		| 'summary'
		| 'income'
		| 'upkeep'
		| 'court'
		| 'tax'
		| 'rota'
		| 'gods'
		| 'feasts'
		| 'keep'
		| 'kept'
		| 'homeless'
		| 'wish'
		| 'grant'
		| 'dedicated'
		| 'brackish'
		| 'quachtli'
		| 'embassy'
		| 'envoysOut'
		| 'needsPrestige'
		| 'joins'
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
		| 'burdenHint'
		| 'ally'
		| 'allies'
		| 'beside'
		| 'charm'
		| 'waits'
		| 'later'
		| 'council'
		| 'councilHint'
		| 'appoint'
		| 'raise'
		| 'demolishSure'
		| 'conditions'
		| 'reasons'
		| 'valley'
		| 'empire'
		| 'sound'
		| 'silence'
		| 'music'
		| 'noMusic'
		| 'raidOf'
		| 'loyaltyOf'
		| 'nothing'
		| 'settle'
		| 'ledger',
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
/** Acamapichtli was the first tlatoani; Tenoch led without the title. */
export function rulerOf(year: number) {
	const name = RULERS.findLast(([from]) => year >= from)?.[1] ?? 'Tenoch'
	return name === 'Tenoch' ? name : `Tlatoani ${name}`
}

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
			beauty: 'Adornment',
			war: 'War and watch',
			land: 'New land',
			works: 'Great works',
			learning: 'Knowledge',
			trade: 'Trade routes',
			empire: 'Provinces',
			army: 'Army',
			city: 'Council',
		},
		stocks: {
			cacao: 'Cacao',
			maize: 'Maize',
			greens: 'Beans, amaranth and chile',
			fish: 'Fish and fowl',
			salt: 'Salt',
			timber: 'Timber',
			stone: 'Stone',
			lime: 'Lime',
			maguey: 'Maguey',
			obsidian: 'Obsidian',
			cotton: 'Cotton',
			cloth: 'Cloth',
			pottery: 'Pottery',
			feathers: 'Feathers',
			finery: 'Featherwork',
			copal: 'Copal',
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
			land: 'Needs your own dry land',
			taken: 'Something stands here',
			fields: 'Needs a block with raised fields',
			water: 'Needs your land at the water’s edge',
			chapter: 'Opens in a later reign',
			tech: 'Needs more knowledge first',
			works: 'Needs another building first',
			province: 'Needs a province you do not hold',
			tlatelolco: 'Belongs to Tlatelolco',
			room: 'No room for another squad',
			people: 'Not enough people',
			done: 'Done',
			wait: 'Already under way',
			prestige: 'Needs more prestige',
			calm: 'No unrest',
		},
		uses: {
			lots: { name: 'House lots', about: 'The most room to build' },
			fields: {
				name: 'Chinampas',
				about: 'Raised fields for four farms, and a strip of lots',
			},
		},
		techs: {
			nets: { name: 'Fine nets', about: 'Fishing and salt yield 30% more' },
			kilns: { name: 'Better kilns', about: 'Potters make 40% more' },
			calendar: {
				name: 'Tonalpohualli, the count of days',
				about: 'Temples win 25% more favour',
			},
			slings: { name: 'Spear and shield', about: 'Opens spearmen' },
			stewards: { name: 'Stewards', about: 'Ward tribute brings 20% more' },
			armour: {
				name: 'Ichcahuipilli, quilted armour',
				about: 'Squads last longer; opens eagle and jaguar warriors',
			},
			atlatl: {
				name: 'Atlatl, the dart thrower',
				about: 'Squads hit 20% harder',
			},
			law: { name: 'Courts of law', about: 'Unrest grows a third slower' },
			shorn: { name: 'The shorn ones', about: 'Opens the cuachicque' },
			garrisons: { name: 'Garrisons', about: 'Provinces grow more loyal' },
			seedbeds: {
				name: 'Seedbeds',
				about: 'Farms yield 30% more',
				note: 'Seedlings started in squares of canal mud, then moved to the field. The lake towns knew raised fields by about 1100, as digs at Culhuacan show.',
			},
			piles: {
				name: 'Pile foundations',
				about: 'New land costs 25% less',
				note: 'Fir stakes driven into the lakebed at set distances to bear heavy walls. INAH studied 176 of them, from before and after the conquest.',
			},
			porters: {
				name: 'Porters’ relays',
				about: 'Routes carry 50% more',
				note: 'Tlamemes bore about 23 kg and were relieved after 21 to 25 km. The custom is older than the Mexica; no one here had pack animals.',
			},
			hydraulics: {
				name: 'Water works',
				about: 'Opens the dike and aqueduct',
				note: 'After the flood of 1449 Nezahualcoyotl of Texcoco planned a dike some 16 km long that kept salt water off. A first aqueduct, of clay, dates from about 1418.',
			},
			chinampas: {
				name: 'Fields of Xochimilco',
				about: 'A block of raised fields feeds a fifth farm',
				note: 'Plots held by living willows, learned from the older lake towns. Xochimilco fell about 1430, and some scholars credit the state with the great spread that followed.',
			},
			lists: {
				name: 'Tribute books',
				about: 'Provinces send 20% more',
				note: 'Painted books, an art older than the Mexica, set down on fig-bark paper what each town owed. The Matrícula de Tributos is one.',
			},
			masonry: {
				name: 'Tezontle walls',
				about: 'Great works rise 30% faster',
				note: 'A light volcanic stone that sinks less in the lakebed. Motecuhzoma I called for it, with lime, to enlarge the Templo Mayor about 1447.',
			},
			healers: {
				name: 'Garden of Huaxtepec',
				about: 'Sickness passes in half the time',
				note: 'Motecuhzoma I (1440–1469) had plants brought roots and all from Cuetlaxtlan to a garden at Huaxtepec. It later supplied a hospital.',
			},
			schools: {
				name: 'Ward schools',
				about: 'Schools teach 50% more',
				note: 'Durán credits Motecuhzoma I (1440–1469) with a law that every ward keep a school for its young men.',
			},
			axes: {
				name: 'Bronze axes',
				about: 'Timber landings yield 30% more',
				note: 'Metalworking came from the south to West Mexico by about 800. The Mexica took axes as tribute, as the Codex Mendoza shows.',
			},
			goldwork: {
				name: 'Lost-wax gold',
				about: 'Featherwork set with gold sells for 30% more',
				note: 'Goldsmiths from Oaxaca, masters of casting over wax, worked in Mexica workshops. Florentine Codex, book 9, describes the art.',
			},
			channels: {
				name: 'Twin channels',
				about: 'Fountains reach 30% further',
				note: 'Two masonry channels from Chapultepec, credited to Nezahualcoyotl and finished about 1466. One ran while the other was cleaned, as Cortés wrote.',
			},
			featherwork: {
				name: 'Royal featherwork',
				about: 'Featherworkers make 40% more',
				note: 'The amanteca of Amantlan tied and glued feathers into shields and cloaks. Florentine Codex, book 9, tells how.',
			},
			sweeping: {
				name: 'Swept streets',
				about: 'Sickness strikes half as often',
				note: 'Bernal Díaz, there in 1519, tells of canoes kept as latrines; the waste likely fed the fields. Streets were swept; since when is not known.',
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
			sick: 'Sickness among the houses: {x}',
			riot: 'A crowd riots and sets a house alight',
			raid: 'Enemies approach the city',
			repelled: 'The attack is beaten off',
			sacked: 'The great temple was sacked',
			won: '{x} submits and will send tribute',
			lost: 'The army was beaten at {x}',
			rebel: '{x} refuses to pay tribute',
			flood: 'The lake rises over the city',
			frost: 'Snow and frost kill the maize. Hunger will follow',
			drought: 'The rains stop and the fields dry up',
			locusts: 'Locusts cover the fields',
			rats: 'Rats eat the seed and the stores',
			quake: 'The earth shakes and houses fall',
			eclipse: 'The sun is eaten. People cry out in fear',
			newfire:
				'Xiuhmolpilli: the New Fire is lit on Huixachtecatl and the years are bound',
			dike: 'The dike holds back the flood',
			rains: 'The fields bear again',
			due: 'Azcapotzalco will ask for maize and fish within three months',
			paid: 'Tribute paid to Azcapotzalco',
			unpaid: 'Tribute unpaid: Azcapotzalco sends warriors',
			feast: 'Feast: {x}',
			missed: 'Goods were missing for the feast: {x}',
			wish: '{x} asks for a gift',
			granted: '{x} is content with the gift',
			spurned: '{x} was left waiting and is angry',
			embassy: 'Envoys set out for {x}',
			ally: '{x} joins the city as an ally',
			insult: 'Enemies mock the city from the shore. Its prestige falls',
			fallen: 'A squad has fallen: {x}',
			flower: 'Captives come home from the flower war with {x}',
			petition: 'A petition: {x}',
			lapsed: 'No answer was given: {x}',
		},
		alerts: {
			hungry: 'Food is running out',
			cacao: 'Cacao is running out',
			timber: 'No timber: buy it by trade',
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
		petitions: {
			fishers: {
				title: 'The fishers’ canoes',
				story:
					'The lake folk have more hands than canoes. They ask for trunks to hollow and poles for their nets.',
				choices: ['Give them the timber', 'Let them make do'],
			},
			newcomers: {
				title: 'Families on the shore',
				story:
					'Families driven off the mainland wait by the water with their mats and their grindstones. They ask for ground among you.',
				choices: [
					'Feed them and let them build',
					'Take a crossing fee and send them on',
				],
			},
			culhuacan: {
				title: 'A prince from Culhuacan',
				story:
					'The lords of Culhuacan carry the old Toltec blood. They would give you one of their own, young Acamapichtli, to raise as your ruler.',
				choices: [
					'Send gifts and welcome him',
					'Trust in Huitzilopochtli alone',
				],
			},
			'lake-shrine': {
				title: 'A shrine in the lake',
				story:
					'The old men of the reeds say Tlaloc gave leave to settle here, and that he has had nothing in return.',
				choices: ['Build him a shrine', 'Tell them to wait'],
			},
			raft: {
				title: 'The raft of maize',
				story:
					'Tezozomoc of Azcapotzalco wants a new tribute: a floating field towed across the lake, its maize in ear, with a heron and a duck sitting on their eggs.',
				choices: ['Plant the raft and tow it over', 'Refuse him'],
			},
			cuauhnahuac: {
				title: 'A bride from Cuauhnahuac',
				story:
					'Huitzilihuitl would marry the daughter of the lord of Cuauhnahuac, where cotton grows. Her father wants gifts worthy of her.',
				choices: ['Send the gifts', 'Look for a bride nearer home'],
			},
			envoys: {
				title: 'Tezozomoc’s daughter',
				story:
					'The nobles would ask Tezozomoc for his daughter Ayauhcihuatl. A grandson in Tenochtitlan might soften the old man’s tribute.',
				choices: ['Send the matchmakers', 'Keep your pride'],
			},
			alliance: {
				title: 'Three cities',
				story:
					'Nezahualcoyotl of Texcoco has lost his father and his throne to the Tepanecs, and Tlacopan is tired of them. Together you could end the rule of Azcapotzalco.',
				choices: ['Bind the three cities together', 'Stand alone'],
			},
			lands: {
				title: 'The fields of Azcapotzalco',
				story:
					'The Tepanec fields are yours to share out. Tlacaelel names the lords and captains who fought. The wards say they fought too.',
				choices: ['Give them to the lords', 'Share them among the wards'],
			},
			books: {
				title: 'The painted books',
				story:
					'Itzcoatl’s council finds that the old books tell of a poor and wandering people. It is not fitting, they say, that everyone should know it.',
				choices: ['Burn them and paint new ones', 'Keep them in the temple'],
			},
			songs: {
				title: 'A contest of songs',
				story:
					'The house of song asks to hold a contest in the square, with cacao and flowers for the best singers.',
				choices: ['Pay for the prizes', 'Not this year'],
			},
			merchants: {
				title: 'Merchants killed on the road',
				story:
					'Pochteca carrying your goods were robbed and killed in a far town. Their guild asks what their lives are worth.',
				choices: ['Arm the guild and avenge them', 'Make good their loss'],
			},
			'chalco-stone': {
				title: 'Chalco keeps its stone',
				story:
					'You asked Chalco for stone and hands to raise the temple of Huitzilopochtli. Its lords answer that they are no one’s servants.',
				choices: ['Buy stone elsewhere', 'Take it as an insult'],
			},
			nezahualcoyotl: {
				title: 'Nezahualcoyotl’s plan',
				story:
					'The ruler of Texcoco has watched the lake climb your streets. He offers men, timber and his own plan for a wall across the water.',
				choices: ['Accept, and feed his workers', 'Thank him and decline'],
			},
			totonacs: {
				title: 'The year One Rabbit',
				story:
					'The harvests have failed again. Families are selling their children on the coast, where there is still maize.',
				choices: ['Buy maize to keep them here', 'Let them go to the coast'],
			},
			granaries: {
				title: 'The royal granaries',
				story:
					'It is the fourth year of hunger. The king could open the petlacalco, and send canoes of tamales and atole through the canals each day.',
				choices: ['Open the granaries', 'Keep the maize for the city’s needs'],
			},
			harvest: {
				title: 'The provinces are hungry',
				story:
					'Frost took the harvest of the subject towns. They ask to be fed this year by the city they feed.',
				choices: ['Send them maize', 'Tribute is tribute'],
			},
			counterfeit: {
				title: 'False cacao',
				story:
					'Someone fills empty cacao skins with wax and amaranth dough, and whitens poor beans in ash. The market judges want helpers to open every sack.',
				choices: [
					'Pay for the inspection',
					'Let buyers look out for themselves',
				],
			},
			measures: {
				title: 'False measures',
				story:
					'A market judge has caught sellers using short measures. The law is to break the measures before everyone and take their goods. They offer to pay instead.',
				choices: ['Uphold the law', 'Take the fine'],
			},
			moquihuix: {
				title: 'Word from Tlatelolco',
				story:
					'Chalchiuhnenetzin, sister of the king and wife of Moquihuix, says her husband is gathering allies to fall on Tenochtitlan by night.',
				choices: ['Arm the wards at once', 'Call it a wife’s quarrel'],
			},
			'round-stone': {
				title: 'The great round stone',
				story:
					'The carvers have found a stone wide enough to bear the face of the sun. Moving it will take thousands of men and a great deal of rope.',
				choices: ['Bring it and carve it', 'Leave it in the quarry'],
			},
			spring: {
				title: 'The spring of Coyoacan',
				story:
					'Ahuitzotl wants the water of the Acuecuexatl. Tzutzuma, lord of Coyoacan, warns that the spring runs wild and will flood you.',
				choices: ['Bring the water', 'Heed the warning'],
			},
			guests: {
				title: 'Guests who must not be seen',
				story:
					'The lords of enemy towns could be brought in by night, to watch the feast from behind a screen of flowers and go home with gifts, and with fear.',
				choices: ['Invite them', 'Enemies are not guests'],
			},
			household: {
				title: 'The king’s household',
				story:
					'Motecuhzoma would send away every servant of common birth who served Ahuitzotl, and be waited on only by the sons of lords.',
				choices: ['Let him have nobles', 'Keep those who serve well'],
			},
			comet: {
				title: 'A flame in the night sky',
				story:
					'Every night a tongue of fire stands in the east. People strike their mouths and cry out. The priests cannot say what it means.',
				choices: ['Hold great rites', 'Say it is nothing'],
			},
			strangers: {
				title: 'Towers on the eastern sea',
				story:
					'A man from the coast says he saw towers moving on the water, and pale men fishing from them.',
				choices: ['Send painters with gifts', 'Lock him up'],
			},
		},
		seats: {
			tlacateccatl: {
				name: 'Tlacateccatl, general',
				about: 'Squads fight 8% harder and cost 15% less to keep',
			},
			cihuacoatl: {
				name: 'Cihuacoatl, chief judge',
				about: 'Unrest fades sooner and provinces grow more loyal',
			},
			calpixqui: {
				name: 'Huey calpixqui, high steward',
				about: 'Workshops make 6% more and stores hold 150 more',
			},
			pochtecatl: {
				name: 'Pochtecatlailotlac, head of merchants',
				about: 'One more trade route, and trade pays 10% better',
			},
			priest: {
				name: 'Quetzalcoatl Totec tlamacazqui, high priest',
				about: 'Temples win 12% more favour and feasts cost 20% less',
			},
		},
		conditions: {
			plenty: { name: 'Plenty', about: 'Food for months: more families come' },
			devout: {
				name: 'Devout',
				about: 'The gods are pleased: workshops make 5% more',
			},
			content: {
				name: 'Content',
				about: 'People are happy: workshops make 5% more',
			},
			renown: {
				name: 'Renown',
				about: 'The city is famous: trade pays 10% better',
			},
			shunned: {
				name: 'Shunned by the gods',
				about: 'Favour is very low: workshops make 8% less',
			},
			restless: {
				name: 'Restless',
				about: 'Unrest is high: workshops make 8% less',
			},
			thieves: {
				name: 'Thieves',
				about:
					'Too many idle hands: less cacao comes in and few newcomers arrive',
			},
		},
		terms: {
			tribute: {
				name: 'Take tribute',
				about: 'It pays every month and may rebel',
			},
			sack: {
				name: 'Sack the town',
				about:
					'A year of tribute and captives at once, but it will hate you, and other provinces grow less loyal',
			},
			ally: {
				name: 'Make it an ally',
				about: 'It pays half, stays loyal and lends warriors',
			},
		},
		reasons: {
			tax: 'Ward tribute',
			rota: 'Labour turns',
			festival: 'A recent feast',
			prestige: 'Prestige',
			near: 'Good neighbours',
			charm: 'Beauty nearby',
			unrest: 'Unrest',
			sick: 'Sickness',
			fire: 'Fire',
			care: 'Your gift',
		},
		flows: {
			meals: 'Eaten',
			homes: 'Used at home',
			trade: 'Trade',
			tribute: 'Tribute',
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
					'1428. Chimalpopoca is dead and the Tepanecs close in. Itzcoatl looks for friends round the lake. Win three towns by gifts or by arms, and begin the Templo Mayor.',
			},
			{
				title: 'Water and hunger',
				story:
					'1449. Motecuhzoma Ilhuicamina rules. The lake is rising, and frost and four years of hunger are close behind. Build the dike and the aqueduct, and fill the granaries.',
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
			homes: 'Place 3 thatched houses: tap ground, then ✓.',
			food: 'Add a fishers’ landing by water, then a farm.',
			wood: 'Add a timber landing and stone yard by water.',
			water: 'Place a water basin near your homes.',
			faith: 'Place a neighbourhood temple near your homes.',
			market: 'Place a ward market near your homes.',
			meet: 'Tap a person to see what they need.',
			land: 'Claim a golden block for more room.',
			temple: 'Begin the Templo Mayor.',
		},
		taxes: ['None', 'Fair', 'Double'],
		rota: ['Few turns', 'Usual turns', 'Many turns'],
		gods: {
			tlaloc: {
				name: 'Tlaloc',
				about: 'Rain: farms and fishers yield 15% more',
			},
			huitzilopochtli: {
				name: 'Huitzilopochtli',
				about: 'The city’s own god: squads fight 15% harder',
			},
			quetzalcoatl: {
				name: 'Quetzalcoatl',
				about: 'Priests and learning: knowledge comes 15% faster',
			},
			tezcatlipoca: {
				name: 'Tezcatlipoca',
				about: 'He sees all: less unrest and fewer fires',
			},
			xipe: {
				name: 'Xipe Totec',
				about: 'Goldsmiths and new skin: workshops make 15% more',
			},
			yacatecuhtli: {
				name: 'Yacatecuhtli',
				about: 'Lord of merchants: trade pays 15% better',
			},
		},
		feasts: {
			atlcahualo: 'Atlcahualo, the waters are left',
			tlacaxipehualiztli: 'Tlacaxipehualiztli, the flaying of men',
			toxcatl: 'Toxcatl, dryness',
			etzalcualiztli: 'Etzalcualiztli, maize and beans are eaten',
			hueytecuilhuitl: 'Huey Tecuilhuitl, the poor are fed',
			tlaxochimaco: 'Tlaxochimaco, flowers are given',
			panquetzaliztli: 'Panquetzaliztli, banners are raised',
		},
		ailments: {
			flux: {
				name: 'Bloody flux',
				cure: 'Bad water brings it. Healers give tzipipatli root.',
			},
			cough: {
				name: 'Chest cough',
				cure: 'Healers give tlacopopotl root and iztauhyatl. A steam bath helps.',
			},
			sores: {
				name: 'Sores and itch',
				cure: 'Sent by Xipe Totec, they say. The sick vow to wear his skin at his feast.',
			},
		},
		phases: {
			stakes: 'Driving stakes into the lake bed',
			footing: 'Laying stone footings',
			core: 'Filling the core with lake clay and tezontle',
			adobe: 'Raising adobe walls',
			daub: 'Weaving canes and daubing them with mud',
			thatch: 'Thatching the roof',
			plaster: 'Plastering with lime',
			paint: 'Painting the walls',
			soil: 'Working the soil',
		},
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
			placeTouch: 'Drag it into place, then ✓',
			claim: 'Claim',
			claimHint: 'Choose a golden block next to your land.',
			cancel: 'Cancel',
			turn: 'Turn',
			goals: 'Goals',
			extras: 'Side goals',
			nextReign: 'Begin the next reign',
			finish: 'Complete the city',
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
			requires: 'Needs',
			inventions: 'Inventions',
			knowledge: 'Other knowledge',
			points: '{n} learning a month',
			tradeHint: 'Each route moves {n} a month. Routes in use: {x}',
			buy: 'Buy',
			sell: 'Sell',
			addRoute: 'Add route',
			remove: 'Remove',
			strength: 'Their strength',
			ours: 'Chosen strength',
			tributaries: 'Tributary provinces',
			inValley: 'The towns within reach are in the valley.',
			pickSquads: 'Choose squads below to march.',
			tribute: 'Tribute a month',
			march: 'March · {n} days each way',
			marching: 'Your army is on the road',
			held: 'Pays tribute',
			rebel: 'In revolt',
			free: 'Independent',
			flower: 'Xochiyaoyotl, flower war: fought for captives, never held',
			loyalty: 'Loyalty',
			light: 'Light tribute',
			heavy: 'Double tribute',
			recruit: 'Recruit',
			squads: 'Squads',
			noSquads: 'No squads yet. A youths’ house trains the first ones.',
			selectAll: 'Select all',
			disband: 'Send home',
			disbandSure: 'Yes, send home',
			rise: 'Raise to eagle warriors',
			away: 'On campaign',
			morale: 'Morale',
			orderHint: 'Click the ground to move, or an enemy to attack.',
			enemy: 'Enemy',
			men: '{n} men',
			summary: 'Goods',
			income: 'Ward tribute',
			upkeep: 'Upkeep',
			court: 'Spent by the court',
			tax: 'Tribute of the wards',
			rota: 'Labour turns (coatequitl)',
			gods: 'Gods and feasts',
			feasts: 'Feasts of the year',
			keep: 'Keep',
			kept: 'Kept',
			homeless: 'No homes for {n}',
			wish: 'Asks for a gift · {n} days left',
			grant: 'Give',
			dedicated: 'Temple of',
			brackish: 'Salt water from the lake: 20% less until the dike stands',
			quachtli: '{n} quachtli of cloth money, at about 100 beans',
			embassy: 'Send envoys · {n} days',
			envoysOut: 'Envoys on the road · {n} days',
			needsPrestige: 'Listens from {n} prestige',
			joins: '{x} becomes an ally',
			offer: 'Offer the captives',
			jobs: 'Jobs',
			hands: 'Hands',
			view: 'Colour the homes by',
			viewNone: 'Nothing',
			viewStaff: 'Workers at work',
			capacity: 'Room for each good',
			net: 'A month',
			stock: 'In store',
			opens: 'Opens in',
			ally: 'Ally',
			allies: 'Lent by allies',
			beside: 'Near {x}',
			charm: 'Mood of homes nearby',
			waits: 'Waits {n} days',
			later: 'Decide later',
			council: 'Council of the palace',
			councilHint: 'Offices to fill: {n}. Each new reign brings one more.',
			appoint: 'Appoint',
			raise: 'Raise',
			demolishSure: 'Demolish and recover',
			conditions: 'State of the city',
			reasons: 'Why',
			valley: 'Valley',
			empire: 'Empire',
			sound: 'Sound on',
			silence: 'Sound off',
			music: 'Music on',
			noMusic: 'Music off',
			raidOf: 'Enemies attack',
			loyaltyOf: 'Loyalty of provinces',
			nothing: 'Nothing changes',
			settle: '{x} has fallen',
			ledger: 'Where it comes from and goes',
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
			beauty: 'Ornato',
			war: 'Guerra y guardia',
			land: 'Tierra nueva',
			works: 'Grandes obras',
			learning: 'Saberes',
			trade: 'Rutas de comercio',
			empire: 'Provincias',
			army: 'Ejército',
			city: 'Consejo',
		},
		stocks: {
			cacao: 'Cacao',
			maize: 'Maíz',
			greens: 'Frijol, amaranto y chile',
			fish: 'Pescado y aves',
			salt: 'Sal',
			timber: 'Madera',
			stone: 'Piedra',
			lime: 'Cal',
			maguey: 'Maguey',
			obsidian: 'Obsidiana',
			cotton: 'Algodón',
			cloth: 'Mantas',
			pottery: 'Loza',
			feathers: 'Plumas',
			finery: 'Arte plumario',
			copal: 'Copal',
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
			water: 'Necesita tierra tuya a la orilla del agua',
			chapter: 'Se abre en otro reinado',
			tech: 'Primero hace falta otro saber',
			works: 'Primero hace falta otro edificio',
			province: 'Falta una provincia',
			tlatelolco: 'Pertenece a Tlatelolco',
			room: 'No cabe otro escuadrón',
			people: 'Falta gente',
			done: 'Hecho',
			wait: 'Ya está en marcha',
			prestige: 'Falta prestigio',
			calm: 'Sin descontento',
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
			nets: { name: 'Redes finas', about: 'La pesca y la sal rinden 30% más' },
			kilns: {
				name: 'Mejores hornos',
				about: 'Los alfareros hacen 40% más',
			},
			calendar: {
				name: 'Tonalpohualli, la cuenta de los días',
				about: 'Los templos ganan 25% más favor',
			},
			slings: { name: 'Lanza y escudo', about: 'Abre los lanceros' },
			stewards: {
				name: 'Calpixques',
				about: 'El tributo de los barrios da 20% más',
			},
			armour: {
				name: 'Ichcahuipilli, armadura acolchada',
				about: 'Los escuadrones aguantan más; abre guerreros águila y jaguar',
			},
			atlatl: {
				name: 'Átlatl, el lanzadardos',
				about: 'Los escuadrones pegan 20% más',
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
			seedbeds: {
				name: 'Almácigos',
				about: 'Las chinampas rinden 30% más',
				note: 'Plántulas criadas en cuadros de lodo del canal y luego trasplantadas. Los pueblos del lago ya tenían chinampas hacia 1100, según las excavaciones de Culhuacan.',
			},
			piles: {
				name: 'Cimientos de pilotes',
				about: 'La tierra nueva cuesta 25% menos',
				note: 'Estacas de oyamel clavadas en el lecho del lago a distancias fijas para sostener muros pesados. El INAH estudió 176, de antes y después de la conquista.',
			},
			porters: {
				name: 'Relevos de tamemes',
				about: 'Las rutas llevan 50% más',
				note: 'Los tamemes cargaban unos 23 kg y los relevaban a los 21 a 25 km. La costumbre es anterior a los mexicas; aquí nadie tenía bestias de carga.',
			},
			hydraulics: {
				name: 'Obras de agua',
				about: 'Abre el albarradón y el acueducto',
				note: 'Tras la inundación de 1449, Nezahualcóyotl de Texcoco ideó un albarradón de unos 16 km que detenía el agua salada. Un primer acueducto, de barro, es de hacia 1418.',
			},
			chinampas: {
				name: 'Chinampas de Xochimilco',
				about: 'Cada manzana de chinampas da para una quinta casa',
				note: 'Parcelas sujetas con ahuejotes, aprendidas de los pueblos más antiguos del lago. Xochimilco cayó hacia 1430, y algunos estudiosos atribuyen al Estado la gran expansión posterior.',
			},
			lists: {
				name: 'Libros de tributos',
				about: 'Las provincias mandan 20% más',
				note: 'Libros pintados, arte anterior a los mexicas, que anotaban en papel amate lo que debía cada pueblo. La Matrícula de Tributos es uno.',
			},
			masonry: {
				name: 'Muros de tezontle',
				about: 'Las grandes obras avanzan 30% más rápido',
				note: 'Piedra volcánica ligera que se hunde menos en el lecho del lago. Motecuhzoma I la pidió, con cal, para agrandar el Templo Mayor hacia 1447.',
			},
			healers: {
				name: 'Jardín de Huaxtepec',
				about: 'La enfermedad pasa en la mitad del tiempo',
				note: 'Motecuhzoma I (1440–1469) hizo llevar plantas con todo y raíz desde Cuetlaxtlan a un jardín en Huaxtepec. Después surtió a un hospital.',
			},
			schools: {
				name: 'Escuelas de barrio',
				about: 'Las escuelas enseñan 50% más',
				note: 'Durán atribuye a Motecuhzoma I (1440–1469) la ley de que cada barrio tuviera escuela para sus jóvenes.',
			},
			axes: {
				name: 'Hachas de bronce',
				about: 'Los embarcaderos de madera rinden 30% más',
				note: 'La metalurgia llegó del sur al occidente de México hacia el año 800. Los mexicas cobraban hachas como tributo, según el Códice Mendoza.',
			},
			goldwork: {
				name: 'Oro a la cera perdida',
				about: 'El arte plumario con oro se vende 30% más caro',
				note: 'Orfebres de Oaxaca, maestros del vaciado sobre cera, trabajaron en talleres mexicas. El Códice Florentino, libro 9, describe el arte.',
			},
			channels: {
				name: 'Doble caño',
				about: 'Las fuentes llegan 30% más lejos',
				note: 'Dos caños de mampostería desde Chapultepec, atribuidos a Nezahualcóyotl y terminados hacia 1466. Uno corría mientras limpiaban el otro, como escribió Cortés.',
			},
			featherwork: {
				name: 'Plumaria real',
				about: 'Los amantecas hacen 40% más',
				note: 'Los amantecas de Amantlan ataban y pegaban plumas en escudos y mantos. El Códice Florentino, libro 9, cuenta cómo.',
			},
			sweeping: {
				name: 'Calles barridas',
				about: 'La enfermedad llega la mitad de veces',
				note: 'Bernal Díaz, que estuvo en 1519, cuenta de canoas usadas como letrinas; quizá abonaban las chinampas. Las calles se barrían; no se sabe desde cuándo.',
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
			sick: 'Enfermedad entre las casas: {x}',
			riot: 'Una multitud se amotina e incendia una casa',
			raid: 'Se acercan enemigos',
			repelled: 'El ataque fue rechazado',
			sacked: 'Saquearon el Templo Mayor',
			won: '{x} se somete y enviará tributo',
			lost: 'El ejército fue vencido en {x}',
			rebel: '{x} se niega a pagar tributo',
			flood: 'El lago sube sobre la ciudad',
			frost: 'La nieve y la helada matan el maíz. Vendrá el hambre',
			drought: 'Cesan las lluvias y se secan los campos',
			locusts: 'La langosta cubre los campos',
			rats: 'Las ratas se comen la siembra y los almacenes',
			quake: 'Tiembla la tierra y caen casas',
			eclipse: 'Se comen al sol. La gente grita de miedo',
			newfire:
				'Xiuhmolpilli: se enciende el Fuego Nuevo en el Huixachtécatl y se atan los años',
			dike: 'El albarradón detiene la inundación',
			rains: 'Los campos vuelven a dar',
			due: 'Azcapotzalco pedirá maíz y pescado en menos de tres meses',
			paid: 'Tributo pagado a Azcapotzalco',
			unpaid: 'Tributo sin pagar: Azcapotzalco manda guerreros',
			feast: 'Fiesta: {x}',
			missed: 'Faltaron bienes para la fiesta: {x}',
			wish: '{x} pide una ofrenda',
			granted: '{x} acepta la ofrenda',
			spurned: '{x} se quedó esperando y se enoja',
			embassy: 'Salen embajadores a {x}',
			ally: '{x} se une a la ciudad como aliado',
			insult: 'Los enemigos se burlan desde la orilla. Baja el prestigio',
			fallen: 'Cayó un escuadrón: {x}',
			flower: 'Llegan cautivos de la guerra florida con {x}',
			petition: 'Una petición: {x}',
			lapsed: 'Nadie respondió: {x}',
		},
		alerts: {
			hungry: 'Se acaba el alimento',
			cacao: 'Se acaba el cacao',
			timber: 'Sin madera: cómprala por comercio',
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
		petitions: {
			fishers: {
				title: 'Las canoas de los pescadores',
				story:
					'La gente del lago tiene más manos que canoas. Pide troncos para ahuecar y varas para sus redes.',
				choices: ['Darles la madera', 'Que se las arreglen'],
			},
			newcomers: {
				title: 'Familias en la orilla',
				story:
					'Familias expulsadas de tierra firme esperan junto al agua con sus petates y sus metates. Piden un lugar entre ustedes.',
				choices: [
					'Darles de comer y dejar que construyan',
					'Cobrarles el paso y despedirlas',
				],
			},
			culhuacan: {
				title: 'Un príncipe de Culhuacan',
				story:
					'Los señores de Culhuacan llevan la antigua sangre tolteca. Darían a uno de los suyos, el joven Acamapichtli, para que los gobierne.',
				choices: [
					'Enviar regalos y recibirlo',
					'Confiar solo en Huitzilopochtli',
				],
			},
			'lake-shrine': {
				title: 'Un adoratorio en el lago',
				story:
					'Los viejos de los tulares dicen que Tláloc dio permiso de asentarse aquí y que no ha recibido nada a cambio.',
				choices: ['Levantarle un adoratorio', 'Pedirles que esperen'],
			},
			raft: {
				title: 'La balsa de maíz',
				story:
					'Tezozómoc de Azcapotzalco quiere un tributo nuevo: una sementera flotante remolcada por el lago, con el maíz en mazorca y una garza y un pato echados sobre sus huevos.',
				choices: ['Sembrar la balsa y llevársela', 'Negarse'],
			},
			cuauhnahuac: {
				title: 'Una novia de Cuauhnáhuac',
				story:
					'Huitzilíhuitl quiere casarse con la hija del señor de Cuauhnáhuac, tierra de algodón. El padre pide regalos dignos de ella.',
				choices: ['Enviar los regalos', 'Buscar novia más cerca'],
			},
			envoys: {
				title: 'La hija de Tezozómoc',
				story:
					'Los nobles quieren pedir a Tezozómoc a su hija Ayauhcíhuatl. Un nieto en Tenochtitlan ablandaría el tributo del viejo.',
				choices: ['Enviar a los casamenteros', 'Guardar el orgullo'],
			},
			alliance: {
				title: 'Tres ciudades',
				story:
					'Nezahualcóyotl de Texcoco perdió a su padre y su trono por los tepanecas, y Tlacopan está harta de ellos. Juntos podrían acabar con el dominio de Azcapotzalco.',
				choices: ['Unir a las tres ciudades', 'Seguir solos'],
			},
			lands: {
				title: 'Las tierras de Azcapotzalco',
				story:
					'Las tierras tepanecas son suyas para repartir. Tlacaélel nombra a los señores y capitanes que pelearon. Los barrios dicen que ellos también pelearon.',
				choices: ['Darlas a los señores', 'Repartirlas entre los barrios'],
			},
			books: {
				title: 'Los libros pintados',
				story:
					'El consejo de Itzcóatl ve que los libros viejos hablan de un pueblo pobre y errante. No conviene, dicen, que todos lo sepan.',
				choices: ['Quemarlos y pintar otros', 'Guardarlos en el templo'],
			},
			songs: {
				title: 'Un concurso de cantos',
				story:
					'La casa del canto pide hacer un concurso en la plaza, con cacao y flores para los mejores cantores.',
				choices: ['Pagar los premios', 'Este año no'],
			},
			merchants: {
				title: 'Mercaderes muertos en el camino',
				story:
					'Unos pochtecas que llevaban sus bienes fueron robados y muertos en un pueblo lejano. Su gremio pregunta cuánto valen sus vidas.',
				choices: ['Armar al gremio y vengarlos', 'Reponer lo perdido'],
			},
			'chalco-stone': {
				title: 'Chalco guarda su piedra',
				story:
					'Pidieron a Chalco piedra y manos para levantar el templo de Huitzilopochtli. Sus señores responden que no son sirvientes de nadie.',
				choices: ['Comprar la piedra en otra parte', 'Tomarlo como ofensa'],
			},
			nezahualcoyotl: {
				title: 'El plan de Nezahualcóyotl',
				story:
					'El señor de Texcoco ha visto al lago subir por sus calles. Ofrece hombres, madera y su propio plan para un muro a través del agua.',
				choices: ['Aceptar y alimentar a sus obreros', 'Agradecer y rechazar'],
			},
			totonacs: {
				title: 'El año Uno Conejo',
				story:
					'Las cosechas fallaron otra vez. Hay familias que venden a sus hijos en la costa, donde todavía hay maíz.',
				choices: [
					'Comprar maíz para que se queden',
					'Dejar que se vayan a la costa',
				],
			},
			granaries: {
				title: 'Los graneros reales',
				story:
					'Es el cuarto año de hambre. El rey podría abrir el petlacalco y mandar cada día canoas de tamales y atole por los canales.',
				choices: ['Abrir los graneros', 'Guardar el maíz para la ciudad'],
			},
			harvest: {
				title: 'Hambre en las provincias',
				story:
					'La helada se llevó la cosecha de los pueblos sujetos. Piden que este año los alimente la ciudad que ellos alimentan.',
				choices: ['Enviarles maíz', 'El tributo es el tributo'],
			},
			counterfeit: {
				title: 'Cacao falso',
				story:
					'Alguien rellena cáscaras de cacao con cera y masa de amaranto, y blanquea granos malos en ceniza. Los jueces del mercado piden ayudantes para abrir cada costal.',
				choices: ['Pagar la revisión', 'Que cada comprador se cuide'],
			},
			measures: {
				title: 'Medidas falsas',
				story:
					'Un juez del mercado sorprendió a vendedores con medidas cortas. La ley manda romper las medidas frente a todos y quitarles sus bienes. Ellos ofrecen pagar.',
				choices: ['Aplicar la ley', 'Aceptar la multa'],
			},
			moquihuix: {
				title: 'Aviso de Tlatelolco',
				story:
					'Chalchiuhnenetzin, hermana del rey y esposa de Moquíhuix, dice que su marido junta aliados para caer de noche sobre Tenochtitlan.',
				choices: ['Armar a los barrios ya', 'Decir que es pleito de esposos'],
			},
			'round-stone': {
				title: 'La gran piedra redonda',
				story:
					'Los canteros hallaron una piedra tan ancha que puede llevar el rostro del sol. Moverla pide miles de hombres y muchísima cuerda.',
				choices: ['Traerla y labrarla', 'Dejarla en la cantera'],
			},
			spring: {
				title: 'El manantial de Coyoacan',
				story:
					'Ahuítzotl quiere el agua del Acuecuéxatl. Tzutzuma, señor de Coyoacan, advierte que el manantial es bravo y los inundará.',
				choices: ['Traer el agua', 'Escuchar la advertencia'],
			},
			guests: {
				title: 'Invitados que nadie debe ver',
				story:
					'Se podría traer de noche a los señores enemigos, para que vean la fiesta tras una celosía de flores y vuelvan a casa con regalos y con miedo.',
				choices: ['Invitarlos', 'Un enemigo no es invitado'],
			},
			household: {
				title: 'La casa del rey',
				story:
					'Motecuhzoma quiere despedir a todo servidor plebeyo que sirvió a Ahuítzotl y ser atendido solo por hijos de señores.',
				choices: ['Darle nobles', 'Conservar a quien sirve bien'],
			},
			comet: {
				title: 'Una llama en el cielo',
				story:
					'Cada noche una lengua de fuego se alza en el oriente. La gente se golpea la boca y grita. Los sacerdotes no saben qué anuncia.',
				choices: ['Hacer grandes ritos', 'Decir que no es nada'],
			},
			strangers: {
				title: 'Torres en el mar de oriente',
				story:
					'Un hombre de la costa dice que vio torres moverse sobre el agua, y hombres pálidos que pescaban desde ellas.',
				choices: ['Enviar pintores con regalos', 'Encerrarlo'],
			},
		},
		seats: {
			tlacateccatl: {
				name: 'Tlacatéccatl, general',
				about: 'Los escuadrones pelean 8% mejor y mantenerlos cuesta 15% menos',
			},
			cihuacoatl: {
				name: 'Cihuacóatl, juez mayor',
				about: 'El malestar baja antes y las provincias son más leales',
			},
			calpixqui: {
				name: 'Huey calpixqui, mayordomo mayor',
				about: 'Los talleres hacen 6% más y caben 150 bienes más',
			},
			pochtecatl: {
				name: 'Pochtecatlailótlac, jefe de mercaderes',
				about: 'Una ruta más, y el comercio paga 10% mejor',
			},
			priest: {
				name: 'Quetzalcóatl Tótec tlamacazqui, sumo sacerdote',
				about:
					'Los templos ganan 12% más favor y las fiestas cuestan 20% menos',
			},
		},
		conditions: {
			plenty: {
				name: 'Abundancia',
				about: 'Comida para meses: llegan más familias',
			},
			devout: {
				name: 'Devoción',
				about: 'Los dioses están contentos: los talleres hacen 5% más',
			},
			content: {
				name: 'Contento',
				about: 'La gente está feliz: los talleres hacen 5% más',
			},
			renown: {
				name: 'Renombre',
				about: 'La ciudad es famosa: el comercio paga 10% mejor',
			},
			shunned: {
				name: 'Sin el favor de los dioses',
				about: 'El favor es muy bajo: los talleres hacen 8% menos',
			},
			restless: {
				name: 'Inquietud',
				about: 'Hay mucho malestar: los talleres hacen 8% menos',
			},
			thieves: {
				name: 'Ladrones',
				about:
					'Hay demasiada gente sin trabajo: entra menos cacao y llegan pocas familias',
			},
		},
		terms: {
			tribute: {
				name: 'Cobrar tributo',
				about: 'Paga cada mes y puede rebelarse',
			},
			sack: {
				name: 'Saquear el pueblo',
				about:
					'Un año de tributo y cautivos de una vez, pero los odiará y las otras provincias serán menos leales',
			},
			ally: {
				name: 'Hacerlo aliado',
				about: 'Paga la mitad, es leal y presta guerreros',
			},
		},
		reasons: {
			tax: 'Tributo de los barrios',
			rota: 'Turnos de trabajo',
			festival: 'Una fiesta reciente',
			prestige: 'Prestigio',
			near: 'Buenos vecinos',
			charm: 'Belleza cercana',
			unrest: 'Malestar',
			sick: 'Enfermedad',
			fire: 'Fuego',
			care: 'Tu regalo',
		},
		flows: {
			meals: 'Se come',
			homes: 'Se usa en casas',
			trade: 'Comercio',
			tribute: 'Tributo',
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
					'1428. Chimalpopoca ha muerto y los tepanecas cierran el cerco. Itzcóatl busca amigos alrededor del lago. Gana tres pueblos con regalos o con armas, y empieza el Templo Mayor.',
			},
			{
				title: 'Agua y hambre',
				story:
					'1449. Gobierna Motecuhzoma Ilhuicamina. El lago sube, y detrás vienen las heladas y cuatro años de hambre. Haz el albarradón y el acueducto, y llena los graneros.',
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
			homes: 'Pon 3 casas de paja: toca el suelo y ✓.',
			food: 'Pon un embarcadero junto al agua y chinamperos.',
			wood: 'Pon embarcadero de madera y cantería junto al agua.',
			water: 'Pon una fuente cerca de tus casas.',
			faith: 'Pon un templo de barrio cerca de tus casas.',
			market: 'Pon un mercado de barrio cerca de tus casas.',
			meet: 'Toca a una persona y mira qué necesita.',
			land: 'Reclama una manzana dorada para crecer.',
			temple: 'Empieza el Templo Mayor.',
		},
		taxes: ['Ninguno', 'Justo', 'Doble'],
		rota: ['Pocos turnos', 'Turnos usuales', 'Muchos turnos'],
		gods: {
			tlaloc: {
				name: 'Tláloc',
				about: 'La lluvia: chinampas y pesca dan 15% más',
			},
			huitzilopochtli: {
				name: 'Huitzilopochtli',
				about: 'El dios de la ciudad: los escuadrones pelean 15% mejor',
			},
			quetzalcoatl: {
				name: 'Quetzalcóatl',
				about: 'Sacerdotes y saberes: se aprende 15% más rápido',
			},
			tezcatlipoca: {
				name: 'Tezcatlipoca',
				about: 'Todo lo ve: menos descontento y menos incendios',
			},
			xipe: {
				name: 'Xipe Tótec',
				about: 'Orfebres y piel nueva: los talleres hacen 15% más',
			},
			yacatecuhtli: {
				name: 'Yacatecuhtli',
				about: 'Señor de los mercaderes: el comercio paga 15% mejor',
			},
		},
		feasts: {
			atlcahualo: 'Atlcahualo, se dejan las aguas',
			tlacaxipehualiztli: 'Tlacaxipehualiztli, desollamiento de hombres',
			toxcatl: 'Tóxcatl, sequedad',
			etzalcualiztli: 'Etzalcualiztli, se come maíz con frijol',
			hueytecuilhuitl: 'Huey Tecuílhuitl, se da de comer a los pobres',
			tlaxochimaco: 'Tlaxochimaco, se dan flores',
			panquetzaliztli: 'Panquetzaliztli, se alzan banderas',
		},
		ailments: {
			flux: {
				name: 'Cámaras de sangre',
				cure: 'La trae el agua mala. Los curanderos dan raíz de tzipipatli.',
			},
			cough: {
				name: 'Tos del pecho',
				cure: 'Los curanderos dan raíz de tlacopopotl e iztauhyatl. El temazcal ayuda.',
			},
			sores: {
				name: 'Llagas y sarna',
				cure: 'Dicen que las manda Xipe Tótec. El enfermo promete vestir su piel en la fiesta.',
			},
		},
		phases: {
			stakes: 'Clavan estacas en el lecho del lago',
			footing: 'Ponen cimientos de piedra',
			core: 'Rellenan el núcleo con lodo del lago y tezontle',
			adobe: 'Levantan muros de adobe',
			daub: 'Tejen carrizos y los cubren de lodo',
			thatch: 'Techan con zacate',
			plaster: 'Enlucen con cal',
			paint: 'Pintan los muros',
			soil: 'Preparan la tierra',
		},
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
			placeTouch: 'Arrástralo a su lugar y luego ✓',
			claim: 'Ganar',
			claimHint: 'Elige una manzana dorada junto a tu tierra.',
			cancel: 'Cancelar',
			turn: 'Girar',
			goals: 'Metas',
			extras: 'Metas secundarias',
			nextReign: 'Empezar el siguiente reinado',
			finish: 'Completar la ciudad',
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
			requires: 'Necesita',
			inventions: 'Inventos',
			knowledge: 'Otros saberes',
			points: '{n} de saber al mes',
			tradeHint: 'Cada ruta mueve {n} al mes. Rutas en uso: {x}',
			buy: 'Comprar',
			sell: 'Vender',
			addRoute: 'Agregar ruta',
			remove: 'Quitar',
			strength: 'Su fuerza',
			ours: 'Fuerza elegida',
			tributaries: 'Provincias tributarias',
			inValley: 'Los pueblos a tu alcance están en el valle.',
			pickSquads: 'Elige escuadrones abajo para marchar.',
			tribute: 'Tributo al mes',
			march: 'Marchar · {n} días de ida',
			marching: 'Tu ejército va en camino',
			held: 'Paga tributo',
			rebel: 'En rebeldía',
			free: 'Independiente',
			flower: 'Xochiyaoyotl, guerra florida: por cautivos, no se conquista',
			loyalty: 'Lealtad',
			light: 'Tributo ligero',
			heavy: 'Tributo doble',
			recruit: 'Reclutar',
			squads: 'Escuadrones',
			noSquads:
				'Aún no hay escuadrones. Una casa de jóvenes entrena a los primeros.',
			selectAll: 'Elegir todos',
			disband: 'Mandar a casa',
			disbandSure: 'Sí, mandar a casa',
			rise: 'Ascender a guerreros águila',
			away: 'En campaña',
			morale: 'Moral',
			orderHint: 'Haz clic en el suelo para mover o en un enemigo para atacar.',
			enemy: 'Enemigo',
			men: '{n} hombres',
			summary: 'Bienes',
			income: 'Tributo de los barrios',
			upkeep: 'Mantenimiento',
			court: 'Gasto de la corte',
			tax: 'Tributo de los barrios',
			rota: 'Turnos de trabajo (coatéquitl)',
			gods: 'Dioses y fiestas',
			feasts: 'Fiestas del año',
			keep: 'Celebrar',
			kept: 'Se celebra',
			homeless: 'Sin casa para {n}',
			wish: 'Pide una ofrenda · quedan {n} días',
			grant: 'Dar',
			dedicated: 'Templo de',
			brackish: 'Agua salada del lago: 20% menos hasta que haya albarradón',
			quachtli: '{n} quachtli, mantas de moneda de unos 100 cacaos',
			embassy: 'Enviar embajadores · {n} días',
			envoysOut: 'Embajadores en camino · {n} días',
			needsPrestige: 'Escucha desde {n} de prestigio',
			joins: '{x} se vuelve aliado',
			offer: 'Ofrendar a los cautivos',
			jobs: 'Puestos',
			hands: 'Manos',
			view: 'Colorear las casas por',
			viewNone: 'Nada',
			viewStaff: 'Gente trabajando',
			capacity: 'Cupo para cada bien',
			net: 'Al mes',
			stock: 'En almacén',
			opens: 'Se abre en',
			ally: 'Aliado',
			allies: 'Prestan los aliados',
			beside: 'Cerca de {x}',
			charm: 'Ánimo de las casas cercanas',
			waits: 'Espera {n} días',
			later: 'Decidir después',
			council: 'Consejo del palacio',
			councilHint: 'Cargos por dar: {n}. Cada reinado trae uno más.',
			appoint: 'Nombrar',
			raise: 'Ascender',
			demolishSure: 'Demoler y recuperar',
			conditions: 'Estado de la ciudad',
			reasons: 'Por qué',
			valley: 'Valle',
			empire: 'Imperio',
			sound: 'Con sonido',
			silence: 'Sin sonido',
			music: 'Con música',
			noMusic: 'Sin música',
			raidOf: 'Ataque enemigo',
			loyaltyOf: 'Lealtad de las provincias',
			nothing: 'Nada cambia',
			settle: '{x} ha caído',
			ledger: 'De dónde viene y a dónde va',
			burdenHint: 'El tributo doble desgasta la lealtad.',
		},
	},
}
