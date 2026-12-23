import type { LatLon } from './geo'
import type { Locale } from './locale'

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
	tlalocShrine: {
		title: 'Arqueología Mexicana: Templo Mayor, lado de Tláloc',
		url: 'https://arqueologiamexicana.mx/mexico-antiguo/templo-mayor-de-tenochitlan-lado-de-tlaloc',
	},
	huitzilopochtliShrine: {
		title: 'Arqueología Mexicana: Templo Mayor, lado de Huitzilopochtli',
		url: 'https://arqueologiamexicana.mx/mexico-antiguo/templo-mayor-de-tenochtitlan-lado-de-huitzilopochtli',
	},
	ehecatlFind: {
		title: 'La Silla Rota: hallazgo del templo de Ehécatl',
		url: 'https://lasillarota.com/metropoli/2017/6/7/anuncian-hallazgo-de-templo-de-ehecatl-en-templo-mayor-99214.html',
	},
	ballcourtFind: {
		title: 'INAH: El juego de pelota en Tenochtitlan',
		url: 'https://www.inah.gob.mx/boletines/religion-poder-cosmovision-y-esparcimiento-aristas-de-el-juego-de-pelota-en-tenochtitlan',
	},
	skullTowers: {
		title: 'Arqueología Mexicana: Las torres de cráneos y el tzompantli',
		url: 'https://arqueologiamexicana.mx/mexico-antiguo/las-torres-de-craneos-y-el-tzompantli',
	},
	cuauhxicalcoInah: {
		title: 'INAH Lugares: Vestíbulo de acceso',
		url: 'https://lugares.inah.gob.mx/en/node/5897',
	},
	cuauhxicalcoStudy: {
		title: 'L. López Luján y González López: Tierra, agua y fuego',
		url: 'https://www.mesoweb.com/es/articulos/sub/Tierra-agua-y-fuego.pdf',
	},
	eaglesHouse: {
		title: 'L. López Luján: The House of Eagles',
		url: 'https://www.mesoweb.com/es/articulos/sub/House_of_Eagles.pdf',
	},
	eaglesColor: {
		title: 'L. López Luján et al.: Línea y color en Tenochtitlan',
		url: 'https://nahuatl.historicas.unam.mx/index.php/ecn/article/view/9292',
	},
	redTemples: {
		title: 'López Luján y De Anda: Teotihuacan en Mexico-Tenochtitlan',
		url: 'https://nahuatl.historicas.unam.mx/index.php/ecn/article/download/77838/68888/228770',
	},
	ruins: {
		title: 'L. López Luján: Ruinas sobre ruinas',
		url: 'https://www.mesoweb.com/es/articulos/sub/Ruinas-sobre-ruinas.pdf',
	},
	tlacuache: {
		title: 'INAH: El Tlacuache 962',
		url: 'https://www.inah.gob.mx/images/suplementos/20201203_tlacuache_962.pdf',
	},
	sunInah: {
		title: 'INAH Lugares: Sagrario de la Catedral Metropolitana',
		url: 'https://lugares.inah.gob.mx/en/node/5900',
	},
	sunSlabs: {
		title:
			'Arqueología Mexicana: Sagrario de la Catedral, vestigios prehispánicos',
		url: 'https://arqueologiamexicana.mx/mexico-antiguo/sagrario-de-la-catedral-metropolitana-vestigios-prehispanicos',
	},
	calmecacInah: {
		title: 'INAH: Museo de Sitio del Centro Cultural de España',
		url: 'https://lugares.inah.gob.mx/en/node/4778',
	},
	calmecacFinds: {
		title:
			'Arqueología Mexicana: Centro Cultural de España, vestigios prehispánicos',
		url: 'https://arqueologiamexicana.mx/mexico-antiguo/centro-cultural-de-espana-en-mexico-vestigios-prehispanicos',
	},
	newHouses: {
		title: 'Casas Nuevas de Moctezuma',
		url: 'https://en.wikipedia.org/wiki/Casas_Nuevas_de_Moctezuma',
	},
	torquemada: {
		title: 'Torquemada: Monarquía indiana, libro III',
		url: 'https://historicas.unam.mx/publicaciones/publicadigital/monarquia/volumen/01/04Libro_Tercero/miv1185.pdf',
	},
	diazVirtual: {
		title: 'Díaz del Castillo: Historia verdadera (Cervantes Virtual)',
		url: 'https://www.cervantesvirtual.com/obra/verdadera-historia-de-los-sucesos-de-la-conquista-de-la-nueva-espana--0/',
	},
	axayacatlFind: {
		title: 'El Universal: vestiges of the palace of Axayacatl',
		url: 'https://www.eluniversal.com.mx/english/vestiges-aztec-palace-axayacatl-and-hernan-cortes-house-found-beneath-downtown-mexico-city/',
	},
	captivity: {
		title: 'INAH: El cautiverio de animales en Tenochtitlan',
		url: 'https://investigacion.inah.gob.mx/_flysystem/fedora/2024-11/el-cautiverio-de-animales-en-tenochtitlan.pdf',
	},
	cortes: {
		title: 'Cortés: Second Letter (Wikisource)',
		url: 'https://en.wikisource.org/wiki/Letters_of_Cortes_to_Emperor_Charles_V_-_Vol_1/Second_Letter,_October_30,_1520',
	},
	cortesThird: {
		title: 'Cortés: Third Letter, excerpt (historians.org)',
		url: 'https://www.historians.org/resource/spaniards-construct-catapult-battering-ram/',
	},
	diaz: {
		title: 'Díaz del Castillo: Historia verdadera (Project Gutenberg)',
		url: 'https://www.gutenberg.org/ebooks/64945',
	},
	mendozaTlatelolco: {
		title: 'Codex Mendoza, folio 10r',
		url: 'https://commons.wikimedia.org/wiki/File:Codex_Mendoza_folio_10r.jpg',
	},
	sahagun: {
		title: 'Sahagún: Florentine Codex, book 2 (Getty)',
		url: 'https://florentinecodex.getty.edu/en/book/2',
	},
	mazzetto: {
		title: 'E. Mazzetto: El recinto ceremonial (Noticonquista)',
		url: 'https://www.noticonquista.unam.mx/sites/default/files/2019-11/mazzetto_-_el_recinto_ceremonial_-_final.pdf',
	},
	yopicoStudy: {
		title: 'C. J. González González: El templo de Xipe Tótec',
		url: 'https://nahuatl.historicas.unam.mx/index.php/ecn/article/download/9291/8669/9075',
	},
	torquemadaBuildings: {
		title: 'Torquemada: Monarquía indiana, libro VIII',
		url: 'https://historicas.unam.mx/publicaciones/publicadigital/monarquia/volumen/03/04Libro_Octavo/miv3091.pdf',
	},
	malinalco: {
		title: 'INAH Lugares: Malinalco',
		url: 'https://lugares.inah.gob.mx/en/node/5527',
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
			en: 'The Huei Teocalli in 1519: four terraced bodies and twin stairs to the shrines of Tlaloc (north) and Huitzilopochtli (south), facing west. Excavation gives the base, about 84 by 78 m, and the layout. The upper temples follow codices and chroniclers; its 45 m height is estimated, with published figures up to 60 m.',
			es: 'El Huei Teocalli en 1519: cuatro cuerpos y doble escalinata hacia los adoratorios de Tláloc (norte) y Huitzilopochtli (sur), viendo al poniente. La excavación da la base, de unos 84 por 78 m, y la traza. Los templos superiores siguen códices y cronistas; sus 45 m son estimados y se publican hasta 60 m.',
		},
		evidence: 'excavated',
		sources: [
			'temploMayor',
			'alignment',
			'ptm',
			'tlalocShrine',
			'huitzilopochtliShrine',
		],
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
			en: 'Temple of Ehecatl, the wind god, facing the Templo Mayor. Excavation under Guatemala 16 shows a 34 m front and an 18 m round body. The sixty steps, serpent-mouth door and thatched cone follow colonial accounts; height and colours are estimates.',
			es: 'Templo de Ehécatl, dios del viento, frente al Templo Mayor. La excavación bajo Guatemala 16 muestra un frente de 34 m y un cuerpo circular de 18 m. Los sesenta escalones, la puerta en forma de fauces de serpiente y el techo de paja siguen relatos coloniales; altura y colores son estimados.',
		},
		evidence: 'excavated',
		sources: ['ehecatl', 'ehecatlFind'],
		x: -180,
		z: -4,
		w: 36,
		d: 34,
		h: 24,
	},
	{
		id: 'ballcourt',
		name: { en: 'Main ball court', es: 'Juego de pelota' },
		description: {
			en: 'Teotlachco, the main ball court: I-shaped, about 50 m long, with two stone rings, 6.5 m south of the Temple of Ehecatl. Only parts, mostly its north side, have been excavated; the rest is reconstructed, and INAH estimates 50 by 34 m.',
			es: 'Teotlachco, el juego de pelota principal: cancha en forma de I, de unos 50 m, con dos anillos de piedra, a 6.5 m al sur del Templo de Ehécatl. Solo se han excavado partes, sobre todo el lado norte; el resto es reconstrucción. El INAH estima 50 por 34 m.',
		},
		evidence: 'excavated',
		sources: ['ballcourt', 'ballcourtFind'],
		x: -180,
		z: 36,
		w: 50,
		d: 34,
		h: 6,
	},
	{
		id: 'tzompantli',
		name: { en: 'Huei Tzompantli', es: 'Huei Tzompantli' },
		description: {
			en: 'The great skull rack: a low lime platform about 36 by 13 m with posts and rods strung with human skulls, and round towers of skulls set in mortar. One tower, almost 5 m across, and post holes were excavated under Guatemala 24. The rack’s height and the second tower are estimated.',
			es: 'El gran muro de cráneos: una plataforma baja de cal, de unos 36 por 13 m, con postes y varas de cráneos humanos y torres circulares de cráneos con argamasa. Bajo Guatemala 24 se excavaron una torre de casi 5 m y huellas de postes. La altura y la segunda torre son estimadas.',
		},
		evidence: 'excavated',
		sources: ['tzompantli', 'skullTowers'],
		x: -119,
		z: 24,
		w: 13,
		d: 36,
		h: 6.3,
	},
	{
		id: 'cuauhxicalco',
		name: { en: 'Huei Cuauhxicalco', es: 'Huei Cuauhxicalco' },
		description: {
			en: 'A round platform 16.4 m across, studded with stone serpent heads, at the foot of Huitzilopochtli’s stair. Chroniclers say rulers’ ashes were buried beside it. It was excavated in an earlier, buried form; its appearance in 1519 is estimated.',
			es: 'Plataforma circular de 16.4 m con cabezas de serpiente de piedra, al pie de la escalinata de Huitzilopochtli. Según las crónicas, junto a ella se enterraron cenizas de gobernantes. Se excavó una versión anterior, ya sepultada en 1519; su aspecto de entonces es estimado.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'cuauhxicalcoInah', 'cuauhxicalcoStudy'],
		x: -68,
		z: 16,
		w: 20,
		d: 16.4,
		h: 2.5,
	},
	{
		id: 'eagles',
		name: { en: 'House of the Eagles', es: 'Casa de las Águilas' },
		description: {
			en: 'A Mexica ritual hall north of the Templo Mayor, L-shaped, about 52 by 32 m, with painted benches in an older Toltec manner and ceramic eagle warriors. The platform and part of the interior are excavated; the portico, roof and heights are partly estimated.',
			es: 'Recinto ritual mexica al norte del Templo Mayor, en forma de L, de unos 52 por 32 m, con banquetas pintadas de estilo tolteca antiguo y guerreros águila de cerámica. Se conocen la plataforma y parte del interior; el pórtico, el techo y las alturas son en parte estimados.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'eaglesHouse', 'eaglesColor'],
		x: 0,
		z: -74,
		w: 52,
		d: 32,
		h: 7.6,
	},
	{
		id: 'red-temple-north',
		name: { en: 'North Red Temple', es: 'Templo Rojo Norte' },
		description: {
			en: 'One of two small shrines beside the Templo Mayor, built in the ancient Teotihuacan manner, facing east and dedicated to Xochipilli. Its plan and murals are excavated; its heights and the objects on top are estimates.',
			es: 'Uno de dos pequeños adoratorios junto al Templo Mayor, al estilo antiguo de Teotihuacan, mirando al oriente y dedicado a Xochipilli. Planta y murales provienen de excavaciones; las alturas y los objetos superiores son estimados.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'redTemples'],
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
			en: 'The southern of two small shrines to Xochipilli beside the Templo Mayor, facing east and painted with red and white ribbons and sun birds. Plan and murals are excavated; heights and the objects on top are estimates.',
			es: 'El adoratorio sur de los dos dedicados a Xochipilli junto al Templo Mayor, mirando al oriente, pintado con cintas rojas y blancas y aves solares. Planta y murales provienen de excavaciones; las alturas y los objetos superiores son estimados.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'redTemples'],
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
			en: 'Temple of Tezcatlipoca, “Smoking Mirror”: eighty steps to a dark, curtained shrine with a black stone image, as Friar Durán tells it. Excavations under today’s Treasury museum on Moneda street fix its place and west front; its size and decoration are estimated.',
			es: 'Templo de Tezcatlipoca, “Espejo humeante”: ochenta gradas hasta una capilla oscura, con cortina y un ídolo de piedra negra, según fray Durán. La excavación bajo el museo de Hacienda, en Moneda, fija su sitio y fachada poniente; su tamaño y ornato son estimados.',
		},
		evidence: 'conjectural',
		sources: ['ptm', 'ruins', 'tlacuache'],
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
			en: 'Temple of the Sun, where eagle and jaguar warriors honoured their patron. Excavations under the Sagrario found sloping walls, sun-disc slabs and an east-facing building 49 m from east to west. Its width, height and temple house are estimates from Durán and parallels.',
			es: 'Templo del Sol, donde guerreros águila y jaguar honraban a su patrono. Bajo el Sagrario se hallaron taludes, lápidas con discos solares y un edificio de 49 m de oriente a poniente, con fachada al oriente. Su ancho, altura y adoratorio se estiman según Durán y paralelos.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'sunInah', 'sunSlabs'],
		x: -102,
		z: 124,
		w: 49,
		d: 44,
		h: 24,
	},
	{
		id: 'calmecac',
		name: { en: 'Calmecac', es: 'Calmécac' },
		description: {
			en: 'School and priestly house for noble youths. Its shell-shaped clay merlons and part of the building, its south side here, were excavated under Donceles 97. The full plan follows a museum reconstruction; how far it ran north, and its size, are estimates.',
			es: 'Escuela y casa sacerdotal de los jóvenes nobles. Bajo Donceles 97 se excavaron sus almenas de barro en forma de caracol y parte del edificio, aquí su lado sur. La planta completa sigue una reconstrucción de museo; su extensión al norte y su tamaño son estimados.',
		},
		evidence: 'excavated',
		sources: ['ptm', 'calmecacInah', 'calmecacFinds'],
		x: -162,
		z: -62,
		w: 70,
		d: 44,
		h: 9,
	},
	{
		id: 'moctezuma',
		name: { en: 'Palace of Moctezuma II', es: 'Palacio de Moctezuma II' },
		description: {
			en: 'Moctezuma’s New Houses, under today’s National Palace: courts, council halls, gardens and pools behind twenty doors. Remains and early accounts are known; this plan and its heights are a reconstruction.',
			es: 'Las Casas Nuevas de Moctezuma, bajo el actual Palacio Nacional: patios, salas de consejo, jardines y estanques tras veinte puertas. Se conocen restos y relatos tempranos; la planta y las alturas son una reconstrucción.',
		},
		evidence: 'documented',
		sources: ['palace', 'newHouses', 'torquemada'],
		x: 58,
		z: 283,
		w: 200,
		d: 200,
		h: 13,
		major: true,
	},
	{
		id: 'axayacatl',
		name: { en: 'Palace of Axayacatl', es: 'Palacio de Axayácatl' },
		description: {
			en: 'The Old Houses of Axayacatl, where Cortés was lodged in November 1519, whitewashed and made ready for guests. Palace floors and carved stones have been found under the Monte de Piedad; the walls standing there are colonial. The plan and heights are estimated.',
			es: 'Las Casas Viejas de Axayácatl, donde se alojó Cortés en noviembre de 1519, encaladas y listas para recibir huéspedes. Bajo el Monte de Piedad se hallaron pisos y piedras labradas del palacio; los muros en pie ahí son coloniales. La planta y las alturas son estimadas.',
		},
		evidence: 'documented',
		sources: ['palace', 'diazVirtual', 'axayacatlFind'],
		x: -346,
		z: 84,
		w: 140,
		d: 118,
		h: 13,
	},
	{
		id: 'totocalli',
		name: { en: 'Totocalli', es: 'Totocalli' },
		description: {
			en: 'Moctezuma’s house of birds and beasts, near today’s Torre Latinoamericana: ten ponds of salt and fresh water, galleries, caged birds of prey and big cats. Cortés and Díaz describe it; the layout and size here are estimated.',
			es: 'La casa de aves y fieras de Moctezuma, cerca de la actual Torre Latinoamericana: diez estanques de agua salada y dulce, corredores, rapaces y felinos enjaulados. La describen Cortés y Díaz; la traza y el tamaño son estimados.',
		},
		evidence: 'documented',
		sources: ['totocalli', 'captivity', 'cortes'],
		x: -876,
		z: 244,
		w: 150,
		d: 130,
		h: 9.5,
	},
	{
		id: 'tlatelolco-temple',
		name: {
			en: 'Templo Mayor of Tlatelolco',
			es: 'Templo Mayor de Tlatelolco',
		},
		description: {
			en: 'Twin temple of Tlatelolco, facing west, beside today’s church of Santiago. Bernal Díaz counted 114 steps in 1519 and saw the lake basin from the top. Earlier stages are excavated; the last one is lost, so its size, height and decoration are estimates.',
			es: 'Templo doble de Tlatelolco, mirando al poniente, junto a la actual iglesia de Santiago. Bernal Díaz contó 114 gradas en 1519 y desde arriba vio la cuenca. Se han excavado etapas anteriores; la última se perdió, así que su tamaño, altura y adornos son estimados.',
		},
		evidence: 'excavated',
		sources: ['jimenez', 'diaz', 'mendozaTlatelolco'],
		x: -812,
		z: -1712,
		w: 74,
		d: 68,
		h: 44,
		major: true,
	},
	{
		id: 'market',
		name: { en: 'Market of Tlatelolco', es: 'Mercado de Tlatelolco' },
		description: {
			en: 'The great market of Tlatelolco: arcades round a square with a street for each kind of goods, judges and a central platform. Cortés judged it twice Salamanca’s square, with 60,000 people a day. Its exact site, size and street layout are debated or estimated.',
			es: 'El gran mercado de Tlatelolco: portales alrededor de una plaza con una calle para cada mercancía, jueces y un estrado central. Cortés lo juzgó dos veces mayor que la plaza de Salamanca, con 60,000 personas al día. Su sitio, tamaño y calles se discuten o estiman.',
		},
		evidence: 'documented',
		sources: ['city', 'cortes', 'cortesThird'],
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
			en: 'Acachinanco, the fort where the Iztapalapa and Coyoacan causeways met. Cortés described two towers, a wall about 3.3 m high with battlements and two gates; he was received near here on 8 November 1519. Plan, decoration and interior are estimates.',
			es: 'Acachinanco, el fuerte donde se unían las calzadas de Iztapalapa y Coyoacán. Cortés describió dos torres, un muro almenado de unos 3.3 m y dos puertas; cerca de aquí lo recibieron el 8 de noviembre de 1519. La planta, la decoración y el interior son estimados.',
		},
		evidence: 'documented',
		sources: ['causeway', 'cortes'],
		x: -68,
		z: 4590,
		w: 40,
		d: 40,
		h: 12,
		major: true,
	},
	{
		id: 'teotlalpan',
		name: { en: 'Teotlalpan', es: 'Teotlalpan' },
		description: {
			en: 'The Teotlalpan was a walled piece of dry northern country, with crags and cacti, sacred to Mixcoatl, god of the hunt. Spanish-era accounts describe it; its size and exact layout are estimates.',
			es: 'El Teotlalpan era un trozo amurallado del árido norte, con peñascos y cactus, consagrado a Mixcóatl, dios de la caza. Lo describen fuentes de la época colonial; su tamaño y disposición son estimados.',
		},
		evidence: 'documented',
		sources: ['mazzetto', 'sahagun'],
		x: -60,
		z: -145,
		w: 44,
		d: 30,
		h: 7,
	},
	{
		id: 'yopico',
		name: { en: 'Yopico', es: 'Yopico' },
		description: {
			en: 'Temple of Xipe Totec, with a small man-made cave and the round temalacatl stone used at his spring festival. Sources name these; no find fixes the site, so its place in the precinct is conjectural, and size, shape and layout are estimates.',
			es: 'Templo de Xipe Tótec, con una pequeña cueva artificial y el temalácatl redondo de su fiesta de primavera. Las fuentes los nombran; ningún hallazgo fija el sitio, así que su lugar en el recinto es conjetural, y tamaño, forma y disposición son estimados.',
		},
		evidence: 'documented',
		sources: ['yopicoStudy', 'sahagun'],
		x: -190,
		z: 104,
		w: 44,
		d: 34,
		h: 14,
	},
	{
		id: 'coacalco',
		name: { en: 'Coacalco', es: 'Coacalco' },
		description: {
			en: 'The house where the Mexica kept the images of gods taken from conquered towns, held behind bars like captives. Chroniclers describe its purpose; its shape, size and decoration here are estimates.',
			es: 'La casa donde los mexicas guardaban las imágenes de los dioses de pueblos conquistados, tras rejas como cautivos. Las crónicas describen su función; su forma, tamaño y decoración son estimaciones.',
		},
		evidence: 'documented',
		sources: ['sahagun'],
		x: 74,
		z: -135,
		w: 36,
		d: 34,
		h: 12,
	},
	{
		id: 'tlacochcalco',
		name: { en: 'Tlacochcalco', es: 'Tlacochcalco' },
		description: {
			en: 'One of the "houses of darts", arsenals that guarded the entrances to the sacred precinct. Spanish witnesses saw them full of weapons. Its size and appearance here are estimates.',
			es: 'Una de las "casas de dardos", arsenales que custodiaban las entradas del recinto sagrado. Los españoles las vieron llenas de armas. Su tamaño y aspecto aquí son estimados.',
		},
		evidence: 'documented',
		sources: ['torquemadaBuildings', 'cortes'],
		x: -226,
		z: -125,
		w: 26,
		d: 40,
		h: 8,
	},
	{
		id: 'tozpalatl',
		name: { en: 'Tozpalatl spring', es: 'Manantial Tozpálatl' },
		description: {
			en: 'A sacred spring in the temple precinct, where priests drew water and people drank at certain feasts. The sources record its existence; the basin, altar and willows shown here are an informed estimate.',
			es: 'Manantial sagrado del recinto, donde los sacerdotes tomaban agua y la gente bebía en ciertas fiestas. Las fuentes registran su existencia; el estanque, el altar y los ahuejotes son una estimación informada.',
		},
		evidence: 'documented',
		sources: ['sahagun'],
		x: 76,
		z: 45,
		w: 22,
		d: 18,
		h: 4,
	},
	{
		id: 'serpent-temple',
		name: { en: 'Serpent-mouthed temple', es: 'Templo de fauces de serpiente' },
		description: {
			en: 'A small temple whose door was a fanged serpent mouth, described by Bernal Díaz, with water jars and firewood inside its precinct. Probably sacred to Quetzalcoatl, god of wind. Its shape and size are estimated.',
			es: 'Pequeño templo cuya puerta era una boca de serpiente con colmillos, descrito por Bernal Díaz, con cántaros de agua y leña en su recinto. Probablemente dedicado a Quetzalcóatl, dios del viento. Su forma y tamaño son estimados.',
		},
		evidence: 'documented',
		sources: ['diazVirtual', 'malinalco'],
		x: -900,
		z: -1800,
		w: 30,
		d: 26,
		h: 11,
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
			[19.42242, -99.13358],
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
