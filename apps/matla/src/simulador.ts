import type * as GeoJSON from 'geojson'
import * as maplibregl from 'maplibre-gl'
import trabajador from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

import { Capa } from './capa'
import {
	BUS,
	DIAS,
	type Dia,
	type Linea,
	type Poi,
	type Red,
	abrir,
	bilineal,
	hhmm,
	json,
	latOf,
	leer,
	lngOf,
	n0,
	puntos,
	trazos,
} from './datos'
import { ambiente, estilo, noche } from './estilo'
import { cod, LOGO, marca } from './marca'

maplibregl.setWorkerUrl(trabajador)
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const q = new URLSearchParams(location.search)
const VIDEO = q.has('video')
const INI = 285,
	FIN = 1455
$('#am').innerHTML = LOGO + 'Matla'
if (VIDEO) document.body.classList.add('video')

type Sel =
	| { k: 'bus'; r: number }
	| { k: 'linea'; l: Linea }
	| { k: 'poi'; p: Poi }
	| { k: 'parada'; l: Linea; d: 0 | 1; i: number }
	| null

async function main() {
	const [red, res] = await Promise.all([
		json<Red>('/data/red.json'),
		json<{ dias: Record<string, Dia>; poi: Poi[] }>('/data/resumen.json'),
	])
	const T = trazos(red),
		porI: Linea[] = []
	for (const l of red.lines) porI[l.i] = l
	const aM = bilineal(red.bb, red.esq)
	const map = new maplibregl.Map({
		container: 'mapa',
		style: estilo(),
		center: [-99.625, 19.293],
		zoom: innerWidth < 820 ? 10.4 : 11.6,
		pitch: VIDEO ? 0 : 40,
		bearing: -8,
		minZoom: 9,
		maxZoom: 19,
		maxPitch: 72,
		maxBounds: [
			[-100.35, 18.75],
			[-98.95, 19.85],
		],
		attributionControl: { compact: true },
		canvasContextAttributes: { antialias: true, preserveDrawingBuffer: VIDEO },
		fadeDuration: VIDEO ? 0 : 200,
	})
	const capa = new Capa(T)
	let dia = Math.min(6, Math.max(0, Number(q.get('dia') ?? 1) || 0)),
		t = Math.min(FIN, Math.max(INI, Number(q.get('hora') ?? 7.4) * 60 || 444)),
		play = !VIDEO && !matchMedia('(prefers-reduced-motion: reduce)').matches,
		vel = 1,
		sel: Sel = null,
		sigue = false,
		sector = ''
	const cacheDias = new Map<number, Promise<ReturnType<typeof leer>>>()
	const cargar = (d: number) => {
		let p = cacheDias.get(d)
		if (!p) {
			p = abrir(`/data/dia${d}.bin`).then((b) => leer(b, T, aM, red.bb))
			p.catch(() => cacheDias.delete(d))
			cacheDias.set(d, p)
		}
		return p
	}
	const D = () => res.dias[DIAS[dia]]
	await new Promise<void>((ok) => map.once('style.load', () => ok()))

	const coleccion = (
		features: GeoJSON.Feature[],
	): GeoJSON.FeatureCollection => ({ type: 'FeatureCollection', features })
	const lin = (l: Linea, d: 0 | 1): GeoJSON.Feature => ({
		type: 'Feature',
		properties: { i: l.i, c: l.color, m: l.sector === 'M' ? 1 : 0 },
		geometry: { type: 'LineString', coordinates: puntos(l.geo[d]) },
	})
	map.addSource('red', {
		type: 'geojson',
		data: coleccion(
			[...red.lines].reverse().flatMap((l) => [lin(l, 0), lin(l, 1)]),
		),
	})
	map.addSource('tren', {
		type: 'geojson',
		data: coleccion([
			{
				type: 'Feature',
				properties: {},
				geometry: { type: 'LineString', coordinates: red.tren.xy },
			},
		]),
	})
	map.addSource('paradas', {
		type: 'geojson',
		data: coleccion(
			red.lines.flatMap((l) =>
				([0, 1] as const).flatMap((d) => {
					const p = puntos(l.geo[d])
					return l.si[d].map((v, i): GeoJSON.Feature => ({
						type: 'Feature',
						properties: {
							i: l.i,
							d,
							k: i,
							c: l.color,
							n: l.stops[d][i],
							m: l.sector === 'M' ? 1 : 0,
						},
						geometry: { type: 'Point', coordinates: p[v] },
					}))
				}),
			),
		),
	})
	const w = (a: number, b: number, c: number) =>
		['interpolate', ['exponential', 1.4], ['zoom'], 9, a, 13, b, 18, c] as never
	map.addLayer(
		{
			id: 'red',
			type: 'line',
			source: 'red',
			filter: ['==', ['get', 'm'], 0],
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: {
				'line-color': ['get', 'c'],
				'line-width': w(0.7, 1.8, 7),
				'line-opacity': 0.32,
			},
		},
		'edificios',
	)
	map.addLayer(
		{
			id: 'troncal',
			type: 'line',
			source: 'red',
			filter: ['==', ['get', 'm'], 1],
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: {
				'line-color': ['get', 'c'],
				'line-width': w(1.8, 4.5, 14),
				'line-opacity': 0.6,
			},
		},
		'edificios',
	)
	map.addLayer(
		{
			id: 'tren',
			type: 'line',
			source: 'tren',
			paint: {
				'line-color': '#8A1538',
				'line-width': w(1.4, 3, 8),
				'line-dasharray': [2, 1.4],
			},
		},
		'edificios',
	)
	map.addLayer({
		id: 'paradas',
		type: 'circle',
		source: 'paradas',
		minzoom: 13,
		paint: {
			'circle-radius': [
				'interpolate',
				['linear'],
				['zoom'],
				13,
				0.8,
				15,
				2.2,
				17,
				6,
			],
			'circle-color': '#fff',
			'circle-stroke-color': ['get', 'c'],
			'circle-stroke-width': [
				'interpolate',
				['linear'],
				['zoom'],
				13,
				0.6,
				17,
				2.5,
			],
		},
	})
	map.addSource('poi', { type: 'geojson', data: coleccion([]) })
	map.addLayer(
		{
			id: 'poi',
			type: 'circle',
			source: 'poi',
			paint: {
				'circle-color': '#00A878',
				'circle-opacity': 0.22,
				'circle-radius': [
					'interpolate',
					['linear'],
					['zoom'],
					10,
					['*', 0.28, ['sqrt', ['get', 'v']]],
					14,
					['*', 1.3, ['sqrt', ['get', 'v']]],
				],
				'circle-stroke-color': '#00A878',
				'circle-stroke-width': 1.2,
				'circle-stroke-opacity': 0.7,
				'circle-pitch-alignment': 'map',
			},
		},
		'red',
	)
	map.addLayer(capa)
	map.addLayer({
		id: 'poi-n',
		type: 'symbol',
		source: 'poi',
		minzoom: 10.5,
		layout: {
			'text-field': ['get', 'n'],
			'text-font': ['NotoSansMedium'],
			'text-size': 12,
			'text-offset': [0, 0.8],
			'text-anchor': 'top',
			'symbol-sort-key': ['-', 0, ['get', 'v']],
		},
		paint: {
			'text-color': '#00704E',
			'text-halo-color': '#fff',
			'text-halo-width': 1.6,
		},
	})
	map.moveLayer('lugar')

	// — paneles —
	$('#izq').innerHTML =
		`<header>${marca()}<a href="/">Conoce el proyecto</a></header>
  <div class="vivos num"><div><b id="v1">0</b><span>autobuses</span></div><div><b id="v2">0</b><span><i style="background:linear-gradient(90deg,#1769E0,#DB1F7F)"></i>a bordo</span></div><div><b id="v3">0</b><span><i style="background:#F28A0D"></i>en parada</span></div><div><b id="v4">0</b><span><i style="background:var(--tinta)"></i>caminando</span></div></div>
  <div class="buscar"><label class="oculto" for="b">Buscar línea, colonia o parada</label><input id="b" type="search" placeholder="Busca línea, colonia o parada" autocomplete="off"></div>
  <div class="filtros" role="group" aria-label="Zona">${[
		['', 'Todas'],
		['M', 'Troncales'],
		['N', 'Norte'],
		['O', 'Oriente'],
		['S', 'Sur'],
		['P', 'Poniente'],
		['C', 'Ciudad'],
	]
		.map(
			([k, n]) =>
				`<button data-s="${k}" aria-pressed="${k === ''}">${n}</button>`,
		)
		.join('')}</div><div id="lista"></div>`
	$('#capas').innerHTML =
		`<button data-c="gente" aria-pressed="true">Personas</button><button data-c="poi" aria-pressed="true">Zonas</button><button data-c="red" aria-pressed="true">Líneas</button>`
	$('#abajo').innerHTML =
		`<button id="play" aria-label="Pausar"></button><div class="reloj num"><b id="hora"></b><span id="fecha"></span></div>
  <div class="linea-t"><div class="cab-t"><div class="dias" role="group" aria-label="Día">${DIAS.map((d, i) => `<button data-d="${i}" aria-label="${d}">${innerWidth < 820 ? d[0].toUpperCase() : d[0].toUpperCase() + d.slice(1, 3)}</button>`).join('')}</div><div class="vel" role="group" aria-label="Velocidad">${[
		['0.0167', 'Real'],
		['0.33', '20×'],
		['1', '60×'],
		['4', '240×'],
	]
		.map(([v, n]) => `<button data-v="${v}">${n}</button>`)
		.join('')}</div></div>
  <div class="barra"><svg id="histo" preserveAspectRatio="none" viewBox="0 0 1170 36" aria-hidden="true"></svg><input id="rango" type="range" min="${INI}" max="${FIN}" step="1" aria-label="Hora del día"><div class="cursor" id="cur"></div><div class="horas num">${[6, 9, 12, 15, 18, 21, 24].map((h) => `<span style="left:${((h * 60 - INI) / (FIN - INI)) * 100}%">${h}h</span>`).join('')}</div></div></div>`
	const orden = red.lines
	const plano = (s: string) =>
		s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
	const idx = orden.map((l) =>
		plano([l.code, l.name, ...l.stops[0], ...l.stops[1]].join(' ')),
	)
	const lista = () => {
		const b = plano($<HTMLInputElement>('#b').value.trim()),
			h = Math.min(23, Math.floor(t / 60))
		const v = orden.filter(
			(l, i) => (!sector || l.sector === sector) && (!b || idx[i].includes(b)),
		)
		$('#lista').innerHTML = v.length
			? v
					.map(
						(l) =>
							`<button data-l="${l.i}"${sel?.k === 'linea' && sel.l === l ? ' class="sel"' : ''}>${cod(l)}<span>${l.name}</span><small class="num">${l.interv[DIAS[dia]][h] ? 'cada ' + Math.round(l.interv[DIAS[dia]][h]) + ' min' : ''}</small></button>`,
					)
					.join('')
			: '<p>Ninguna línea coincide. Prueba con otra colonia o calle.</p>'
	}
	const histo = () => {
		const v = D().por_hora,
			m = 140000
		$('#histo').innerHTML = v
			.map((x, h) => {
				const X = h * 60 - INI
				return X + 60 <= 0 || !x
					? ''
					: `<rect x="${Math.max(0, X) + 2}" y="${36 - (x / m) * 36}" width="${Math.min(56, 56 + X)}" height="${(x / m) * 36}" rx="3" fill="var(--verde)" opacity=".38"/>`
			})
			.join('')
	}
	let pedido = 0
	const setDia = async (d: number) => {
		const n = ++pedido
		const c = await cargar(d)
		if (n !== pedido && capa.c) return
		if (sel?.k === 'bus') {
			const { ln } = T[capa.c!.ld[sel.r]]
			elegir(ln ? { k: 'linea', l: ln } : null)
		}
		dia = d
		capa.c = c
		document
			.querySelectorAll<HTMLElement>('.dias button')
			.forEach((b) =>
				b.setAttribute('aria-pressed', String(Number(b.dataset.d) === d)),
			)
		histo()
		lista()
		panel()
		zonas()
		url()
	}
	const url = () => {
		if (!VIDEO)
			history.replaceState(
				null,
				'',
				`?dia=${dia}&hora=${(t / 60).toFixed(2)}${sel?.k === 'linea' ? '&linea=' + sel.l.code : ''}`,
			)
	}
	let hz = -1
	const zonas = () => {
		const h = Math.floor(t / 60),
			u = (t % 60) / 60
		;(map.getSource('poi') as maplibregl.GeoJSONSource).setData(
			coleccion(
				res.poi.map((p) => {
					const a = D().poi[p.id].llegan,
						v = (a[h] ?? 0) * (1 - u) + (a[h + 1] ?? 0) * u
					return {
						type: 'Feature',
						properties: { id: p.id, n: p.n, v },
						geometry: { type: 'Point', coordinates: p.c },
					}
				}),
			),
		)
	}

	// — selección —
	const caja = (l: Linea) => {
		const b = new maplibregl.LngLatBounds()
		for (const p of puntos(l.geo[0])) b.extend(p)
		return b
	}
	function elegir(s: Sel, mover = false) {
		sel = s
		sigue = s?.k === 'bus'
		capa.sel = s?.k === 'bus' ? s.r : -1
		const l =
			s?.k === 'linea' || s?.k === 'parada'
				? s.l
				: s?.k === 'bus'
					? T[capa.c!.ld[s.r]].ln
					: null
		capa.filtro = s?.k === 'linea' || s?.k === 'parada' ? l!.i : null
		for (const id of ['red', 'troncal'])
			map.setPaintProperty(
				id,
				'line-opacity',
				l
					? ['case', ['==', ['get', 'i'], l.i], s?.k === 'bus' ? 0.35 : 1, 0.08]
					: id === 'red'
						? 0.32
						: 0.6,
			)
		map.setFilter('paradas', l ? ['==', ['get', 'i'], l.i] : null)
		map.setLayerZoomRange('paradas', l ? 10.5 : 13, 24)
		document.body.classList.toggle('hay-panel', !!s)
		$('#izq').classList.remove('abierta')
		const chico = innerWidth < 820,
			pad = chico
				? { top: 130, bottom: innerHeight * 0.55, left: 30, right: 30 }
				: { top: 60, bottom: 180, left: 370, right: 390 }
		if (mover && s?.k === 'linea')
			map.fitBounds(caja(s.l), { padding: pad, duration: 1400, pitch: 30 })
		if (mover && s?.k === 'bus') {
			const c = capa.c!,
				[x, y, ux, uy] = capa.punto(T[c.ld[s.r]], capa.distancia(s.r, t))
			if (vel > 0.4) setVel(0.33)
			map.easeTo({
				center: [lngOf(x), latOf(y)],
				zoom: Math.max(map.getZoom(), 18),
				pitch: 60,
				bearing: (Math.atan2(ux, -uy) * 180) / Math.PI + 50,
				duration: 1400,
			})
		}
		if (mover && s?.k === 'poi')
			map.flyTo({ center: s.p.c, zoom: 14.2, pitch: 45, duration: 1600 })
		if (mover && s?.k === 'parada')
			map.flyTo({
				center: puntos(s.l.geo[s.d])[s.l.si[s.d][s.i]],
				zoom: 16.3,
				duration: 1400,
			})
		$('#der').scrollTop = 0
		lista()
		panel()
		url()
	}
	const barras = (v: number[], color: string) => {
		const m = Math.max(...v, 1),
			h = Math.floor(t / 60)
		return `<svg class="horabar" viewBox="0 0 190 64" preserveAspectRatio="none" role="img" aria-label="Ascensos por hora">${v
			.slice(5, 24)
			.map(
				(x, i) =>
					`<rect x="${i * 10 + 1}" y="${60 - (x / m) * 56}" width="8" height="${(x / m) * 56 + 0.5}" rx="1.5" fill="${color}" opacity="${i + 5 === h ? 1 : 0.4}"><title>${i + 5}:00, ${n0(x)} ascensos</title></rect>`,
			)
			.join('')}</svg>`
	}
	const ficha = (v: Linea['veh']) => {
		const b = BUS[v]
		return `<h3>${b.nombre}, ${b.tipo.toLowerCase()}</h3><dl class="spec num"><dt>Capacidad</dt><dd>${b.plazas} personas, ${b.asientos} sentadas</dd><dt>Batería</dt><dd>${b.kwh} kWh</dd><dt>Autonomía</dt><dd>${b.autonomia} km</dd><dt>Consumo</dt><dd>${b.consumo} kWh/km</dd><dt>Carga completa</dt><dd>${b.carga}</dd></dl>`
	}
	let paradaActual = -1,
		firma = ''
	function panel() {
		const el = $('#der'),
			c = capa.c
		if (!sel || !c || VIDEO) {
			el.hidden = true
			firma = ''
			return
		}
		el.hidden = false
		const x = `<button class="cerrar" data-x aria-label="Cerrar">×</button>`
		if (sel.k === 'bus') {
			const r = sel.r,
				tz = T[c.ld[r]],
				l = tz.ln
			const [k] = capa.tramo(r, t),
				d = capa.distancia(r, t),
				o = c.off[r]
			const nom = l
					? l.stops[tz.dir as 0 | 1]
					: tz.dir
						? [...red.tren.names].reverse()
						: red.tren.names,
				f = `b${r}`
			let km = 0,
				sub = 0
			for (let i = 0; i <= r; i++)
				if (c.veh[i] === c.veh[r] && c.ld[i] >> 1 === c.ld[r] >> 1) {
					const q = T[c.ld[i]]
					km += i === r ? d : q.d[q.d.length - 1]
					const n = c.off[i + 1] - c.off[i]
					for (let j = 0; j < (i === r ? k + 1 : n); j++)
						sub += c.suben[c.off[i] + j]
				}
			km /= 1000
			const q = c.carga[o + k],
				sig = c.arr[o + k + 1],
				b = l ? BUS[l.veh] : null,
				v = Math.max(
					0,
					(capa.distancia(r, t + 0.1) - capa.distancia(r, t - 0.1)) * 0.3,
				)
			if (firma !== f) {
				firma = f
				paradaActual = -1
				el.innerHTML = `${x}${l ? cod(l) : '<span class="cod" style="--c:#8A1538">Tren</span>'}<h2>${l ? `Unidad ${l.code}-${String(c.veh[r] + 1).padStart(3, '0')}` : 'El Insurgente'}</h2><p>Hacia ${nom.at(-1)}</p>
        <div style="--c:${l?.color ?? '#8A1538'}"><h3>Ocupación</h3><div class="medidor"><i id="oq"></i></div><p id="ot" class="num"></p></div>
        <div class="pares num"><div><b id="b1"></b><span>siguiente parada</span></div><div><b id="b2"></b><span>para llegar</span></div><div><b id="b3"></b><span>velocidad</span></div><div><b id="b4"></b><span>subieron hoy</span></div>${b ? `<div><b id="b5"></b><span>recorridos hoy</span></div><div><b id="b6"></b><span>batería</span></div>` : ''}</div>
        <button class="accion" data-seguir>Dejar de seguir</button>${l ? `<button class="accion sec" data-l="${l.i}">Ver línea ${l.code}</button>` : ''}
        ${l ? ficha(l.veh) : ''}<h3>Recorrido</h3><ul class="paradas" style="--c:${l?.color ?? '#8A1538'}">${nom.map((n, i) => `<li><button data-p="${i}"><span>${n}</span><small class="num">${hhmm(c.arr[o + i])}</small></button></li>`).join('')}</ul>`
			}
			const cap = b?.plazas ?? 719
			$('#oq').style.width = `${Math.min(100, (q / cap) * 100)}%`
			$('#ot').textContent = `${l ? q : '~' + n0(q)} personas de ${cap}`
			$('#b1').textContent = nom[k + 1]
			$('#b2').textContent =
				sig - t < 1
					? `${Math.max(0, Math.round((sig - t) * 60))} s`
					: `${Math.round(sig - t)} min`
			$('#b3').textContent = `${Math.round(v)} km/h`
			$('#b4').textContent = n0(sub)
			if (b) {
				$('#b5').textContent = `${km.toFixed(1)} km`
				const bat = Math.round(100 - (km * b.consumo * 100) / b.kwh)
				$('#b6').textContent = bat > 5 ? `${bat} %` : 'Toca recargar'
			}
			if (k !== paradaActual) {
				paradaActual = k
				el.querySelectorAll('.paradas button').forEach((e, i) =>
					e.classList.toggle('aqui', i === k + 1),
				)
			}
			return
		}
		const h = Math.floor(t / 60),
			f = `${sel.k}${sel.k === 'poi' ? sel.p.id : sel.l.i}${sel.k === 'parada' ? sel.d + '.' + sel.i : ''}|${dia}|${sel.k === 'parada' ? Math.floor(t * 4) : h}`
		if (f === firma) {
			if (sel.k === 'linea')
				$('#lb').textContent = String(enLinea(sel.l).length)
			return
		}
		firma = f
		if (sel.k === 'linea') {
			const l = sel.l,
				a = l.asc[DIAS[dia]]
			el.innerHTML = `${x}${cod(l)}<h2>${l.name}</h2><p>${l.sector === 'M' ? `Troncal, ${l.a} – ${l.b}` : `${Math.round(l.lane * 100)} % del recorrido en carril exclusivo`}</p>
      <div class="pares num"><div><b id="lb">${enLinea(l).length}</b><span>autobuses en calle</span></div><div><b>${l.interv[DIAS[dia]][Math.min(23, h)]} min</b><span>entre autobuses</span></div><div><b>${n0(a[0])}</b><span>ascensos el ${DIAS[dia]}</span></div><div><b>${l.flota[DIAS[dia]]}</b><span>unidades asignadas</span></div><div><b>${l.km[0]} km</b><span>por sentido</span></div><div><b>${l.stops[0].length}</b><span>paradas por sentido</span></div></div>
      <button class="accion" data-uno>Seguir un autobús</button><h3>Ascensos por hora, ${DIAS[dia]}</h3>${barras(a.slice(1), l.color)}${ficha(l.veh)}<h3>Paradas hacia ${l.b}</h3><ul class="paradas" style="--c:${l.color}">${l.stops[0].map((n, i) => `<li><button data-p="${i}"><span>${n}</span></button></li>`).join('')}</ul>`
		} else if (sel.k === 'parada') {
			const s = sel,
				ld = 2 * s.l.i + s.d,
				prox: [number, number][] = []
			for (let r = 0; r < c.nR && prox.length < 40; r++)
				if (c.ld[r] === ld) {
					const a = c.arr[c.off[r] + s.i]
					if (a > t && a < t + 90) prox.push([a, r])
				}
			prox.sort((a, b) => a[0] - b[0])
			el.innerHTML = `${x}${cod(s.l)}<h2>${s.l.stops[s.d][s.i]}</h2><p>Hacia ${s.l.stops[s.d].at(-1)}</p><div class="pares num"><div><b>${n0(s.l.sb[s.d][s.i])}</b><span>ascensos en martes</span></div></div><h3>Próximos autobuses</h3><ul class="paradas" style="--c:${s.l.color}">${
				prox
					.slice(0, 5)
					.map(
						([a, r]) =>
							`<li><button data-r="${r}"><span>${s.l.code}-${String(c.veh[r] + 1).padStart(3, '0')}</span><small class="num">${a - t < 1 ? 'llegando' : Math.round(a - t) + ' min'}</small></button></li>`,
					)
					.join('') || '<p>Ya no hay salidas hoy.</p>'
			}</ul><button class="accion sec" data-l="${s.l.i}">Ver línea ${s.l.code}</button>`
		} else {
			const p = sel.p,
				m = DIAS.map((d) => res.dias[d].poi[p.id].llegan),
				mx = Math.max(...m.flat())
			const pico = m[dia].indexOf(Math.max(...m[dia]))
			el.innerHTML = `${x}<h2>${p.n}</h2><p>Llegadas en transporte público</p><div class="pares num"><div><b>${n0(m[dia][h] ?? 0)}</b><span>personas entre ${h} y ${h + 1} h</span></div><div><b>${n0(m[dia].reduce((a, b) => a + b, 0))}</b><span>personas el ${DIAS[dia]}</span></div><div><b>${pico}:00</b><span>hora de más llegadas</span></div></div>
      <h3>La semana, hora por hora</h3><div class="calor num">${m
				.map(
					(v, d) =>
						`<span>${DIAS[d][0].toUpperCase()}</span>` +
						v
							.slice(5, 24)
							.map(
								(x, i) =>
									`<button data-hd="${d},${i + 5}"${d === dia && i + 5 === h ? ' class="ya"' : ''} style="background:color-mix(in srgb,#00805A ${Math.round((x / mx) * 100)}%,var(--gris))" title="${DIAS[d]} ${i + 5}:00, ${n0(x)} personas" aria-label="${DIAS[d]} ${i + 5}:00, ${n0(x)} personas"></button>`,
							)
							.join(''),
				)
				.join(
					'',
				)}<span></span>${Array.from({ length: 19 }, (_, i) => `<span>${(i + 5) % 3 ? '' : i + 5}</span>`).join('')}</div>`
		}
	}
	const enLinea = (l: Linea) => {
		const c = capa.c!,
			v: number[] = []
		for (let r = 0; r < c.nR && c.t0[r] <= t; r++)
			if (c.tf[r] > t && c.ld[r] >> 1 === l.i) v.push(r)
		return v
	}

	// — eventos —
	const setT = (x: number) => {
		t = x
		if (sel?.k === 'bus') {
			const c = capa.c!,
				r = sel.r
			if (t < c.t0[r] || t >= c.tf[r]) seguirUnidad(r)
		}
	}
	/** al terminar una corrida, la misma unidad física sigue en la siguiente */
	function seguirUnidad(r: number) {
		const c = capa.c!
		let mejor = -1
		for (let i = 0; i < c.nR; i++)
			if (
				c.veh[i] === c.veh[r] &&
				c.ld[i] >> 1 === c.ld[r] >> 1 &&
				c.tf[i] > t
			) {
				mejor = i
				break
			}
		if (mejor < 0 || c.t0[mejor] > t + 45) {
			const l = T[c.ld[r]].ln
			elegir(l ? { k: 'linea', l } : null)
		} else if (c.t0[mejor] <= t && mejor !== r) {
			const s = sigue
			elegir({ k: 'bus', r: mejor })
			sigue = s
		}
	}
	const setPlay = (p: boolean) => {
		play = p
		$('#play').innerHTML = p
			? '<svg viewBox="0 0 20 20"><path d="M4 2h4v16H4zM12 2h4v16h-4z"/></svg>'
			: '<svg viewBox="0 0 20 20"><path d="M5 1.8v16.4L18 10z"/></svg>'
		$('#play').setAttribute('aria-label', p ? 'Pausar' : 'Reproducir')
		if (!p) url()
	}
	const setVel = (v: number) => {
		vel = v
		document
			.querySelectorAll<HTMLElement>('.vel button')
			.forEach((b) =>
				b.setAttribute('aria-pressed', String(Number(b.dataset.v) === v)),
			)
	}
	$('#play').onclick = () => setPlay(!play)
	$('#rango').oninput = (e) => {
		setT(Number((e.target as HTMLInputElement).value))
		panel()
		lista()
	}
	$('#rango').onchange = url
	$('.vel').onclick = (e) => {
		const v = (e.target as HTMLElement).dataset.v
		if (v) setVel(Number(v))
	}
	$('.dias').onclick = (e) => {
		const d = (e.target as HTMLElement).dataset.d
		if (d) setDia(Number(d)).catch(fallo)
	}
	$('.filtros').onclick = (e) => {
		const b = (e.target as HTMLElement).closest('button')
		if (!b) return
		sector = b.dataset.s!
		document
			.querySelectorAll('.filtros button')
			.forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
		lista()
	}
	$('#b').oninput = lista
	$('#b').onfocus = () => $('#izq').classList.add('abierta')
	map.on('mousedown', () => $('#izq').classList.remove('abierta'))
	map.on('touchstart', () => $('#izq').classList.remove('abierta'))
	$('#lista').onclick = (e) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')
		if (b) elegir({ k: 'linea', l: porI[Number(b.dataset.l)] }, true)
	}
	$('#capas').onclick = (e) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')
		if (!b) return
		const v = b.getAttribute('aria-pressed') !== 'true',
			c = b.dataset.c
		b.setAttribute('aria-pressed', String(v))
		if (c === 'gente') capa.gente = v
		else
			for (const id of c === 'poi'
				? ['poi', 'poi-n']
				: ['red', 'troncal', 'tren', 'paradas'])
				map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')
	}
	$('#der').onclick = (e) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>('button')
		if (!b || !sel) return
		const ds = b.dataset
		if ('x' in ds) return elegir(null)
		if (ds.l) return elegir({ k: 'linea', l: porI[Number(ds.l)] }, true)
		if (ds.r) {
			const r = Number(ds.r)
			if (capa.c!.t0[r] > t) setT(capa.c!.t0[r] + 0.05)
			return elegir({ k: 'bus', r }, true)
		}
		if ('uno' in ds && sel.k === 'linea') {
			const v = enLinea(sel.l)
			if (v.length) {
				const c = capa.c!,
					r = v.reduce((a, x) =>
						c.carga[c.off[x] + capa.tramo(x, t)[0]] >
							c.carga[c.off[a] + capa.tramo(a, t)[0]] && c.tf[x] - t > 10
							? x
							: a,
					)
				elegir({ k: 'bus', r }, true)
			}
			return
		}
		if ('seguir' in ds) {
			sigue = !sigue
			b.textContent = sigue ? 'Dejar de seguir' : 'Seguir'
			return
		}
		if (ds.hd) {
			const [d, h] = ds.hd.split(',').map(Number)
			setT(h * 60 + 5)
			setDia(d).catch(fallo)
			return
		}
		if (ds.p) {
			const i = Number(ds.p)
			if (sel.k === 'linea') elegir({ k: 'parada', l: sel.l, d: 0, i }, true)
			else if (sel.k === 'bus') {
				const z = T[capa.c!.ld[sel.r]]
				if (z.ln) elegir({ k: 'parada', l: z.ln, d: z.dir as 0 | 1, i }, true)
			}
		}
	}
	const cerca = (p: maplibregl.Point) => {
		let m = -1,
			dm = 20
		for (const b of capa.activas) {
			if (capa.filtro !== null && capa.c!.ld[b.r] >> 1 !== capa.filtro) continue
			const s = map.project([lngOf(b.x), latOf(b.y)]),
				d = Math.hypot(s.x - p.x, s.y - p.y)
			if (d < dm) {
				dm = d
				m = b.r
			}
		}
		return m
	}
	map.on('click', (e) => {
		const r = map.queryRenderedFeatures(e.point, { layers: ['poi-n'] }).length
			? -1
			: cerca(e.point)
		if (r >= 0) return elegir({ k: 'bus', r }, true)
		const f = map.queryRenderedFeatures(
			[
				[e.point.x - 6, e.point.y - 6],
				[e.point.x + 6, e.point.y + 6],
			],
			{
				layers: ['paradas', 'poi-n', 'troncal', 'red', 'poi'].filter((x) =>
					map.getLayer(x),
				),
			},
		)
		const g = ['poi-n', 'paradas', 'troncal', 'red', 'poi']
			.map((id) => f.find((x) => x.layer.id === id))
			.find(Boolean)
		if (!g) return elegir(null)
		const p = g.properties
		if (g.layer.id === 'paradas')
			elegir({ k: 'parada', l: porI[p.i], d: p.d, i: p.k })
		else if (g.layer.id.startsWith('poi'))
			elegir({ k: 'poi', p: res.poi.find((x) => x.id === p.id)! }, true)
		else elegir({ k: 'linea', l: porI[p.i] })
	})
	map.on('mousemove', (e) => {
		map.getCanvas().style.cursor =
			cerca(e.point) >= 0 ||
			map.queryRenderedFeatures(e.point, {
				layers: ['paradas', 'poi-n', 'troncal', 'red'],
			}).length
				? 'pointer'
				: ''
	})
	map.on('dragstart', () => {
		if (sigue) {
			sigue = false
			const b = document.querySelector('[data-seguir]')
			if (b) b.textContent = 'Seguir'
		}
	})
	window.addEventListener('keydown', (e: KeyboardEvent) => {
		if (e.target instanceof HTMLInputElement) return
		if (e.code === 'Space') {
			e.preventDefault()
			setPlay(!play)
		}
		if (e.key === 'Escape') elegir(null)
	})

	// — reloj —
	let lento = 0,
		volando = false
	map.on('movestart', () => {
		volando = true
	})
	map.on('moveend', () => {
		volando = false
	})
	function pinta(ahora: number) {
		capa.t = t
		const u = noche(t)
		capa.noche = u
		ambiente(map, u)
		document.body.classList.toggle('noche', u > 0.5)
		map.setPaintProperty('poi-n', 'text-color', u > 0.5 ? '#6FE3BB' : '#00704E')
		map.setPaintProperty(
			'poi-n',
			'text-halo-color',
			u > 0.5 ? '#0B1322' : '#fff',
		)
		const z = Math.floor(t / 4) + dia * 1000
		if (z !== hz) {
			hz = z
			zonas()
		}
		if (sigue && sel?.k === 'bus') {
			const s = sel.r,
				c = capa.c!
			if (t < c.tf[s]) {
				const [x, y] = capa.punto(T[c.ld[s]], capa.distancia(s, t))
				const p = map.getCenter(),
					a = 0.2
				if (!volando)
					map.jumpTo({
						center: [
							p.lng + (lngOf(x) - p.lng) * a,
							p.lat + (latOf(y) - p.lat) * a,
						],
					})
			}
		}
		if (ahora - lento > 200) {
			lento = ahora
			const k = capa.cuenta
			$('#v1').textContent = n0(k.buses)
			$('#v2').textContent = n0(k.abordo)
			$('#v3').textContent = n0(k.esperan)
			$('#v4').textContent = n0(k.caminan)
			$('#hora').textContent = hhmm(t)
			$('#fecha').textContent = DIAS[dia]
			$<HTMLInputElement>('#rango').value = String(t)
			$('#rango').setAttribute('aria-valuetext', hhmm(t))
			$('#cur').style.left = `${((t - INI) / (FIN - INI)) * 100}%`
			panel()
		}
	}
	const fallo = (e: unknown) => {
		console.error(e)
		$('#aviso').classList.remove('fuera')
		$('#at').innerHTML =
			'No se pudo cargar la simulación. <button class="accion" onclick="location.reload()">Intentar de nuevo</button>'
	}
	setVel(VIDEO ? 0 : 1)
	setPlay(play)
	await setDia(dia)
	const pide = q.get('linea')
	if (pide) {
		const l = orden.find((x) => x.code === pide)
		if (l) elegir({ k: 'linea', l }, true)
	}
	if (VIDEO) {
		// Cuadro a cuadro para tools/video.ts: el reloj lo mueve quien captura.
		Object.assign(window, {
			matla: {
				map,
				capa,
				T,
				cuadro: async (o: {
					t: number
					dia?: number
					center: [number, number]
					zoom: number
					pitch: number
					bearing: number
					texto: string
					linea?: string
					bus?: number
				}) => {
					if (o.dia !== undefined && o.dia !== dia) await setDia(o.dia)
					t = o.t
					const lc = o.linea ? orden.find((x) => x.code === o.linea)! : null
					if ((lc?.i ?? null) !== capa.filtro) {
						elegir(lc ? { k: 'linea', l: lc } : null)
					}
					capa.sel = o.bus ?? -1
					pinta(performance.now())
					map.jumpTo(o)
					const pintado = new Promise<void>((ok) =>
						map.once('idle', () => ok()),
					)
					map.triggerRepaint()
					await pintado
					$('#rotulo').hidden = !o.texto
					$('#rotulo').innerHTML =
						`<div class="r1 marca">${LOGO}Matla</div><div class="r2 num">${hhmm(t)}<small>${DIAS[dia]}</small></div><div class="r3">${o.texto}</div><div class="r4 num"><b>${n0(capa.cuenta.buses)}</b>autobuses en calle<b style="margin-top:8px">${n0(capa.cuenta.abordo)}</b>personas a bordo</div>`
					await new Promise((ok) => requestAnimationFrame(ok))
				},
			},
		})
	} else {
		let previo = performance.now()
		const paso = (a: number) => {
			const dt = Math.min(100, a - previo) / 1000
			previo = a
			if (play) {
				setT(t + dt * vel)
				if (t >= FIN) {
					t = INI
					setDia((dia + 1) % 7).catch(fallo)
				}
			}
			pinta(a)
			map.triggerRepaint()
			requestAnimationFrame(paso)
		}
		requestAnimationFrame(paso)
	}
	$('#aviso').classList.add('fuera')
	if (!VIDEO) setTimeout(() => cargar((dia + 1) % 7).catch(() => {}), 6000)
}
main().catch((e) => {
	console.error(e)
	$('#at').textContent = 'No se pudo cargar la simulación. Recarga la página.'
})
