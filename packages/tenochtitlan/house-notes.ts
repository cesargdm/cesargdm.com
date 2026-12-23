import type { Locale } from './locale'
import type { BuildingKind } from './world'

export const HOUSE_NOTES: Record<
	Exclude<BuildingKind, 'landmark'>,
	Record<Locale, string>
> = {
	hut: {
		en: 'A xacalli, the home of the poorest families and the chinampa edge: one room of cane or mud-daubed wattle under thatch, with a yard for cooking and work. Sizes and fittings are estimated.',
		es: 'Un xacalli, casa de las familias más pobres y de la orilla chinampera: un cuarto de cañas o bajareque bajo techo de paja, con patio para cocinar y trabajar. Las medidas y enseres son estimados.',
	},
	house: {
		en: "A commoner family's home: small flat-roofed adobe rooms round a walled yard for cooking, weaving and storage. House sizes and walls are known from excavations; roofs, furnishings and exact layout are estimated.",
		es: 'Casa de una familia macehual: cuartos pequeños de adobe y techo plano junto a un patio cercado para cocinar, tejer y guardar. Tamaños y muros se conocen por excavaciones; techos, enseres y distribución son estimados.',
	},
	compound: {
		en: "A family house site: one-room homes round an open patio, behind a blank street wall with one entrance. Plan follows Edward Calnek's study of 16th-century records; heights, fittings and exact layout are estimated.",
		es: 'Solar de una familia extensa: casas de un cuarto en torno a un patio, tras un muro a la calle con una sola entrada. La traza sigue el estudio de Edward Calnek sobre documentos del siglo XVI; alturas, enseres y distribución son estimados.',
	},
	noble: {
		en: "A lord's house: rooms around a court on a stone platform, a columned hall where the lord received people, painted discs over the doors and flower gardens. Its plan follows written and painted sources; sizes are estimated.",
		es: 'Casa de un señor: cuartos en torno a un patio sobre una plataforma de piedra, un pórtico donde atendía a la gente, discos pintados sobre las puertas y jardines. La planta sigue fuentes escritas y pintadas; las medidas son estimadas.',
	},
	temple: {
		en: "A ward temple: a small stepped pyramid with its shrine, braziers, priests' room and court, honouring the neighbourhood's patron god. Its size and decoration are estimated from larger temples, small surviving ones and pictures.",
		es: 'Templo de barrio: una pequeña pirámide escalonada con santuario, braseros, cuarto de sacerdotes y patio, dedicada al dios patrono. Sus medidas y adornos se estiman a partir de templos mayores, pequeños templos conservados e imágenes.',
	},
	farm: {
		en: 'A chinampa farming household: adobe house, maize bin or crib, seedbed of lake mud cut into small squares, drying harvest and canoe. The layout is a reconstruction from codex drawings, later chinampa practice and excavated houses elsewhere.',
		es: 'Casa de chinamperos: vivienda de adobe, cuexcomate o troje, almácigo de lodo del lago cortado en chapines, cosecha secándose y canoa. La disposición se reconstruye a partir de códices, la práctica chinampera posterior y casas excavadas en otros sitios.',
	},
	fishery: {
		en: 'A lakeside landing where families fished, netted ducks and gathered food from the water: dugout canoes, nets, drying fish and cakes of tecuitlatl, an edible blue-green scum. The layout is estimated.',
		es: 'Embarcadero donde familias pescaban, atrapaban patos con redes y recogían alimento del lago: canoas monóxilas, redes, pescado secándose y panes de tecuitlatl, un alga verde azulada comestible. La disposición es estimada.',
	},
	saltworks: {
		en: 'A lakeshore salt yard. Salty soil was rinsed in earthen filters, the brine boiled in pots and the salt moulded into loaves. The layout is estimated from later traditional saltmakers.',
		es: 'Patio salinero a la orilla del lago. La tierra salitrosa se lixiviaba en filtros de barro, la salmuera se hervía en ollas y la sal se moldeaba en panes. La disposición se estima a partir de salineros tradicionales posteriores.',
	},
	magueyes: {
		en: 'Maguey grown for its fibre and sap. Commoners wore ixtle cloth, and the sap was fermented into octli. Durán reports a law that kept cotton for lords, but cotton spinning tools turn up in commoners’ houses too. The leaf was scraped on a slanted plank and the fibre hung to dry. The layout is estimated from later practice.',
		es: 'Magueyes cultivados por su fibra y su savia. La gente común vestía de ixtle, y del aguamiel se hacía octli. Durán habla de una ley que reservaba el algodón a los señores, pero en casas macehuales también aparecen malacates para hilarlo. La penca se raspaba sobre un madero inclinado y la fibra se tendía a secar. La disposición se estima a partir de prácticas posteriores.',
	},
	granary: {
		en: "A state storehouse, or petlacalco, where a steward kept count of maize, beans and tribute goods. The idea is recorded in sixteenth-century sources; this building's plan, bins and size are estimates.",
		es: 'Un almacén del Estado, o petlacalco, donde un mayordomo llevaba la cuenta del maíz, frijol y tributos. Las fuentes del siglo XVI lo mencionan; la planta, las trojes y las medidas son estimadas.',
	},
	woodyard: {
		en: "A timber yard by a canal, where trunks arrived by canoe or on porters' backs and carpenters worked them with stone and copper tools. No yard of this kind has been excavated; its layout is estimated.",
		es: 'Un patio maderero junto a un canal: los troncos llegaban en canoa o a cuestas y los carpinteros los labraban con herramientas de piedra y cobre. No se ha excavado ninguno; su disposición es estimada.',
	},
	stoneyard: {
		en: "A stonemasons' yard: tezontle and basalt landed by canoe, dressed with stone tools and moved with ropes and, probably, rollers. The layout is a reconstruction; no such workshop is known from excavation here.",
		es: 'Patio de canteros: tezontle y basalto llegados en canoa, labrados con herramientas de piedra y movidos con cuerdas y, probablemente, rodillos. La disposición es una reconstrucción; no se conoce un taller así excavado.',
	},
	weaver: {
		en: "A household where women spin cotton, weave on backstrap looms and dye thread with cochineal and indigo. Looms and dyes are known from codices; the courtyard's layout is estimated.",
		es: 'Una casa donde las mujeres hilan algodón, tejen en telar de cintura y tiñen con grana cochinilla y añil. Telares y tintes se conocen por códices; la disposición del patio es estimada.',
	},
	potter: {
		en: "A potters' household yard. Vessels were built by hand and in moulds, without a wheel, then dried and fired. The layout is estimated; the small kiln is a conjecture, as open firing was probably usual.",
		es: 'Patio de una familia alfarera. Las vasijas se hacían a mano y con moldes, sin torno, se secaban y se cocían. La distribución es estimada; el horno pequeño es hipotético, pues probablemente se quemaba a cielo abierto.',
	},
	armoury: {
		en: "A ward arms house and workshop: spears, obsidian-edged clubs, darts, feathered shields and cotton armour. Spanish accounts describe Mexica armouries; this building's size and layout are estimated.",
		es: 'Casa de armas y taller de barrio: lanzas, macuahuitl, dardos, rodelas emplumadas y armaduras de algodón. Las crónicas describen armerías mexicas; el tamaño y la distribución de este edificio son estimados.',
	},
	amantla: {
		en: "A workshop house of the amanteca, who made feather shields, headdresses and standards for lords and gods, beside stone and gold workers. The crafts are documented; this building's plan is an estimate.",
		es: 'Casa taller de amantecas, que hacían rodelas, tocados e insignias de plumas para señores y dioses, junto a lapidarios y orfebres. Los oficios están documentados; la planta es una estimación.',
	},
	pochteca: {
		en: "A long-distance merchant's house. Plain high walls hid cloth, cacao and feathers, stored round a courtyard. The paper-dressed staffs honour Yacatecuhtli, the merchants' god. The plan and sizes are estimated.",
		es: 'Casa de un pochteca. Muros altos y sin adornos ocultaban mantas, cacao y plumas guardados en torno a un patio. Los báculos vestidos de papel honran a Yacatecuhtli, dios de los mercaderes. Planta y medidas estimadas.',
	},
	tianquiztli: {
		en: 'A ward market: sellers on reed mats around a small round altar where offerings of their goods were left, as Durán describes. Its size and layout are estimated.',
		es: 'Mercado de barrio: vendedores sobre petates alrededor de un pequeño altar redondo donde dejaban ofrendas de sus productos, según Durán. Su tamaño y trazo son estimados.',
	},
	fountain: {
		en: "A neighbourhood water point: a well or spring at first, and later water from the Chapultepec aqueduct. People filled jars here and carriers loaded canoes to sell water. The aqueduct is recorded; the basin's shape and size are estimated.",
		es: 'Toma de agua del barrio: primero un pozo o manantial, y después el agua del acueducto de Chapultepec. Aquí se llenaban cántaros y aguadores cargaban canoas para vender agua. El acueducto está documentado; la forma y tamaño de la pila son estimados.',
	},
	temazcal: {
		en: 'A temazcalli, or steam bath. A fire heats a porous stone wall and water thrown on it makes steam. Healers used it, watched over by the goddess Toci. Form follows codices and excavation; details are estimated.',
		es: 'Un temazcalli o baño de vapor. El fuego calienta un muro de piedra porosa y el agua arrojada produce vapor. Lo usaban curanderas, bajo la diosa Toci. Su forma sigue códices y excavaciones; los detalles son estimados.',
	},
	telpochcalli: {
		en: "The youths' house of a ward, where commoners' sons lived under masters, swept, hauled firewood, honoured Tezcatlipoca and trained with arms. Its plan and size are estimated from other Mexica buildings.",
		es: 'La casa de jóvenes del barrio: los hijos de macehuales vivían con sus maestros, barrían, acarreaban leña, honraban a Tezcatlipoca y practicaban las armas. Su planta y tamaño se estiman a partir de otros edificios mexicas.',
	},
	cuicacalli: {
		en: 'The cuicacalli, house of song: here the youths of each ward learned the dances and songs of the gods, circling the drums in the late afternoon. Chroniclers describe rooms round a great patio; its size is estimated.',
		es: 'El cuicacalli, casa del canto: aquí los jóvenes de cada barrio aprendían los bailes y cantos de los dioses, girando al atardecer alrededor de los tambores. Las crónicas describen aposentos en torno a un gran patio; el tamaño es estimado.',
	},
	teccalli: {
		en: "The teccalli, a court where judges heard commoners' disputes, studying painted records while the parties knelt on mats. Based on Sahagún and the Codex Mendoza; the building's plan and size are estimated.",
		es: 'El teccalli, tribunal donde los jueces oían los pleitos de la gente común y revisaban pinturas mientras las partes se arrodillaban en petates. Basado en Sahagún y el Códice Mendoza; la traza y el tamaño son estimados.',
	},
	shipyard: {
		en: 'A canoe yard by the water. Workers hollowed single trunks with fire and adzes into flat-bottomed dugouts, then slid them into the canal. The layout and the armoured war canoe are estimates.',
		es: 'Astillero junto al agua. Los artesanos ahuecaban troncos con fuego y azuelas para hacer canoas monóxilas de fondo plano y las echaban al canal. La disposición y la canoa de guerra blindada son estimadas.',
	},
	garden: {
		en: 'A xochitla, a walled flower garden of a noble household, with marigolds, dahlias, a plumeria and a small pool. Such gardens are recorded in the chronicles; this small layout is our estimate.',
		es: 'Una xochitla, jardín cercado de una casa noble, con cempasúchil, dalias, cacaloxóchitl y un pequeño estanque. Las crónicas registran estos jardines; esta disposición pequeña es una estimación nuestra.',
	},
	watchtower: {
		en: 'A ward watch platform: from here guards could keep an eye on streets and canals, keep a fire at night and sound a conch. Its form is an estimate; night vigils and causeway forts are recorded.',
		es: 'Plataforma de vigilancia de barrio: desde aquí se cuidarían calles y canales, se mantendría fuego de noche y se tocaría el caracol. Su forma es estimada; hay registro de velas nocturnas y fuertes en calzadas.',
	},
	ahuehuete: {
		en: 'The Montezuma cypress, "old one of the water". Nezahualcoyotl planted groves of them at Chapultepec and Texcotzinco, and rulers were likened to the shade they give.',
		es: 'El ahuehuete, «viejo del agua». Nezahualcóyotl plantó arboledas en Chapultepec y Texcotzinco, y a los gobernantes se les comparaba con la sombra que da.',
	},
	brazier: {
		en: 'A great clay brazier on a plastered base. Fires burned all night before the temples; braziers like this were found beside the stairs of the Templo Mayor. The base is an estimate.',
		es: 'Gran brasero de barro sobre una base estucada. Los fuegos ardían toda la noche ante los templos; junto a las escaleras del Templo Mayor se hallaron braseros así. La base es una estimación.',
	},
	statue: {
		en: 'Painted stone: a coiled rattlesnake or a standard-bearer who held a banner of paper. Both are known from many Mexica carvings; the plinth in a ward square is our estimate.',
		es: 'Piedra pintada: una cascabel enroscada o un portaestandarte que sostenía una bandera de papel. Ambos se conocen por muchas tallas mexicas; el pedestal en una plaza de barrio es una estimación nuestra.',
	},
}
