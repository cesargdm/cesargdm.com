import { autobuses } from './autobuses'
import { $, quieto } from './comun'
import {
	DIAS,
	type Dia,
	type Linea,
	type Poi,
	type Red,
	json,
	n0,
} from './datos'
import { inicio, sinAnimacion } from './inicio'
import { cod } from './marca'
import { mesa } from './piezas'

mesa()
autobuses()
inicio().catch((e) => {
	console.error(e)
	sinAnimacion()
})

const fondo = $<HTMLVideoElement>('#fondo'),
	pausa = $('#pausa')
const rot = () => {
	pausa.textContent = fondo.paused ? 'Reproducir' : 'Pausar'
	pausa.setAttribute('aria-label', `${pausa.textContent} video de fondo`)
}
pausa.onclick = () => (fondo.paused ? fondo.play() : fondo.pause())
fondo.onplay = fondo.onpause = rot
if (quieto) {
	fondo.removeAttribute('autoplay')
	fondo.pause()
}

const globo = $('#globo')
const decir = (e: Element, t: string) => {
	const b = e.getBoundingClientRect()
	globo.hidden = false
	globo.textContent = t
	const w = globo.offsetWidth / 2 + 8
	globo.style.left = `${Math.min(innerWidth - w, Math.max(w, b.left + b.width / 2))}px`
	globo.style.top = `${b.top}px`
}

// — datos —
type Pico = { caminar: number; cob500: number }
type Resumen = {
	dias: Record<string, Dia>
	base: Dia & { pico: Pico }
	pico: Pico
	poi: Poi[]
	costos: { hoy_gasto: number; tarifa: number }
}
const TRONCAL: Record<string, [string, string[]]> = {
	M1: [
		'Por el Xinantécatl, el volcán que se ve desde todo el Valle.',
		['Zinacantepec', 'Los Portales', 'Galerías', 'Tollocan', 'Lerma'],
	],
	M2: [
		'Por la pieza de barro que Metepec llevó al mundo.',
		[
			'San Pablo Autopan',
			'Los Portales',
			'Terminal',
			'Town Square',
			'Metepec',
			'IMSS 251',
		],
	],
	M3: [
		'Por el ajolote de la laguna de Lerma.',
		[
			'Tec de Monterrey',
			'Tren Zinacantepec',
			'Terminal',
			'Tren Metepec',
			'San Mateo Atenco',
			'Lerma',
		],
	],
	M4: [
		'Por el jardín de vitrales del centro. Da la vuelta a la ciudad.',
		[
			'Terminal',
			'Ciudad Universitaria',
			'ISSEMyM',
			'Tollocan',
			'Galerías',
			'Terminal',
		],
	],
	M5: [
		'Por los tapetes anudados de Temoaya.',
		[
			'Los Portales',
			'Galerías',
			'Totoltepec',
			'Aeropuerto',
			'Central de Abasto',
			'Toluca 2000',
			'Xonacatlán',
		],
	],
}
async function datos() {
	const [red, res] = await Promise.all([
		json<Red>('/data/red.json'),
		json<Resumen>('/data/resumen.json'),
	])
	const h = res.base,
		m = res.dias.martes,
		p1 = (x: number) => x.toFixed(1),
		pc = (x: number) => (x * 100).toFixed(1) + ' %'
	const fila = (
		n: string,
		a: number,
		b: number,
		f: (x: number) => string,
		menos = true,
	) => {
		const d = ((b - a) / a) * 100,
			ok = d < 0 === menos
		return `<tr><th scope="row">${n}</th><td>${f(a)}</td><td>${f(b)}</td><td class="${ok ? 'mejor' : 'peor'}">${ok ? 'Mejora' : 'Empeora'} ${Math.abs(d).toFixed(0)}&nbsp;%</td></tr>`
	}
	$('#res').innerHTML = [
		`<tr><th scope="row">Autobuses en calle, hora pico</th><td>2,400 a ${n0(h.en_ruta_max)}</td><td>${n0(m.en_ruta_max)}</td><td>Falta contarlos</td></tr>`,
		fila(
			'Gasto promedio por viaje',
			res.costos.hoy_gasto,
			res.costos.tarifa,
			(x) => '$' + x.toFixed(2),
		),
		fila(
			'Viaje de puerta a puerta',
			h.min_todos,
			m.min_todos,
			(x) => p1(x) + ' min',
		),
		fila('Espera en parada', h.espera, m.espera, (x) => p1(x) + ' min'),
		fila(
			'Personas que no caben en el primer autobús',
			h.dejados,
			m.dejados,
			pc,
		),
		fila(
			'Tiempo a pie, hora pico',
			h.pico.caminar,
			res.pico.caminar,
			(x) => p1(x) + ' min',
		),
		fila('Transbordos por viaje', h.transb, m.transb, (x) => x.toFixed(2)),
		fila(
			'Población a menos de 500 m de una parada',
			h.pico.cob500,
			res.pico.cob500,
			pc,
			false,
		),
	].join('')

	$('#troncales').innerHTML = red.lines
		.filter((l) => l.sector === 'M')
		.map((l) => {
			const amb = l.code === 'M4' || l.code === 'M3',
				[d, ps] = TRONCAL[l.code]
			return `<a class="franja${amb ? ' ambar' : ''}" style="--c:${l.color};--ct:${amb ? '#0F1C2E' : l.color}" href="/simulador/?dia=1&hora=7.5&linea=${l.code}"><div><div><h3><span>${l.code}</span>${l.name}</h3><p>${d} Cada ${Math.round(l.interv.martes[7])} minutos en hora pico, ${n0(l.asc.martes[0])} ascensos al día.</p></div><ol class="traza">${ps.map((x) => `<li>${x}</li>`).join('')}</ol></div></a>`
		})
		.join('')

	const plano = (s: string) =>
		s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
	const loc = red.lines.filter((l) => l.sector !== 'M'),
		idx = new Map(
			red.lines.map((l) => [
				l,
				plano([l.code, l.name, ...l.stops.flat()].join(' ')),
			]),
		)
	let todas = false
	const item = (l: Linea) =>
		`<a href="/simulador/?dia=1&hora=7.5&linea=${l.code}">${cod(l)}<span>${l.name}<small class="num">${n0(l.asc.martes[0])} ascensos al día, ${l.km[0]} km</small></span></a>`
	const lista = () => {
		const b = plano($<HTMLInputElement>('#bl').value.trim()),
			v = b
				? red.lines.filter((l) => idx.get(l)!.includes(b))
				: todas
					? red.lines
					: loc.slice(0, 9)
		$('#locales').innerHTML =
			v.map(item).join('') ||
			'<p>Ninguna línea coincide. Prueba con otra colonia o calle.</p>'
		$('#mas').hidden = todas || !!b
	}
	$('#bl').oninput = lista
	$('#mas').onclick = () => {
		todas = true
		lista()
	}
	lista()

	const z = $<HTMLSelectElement>('#zona'),
		pois = [...res.poi].sort((a, b) => a.n.localeCompare(b.n))
	z.innerHTML = pois
		.map(
			(p) =>
				`<option value="${p.id}"${p.id === 'metepec' ? ' selected' : ''}>${p.n}</option>`,
		)
		.join('')
	const calor = () => {
		const v = DIAS.map((d) => res.dias[d].poi[z.value].llegan),
			mx = Math.max(...v.flat()),
			D = v.findIndex((x) => x.includes(mx)),
			H = v[D].indexOf(mx)
		$('#calor').innerHTML =
			v
				.map(
					(f, d) =>
						`<span>${DIAS[d][0].toUpperCase() + DIAS[d].slice(1, innerWidth < 900 ? 2 : 3)}</span>` +
						f
							.slice(5, 24)
							.map(
								(x, i) =>
									`<a href="/simulador/?dia=${d}&hora=${i + 5}.3" tabindex="${x === mx ? 0 : -1}" data-t="${DIAS[d]}, ${i + 5}:00. ${n0(x)} personas" aria-label="${DIAS[d]}, ${i + 5}:00. ${n0(x)} personas" style="background:color-mix(in oklab,#006B4B ${Math.round((x / mx) * 100)}%,#E9F2EF)"></a>`,
							)
							.join(''),
				)
				.join('') +
			'<span></span>' +
			Array.from(
				{ length: 19 },
				(_, i) => `<span>${(i + 5) % 3 ? '' : i + 5 + 'h'}</span>`,
			).join('')
		$('#calor-t').textContent =
			`Máximo: ${DIAS[D]} a las ${H}:00, ${n0(mx)} personas en una hora.`
	}
	z.onchange = calor
	calor()
	const cal = $('#calor'),
		ver = (e: Event) => {
			const t = (e.target as HTMLElement).dataset?.t
			if (t) decir(e.target as Element, t)
			else globo.hidden = true
		}
	cal.onpointerover = ver
	cal.addEventListener('focusin', ver)
	cal.onpointerleave = () => {
		globo.hidden = true
	}
	addEventListener(
		'scroll',
		() => {
			globo.hidden = true
		},
		{ passive: true },
	)
	const mb = Math.max(...DIAS.map((d) => res.dias[d].flota))
	$('#dias').innerHTML =
		DIAS.map(
			(d) =>
				`<div><span>${d[0].toUpperCase() + d.slice(1)}</span><span><i style="width:${(res.dias[d].flota / mb) * 62}%"></i>${n0(res.dias[d].flota)}</span></div>`,
		).join('') +
		'<p class="pie">Suma de lo que pide cada línea en su hora pico. Sábado y domingo basta la mitad.</p>'
}
datos().catch((e) => {
	console.error(e)
	for (const s of ['#locales', '#calor-t'])
		$(s).textContent = 'No se pudieron cargar los datos. Recarga la página.'
})
