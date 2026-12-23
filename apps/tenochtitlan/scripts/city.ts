/** Packs the page that draws the city, with its files, into one: assets/city.html. */
import path from 'node:path'

const app = path.join(import.meta.dir, '..')
const files = path.join(app, '../../public/tenochtitlan')

const { outputs } = await Bun.build({
	entrypoints: [
		path.join(app, 'src/city/page.ts'),
		path.join(app, '../../packages/tenochtitlan/scene/carver.worker.ts'),
	],
	target: 'browser',
	minify: true,
	define: { SIMULATOR: String(process.env['SIMULATOR'] === '1') },
	plugins: [
		{
			name: 'one three',
			setup(build) {
				// The shared city lies outside the app, where only the website's copy is found.
				build.onResolve({ filter: /^three(?:\/|$)/ }, ({ path: name }) => ({
					path: Bun.resolveSync(name, app),
				}))
				build.onResolve({ filter: /^@city\// }, ({ path: name }) => ({
					path: Bun.resolveSync(
						path.join(app, '../../packages/tenochtitlan', name.slice(6)),
						app,
					),
				}))
			},
		},
	],
})

const data = Object.fromEntries(
	await Promise.all(
		(
			[
				'near.bin',
				'far.bin',
				'surfaces.webp',
				'leaves.webp',
				'clouds.webp',
			] as const
		).map(async (name) => {
			const bytes = await Bun.file(path.join(files, name)).bytes()
			const type = name.endsWith('webp')
				? 'image/webp'
				: 'application/octet-stream'
			return [name, `data:${type};base64,${bytes.toBase64()}`] as const
		}),
	),
)
const [main, carver] = await Promise.all(outputs.map((file) => file.text()))
const script = `const FILES = ${JSON.stringify(data)}, CARVER = ${JSON.stringify(carver)};\n${main}`
const page = await Bun.file(path.join(app, 'src/city/page.html')).text()
await Bun.write(
	path.join(app, 'assets/city.html'),
	page.replace('/* city */', () =>
		script.replaceAll('</script', String.raw`<\/script`),
	),
)
