import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

import { chromium } from 'playwright'

import { E, P, n0, n1, n2 } from '../cifras'
import * as G from '../graficas'

import { LINEAS, cadaMin } from './comunes'
import gobierno from './gobierno'
import privada from './iniciativa-privada'
import pasajeros from './pasajeros'
import { hacerPpt, numerica } from './ppt'
import {
	FUENTES,
	type Documento,
	type Fuente,
	type Lamina,
	type Visual,
} from './tipos'

const RAIZ = new URL('../', import.meta.url),
	SALIDA = new URL('public/descargas/', RAIZ).pathname
const b64 = (f: string, mime: string) =>
	`data:${mime};base64,${readFileSync(new URL(f, RAIZ)).toString('base64')}`
// Chrome mete los webp al PDF sin comprimir y el archivo crece cinco veces.
const jpg = (f: string) => {
	const t = join(tmpdir(), basename(f) + '.jpg')
	execFileSync(
		'sips',
		['-s', 'format', 'jpeg', '-s', 'formatOptions', '80', f, '--out', t],
		{ stdio: 'ignore' },
	)
	return b64(t, 'image/jpeg')
}
const inter = ['latin', 'latin-ext']
	.map(
		(k) =>
			`@font-face{font-family:Inter;font-weight:100 900;src:url(${b64(`node_modules/@fontsource-variable/inter/files/inter-${k}-wght-normal.woff2`, 'font/woff2')});${k === 'latin-ext' ? 'unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0;' : ''}}`,
	)
	.join('')
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const ciudades = [
	{
		red: 'Matla, líneas locales',
		p25: 0,
		mediana: P.B.ahora as number,
		p75: 0,
	},
	...E.ciudades.filter((c: { red: string }) => !c.red.includes('BRT')),
]
const usadas = (d: Documento) =>
	(Object.keys(FUENTES) as Fuente[]).filter((k) =>
		d.s.some((s) => s.l.some((l) => l.f?.includes(k))),
	)

const tabla = (cab: string[], filas: string[][], w?: number[]) => {
	const tot = w?.reduce((a, b) => a + b, 0),
		der = cab.map((_, i) => (numerica(filas, i) ? ' class="n"' : ''))
	return `<table>${w ? `<colgroup>${w.map((x) => `<col style="width:${((x / tot!) * 100).toFixed(1)}%">`).join('')}</colgroup>` : ''}<thead><tr>${cab.map((c, i) => `<th scope="col"${der[i]}>${esc(c)}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c, i) => (i ? `<td${der[i]}>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`
}
const visual = (v: Visual, d: Documento): string => {
	switch (v.k) {
		case 'tabla':
			return tabla(v.cab, v.filas, v.w)
		case 'barras':
			return (
				`<h4>${v.titulo}</h4>` +
				G.barras(
					v.filas.map(([n, x, t]) => [n, x, t ?? [n0, n1, n2][v.dec ?? 0](x)]),
					'190px',
				)
			)
		case 'pares':
			return G.pares(
				v.grupos.map((g) => [g.n, g.hoy, g.matla, [n0, n1, n2][g.dec ?? 0]]),
			)
		case 'curva':
			return G.curva(E.curva, [
				E.escenarios.piloto.lineas,
				E.escenarios.primera.lineas,
				LINEAS.length,
			])
		case 'sens':
			return G.sens(E.sens, E.escenarios.piloto.bc)
		case 'rangos':
			return (
				'<h4>Metros entre paradas. La barra clara abarca la mitad central de los tramos</h4>' +
				`<div style="padding-right:32px">${G.rangos(ciudades, 300, 500)}</div>`
			)
		case 'gantt':
			return G.gantt(v.tareas)
		case 'img':
			return `<img src="${jpg(v.src)}" alt="${esc(v.alt)}">`
		case 'svg':
			return v.svg
		case 'lineas':
			return tabla(
				['Línea', 'Recorrido', 'Largo', 'Cada', 'Ascensos al día', 'Autobuses'],
				LINEAS.map((l) => [
					l.cod,
					l.n,
					n1(l.km) + ' km',
					cadaMin(l.cada),
					n0(l.asc),
					n0(l.flota),
				]),
				[1, 6, 1.4, 1.3, 1.6, 1.5],
			).replace('<table', '<table class="larga"')
		case 'fuentes':
			return `<dl class="fuentes">${usadas(d)
				.map(
					(k) =>
						`<div><dt><a href="${FUENTES[k][1]}">${FUENTES[k][0]}</a></dt><dd>${FUENTES[k][2]}<br><span>${FUENTES[k][1]}</span></dd></div>`,
				)
				.join('')}</dl>`
	}
}
const lamina = (
	l: Lamina,
	d: Documento,
) => `<article${l.vis?.k === 'lineas' || l.vis?.k === 'fuentes' ? ' class="corre"' : ''}><h3>${l.t}</h3>${l.frase ? `<p class="frase">${esc(l.frase)}</p>` : ''}${l.d.map((p) => `<p>${esc(p)}</p>`).join('')}
${l.cifras ? `<ul class="cifras c${Math.min(l.cifras.length, 4)}">${l.cifras.map(([a, b]) => `<li><b>${a}</b>${esc(b)}</li>`).join('')}</ul>` : ''}
${l.puntos ? `<${l.orden ? 'ol' : 'ul'} class="puntos">${l.puntos.map(([a, b], i) => `<li>${l.orden ? `<i>${i + 1}</i>` : ''}<div><b>${esc(a)}</b>${esc(b)}</div></li>`).join('')}</${l.orden ? 'ol' : 'ul'}>` : ''}
${l.vis ? `<figure>${visual(l.vis, d)}</figure>` : ''}
${l.pie || l.f ? `<p class="pie">${l.pie ? esc(l.pie) + ' ' : ''}${l.f ? `Fuente: ${l.f.map((k) => `<a href="${FUENTES[k][1]}">${FUENTES[k][0]}</a>`).join('; ')}.` : ''}</p>` : ''}</article>`

const CSS = `${inter}@page{size:Letter;margin:15mm 18mm 18mm}@page portada{margin:0}*{box-sizing:border-box}
body{margin:0;font:10.5pt/1.5 Inter,Arial,sans-serif;color:#0F1C2E;font-variant-numeric:tabular-nums;-webkit-print-color-adjust:exact}
a{color:#0F5BBF;text-decoration:none}h1,h2,h3,h4,p,ul,ol,dl,figure{margin:0;padding:0}ul,ol{list-style:none}
.portada{page:portada;height:11in;background:#0D1A2C;color:#fff;display:flex;flex-direction:column;break-after:page}.portada img{width:100%;height:5.3in;object-fit:cover}
.portada div{padding:.55in .75in;display:flex;flex-direction:column;flex:1}.portada span{color:#F2A100;font-weight:650;font-size:13pt}.portada h1{font-size:44pt;line-height:1.05;letter-spacing:-.035em;margin:10px 0 16px}.portada p{font-size:15pt;line-height:1.4;color:#C9D5E3;max-width:5.8in}.portada small{margin-top:auto;font-size:10pt;color:#C9D5E3}
.indice{break-after:page}.indice h2,.sec h2{font-size:27pt;line-height:1.1;letter-spacing:-.03em}.indice li{display:grid;grid-template-columns:28px 1fr auto;gap:0 12px;padding:9px 0;font-size:12.5pt;font-weight:650}.indice li a{color:inherit}.indice small{grid-column:2;font-size:10pt;font-weight:400;color:#56657A}.indice i,.puntos i{font-style:normal;width:26px;height:26px;border-radius:50%;background:#00805A;color:#fff;display:grid;place-items:center;font-size:10.5pt;font-weight:700;flex:none}.indice ol{margin:22px 0 30px}.aviso{background:#F1F4F7;border-radius:12px;padding:16px 20px}
.sec{break-before:page}.sec:first-of-type{break-before:auto}.sec header{margin-bottom:20px}.sec header p{color:#56657A;font-size:12.5pt;margin-top:5px}
article{margin-bottom:28px}figure,.cifras,article>p{break-inside:avoid}.corre figure{break-inside:auto}article>p:not(.pie){break-after:avoid}article>.pie{break-before:avoid}article:has(img){break-inside:avoid}h3{font-size:16.5pt;line-height:1.2;letter-spacing:-.022em;break-after:avoid}article>p{margin-top:8px;max-width:6.6in}.frase{font-size:11.5pt;font-weight:600}h4{font-size:10.5pt;margin-bottom:10px;font-weight:650}
figure,.cifras,.puntos{margin-top:13px}figure svg{overflow:visible}figure img,figure svg{display:block;width:100%;height:auto}figure img{border-radius:10px;max-height:3.9in;object-fit:cover}article>.pie{font-size:8.5pt;color:#56657A;margin-top:10px;line-height:1.45}
.cifras{display:grid;gap:10px;grid-template-columns:repeat(4,1fr)}.c2{grid-template-columns:repeat(2,1fr)}.c3{grid-template-columns:repeat(3,1fr)}.cifras li{background:#F1F4F7;border-radius:10px;padding:12px 14px;font-size:9.5pt;line-height:1.35;color:#43526A}.cifras b{display:block;font-size:14.5pt;letter-spacing:-.03em;line-height:1.25;margin-bottom:3px;color:#00714F;white-space:nowrap}
.puntos{display:grid;grid-template-columns:1fr 1fr;gap:15px 26px}.puntos li{display:flex;gap:11px;break-inside:avoid}.puntos b{display:block}
table{width:100%;border-collapse:collapse;font-size:9.5pt;line-height:1.35}th,td{text-align:left;padding:7px 9px;vertical-align:top;font-weight:400}thead th{color:#56657A;font-weight:600;vertical-align:bottom;font-size:9pt}tbody th{font-weight:600}tbody tr:nth-child(odd){background:#F1F4F7}tr{break-inside:avoid}.n{text-align:right;white-space:nowrap}thead .n{white-space:normal}.larga{font-size:8.8pt}.larga :is(td,th){padding-block:4.5px}
.barras{display:grid;gap:5px}.barras>div{display:grid;grid-template-columns:var(--w) 1fr;gap:12px;align-items:center}.barras span:nth-child(2){display:flex;align-items:center;gap:9px;font-weight:650}.barras i{height:14px;background:#00805A;border-radius:0 3px 3px 0}
.pares{display:grid;grid-template-columns:1fr 1fr;gap:18px 34px}.pares h4{margin-bottom:5px}.pares p{display:flex;align-items:center;gap:8px;margin-bottom:4px}.pares p span{width:42px}.pares p i{height:15px;border-radius:0 3px 3px 0}
.fuentes{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}.fuentes div{break-inside:avoid;padding:6px 0}.fuentes dt{font-weight:650}.fuentes dd{margin:0;font-size:9.5pt}.fuentes span{color:#56657A;font-size:8.5pt;overflow-wrap:anywhere}`

const html = (
	d: Documento,
	pags?: number[],
) => `<!DOCTYPE html><html lang="es-MX"><meta charset="utf-8"><title>${d.titulo}</title><style>${CSS}</style>
<section class="portada"><img src="${jpg('public/img/matla.webp')}" alt="Mapa de las ${LINEAS.length} líneas de Matla"><div><span>${d.publico}</span><h1>${d.titulo}</h1><p>${d.bajada}</p><small>Propuesta ciudadana independiente. No es un proyecto oficial.<br>transportedetoluca.cesargdm.com, diciembre de 2026</small></div></section>
<section class="indice"><h2>Contenido</h2><ol>${d.s.map((s, i) => `<li><i>${i + 1}</i><a href="#s${i}">${s.t}</a><span>${pags?.[i] ?? ''}</span><small>${s.r}</small></li>`).join('')}</ol><p class="aviso">Las cifras salen de una simulación hecha por una persona con ayuda de IA, datos públicos y costos de referencia, sin consulta ni trabajo de campo. M significa millones de pesos de 2026. Los supuestos, los límites y las fuentes están en los anexos.</p></section>
${d.s.map((s, i) => `<section class="sec" id="s${i}"><header><h2>${s.t}</h2><p>${s.r}</p></header>${s.l.map((l) => lamina(l, d)).join('')}</section>`).join('')}</html>`

const paginas = (b: Buffer) =>
	b.toString('latin1').match(/\/Type\s*\/Page\b/g)!.length
mkdirSync(SALIDA, { recursive: true })
const nav = await chromium.launch({ channel: 'chrome' })
const docs = [gobierno, privada, pasajeros]
await Promise.all(
	docs.map(async (d) => {
		const pg = await nav.newPage(),
			pie = {
				format: 'Letter',
				printBackground: true,
				preferCSSPageSize: true,
				tagged: true,
				outline: true,
				displayHeaderFooter: true,
				headerTemplate: '<i></i>',
				footerTemplate: `<div style="font:8pt Arial;color:#56657A;width:100%;padding:0 18mm;display:flex;justify-content:space-between"><span>${d.titulo}. Propuesta ciudadana, no oficial</span><span class="pageNumber"></span></div>`,
			} as const
		await pg.setContent(html(d))
		await pg.evaluate(() => document.fonts.ready)
		const pags: number[] = []
		let n = 3
		for (let i = 0; i < d.s.length; i++) {
			const h = await pg.addStyleTag({
				content: `.portada,.indice,.sec:not(#s${i}){display:none!important}`,
			})
			pags.push(n)
			n += paginas(await pg.pdf(pie))
			await h.evaluate((x) => (x as Element).remove())
		}
		await pg.setContent(html(d, pags))
		await pg.evaluate(() => document.fonts.ready)
		const b = await pg.pdf(pie)
		if (paginas(b) !== n - 1)
			throw new Error(
				`${d.archivo}: el índice no coincide, ${paginas(b)} páginas y ${n - 1} contadas`,
			)
		writeFileSync(`${SALIDA}${d.archivo}.pdf`, b)
		console.log(`${d.archivo}.pdf`, n - 1, 'páginas')
	}),
)
const foto = async (h: string, ancho: number, tipo: 'png' | 'jpeg') => {
	const pg = await nav.newPage({
		viewport: { width: ancho, height: 900 },
		deviceScaleFactor: 2,
	})
	await pg.setContent(
		`<style>${inter}body{margin:0}#x>*{display:block;width:100%}</style><div id="x">${h}</div>`,
	)
	await pg.evaluate(() => document.fonts.ready)
	const c = (await pg.locator('#x').boundingBox())!,
		b = await pg
			.locator('#x')
			.screenshot({ type: tipo, ...(tipo === 'jpeg' && { quality: 84 }) })
	await pg.close()
	return {
		data: `image/${tipo};base64,${b.toString('base64')}`,
		r: c.width / c.height,
	}
}
const imagen = (v: Extract<Visual, { k: 'img' | 'svg' }>) =>
	v.k === 'img'
		? foto(`<img src="${b64(v.src, 'image/webp')}">`, 900, 'jpeg')
		: foto(v.svg, 1100, 'png')
for (const d of docs)
	console.log(
		`${d.archivo}.pptx`,
		await hacerPpt(
			d,
			`${SALIDA}${d.archivo}.pptx`,
			imagen,
			usadas(d),
			ciudades,
		),
		'láminas',
	)
await nav.close()
