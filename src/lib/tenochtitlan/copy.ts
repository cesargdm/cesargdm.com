import type { Locale } from '@/lib/i18n'

import type { Evidence } from './data'
import type { BuildingKind, District } from './world'

type Copy = {
	title: string
	description: string
	loading: string
	error: string
	noscript: string
	canvas: string
	help: string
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
	about: string
	method: string[]
	credits: string
}

export const TENOCHTITLAN_COPY: Record<Locale, Copy> = {
	en: {
		title: 'Tenochtitlan in 3D',
		description:
			'The Mexica capital in November 1519, at true scale and on its real coordinates: temples, canals, chinampas and causeways on Lake Texcoco.',
		loading: 'Building the city…',
		error: 'The 3D view could not start. The places are listed below.',
		noscript: 'The 3D view needs JavaScript. The places are listed below.',
		canvas: '3D view of Tenochtitlan',
		help: 'Drag to move · right-drag to turn · scroll to zoom · WASD, Q/E, R/F',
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
		about: 'What is known and what is guessed',
		method: [
			'Relief, distances and orientation are real. The city’s grid is turned 7.5° from north, as the streets of the Centro Histórico still are, and the sun follows its path of 8 November 1519.',
			'The island’s edge follows Jiménez Martínez (2020), who gives it 9.4 km²; other estimates reach 13.6 km². The lake shore is traced through its documented towns.',
			'Main streets, causeways and large canals follow known lines. The blocks, houses, chinampas and small temples between them are generated from reported sizes and densities. No survey of them survives.',
		],
		credits:
			'Streets © OpenStreetMap contributors (ODbL). Relief: Mapzen Terrain Tiles (SRTM, INEGI and others).',
	},
	es: {
		title: 'Tenochtitlan en 3D',
		description:
			'La capital mexica en noviembre de 1519, a escala real y en sus coordenadas: templos, canales, chinampas y calzadas sobre el lago de Texcoco.',
		loading: 'Construyendo la ciudad…',
		error: 'No se pudo iniciar la vista 3D. Los lugares están listados abajo.',
		noscript:
			'La vista 3D necesita JavaScript. Los lugares están listados abajo.',
		canvas: 'Vista 3D de Tenochtitlan',
		help: 'Arrastra para mover · clic derecho para girar · rueda para acercar · WASD, Q/E, R/F',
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
			hut: 'Casa de techo de palma',
			house: 'Casa',
			compound: 'Conjunto de casas',
			noble: 'Casa noble',
			temple: 'Templo de barrio',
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
		about: 'Qué se sabe y qué se supone',
		method: [
			'El relieve, las distancias y la orientación son reales. La traza está girada 7.5° respecto al norte, como siguen las calles del Centro Histórico, y el sol sigue su recorrido del 8 de noviembre de 1519.',
			'El borde de la isla sigue a Jiménez Martínez (2020), que le da 9.4 km²; otras estimaciones llegan a 13.6 km². La orilla del lago se trazó por sus pueblos documentados.',
			'Las calles principales, las calzadas y los canales grandes siguen líneas conocidas. Las manzanas, casas, chinampas y templos pequeños se generan con tamaños y densidades reportados. No sobrevive ningún plano de ellos.',
		],
		credits:
			'Calles © colaboradores de OpenStreetMap (ODbL). Relieve: Mapzen Terrain Tiles (SRTM, INEGI y otros).',
	},
}
