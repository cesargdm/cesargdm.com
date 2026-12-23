import type { Evidence } from './data'
import type { Locale } from './locale'
import type { BuildingKind, District } from './world'

type Copy = {
	title: string
	description: string
	explore: string
	leave: string
	loading: string
	error: string
	lost: string
	noscript: string
	canvas: string
	help: string
	touch: string
	rain: string
	hour: string
	places: string
	close: string
	/** Names for the opening viewpoints. */
	city: string
	street: string
	lake: string
	sources: string
	evidence: Record<Evidence, string>
	kinds: Record<Exclude<BuildingKind, 'landmark'>, string>
	districts: Record<District, string>
	generated: string
	imagined: string
	about: string
	method: string[]
	credits: string
}

export const TENOCHTITLAN_COPY: Record<Locale, Copy> = {
	en: {
		title: 'Tenochtitlan',
		description:
			'A city-building game about the Mexica capital, from a muddy island in 1325 to the great city of 1519, at true scale and on its real coordinates.',
		explore: 'Explore the city',
		leave: 'Exit',
		loading: 'Building the city…',
		error: 'The 3D view could not start. The places are listed below.',
		lost: 'The 3D view stopped. Reload the page to see it again.',
		noscript: 'The 3D view needs JavaScript. The places are listed below.',
		canvas: '3D view of Tenochtitlan',
		help: 'Drag to move · right-drag to turn · scroll to zoom · WASD, Q/E, R/F',
		touch: 'Drag to move · pinch to zoom · two fingers to turn · tap a person',
		rain: 'Rain',
		hour: 'Time of day',
		places: 'Go to',
		close: 'Close',
		city: 'City',
		street: 'Street level',
		lake: 'Lake and volcanoes',
		sources: 'Sources',
		evidence: {
			excavated: 'Excavated',
			documented: 'Documented',
			conjectural: 'Conjectural',
		},
		kinds: {
			hut: 'Thatched house',
			house: 'House',
			compound: 'House compound',
			noble: 'Noble house',
			temple: 'Neighbourhood temple',
			farm: 'Chinampa farm',
			fishery: 'Fishers’ landing',
			saltworks: 'Salt works',
			magueyes: 'Maguey field',
			granary: 'Granary',
			woodyard: 'Timber landing',
			stoneyard: 'Stone yard',
			weaver: 'Weavers’ house',
			potter: 'Potters’ house',
			armoury: 'Armoury',
			amantla: 'Featherworkers’ house',
			pochteca: 'Merchants’ house',
			tianquiztli: 'Ward market',
			fountain: 'Water basin',
			temazcal: 'Steam bath',
			telpochcalli: 'Youths’ house',
			cuicacalli: 'House of song',
			teccalli: 'Court house',
			shipyard: 'Canoe yard',
			garden: 'Flower garden',
			watchtower: 'Watchtower',
			ahuehuete: 'Ahuehuete tree',
			brazier: 'Ceremonial brazier',
			statue: 'Stone sculpture',
		},
		districts: {
			cuepopan: 'Cuepopan',
			atzacoalco: 'Atzacoalco',
			moyotlan: 'Moyotlan',
			teopan: 'Teopan',
			tlatelolco: 'Tlatelolco',
			mainland: 'Lake shore',
		},
		generated: 'Placed by a rule, not a find.',
		imagined:
			'An invented person, drawn from typical lives, with a name from Nahua censuses.',
		about: 'The real city behind the game',
		method: [
			'Relief, distances and orientation are real. The city’s grid is turned 7.5° from north, as the streets of the Centro Histórico still are, and the sun follows its path of 8 November 1519.',
			'The island’s edge follows Jiménez Martínez (2020), who gives it 9.4 km²; other estimates reach 13.6 km². The lake shore is traced through its documented towns.',
			'Main streets, causeways and large canals follow known lines. The blocks, houses, chinampas and small temples between them are generated from reported sizes and densities. No survey of them survives.',
		],
		credits:
			'Streets © OpenStreetMap contributors (ODbL). Relief: Mapzen Terrain Tiles (SRTM, INEGI and others).',
	},
	es: {
		title: 'Tenochtitlan',
		description:
			'Un juego de construir la capital mexica, del islote lodoso de 1325 a la gran ciudad de 1519, a escala real y en sus coordenadas.',
		explore: 'Explorar la ciudad',
		leave: 'Salir',
		loading: 'Construyendo la ciudad…',
		error: 'No se pudo iniciar la vista 3D. Los lugares están listados abajo.',
		lost: 'La vista 3D se detuvo. Recarga la página para verla de nuevo.',
		noscript:
			'La vista 3D necesita JavaScript. Los lugares están listados abajo.',
		canvas: 'Vista 3D de Tenochtitlan',
		help: 'Arrastra para mover · clic derecho para girar · rueda para acercar · WASD, Q/E, R/F',
		touch:
			'Arrastra para mover · pellizca para acercar · dos dedos para girar · toca a una persona',
		rain: 'Lluvia',
		hour: 'Hora del día',
		places: 'Ir a',
		close: 'Cerrar',
		city: 'Ciudad',
		street: 'A pie de calle',
		lake: 'Lago y volcanes',
		sources: 'Fuentes',
		evidence: {
			excavated: 'Excavado',
			documented: 'Documentado',
			conjectural: 'Conjetural',
		},
		kinds: {
			hut: 'Casa de techo de paja',
			house: 'Casa',
			compound: 'Conjunto de casas',
			noble: 'Casa noble',
			temple: 'Templo de barrio',
			farm: 'Casa de chinamperos',
			fishery: 'Embarcadero de pescadores',
			saltworks: 'Salinas',
			magueyes: 'Magueyal',
			granary: 'Granero',
			woodyard: 'Embarcadero de madera',
			stoneyard: 'Patio de cantería',
			weaver: 'Casa de tejedoras',
			potter: 'Casa de alfareros',
			armoury: 'Armería',
			amantla: 'Casa de amantecas',
			pochteca: 'Casa de pochtecas',
			tianquiztli: 'Mercado de barrio',
			fountain: 'Fuente',
			temazcal: 'Temazcal',
			telpochcalli: 'Casa de jóvenes',
			cuicacalli: 'Casa del canto',
			teccalli: 'Tribunal',
			shipyard: 'Taller de canoas',
			garden: 'Jardín de flores',
			watchtower: 'Atalaya',
			ahuehuete: 'Ahuehuete',
			brazier: 'Brasero ceremonial',
			statue: 'Escultura de piedra',
		},
		districts: {
			cuepopan: 'Cuepopan',
			atzacoalco: 'Atzacoalco',
			moyotlan: 'Moyotlan',
			teopan: 'Teopan',
			tlatelolco: 'Tlatelolco',
			mainland: 'Ribera',
		},
		generated: 'Colocado por una regla, no por un hallazgo.',
		imagined:
			'Una persona inventada a partir de vidas típicas, con nombre de los censos nahuas.',
		about: 'La ciudad real detrás del juego',
		method: [
			'El relieve, las distancias y la orientación son reales. La traza está girada 7.5° respecto al norte, como siguen las calles del Centro Histórico, y el sol sigue su recorrido del 8 de noviembre de 1519.',
			'El borde de la isla sigue a Jiménez Martínez (2020), que le da 9.4 km²; otras estimaciones llegan a 13.6 km². La orilla del lago se trazó por sus pueblos documentados.',
			'Las calles principales, las calzadas y los canales grandes siguen líneas conocidas. Las manzanas, casas, chinampas y templos pequeños se generan con tamaños y densidades reportados. No sobrevive ningún plano de ellos.',
		],
		credits:
			'Calles © colaboradores de OpenStreetMap (ODbL). Relieve: Mapzen Terrain Tiles (SRTM, INEGI y otros).',
	},
}
