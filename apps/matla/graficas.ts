/** Gráficas estáticas: el sitio y los PDF usan las mismas. */
const f0 = (x: number) =>
	new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(x)
export type Fila = [
	etiqueta: string,
	valor: number,
	texto?: string,
	color?: string,
	nota?: string,
]
export const barras = (filas: Fila[], w = '176px') => {
	const m = Math.max(...filas.map((f) => f[1]))
	return `<div class="barras num" style="--w:${w}">${filas.map(([n, v, t, c, s]) => `<div><span>${n}${s ? `<small>${s}</small>` : ''}</span><span><i style="width:${((v / m) * 62).toFixed(1)}%${c ? `;background:${c}` : ''}"></i>${t ?? f0(v)}</span></div>`).join('')}</div>`
}
export const HOY = '#C2410C',
	MAT = '#00805A'
export const pares = (
	filas: [string, number, number, (x: number) => string][],
) =>
	`<div class="pares num">${filas
		.map(([n, a, b, f]) => {
			const m = Math.max(a, b)
			return `<div><h4>${n}</h4>${[
				['Hoy', a, HOY],
				['Matla', b, MAT],
			]
				.map(
					([k, v, c]) =>
						`<p><span>${k}</span><i style="width:${((Number(v) / m) * 62).toFixed(1)}%;background:${c}"></i><b>${f(Number(v))}</b></p>`,
				)
				.join('')}</div>`
		})
		.join('')}</div>`
const T = 'font-family="Inter Variable,Inter,Arial,sans-serif"'
type Punto = { n: number; asc: number; bc: number; inversion: number }
/** Beneficio por peso gastado al sumar líneas, de la más barata a la más cara. */
export const curva = (c: Punto[], marcas: number[], m = false) => {
	const W = m ? 350 : 736,
		x0 = m ? 32 : 56,
		X = (a: number) => x0 + a * (W - x0 - (m ? 8 : 0)),
		Y = (b: number) => 300 - (b / 1.2) * 270,
		en = (n: number) => c.find((p) => p.n === n)!
	const d = c
		.map(
			(p, i) => `${i ? 'L' : 'M'}${X(p.asc).toFixed(1)} ${Y(p.bc).toFixed(1)}`,
		)
		.join('')
	return `<svg class="graf-s" viewBox="0 0 ${m ? 350 : 800} 350" role="img" aria-label="Beneficio por peso gastado según el porcentaje de pasajeros atendidos. ${marcas.map((n) => `${n} líneas: ${en(n).bc.toFixed(2)}`).join('. ')}."><g ${T} font-size="14" fill="#56657A">
  ${[0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map((v) => `<path d="M${x0} ${Y(v)}H${X(1)}" stroke="${v === 1 ? '#0F1C2E' : '#E3E8EE'}" stroke-width="${v === 1 ? 1.5 : 1}"/><text x="${x0 - 8}" y="${Y(v) + 5}" text-anchor="end">${v.toFixed(1)}</text>`).join('')}
  <text x="${m ? X(0) + 6 : X(1)}" y="${Y(1) + (m ? 20 : -8)}" text-anchor="${m ? 'start' : 'end'}" fill="#0F1C2E" font-weight="600">Arriba de 1 recupera lo que cuesta</text>
  ${[0, 0.25, 0.5, 0.75, 1].map((v) => `<text x="${X(v)}" y="324" text-anchor="middle">${v * 100}${m ? '' : ' '}%</text>`).join('')}<text x="${X(0.5)}" y="346" text-anchor="middle">Pasajeros atendidos</text></g>
  <path d="${d}" fill="none" stroke="${MAT}" stroke-width="3.5" stroke-linejoin="round"/>
  ${marcas
		.map((n) => {
			const p = en(n),
				fin = p.asc > 0.9
			return `<circle cx="${X(p.asc)}" cy="${Y(p.bc)}" r="7" fill="${MAT}" stroke="#fff" stroke-width="2.5"/><text ${T} x="${X(p.asc) + (fin ? 0 : 10)}" y="${Y(p.bc) + (p.asc < 0.1 ? 26 : -14)}" font-size="15.5" font-weight="700" fill="#0F1C2E" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke" text-anchor="${fin ? 'end' : 'start'}">${n} líneas: ${p.bc.toFixed(2)}</text>`
		})
		.join('')}</svg>`
}
export const sens = (
	s: { n: string; mal: number; bien: number }[],
	base: number,
	m = false,
) => {
	const lo = Math.min(...s.map((x) => x.mal)) - 0.08
	const X = (v: number) =>
			(m ? 10 : 330) + ((v - lo) / (1.1 - lo)) * (m ? 335 : 420),
		a = m ? 62 : 46,
		o = m ? 22 : 0,
		h = s.length * a + 44
	return `<svg class="graf-s" viewBox="0 0 ${m ? 350 : 800} ${h}" role="img" aria-label="Sensibilidad. ${s.map((x) => `${x.n}: de ${x.mal.toFixed(2)} a ${x.bien.toFixed(2)}`).join('. ')}."><g ${T} font-size="14">${s.map((x, i) => `<text x="0" y="${i * a + (m ? 20 : 27)}" fill="#0F1C2E">${x.n}</text><rect x="${X(x.mal)}" y="${i * a + o + 12}" width="${X(base) - X(x.mal)}" height="22" fill="${HOY}"/><rect x="${X(base)}" y="${i * a + o + 12}" width="${Math.max(1, X(x.bien) - X(base))}" height="22" fill="${MAT}"/><text x="${X(x.mal) - 6}" y="${i * a + o + 28}" text-anchor="end" fill="#0F1C2E">${x.mal.toFixed(2)}</text><text x="${X(x.bien) + 6}" y="${i * a + o + 28}" fill="#0F1C2E">${x.bien.toFixed(2)}</text>`).join('')}${s.map((_, i) => (m ? `<path d="M${X(1)} ${i * a + o + 7}v32" stroke="#0F1C2E" stroke-width="1.5"/>` : '')).join('') || `<path d="M${X(1)} 4V${h - 34}" stroke="#0F1C2E" stroke-width="1.5"/>`}<text x="${m ? 350 : X(1)}" y="${h - 14}" text-anchor="${m ? 'end' : 'middle'}" fill="#56657A">1.0, se recupera cada peso</text></g></svg>`
}
export type Tarea = [nombre: string, ini: number, fin: number, color?: string]
export const gantt = (t: Tarea[], hasta = 60, m = false) => {
	const x0 = m ? 0 : 250,
		A = m ? 350 : 540,
		X = (v: number) => x0 + (v / hasta) * A,
		paso = m ? 54 : 36,
		o = m ? 20 : 0,
		h = t.length * paso + 40
	return `<svg class="graf-s" viewBox="0 0 ${m ? 350 : 800} ${h}" role="img" aria-label="Calendario. ${t.map((x) => `${x[0]}: mes ${x[1]} a ${x[2]}`).join('. ')}."><g ${T} font-size="14" fill="#56657A">${Array.from({ length: hasta / 12 }, (_, i) => `<rect x="${X(i * 12)}" y="26" width="${A / (hasta / 12)}" height="${h - 30}" fill="${i % 2 ? '#fff' : '#F1F4F7'}"/><text x="${X(i * 12 + 6)}" y="17" text-anchor="middle">Año ${i + 1}</text>`).join('')}${t.map(([n, a, b, c], i) => `<text x="${m ? 4 : 0}" y="${i * paso + (m ? 47 : 51)}" fill="#0F1C2E">${n}</text><rect x="${X(a)}" y="${i * paso + o + 35}" width="${X(b) - X(a)}" height="24" rx="4" fill="${c ?? MAT}"/>`).join('')}</g></svg>`
}
export type Franja = [
	ancho: number,
	nombre: string,
	color: string,
	tipo?: 'bus' | 'auto' | 'gente' | 'arbol' | 'bici' | 'anden',
]
/** Corte de calle a escala: anchos en metros. */
export const corte = (f: Franja[], alt: string) => {
	const tot = f.reduce((a, x) => a + x[0], 0),
		k = 1000 / tot
	let x = 0
	const fig: Record<string, (c: number) => string> = {
		bus: (c) =>
			`<g transform="translate(${c} 300) scale(${k})"><rect x="-1.27" y="-3.4" width="2.54" height="3.1" rx=".25" fill="#DB1F7F"/><rect x="-1.05" y="-3" width="2.1" height="1.35" rx=".12" fill="#16223A"/><rect x="-.7" y="-3.28" width="1.4" height=".2" fill="#fff"/><rect x="-1.1" y="-.35" width=".35" height=".35" fill="#16223A"/><rect x=".75" y="-.35" width=".35" height=".35" fill="#16223A"/></g>`,
		auto: (c) =>
			`<g transform="translate(${c} 300) scale(${k})"><path d="M-.85-.25v-.65l.2-.55h1.3l.2.55v.65z" fill="#8896A8"/><rect x="-.55" y="-1.3" width="1.1" height=".35" fill="#fff"/><rect x="-.8" y="-.3" width=".3" height=".3" fill="#16223A"/><rect x=".5" y="-.3" width=".3" height=".3" fill="#16223A"/></g>`,
		gente: (c) =>
			`<g transform="translate(${c} 300) scale(${k})" fill="#0F1C2E"><circle cx="-.3" cy="-1.58" r=".14"/><rect x="-.5" y="-1.4" width=".4" height="1.4" rx=".16"/><circle cx=".42" cy="-1.18" r=".12"/><rect x=".26" y="-1.03" width=".33" height="1.03" rx=".14"/></g>`,
		arbol: (c) =>
			`<g transform="translate(${c} 300) scale(${k})"><rect x="-.09" y="-2.2" width=".18" height="2.2" fill="#6B5B4B"/><circle cy="-3.3" r="1.25" fill="#5FA777"/></g>`,
		bici: (c) =>
			`<g transform="translate(${c} 300) scale(${k})"><rect x="-.05" y="-.7" width=".1" height=".7" fill="#0F1C2E"/><rect x="-.3" y="-1.05" width=".6" height=".07" fill="#0F1C2E"/><rect x="-.2" y="-1.55" width=".4" height=".75" rx=".15" fill="#1769E0"/><circle cy="-1.7" r=".13" fill="#0F1C2E"/></g>`,
		anden: (c) =>
			`<g transform="translate(${c} 300) scale(${k})"><rect x="-1.75" y="-3.35" width="3.5" height=".16" rx=".08" fill="#0F1C2E"/><rect x="-.08" y="-3.2" width=".16" height="3" fill="#0F1C2E"/><rect x="-1.75" y="-.32" width="3.5" height=".32" fill="#B6C3CF"/><g transform="translate(-.85 -.32)"><circle cy="-1.58" r=".14" fill="#1769E0"/><rect x="-.2" y="-1.4" width=".4" height="1.4" rx=".16" fill="#1769E0"/></g><g transform="translate(.85 -.32)"><circle cy="-1.5" r=".14" fill="#F2A100"/><rect x="-.2" y="-1.32" width=".4" height="1.32" rx=".16" fill="#F2A100"/></g></g>`,
	}
	const lados = f
		.map(([w, n, c, t], i) => {
			const a = x * k,
				cx = a + (w * k) / 2
			x += w
			const lin = n.split('|')
			return `<rect x="${a + 1}" y="300" width="${w * k - 2}" height="16" fill="${c}"/>${t ? fig[t](cx) : ''}<text ${T} x="${cx}" y="342" text-anchor="middle" font-size="15.5" font-weight="700" fill="#0F1C2E">${w.toFixed(1)}</text>${lin.map((l, j) => `<text ${T} x="${cx}" y="${362 + j * 16}" text-anchor="middle" font-size="12.5" fill="#56657A">${l}</text>`).join('')}`
		})
		.join('')
	return `<svg class="graf-s" viewBox="0 0 1000 400" role="img" aria-label="${alt}"><rect width="1000" height="300" fill="#EAF1F7"/>${lados}</svg>`
}
export type Marca = [x: number, y: number, texto: string, medida?: string]
/** Render con etiquetas encima, en unidades de 1600 × 900. En teléfono son números con la lista debajo. */
export const escena = (
	id: string,
	alt: string,
	marcas: Marca[],
	cotas = '',
	suelo = false,
) => {
	const tx = ([, , t, m]: Marca) => (m ? `<b>${m}</b> ${t}` : t),
		unicas = [...new Set(marcas.map(tx))]
	return `<figure class="escena${suelo ? ' suelo' : ''}"><div><img src="/img/${id}.webp" width="1800" height="1013" alt="${alt}" loading="lazy"><svg viewBox="0 0 1600 900" aria-hidden="true"><path d="${cotas}"/></svg>${marcas.map((q) => `<span aria-hidden="true" data-n="${unicas.indexOf(tx(q)) + 1}" style="left:${q[0] / 16}%;top:${q[1] / 9}%">${tx(q)}</span>`).join('')}</div><ol class="num">${unicas.map((t) => `<li><span>${t}</span></li>`).join('')}</ol></figure>`
}
/** Franjas de una calle: límites en la imagen y metros de cada una. */
export const franjas = (
	id: string,
	alt: string,
	y: number,
	x: number[],
	f: [m: number, n: string][],
) =>
	escena(
		id,
		alt,
		f.map(([m, n], i) => [
			Math.min(1550, Math.max(50, (x[i] + x[i + 1]) / 2)),
			y + (m < 1.5 ? 118 : 62),
			n,
			m.toFixed(1) + ' m',
		]),
		x
			.slice(1, -1)
			.map((v) => `M${v} ${y}v34`)
			.join(''),
		true,
	)
/** Rango p25-p75 y mediana de la distancia entre paradas. */
export const rangos = (
	c: { red: string; p25: number; mediana: number; p75: number }[],
	tope: number,
	max: number,
	e = false,
) => {
	const X = (v: number) =>
			(e ? 14 : 230) + (Math.min(v, max) / max) * (e ? 316 : 540),
		a = e ? 52 : 38,
		h = c.length * a + 50
	return `<svg class="graf-s" viewBox="0 0 ${e ? 350 : 800} ${h}" role="img" aria-label="Metros entre paradas. ${c.map((r) => `${r.red}: mediana ${f0(r.mediana)}`).join('. ')}."><g ${T} font-size="14" fill="#56657A">${Array.from(
		{ length: 6 },
		(_, i) => (max / 5) * i,
	)
		.map(
			(v) =>
				`<path d="M${X(v)} 6V${h - 40}" stroke="#E3E8EE"/><text x="${X(v)}" y="${h - 22}" text-anchor="middle">${f0(v)}${e ? '' : ' m'}</text>`,
		)
		.join(
			'',
		)}<path d="M${X(tope)} ${e ? 24 : 0}V${h - 40}" stroke="#0F1C2E" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${X(tope)}" y="${h - 4}" text-anchor="middle" fill="#0F1C2E" font-weight="600">Máximo de la norma: ${tope} m</text>${c
		.map((r, i) => {
			const y = i * a + (e ? 34 : 20),
				m = r.red.startsWith('Matla'),
				k = m ? MAT : '#8896A8'
			return `<text x="0" y="${y + (e ? -16 : 5)}" fill="#0F1C2E" font-weight="${m ? 700 : 400}">${r.red}</text>${r.p25 ? `<path d="M${X(r.p25)} ${y}H${X(r.p75)}" stroke="${k}" stroke-width="9" stroke-linecap="round" opacity=".4"/>` : ''}<circle cx="${X(r.mediana)}" cy="${y}" r="8" fill="${k}" stroke="#fff" stroke-width="2"/><text x="${X(r.p75 || Math.max(r.mediana, tope)) + 14}" y="${y + 5}" fill="#0F1C2E">${f0(r.mediana)}</text>`
		})
		.join('')}</g></svg>`
}
export const tabla = (cab: string[], filas: string[][]) =>
	`<div class="rueda"><table class="res num"><thead><tr>${cab.map((c) => `<th scope="col">${c || '<span class="oculto">Concepto</span>'}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => (i ? `<td data-c="${cab[i]}">${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`
/** Plantas acotadas, en metros. */
export const planta = (tipo: 'local' | 'troncal') => {
	const k = tipo === 'local' ? 30 : 18,
		F = `${T} font-size="14" fill="#0F1C2E"`
	const cota = (x: number, y: number, w: number, t: string, dy = -8) =>
		`<path d="M${x} ${y}h${w}M${x} ${y - 5}v10M${x + w} ${y - 5}v10" stroke="#0F1C2E" stroke-width="1.3" fill="none"/><text ${F} x="${x + w / 2}" y="${y + dy}" text-anchor="middle" font-weight="650">${t}</text>`
	const cebra = (x: number, y: number, h: number) =>
		Array.from(
			{ length: Math.floor(h / 22) },
			(_, i) =>
				`<rect x="${x}" y="${y + i * 22 + 4}" width="58" height="12" fill="#fff"/>`,
		).join('')
	const camion = (x: number, y: number, l: number, c: string) =>
		`<rect x="${x}" y="${y}" width="${l * k}" height="${2.55 * k}" rx="8" fill="${c}"/><rect x="${x + l * k - 20}" y="${y + 5}" width="14" height="${2.55 * k - 10}" rx="4" fill="#16223A"/>`
	if (tipo === 'local')
		return `<svg class="graf-s" viewBox="0 0 900 400" role="img" aria-label="Planta de una parada local después del cruce. Andén de 12 metros con 1.8 libres para caminar, techo de 7 metros, a 2 metros del cruce peatonal."><rect width="900" height="400" fill="#EAF0F5"/><rect y="200" width="900" height="200" fill="#C3CDD7"/>${cebra(710, 200, 200)}
  <rect x="290" y="84" width="360" height="116" fill="#fff"/><rect x="290" y="188" width="360" height="12" fill="#F2A100"/><rect x="390" y="92" width="210" height="42" rx="5" fill="#0F1C2E"/><rect x="430" y="120" width="110" height="8" rx="3" fill="#8FA3BA"/><rect x="318" y="118" width="26" height="8" rx="3" fill="#0F1C2E"/>
  <g transform="rotate(180 470 250)">${camion(290, 212, 12, '#0E8F92')}</g>${cota(290, 46, 360, 'Andén, 12 m')}${cota(390, 76, 210, 'Techo, 7 m')}${cota(650, 46, 60, '2 m')}
  <path d="M268 134v54M263 134h10M263 188h10" stroke="#0F1C2E" stroke-width="1.3"/><text ${F} x="258" y="166" text-anchor="end" font-weight="650">1.8 m libres</text><text ${F} x="24" y="30">Banqueta</text><text ${F} x="24" y="384">Arroyo</text><text ${F} x="331" y="146" text-anchor="middle">Poste</text><text ${F} x="739" y="190" text-anchor="middle">Cruce</text><text ${F} x="24" y="194">Guía táctil</text><path d="M96 190H284" stroke="#0F1C2E" stroke-dasharray="2 4"/></svg>`
	return `<svg class="graf-s" viewBox="0 0 900 330" role="img" aria-label="Planta de una estación troncal. Andén central de 40 metros por 4 de ancho, rampas en los extremos y un carril de autobús por lado."><rect width="900" height="330" fill="#C3CDD7"/><rect y="66" width="900" height="66" fill="#A9D6C5"/><rect y="204" width="900" height="66" fill="#A9D6C5"/>${cebra(16, 0, 330)}${cebra(826, 0, 330)}
  <path d="M74 146L128 132V204L74 190Z" fill="#DCE4EC"/><path d="M826 146L772 132V204L826 190Z" fill="#DCE4EC"/><rect x="128" y="132" width="644" height="72" fill="#fff"/><rect x="128" y="132" width="644" height="8" fill="#F2A100"/><rect x="128" y="196" width="644" height="8" fill="#F2A100"/><rect x="250" y="150" width="396" height="36" rx="6" fill="#0F1C2E"/><rect x="154" y="146" width="10" height="44" rx="3" fill="#1769E0"/><rect x="176" y="146" width="10" height="44" rx="3" fill="#1769E0"/>
  <g transform="rotate(180 300 99)">${camion(138, 76, 18, '#DB1F7F')}</g>${camion(420, 214, 18, '#DB1F7F')}<text ${T} font-size="14" fill="#fff" x="448" y="173" text-anchor="middle" font-weight="650">Techo con paneles solares, 22 m</text><text ${F} x="196" y="173">Acceso</text>
  ${cota(128, 40, 644, 'Andén, 40 m para dos articulados')}<path d="M800 132v72M795 132h10M795 204h10" stroke="#0F1C2E" stroke-width="1.3"/><text ${F} x="808" y="122" text-anchor="middle" font-weight="650">4 m</text><text ${F} x="100" y="312">Carriles para autos</text><text ${F} x="101" y="224" text-anchor="middle">Rampa</text></svg>`
}
/** Versión de escritorio y de teléfono; el CSS muestra una. */
export const doble = (f: (m: boolean) => string) =>
	`<div class="solo-g">${f(false)}</div><div class="solo-m">${f(true)}</div>`
