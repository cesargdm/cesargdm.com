import type { Map as Mapa, StyleSpecification } from 'maplibre-gl'

type P = [capa: string, prop: string, dia: string, noche: string]
const PALETA: P[] = [
	['fondo', 'background-color', '#E9EEF1', '#0B1322'],
	['parque', 'fill-color', '#D3E8D2', '#0F231F'],
	['industria', 'fill-color', '#DFE1EA', '#141D31'],
	['campus', 'fill-color', '#E1E6F2', '#131F35'],
	['agua', 'fill-color', '#B4D6EC', '#0A2A46'],
	['rio', 'line-color', '#B4D6EC', '#0E3556'],
	['senda', 'line-color', '#D7DEE3', '#17233A'],
	['calle', 'line-color', '#FFFFFF', '#1E2D47'],
	['avenida', 'line-color', '#FFFFFF', '#2A3D5E'],
	['autopista', 'line-color', '#FFFFFF', '#35496D'],
	['municipio', 'line-color', '#8C9BA8', '#465A7C'],
	['edificios', 'fill-extrusion-color', '#D9E0E6', '#1A2740'],
	['calle-n', 'text-color', '#5E6C78', '#7E8FAB'],
	['calle-n', 'text-halo-color', '#FFFFFF', '#0B1322'],
	['lugar', 'text-color', '#22303C', '#D5DEEC'],
	['lugar', 'text-halo-color', '#F3F6F8', '#0B1322'],
]
const px = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
const mezcla = (a: string, b: string, u: number) =>
	`rgb(${px(a)
		.map((v, k) => Math.round(v + (px(b)[k] - v) * u))
		.join(',')})`

/** 0 de día, 1 de noche; amanecer 6:20–6:45 y anochecer 18:35–19:00. */
export const noche = (t: number) => {
	const s = (a: number, b: number) => {
		const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
		return u * u * (3 - 2 * u)
	}
	return 1 - s(380, 405) + s(1115, 1140)
}
let antes = -1
export function ambiente(m: Mapa, u: number) {
	const q = Math.round(u * 24) / 24
	if (q === antes) return
	antes = q
	for (const [c, p, d, n] of PALETA)
		m.setPaintProperty(c, p as never, mezcla(d, n, q) as never)
}

const an = (...s: number[]) =>
	['interpolate', ['exponential', 1.5], ['zoom'], ...s] as unknown as number
export function estilo(): StyleSpecification {
	const b = location.origin
	const calles = (id: string, cs: string[], w: number, minzoom: number) => ({
		id,
		type: 'line' as const,
		source: 'base',
		'source-layer': 'calles',
		minzoom,
		filter: ['in', ['get', 'c'], ['literal', cs]] as never,
		layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const },
		paint: { 'line-color': '#fff', 'line-width': w },
	})
	return {
		version: 8,
		glyphs: `${b}/fuentes/{fontstack}/{range}.pbf`,
		light: { anchor: 'viewport', intensity: 0.25 },
		sources: {
			base: {
				type: 'vector',
				tiles: [`${b}/tiles/{z}/{x}/{y}.pbf`],
				minzoom: 8,
				maxzoom: 14,
				attribution: '© OpenStreetMap',
			},
			edif: {
				type: 'vector',
				tiles: [`${b}/edificios/{z}/{x}/{y}.pbf`],
				minzoom: 13,
				maxzoom: 14,
			},
		},
		layers: [
			{
				id: 'fondo',
				type: 'background',
				paint: { 'background-color': '#E9EEF1' },
			},
			...(['parque', 'industria', 'campus', 'agua'] as const).map((k) => ({
				id: k,
				type: 'fill' as const,
				source: 'base',
				'source-layer': 'poligonos',
				filter: ['==', ['get', 'k'], k] as never,
				paint: { 'fill-color': '#ddd' },
			})),
			{
				id: 'rio',
				type: 'line',
				source: 'base',
				'source-layer': 'poligonos',
				filter: ['==', ['get', 'k'], 'rio'],
				paint: {
					'line-color': '#acd',
					'line-width': an(9, 0.8, 13, 2.5, 18, 14),
				},
			},
			{
				...calles(
					'senda',
					[
						'service',
						'footway',
						'path',
						'track',
						'steps',
						'pedestrian',
						'cycleway',
					],
					an(13, 0.4, 18, 6),
					13.5,
				),
			},
			{
				...calles(
					'calle',
					['residential', 'unclassified', 'living_street', 'road'],
					an(11, 0.25, 13, 0.8, 18, 18),
					11,
				),
			},
			{
				...calles(
					'avenida',
					['primary', 'secondary', 'tertiary'],
					an(9, 0.5, 13, 2.2, 18, 30),
					9,
				),
			},
			{
				...calles(
					'autopista',
					['motorway', 'trunk'],
					an(8, 0.8, 13, 3.4, 18, 40),
					8,
				),
			},
			{
				id: 'municipio',
				type: 'line',
				source: 'base',
				'source-layer': 'municipios',
				paint: {
					'line-color': '#889',
					'line-width': 1,
					'line-opacity': 0.55,
					'line-dasharray': [4, 3],
				},
			},
			{
				id: 'edificios',
				type: 'fill-extrusion',
				source: 'edif',
				'source-layer': 'edificios',
				minzoom: 14,
				paint: {
					'fill-extrusion-color': '#ddd',
					'fill-extrusion-height': ['get', 'h'],
					'fill-extrusion-opacity': 0.85,
				},
			},
			{
				id: 'calle-n',
				type: 'symbol',
				source: 'base',
				'source-layer': 'calles',
				minzoom: 14.5,
				filter: ['has', 'n'],
				layout: {
					'symbol-placement': 'line',
					'text-field': ['get', 'n'],
					'text-font': ['NotoSansRegular'],
					'text-size': 11,
				},
				paint: {
					'text-color': '#667',
					'text-halo-color': '#fff',
					'text-halo-width': 1.4,
				},
			},
			{
				id: 'lugar',
				type: 'symbol',
				source: 'base',
				'source-layer': 'lugares',
				layout: {
					'text-field': ['get', 'n'],
					'text-font': ['NotoSansMedium'],
					'text-size': ['match', ['get', 'p'], 'city', 17, 'town', 13, 11.5],
					'text-padding': 12,
					'symbol-sort-key': [
						'match',
						['get', 'p'],
						'city',
						0,
						'town',
						1,
						'suburb',
						2,
						3,
					],
				},
				paint: {
					'text-color': '#223',
					'text-halo-color': '#fff',
					'text-halo-width': 1.6,
				},
			},
		],
	}
}
