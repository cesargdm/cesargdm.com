import { LOGO } from './marca'

// — trama, tarjeta y piezas —
export const HILOS = [
	'#1769E0',
	'#DB1F7F',
	'#F2A100',
	'#00A878',
	'#F4604C',
	'#7A3FE0',
]
export const trama = (
	w: number,
	h: number,
	s: number,
	color: (x: number, y: number) => string,
	g = 0.13,
) => {
	let o = ''
	for (let i = -1; i * s < w + s; i++)
		for (let j = -1; j * s < h + s; j++)
			for (const d of [0, 0.5]) {
				const x = (i + d) * s,
					y = (j + d) * s,
					r = s * 0.37
				o += `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" stroke="${color(x, y)}" stroke-width="${s * g}"/>`
			}
	return `<g fill="none" stroke-linejoin="round">${o}</g>`
}
export const DIS: Record<
	string,
	{
		n: string
		bg: string
		ink: string
		sub: string
		c: (x: number, y: number) => string
	}
> = {
	g: {
		n: 'General',
		bg: '#0F1C2E',
		ink: '#fff',
		sub: 'General',
		c: (x, y) => HILOS[Math.abs(Math.floor(x / 100 + y / 90)) % 6],
	},
	e: {
		n: 'Estudiante',
		bg: '#1769E0',
		ink: '#fff',
		sub: 'Estudiante, medio pasaje',
		c: (x) => (x > 330 ? '#8FC0FF' : '#4E92F0'),
	},
	m: {
		n: 'Persona mayor',
		bg: '#7A3FE0',
		ink: '#fff',
		sub: 'Persona mayor, medio pasaje',
		c: (x) => (x > 330 ? '#D3B8FF' : '#9C6BEE'),
	},
	t: {
		n: 'Temoaya',
		bg: '#C4164F',
		ink: '#fff',
		sub: 'Edición tapetes de Temoaya',
		c: (x, y) =>
			['#FFD166', '#fff', '#FF8FB0', '#1B1033'][
				Math.abs(
					Math.round(Math.abs(x - 428) / 42) +
						Math.round(Math.abs(y - 270) / 42),
				) % 4
			],
	},
}
export const tarjeta = (k: string) => {
	const d = DIS[k]
	return `<svg viewBox="0 0 856 540" role="img" aria-label="Tarjeta Matla, ${d.sub}"><rect width="856" height="540" fill="${d.bg}"/>${trama(856, 540, 84, d.c)}<path d="M0 0H470L200 540H0Z" fill="${d.bg}"/><g transform="translate(48 44) scale(3)">${LOGO.replace(/<\/?svg[^>]*>/g, '').replace(/stroke="#\w+"/g, (s) => (k === 'g' ? s : 'stroke="#fff"'))}</g><g fill="${d.ink}" font-family="Inter Variable,Inter,Arial"><text x="160" y="118" font-size="78" font-weight="820" letter-spacing="-3.5">Matla</text><text x="50" y="452" font-size="27" font-weight="650">${d.sub}</text><text x="50" y="490" font-size="22" opacity=".85">Valle de Toluca</text></g></svg>`
}

const F = 'font-family="Inter Variable,Inter,Arial"'
export const poste = `<svg viewBox="0 0 340 430" role="img" aria-label="Poste de parada con tres líneas"><rect width="340" height="430" fill="#DDE6EE"/><rect y="384" width="340" height="46" fill="#B6C3CF"/><rect x="104" y="36" width="132" height="352" rx="13" fill="#0F1C2E"/><g transform="translate(142 50) scale(1.75)">${LOGO.replace(/<\/?svg[^>]*>/g, '')}</g><g ${F} fill="#fff" text-anchor="middle"><text x="170" y="130" font-size="17" font-weight="750">Terminal</text><text x="170" y="149" font-size="17" font-weight="750">Toluca</text></g>${[
	['M2', '#DB1F7F', '#fff', '2 min'],
	['M4', '#F2A100', '#0F1C2E', '4 min'],
	['N1', '#0E8F92', '#fff', '6 min'],
]
	.map(
		([c, b, i, t], k) =>
			`<rect x="104" y="${168 + k * 46}" width="132" height="42" fill="${b}"/><text ${F} x="117" y="${197 + k * 46}" font-size="22" font-weight="800" fill="${i}">${c}</text><text ${F} x="224" y="${196 + k * 46}" font-size="16" font-weight="600" fill="${i}" text-anchor="end">${t}</text>`,
	)
	.join(
		'',
	)}<g transform="translate(170 346)" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><rect x="-17" y="-13" width="22" height="26" rx="4"/><path d="M12 -8a11 11 0 0 1 0 16M19 -14a19 19 0 0 1 0 28"/></g></svg>`
export const simbolo = `<svg viewBox="0 0 400 430" role="img" aria-label="Símbolo de Matla: cuatro rombos entrelazados"><rect width="400" height="430" fill="#fff"/><g transform="translate(72 87) scale(8)">${LOGO.replace(/<\/?svg[^>]*>/g, '')}</g></svg>`
export const patron = `<svg viewBox="0 0 340 430" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%" role="img" aria-label="Trama de red en los colores de las líneas"><rect width="340" height="430" fill="#0F1C2E"/>${trama(340, 430, 68, (x, y) => HILOS[Math.abs(Math.round(x / 34) + Math.round(y / 68) * 2) % 6], 0.15)}</svg>`

/** Tarjeta girable con sus diseños. Necesita #tarjeta, #disenos y .mesa en la página. */
export function mesa(ini = 'g') {
	const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!,
		quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
	$('#disenos').innerHTML = Object.entries(DIS)
		.map(
			([k, d]) =>
				`<button data-k="${k}" aria-pressed="${k === ini}">${d.n}</button>`,
		)
		.join('')
	const tj = $('#tarjeta')
	tj.innerHTML = tarjeta(ini)
	$('#disenos').onclick = (e) => {
		const k = (e.target as HTMLElement).dataset.k
		if (!k) return
		tj.innerHTML = tarjeta(k)
		document
			.querySelectorAll<HTMLElement>('#disenos button')
			.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)))
	}
	if (!quieto)
		$('.mesa').onpointermove = (e) => {
			const b = tj.getBoundingClientRect()
			tj.style.setProperty(
				'--x',
				String(Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width - 0.5))),
			)
			tj.style.setProperty(
				'--y',
				String(Math.max(-1, Math.min(1, 0.5 - (e.clientY - b.top) / b.height))),
			)
		}
}
