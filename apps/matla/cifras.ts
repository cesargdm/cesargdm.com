import { existsSync, readFileSync } from 'node:fs'

import * as G from './graficas'
const lee = (f: string) =>
	JSON.parse(
		readFileSync(new URL(`./public/data/${f}.json`, import.meta.url), 'utf8'),
	)
export const R = lee('resumen'),
	E = lee('economia')
const nf = (d: number) =>
	new Intl.NumberFormat('es-MX', {
		minimumFractionDigits: d,
		maximumFractionDigits: d,
	}).format
export const n0 = (x: number) => nf(0)(x),
	n1 = (x: number) => nf(1)(x),
	n2 = (x: number) => nf(2)(x),
	pc = (x: number) => nf(0)(x * 100) + '\u00a0%',
	pc1 = (x: number) => nf(1)(x * 100) + '\u00a0%'
/** redondeo para prosa: 3 cifras significativas */
export const r3 = (x: number) => n0(Number(x.toPrecision(3))),
	r2 = (x: number) => n0(Number(x.toPrecision(2)))
export const M = R.dias.martes,
	H = R.base,
	C = R.costos,
	A = E.ahorro,
	S = E.escenarios,
	P = E.paradas
const l6 = E.lineas as {
	cod: string
	n: string
	col: string
	veh: string
	asc: number
	costo: number
	inv: number
	flota: number
}[]
export const PILOTO = l6.slice(0, S.piloto.lineas),
	PRIMERA = l6.slice(0, S.primera.lineas)
const chips = (l: typeof l6) =>
	`<ul class="chips">${l.map((x) => `<li><span class="cod${x.col === '#F2A100' ? ' ambar' : ''}" style="--c:${x.col}">${x.cod}</span>${x.n}</li>`).join('')}</ul>`
export const CAPEX = {
	unidades: 'Autobuses',
	corredores: 'Carriles y estaciones',
	patios: 'Patios de carga',
	proyecto: 'Proyecto y supervisión',
	control: 'Control y pago',
	paradas: 'Paradas',
} as const
export const OPEX = {
	conductores: 'Choferes',
	mantenimiento: 'Mantenimiento',
	energia: 'Energía',
	administracion: 'Administración',
} as const
export const orden = (
	o: Record<string, number>,
	n: Record<string, string>,
): G.Fila[] =>
	Object.entries(o)
		.sort((a, b) => b[1] - a[1])
		.map(([k, v]) => [n[k], v])
export const L = R.pico,
	Lh = R.base.pico
/** Choferes de tiempo completo: 2,000 horas pagadas al año; por cada hora al volante se pagan `jornada`. */
export const CHOFERES = (C.horas_anual * C.unit.jornada) / 2000
const ciudad = [
	{ red: 'Matla, líneas locales', p25: 0, mediana: P.B.ahora, p75: 0 },
	...E.ciudades.filter((c: { red: string }) => !/BRT/.test(c.red)),
]
export const TREN = lee('tren'),
	Q = lee('equidad')
const SE = lee('sensibilidad') as Record<
	string,
	Record<
		'hoy' | 'matla',
		{ min: number; transb: number; directo: number; gen: number }
	>
>
const fr = new URL('./public/img/renders.json', import.meta.url)
type Render = {
	id: string
	lugar: string
	titulo: string
	desc: string
	foto: {
		titulo: string
		autor: string
		licencia: string
		url: string
		url_licencia: string
	}
}
export const RENDERS: Render[] = existsSync(fr)
	? JSON.parse(readFileSync(fr, 'utf8'))
	: []
const renders = (l = RENDERS) =>
	l
		.map(
			(r) =>
				`<figure class="render"><div class="compara" style="--p:50%"><img src="/img/calle-${r.id}.webp" width="1800" height="1012" alt="${r.lugar}, como se ve hoy" loading="lazy"><img class="antes" src="/img/render-${r.id}.webp" width="1800" height="1012" alt="${r.lugar} con la propuesta. ${r.desc}" loading="lazy"><span class="et izq">Propuesta</span><span class="et der">Hoy</span><input type="range" min="0" max="100" value="50" aria-label="Comparar ${r.lugar} hoy con la propuesta"><i aria-hidden="true"></i></div><figcaption><b>${r.titulo}</b> ${r.desc} <small>Foto de ${r.foto.autor}, <a href="${r.foto.url}">${r.foto.titulo}</a>, modificada con IA. Ambas imágenes: <a href="${r.foto.url_licencia}">${r.foto.licencia}</a>.</small></figcaption></figure>`,
		)
		.join('')
const FLOTA = `<section class="flota" id="autobuses">
  <div class="hoja"><h2 id="bn"></h2><p id="bt" class="intro"></p>
  <div class="pestanas" role="group" aria-label="Modelo" id="modelos"></div></div>
  <div id="visor" role="img" aria-label="Modelo 3D del autobús. Arrastra para girarlo."></div>
  <div class="hoja"><div class="colores" role="group" aria-label="Color de línea" id="colores"></div><dl class="fichas num" id="ficha"></dl></div>
</section>`
type Censo = {
	min: { publico: number }
	publico_mas30: number
	publico_tiempos: Record<string, number>
}
const BL = R.base.motivo,
	mas60 = (c: Censo) => c.publico_tiempos[4] + c.publico_tiempos[5]
const errMax =
	Math.max(
		...['TRAB', 'ESC']
			.flatMap((k) => [
				BL[k].mas30 - R.censo[k].publico_mas30,
				BL[k].mas60 - mas60(R.censo[k]),
			])
			.map(Math.abs),
	) * 100
const ctx = {
	FLOTA,
	ciudad,
	TREN,
	Q,
	SE,
	U: E.supuestos,
	BL,
	mas60,
	errMax,
	RENDERS,
	renders,
	G,
	L,
	Lh,
	PILOTO,
	PRIMERA,
	chips,
	CAPEX,
	OPEX,
	orden,
	CHOFERES,
	l6,
	R,
	E,
	M,
	H,
	C,
	A,
	S,
	P,
	n0,
	n1,
	n2,
	pc,
	pc1,
	r2,
	r3,
}
/** Las cifras del sitio se escriben como {{expresión}} y salen de la simulación al compilar. */
export const llenar = (s: string) =>
	s
		.replace(/\{\{([\s\S]+?)\}\}/g, (_, x) => {
			const v = new Function(...Object.keys(ctx), `return ${x}`)(
				...Object.values(ctx),
			)
			if (v === undefined || String(v).includes('NaN'))
				throw new Error(`cifra sin valor: ${x}`)
			return String(v)
		})
		.replace(/(\d) %/g, '$1\u00a0%')
