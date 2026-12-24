import { $ } from './comun'
import { BUS, type Veh } from './datos'

const MODELOS: Record<Veh, { t: string; colores: [string, string, string][] }> =
	{
		A18: {
			t: 'El articulado de las troncales y las líneas con más gente. Veloz y silencioso, como el felino del que toma su nombre.',
			colores: [
				['M1', '#1769E0', 'Lerma'],
				['M2', '#DB1F7F', 'San Pablo Autopan'],
				['M3', '#F4604C', 'Tec de Monterrey'],
				['M4', '#F2A100', 'Terminal'],
				['M5', '#7A3FE0', 'Xonacatlán'],
			],
		},
		E12: {
			t: 'El caballo de batalla: conecta pueblos y colonias con las troncales y usa los mismos carriles.',
			colores: [
				['N1', '#0E8F92', 'Terminal Toluca'],
				['O1', '#B4532A', 'Metepec'],
				['S1', '#5C8F1E', 'Centro'],
				['P2', '#3E6B9E', 'Puente Nuevo'],
			],
		},
		E9: {
			t: 'Corto y ágil, para calles angostas y rutas de cerro.',
			colores: [
				['N27', '#0E8F92', 'Xonacatlán'],
				['P16', '#3E6B9E', 'Terminal Toluca'],
				['C5', '#5E6472', 'Capultitlán'],
			],
		},
	}
/** Visor 3D de los tres modelos. Necesita {{FLOTA}} en la página. */
export function autobuses() {
	let veh: Veh = 'A18',
		col = 1,
		poner: ReturnType<typeof import('./autobus3d').visor> | null = null
	const bus = () => {
		const b = BUS[veh],
			m = MODELOS[veh],
			c = m.colores[col]
		$('#bn').textContent = b.nombre
		$('#bt').textContent = m.t
		$('#modelos').innerHTML = (Object.keys(BUS) as Veh[])
			.map(
				(v) =>
					`<button data-v="${v}" aria-pressed="${v === veh}">${BUS[v].nombre}, ${BUS[v].largo} m</button>`,
			)
			.join('')
		$('#colores').innerHTML = m.colores
			.map(
				([k, h], i) =>
					`<button data-i="${i}" style="--c:${h}" aria-label="Línea ${k}" aria-pressed="${i === col}"></button>`,
			)
			.join('')
		$('#ficha').innerHTML = [
			['Capacidad', `${b.plazas} personas`],
			['Asientos', b.asientos],
			['Batería', `${b.kwh} kWh`],
			['Autonomía', `${b.autonomia} km`],
			['Consumo', `${b.consumo} kWh/km`],
			['Carga completa', b.carga],
			['Precio estimado', `${b.precio} millones`],
			['Emisiones en calle', 'Cero'],
		]
			.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
			.join('')
		poner?.(veh, b.largo, c[1], c[0], c[2])
	}
	$('#modelos').onclick = (e) => {
		const v = (e.target as HTMLElement).dataset.v
		if (v) {
			veh = v as Veh
			col = veh === 'A18' ? 1 : 0
			bus()
		}
	}
	$('#colores').onclick = (e) => {
		const i = (e.target as HTMLElement).dataset.i
		if (i) {
			col = Number(i)
			bus()
		}
	}
	bus()
	new IntersectionObserver(
		async ([e], o) => {
			if (!e.isIntersecting) return
			o.disconnect()
			const m = await import('./autobus3d')
			await document.fonts.load('700 20px "Inter Variable"')
			poner = m.visor($('#visor'))
			bus()
		},
		{ rootMargin: '900px' },
	).observe($('#visor'))
}
