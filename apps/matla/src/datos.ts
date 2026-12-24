export type Veh = 'A18' | 'E12' | 'E9'
export type Linea = {
	id: string
	code: string
	name: string
	a: string
	b: string
	color: string
	sector: string
	veh: Veh
	i: number
	km: [number, number]
	min: [number, number]
	lane: number
	geo: [number[], number[]]
	si: [number[], number[]]
	stops: [string[], string[]]
	sb: [number[], number[]]
	flota: Record<string, number>
	asc: Record<string, number[]>
	interv: Record<string, number[]>
}
export type Red = {
	bb: number[]
	esq: [number, number][]
	lines: Linea[]
	tren: { names: string[]; xy: [number, number][] }
}
export type Dia = {
	viajes: number
	ascensos: number
	min: number
	min_todos: number
	min_franja: number[]
	mediana: number
	espera: number
	transb: number
	mas60: number
	dejados: number
	salidas: number
	flota: number
	en_ruta_max: number
	flota_tipo: Record<Veh, number>
	por_hora: number[]
	ocup: number
	poi: Record<string, { llegan: number[]; salen: number[] }>
	kmdia: number
	tren: number
}
export type Poi = {
	id: string
	n: string
	t: string
	c: [number, number]
	r: number
}

export const DIAS = [
	'lunes',
	'martes',
	'miércoles',
	'jueves',
	'viernes',
	'sábado',
	'domingo',
]
export const BUS: Record<
	Veh,
	{
		nombre: string
		tipo: string
		largo: number
		plazas: number
		asientos: number
		kwh: number
		consumo: number
		autonomia: number
		carga: string
		precio: number
	}
> = {
	A18: {
		nombre: 'Ocelote',
		tipo: 'Articulado de 18 m',
		largo: 18,
		plazas: 160,
		asientos: 38,
		kwh: 564,
		consumo: 1.9,
		autonomia: 330,
		carga: '3.5 h',
		precio: 18,
	},
	E12: {
		nombre: 'Coyote',
		tipo: 'Padrón de 12 m',
		largo: 12,
		plazas: 90,
		asientos: 32,
		kwh: 350,
		consumo: 1.25,
		autonomia: 280,
		carga: '3 h',
		precio: 9,
	},
	E9: {
		nombre: 'Cacomixtle',
		tipo: 'Midibús de 10 m',
		largo: 10,
		plazas: 60,
		asientos: 24,
		kwh: 287,
		consumo: 0.95,
		autonomia: 300,
		carga: '3 h',
		precio: 7.5,
	},
}
export const nf = new Intl.NumberFormat('es-MX')
export const n0 = (x: number) => nf.format(Math.round(x))
export const hhmm = (t: number) =>
	`${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`
export const json = async <T>(u: string): Promise<T> => {
	const r = await fetch(u)
	if (!r.ok) throw new Error(`${u}: ${r.status}`)
	return r.json()
}

export const mx = (lng: number) => (lng + 180) / 360
export const my = (lat: number) =>
	0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)
export const lngOf = (x: number) => x * 360 - 180
export const latOf = (y: number) =>
	(Math.atan(Math.exp((0.5 - y) * 2 * Math.PI)) * 360) / Math.PI - 90

/** Trazo de una dirección: vértices en mercator, distancia acumulada (m) e índice de vértice de cada parada. */
export type Trazo = {
	x: Float64Array
	y: Float64Array
	d: Float64Array
	si: number[]
	ln: Linea | null
	dir: number
	color: [number, number, number]
	plazas: number
	largo: number
}

const M = 40075016.7 * Math.cos((19.3 * Math.PI) / 180)
export const METRO = 1 / M
const rgb = (h: string): [number, number, number] =>
	[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255) as [
		number,
		number,
		number,
	]

export function trazo(
	pts: [number, number][],
	si: number[],
	ln: Linea | null,
	dir: number,
	color: string,
	plazas: number,
	largo: number,
): Trazo {
	const n = pts.length,
		x = new Float64Array(n),
		y = new Float64Array(n),
		d = new Float64Array(n)
	for (let i = 0; i < n; i++) {
		x[i] = mx(pts[i][0])
		y[i] = my(pts[i][1])
		if (i) d[i] = d[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]) * M
	}
	return { x, y, d, si, ln, dir, color: rgb(color), plazas, largo }
}
export function puntos(flat: number[]): [number, number][] {
	const out: [number, number][] = []
	let a = 0,
		b = 0
	for (let i = 0; i < flat.length; i += 2) {
		a += flat[i]
		b += flat[i + 1]
		out.push([a / 1e5, b / 1e5])
	}
	return out
}
export function trazos(red: Red): Trazo[] {
	const T: Trazo[] = []
	for (const l of red.lines)
		for (const d of [0, 1] as const)
			T[2 * l.i + d] = trazo(
				puntos(l.geo[d]),
				l.si[d],
				l,
				d,
				l.color,
				BUS[l.veh].plazas,
				BUS[l.veh].largo,
			)
	const q = red.tren.xy,
		n = red.lines.length * 2
	T[n] = trazo(q, [0, 1, 2, 3], null, 0, '#8A1538', 719, 100)
	T[n + 1] = trazo([...q].reverse(), [0, 1, 2, 3], null, 1, '#8A1538', 719, 100)
	return T
}

export type Corridas = {
	nR: number
	nA: number
	ld: Uint16Array
	veh: Uint16Array
	t0: Float32Array
	tf: Float32Array
	off: Uint32Array
	arr: Float32Array
	carga: Uint8Array
	suben: Uint8Array
	a0: Uint16Array
	a1: Uint16Array
	ox: Float64Array
	oy: Float64Array
	dx: Float64Array
	dy: Float64Array
	uso: Uint8Array
	lp: Uint32Array
	lr: Uint16Array | Uint32Array
	lb: Uint8Array | Uint16Array
	la: Uint8Array | Uint16Array
}
/** Mismo orden que escribe sim/07_sim.py. Tiempos en minutos desde medianoche. */
export function leer(
	buf: ArrayBuffer,
	T: Trazo[],
	aMerc: (x: number, y: number) => [number, number],
	bb: number[],
): Corridas {
	const [magia, nR, nS, nA, nL] = new Uint32Array(buf, 0, 5)
	if (magia !== 0x4d41544c) throw new Error('archivo de simulación inválido')
	let p = 20
	const u16 = (n: number) => {
		const r = new Uint16Array(buf, p, n)
		p += n * 2
		return r
	}
	const u8 = (n: number) => {
		const r = new Uint8Array(buf, p, n)
		p += n
		return r
	}
	const ld = u16(nR),
		veh = u16(nR),
		rt = u16(nR),
		a0 = u16(nA),
		a1 = u16(nA),
		qx = u16(nA),
		qy = u16(nA),
		qx2 = u16(nA),
		qy2 = u16(nA),
		lr = u16(nL)
	const d8 = u8(nS),
		carga = u8(nS),
		suben = u8(nS),
		nl = u8(nA),
		uso = u8(nA),
		lb = u8(nL),
		la = u8(nL)
	const off = new Uint32Array(nR + 1),
		arr = new Float32Array(nS),
		t0 = new Float32Array(nR),
		tf = new Float32Array(nR)
	for (let r = 0; r < nR; r++) {
		const m = T[ld[r]].si.length
		let t = (t0[r] = rt[r] / 12)
		for (let k = 0; k < m; k++) arr[off[r] + k] = t += d8[off[r] + k] / 12
		tf[r] = t
		off[r + 1] = off[r] + m
	}
	if (off[nR] !== nS) throw new Error('paradas y corridas no cuadran')
	const lp = new Uint32Array(nA + 1),
		X = [
			new Float64Array(nA),
			new Float64Array(nA),
			new Float64Array(nA),
			new Float64Array(nA),
		]
	const w = (bb[2] - bb[0]) / 65535,
		h = (bb[3] - bb[1]) / 65535
	for (let a = 0; a < nA; a++) {
		lp[a + 1] = lp[a] + nl[a]
		const o = aMerc(bb[0] + qx[a] * w, bb[1] + qy[a] * h),
			d = aMerc(bb[0] + qx2[a] * w, bb[1] + qy2[a] * h)
		X[0][a] = o[0]
		X[1][a] = o[1]
		X[2][a] = d[0]
		X[3][a] = d[1]
	}
	return {
		nR,
		nA,
		ld,
		veh,
		t0,
		tf,
		off,
		arr,
		carga,
		suben,
		a0,
		a1,
		ox: X[0],
		oy: X[1],
		dx: X[2],
		dy: X[3],
		uso,
		lp,
		lr,
		lb,
		la,
	}
}

/** UTM 14N → mercator normalizado, por interpolación bilineal de las cuatro esquinas del recuadro. */
export function bilineal(bb: number[], esq: [number, number][]) {
	const q = esq.map(([a, b]) => [mx(a), my(b)])
	return (x: number, y: number): [number, number] => {
		const u = (x - bb[0]) / (bb[2] - bb[0]),
			v = (y - bb[1]) / (bb[3] - bb[1])
		const f = (k: 0 | 1) =>
			(q[0][k] * (1 - u) + q[1][k] * u) * (1 - v) +
			(q[2][k] * (1 - u) + q[3][k] * u) * v
		return [f(0), f(1)]
	}
}
export async function abrir(url: string): Promise<ArrayBuffer> {
	const r = await fetch(url)
	if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`)
	return new Response(
		r.body.pipeThrough(new DecompressionStream('gzip')),
	).arrayBuffer()
}

export type Hoy = { geo: number[][]; si: number[][] }
/** Los 622 derroteros actuales, cada uno en un solo sentido. */
export const trazosHoy = (h: Hoy): Trazo[] =>
	h.geo.map((g, i) =>
		trazo(
			puntos(g),
			h.si[i],
			{ i: i >> 1, sector: 'H' } as Linea,
			0,
			'#D0492C',
			50,
			10,
		),
	)
