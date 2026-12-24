import { $, quieto } from './comun'
import { json, type Hoy } from './datos'

// Mismo encuadre que sim/09_imagenes.py: los trazos caen sobre las calles de calles.webp.
const W = 1800,
	H = 1125,
	K = W / 0.42,
	KY = K / Math.cos((19.3 * Math.PI) / 180),
	ENTRA = 5.5,
	CRECE = 2.2,
	POR_RUTA = 3
type Ruta = { x: number[]; y: number[]; d: number[]; hecho: number }

export async function inicio() {
	const boton = $('#pausa-hoy')
	if (quieto) return
	const { geo } = await json<Hoy>('/data/hoy.json')
	const rutas = geo.map((g): Ruta => {
		const r: Ruta = { x: [], y: [], d: [], hecho: 0 }
		for (let i = 0, lo = 0, la = 0, d = 0; i < g.length; i += 2) {
			lo += g[i]
			la += g[i + 1]
			const x = (lo / 1e5 + 99.625) * K + W / 2,
				y = H / 2 - (la / 1e5 - 19.3) * KY
			if (i) d += Math.hypot(x - r.x.at(-1)!, y - r.y.at(-1)!)
			r.x.push(x)
			r.y.push(y)
			r.d.push(d)
		}
		return r
	})
	const [red, buses] = ['#hoy-red', '#hoy-buses'].map((s) =>
			$<HTMLCanvasElement>(s),
		),
		a = red.getContext('2d')!,
		b = buses.getContext('2d')!
	let t = 0,
		antes = 0,
		cuadro = 0,
		visible = true,
		pausado = false,
		esc = 1

	const en = (r: Ruta, d: number) => {
		let i = 1,
			f = r.d.length - 1
		while (i < f) {
			const m = (i + f) >> 1
			if (r.d[m] < d) i = m + 1
			else f = m
		}
		const k = (d - r.d[i - 1]) / (r.d[i] - r.d[i - 1] || 1)
		return {
			i,
			x: r.x[i - 1] + (r.x[i] - r.x[i - 1]) * k,
			y: r.y[i - 1] + (r.y[i] - r.y[i - 1]) * k,
		}
	}
	const trazar = (r: Ruta, hasta: number) => {
		if (hasta <= r.hecho) return
		const p = en(r, r.hecho),
			q = en(r, hasta)
		a.beginPath()
		a.moveTo(p.x, p.y)
		for (let i = p.i; i < q.i; i++) a.lineTo(r.x[i], r.y[i])
		a.lineTo(q.x, q.y)
		a.stroke()
		r.hecho = hasta
	}
	const pintar = () => {
		rutas.forEach((r, i) => {
			const k = Math.min(
				1,
				Math.max(0, (t - (i / rutas.length) * ENTRA) / CRECE),
			)
			trazar(r, r.d.at(-1)! * k * (2 - k))
		})
		b.clearRect(0, 0, W, H)
		b.globalAlpha = Math.min(1, Math.max(0, (t - 2) / 3))
		b.beginPath()
		const m = 1.5 / Math.max(esc, 0.6)
		rutas.forEach((r, i) => {
			const L = r.d.at(-1)!
			for (let n = 0; n < POR_RUTA; n++) {
				const d = (((n + ((i * 0.618) % 1)) / POR_RUTA) * L + t * 11) % L
				if (d < r.hecho) {
					const p = en(r, d)
					b.rect(p.x - m, p.y - m, 2 * m, 2 * m)
				}
			}
		})
		b.fill()
	}
	const medir = () => {
		const w = red.clientWidth,
			h = red.clientHeight,
			dpr = Math.min(devicePixelRatio, 2)
		esc = Math.max(w / W, h / H)
		for (const [c, g] of [
			[red, a],
			[buses, b],
		] as const) {
			c.width = w * dpr
			c.height = h * dpr
			g.setTransform(
				esc * dpr,
				0,
				0,
				esc * dpr,
				((w - W * esc) / 2) * dpr,
				(h - H * esc) * 0.42 * dpr,
			)
		}
		a.strokeStyle = 'rgb(255 190 92/.3)'
		a.lineWidth = 1.3 / Math.max(esc, 0.6)
		a.lineJoin = 'round'
		b.fillStyle = '#fff'
		for (const r of rutas) r.hecho = 0
		pintar()
	}
	const paso = (ms: number) => {
		t += Math.min(0.05, (ms - antes) / 1000)
		antes = ms
		pintar()
		cuadro = requestAnimationFrame(paso)
	}
	const seguir = () => {
		cancelAnimationFrame(cuadro)
		if (visible && !pausado) {
			antes = performance.now()
			cuadro = requestAnimationFrame(paso)
		}
	}

	new ResizeObserver(medir).observe(red)
	new IntersectionObserver(([e]) => {
		visible = e.isIntersecting
		seguir()
	}).observe(red)
	boton.hidden = false
	boton.onclick = () => {
		pausado = !pausado
		boton.textContent = pausado ? 'Reproducir' : 'Pausar'
		boton.setAttribute('aria-label', `${boton.textContent} animación del mapa`)
		seguir()
	}
}
export const sinAnimacion = () => {
	$<HTMLImageElement>('#hoy-img').src = '/img/hoy.webp'
}
