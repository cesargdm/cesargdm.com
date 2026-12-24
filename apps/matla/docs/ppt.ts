import { readFileSync, writeFileSync } from 'node:fs'

import JSZip from 'jszip'
import Pptx from 'pptxgenjs'

import { E, S, n0, n2 } from '../cifras'

import { LINEAS, cadaMin } from './comunes'
import {
	FUENTES,
	type Documento,
	type Fuente,
	type Lamina,
	type Visual,
} from './tipos'

const HEX = {
	dk1: '0F1C2E',
	lt1: 'FFFFFF',
	dk2: '0D1A2C',
	lt2: 'F1F4F7',
	accent1: '00805A',
	accent2: 'C2410C',
	accent3: 'F2A100',
	accent4: '1769E0',
	accent5: '56657A',
	accent6: 'DB1F7F',
	hlink: '0F5BBF',
	folHlink: '7A3FE0',
}
type Img = (
	v: Extract<Visual, { k: 'img' | 'svg' }>,
) => Promise<{ data: string; r: number }>
type Caja = { x: number; y: number; w: number; h: number }
const X = 0.6,
	W = 12.13,
	FIN = 6.4,
	F = '+mn-lt'
/** A la derecha solo si también lo están las columnas que siguen; si no, el número choca con el texto vecino. */
export const numerica = (filas: string[][], i: number): boolean =>
	i > 0 &&
	filas.every((f) =>
		f
			.slice(i)
			.every(
				(x) =>
					/^([−+$\d]|Nada$|Baja |Sube |Menos de |$)/.test(x) && x.length < 18,
			),
	)

/** pptxgenjs escribe siempre la paleta de Office y gráficas con defectos menores; aquí se corrigen. */
async function tema(archivo: string) {
	const zip = await JSZip.loadAsync(readFileSync(archivo)),
		t = 'ppt/theme/theme1.xml'
	zip.file(
		t,
		(await zip.file(t)!.async('string'))
			.replace(
				/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/,
				`<a:clrScheme name="Matla">${Object.entries(HEX)
					.map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`)
					.join('')}</a:clrScheme>`,
			)
			.replace(/(<a:(?:theme|fontScheme)\b[^>]*?\bname=")[^"]*"/g, '$1Matla"'),
	)
	for (const [n, f] of Object.entries(zip.files)) {
		if (n.endsWith('.xlsx')) {
			// pptxgenjs cierra el rango de la tabla con una comilla de más y ni Keynote ni «Editar datos» abren el libro.
			const x = await JSZip.loadAsync(await f.async('nodebuffer')),
				t = 'xl/tables/table1.xml'
			x.file(
				t,
				(await x.file(t)!.async('string')).replace(
					/(ref="[A-Z0-9:]+)'"/,
					'$1"',
				),
			)
			for (const k in x.files) if (x.files[k].dir) delete x.files[k]
			zip.file(
				n,
				await x.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
			)
		}
		if (!n.endsWith('.xml')) continue
		const x = await f.async('string'),
			mal = x.match(/<a:srgbClr val="(?![0-9A-Fa-f]{6}")[^"]*"/)
		if (mal) throw new Error(`${n}: ${mal[0]}`)
		if (n.startsWith('ppt/charts/chart'))
			zip.file(
				n,
				x
					.replaceAll(
						'<c:crossesAt val="autoZero"/>',
						'<c:crosses val="autoZero"/>',
					)
					.replaceAll('multiLvlStr', 'str')
					.replace(/<\/?c:lvl>/g, '')
					.replace('<c:roundedCorners val="1"/>', '<c:roundedCorners val="0"/>')
					.replace(
						/<c:axId val="(\d+)"\/>(?=<\/c:(?:bar|line)Chart>)/g,
						(m, id) => (x.includes(`<c:crossAx val="${id}"/>`) ? m : ''),
					),
			)
	}
	for (const n in zip.files) if (zip.files[n].dir) delete zip.files[n]
	writeFileSync(
		archivo,
		await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }),
	)
}

export async function hacerPpt(
	d: Documento,
	archivo: string,
	imagen: Img,
	usadas: Fuente[],
	ciudades: { red: string; mediana: number }[],
) {
	const p = new Pptx(),
		C = p.SchemeColor,
		R = p.ShapeType
	p.layout = 'LAYOUT_WIDE'
	p.title = d.titulo
	p.author = 'Matla'
	p.company = 'Matla'
	p.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial' }
	const ph = (name: string, type: 'title' | 'body', o: object) => ({
		placeholder: { options: { name, type, margin: 0, ...o }, text: '' },
	})
	const pieFijo = [
		{
			text: {
				text: 'Matla. Propuesta ciudadana independiente, no oficial',
				options: {
					x: X,
					y: 7.0,
					w: 8,
					h: 0.25,
					fontSize: 10,
					color: C.accent5,
					valign: 'middle' as const,
					margin: 0,
				},
			},
		},
	]
	const num = {
		x: 12.03,
		y: 7.0,
		w: 0.7,
		h: 0.25,
		fontSize: 10,
		color: C.accent5,
		align: 'right' as const,
		valign: 'middle' as const,
		margin: 0,
	}
	const titulo = ph('title', 'title', {
		x: X,
		y: 0.42,
		w: W,
		h: 0.75,
		fontSize: 36,
		bold: true,
		color: C.text1,
		valign: 'middle',
		align: 'left',
	})
	p.defineSlideMaster({
		title: 'Contenido',
		background: { color: HEX.lt1 },
		slideNumber: num,
		objects: [
			titulo,
			ph('bajada', 'body', {
				x: X,
				y: 1.18,
				w: W,
				h: 0.42,
				fontSize: 18,
				color: C.accent5,
				valign: 'top',
			}),
			...pieFijo,
		] as never,
	})
	p.defineSlideMaster({
		title: 'Solo título',
		background: { color: HEX.lt1 },
		slideNumber: num,
		objects: [titulo, ...pieFijo] as never,
	})
	p.defineSlideMaster({
		title: 'Portada',
		background: { color: HEX.dk2 },
		objects: [
			ph('title', 'title', {
				x: X,
				y: 2.0,
				w: 5.5,
				h: 1.9,
				fontSize: 48,
				bold: true,
				color: C.background1,
				valign: 'bottom',
				align: 'left',
			}),
			ph('bajada', 'body', {
				x: X,
				y: 4.1,
				w: 5.5,
				h: 1.5,
				fontSize: 20,
				color: C.background2,
				valign: 'top',
			}),
		] as never,
	})
	p.defineSlideMaster({
		title: 'Sección',
		background: { color: HEX.dk2 },
		objects: [
			ph('title', 'title', {
				x: X,
				y: 2.3,
				w: 11,
				h: 1.0,
				fontSize: 44,
				bold: true,
				color: C.background1,
				valign: 'bottom',
				align: 'left',
			}),
			ph('bajada', 'body', {
				x: X,
				y: 3.45,
				w: 11,
				h: 0.6,
				fontSize: 20,
				color: C.background2,
				valign: 'top',
			}),
		] as never,
	})
	let total = 0
	const nueva = (m: string, s: string) => {
		total++
		return p.addSlide({ masterName: m, sectionTitle: s })
	}
	type Slide = ReturnType<typeof nueva>
	const texto = (s: Slide, t: string, c: Caja, o: object = {}) =>
		s.addText(t, {
			...c,
			isTextBox: true,
			margin: 0,
			fontSize: 14,
			color: C.text1,
			valign: 'top',
			...o,
		})
	const tarjeta = (s: Slide, c: Caja, n: string) =>
		s.addShape(R.roundRect, {
			...c,
			rectRadius: 0.1,
			fill: { color: C.background2 },
			line: { color: C.background2, width: 0 },
			objectName: n,
		})
	const ruta = (s: Slide, y: number, n: number, act: number) => {
		const paso = 10.6 / Math.max(1, n - 1)
		s.addShape(R.rect, {
			x: 0.8,
			y: y - 0.035,
			w: 10.6,
			h: 0.07,
			fill: { color: C.accent1 },
			line: { color: C.accent1, width: 0 },
			objectName: 'Línea de secciones',
		})
		for (let i = 0; i < n; i++) {
			const r = i === act ? 0.24 : 0.13
			s.addShape(R.ellipse, {
				x: 0.8 + i * paso - r,
				y: y - r,
				w: r * 2,
				h: r * 2,
				fill: { color: i === act ? C.accent3 : C.background1 },
				line: { color: C.accent1, width: 2.5 },
				objectName: `Sección ${i + 1}`,
			})
		}
	}
	const eje = {
		catAxisLabelFontFace: F,
		valAxisLabelFontFace: F,
		dataLabelFontFace: F,
		titleFontFace: F,
		legendFontFace: F,
		catAxisLabelFontSize: 13,
		valAxisLabelFontSize: 12,
		dataLabelFontSize: 13,
		catAxisLabelColor: C.text1,
		valAxisLabelColor: C.accent5,
		dataLabelColor: C.text1,
		titleColor: C.text1,
		titleFontSize: 15,
		showTitle: true,
		catGridLine: { style: 'none' as const },
	}
	const fmt = ['#,##0', '#,##0.0', '#,##0.00']
	const barra = (
		s: Slide,
		t: string,
		filas: { n: string; v: number }[],
		c: Caja,
		o: object = {},
	) =>
		s.addChart(
			p.ChartType.bar,
			[
				{
					name: t,
					labels: filas.map((f) => f.n),
					values: filas.map((f) => f.v),
				},
			],
			{
				...c,
				...eje,
				barDir: 'bar',
				title: t,
				catAxisOrientation: 'maxMin' as never,
				valAxisHidden: true,
				valAxisMinVal: 0,
				valAxisMaxVal: Math.max(...filas.map((f) => f.v)) * 1.15,
				valGridLine: { style: 'none' },
				showValue: true,
				dataLabelPosition: 'outEnd',
				dataLabelFormatCode: '#,##0',
				chartColors: [HEX.accent1],
				barGapWidthPct: 45,
				altText: `${t}. ${filas.map((f) => `${f.n}: ${n2(f.v)}`).join('; ')}`,
				objectName: t,
				...o,
			},
		)
	const tabla = (
		s: Slide,
		cab: string[],
		filas: string[][],
		c: Caja,
		w: number[],
		size: number,
		h: number,
	) => {
		const tot = w.reduce((a, b) => a + b, 0)
		s.addTable(
			[cab, ...filas].map((f, i) =>
				f.map((t, j) => ({
					text: t,
					options: {
						bold: !i || !j,
						color: i ? C.text1 : C.accent5,
						fontSize: i ? size : Math.max(10, size - 1),
						align: numerica(filas, j) ? ('right' as const) : ('left' as const),
						valign: 'middle' as const,
						fill: { color: i % 2 ? C.background2 : C.background1 },
					},
				})),
			),
			{
				x: c.x,
				y: c.y,
				w: c.w,
				colW: w.map((x) => (x / tot) * c.w),
				rowH: h,
				margin: size < 12 ? [0.02, 0.06, 0.02, 0.06] : [0.04, 0.12, 0.04, 0.12],
				border: { type: 'none' },
				objectName: 'Tabla',
			},
		)
	}
	const puntos = (s: Slide, l: Lamina, c: Caja) => {
		const q = l.puntos!,
			n = q.length,
			col = n === 3 ? 1 : n === 6 ? 3 : 2,
			fil = Math.ceil(n / col),
			g = 0.22,
			w = (c.w - g * (col - 1)) / col,
			h = Math.min((c.h - g * (fil - 1)) / fil, 2.1)
		q.forEach(([a, b], i) => {
			const x = c.x + (i % col) * (w + g),
				y = c.y + Math.floor(i / col) * (h + g),
				o = l.orden ? 0.62 : 0
			tarjeta(s, { x, y, w, h }, `Tarjeta ${i + 1}`)
			if (l.orden)
				s.addText(String(i + 1), {
					shape: R.ellipse,
					x: x + 0.2,
					y: y + h / 2 - 0.23,
					w: 0.46,
					h: 0.46,
					fill: { color: C.accent1 },
					color: C.background1,
					bold: true,
					fontSize: 16,
					align: 'center',
					valign: 'middle',
					margin: 0,
					isTextBox: true,
					objectName: `Número ${i + 1}`,
				})
			s.addText(
				[
					{
						text: a,
						options: {
							bold: true,
							fontSize: 18,
							breakLine: true,
							paraSpaceAfter: 5,
						},
					},
					{ text: b, options: { fontSize: 15 } },
				],
				{
					x: x + 0.24 + o,
					y: y + 0.08,
					w: w - 0.46 - o,
					h: h - 0.16,
					isTextBox: true,
					margin: 0,
					valign: 'middle',
					color: C.text1,
					objectName: a,
				},
			)
		})
	}
	const cifras = (s: Slide, q: [string, string][], c: Caja, col: number) => {
		const fil = Math.ceil(q.length / col),
			g = 0.22,
			w = (c.w - g * (col - 1)) / col,
			h = (c.h - g * (fil - 1)) / fil
		const tam = Math.min(
			h > 1.8 ? 44 : 34,
			...q.map(([a]) => Math.floor(((w - 0.4) * 72) / (a.length * 0.56))),
		)
		q.forEach(([a, b], i) => {
			const x = c.x + (i % col) * (w + g),
				y = c.y + Math.floor(i / col) * (h + g)
			tarjeta(s, { x, y, w, h }, `Cifra ${i + 1}`)
			s.addText(
				[
					{
						text: a,
						options: {
							bold: true,
							fontSize: tam,
							color: C.accent1,
							breakLine: true,
						},
					},
					{ text: b, options: { fontSize: 14, color: C.text1 } },
				],
				{
					x: x + 0.2,
					y: y + 0.1,
					w: w - 0.4,
					h: h - 0.2,
					isTextBox: true,
					margin: 0,
					valign: 'middle',
					objectName: b,
				},
			)
		})
	}
	const cabida = (r: number, c: Caja) => {
		const w = Math.min(c.w, c.h * r)
		return { w, h: w / r }
	}

	p.addSection({ title: 'Portada' })
	const s0 = nueva('Portada', 'Portada'),
		v0 = {
			k: 'img',
			src: 'public/img/matla.webp',
			alt: `Mapa de las ${LINEAS.length} líneas de Matla sobre el Valle de Toluca`,
		} as const
	s0.addText(d.titulo, { placeholder: 'title' })
	s0.addText(d.bajada, { placeholder: 'bajada' })
	s0.addImage({
		data: (await imagen(v0)).data,
		x: 6.6,
		y: 0,
		w: 6.733,
		h: 7.5,
		sizing: { type: 'cover', w: 6.733, h: 7.5 },
		altText: v0.alt,
		objectName: 'Mapa',
	})
	texto(
		s0,
		'Propuesta ciudadana independiente. No es un proyecto oficial.\ntransportedetoluca.cesargdm.com, diciembre de 2026',
		{ x: X, y: 6.4, w: 5.6, h: 0.55 },
		{ fontSize: 12, color: C.background2 },
	)
	s0.addNotes(
		'El texto completo de cada lámina está en estas notas y en el PDF.',
	)

	for (const [i, sec] of d.s.entries()) {
		p.addSection({ title: sec.t })
		const s = nueva('Sección', sec.t)
		s.addText(sec.t, { placeholder: 'title' })
		s.addText(sec.r, { placeholder: 'bajada' })
		ruta(s, 5.4, d.s.length, i)
		s.addNotes(`Sección ${i + 1} de ${d.s.length}. ${sec.r}.`)
		for (const l of sec.l) {
			const partes =
				l.vis?.k === 'lineas'
					? LINEAS.flatMap((_, k) => (k % 28 ? [] : [k]))
					: [0]
			for (const [k, ini] of partes.entries()) {
				const s = nueva(l.frase ? 'Contenido' : 'Solo título', sec.t)
				s.addText(
					l.t + (partes.length > 1 ? `, ${k + 1} de ${partes.length}` : ''),
					{ placeholder: 'title' },
				)
				if (l.frase)
					s.addText(l.frase, { placeholder: 'bajada', fit: 'shrink' })
				const y = l.frase ? 1.95 : 1.5,
					c: Caja = { x: X, y, w: W, h: FIN - y },
					v = l.vis
				const lado: Caja = { x: 9.3, y, w: 3.43, h: c.h },
					izq: Caja = { x: X, y, w: 8.3, h: c.h }
				const glosa = () =>
					texto(s, l.d[0], lado, {
						fontSize: 16,
						valign: 'middle',
						objectName: 'Explicación',
					})
				if (!v) {
					if (l.cifras && l.puntos) {
						cifras(s, l.cifras, { ...c, h: 1.65 }, l.cifras.length)
						puntos(s, l, {
							...c,
							y: y + 1.87,
							h: Math.min(c.h - 1.87, Math.ceil(l.puntos.length / 2) * 1.75),
						})
					} else if (l.cifras) cifras(s, l.cifras, c, 4)
					else puntos(s, l, c)
				} else if (v.k === 'img' || v.k === 'svg') {
					const im = await imagen(v),
						donde = l.cifras ? izq : c,
						t = cabida(im.r, donde)
					s.addImage({
						data: im.data,
						x: l.cifras ? X : X + (W - t.w) / 2,
						y: donde.y + (donde.h - t.h) / 2,
						...t,
						altText: v.alt,
						objectName: 'Imagen',
					})
					if (l.cifras)
						cifras(
							s,
							l.cifras,
							{
								...lado,
								x: X + t.w + 0.3,
								w: W - t.w - 0.3,
								y: donde.y + (donde.h - t.h) / 2,
								h: t.h,
							},
							1,
						)
				} else if (v.k === 'tabla') {
					const h = Math.min(0.62, (c.h - 0.05) / (v.filas.length + 1)),
						libre = c.h - h * (v.filas.length + 1)
					tabla(
						s,
						v.cab,
						v.filas,
						c,
						v.w ?? v.cab.map(() => 1),
						v.filas.length > 8 ? 14 : 15,
						h,
					)
					if (libre > 0.95)
						texto(
							s,
							l.d[0],
							{ x: X, y: FIN - libre + 0.25, w: W, h: libre - 0.25 },
							{ fontSize: 16, objectName: 'Explicación' },
						)
				} else if (v.k === 'barras') {
					barra(
						s,
						v.titulo,
						v.filas.map(([n, x]) => ({ n, v: x })),
						izq,
						{ dataLabelFormatCode: fmt[v.dec ?? 0] },
					)
					glosa()
				} else if (v.k === 'pares') {
					v.grupos.forEach((g, j) =>
						barra(
							s,
							g.n,
							[
								{ n: 'Hoy', v: g.hoy },
								{ n: 'Matla', v: g.matla },
							],
							{
								x: X + (j % 2) * 4.3,
								y: y + Math.floor(j / 2) * (c.h / 2),
								w: 4.1,
								h: c.h / 2 - 0.1,
							},
							{
								chartColors: [HEX.accent2, HEX.accent1],
								titleFontSize: 13,
								valAxisMaxVal: 1.35 * Math.max(g.hoy, g.matla),
							},
						),
					)
					glosa()
				} else if (v.k === 'rangos') {
					barra(
						s,
						'Metros entre paradas, mediana',
						ciudades.map((x) => ({ n: x.red, v: x.mediana })),
						izq,
						{
							chartColors: ciudades.map((x) =>
								x.red.startsWith('Matla') ? HEX.accent1 : '8896A8',
							),
						},
					)
					texto(s, l.d.join('\n\n'), lado, { valign: 'middle' })
				} else if (v.k === 'curva') {
					s.addChart(
						p.ChartType.line,
						[
							{
								name: 'Beneficio por peso',
								labels: E.curva.map((x: { n: number }) => String(x.n)),
								values: E.curva.map((x: { bc: number }) => x.bc),
							},
							{
								name: 'Se recupera cada peso',
								labels: E.curva.map((x: { n: number }) => String(x.n)),
								values: E.curva.map(() => 1),
							},
						],
						{
							...izq,
							...eje,
							title: 'Beneficio por peso según las líneas construidas',
							chartColors: [HEX.accent1, HEX.dk1],
							lineSize: 3,
							lineDataSymbol: 'none',
							valAxisMinVal: Math.min(
								0.4,
								Math.floor(
									Math.min(...E.curva.map((x: { bc: number }) => x.bc)) * 5,
								) / 5,
							),
							valAxisMaxVal: 1.2,
							valAxisMajorUnit: 0.2,
							valAxisLabelFormatCode: '0.0',
							valGridLine: { color: 'E3E8EE', size: 0.75 },
							showCatAxisTitle: true,
							catAxisTitle:
								'Líneas construidas, de la más barata a la más cara por pasajero',
							catAxisTitleFontSize: 12,
							catAxisTitleFontFace: F,
							showLegend: true,
							legendPos: 'b',
							legendFontSize: 12,
							altText: 'Curva de beneficio por peso',
							objectName: 'Curva',
						},
					)
					cifras(
						s,
						(
							[
								['piloto', 'con el piloto'],
								['primera', 'con la primera etapa'],
								['ligera', `con las ${LINEAS.length} líneas y carril ligero`],
							] as const
						).map(([k2, t]) => [`$${n2(S[k2].bc)}`, `por peso, ${t}`]),
						lado,
						1,
					)
				} else if (v.k === 'sens') {
					const e = E.sens as { n: string; mal: number; bien: number }[]
					s.addChart(
						p.ChartType.bar,
						[
							{
								name: 'Si sale mal',
								labels: e.map((x) => x.n),
								values: e.map((x) => x.mal),
							},
							{
								name: 'Si sale bien',
								labels: e.map((x) => x.n),
								values: e.map((x) => x.bien),
							},
						],
						{
							...izq,
							...eje,
							barDir: 'bar',
							title: 'Beneficio por peso, piloto',
							catAxisOrientation: 'maxMin' as never,
							valAxisHidden: true,
							valAxisMinVal: 0,
							valAxisMaxVal:
								1.15 * Math.max(...e.flatMap((x) => [x.mal, x.bien])),
							valGridLine: { style: 'none' },
							showValue: true,
							dataLabelPosition: 'outEnd',
							dataLabelFormatCode: '0.00',
							dataLabelFontSize: 11,
							catAxisLabelFontSize: 11,
							chartColors: [HEX.accent2, HEX.accent1],
							barGapWidthPct: 40,
							showLegend: true,
							legendPos: 'b',
							legendFontSize: 12,
							altText: 'Sensibilidad por supuesto',
							objectName: 'Sensibilidad',
						},
					)
					glosa()
				} else if (v.k === 'gantt') {
					const x0 = 4.6,
						a = (X + W - x0) / 60,
						h = (c.h - 0.5) / v.tareas.length
					for (let j = 0; j < 5; j++) {
						s.addShape(R.rect, {
							x: x0 + j * 12 * a,
							y,
							w: 12 * a,
							h: c.h,
							fill: { color: j % 2 ? C.background1 : C.background2 },
							line: { color: C.background1, width: 0 },
							objectName: `Fondo año ${j + 1}`,
						})
						texto(
							s,
							`Año ${j + 1}`,
							{ x: x0 + j * 12 * a, y: y + 0.1, w: 12 * a, h: 0.3 },
							{ align: 'center', color: C.accent5, objectName: `Año ${j + 1}` },
						)
					}
					v.tareas.forEach(([n, ini2, fin, col], j) => {
						const yy = y + 0.5 + j * h
						texto(
							s,
							n,
							{ x: X, y: yy, w: 3.9, h },
							{ fontSize: 16, valign: 'middle' },
						)
						s.addShape(R.roundRect, {
							x: x0 + ini2 * a,
							y: yy + h / 2 - 0.19,
							w: (fin - ini2) * a,
							h: 0.38,
							rectRadius: 0.06,
							fill: {
								color:
									{
										'#DB1F7F': C.accent6,
										'#1769E0': C.accent4,
										'#7A3FE0': C.accent5,
									}[col ?? ''] ?? C.accent1,
							},
							line: { color: C.background1, width: 0 },
							objectName: `${n}, mes ${ini2} a ${fin}`,
						})
					})
				} else if (v.k === 'lineas') {
					const g = LINEAS.slice(ini, ini + 28)
					for (const [j, m] of [g.slice(0, 14), g.slice(14)].entries())
						if (m.length)
							tabla(
								s,
								['Línea', 'Recorrido', 'Cada', 'Ascensos'],
								m.map((q) => [q.cod, q.n, cadaMin(q.cada), n0(q.asc)]),
								{ x: X + j * 6.15, y, w: 5.98, h: c.h },
								[0.7, 3.65, 0.65, 0.98],
								10,
								0.262,
							)
				} else
					usadas.forEach((q, j) => {
						const m = Math.ceil(usadas.length / 2),
							h = c.h / m
						s.addText(
							[
								{
									text: FUENTES[q][0],
									options: {
										bold: true,
										fontSize: 12,
										hyperlink: { url: FUENTES[q][1] },
										breakLine: true,
									},
								},
								{
									text: FUENTES[q][2],
									options: { fontSize: 11, color: C.accent5 },
								},
							],
							{
								x: X + Math.floor(j / m) * 6.15,
								y: y + (j % m) * h,
								w: 5.9,
								h,
								isTextBox: true,
								margin: 0,
								valign: 'top',
								objectName: FUENTES[q][0],
							},
						)
					})
				if (l.pie || l.f)
					s.addText(
						[
							...(l.pie ? [{ text: l.pie + ' ' }] : []),
							...(l.f
								? [
										{ text: 'Fuente: ' },
										...l.f.flatMap((q, j) => [
											...(j ? [{ text: '; ' }] : []),
											{
												text: FUENTES[q][0],
												options: { hyperlink: { url: FUENTES[q][1] } },
											},
										]),
									]
								: []),
						],
						{
							x: X,
							y: 6.52,
							w: W,
							h: 0.36,
							isTextBox: true,
							margin: 0,
							fontSize: 10,
							color: C.accent5,
							valign: 'top',
							objectName: 'Fuente',
						},
					)
				s.addNotes([l.frase, ...l.d, l.pie].filter(Boolean).join('\n\n'))
			}
		}
	}
	p.addSection({ title: 'Cierre' })
	const fin = nueva('Sección', 'Cierre')
	fin.addText('Revísala, corrígela, úsala', { placeholder: 'title' })
	fin.addText(
		'El simulador, el laboratorio y los datos están en transportedetoluca.cesargdm.com',
		{ placeholder: 'bajada' },
	)
	ruta(fin, 5.4, d.s.length, d.s.length - 1)
	fin.addNotes(
		'Matla es una propuesta ciudadana independiente hecha por una persona con ayuda de IA y datos públicos. No está avalada por ninguna autoridad.',
	)
	await p.writeFile({ fileName: archivo })
	await tema(archivo)
	return total
}
