import { readFileSync } from 'node:fs'

import {
	A,
	C,
	CAPEX,
	CHOFERES,
	E,
	H,
	L,
	Lh,
	M,
	OPEX,
	P,
	PILOTO,
	PRIMERA,
	Q,
	R,
	RENDERS,
	S,
	TREN,
	n0,
	n1,
	n2,
	orden,
	pc,
	pc1,
	r2,
	r3,
} from '../cifras'
import { corte, planta } from '../graficas'
import { BUS, type Red, type Veh } from '../src/datos'

import type { Lamina, Seccion } from './tipos'

const lee = (f: string) =>
	JSON.parse(
		readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), 'utf8'),
	)
const red: Red = lee('red')
export const SE = lee('sensibilidad') as Record<
	string,
	Record<'hoy' | 'matla', { min: number }>
>
export const LINEAS = red.lines.map((l) => {
	const e = E.lineas.find((x: { cod: string }) => x.cod === l.code)
	return {
		cod: l.code,
		col: l.color,
		n: l.sector === 'M' ? `${l.name}: ${l.a} – ${l.b}` : (e.n as string),
		veh: l.veh,
		km: (l.km[0] + l.km[1]) / 2,
		cada: l.interv.martes[7],
		asc: l.asc.martes[0],
		flota: e.flota as number,
		troncal: l.sector === 'M',
	}
})
/** Las agrega sim/06_design.py al final; red.json no las distingue. */
const SOCIALES = 15
export const signo = (x: number, f: (v: number) => string) =>
	(x < 0 ? '−' : '+') + f(Math.abs(x))
/** Dinero público al año: operar, autobuses y obra, menos los pasajes. */
export const hueco = (x: { costo_anual: number; ingreso: number }) =>
	x.costo_anual - x.ingreso
export const HOY = 14
export const pesos = (x: number) => '$' + n0(x)
export const cadaMin = (m: number) => `${Math.round(m)} min`
export const anual = (monto: number) =>
	(monto * E.supuestos.tasa) / (1 - (1 + E.supuestos.tasa) ** -E.supuestos.vida)
/** El piloto a distintas demandas, con el mismo servicio. */
export const piloto = (d: number) => {
	const ing = S.piloto.ingreso * d
	return {
		ing,
		sobra: ing - S.piloto.operar,
		cubre: (ing - S.piloto.operar) / anual(S.piloto.buses),
	}
}
export const FALTA =
	anual(S.piloto.buses) - (S.piloto.ingreso - S.piloto.operar)
export const flotaPor = (l: { veh: string; flota: number }[]) =>
	(['A18', 'E12', 'E9'] as Veh[]).map(
		(v) =>
			[
				v,
				l.filter((x) => x.veh === v).reduce((a, x) => a + x.flota, 0),
			] as const,
	)
const PERDIDA =
	1 -
	(S.piloto.asc * M.ascensos) /
		LINEAS.filter((l) => PILOTO.some((x) => x.cod === l.cod)).reduce(
			(a, l) => a + l.asc,
			0,
		)
export const demandaMinima = S.piloto.operar / S.piloto.ingreso
const dia = (d: string) => R.dias[d]
export const pico = { hoy: SE.base.hoy.min, matla: SE.base.matla.min }
export const masMenos = (x: number) => (x < 0 ? 'menos' : 'más')
export const cubreOperar = pc(S.piloto.ingreso / S.piloto.operar)
export const primeraLenta = `En la primera etapa el viaje promedio tardaría ${masMenos(-S.primera.tiempo)} que hoy: unos ${n1(Math.abs(S.primera.tiempo) / E.supuestos.tiempo)} millones de horas ${masMenos(-S.primera.tiempo)} al año. ${S.primera.tiempo < 0 ? 'Todo' : 'Casi todo'} el beneficio viene de las rutas de hoy que dejan de circular.`
const gana = Object.values(R.dias as Record<string, { min_todos: number }>).map(
	(x, i) => R.base_semana[i].min_todos - x.min_todos,
)
const habiles = gana.slice(0, 5)
export const rapidez = `Entre semana el viaje tarda de ${n1(Math.min(...habiles))} a ${n1(Math.max(...habiles))} minutos menos que hoy. El sábado y el domingo tarda más. Y si hoy los camiones pasan cada 10 minutos en vez de 12, Matla también tarda más el martes.`
export const empleo = `Si hoy trabajan más de ${n1(CHOFERES / H.en_ruta_max)} a ${n1(CHOFERES / A.buses_hoy)} choferes por unidad, habría menos puestos; nadie los ha contado.`
export const indemniza =
	'Si una concesión no se puede reasignar, la ley permite indemnizar con dinero de los nuevos prestadores. Ese costo no está en las cuentas.'

export const renders: Lamina[] = RENDERS.map((r) => ({
	t: r.titulo,
	frase: `${r.lugar}. ${r.desc}`,
	d: [
		`Foto original: ${r.foto.titulo}, de ${r.foto.autor}, ${r.foto.licencia}, ${r.foto.url}. La propuesta es una imagen generada con IA sobre esa foto; no es un proyecto ejecutivo.`,
	],
	vis: {
		k: 'img',
		src: `public/img/render-${r.id}.webp`,
		alt: `${r.lugar} con la propuesta. ${r.desc}`,
	},
	pie: `Foto de ${r.foto.autor} modificada con IA, ${r.foto.licencia}.`,
}))

export const mapaHoy: Lamina = {
	t: '622 recorridos en las mismas calles',
	frase:
		'Son 31 empresas. Cada una defiende su ruta y todas buscan las mismas avenidas.',
	d: [
		`Son 622 recorridos en un solo sentido, unas 310 rutas de ida y vuelta. Suman ${r3(R.actual.km)} kilómetros de recorrido. En el tramo más cargado, junto a la Terminal, pasan 244 de los 622. En las orillas ocurre lo contrario: hay pocas unidades y llegan llenas. En la simulación de un martes, ${pc1(H.dejados)} de las personas no cabe en el primer camión que pasa.`,
	],
	vis: {
		k: 'img',
		src: 'public/img/hoy.webp',
		alt: 'Mapa de los 622 recorridos actuales amontonados hacia el centro de Toluca',
	},
	cifras: [
		['244 de 622', 'pasan por un mismo tramo'],
		[pc1(H.dejados), 'no cabe en el primer camión'],
	],
	f: ['gtfs', 'osm'],
}
export const mapaMatla: Lamina = {
	t: `Matla: ${LINEAS.length} líneas y una sola red`,
	frase: `Cinco troncales y ${LINEAS.length - 5} líneas locales que entran y salen de ellas.`,
	d: [
		`Matla cubre 16 municipios con ${n0(R.red.km)} kilómetros de red y ${n0(P.sitios)} paradas. Un algoritmo probó más de mil recorridos y eligió los que más tiempo ahorran. Al final agregamos ${SOCIALES} líneas para quienes tardarían más que hoy o perderían su parada, aunque cuesten más. Todas comparten tarjeta, tarifa y mapa.`,
		'El nombre viene de matlatl, red en náhuatl. El Valle fue tierra matlatzinca, el pueblo de las redes.',
	],
	vis: {
		k: 'img',
		src: 'public/img/matla.webp',
		alt: `Mapa de las ${LINEAS.length} líneas de Matla, con las cinco troncales resaltadas`,
	},
	cifras: [
		[n0(R.red.km) + ' km', 'de red'],
		['16', 'municipios'],
		[n0(M.en_ruta_max), 'autobuses en la calle en hora pico'],
	],
	f: ['sitio', 'osm'],
}
export const troncales: Lamina = {
	t: 'Cinco troncales',
	frase: `${pc(1 - C.angosto)} de su recorrido lleva carril exclusivo. En el resto van con los autos.`,
	d: [
		`Solo hay carril exclusivo donde la calle tiene dos carriles o más por sentido. Suma ${n0(C.corredor_km)} kilómetros y también lo usan las líneas locales. Ahí el autobús avanza a 24 km/h; en las demás calles, a 22, igual que hoy.`,
		'En un tercio del carril pasarían más de 96 autobuses por hora a las 6 de la mañana. Ahí esa velocidad no se sostiene sin carril para rebasar o menos líneas.',
	],
	vis: {
		k: 'tabla',
		cab: [
			'Troncal',
			'De punta a punta',
			'Largo',
			'Cada, en hora pico',
			'Ascensos al día',
		],
		filas: LINEAS.filter((l) => l.troncal).map((l) => [
			l.cod + ' ' + l.n.split(':')[0],
			l.n.split(': ')[1],
			n1(l.km) + ' km',
			cadaMin(l.cada),
			n0(l.asc),
		]),
		w: [2.6, 4.2, 1.5, 2, 1.8],
	},
	pie: 'Simulación de un martes.',
	f: ['sitio'],
}
export const paradasAuditoria: Lamina = {
	t: 'Revisamos dónde sí puede parar',
	frase:
		'Otros modelos de IA encontraron fallas. Rehicimos troncales y paradas.',
	d: [
		`De las ${n0(P.paradas)} posiciones originales, solo ${n0(P.antes_viables)} servían en el punto exacto. ${n0(P.en_puente_o_rampa)} caían en puentes, rampas o vías rápidas sin acceso peatonal. Además, la ida y la vuelta de las troncales iban a veces por calles distintas y cada línea ponía sus propias paradas. Ahora comparten corredor y ${n0(P.compartidas)} paradas sirven a dos líneas o más.`,
		`Ahora ${pc1(P.B.cumple)} de los tramos locales cumple el máximo de 300 metros y ${pc1(P.M.cumple)} de los troncales, el de 600. Quedan ${n0(P.B.largos)} tramos locales que se pasan por más de 100 metros. Unos cruzan vías rápidas o puentes; en otros no hallamos en el mapa un lugar seguro, y hay que buscarlo en la calle.`,
		'Falta medir en campo el ancho de cada banqueta, la pendiente, los árboles, los postes y las cocheras. Ningún mapa abierto trae eso completo, así que la ubicación final depende de ese recorrido.',
	],
	cifras: [
		[n0(P.sitios), 'paradas, contando cada sentido aparte'],
		[`${n0(P.en_puente_o_rampa)} → 0`, 'en puentes, rampas o vías rápidas'],
		[`${n0(P.B.antes)} → ${n0(P.B.ahora)} m`, 'entre paradas locales'],
		[`${n0(P.M.antes)} → ${n0(P.M.ahora)} m`, 'entre estaciones troncales'],
	],
	puntos: [
		[
			'Lo que ya cumple',
			`${pc1(P.B.cumple)} de los tramos locales y ${pc1(P.M.cumple)} de los troncales respetan la distancia de la norma federal.`,
		],
		[
			'Lo que falta resolver',
			`${pc(1 - P.local_enfrente)} de las locales no tiene la de regreso a 100 metros.`,
		],
		[
			'Lo que falta medir',
			'Ancho de banqueta, pendiente, árboles, postes y cocheras. Se revisa en la calle antes de construir.',
		],
	],
	f: ['norma', 'osm'],
}
export const ciudades: Lamina = {
	t: 'Paradas como en otras ciudades',
	frase:
		'La distancia entre paradas locales queda cerca de Guadalajara y por debajo del máximo de 300 m.',
	d: [
		'Calculamos la distancia entre paradas con los datos abiertos de horarios (GTFS) de cada red. Mostramos la mediana: la mitad de los tramos mide menos y la otra mitad, más.',
		`Guadalajara tiene ${n0(E.ciudades[0].mediana)} metros y Santiago, ${n0(E.ciudades.find((c: { red: string }) => c.red.startsWith('Santiago')).mediana)}. Matla usa ${n0(P.B.ahora)}. Más paradas acortan la caminata, pero hacen más lento al autobús.`,
	],
	vis: { k: 'rangos' },
	f: ['norma'],
	pie: 'Cálculo propio con los GTFS públicos de cada red.',
}
export const plantas: Lamina[] = [
	{
		t: 'La estación troncal, con medidas',
		frase:
			'Se paga antes de subir y el andén queda a la altura del piso del autobús.',
		d: [
			`Las estaciones quedan a unos ${n0(P.M.ahora)} metros una de otra. Tienen rampas de 8 % o menos en los dos extremos, cruce con semáforo, guía táctil, techo con paneles solares y vista libre de lado a lado. El articulado necesita puertas de los dos lados.`,
		],
		vis: {
			k: 'svg',
			svg: planta('troncal'),
			alt: 'Planta de una estación troncal con andén central de 40 metros por 4 de ancho',
		},
		f: ['norma'],
	},
	{
		t: 'La parada local, con medidas',
		frase: 'Quedan 1.8 m libres para caminar, además del techo y la banca.',
		d: [
			'La parada va 2 metros después del cruce, o al menos 3 metros antes, para que el autobús no tape a quien atraviesa. Donde cabe, la banqueta crece hasta el carril y nadie tiene que bajar al arroyo.',
		],
		vis: {
			k: 'svg',
			svg: planta('local'),
			alt: 'Planta de una parada local con andén de 12 metros',
		},
		f: ['norma'],
	},
]
export const calle: Lamina = {
	t: 'Cómo cabe el carril en la avenida',
	frase: 'Solo donde se puedan quitar carriles de autos o sobre banqueta.',
	d: [
		'El corte de 33 metros es más angosto que las secciones con carril central de la norma, de 40 a 48. En las calles sin espacio, el autobús va con los autos y ahí también se atora.',
		`En ${pc(P.isla / P.estaciones)} de las estaciones, la ida y la vuelta pasan tan cerca que podrían compartir andén central. Falta medir si cabe. En las demás, cada sentido para de su lado o en la calle paralela.`,
	],
	vis: {
		k: 'svg',
		alt: 'Corte de una avenida de 33 metros con estación central y un carril exclusivo por sentido',
		svg: corte(
			[
				[3.5, 'Banqueta', '#DCE4EC', 'gente'],
				[1.2, 'Árboles', '#A8CDB0', 'arbol'],
				[3.2, 'Auto', '#B6C3CF', 'auto'],
				[3.2, 'Auto', '#B6C3CF', 'auto'],
				[3.5, 'Carril|Matla', '#4FB08F', 'bus'],
				[4, 'Estación', '#F2A100', 'anden'],
				[3.5, 'Carril|Matla', '#4FB08F', 'bus'],
				[3.2, 'Auto', '#B6C3CF', 'auto'],
				[3.2, 'Auto', '#B6C3CF', 'auto'],
				[1.2, 'Árboles', '#A8CDB0', 'arbol'],
				[3.5, 'Banqueta', '#DCE4EC', 'gente'],
			],
			'Corte de avenida',
		),
	},
	pie: 'Medidas en metros.',
}
const cam = (a: number, b: number) =>
	Math.abs(b / a - 1) < 0.005
		? 'Igual'
		: `${b < a ? 'Baja' : 'Sube'} ${pc(Math.abs(b / a - 1))}`
const franja = (i: number) => [
	n1(H.min_franja[i]) + ' min',
	n1(M.min_franja[i]) + ' min',
	cam(H.min_franja[i], M.min_franja[i]),
]
export const mejora: Lamina = {
	t: 'El mismo martes en las dos redes',
	frase:
		'Matla solo es más rápida entre semana, y ni eso si hoy los camiones pasan cada 10 minutos.',
	d: [
		rapidez,
		`Simulamos un martes completo, con ${n0(M.viajes)} viajes, en la red actual y en Matla. Cada grupo de 10 personas camina a la parada, espera, sube si hay lugar y transborda.`,
		`Son promedios: ${pc(Q.mas_lento)} de los viajes en hora pico tarda más que hoy. Y ${pc(Q.un_pasaje)} usa un solo camión, así que ahorra $${HOY - C.tarifa} por viaje. El ahorro grande es de quien toma dos.`,
	],
	vis: {
		k: 'tabla',
		cab: ['Un martes', 'Hoy', 'Matla', 'Cambio'],
		w: [5.4, 2.1, 2.1, 2.5],
		filas: [
			[
				'Autobuses en la calle, hora pico',
				`2,400 a ${n0(H.en_ruta_max)}`,
				n0(M.en_ruta_max),
				'Falta contarlos',
			],
			[
				'Kilómetros recorridos al día',
				r3(H.km),
				r3(M.kmdia),
				cam(H.km, M.kmdia),
			],
			[
				'Gasto promedio por viaje',
				'$' + n2(C.hoy_gasto),
				'$' + n2(C.tarifa),
				cam(C.hoy_gasto, C.tarifa),
			],
			[
				'Espera en la parada',
				n1(H.espera) + ' min',
				n1(M.espera) + ' min',
				cam(H.espera, M.espera),
			],
			[
				'Personas que no caben en el primer autobús',
				pc1(H.dejados),
				pc1(M.dejados),
				cam(H.dejados, M.dejados),
			],
			[
				'Viaje de puerta a puerta, todo el día',
				n1(H.min_todos) + ' min',
				n1(M.min_todos) + ' min',
				cam(H.min_todos, M.min_todos),
			],
			[
				'El mismo viaje, en hora pico',
				n1(pico.hoy) + ' min',
				n1(pico.matla) + ' min',
				cam(pico.hoy, pico.matla),
			],
			['De 9 a 13 h', ...franja(1)],
			['Después de las 20 h', ...franja(3)],
		],
	},
	pie: 'Supone que hoy pasa un camión por ruta cada 12 minutos o menos, donde se llenan. El viaje cuenta a quien hace todo el camino a pie. Los kilómetros de hoy usan la cifra alta de autobuses; los operadores reportan 2,400.',
	f: ['sitio', 'flota'],
}
export const empeora: Lamina = {
	t: 'Lo que empeora',
	frase:
		'Con menos rutas encimadas hay más transbordos y algunas paradas quedan más lejos.',
	d: [
		`En hora pico, ${pc(Q.mas_lento)} de los viajes tarda más que hoy y ${pc1(Q.mas_lento5)} pierde más de 5 minutos. ${r2(Q.sin_parada)} personas perderían una parada que hoy tienen a menos de 800 metros; ${r2(Q.con_parada)} ganarían una.`,
		'Revisar en la calle las zonas que pierden parada es parte del trabajo pendiente.',
	],
	vis: {
		k: 'tabla',
		cab: ['', 'Hoy', 'Matla', 'Cambio'],
		w: [5.4, 2.1, 2.1, 2.5],
		filas: [
			[
				'Transbordos por viaje',
				n2(H.transb),
				n2(M.transb),
				cam(H.transb, M.transb),
			],
			[
				'Viajes directos, hora pico',
				pc1(Lh.directo),
				pc1(L.directo),
				cam(Lh.directo, L.directo),
			],
			[
				'Población a 500 m o menos de una parada',
				pc1(Lh.cob500),
				pc1(L.cob500),
				cam(Lh.cob500, L.cob500),
			],
			[
				'Población a 800 m o menos de una parada',
				pc1(Lh.cob800),
				pc1(L.cob800),
				cam(Lh.cob800, L.cob800),
			],
		],
	},
	f: ['sitio'],
}
const peores = [...(Q.municipios as { min: number }[])]
	.filter((x) => x.min > 0)
	.sort((a, b) => b.min - a.min)
	.slice(0, 3)
export const equidad: Lamina = {
	t: 'Quién gana y quién pierde',
	frase: 'En promedio se gasta menos, pero no todos llegan antes.',
	d: [
		`Sale perdiendo quien tarda tanto más que el tiempo vale más que el dinero que ahorra. El piloto queda cerca de ${pc(Q.escolaridad[0].piloto)} de la gente en las zonas con menos escolaridad y de ${pc(Q.escolaridad[4].piloto)} en las de más.`,
	],
	vis: {
		k: 'tabla',
		cab: [
			'Por viaje, en hora pico',
			'Tiempo, min',
			'Gasto',
			'Salen perdiendo',
			'Con el piloto cerca',
		],
		w: [4.6, 1.7, 1.6, 2, 2.2],
		filas: [
			Q.total,
			{ ...Q.escolaridad[0], n: 'Zonas con menos escolaridad' },
			{ ...Q.escolaridad[4], n: 'Zonas con más escolaridad' },
			Q.rural,
			Q.indigena,
			...peores,
		].map((x) => [
			x.n,
			signo(x.min, n1),
			signo(x.pesos, (v) => '$' + n2(v)),
			pc(x.pierden),
			pc(x.piloto),
		]),
	},
	pie: 'Zonas: la quinta parte de la población con menos y con más años de escuela. Cerca: a 500 metros o menos de una línea del piloto. Municipios: hasta tres, los que más tiempo pierden.',
	f: ['censo', 'sitio'],
}
export const ventaja: Lamina = {
	t: 'De qué depende el tiempo de viaje',
	frase: 'De cada cuánto pasan hoy los camiones, y nadie lo ha medido.',
	d: [
		`Suponemos uno cada 12 minutos o menos, donde se llenan. El archivo oficial dice 5 minutos para las 622, dato que no parece medido. Si fuera cierto, el viaje con Matla tardaría ${n1(Math.abs(SE.hoy5.matla.min - SE.hoy5.hoy.min))} minutos ${masMenos(SE.hoy5.matla.min - SE.hoy5.hoy.min)} que hoy, y la primera etapa regresaría $${n2(E.cada5)} por peso. En el día completo basta con que pasen cada 10 para que Matla tarde más. Por eso lo primero es contar.`,
	],
	vis: {
		k: 'tabla',
		cab: [
			'Si hoy pasa un camión por ruta',
			'Hoy, min',
			'Matla, min',
			'Diferencia',
		],
		w: [5.4, 2.1, 2.1, 2.5],
		filas: (
			[
				['Cada 5 minutos', 'hoy5'],
				['Cada 8 minutos', 'hoy8'],
				['Cada 12 minutos o menos, lo que usamos', 'base'],
				['Cada 15 minutos', 'hoy15'],
				['Lo que usamos, y el transbordo de hoy no se pagara', 'sinpago'],
			] as const
		).map(([n, k]) => [
			n,
			n1(SE[k].hoy.min),
			n1(SE[k].matla.min),
			signo(SE[k].matla.min - SE[k].hoy.min, n1),
		]),
	},
	pie: 'Viaje de puerta a puerta en hora pico, contando a quien hace todo el viaje a pie.',
	f: ['gtfs', 'sitio'],
}
export const tren: Lamina = {
	t: 'El Insurgente cruza, Matla reparte',
	frase:
		'El tren para en cuatro puntos del Valle. Lo difícil es llegar a ellos.',
	d: [
		`El Insurgente mueve a unas 51,000 personas al día. Con Matla, ${pc(TREN.gente.matla[30])} de la población del Valle llega a una estación en 30 minutos o menos, contra ${pc(TREN.gente.base[30])} de hoy.`,
		`Hay dos pendientes. Zinacantepec queda con una sola línea. Y la terminal de Toluca Centro tendría ${n0(TREN.est[1].autobuses_h)} salidas por hora en la mañana: no está diseñada ni presupuestada.`,
		`En la simulación, ${n0(M.tren)} viajes al día usan el tren solo dentro del Valle. Los viajes a la Ciudad de México no están simulados y cargarían más estas líneas.`,
	],
	vis: {
		k: 'tabla',
		cab: [
			'Estación',
			'Líneas de Matla',
			'Salidas por hora',
			'Personas a 30 min, hoy',
			'Con Matla',
		],
		w: [2.6, 2.3, 2.3, 2.6, 2.3],
		filas: TREN.est.map(
			(e: {
				n: string
				lineas: string[]
				autobuses_h: number
				pob30: { base: number; matla: number }
			}) => [
				e.n,
				String(e.lineas.length),
				String(e.autobuses_h),
				r3(e.pob30.base),
				r3(e.pob30.matla),
			],
		),
	},
	pie: 'Salidas a las 7 de la mañana. Los viajes a la Ciudad de México no están simulados.',
	f: ['tren', 'sitio'],
}
export const lineaSeis: Lamina = {
	t: 'La Línea 6 del Mexibús se suma',
	frase: 'Va de Zinacantepec a Lerma, casi por donde pasan M1 y M3.',
	d: [
		'La obra se anunció para principios de 2027, con término en 2028. Si se construye, Matla debe usar su carril y sus estaciones, no duplicarlos. Las troncales M1 y M3 pasarían a ser servicios dentro de ese corredor.',
		`El costo publicado subió de 2,000 millones en 2025 a 4,561 en septiembre de 2026. Es más que el piloto de ${S.piloto.lineas} líneas, ${n0(S.piloto.inversion)} millones.`,
		`Si toda la red pagara sus carriles al costo de la Línea 6, la inversión completa subiría a ${n0(S.completa_l6.inversion)} millones.`,
	],
	puntos: [
		[
			'Mismo carril',
			'Las líneas de Matla entran y salen del corredor. El pasajero no baja donde termina el carril.',
		],
		[
			'Misma tarjeta',
			'Un pago sirve en Mexibús, Matla y, con acuerdo, en el tren.',
		],
		[
			'Mismo andén',
			'Hay que definir la altura del andén y el lado de las puertas antes de comprar autobuses.',
		],
		[
			'Un solo plan',
			'La demanda del corredor cambia cuando hay red alimentadora. Conviene estudiarlos juntos.',
		],
	],
	f: ['l6', 'l6b'],
}
export const semana: Lamina = {
	t: 'La red cambia con el día',
	frase: 'El sábado y el domingo basta cerca de la mitad de los autobuses.',
	d: [
		`El viernes es el día más pesado, con ${n0(dia('viernes').viajes)} viajes. El domingo baja a ${n0(dia('domingo').viajes)}. Los tianguis, mercados y partidos mueven los horarios, y las salidas se ajustan por línea y por hora.`,
		'Los perfiles por hora y por día son supuestos nuestros, no conteos.',
	],
	vis: {
		k: 'barras',
		titulo: 'Viajes por día',
		filas: Object.entries(R.dias as Record<string, { viajes: number }>).map(
			([k, v]) => [k[0].toUpperCase() + k.slice(1), v.viajes],
		),
	},
	pie: 'Resultado de la simulación con perfiles supuestos.',
	f: ['sitio'],
}
export const flota: Lamina = {
	t: 'Tres autobuses para tres trabajos',
	frase: `${n0(S.completa.flota)} unidades eléctricas en la red completa, con ${pc(C.unit.reserva)} de reserva.`,
	d: [
		'Las fichas son valores de referencia de autobuses eléctricos vendidos en México. Los precios finales dependen de la licitación, el volumen y el financiamiento.',
	],
	vis: {
		k: 'tabla',
		cab: [
			'Modelo',
			'Tipo',
			'Lugares',
			'Autonomía',
			'Precio estimado',
			'Unidades',
		],
		w: [1.9, 2.8, 1.5, 1.8, 2.3, 1.8],
		filas: (['A18', 'E12', 'E9'] as Veh[]).map((v) => [
			BUS[v].nombre,
			BUS[v].tipo,
			String(BUS[v].plazas),
			BUS[v].autonomia + ' km',
			`$${C.unit.bus[v]} millones`,
			n0(C.buses[v]),
		]),
	},
	f: ['sitio'],
}
export const inversion: Lamina = {
	t: 'Construirla completa',
	frase: `Cuesta ${n0(C.capex_total)} millones de pesos. De cada 100 pesos, ${n0(((C.capex.unidades + C.capex.patios) / C.capex_total) * 100)} son autobuses y cargadores.`,
	d: [
		`Son unos $${r2((C.capex_total * 1e6) / R.poblacion)} por habitante. No incluye indemnizar a operadores, la terminal de Toluca Centro ni sobrecostos. La cuenta usa carriles tipo Mexibús a ${C.unit.brt_km} millones por kilómetro, con estaciones. Con carriles ligeros, a ${E.supuestos.ligero} millones por kilómetro más estaciones, baja a ${n0(S.ligera.inversion)} millones; si además parte de la flota es Euro VI o de gas, a ${n0(S.mixta.inversion)}.`,
	],
	vis: {
		k: 'barras',
		titulo: 'Inversión, millones de pesos',
		filas: orden(C.capex, CAPEX).map(([a, b]) => [a, b]),
	},
	pie: 'Pesos de 2026. Estimación propia, sin cotizaciones firmes.',
	f: ['sitio', 'l6'],
}
export const operacion: Lamina = {
	t: 'Operarla cada año',
	frase: `Cuesta ${n0(C.opex_total)} millones al año. Los pasajes aportan ${n0(C.ingreso)}.`,
	d: [
		`${C.ingreso < C.opex_total ? 'Faltan' : 'Sobran'} ${n0(Math.abs(C.ingreso - C.opex_total))} millones, antes de pagar autobuses y obra. Financiar toda la flota y sus cargadores a ${E.supuestos.vida} años y ${pc(E.supuestos.tasa)} cuesta ${n0(C.flota_anual)} millones al año. Lo que los pasajes no cubran tendría que salir de dinero público.`,
		`Cada viaje cuesta $${n2(C.costo_op_viaje)} de operar y $${n2(C.costo_total_viaje)} si se suman los autobuses.`,
	],
	vis: {
		k: 'barras',
		titulo: 'Operación, millones de pesos al año',
		filas: orden(C.opex, OPEX).map(([a, b]) => [a, b]),
	},
	f: ['sitio'],
}
export const ahorro: Lamina = {
	t: 'De dónde sale el ahorro',
	frase: 'De dejar de tener varias rutas haciendo el mismo recorrido.',
	d: [
		`Lo de hoy es estimado: usamos los ${n0(A.km_hoy)} millones de kilómetros al año que alcanzan a pagar los pasajes. Si solo circulan los 2,400 autobuses que dicen los operadores, operar hoy costaría entre ${r2(Math.min(...A.gasto_2400))} y ${r2(Math.max(...A.gasto_2400))} millones, y el ahorro de esta gráfica puede desaparecer.`,
		`Con nuestra estimación, operar cuesta ${n0(Math.abs(A.operar))} millones ${masMenos(-A.operar)} al año. Se dejan de quemar ${n0(A.litros)} millones de litros de diésel y se usan ${n0(A.gwh)} GWh de electricidad. Las emisiones bajan ${n0(A.co2)} mil toneladas de CO₂ al año, ya con las de la electricidad.`,
	],
	vis: {
		k: 'pares',
		grupos: [
			{ n: 'Kilómetros al año, millones', hoy: A.km_hoy, matla: A.km_matla },
			{
				n: 'Operación, millones de pesos',
				hoy: A.gasto_hoy,
				matla: C.opex_total,
			},
			{
				n: 'Energía, millones de pesos',
				hoy: A.diesel_mdp,
				matla: A.energia_mdp,
			},
			{ n: 'CO₂, miles de toneladas', hoy: A.co2_hoy, matla: A.co2_matla },
		],
	},
	pie: 'Las cifras de hoy son estimadas.',
	f: ['elec', 'sitio'],
}
const medio = (E.curva as { n: number; bc: number }[])
	.filter((x) => x.n >= 20 && x.n <= 40)
	.map((x) => x.bc)
export const curva: Lamina = {
	t: 'Ningún tamaño recupera todo su costo',
	frase: 'Arriba de 1, cada peso gastado regresa en ahorro y tiempo.',
	d: [
		`Ordenamos las líneas de la que cuesta menos por pasajero a la que cuesta más. Con ${S.piloto.lineas} líneas regresan $${n2(S.piloto.bc)} por peso. Con ${S.primera.lineas}, $${n2(S.primera.bc)}. Con las ${LINEAS.length}, $${n2(S.ligera.bc)} con carriles ligeros y $${n2(S.completa.bc)} con carriles tipo Mexibús.`,
		`Entre 20 y 40 líneas el resultado sube y baja, de $${n2(Math.min(...medio))} a $${n2(Math.max(...medio))}, según qué rutas de hoy se retiran. No hay un tamaño ideal claro. La mayor parte del beneficio es dejar de operar rutas de hoy: solo es ahorro si de verdad dejan de circular.`,
		'No medimos salud, choques evitados ni alivio al tráfico, que sumarían. Tampoco indemnizar a operadores, el arranque lento ni los sobrecostos, que restarían.',
	],
	vis: { k: 'curva' },
	pie: 'Con carriles ligeros y tasa de descuento de 10 %. No es un análisis oficial.',
	f: ['sitio'],
}
export const escenarios: Lamina = {
	t: 'Cuánto dinero público pide',
	frase:
		'Todas las opciones lo necesitan. El carril exclusivo se decide tramo por tramo, midiendo.',
	d: [
		`El dinero público es lo que falta después de los pasajes para operar, pagar los autobuses a ${E.supuestos.vida} años y la obra a ${E.supuestos.obra}. El Euro VI o el gas cuestan menos, pero contaminan en la calle.`,
	],
	vis: {
		k: 'tabla',
		cab: [
			'Escenario',
			'Líneas',
			'Pasajeros',
			'Inversión, M',
			'Autobuses',
			'Regresa por peso',
			'Dinero público al año, M',
		],
		w: [3.9, 1, 1.4, 1.4, 1.4, 1.4, 1.9],
		filas: (
			[
				['Piloto', S.piloto],
				['Piloto sin carril exclusivo', S.piloto_sin],
				['Primera etapa', S.primera],
				['Primera etapa sin carril exclusivo', S.primera_sin],
				['Primera etapa, Euro VI o gas', S.primera_mixta],
				['Completa, ligera, Euro VI o gas', S.mixta],
				['Completa, carriles ligeros', S.ligera],
				['Completa, tipo Mexibús', S.completa],
				['Completa, al costo de la Línea 6', S.completa_l6],
			] as const
		).map(([n, x]) => [
			n,
			String(x.lineas),
			pc(x.asc),
			n0(x.inversion),
			n0(x.flota),
			'$' + n2(x.bc),
			n0(hueco(x)),
		]),
	},
	pie: 'M: millones de pesos de 2026. Sin indemnizaciones, terminal de Toluca Centro ni sobrecostos.',
	f: ['sitio'],
}
const sens = E.sens as { n: string; mal: number; bien: number }[],
	ancho = (x: { mal: number; bien: number }) => Math.abs(x.bien - x.mal)
export const sensibilidad: Lamina = {
	t: 'Qué pasa si nos equivocamos',
	frase: 'Ningún cambio por sí solo hace que el piloto recupere su costo.',
	d: [
		`La gráfica cambia un supuesto a la vez en el piloto, que parte de $${n2(S.piloto.bc)} por peso. Lo que más mueve el resultado es cuánta gente se suba. Con varios supuestos en contra regresa $${n2(E.rango.piloto[0])}; con varios a favor, $${n2(E.rango.piloto[1])}. Si hoy circulan 2,400 autobuses, como dicen los operadores, el piloto regresa $${n2(sens.find((x) => x.n.includes('2,400'))!.mal)}, la primera etapa $${n2(E.pocos.primera)} y la red completa con carriles ligeros $${n2(E.pocos.completa)}.`,
	],
	vis: { k: 'sens' },
	pie: 'Beneficio por peso del piloto.',
	f: ['sitio'],
}
export const calendario: Lamina = {
	t: 'Contar, unir el pago, probar y decidir',
	frase: `Si el piloto no funciona, se detiene con ${pc(S.piloto.inversion / S.ligera.inversion)} de lo que cuesta la red completa con carriles ligeros.`,
	d: [
		'Contar, seis meses: aforo de pasajeros y autobuses, medición de banquetas y registro de paradas. Es la información que hoy no existe.',
		'Unir el pago, un año: una tarjeta y un solo pasaje en las rutas de hoy. Sin eso, el piloto pierde a quien tendría que pagar otro camión.',
		`Piloto, un año: ${S.piloto.lineas} líneas, ${n0(S.piloto.flota)} autobuses, ${n0(S.piloto.corredor)} km de carril ligero y ${n0(S.piloto.inversion)} millones. No se compran autobuses sin acuerdo firmado con los operadores.`,
		`Primera etapa, dos años y medio: ${S.primera.lineas} líneas que mueven al ${pc(S.primera.asc)} de los pasajeros, con ${n0(S.primera.inversion)} millones, piloto incluido.`,
		`Red completa: las otras ${LINEAS.length - S.primera.lineas} líneas entran una por una. También necesitan subsidio.`,
	],
	pie: primeraLenta,
	vis: {
		k: 'gantt',
		tareas: [
			['Conteo de pasajeros y paradas', 0, 6],
			['Acuerdos con operadores', 0, 9],
			['Un solo pago en las rutas de hoy', 6, 18],
			['Proyecto y permisos del piloto', 6, 18],
			[`Piloto: ${S.piloto.lineas} líneas`, 18, 30, '#DB1F7F'],
			[`Primera etapa: ${S.primera.lineas} líneas`, 30, 60, '#1769E0'],
			['Decidir sobre el resto', 54, 60, '#7A3FE0'],
		],
	},
}
export const lineasPiloto: Lamina = {
	t: 'Las diez líneas del piloto',
	frase:
		'Son las que cuestan menos por pasajero en la simulación. El orden final depende del aforo.',
	d: [
		`La tabla muestra la demanda dentro de la red completa. Solas, las diez líneas pierden ${pc(PERDIDA)} de sus pasajeros, porque cambiar a una ruta de hoy cuesta otro pasaje. Las cuentas del piloto ya usan esa demanda menor. Por eso hay que unir el pago antes.`,
	],
	vis: {
		k: 'tabla',
		cab: [
			'Línea',
			'Recorrido',
			'Ascensos al día',
			'Autobuses',
			'Costo por ascenso',
		],
		w: [1.1, 5, 2.1, 1.7, 2.2],
		filas: PILOTO.map((l) => [
			l.cod,
			l.n,
			n0(LINEAS.find((x) => x.cod === l.cod)!.asc),
			n0(l.flota),
			'$' + n2(l.costo),
		]),
	},
	pie: 'Demanda y autobuses de cada línea dentro de la red completa. El costo por ascenso incluye operar y pagar autobuses y obra.',
	f: ['sitio'],
}
export const compuertas: Lamina = {
	t: 'Qué tiene que pasar para seguir',
	frase:
		'Las metas se publican antes de empezar, para que nadie las mueva después.',
	d: [
		'Los cortes son una propuesta. Deben fijarse en el convenio del piloto y medirlos alguien ajeno al operador y a la autoridad. Si una meta cae en Detener, no se compra otro autobús hasta explicar por qué.',
	],
	vis: {
		k: 'tabla',
		cab: ['Al terminar el piloto', 'Seguir', 'Corregir', 'Detener'],
		w: [4.6, 2.5, 2.5, 2.5],
		filas: [
			[
				'Pasajeros frente a lo simulado',
				'80 % o más',
				'60 a 80 %',
				'Menos de 60 %',
			],
			['Salidas a tiempo', '90 % o más', '75 a 90 %', 'Menos de 75 %'],
			[
				'Los pasajes pagan la operación',
				'100 % o más',
				'80 a 100 %',
				'Menos de 80 %',
			],
			['Pasajeros que la recomiendan', '7 de cada 10', '5 a 7', 'Menos de 5'],
		],
	},
}
export const supuestos: Lamina[] = [
	{
		t: 'Supuestos de costo',
		d: [
			'Son valores de referencia tomados de compras y obras públicas en México y de cálculos propios. Ninguno es una cotización.',
		],
		vis: {
			k: 'tabla',
			cab: ['Concepto', 'Valor usado'],
			w: [5.6, 6.5],
			filas: [
				[
					'Autobús de 18, 12 y 10 m',
					`$${C.unit.bus.A18}, $${C.unit.bus.E12} y $${C.unit.bus.E9} millones`,
				],
				['Cargador y patio', `$${C.unit.cargador_patio} millones por autobús`],
				[
					'Carril tipo Mexibús y Línea 6',
					`$${C.unit.brt_km} y $139 millones por km, con estaciones y sin autobuses`,
				],
				[
					'Carril ligero',
					`$${E.supuestos.ligero} millones por km, más las estaciones`,
				],
				[
					'Mantenimiento, 18, 12 y 10 m',
					`$${C.unit.mant.A18}, $${C.unit.mant.E12} y $${C.unit.mant.E9} por km`,
				],
				[
					'Electricidad y diésel',
					`$${n2(C.unit.energia)} por kWh y $${n2(E.supuestos.diesel)} por litro`,
				],
				['Consumo actual', `${n2(E.supuestos.lkm)} litros por km`],
				[
					'Hora de chofer y administración',
					`$${C.unit.conductor} y ${pc(C.unit.admin)} de la operación`,
				],
				[
					'Reserva y vida útil',
					`${pc(C.unit.reserva)}; autobuses ${E.supuestos.vida} años, obra ${E.supuestos.obra}`,
				],
				[
					'Hora de viaje y tasa de descuento',
					`$${n2(E.supuestos.tiempo)} y ${pc(E.supuestos.tasa)}`,
				],
			],
		},
		f: ['sitio', 'elec', 'l6'],
	},
	{
		t: 'Cómo funciona la simulación',
		d: [
			'El modelo está publicado y cualquiera puede mover sus supuestos en el laboratorio del sitio.',
		],
		orden: true,
		puntos: [
			[
				'Dónde vive y a dónde va la gente',
				`Dividimos los 16 municipios en ${n0(R.zonas)} zonas con datos del Censo y 128,756 establecimientos del DENUE.`,
			],
			[
				'Ajuste con el Censo',
				`El modelo da ${n1(R.base.motivo.TRAB.min)} minutos al trabajo y ${n1(R.base.motivo.ESC.min)} a la escuela. El Censo, ${n1(R.censo.TRAB.min.publico)} y ${n1(R.censo.ESC.min.publico)}.`,
			],
			[
				'Mismas reglas para las dos redes',
				'A 22 km/h sin carril y 24 con carril. Cada transbordo pesa como 15 minutos, y hoy además cuesta otro pasaje.',
			],
			[
				'Una semana completa',
				'Cada grupo de 10 personas camina, espera, sube si hay lugar y transborda, los siete días.',
			],
		],
		f: ['censo', 'denue', 'gtfs', 'osm'],
	},
	{
		t: 'Lo que este trabajo no resuelve',
		d: [
			'Matla es una propuesta ciudadana independiente. No es un proyecto oficial ni está avalada por el Gobierno del Estado de México o los municipios.',
		],
		puntos: [
			[
				'Los autobuses de hoy',
				`Los operadores reportan 2,400; nosotros usamos ${n0(A.buses_hoy)} para el ahorro. Con 2,400, el ahorro en operación puede desaparecer.`,
			],
			[
				'Otros motivos de viaje',
				'El Censo no pregunta por compras, trámites ni visitas. Sumamos 40 % de viajes por esos motivos.',
			],
			[
				'Fuera de los 16 municipios',
				'No simulamos los viajes a la Ciudad de México ni a otros lugares fuera de la zona.',
			],
			[
				'La calle real',
				'No hay choques, bloqueos ni lluvia. La caminata es una distancia calculada, no medida.',
			],
			[
				'Costos que faltan',
				'Indemnizar a operadores, la terminal de Toluca Centro, el arranque lento y los sobrecostos.',
			],
			[
				'Validez oficial',
				'No sustituye un aforo, un estudio de demanda ni el análisis de costo y beneficio que pide Hacienda.',
			],
		],
		f: ['sitio', 'flota'],
	},
	{
		t: 'Cómo se hizo',
		d: [
			'Es el trabajo de una persona, no de una consultora ni de una autoridad. Úsalo como punto de partida y revisa lo que te importe.',
		],
		puntos: [
			[
				'Con ayuda de IA',
				'Una persona lo hizo con Claude, una inteligencia artificial: código, cálculos, textos e imágenes.',
			],
			[
				'Sin consulta',
				'No preguntamos a pasajeros, operadores ni comunidades otomíes y mazahuas.',
			],
			[
				'Sin trabajo de campo',
				'Nadie contó pasajeros, midió calles ni visitó las paradas.',
			],
			[
				'Revisado por otra IA',
				'Encontró errores que cambiaron los resultados. No sustituye a especialistas.',
			],
		],
		f: ['sitio'],
	},
]
export const todas: Lamina = {
	t: `Las ${LINEAS.length} líneas`,
	frase:
		'Salidas y ascensos de un martes simulado, en hora pico y en todo el día.',
	d: [
		'La letra indica la zona: M, troncal; N, norte; O, oriente; S, sur; P, poniente; C, ciudad.',
	],
	vis: { k: 'lineas' },
	f: ['sitio'],
}
export const fuentes: Lamina = {
	t: 'Fuentes',
	d: [
		'Consultadas en diciembre de 2026. Los cálculos sin fuente externa son propios y su método está en el sitio.',
	],
	vis: { k: 'fuentes' },
}
export const anexos = (extra: Lamina[] = []): Seccion => ({
	t: 'Anexos',
	r: 'Líneas, supuestos, límites y fuentes',
	l: [todas, ...supuestos, ...extra, fuentes],
})
/** Los textos afirman esto; si los datos cambian, hay que reescribirlos. */
const falsas = Object.entries({
	'ninguna etapa recupera su costo': [...Object.values(S), ...E.curva].every(
		(x) => (x as { bc: number }).bc < 1,
	),
	'todas piden dinero público': Object.values(S).every(
		(x) => hueco(x as { costo_anual: number; ingreso: number }) > 0,
	),
	'ningún supuesto solo recupera el costo': sens.every(
		(x) => Math.max(x.mal, x.bien) < 1,
	),
	'la cuota de autobuses no se cubre': piloto(1.2).cubre < 1,
	'la demanda es lo que más mueve el resultado': sens.every(
		(x) => ancho(x) <= ancho(sens.find((y) => y.n.startsWith('Demanda'))!),
	),
	'Matla es más rápida entre semana y por menos de un minuto; más lenta en fin de semana':
		gana.every((x, i) => (i < 5 ? x > 0 && x < 1 : x < 0)),
	'Matla es más lenta el martes si hoy pasan cada 10 minutos':
		M.min_todos > R.base_cada['10'].min_todos,
	'la primera etapa tarda más que hoy': S.primera.tiempo < 0,
	'con 2,400 autobuses regresa menos':
		E.pocos.primera < S.primera.bc && E.pocos.completa < S.ligera.bc,
	'el piloto solo pierde pasajeros': PERDIDA > 0,
	'se estiman más autobuses en hora pico que en promedio':
		A.buses_hoy < H.en_ruta_max,
})
	.filter(([, v]) => !v)
	.map(([k]) => k)
if (falsas.length)
	throw new Error(`Los datos ya no sostienen: ${falsas.join('; ')}`)
export { CHOFERES, PRIMERA }
