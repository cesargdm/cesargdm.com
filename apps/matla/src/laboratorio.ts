import type { FeatureCollection } from 'geojson'
import * as maplibregl from 'maplibre-gl'
import trabajador from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

import { Capa } from './capa'
import {
	type Corridas,
	type Hoy,
	type Red,
	hhmm,
	json,
	n0,
	puntos,
	trazos,
	trazosHoy,
} from './datos'
import { ambiente, estilo, noche } from './estilo'
import type { NombreRed, Pedido } from './lab.worker'
import { marca } from './marca'
import { type Escenario, LAPSO, PROPUESTA, type Resultado } from './motor'

maplibregl.setWorkerUrl(trabajador)
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const INI = 285,
	FIN = 1455,
	quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
type Control = {
	k: 'frecuencia' | 'demanda' | 'trafico' | 'cupo'
	n: string
	min: number
	max: number
	f: (x: number) => string
	matla?: true
}
const por = (x: number) =>
	x === 1
		? 'como está'
		: `${x > 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)} %`
const CONTROLES: Control[] = [
	{ k: 'frecuencia', n: 'Salidas de autobuses', min: 0.5, max: 1.6, f: por },
	{ k: 'demanda', n: 'Pasajeros', min: 0.6, max: 1.6, f: por },
	{
		k: 'trafico',
		n: 'Tiempo en calles con tráfico',
		min: 0.8,
		max: 1.8,
		f: por,
	},
	{ k: 'cupo', n: 'Tamaño de los autobuses', min: 0.6, max: 1.4, f: por },
]
const CASOS: [string, NombreRed, Partial<Escenario>][] = [
	['Como se propone', 'matla', {}],
	['Lluvia fuerte', 'matla', { trafico: 1.4 }],
	['Lluvia, sin carriles', 'matla', { trafico: 1.4, carriles: false }],
	['Con la mitad de salidas', 'matla', { frecuencia: 0.5 }],
	['Día de Buen Fin', 'matla', { demanda: 1.4 }],
	['Lluvia hoy', 'hoy', { trafico: 1.4 }],
]

async function main() {
	$('#marca').innerHTML = marca()
	const u = new URLSearchParams(location.search)
	const lee = (k: Control) => {
		const v = Number(u.get(k.k))
		return u.has(k.k) && v >= k.min && v <= k.max ? v : 1
	}
	const [red, hoy, res] = await Promise.all([
		json<Red>('/data/red.json'),
		json<Hoy>('/data/hoy.json'),
		json<{
			dias: { martes: { min: number; dejados: number } }
			costos: {
				unit: {
					bus: Record<string, number>
					kwh: Record<string, number>
					mant: Record<string, number>
					energia: number
					conductor: number
					admin: number
					jornada: number
					reserva: number
					cargador_patio: number
				}
				opex_total: number
			}
		}>('/data/resumen.json'),
	])
	const Tm = trazos(red),
		Th = [...trazosHoy(hoy), ...Tm.slice(-2)],
		porI = [...red.lines].sort((a, b) => a.i - b.i),
		U = res.costos.unit
	let que: NombreRed = u.get('red') === 'hoy' ? 'hoy' : 'matla',
		t = Math.min(FIN, Math.max(INI, Number(u.get('hora') ?? 7.3) * 60 || 438)),
		play = !quieto,
		listo = false
	let e: Escenario = {
		...PROPUESTA,
		...Object.fromEntries(CONTROLES.map((c) => [c.k, lee(c)])),
		carriles: u.get('carriles') !== '0',
		cerrada: porI.findIndex((l) => l.code === u.get('cerrada')),
	}

	const map = new maplibregl.Map({
		container: 'mapa',
		style: estilo(),
		center: [-99.625, 19.293],
		zoom: innerWidth < 900 ? 9.9 : 11.3,
		pitch: 40,
		bearing: -8,
		minZoom: 9,
		maxZoom: 18,
		maxPitch: 72,
		maxBounds: [
			[-100.35, 18.75],
			[-98.95, 19.85],
		],
		attributionControl: { compact: true },
		canvasContextAttributes: { antialias: true },
	})
	const capa = new Capa(Tm)
	await new Promise<void>((ok) => map.once('style.load', () => ok()))
	const lin = (geo: number[], p: object) => ({
		type: 'Feature' as const,
		properties: p,
		geometry: { type: 'LineString' as const, coordinates: puntos(geo) },
	})
	const fc = (features: FeatureCollection['features']): FeatureCollection => ({
		type: 'FeatureCollection',
		features,
	})
	map.addSource('l-matla', {
		type: 'geojson',
		data: fc(
			[...red.lines]
				.reverse()
				.map((l) =>
					lin(l.geo[0], { i: l.i, c: l.color, w: l.sector === 'M' ? 2.4 : 1 }),
				),
		),
	})
	map.addSource('l-hoy', {
		type: 'geojson',
		data: fc(hoy.geo.map((g) => lin(g, { c: '#D0492C', w: 0.8 }))),
	})
	const capaLinea = (id: string, op: number) =>
		map.addLayer(
			{
				id,
				type: 'line',
				source: id,
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: {
					'line-color': ['get', 'c'],
					'line-opacity': op,
					'line-width': [
						'interpolate',
						['exponential', 1.4],
						['zoom'],
						9,
						['*', 0.8, ['get', 'w']],
						13,
						['*', 1.9, ['get', 'w']],
						18,
						['*', 6, ['get', 'w']],
					],
				},
			},
			'edificios',
		)
	capaLinea('l-matla', 0.4)
	capaLinea('l-hoy', 0.13)
	map.addLayer(capa)
	map.moveLayer('lugar')

	// — cálculo en otro hilo: solo importa la respuesta al último cambio —
	const w = new Worker(new URL('./lab.worker.ts', import.meta.url), {
		type: 'module',
	})
	const base: Partial<Record<NombreRed, Resultado>> = {}
	let id = 0,
		actual: Resultado | null = null
	const espera = new Map<
		number,
		(m: { r: Resultado; cor: Corridas; red: NombreRed; error?: string }) => void
	>()
	w.onmessage = ({ data }) => {
		for (const k of espera.keys()) if (k < data.id) espera.delete(k)
		espera.get(data.id)?.(data)
		espera.delete(data.id)
	}
	w.onerror = () => fallo()
	const fallo = () => {
		$('#datos').innerHTML =
			'<p>No se pudo calcular el escenario. Recarga la página.</p>'
		document.body.classList.remove('calcula')
	}
	const pide = (r: NombreRed, x: Escenario) =>
		new Promise<{
			r: Resultado
			cor: Corridas
			red: NombreRed
			error?: string
		}>((ok) => {
			espera.set(++id, ok)
			w.postMessage({ id, red: r, e: x } satisfies Pedido)
		})
	const calcular = async () => {
		document.body.classList.add('calcula')
		const m = await pide(que, e)
		document.body.classList.remove('calcula')
		if (m.error) return fallo()
		actual = m.r
		capa.T = m.red === 'matla' ? Tm : Th
		capa.c = m.cor
		listo = true
		resultados()
		map.triggerRepaint()
	}
	let reloj = 0
	const pronto = () => {
		clearTimeout(reloj)
		reloj = window.setTimeout(() => base.matla && calcular(), 90)
		url()
	}
	const url = () => {
		const p = new URLSearchParams()
		if (que === 'hoy') p.set('red', 'hoy')
		for (const c of CONTROLES) if (e[c.k] !== 1) p.set(c.k, String(e[c.k]))
		if (!e.carriles) p.set('carriles', '0')
		if (e.cerrada >= 0) p.set('cerrada', porI[e.cerrada].code)
		history.replaceState(null, '', p.size ? `?${p}` : location.pathname)
	}

	const costo = (r: Resultado) => {
		let op = 0,
			comprar = 0
		porI.forEach((l, i) => {
			const v = l.veh
			op +=
				(r.horasLinea[i] * U.jornada * U.conductor +
					r.kmLinea[i] * (U.kwh[v] * U.energia + U.mant[v])) *
				(1 + U.admin)
			comprar +=
				Math.ceil(r.flotaLinea[i] * (1 + U.reserva)) *
				(U.bus[v] + U.cargador_patio)
		})
		return { op, comprar }
	}
	const resultados = () => {
		const r = actual!,
			b = base.matla
		if (!b) return
		const esBase = r === b,
			k = costo(r),
			kb = costo(b),
			op = (x: number) => (res.costos.opex_total * x) / kb.op
		const f = (
			n: string,
			v: number,
			v0: number,
			fmt: (x: number) => string,
			menos = true,
		) => {
			const d = v0 ? (v - v0) / v0 : 0,
				q = Math.abs(d) < 0.015
			return `<div><dt>${n}</dt><dd>${fmt(v)}</dd>${esBase || !v0 ? '' : `<small class="${q ? '' : d < 0 === menos ? 'mejor' : 'peor'}">${q ? 'Igual' : `${d < 0 ? '▼' : '▲'} ${Math.round(Math.abs(d) * 100)} %`}</small>`}</div>`
		}
		const min = (x: number) => x.toFixed(1) + ' min',
			p = (x: number) => (x * 100).toFixed(1) + ' %'
		$('#datos').innerHTML =
			`<h2>${que === 'hoy' ? 'La red de hoy' : 'Matla'}<small>${esBase ? 'como se propone' : 'comparado con Matla como se propone'}</small></h2><dl>
      ${f('Viaje completo', r.min, b.min, min)}${f('Espera en paradas', r.espera, b.espera, min)}${f('No cupieron en el primero', r.dejados, b.dejados, p)}${f('Tardan más de una hora', r.mas60, b.mas60, p)}
      ${f('Autobuses en la calle', r.enRuta, b.enRuta, n0)}${que === 'matla' ? f('Operar un año', op(k.op), op(kb.op), (x) => n0(x) + ' M') + f('Comprar la flota', k.comprar, kb.comprar, (x) => n0(x) + ' M') : f('Kilómetros al día', r.km, b.km, n0)}
      ${r.sinViaje > b.sinViaje + 500 ? f('Se quedaron sin viaje', r.sinViaje, 0, n0) : f('Viajes al día', r.viajes, b.viajes, n0, false)}</dl>`
		const top = Math.max(...r.esperan, ...b.esperan) * 1.06,
			X = (i: number) => i * LAPSO + LAPSO / 2 - INI,
			d = (v: number[]) =>
				v
					.map(
						(y, i) =>
							`${i ? 'L' : 'M'}${X(i)} ${(68 - (y / top) * 66).toFixed(1)}`,
					)
					.join('')
		$('#curva').innerHTML =
			`<path d="${d(r.esperan)}V70H${X(0)}Z" fill="${que === 'hoy' ? '#D0492C' : '#00A878'}" opacity=".3"/><path d="${d(r.esperan)}" fill="none" stroke="${que === 'hoy' ? '#D0492C' : '#00A878'}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${esBase ? '' : `<path d="${d(b.esperan)}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`}`
		$('#ley').textContent =
			`Personas esperando en paradas. Máximo: ${n0(Math.max(...r.esperan))}${esBase ? '' : `, contra ${n0(Math.max(...b.esperan))} en la propuesta (línea punteada)`}`
	}

	const pinta = () => {
		document
			.querySelectorAll<HTMLElement>('#red button')
			.forEach((x) =>
				x.setAttribute('aria-pressed', String(x.dataset.r === que)),
			)
		$('#casos').innerHTML = CASOS.map(
			([n, r, x], i) =>
				`<button data-i="${i}" aria-pressed="${r === que && e.cerrada < 0 && (Object.keys(PROPUESTA) as (keyof Escenario)[]).every((k) => e[k] === { ...PROPUESTA, ...x }[k])}">${n}</button>`,
		).join('')
		$('#controles').innerHTML =
			CONTROLES.map(
				(c) =>
					`<label><span>${c.n}<output id="o-${c.k}" class="num">${c.f(e[c.k])}</output></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="0.1" value="${e[c.k]}"></label>`,
			).join('') +
			(que === 'matla'
				? `<label class="si"><input type="checkbox" id="carriles"${e.carriles ? ' checked' : ''}>Carriles exclusivos</label><label><span>Cerrar una línea</span><select id="cerrada"><option value="-1">Ninguna</option>${porI.map((l, i) => `<option value="${i}"${i === e.cerrada ? ' selected' : ''}>${l.code} ${l.name}</option>`).join('')}</select></label>`
				: '')
		map.setLayoutProperty(
			'l-matla',
			'visibility',
			que === 'matla' ? 'visible' : 'none',
		)
		map.setLayoutProperty(
			'l-hoy',
			'visibility',
			que === 'hoy' ? 'visible' : 'none',
		)
		map.setFilter('l-matla', ['!=', ['get', 'i'], e.cerrada])
	}
	$('#red').onclick = (ev) => {
		const r = (ev.target as HTMLElement).dataset.r as NombreRed | undefined
		if (r && r !== que) {
			que = r
			if (r === 'hoy') e = { ...e, carriles: true, cerrada: -1 }
			pinta()
			pronto()
		}
	}
	$('#casos').onclick = (ev) => {
		const i = (ev.target as HTMLElement).dataset.i
		if (i) {
			const [, r, x] = CASOS[Number(i)]
			que = r
			e = { ...PROPUESTA, ...x }
			pinta()
			pronto()
		}
	}
	const casos = () =>
		document
			.querySelectorAll('#casos [aria-pressed=true]')
			.forEach((x) => x.setAttribute('aria-pressed', 'false'))
	$('#controles').oninput = (ev) => {
		const x = ev.target as HTMLInputElement,
			c = CONTROLES.find((k) => k.k === x.dataset.k)
		if (c) {
			e = { ...e, [c.k]: Number(x.value) }
			$(`#o-${c.k}`).textContent = c.f(e[c.k])
		} else if (x.id === 'carriles') e = { ...e, carriles: x.checked }
		else {
			e = { ...e, cerrada: Number(x.value) }
			map.setFilter('l-matla', ['!=', ['get', 'i'], e.cerrada])
		}
		casos()
		pronto()
	}
	$('#copiar').onclick = async () => {
		await navigator.clipboard.writeText(location.href)
		$('#copiar').textContent = 'Enlace copiado'
		setTimeout(() => {
			$('#copiar').textContent = 'Copiar enlace a este escenario'
		}, 1800)
	}

	const rango = $<HTMLInputElement>('#rango'),
		boton = () => {
			$('#play').innerHTML =
				`<svg viewBox="0 0 20 20">${play ? '<path d="M4 3h4v14H4zM12 3h4v14h-4z"/>' : '<path d="M5 2.5 17 10 5 17.5z"/>'}</svg>`
			$('#play').setAttribute('aria-label', play ? 'Pausar' : 'Reproducir')
		}
	$('#play').onclick = () => {
		play = !play
		boton()
	}
	boton()
	$('#horas').innerHTML = [6, 9, 12, 15, 18, 21, 24]
		.map(
			(h) =>
				`<span style="left:${((h * 60 - INI) / (FIN - INI)) * 100}%">${h}h</span>`,
		)
		.join('')
	const pon = () => {
		$('#hora').textContent = hhmm(t)
		rango.value = String(t)
		$('#cur').style.left = `${((t - INI) / (FIN - INI)) * 100}%`
		const n = noche(t)
		capa.t = t
		capa.noche = n
		ambiente(map, n)
		document.body.classList.toggle('noche', n > 0.5)
		map.triggerRepaint()
	}
	rango.oninput = () => {
		t = Number(rango.value)
		pon()
	}
	let ant = performance.now()
	const cuadro = (h: number) => {
		const dt = Math.min(0.1, (h - ant) / 1000)
		ant = h
		if (play && listo && !document.hidden) {
			t += dt * 1.2
			if (t > FIN) t = INI
			pon()
		}
		requestAnimationFrame(cuadro)
	}

	pinta()
	pon()
	const m0 = await pide('matla', PROPUESTA)
	if (m0.error) return fallo()
	base.matla = m0.r
	const { min, dejados } = res.dias.martes,
		p1 = (x: number) => (x * 100).toFixed(1) + ' %'
	$('#margen').textContent =
		`Es menos preciso que la simulación detallada: con Matla sin cambios, aquí un viaje tarda ${m0.r.min.toFixed(1)} min y allá ${min.toFixed(1)}. Aquí ${p1(m0.r.dejados)} de la gente no cabe en el primer autobús y allá ${p1(dejados)}.`
	if (que === 'matla' && JSON.stringify(e) === JSON.stringify(PROPUESTA)) {
		actual = m0.r
		capa.c = m0.cor
		listo = true
		resultados()
		map.triggerRepaint()
	} else calcular()
	document.body.classList.add('listo')
	requestAnimationFrame(cuadro)
}
main().catch((e) => {
	console.error(e)
	$('#datos').innerHTML =
		'<p>No se pudo abrir el laboratorio. Recarga la página.</p>'
})
