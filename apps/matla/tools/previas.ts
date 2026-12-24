import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'

// Vistas previas de las tarjetas de la portada. Con `bun run dev -- --port 5199` abierto: bun tools/previas.ts
import { chromium } from 'playwright'
const T = mkdtempSync(tmpdir() + '/previas-'),
	U = 'http://localhost:5199'
const b = await chromium.launch({
		channel: 'chrome',
		args: ['--use-angle=metal', '--enable-gpu'],
	}),
	p = await b.newPage({
		viewport: { width: 1200, height: 750 },
		deviceScaleFactor: 1,
	})
const webp = async (n: string) => {
	const r = Bun.spawnSync([
		'cwebp',
		'-quiet',
		'-q',
		'82',
		`${T}/${n}.png`,
		'-o',
		`public/img/previa-${n}.webp`,
	])
	if (r.exitCode) throw new Error(r.stderr.toString())
}
const lamina = async (n: string, fondo: string, html: string) => {
	await p.setContent(
		`<base href="${U}/"><link rel="stylesheet" href="/src/paginas.css"><style>html,body{margin:0;background:${fondo}}body{width:1200px;height:750px;overflow:hidden;position:relative}</style>${html}`,
	)
	await p.waitForTimeout(900)
	await p.screenshot({ path: `${T}/${n}.png` })
	await webp(n)
}
const tomar = async (ruta: string, sel: string, n = 0) => {
	await p.goto(U + ruta)
	const l = p.locator(sel).nth(n)
	await l.scrollIntoViewIfNeeded({ timeout: 8000 })
	await p.addStyleTag({ content: '#modelos,#colores{visibility:hidden}' })
	await p.waitForTimeout(3500)
	return 'data:image/png;base64,' + (await l.screenshot()).toString('base64')
}
const svg = async (ruta: string, sel: string, n = 0) => {
	await p.goto(U + ruta)
	return p
		.locator(sel)
		.nth(n)
		.evaluate((e) => e.outerHTML)
}

const curva = await svg(
		'/caso/',
		'#escenarios .medio svg.solo-g, #escenarios .medio .solo-g svg',
	),
	gantt = await svg(
		'/plan/',
		'.cabeza .medio svg.solo-g, .cabeza .medio .solo-g svg',
	)
await lamina(
	'caso',
	'#0B3B30',
	`<div style="position:absolute;left:140px;top:60px;width:920px;box-sizing:border-box;background:#fff;border-radius:28px;padding:44px 48px">${curva}</div>`,
)
await lamina(
	'plan',
	'#E3F4ED',
	`<div style="position:absolute;left:170px;top:70px;width:860px;box-sizing:border-box;background:#fff;border-radius:28px;padding:40px 44px">${gantt}</div>`,
)
await p.setViewportSize({ width: 1200, height: 750 })
const bus = await tomar('/diseno/', '#visor'),
	app = await tomar('/app/', '.telefono')
await lamina(
	'diseno',
	'#D3DDE7',
	`<img src="${bus}" style="position:absolute;left:0;top:-20px;width:100%">`,
)
await lamina(
	'app',
	'#1769E0',
	`<img src="${app}" style="position:absolute;left:50%;top:50px;width:620px;translate:-50% 0;border-radius:96px 96px 0 0">`,
)
const docs = ['iniciativa-privada', 'pasajeros', 'gobierno'].map((n) => {
	const f = `${T}/${n}`
	Bun.spawnSync([
		'pdftoppm',
		'-r',
		'110',
		'-f',
		'1',
		'-l',
		'1',
		'-singlefile',
		'-png',
		`public/descargas/matla-${n}.pdf`,
		f,
	])
	return f
})
const img = await Promise.all(
	docs.map(
		async (f) =>
			'data:image/png;base64,' +
			Buffer.from(await Bun.file(f + '.png').arrayBuffer()).toString('base64'),
	),
)
await lamina(
	'descargas',
	'#EFF3F7',
	img
		.map(
			(s, i) =>
				`<img src="${s}" style="position:absolute;width:440px;border-radius:12px;box-shadow:0 18px 50px rgb(15 28 46/.28);top:${[110, 110, 50][i]}px;left:${[90, 670, 380][i]}px;rotate:${[-7, 7, 0][i]}deg">`,
		)
		.join(''),
)
await b.close()
