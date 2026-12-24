import { $ } from './comun'
import { DIAS, hhmm, json, type Poi, type Red } from './datos'
import { cod } from './marca'
import { tarjeta } from './piezas'
import {
	ABRE,
	CIERRA,
	llegadas,
	lugares,
	motor,
	ocupacion,
	planear,
	type Lugar,
	type Motor,
	type Opcion,
	type Paso,
	type Punto,
	type Ruta,
} from './rutas'

type Pant =
	| 'forma'
	| 'elige'
	| 'opciones'
	| 'guia'
	| 'paradas'
	| 'tarjeta'
	| 'avisos'
type Campo = 'de' | 'a' | 'parada'
type Mov = { h: string; que: string; monto: string }

const app = $('#app'),
	cont = $('#cont'),
	mapa = $('#mapa') as unknown as SVGSVGElement,
	aviso = $('#aviso')
const ic = (d: string) =>
	`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
const IC = {
	viaje: ic(
		'<circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="6" r="2.6"/><path d="M8.6 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.4"/>',
	),
	paradas: ic(
		'<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8.5 17v3M15.5 17v3M8.5 14h.01M15.5 14h.01"/>',
	),
	tarjeta: ic(
		'<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M3 10h18"/>',
	),
	avisos: ic('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15ZM10 21h4"/>'),
	camina: ic(
		'<circle cx="13" cy="4.5" r="1.6"/><path d="m9 21 2.5-6-2-3 1.5-4 3 2.5 3 .8M11.5 15l3 2.5.5 3.5M11 8l-3 2-.5 3"/>',
	),
	espera: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
	cambia: ic(
		'<path d="M8 4v15M8 19l-3.5-3.5M8 19l3.5-3.5M16 20V5M16 5l-3.5 3.5M16 5l3.5 3.5"/>',
	),
}
const LLENO = ['Hay asientos', 'De pie, con espacio', 'Va lleno']
const lleno = (n: 0 | 1 | 2) =>
	`<span class="lleno"><svg viewBox="0 0 44 18" aria-hidden="true">${[0, 1, 2].map((k) => `<g transform="translate(${k * 15} 0)" fill="${k <= n ? 'currentColor' : '#C3CDD8'}"><circle cx="7" cy="4.5" r="3.5"/><path d="M1 18v-3a6 6 0 0 1 12 0v3Z"/></g>`).join('')}</svg>${LLENO[n]}</span>`
const pesos = (x: number) => '$' + (Number.isInteger(x) ? x : x.toFixed(2))
const dur = (a: number, b: number) => Math.floor(b) - Math.floor(a)
const mins = (a: number, b: number) =>
	dur(a, b) < 1 ? 'menos de 1 min' : `${dur(a, b)} min`
const plano = (s: string) =>
	s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
const ahora = () => {
	const d = new Date()
	return {
		dia: DIAS[(d.getDay() + 6) % 7],
		t: d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60,
	}
}
const placa = (r: Ruta) => cod({ code: r.cod, color: r.color })

let M: Motor,
	L: Lugar[],
	porId: Record<string, Lugar> = {},
	claves: string[] = []
let pant: Pant = 'forma',
	campo: Campo = 'de',
	opciones: Opcion[] = [],
	sel = 0,
	paso = 0,
	falta = ''
const ya = ahora()
const v = {
	de: null as Lugar | null,
	a: null as Lugar | null,
	parada: null as Lugar | null,
	dia: ya.dia,
	t: ya.t >= ABRE && ya.t < 1320 ? Math.floor(ya.t) : 480,
	tarifa: 13,
}
const t = {
	saldo: 86.5,
	vence: Date.now() + 63 * 60000,
	nota: '',
	movs: [
		{ h: 'Hoy', que: 'Transbordo a M2', monto: '$0' },
		{ h: 'Hoy', que: 'Viaje en N8', monto: '−$13' },
		{ h: 'Ayer', que: 'Recarga', monto: '+$100' },
		{ h: 'Ayer', que: 'Viaje en M1', monto: '−$13' },
	] as Mov[],
}

// — mapa —
const linea = (r: Ruta, a = 0, b = r.x.length - 1) => {
	let s = ''
	for (let k = a; k <= b; k++)
		s += `${k === a ? 'M' : 'L'}${r.x[k].toFixed(0)} ${r.y[k].toFixed(0)}`
	return s
}
const punto = (p: Punto, c: string, w: number) =>
	`<path d="M${p.x} ${p.y}h.01" stroke="${c}" stroke-width="${w}"/>`
function encuadra(P: Punto[], margen: number) {
	const xs = P.map((p) => p.x),
		ys = P.map((p) => p.y),
		x0 = Math.min(...xs),
		x1 = Math.max(...xs),
		y0 = Math.min(...ys),
		y1 = Math.max(...ys)
	const W = mapa.clientWidth || 370,
		H = mapa.clientHeight || 230,
		e = Math.max(
			(x1 - x0) / (W - margen * 2),
			(y1 - y0) / (H - margen * 2),
			2.2,
		)
	mapa.setAttribute(
		'viewBox',
		`${(x0 + x1 - W * e) / 2} ${(y0 + y1 - H * e) / 2} ${W * e} ${H * e}`,
	)
	return e
}
function pintaMapa() {
	const capa = mapa.querySelector('#capa')!,
		o = opciones[sel]
	mapa.toggleAttribute(
		'hidden',
		!['forma', 'opciones', 'guia'].includes(pant) ||
			(pant === 'opciones' && !o),
	)
	mapa.classList.toggle('red', pant === 'forma')
	if (pant === 'forma' || !o) {
		mapa.setAttribute('aria-label', 'Mapa de las líneas de Matla')
		capa.innerHTML = ''
		encuadra(
			[
				{ x: -9500, y: -4200 },
				{ x: 9500, y: 4200 },
			],
			0,
		)
		return
	}
	const enfoca = pant === 'guia' ? guia(o)[paso]?.p : undefined,
		P: Punto[] = [],
		enf: Punto[] = []
	let halo = '',
		trazo = '',
		marcas = '',
		plac = ''
	const letras: [Punto, string, string][] = []
	o.pasos.forEach((p) => {
		const q: Punto[] = []
		if (p.k === 'camina') {
			q.push(p.de, p.a)
			trazo += `<path d="M${p.de.x} ${p.de.y}L${p.a.x} ${p.a.y}" stroke="#0F1C2E" stroke-width="4" stroke-dasharray="0.1 8"/>`
		}
		if (p.k === 'viaja') {
			const r = M.rutas[p.r],
				a = r.si[p.i],
				b = r.si[p.j],
				d = linea(r, a, b)
			for (let k = a; k <= b; k++) q.push({ x: r.x[k], y: r.y[k] })
			halo += `<path d="${d}" stroke="#fff" stroke-width="10"/>`
			trazo += `<path d="${d}" stroke="${r.color}" stroke-width="6"/>`
			for (const f of [q[0], q[q.length - 1]])
				marcas += punto(f, '#0F1C2E', 13) + punto(f, '#fff', 7)
			letras.push([q[q.length >> 1], r.cod, r.color])
		}
		P.push(...q)
		if (p === enfoca) enf.push(...q)
	})
	const e = encuadra(enf.length ? enf : P, 34)
	for (const [p, c, k] of letras) {
		const w = (c.length * 8.5 + 14) * e
		plac += `<rect x="${p.x - w / 2}" y="${p.y - 11 * e}" width="${w}" height="${22 * e}" rx="${6 * e}" fill="${k}" stroke="#fff" stroke-width="2"/><text x="${p.x}" y="${p.y + 5 * e}" font-size="${14 * e}" fill="${k === '#F2A100' ? '#0F1C2E' : '#fff'}">${c}</text>`
	}
	capa.innerHTML =
		halo +
		trazo +
		marcas +
		punto(P[0], '#0F1C2E', 17) +
		punto(P[0], '#fff', 7) +
		punto(P[P.length - 1], '#fff', 22) +
		punto(P[P.length - 1], '#00805A', 17) +
		plac
	mapa.setAttribute('aria-label', `Mapa de la ruta de ${v.de!.n} a ${v.a!.n}`)
}

// — viaje —
const CAMPOS: Record<Campo, string> = {
	de: 'Desde',
	a: 'Hasta',
	parada: 'Parada',
}
const boton = (c: Campo) =>
	`<button class="lugar" data-elige="${c}"><small>${CAMPOS[c]}</small><b>${v[c]?.n ?? 'Elige un lugar'}</b></button>`
const forma =
	() => `<h2 tabindex="-1">¿A dónde vas?</h2><div class="deA">${boton('de')}${boton('a')}<button class="cambia" data-act="cambia" aria-label="Cambiar origen y destino">${IC.cambia}</button></div>
<div class="fila"><label>Día<select id="dia">${DIAS.map((d) => `<option value="${d}"${d === v.dia ? ' selected' : ''}>${d[0].toUpperCase() + d.slice(1)}</option>`).join('')}</select></label><label>Sales a las<input id="hora" type="time" required value="${hhmm(v.t)}"></label></div>
<label>Pasaje<select id="tarifa"><option value="13">General, $13</option><option value="6.5"${v.tarifa === 6.5 ? ' selected' : ''}>Estudiante o persona mayor, $6.50</option></select></label>
<button class="boton grande ancho" data-act="busca">Buscar ruta</button>`

function lista(q: string) {
	const s = plano(q.trim()),
		base =
			campo === 'parada'
				? L.map((l, i) => [l, i] as const).filter(([l]) => !l.poi)
				: L.map((l, i) => [l, i] as const)
	const nota = (l: Lugar, i: number) =>
		claves[i].startsWith(s)
			? 0
			: claves[i].includes(' ' + s)
				? 1
				: claves[i].includes(s)
					? 2
					: 3
	const hay = (
		s
			? base.filter(
					([l, i]) =>
						claves[i].includes(s) ||
						plano(l.cerca).includes(s) ||
						l.cods.some((c) => plano(c) === s),
				)
			: base.filter(([l]) => l.poi || campo === 'parada')
	)
		.map(([l, i]) => ({
			l,
			i,
			k: (s ? nota(l, i) * 1000 : 0) - (l.poi ? 500 : 0) - l.cods.length,
		}))
		.sort((a, b) => a.k - b.k)
	return {
		n: hay.length,
		html:
			hay
				.slice(0, 28)
				.map(
					({ l, i }) =>
						`<li><button data-l="${i}"><b>${l.n}</b>${l.poi ? '' : `<small>${l.cods.slice(0, 5).join(', ')}${l.cods.length > 5 ? ` y ${l.cods.length - 5} más` : ''}. Cerca de ${l.cerca}</small>`}</button></li>`,
				)
				.join('') ||
			'<li class="vacio">No encontramos ese lugar. Prueba con una calle o la clave de una línea.</li>',
	}
}
const elige = () =>
	`<div class="alto"><button class="atras" data-act="volver">Volver</button><h2 tabindex="-1">${{ de: '¿Desde dónde sales?', a: '¿A dónde vas?', parada: 'Busca tu parada' }[campo]}</h2></div><label class="oculto" for="q">Lugar, calle o línea</label><input id="q" type="search" placeholder="Lugar, calle o línea" autocomplete="off"><ul class="lugares" id="lugares">${lista('').html}</ul>`

const visibles = (o: Opcion) =>
	o.pasos.filter((p) => !(p.k === 'camina' && dur(p.t0, p.t1) < 1 && p.m < 40))
const metros = (m: number) => `${Math.max(10, Math.round(m / 10) * 10)} m`
const cadaTxt = (x: number) => `Pasa cada ${Math.max(1, Math.round(x))} min`
function renglon(p: Paso) {
	if (p.k === 'camina')
		return `<li>${IC.camina}<div><b>Camina ${mins(p.t0, p.t1)}</b><span>${metros(p.m)} hasta ${p.hasta}</span></div></li>`
	const r = M.rutas[p.r]
	if (p.k === 'espera')
		return `<li>${IC.espera}<div><b>Espera ${mins(p.t0, p.t1)}</b><span>${cadaTxt(p.cada)}</span></div></li>`
	return `<li>${placa(r)}<div><b>${r.ln ? 'Viaja' : 'Tren'} ${mins(p.t0, p.t1)} hacia ${r.hacia}</b><span>Sube en ${r.nom[p.i]}, ${hhmm(p.t0)}</span><span>Baja en ${r.nom[p.j]}, ${hhmm(p.t1)}</span>${r.ln ? lleno(ocupacion(r.ln, v.dia, p.t0)) : ''}</div></li>`
}
const paga = (o: Opcion) =>
	o.pagos
		? pesos(o.pagos * v.tarifa) + (o.tren ? ' más tren' : '')
		: o.tren
			? 'Solo tren'
			: 'Gratis'
function etiqueta(o: Opcion) {
	const solo = (f: (x: Opcion) => number) =>
		opciones.every((x) => x === o || f(x) > f(o))
	return solo((x) => Math.floor(x.t1))
		? 'La más rápida'
		: solo((x) => x.viajes)
			? 'Menos transbordos'
			: solo((x) => Math.round(x.anda))
				? 'Caminas menos'
				: ''
}
const opcs =
	() => `<div class="alto"><button class="atras" data-act="volver">Cambiar</button><h2 tabindex="-1">${v.de!.n} a ${v.a!.n}</h2><p>${v.dia[0].toUpperCase() + v.dia.slice(1)}, sales a las ${hhmm(opciones[0]?.t0 ?? v.t)}</p></div>
${falta ? `<p class="nota">${falta}</p>` : ''}${opciones
		.map(
			(
				o,
				i,
			) => `<section class="op${i === sel ? ' si' : ''}"><button data-op="${i}" aria-expanded="${i === sel}"><span class="placas">${
				o.pasos
					.filter((p) => p.k === 'viaja')
					.map((p) => placa(M.rutas[p.r]))
					.join('') || IC.camina
			}</span><strong>${dur(o.t0, o.t1)} min</strong><span class="det">${etiqueta(o) ? `<em>${etiqueta(o)}</em>` : ''}Llegas ${hhmm(o.t1)}</span><span class="pre">${paga(o)}</span></button>
${i === sel ? `<ol class="paso">${visibles(o).map(renglon).join('')}</ol>${o.pagos > 1 ? `<p class="nota">Pagas ${o.pagos} pasajes porque el viaje pasa de los 90 minutos de transbordo.</p>` : ''}${o.tren ? '<p class="nota">El tren El Insurgente se paga aparte. Su tarifa no está incluida y su horario es aproximado.</p>' : ''}<button class="boton grande ancho" data-act="inicia">Iniciar viaje</button>` : ''}</section>`,
		)
		.join('')}`

function guia(
	o: Opcion,
): { p: Paso; tit: string; sub: string; mas?: string }[] {
	return visibles(o).map((p) => {
		if (p.k === 'camina')
			return {
				p,
				tit: `Camina a ${p.hasta}`,
				sub: `${metros(p.m)}, ${mins(p.t0, p.t1)}`,
			}
		const r = M.rutas[p.r]
		if (p.k === 'espera')
			return {
				p,
				tit: `Espera ${r.ln ? 'la línea ' + r.cod : 'el tren'} hacia ${r.hacia}`,
				sub: `En ${r.nom[p.i]}. ${cadaTxt(p.cada)}`,
			}
		const n = p.j - p.i,
			medio = r.nom.slice(p.i + 1, p.j)
		return {
			p,
			tit: `Baja en ${r.nom[p.j]}`,
			sub: `${n === 1 ? 'Es la siguiente parada' : `Faltan ${n} paradas`}, ${mins(p.t0, p.t1)}`,
			mas: medio.length
				? `<details><summary>Ver paradas</summary><ol>${medio.map((x) => `<li>${x}</li>`).join('')}</ol></details>`
				: '',
		}
	})
}
function guiaH() {
	const o = opciones[sel],
		G = guia(o),
		g = G[paso],
		barra = `<div class="avance" aria-hidden="true">${G.map((_, i) => `<i${i < paso ? ' class="ya"' : i === paso ? ' class="hoy"' : ''}></i>`).join('')}</div>`
	if (!g)
		return `<h2 tabindex="-1">Llegaste a ${v.a!.n}</h2><p>El viaje planeado dura ${dur(o.t0, o.t1)} minutos y termina a las ${hhmm(o.t1)}.</p><button class="boton grande ancho" data-act="otro">Planear otro viaje</button><button class="sec" data-act="antes">Regresar un paso</button>`
	return `${barra}<p>Paso ${paso + 1} de ${G.length}</p><h2 tabindex="-1" class="instr">${g.p.k === 'camina' ? '' : placa(M.rutas[g.p.r])}${g.tit}</h2><p class="sub">${g.sub}</p><p class="hora">${hhmm(g.p.t1)}<small>${g.p.k === 'espera' ? 'Sale' : 'Llegas'}, según el plan</small></p>
<button class="boton grande ancho" data-act="sigue">${paso === G.length - 1 ? 'Ya llegué' : 'Siguiente paso'}</button><div class="fila"><button class="sec" data-act="${paso ? 'antes' : 'volver'}">${paso ? 'Paso anterior' : 'Ver opciones'}</button><button class="sec" data-act="avisa">Avisar a alguien</button></div>${paso ? '<button class="sec" data-act="volver">Salir del viaje</button>' : ''}<p id="avisado"></p>${g.mas ?? ''}`
}

// — paradas, tarjeta y avisos —
function proximas() {
	const { dia, t: ahoraT } = ahora(),
		p = v.parada!
	const F = p.pasa
		.filter(([k, i]) => i < M.rutas[k].nodo.length - 1)
		.map(([k, i]) => ({
			r: M.rutas[k],
			h: llegadas(M.rutas[k], k, i, dia, ahoraT),
		}))
		.sort((a, b) => (a.h[0] ?? 9999) - (b.h[0] ?? 9999))
	const cuando = (x: number) =>
		x - ahoraT < 1
			? 'Llegando'
			: x - ahoraT < 60
				? `${Math.floor(x - ahoraT)} min`
				: hhmm(x)
	return (
		F.map(
			({ r, h }) =>
				`<li>${placa(r)}<div><b>${r.hacia[0].toUpperCase() + r.hacia.slice(1)}</b>${r.ln && h.length ? lleno(ocupacion(r.ln, dia, h[0])) : ''}</div><p>${h.length ? `<strong>${cuando(h[0])}</strong>${h[1] ? `<small>luego ${cuando(h[1])}</small>` : ''}` : '<small>Sin más salidas hoy</small>'}</p></li>`,
		).join('') ||
		'<li class="vacio">Aquí termina el recorrido. Solo bajan pasajeros.</li>'
	)
}
const paradas = () =>
	`<h2 tabindex="-1">Próximas llegadas</h2><button class="lugar solo" data-elige="parada"><small>Cambiar parada</small><b>${v.parada!.n}</b></button><p class="nota">Llegadas y cupo simulados con la frecuencia de cada línea. No es información en vivo.</p><ul class="llegan" id="llegan">${proximas()}</ul>`

const resta = () => {
	const s = Math.max(0, Math.ceil((t.vence - Date.now()) / 1000))
	return { s, txt: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
}
function tarj() {
	const { s, txt } = resta()
	return `<h2 tabindex="-1">Tu tarjeta</h2><div class="plast">${tarjeta('g')}</div><p class="saldo"><span>Saldo de ejemplo</span><strong>$${t.saldo.toFixed(2)}</strong></p>
<div class="trans${s ? '' : ' fin'}">${s ? `<p>Transbordos incluidos por</p><strong id="cuenta" role="timer">${txt}</strong><i><b id="barra" style="width:${s / 54}%"></b></i>` : '<p>Sin transbordo activo</p><span>Tu próximo abordaje cuesta $13 e incluye 90 minutos de transbordos.</span>'}</div>
<button class="boton grande ancho" data-act="aborda">${s ? 'Simular transbordo, $0' : 'Simular viaje, $13'}</button>${s ? '<button class="sec" data-act="vence">Simular que pasaron 90 minutos</button>' : ''}<p class="nota" id="tnota"${t.nota ? '' : ' hidden'}>${t.nota}</p>
<h3>Movimientos de ejemplo</h3><ul class="movs">${t.movs
		.slice(0, 8)
		.map(
			(m) =>
				`<li><div><b>${m.que}</b><small>${m.h}</small></div><span>${m.monto}</span></li>`,
		)
		.join('')}</ul>`
}
const AVISOS: [string[], string, string, string][] = [
	[
		['M3'],
		'Desvío por obra',
		'La M3 no se detiene en dos paradas del centro. Camina a la siguiente, a unos 300 metros.',
		'Hoy, de 10:00 a 16:00',
	],
	[
		['M2', 'S1'],
		'Más autobuses por el tianguis',
		'Los lunes salen unidades extra hacia Metepec.',
		'Lunes, de 08:00 a 17:00',
	],
	[
		['M1'],
		'Retrasos de 10 minutos',
		'Hay un choque sobre Paseo Tollocan. La M4 funciona con normalidad.',
		'Publicado a las 07:42',
	],
	[
		['M5'],
		'Elevador en reparación',
		'Si usas silla de ruedas, pide apoyo al personal para subir por la rampa.',
		'Hasta el viernes',
	],
]
const avis = () =>
	`<h2 tabindex="-1">Avisos</h2><p class="nota">Son ejemplos. Ninguno está pasando.</p><ul class="avs">${AVISOS.map(([c, tit, tx, h]) => `<li><div class="placas">${c.map((x) => placa(M.rutas.find((r) => r.cod === x)!)).join('')}<span>Ejemplo</span></div><h3>${tit}</h3><p>${tx}</p><small>${h}</small></li>`).join('')}</ul>`

// — pantallas —
const TABS: [Pant, string, string][] = [
	['forma', 'Viaje', IC.viaje],
	['paradas', 'Paradas', IC.paradas],
	['tarjeta', 'Tarjeta', IC.tarjeta],
	['avisos', 'Avisos', IC.avisos],
]
let ultimo: Pant = 'forma'
const HTML: Record<Pant, () => string> = {
	forma,
	elige,
	opciones: opcs,
	guia: guiaH,
	paradas,
	tarjeta: tarj,
	avisos: avis,
}
function ve(p: Pant, foco: string | null = 'h2') {
	pant = p
	const tab =
		p === 'elige'
			? campo === 'parada'
				? 'paradas'
				: 'forma'
			: ['opciones', 'guia'].includes(p)
				? 'forma'
				: p
	if (tab === 'forma') ultimo = p === 'elige' ? 'forma' : p
	cont.innerHTML = HTML[p]()
	cont.className = `cont ${p}`
	$('#tabs')
		.querySelectorAll('button')
		.forEach((b) =>
			b.dataset.tab === tab
				? b.setAttribute('aria-current', 'page')
				: b.removeAttribute('aria-current'),
		)
	pintaMapa()
	if (!foco) return
	cont.scrollTop = 0
	if (app.getBoundingClientRect().top < 0)
		app.scrollIntoView({ behavior: 'instant' })
	cont.querySelector<HTMLElement>(foco)?.focus({ preventScroll: true })
}
const di = (s: string) => {
	aviso.textContent = ''
	requestAnimationFrame(() => (aviso.textContent = s))
}
function busca() {
	falta = ''
	sel = 0
	opciones = []
	if (!v.de || !v.a) falta = 'Elige de dónde sales y a dónde vas.'
	if (falta) return di(falta)
	const t0 = Math.max(v.t, ABRE)
	opciones = planear(M, v.de!, v.a!, v.dia, t0)
	if (!opciones.length)
		falta =
			Math.hypot(v.de!.x - v.a!.x, v.de!.y - v.a!.y) < 30
				? 'Ya estás ahí. Elige otro destino.'
				: v.t > CIERRA - 120 && planear(M, v.de!, v.a!, v.dia, 480).length
					? `A esa hora ya no alcanzas a llegar. El servicio empieza a las ${hhmm(ABRE)}.`
					: 'No hay ruta con tres camiones o menos entre estos lugares.'
	else if (v.t < ABRE)
		falta = `El servicio empieza a las ${hhmm(ABRE)}. Calculamos el viaje desde esa hora.`
	ve('opciones')
	di(
		opciones.length
			? `${opciones.length === 1 ? 'Una opción' : opciones.length + ' opciones'}. La primera tarda ${dur(opciones[0].t0, opciones[0].t1)} minutos. ${falta}`
			: falta,
	)
}
async function avisa() {
	const o = opciones[sel],
		texto = `Voy de ${v.de!.n} a ${v.a!.n} en ${o.pasos.flatMap((p) => (p.k === 'viaja' ? [M.rutas[p.r].cod] : [])).join(' y ') || 'camino a pie'}. Llego a las ${hhmm(o.t1)}. (Mensaje de prueba del prototipo de Matla)`
	let r = ''
	try {
		if (navigator.share) await navigator.share({ text: texto })
		else {
			await navigator.clipboard.writeText(texto)
			r = 'Mensaje copiado. Pégalo donde quieras.'
		}
	} catch (e) {
		if ((e as Error).name !== 'AbortError') r = `Copia este mensaje: ${texto}`
	}
	const n = document.querySelector('#avisado')
	if (n) n.textContent = r
	di(r)
}
const ACT: Record<string, () => void> = {
	cambia: () => {
		;[v.de, v.a] = [v.a, v.de]
		ve('forma', '.cambia')
		di(`Desde ${v.de?.n}, hasta ${v.a?.n}`)
	},
	busca,
	volver: () =>
		ve(
			pant === 'guia'
				? 'opciones'
				: pant === 'elige' && campo === 'parada'
					? 'paradas'
					: 'forma',
		),
	inicia: () => {
		paso = 0
		ve('guia')
	},
	sigue: () => {
		paso++
		ve('guia')
	},
	antes: () => {
		paso--
		ve('guia')
	},
	otro: () => ve('forma'),
	avisa,
	aborda: () => {
		const activo = resta().s > 0
		if (!activo && t.saldo < 13)
			t.nota =
				'No te alcanza el saldo. Puedes pagar con efectivo o tarjeta bancaria.'
		else {
			if (!activo) {
				t.saldo -= 13
				t.vence = Date.now() + 90 * 60000
			}
			t.movs.unshift({
				h: 'Ahora',
				que: activo ? 'Transbordo a M4' : 'Viaje en M1',
				monto: activo ? '$0' : '−$13',
			})
			t.nota = activo
				? 'Transbordo sin costo.'
				: 'Pagaste $13. Tienes 90 minutos para transbordar.'
		}
		ve('tarjeta', null)
		cont
			.querySelector<HTMLElement>('[data-act=aborda]')!
			.focus({ preventScroll: true })
		di(t.nota)
	},
	vence: () => {
		t.vence = 0
		t.nota = ''
		ve('tarjeta', null)
		cont
			.querySelector<HTMLElement>('[data-act=aborda]')!
			.focus({ preventScroll: true })
		di('Se terminó el tiempo de transbordo.')
	},
}

cont.onclick = (e) => {
	const b = (e.target as HTMLElement).closest('button')
	if (!b) return
	const d = b.dataset
	if (d.act) ACT[d.act]()
	else if (d.elige) {
		campo = d.elige as Campo
		ve('elige', '#q')
	} else if (d.op) {
		sel = +d.op
		ve('opciones', null)
		cont.querySelector<HTMLElement>(`[data-op="${sel}"]`)!.focus()
	} else if (d.l) {
		v[campo] = L[+d.l]
		const c = campo
		ve(c === 'parada' ? 'paradas' : 'forma', `[data-elige=${c}]`)
	}
}
cont.oninput = (e) => {
	const x = e.target as HTMLInputElement
	if (x.id === 'q') {
		const r = lista(x.value)
		$('#lugares').innerHTML = r.html
		di(r.n === 1 ? 'Un resultado' : `${r.n} resultados`)
	}
	if (x.id === 'dia') v.dia = DIAS.find((d) => d === x.value) ?? v.dia
	if (x.id === 'tarifa') v.tarifa = +x.value
	if (x.id === 'hora' && x.value) {
		const [h, m] = x.value.split(':').map(Number)
		v.t = h * 60 + m
	}
}
cont.onkeydown = (e) => {
	if (pant !== 'elige') return
	if (e.key === 'Escape') ACT.volver()
	if (e.key === 'Enter' && (e.target as HTMLElement).id === 'q') {
		e.preventDefault()
		cont.querySelector<HTMLElement>('#lugares button')?.click()
	}
}

async function abre() {
	try {
		const [red, res] = await Promise.all([
			json<Red>('/data/red.json'),
			json<{ poi: Poi[] }>('/data/resumen.json'),
		])
		M = motor(red)
		L = lugares(M, res.poi)
		claves = L.map((l) => plano(l.n))
		res.poi.forEach((p, i) => (porId[p.id] = L[i]))
	} catch {
		cont.innerHTML =
			'<p>No pudimos cargar la red.</p><button class="boton">Intentar de nuevo</button>'
		cont.querySelector('button')!.onclick = (e) => {
			e.stopPropagation()
			abre()
		}
		return
	}
	v.de = porId.centro
	v.a = porId.metepec
	v.parada =
		L.find((l) => l.n === 'Terminal Toluca' && !l.poi) ??
		L.reduce((a, b) => (b.cods.length > a.cods.length ? b : a))
	mapa.innerHTML = `<g id="fondo">${M.rutas
		.filter((_, k) => k % 2 === 0)
		.reverse()
		.map(
			(r) =>
				`<path d="${linea(r)}" stroke="${r.color}"${r.cod[0] === 'M' ? ' class="tr"' : ''}/>`,
		)
		.join('')}</g><g id="capa"></g>`
	$('#tabs').innerHTML = TABS.map(
		([p, n, i]) => `<button data-tab="${p}">${i}${n}</button>`,
	).join('')
	$('#tabs').onclick = (e) => {
		const p = (e.target as HTMLElement).closest('button')?.dataset.tab as
			| Pant
			| undefined
		if (p)
			ve(
				p === 'forma' &&
					pant !== 'opciones' &&
					pant !== 'guia' &&
					pant !== 'elige'
					? ultimo
					: p,
			)
	}
	$('#ejemplos').onclick = (e) => {
		const d = (e.target as HTMLElement).dataset
		if (!d.de) return
		v.de = porId[d.de]
		v.a = porId[d.a!]
		if (v.t < ABRE || v.t > 1200) v.t = 480
		busca()
		if (app.getBoundingClientRect().top > innerHeight / 3) app.scrollIntoView()
	}
	ve('forma', null)
	addEventListener('resize', pintaMapa)
	setInterval(() => {
		if (pant === 'paradas') $('#llegan').innerHTML = proximas()
	}, 15000)
	setInterval(() => {
		if (pant !== 'tarjeta' || !document.querySelector('#cuenta')) return
		const { s, txt } = resta()
		if (!s) return ve('tarjeta', null)
		$('#cuenta').textContent = txt
		$('#barra').style.width = `${s / 54}%`
	}, 1000)
}
abre()
