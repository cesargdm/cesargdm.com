/** Graba los videos cuadro a cuadro. Uso: bun tools/video.ts <matla|fondo|og|vertical> [url] */
import { chromium } from 'playwright'

const [que = 'matla', base = 'http://localhost:5199'] = process.argv.slice(2)
type K = {
	s: number
	t: number
	dia: number
	c: [number, number]
	z: number
	p: number
	b: number
	texto: string
	linea?: string
	bus?: boolean
}
const V = [-99.63, 19.3] as [number, number],
	TER = [-99.643, 19.274] as [number, number],
	CEN = [-99.6555, 19.291] as [number, number],
	SMA = [-99.535, 19.268] as [number, number]
// Cada clave dura hasta la siguiente; una clave con t menor o día distinto es un corte.
const TOMAS: Record<string, K[]> = {
	matla: [
		{
			s: 0,
			t: 295,
			dia: 4,
			c: V,
			z: 11.1,
			p: 20,
			b: -14,
			texto: 'El Valle de Toluca antes de que amanezca',
		},
		{
			s: 7,
			t: 372,
			dia: 4,
			c: V,
			z: 11.5,
			p: 40,
			b: -8,
			texto: 'Hora pico: todo el Valle se mueve hacia Toluca',
		},
		{
			s: 16,
			t: 462,
			dia: 4,
			c: V,
			z: 11.9,
			p: 48,
			b: 4,
			texto: 'Hora pico: todo el Valle se mueve hacia Toluca',
		},
		{
			s: 20,
			t: 464,
			dia: 4,
			c: TER,
			z: 15.6,
			p: 60,
			b: 24,
			texto: 'Cada punto son 10 personas. Las naranjas esperan su autobús',
		},
		{
			s: 28,
			t: 472,
			dia: 4,
			c: TER,
			z: 16.1,
			p: 62,
			b: 60,
			texto: 'Cada autobús sigue calles reales',
			bus: true,
		},
		{
			s: 38,
			t: 477,
			dia: 4,
			c: TER,
			z: 17.3,
			p: 64,
			b: 20,
			texto: 'Cada autobús sigue calles reales',
			bus: true,
		},
		{
			s: 38.01,
			t: 600,
			dia: 4,
			c: [-99.6, 19.345],
			z: 11.7,
			p: 45,
			b: -12,
			texto: 'M5 Tapiz, del centro a Xonacatlán',
			linea: 'M5',
		},
		{
			s: 45,
			t: 690,
			dia: 4,
			c: [-99.59, 19.35],
			z: 12,
			p: 50,
			b: 2,
			texto: 'M5 Tapiz, del centro a Xonacatlán',
			linea: 'M5',
		},
		{
			s: 45.01,
			t: 1070,
			dia: 4,
			c: CEN,
			z: 13.4,
			p: 58,
			b: -30,
			texto: 'La ciudad regresa a casa',
		},
		{
			s: 55,
			t: 1180,
			dia: 4,
			c: CEN,
			z: 12.6,
			p: 52,
			b: 0,
			texto: 'La ciudad regresa a casa',
		},
		{
			s: 55.01,
			t: 640,
			dia: 6,
			c: SMA,
			z: 13.3,
			p: 52,
			b: 20,
			texto: 'Domingo: día de muebles y zapatos en San Mateo Atenco',
		},
		{
			s: 63,
			t: 740,
			dia: 6,
			c: SMA,
			z: 12.6,
			p: 46,
			b: 4,
			texto: 'Domingo: día de muebles y zapatos en San Mateo Atenco',
		},
		{
			s: 63.01,
			t: 1165,
			dia: 4,
			c: V,
			z: 11.9,
			p: 50,
			b: 8,
			texto: 'Una sola red para todo el Valle',
		},
		{
			s: 71,
			t: 1240,
			dia: 4,
			c: V,
			z: 11.3,
			p: 34,
			b: -4,
			texto: 'Una sola red para todo el Valle',
		},
	],
	vertical: [
		{
			s: 0,
			t: 420,
			dia: 4,
			c: TER,
			z: 11.6,
			p: 45,
			b: -12,
			texto: 'Hora pico: todo el Valle se mueve hacia Toluca',
		},
		{
			s: 7,
			t: 455,
			dia: 4,
			c: TER,
			z: 12.4,
			p: 54,
			b: 6,
			texto: 'Hora pico: todo el Valle se mueve hacia Toluca',
		},
		{
			s: 7.01,
			t: 466,
			dia: 4,
			c: TER,
			z: 15.4,
			p: 60,
			b: 24,
			texto: 'Cada punto son 10 personas',
		},
		{
			s: 12,
			t: 472,
			dia: 4,
			c: TER,
			z: 16.1,
			p: 62,
			b: 60,
			texto: 'Cada autobús sigue calles reales',
			bus: true,
		},
		{
			s: 18,
			t: 476,
			dia: 4,
			c: TER,
			z: 17.1,
			p: 64,
			b: 20,
			texto: 'Cada autobús sigue calles reales',
			bus: true,
		},
		{
			s: 18.01,
			t: 1165,
			dia: 4,
			c: V,
			z: 11.6,
			p: 50,
			b: 8,
			texto: 'Una sola red para todo el Valle',
		},
		{
			s: 25,
			t: 1215,
			dia: 4,
			c: V,
			z: 11,
			p: 34,
			b: -4,
			texto: 'Una sola red para todo el Valle',
		},
	],
	fondo: [
		{
			s: 0,
			t: 1150,
			dia: 4,
			c: [-99.63, 19.262],
			z: 12,
			p: 56,
			b: -16,
			texto: '',
		},
		{
			s: 14,
			t: 1192,
			dia: 4,
			c: [-99.605, 19.266],
			z: 12.1,
			p: 56,
			b: -2,
			texto: '',
		},
	],
	og: [
		{
			s: 0,
			t: 1176,
			dia: 4,
			c: [-99.635, 19.29],
			z: 11.5,
			p: 46,
			b: -8,
			texto: '',
		},
		{
			s: 1 / 30,
			t: 1176,
			dia: 4,
			c: [-99.635, 19.29],
			z: 11.5,
			p: 46,
			b: -8,
			texto: '',
		},
	],
}
const KS = TOMAS[que],
	FPS = que === 'fondo' ? 24 : 30,
	[W, H] =
		que === 'matla'
			? [1920, 1080]
			: que === 'og'
				? [1200, 630]
				: que === 'vertical'
					? [540, 960]
					: [1600, 900]
const nav = await chromium.launch({
	channel: 'chrome',
	args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
})
const p = await nav.newPage({
	viewport: { width: W, height: H },
	deviceScaleFactor: que === 'vertical' ? 2 : 1,
})
p.on('pageerror', (e) => console.error(e))
await p.goto(`${base}/simulador/?video=1&dia=${KS[0].dia}`)
await p.waitForFunction('window.matla', undefined, { timeout: 60000 })
await p.evaluate(() => document.fonts.ready)
const bus: number = await p.evaluate(() => {
	const { capa, T } = (window as any).matla,
		c = capa.c
	let m = -1,
		mq = 0
	for (let r = 0; r < c.nR; r++)
		if (T[c.ld[r]].ln?.code === 'M2' && c.t0[r] < 440 && c.tf[r] > 480) {
			const [k] = capa.tramo(r, 474),
				q = c.carga[c.off[r] + k],
				[x] = capa.punto(T[c.ld[r]], capa.distancia(r, 474))
			if (q > mq && Math.abs(x * 360 - 180 + 99.655) < 0.012) {
				mq = q
				m = r
			}
		}
	return m
})
const dur = KS.at(-1)!.s,
	N = Math.round(dur * FPS),
	dir = `.tmp/v_${que}`
await Bun.$`rm -rf ${dir} && mkdir -p ${dir}`.quiet()
const e = (u: number) => u * u * (3 - 2 * u)
for (let f = 0; f < N; f++) {
	const s = f / FPS,
		i = Math.max(
			0,
			KS.findIndex((k, j) => s >= k.s && s < (KS[j + 1]?.s ?? 1e9)),
		),
		A = KS[i],
		B = KS[i + 1] ?? A,
		u = (s - A.s) / (B.s - A.s || 1),
		v = e(u),
		m = (a: number, b: number) => a + (b - a) * v
	await p.evaluate(
		async (o: any) => {
			const M = (window as any).matla
			if (o.sigue >= 0) {
				const c = M.capa.c,
					r = o.sigue,
					[x, y] = M.capa.punto(M.T[c.ld[r]], M.capa.distancia(r, o.t)),
					q = [
						x * 360 - 180,
						(Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) * 360) / Math.PI - 90,
					]
				o.center = o.center.map(
					(z: number, k: number) => z + (q[k] - z) * o.pega,
				)
			}
			await M.cuadro(o)
		},
		{
			t: A.t + (B.t - A.t) * u,
			dia: A.dia,
			center: [m(A.c[0], B.c[0]), m(A.c[1], B.c[1])],
			zoom: m(A.z, B.z),
			pitch: m(A.p, B.p),
			bearing: m(A.b, B.b),
			texto: A.texto,
			linea: A.linea,
			bus: A.bus ? bus : undefined,
			sigue: A.bus ? bus : -1,
			pega: e(Math.min(1, u * 4)),
		},
	)
	await p.screenshot({
		path: `${dir}/${String(f).padStart(5, '0')}.jpg`,
		type: 'jpeg',
		quality: 93,
	})
	if (f % 150 === 0) console.log(f, N)
}
await nav.close()
const X = [
	'-c:v',
	'libx264',
	'-preset',
	'slow',
	'-pix_fmt',
	'yuv420p',
	'-movflags',
	'+faststart',
	'-an',
]
if (que === 'matla') {
	// Cloudflare no sirve archivos de más de 25 MiB: dos pasadas a 2.6 Mb/s.
	const Y = [
		'-c:v',
		'libx264',
		'-preset',
		'slower',
		'-b:v',
		'2600k',
		'-pix_fmt',
		'yuv420p',
		'-vf',
		'scale=1600:-2:flags=lanczos',
		'-an',
		'-passlogfile',
		`${dir}/pase`,
	]
	await Bun.$`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%05d.jpg ${Y} -pass 1 -f null -`
	await Bun.$`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%05d.jpg ${Y} -pass 2 -movflags +faststart public/video/matla.mp4`
	await Bun.$`cp ${dir}/00450.jpg public/video/matla.jpg`
} else if (que === 'fondo') {
	// Los últimos 2 s se funden con el principio para que el ciclo no salte.
	await Bun.$`ffmpeg -y -loglevel error -framerate 24 -i ${dir}/%05d.jpg -filter_complex ${'[0]split[a][b];[a]trim=start=2,setpts=PTS-STARTPTS[c];[b]trim=end=2,setpts=PTS-STARTPTS[d];[c][d]xfade=transition=fade:duration=2:offset=10'} ${X} -crf 29 public/video/fondo.mp4`
	await Bun.$`ffmpeg -y -loglevel error -i public/video/fondo.mp4 -frames:v 1 -q:v 4 public/video/fondo.jpg`
} else if (que === 'vertical') {
	await Bun.$`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/%05d.jpg ${X} -b:v 2500k -maxrate 4000k -bufsize 6000k .tmp/vertical.mp4`
}
