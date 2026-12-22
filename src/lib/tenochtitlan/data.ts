import type { Locale } from '@/lib/i18n'

import type { LatLon } from './geo'

/**
 * How we know. `excavated`: found in the ground. `documented`: described or
 * drawn in the sixteenth century. `conjectural`: a modern reconstruction.
 */
export type Evidence = 'excavated' | 'documented' | 'conjectural'
type Localized = Record<Locale, string>

export const SOURCES = {
	jimenez: {
		title:
			'E. Jiménez Martínez, En torno a la superficie de México-Tenochtitlan en 1519',
		url: 'https://www.redalyc.org/journal/4075/407568123002/html/',
	},
	alignment: {
		title: 'Indiana: La orientación del Templo Mayor',
		url: 'https://journals.iai.spk-berlin.de/index.php/indiana/article/download/2032/1670/3990',
	},
	ptm: {
		title: 'Programa Templo Mayor 1991–2017 (L. López Luján)',
		url: 'https://www.mesoweb.com/es/articulos/sub/PTM_1991-2017.pdf',
	},
	temploMayor: {
		title: 'Templo Mayor (Mesoweb)',
		url: 'https://www.mesoweb.com/es/articulos/sub/Templo_Mayor.pdf',
	},
	ehecatl: {
		title: 'INAH: Templo de Ehécatl-Quetzalcóatl',
		url: 'https://lugares.inah.gob.mx/en/node/5908',
	},
	ballcourt: {
		title: 'INAH: Juego de Pelota',
		url: 'https://lugares.inah.gob.mx/en/node/5909',
	},
	tzompantli: {
		title: 'INAH: Huei Tzompantli',
		url: 'https://lugares.inah.gob.mx/en/node/5907',
	},
	causeway: {
		title: 'Appendix: The Iztapalapa Causeway (Fulcrum)',
		url: 'https://www.fulcrum.org/epubs_download_interval/mp48sg524?chapter_index=61',
	},
	palace: {
		title: 'Boletín de Monumentos Históricos (INAH)',
		url: 'https://revistas.inah.gob.mx/index.php/boletinmonumentos/article/download/11439/12220',
	},
	aqueduct: {
		title: 'Acueducto de Chapultepec',
		url: 'https://es.wikipedia.org/wiki/Acueducto_de_Chapultepec',
	},
	city: {
		title: 'México-Tenochtitlan',
		url: 'https://es.wikipedia.org/wiki/M%C3%A9xico-Tenochtitlan',
	},
	totocalli: {
		title: 'Totocalli',
		url: 'https://es.wikipedia.org/wiki/Totocalli',
	},
	kole: {
		title: 'Thomas Kole, A Portrait of Tenochtitlan',
		url: 'https://tenochtitlan.thomaskole.nl/',
	},
} as const
export type SourceId = keyof typeof SOURCES

export type Landmark = {
	id: string
	name: Localized
	description: Localized
	evidence: Evidence
	sources: SourceId[]
	/** Centre, in world metres. */
	x: number
	z: number
	/** Footprint and rough height, metres. */
	w: number
	d: number
	h: number
	/** Shown from far away, too. */
	major?: boolean
}

export const LANDMARKS: Landmark[] = [
	{
		id: 'templo-mayor',
		name: { en: 'Templo Mayor', es: 'Templo Mayor' },
		description: {
			en: 'Huei Teocalli, seen in its last building phase: about 84 by 78 m at the base and some 45 m tall, facing west. The north shrine belongs to Tlaloc, the south one to Huitzilopochtli. Published heights range from 45 to 60 m.',
			es: 'Huei Teocalli en su última etapa constructiva: unos 84 por 78 m en la base y cerca de 45 m de alto, viendo al poniente. El adoratorio norte es de Tláloc y el sur de Huitzilopochtli. Las alturas publicadas van de 45 a 60 m.',
		},
		evidence: 'excavated',
		sources: ['temploMayor', 'alignment', 'ptm'],
		x: 0,
		z: 0,
		w: 84,
		d: 78,
		h: 45,
		major: true,
	},
	{
		id: 'ehecatl',
		name: { en: 'Temple of Ehecatl', es: 'Templo de Ehécatl' },
		description: {
			en: 'Temple of the wind god, with a round body 18 m across behind a 34 m wide rectangular front. It faces the Templo Mayor. Found under Guatemala 16; its height and conical roof come from colonial drawings.',
			es: 'Templo del dios del viento: un cuerpo circular de 18 m detrás de un frente rectangular de 34 m. Mira al Templo Mayor. Se halló bajo Guatemala 16; su altura y el techo cónico vienen de dibujos coloniales.',
		},
		evidence: 'excavated',
		sources: ['ehecatl'],
		x: -146,
		z: -4,
		w: 36,
		d: 34,
		h: 24,
	},
	{
		id: 'ballcourt',
		name: { en: 'Main ball court', es: 'Juego de pelota' },
		description: {
			en: 'Teotlachco, about 50 m long, 6.5 m south of the Temple of Ehecatl. Only its north side has been dug; the rest is mirrored.',
			es: 'Teotlachco, de unos 50 m de largo, a 6.5 m al sur del Templo de Ehécatl. Solo se ha excavado su lado norte; el resto es simétrico.',
		},
		evidence: 'excavated',
		sources: ['ballcourt'],
		x: -146,
		z: 36,
		w: 50,
		d: 32,
		h: 6,
	},
	{
		id: 'tzompantli',
		name: { en: 'Huei Tzompantli', es: 'Huei Tzompantli' },
		description: {
			en: 'The great skull rack: a platform about 36 by 13 m carrying rows of posts and beams, with a round tower of mortared skulls almost 5 m across. Found under Guatemala 24.',
			es: 'El gran muro de cráneos: una plataforma de unos 36 por 13 m con hileras de postes y travesaños, y una torre circular de cráneos con argamasa de casi 5 m. Se halló bajo Guatemala 24.',
		},
		evidence: 'excavated',
		sources: ['tzompantli'],
		x: -98,
		z: 24,
		w: 13,
		d: 36,
		h: 7,
	},
	{
		id: 'cuauhxicalco',
		name: { en: 'Huei Cuauhxicalco', es: 'Huei Cuauhxicalco' },
		description: {
			en: 'A round platform 16.4 m across at the foot of the stair of Huitzilopochtli.',
			es: 'Plataforma circular de 16.4 m al pie de la escalinata de Huitzilopochtli.',
		},
		evidence: 'excavated',
		sources: ['ptm'],
		x: -68,
		z: 16,
		w: 16.4,
		d: 16.4,
		h: 2.5,
	},
	{
		id: 'eagles',
		name: { en: 'House of the Eagles', es: 'Casa de las Águilas' },
		description: {
			en: 'An L-shaped hall north of the Templo Mayor, about 52 by 32 m, with a colonnade and painted benches.',
			es: 'Recinto en L al norte del Templo Mayor, de unos 52 por 32 m, con columnata y banquetas pintadas.',
		},
		evidence: 'excavated',
		sources: ['ptm'],
		x: 0,
		z: -74,
		w: 52,
		d: 32,
		h: 9,
	},
	{
		id: 'red-temple-north',
		name: { en: 'North Red Temple', es: 'Templo Rojo Norte' },
		description: {
			en: 'One of the pair of small temples painted red that flank the Templo Mayor.',
			es: 'Uno de los dos templos pequeños pintados de rojo que flanquean al Templo Mayor.',
		},
		evidence: 'excavated',
		sources: ['ptm'],
		x: -26,
		z: -48,
		w: 14,
		d: 9,
		h: 6,
	},
	{
		id: 'red-temple-south',
		name: { en: 'South Red Temple', es: 'Templo Rojo Sur' },
		description: {
			en: 'One of the pair of small temples painted red that flank the Templo Mayor.',
			es: 'Uno de los dos templos pequeños pintados de rojo que flanquean al Templo Mayor.',
		},
		evidence: 'excavated',
		sources: ['ptm'],
		x: -26,
		z: 48,
		w: 14,
		d: 9,
		h: 6,
	},
	{
		id: 'tezcatlipoca',
		name: { en: 'Temple of Tezcatlipoca', es: 'Templo de Tezcatlipoca' },
		description: {
			en: 'Stood under what is now the Treasury museum on Moneda street. Its place is known; its size here is an estimate.',
			es: 'Estuvo bajo el actual museo de Hacienda, en la calle de Moneda. Se conoce su sitio; su tamaño aquí es estimado.',
		},
		evidence: 'conjectural',
		sources: ['ptm'],
		x: 36,
		z: 106,
		w: 28,
		d: 44,
		h: 30,
	},
	{
		id: 'sun-temple',
		name: { en: 'Temple of the Sun', es: 'Templo del Sol' },
		description: {
			en: 'Its remains lie under the Metropolitan Cathedral. Its size here is an estimate.',
			es: 'Sus restos están bajo la Catedral Metropolitana. Su tamaño aquí es estimado.',
		},
		evidence: 'conjectural',
		sources: ['ptm'],
		x: -190,
		z: 104,
		w: 46,
		d: 44,
		h: 24,
	},
	{
		id: 'calmecac',
		name: { en: 'Calmecac', es: 'Calmécac' },
		description: {
			en: 'School for the sons of the nobility. A stretch 34 m long with giant shell-shaped merlons lies under Donceles 97; the identification is tentative.',
			es: 'Escuela de los hijos de la nobleza. Bajo Donceles 97 hay un tramo de 34 m con grandes almenas en forma de caracol; la identificación es tentativa.',
		},
		evidence: 'excavated',
		sources: ['ptm'],
		x: -140,
		z: -92,
		w: 70,
		d: 44,
		h: 9,
	},
	{
		id: 'moctezuma',
		name: { en: 'Palace of Moctezuma II', es: 'Palacio de Moctezuma II' },
		description: {
			en: 'The New Houses, on the block of today’s National Palace, with courts, council halls and gardens. Remains have been found; the plan shown is a reconstruction.',
			es: 'Las Casas Nuevas, en la manzana del actual Palacio Nacional, con patios, salas de consejo y jardines. Se han hallado restos; la planta mostrada es una reconstrucción.',
		},
		evidence: 'documented',
		sources: ['palace'],
		x: 114,
		z: 276,
		w: 200,
		d: 200,
		h: 13,
		major: true,
	},
	{
		id: 'axayacatl',
		name: { en: 'Palace of Axayacatl', es: 'Palacio de Axayácatl' },
		description: {
			en: 'The Old Houses, where Cortés was lodged in November 1519. Floors and walls survive under the Monte de Piedad; the plan shown is a reconstruction.',
			es: 'Las Casas Viejas, donde se alojó Cortés en noviembre de 1519. Quedan pisos y muros bajo el Monte de Piedad; la planta mostrada es una reconstrucción.',
		},
		evidence: 'documented',
		sources: ['palace'],
		x: -364,
		z: 84,
		w: 140,
		d: 118,
		h: 13,
	},
	{
		id: 'totocalli',
		name: { en: 'Totocalli', es: 'Totocalli' },
		description: {
			en: 'Moctezuma’s house of birds, with ponds, aviaries and gardens, near today’s Torre Latinoamericana.',
			es: 'La casa de las aves de Moctezuma, con estanques, pajareras y jardines, cerca de la actual Torre Latinoamericana.',
		},
		evidence: 'documented',
		sources: ['totocalli'],
		x: -876,
		z: 244,
		w: 150,
		d: 130,
		h: 8,
	},
	{
		id: 'tlatelolco-temple',
		name: {
			en: 'Templo Mayor of Tlatelolco',
			es: 'Templo Mayor de Tlatelolco',
		},
		description: {
			en: 'Twin temple of the sister city, beside today’s church of Santiago. Its last phase was nearly as large as Tenochtitlan’s; the size here is an estimate.',
			es: 'Templo doble de la ciudad hermana, junto a la actual iglesia de Santiago. Su última etapa fue casi tan grande como la de Tenochtitlan; el tamaño aquí es estimado.',
		},
		evidence: 'excavated',
		sources: ['jimenez'],
		x: -812,
		z: -1712,
		w: 74,
		d: 68,
		h: 40,
		major: true,
	},
	{
		id: 'market',
		name: { en: 'Market of Tlatelolco', es: 'Mercado de Tlatelolco' },
		description: {
			en: 'An arcaded plaza which Cortés judged twice the size of Salamanca’s, with 60,000 people a day. Its exact site and size are debated.',
			es: 'Plaza con portales que Cortés juzgó dos veces mayor que la de Salamanca, con 60,000 personas al día. Su sitio y tamaño exactos se discuten.',
		},
		evidence: 'documented',
		sources: ['city'],
		x: -560,
		z: -1712,
		w: 210,
		d: 250,
		h: 5,
		major: true,
	},
	{
		id: 'acachinanco',
		name: { en: 'Fort of Xoloc', es: 'Fuerte de Xoloc' },
		description: {
			en: 'Acachinanco: two towers and a wall two estados high, with a gate in and a gate out, where the Coyoacan and Iztapalapa causeways met. Cortés and Moctezuma’s nobles met near here on 8 November 1519.',
			es: 'Acachinanco: dos torres y un muro de dos estados de alto, con una puerta de entrada y otra de salida, donde se unían las calzadas de Coyoacán e Iztapalapa. Cerca de aquí recibieron a Cortés el 8 de noviembre de 1519.',
		},
		evidence: 'documented',
		sources: ['causeway'],
		x: -68,
		z: 4590,
		w: 40,
		d: 40,
		h: 12,
		major: true,
	},
]

/** Lines that are places too; their label sits at `at`. */
export const ROUTE_LABELS: {
	id: string
	name: Localized
	description: Localized
	evidence: Evidence
	sources: SourceId[]
	at: LatLon
}[] = [
	{
		id: 'albarradon',
		name: { en: 'Dike of Nezahualcoyotl', es: 'Albarradón de Nezahualcóyotl' },
		description: {
			en: 'Two rows of piles filled with stone and clay, about 16 km from Atzacoalco to Iztapalapa. It kept the brackish eastern lake out of the fresh water around the city. Its exact line is lost.',
			es: 'Dos hileras de pilotes rellenas de piedra y arcilla, unos 16 km de Atzacoalco a Iztapalapa. Separaba el lago salobre del oriente del agua dulce que rodeaba la ciudad. Su trazo exacto se perdió.',
		},
		evidence: 'documented',
		sources: ['city'],
		at: [19.425, -99.0868],
	},
	{
		id: 'aqueduct',
		name: { en: 'Chapultepec aqueduct', es: 'Acueducto de Chapultepec' },
		description: {
			en: 'Finished in 1466: two channels side by side, one in use while the other was cleaned. It ran north from the springs, then east along the Tlacopan causeway.',
			es: 'Terminado en 1466: dos canales paralelos, uno en uso mientras se limpiaba el otro. Iba de los manantiales al norte y luego al oriente por la calzada de Tlacopan.',
		},
		evidence: 'documented',
		sources: ['aqueduct'],
		at: [19.433, -99.1722],
	},
	{
		id: 'tlacopan-causeway',
		name: { en: 'Tlacopan causeway', es: 'Calzada de Tlacopan' },
		description: {
			en: 'Today’s Tacuba, Hidalgo and México-Tacuba. The accounts give eight cuts crossed by beam bridges.',
			es: 'Hoy Tacuba, Hidalgo y México-Tacuba. Las crónicas dan ocho cortaduras con puentes de vigas.',
		},
		evidence: 'documented',
		sources: ['city'],
		at: [19.4427, -99.1626],
	},
	{
		id: 'iztapalapa-causeway',
		name: { en: 'Iztapalapa causeway', es: 'Calzada de Iztapalapa' },
		description: {
			en: 'Excavated under today’s Pino Suárez, San Antonio Abad and Tlalpan. Reported widths run from 8 to 20 m.',
			es: 'Excavada bajo Pino Suárez, San Antonio Abad y Tlalpan. Los anchos reportados van de 8 a 20 m.',
		},
		evidence: 'excavated',
		sources: ['causeway'],
		at: [19.4091, -99.1357],
	},
	{
		id: 'tepeyac-causeway',
		name: { en: 'Tepeyac causeway', es: 'Calzada del Tepeyac' },
		description: {
			en: 'The road north to the shrine of Tonantzin, on the line of today’s Calzada de los Misterios.',
			es: 'El camino al norte, al santuario de Tonantzin, sobre la actual Calzada de los Misterios.',
		},
		evidence: 'documented',
		sources: ['city'],
		at: [19.4684, -99.125],
	},
]

/**
 * The island as Jiménez Martínez (2020) bounds it, corner by corner, in
 * modern streets: 9.45 km². Other scholars give up to 13.6 km².
 */
export const ISLAND: LatLon[] = [
	[19.42272, -99.13327],
	[19.41786, -99.13413],
	[19.41683, -99.12106],
	[19.4215, -99.1188],
	[19.427, -99.1186],
	[19.43223, -99.1202],
	[19.4378, -99.1212],
	[19.4432, -99.1231],
	[19.4452, -99.1253],
	[19.4484, -99.1268],
	[19.4527, -99.1279],
	[19.4533, -99.1278],
	[19.4566, -99.1306],
	[19.4572, -99.1345],
	[19.4567, -99.1385],
	[19.45523, -99.14035],
	[19.44452, -99.14254],
	[19.43969, -99.14384],
	[19.43714, -99.14586],
	[19.4352, -99.1489],
	[19.43241, -99.14937],
	[19.42742, -99.15078],
	[19.42723, -99.14884],
	[19.42544, -99.14926],
	[19.4258, -99.1425],
	[19.4247, -99.1375],
]

export type Route = {
	id: string
	width: number
	/** Crossed by canals or cut for canoes, spanned by beam bridges. */
	bridges: number
	path: LatLon[]
}

/** Roads over the water, from the city's edge to the mainland. */
export const CAUSEWAYS: Route[] = [
	{
		id: 'tlacopan',
		width: 14,
		bridges: 6,
		path: [
			[19.4379, -99.1489],
			[19.4397, -99.1556],
			[19.4418, -99.1605],
			[19.4437, -99.1659],
			[19.452, -99.178],
			[19.4585, -99.188],
		],
	},
	{
		id: 'iztapalapa',
		width: 16,
		bridges: 5,
		path: [
			[19.4218, -99.1334],
			[19.4149, -99.1347],
			[19.4091, -99.1357],
			[19.4035, -99.1365],
			[19.3903, -99.1384],
			[19.3772, -99.1404],
			[19.3644, -99.1424],
			[19.3553, -99.1455],
		],
	},
	{
		id: 'mexicaltzingo',
		width: 9.5,
		bridges: 3,
		path: [
			[19.394, -99.1378],
			[19.357, -99.1215],
			[19.3545, -99.1155],
		],
	},
	{
		id: 'tepeyac',
		width: 12,
		bridges: 3,
		path: [
			[19.4578, -99.1289],
			[19.464, -99.1265],
			[19.4684, -99.125],
			[19.4755, -99.1223],
			[19.4845, -99.1186],
		],
	},
	{
		id: 'tenayuca',
		width: 10,
		bridges: 3,
		path: [
			[19.4563, -99.138],
			[19.4636, -99.1418],
			[19.4726, -99.1455],
			[19.4846, -99.1503],
			[19.4946, -99.1542],
			[19.5035, -99.1572],
		],
	},
]

export const AQUEDUCT: LatLon[] = [
	[19.4212, -99.1793],
	[19.4228, -99.178],
	[19.4283, -99.1748],
	[19.4314, -99.1731],
	[19.4368, -99.1696],
	[19.4394, -99.1681],
	[19.4434, -99.1659],
	[19.4415, -99.1605],
	[19.4394, -99.1556],
	[19.4376, -99.1489],
]

export const ALBARRADON: LatLon[] = [
	[19.4985, -99.1035],
	[19.485, -99.0975],
	[19.465, -99.0915],
	[19.443, -99.0885],
	[19.42, -99.0862],
	[19.4, -99.0862],
	[19.38, -99.088],
	[19.3625, -99.0915],
]

/** Lakeside towns and islets: where the causeways lead. */
export const TOWNS: {
	id: string
	name: string
	at: LatLon
	houses: number
}[] = [
	{ id: 'tlacopan', name: 'Tlacopan', at: [19.4595, -99.1895], houses: 260 },
	{ id: 'popotla', name: 'Popotlan', at: [19.4525, -99.1805], houses: 60 },
	{
		id: 'azcapotzalco',
		name: 'Azcapotzalco',
		at: [19.4842, -99.1845],
		houses: 240,
	},
	{ id: 'tenayuca', name: 'Tenayocan', at: [19.532, -99.1685], houses: 120 },
	{ id: 'tepeyac', name: 'Tepeyacac', at: [19.4865, -99.1195], houses: 70 },
	{
		id: 'chapultepec',
		name: 'Chapultepec',
		at: [19.4215, -99.1835],
		houses: 24,
	},
	{ id: 'coyoacan', name: 'Coyoacan', at: [19.3496, -99.1625], houses: 260 },
	{
		id: 'huitzilopochco',
		name: 'Huitzilopochco',
		at: [19.3545, -99.1515],
		houses: 120,
	},
	{
		id: 'mexicaltzingo',
		name: 'Mexicaltzinco',
		at: [19.3535, -99.1125],
		houses: 80,
	},
	{ id: 'culhuacan', name: 'Colhuacan', at: [19.3365, -99.1025], houses: 140 },
	{
		id: 'iztapalapa',
		name: 'Itztapalapan',
		at: [19.3585, -99.0905],
		houses: 240,
	},
	{ id: 'texcoco', name: 'Tetzcoco', at: [19.5125, -98.8825], houses: 340 },
	{
		id: 'chimalhuacan',
		name: 'Chimalhuacan',
		at: [19.4215, -98.9535],
		houses: 90,
	},
]
