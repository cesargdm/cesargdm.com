import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'

const html = await Bun.file('dist/index.html').text()
const res = await Bun.file('dist/data/resumen.json').json()

test('todo archivo local que citan las páginas existe', () => {
	const paginas = readdirSync('dist', { recursive: true })
		.filter((f) => String(f).endsWith('.html'))
		.map((f) => readFileSync(`dist/${f}`, 'utf8'))
	expect(paginas.length).toBeGreaterThanOrEqual(8)
	const rutas = [
		...paginas.join('').matchAll(/(?:src|href|poster)="(\/[^"?#]*)/g),
	].map((m) => m[1])
	expect(rutas.length).toBeGreaterThan(10)
	for (const r of rutas)
		expect([
			r,
			existsSync(`dist${r.endsWith('/') ? r + 'index.html' : r}`),
		]).toEqual([r, true])
	for (const f of [
		'og.jpg',
		'404.html',
		'_headers',
		'icon-512.png',
		'robots.txt',
	])
		expect([f, existsSync(`dist/${f}`)]).toEqual([f, true])
})

test('las cifras escritas en la portada son las de la simulación', () => {
	const c = res.costos,
		n = (x: number) => Math.round(x).toLocaleString('en-US')
	for (const x of [c.capex_total, c.opex_total, res.base.en_ruta_max])
		expect(html).toContain(n(x))
	expect(html).toContain(`$${c.tarifa} con transbordos`)
	expect(html).toContain('$' + c.hoy_gasto.toFixed(2))
	expect(
		Math.abs(
			Object.values<number>(c.capex).reduce((a, b) => a + b) - c.capex_total,
		),
	).toBeLessThan(5)
})

test('ningún archivo rebasa el límite de 25 MiB de Cloudflare', () => {
	for (const f of readdirSync('dist', { recursive: true }) as string[])
		expect(statSync(`dist/${f}`).size).toBeLessThan(25 * 1024 * 1024)
})

test('el video responde por rangos, como exige Safari', async () => {
	const { default: w } = await import('../src/video.worker')
	const pide = (range: string) =>
		w.fetch(new Request('https://x/video/a.mp4', { headers: { range } }), {
			ASSETS: { fetch: async () => new Response('0123456789') },
		})
	for (const [r, cuerpo, cr] of [
		['bytes=0-1', '01', 'bytes 0-1/10'],
		['bytes=7-', '789', 'bytes 7-9/10'],
		['bytes=-2', '89', 'bytes 8-9/10'],
		['bytes=8-99', '89', 'bytes 8-9/10'],
	]) {
		const x = await pide(r)
		expect([x.status, await x.text(), x.headers.get('content-range')]).toEqual([
			206,
			cuerpo,
			cr,
		])
	}
	expect((await pide('bytes=10-')).status).toBe(416)
})
