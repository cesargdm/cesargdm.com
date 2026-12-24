// Con `bun run dev -- --port 5199` abierto: bun tools/escenas-base.ts <carpeta>. Imprime la posición de cada cota.
import { chromium } from 'playwright'
const b = await chromium.launch({
		channel: 'chrome',
		args: ['--use-angle=metal', '--enable-gpu'],
	}),
	sal = process.argv[2]
await Promise.all(
	['avenida', 'angosta', 'local', 'troncal'].map(async (e) => {
		const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
		p.on('pageerror', (x) => console.error(e, x.message))
		await p.goto(`http://localhost:5199/tools/escenas.html?e=${e}`)
		await p.waitForSelector('body[data-puntos]', { timeout: 20000 })
		console.log(e, await p.getAttribute('body', 'data-puntos'))
		await p.screenshot({ path: `${sal}/${e}.png` })
	}),
)
await b.close()
