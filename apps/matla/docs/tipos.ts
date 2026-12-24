export type Columna = { cab: string[]; filas: string[][]; w?: number[] }
export type Barra = [etiqueta: string, valor: number, texto?: string]
export type Visual =
	| ({ k: 'tabla' } & Columna)
	| { k: 'barras'; titulo: string; filas: Barra[]; dec?: number }
	| {
			k: 'pares'
			grupos: { n: string; hoy: number; matla: number; dec?: number }[]
	  }
	| { k: 'curva' }
	| { k: 'sens' }
	| { k: 'rangos' }
	| { k: 'gantt'; tareas: [string, number, number, string?][] }
	| { k: 'img'; src: string; alt: string; pie?: string }
	| { k: 'svg'; svg: string; alt: string }
	| { k: 'lineas' }
	| { k: 'fuentes' }
/** Una lámina es una diapositiva y también un apartado del PDF. `d` va impreso en el PDF y como notas en el PowerPoint. */
export type Lamina = {
	t: string
	frase?: string
	d: string[]
	cifras?: [valor: string, texto: string][]
	puntos?: [titulo: string, texto: string][]
	orden?: true
	vis?: Visual
	pie?: string
	f?: Fuente[]
}
export type Seccion = { t: string; r: string; l: Lamina[] }
export type Documento = {
	archivo: string
	publico: string
	titulo: string
	bajada: string
	s: Seccion[]
}

export const FUENTES = {
	censo: [
		'Censo de Población y Vivienda 2020, INEGI',
		'https://www.inegi.org.mx/programas/ccpv/2020/',
		'Población, a dónde viaja la gente, en qué y cuánto tarda',
	],
	denue: [
		'DENUE, INEGI',
		'https://www.inegi.org.mx/app/mapa/denue/',
		'Empleos, escuelas y comercios',
	],
	gtfs: [
		'Derroteros de la Secretaría de Movilidad',
		'https://datos.movimex.gob.mx/gtfs/toluca.gtfs.zip',
		'622 recorridos de 31 empresas, octubre de 2025',
	],
	osm: [
		'OpenStreetMap',
		'https://www.openstreetmap.org/copyright',
		'Calles, sentidos, puentes y nombres. © colaboradores',
	],
	norma: [
		'NOM-004-SEDATU-2023',
		'https://www.dof.gob.mx/nota_detalle.php?codigo=5723137',
		'Distancia y medidas de paradas',
	],
	imco: [
		'IMCO, Costo del tráfico 2026',
		'https://imco.org.mx/costo-del-trafico-2026/',
		'Horas y pesos perdidos en el tráfico',
	],
	pm: [
		'AD Noticias, aire en Toluca',
		'https://adnoticias.mx/dias-de-aire-contamiado-en-toluca/',
		'Días con PM2.5 fuera de norma, enero a abril de 2026',
	],
	ensu: [
		'ENSU, INEGI',
		'https://www.inegi.org.mx/programas/ensu/',
		'Percepción de inseguridad en el transporte, dato nacional, junio de 2026',
	],
	tren: [
		'El Valle, usuarios de El Insurgente',
		'https://elvalle.com.mx/2026/11/17/enfrentan-usuarios-de-el-insurgente-15-dias-sin-escaleras-electricas/',
		'Pasajeros por día y acumulados, dato de la SICT',
	],
	trentar: [
		'Crónica, tarifas y mantenimiento del tren',
		'https://www.cronica.com.mx/metropoli/2026/12/14/tren-interurbano-mexico-toluca-reporte-sobre-mantenimiento-en-la-via/',
		'Tarifas de El Insurgente, diciembre de 2026',
	],
	trenhor: [
		'Maya Comunicación, horario del tren',
		'https://mayacomunicacion.com.mx/horario-tren-el-insurgente-diciembre/',
		'Horario de El Insurgente, diciembre de 2026',
	],
	estac: [
		'Milenio, estacionamientos del tren',
		'https://www.milenio.com/policia/tren-interurbano-sube-tarifa-estacionamiento-cuanto-costara',
		'Tarifa y ocupación de los estacionamientos',
	],
	alim: [
		'El Heraldo, rutas alimentadoras',
		'https://estadodemexico.heraldodemexico.com.mx/municipios/2026/2/15/obras-del-mexibus-en-valle-de-toluca-arrancan-hasta-el-2027-confirma-semov-9069.html',
		'Estado del plan de alimentadoras al tren',
	],
	l6: [
		'Infobae, Línea 6 del Mexibús',
		'https://www.infobae.com/mexico/2026/09/20/obras-de-la-linea-6-del-mexibus-en-toluca-empezaran-en-2027-asi-sera-la-ruta-que-conectara-zinacantepec-con-lerma/',
		'Costo y trazo, septiembre de 2026',
	],
	l6b: [
		'El Heraldo, nuevas líneas de Mexibús',
		'https://estadodemexico.heraldodemexico.com.mx/municipios/2026/12/15/semov-edomex-anuncia-3-nuevas-lineas-de-mexibus-para-2027-rutas-13876.html',
		'Calendario de obra, diciembre de 2026',
	],
	elec: [
		'Factor de emisión eléctrico 2024',
		'https://www.gob.mx/cms/uploads/attachment/file/981194/aviso_fesen_2024.pdf',
		'0.444 toneladas de CO₂ por MWh',
	],
	ley: [
		'Ley General de Movilidad y Seguridad Vial',
		'https://www.diputados.gob.mx/LeyesBiblio/pdf/LGMSV.pdf',
		'Marco nacional de movilidad',
	],
	cpeum: [
		'Constitución, artículos 8 y 115',
		'https://www.diputados.gob.mx/LeyesBiblio/pdf/CPEUM.pdf',
		'Derecho de petición y facultades de los municipios',
	],
	edomex: [
		'Ley de Movilidad del Estado de México',
		'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/ley/vig/leyvig222.pdf',
		'Artículos 79 a 81, canje y sustitución de concesiones',
	],
	flota: [
		'Diario Portal, transportistas del Valle',
		'https://diarioportal.com/economia-y-trabajo/tarifazo-o-paro-de-transporte-publico-amagan-al-gem-y-a-usuarios',
		'2,400 unidades de 31 empresas, dato de los operadores, 2025',
	],
	pdm: [
		'Plan de Desarrollo Municipal de Toluca 2025-2027',
		'https://copladem.edomex.gob.mx/sites/copladem.edomex.gob.mx/files/files/pdf/Planes%20y%20programas/Mpales-2025-2027/PDM_2025-2027_TOLUCA.pdf#page=202',
		'4,000 autobuses y 317 rutas en el municipio',
	],
	cmm: [
		'Centro Mario Molina, movilidad en el Valle de Toluca',
		'https://centromariomolina.org/wp-content/uploads/2015/01/13.-EstudioSistema-IntegralMovilidad-Sustentable-Valle-de-Toluca.pdf',
		'Estudio de 2014 con 2,108 encuestas',
	],
	sitio: [
		'Matla, sitio del proyecto',
		'https://transportedetoluca.cesargdm.com',
		'Simulador, laboratorio, supuestos y datos',
	],
} as const satisfies Record<string, readonly [string, string, string]>
export type Fuente = keyof typeof FUENTES
