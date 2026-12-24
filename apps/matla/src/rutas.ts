import {
	BUS,
	METRO,
	mx,
	my,
	trazos,
	type Linea,
	type Poi,
	type Red,
} from './datos'

const M_MIN = 4500 / 60 / 1.3,
	ACCESO = 800,
	ENLACE = 250,
	VIAJES = 3
export const ABRE = 285,
	CIERRA = 1415,
	TREN_CADA = 15
const TREN_M_MIN = 1000

export type Punto = { x: number; y: number }
export type Ruta = {
	ln: Linea | null
	cod: string
	color: string
	hacia: string
	x: number[]
	y: number[]
	si: number[]
	nodo: number[]
	min: number[]
	nom: string[]
}
export type Lugar = Punto & {
	n: string
	poi: boolean
	cerca: string
	cods: string[]
	pasa: [ruta: number, parada: number][]
}
export type Paso =
	| {
			k: 'camina'
			t0: number
			t1: number
			de: Punto
			a: Punto
			m: number
			hasta: string
	  }
	| { k: 'espera'; t0: number; t1: number; r: number; i: number; cada: number }
	| { k: 'viaja'; t0: number; t1: number; r: number; i: number; j: number }
export type Opcion = {
	t0: number
	t1: number
	pasos: Paso[]
	viajes: number
	anda: number
	tren: boolean
	pagos: number
}
export type Motor = {
	rutas: Ruta[]
	nodos: Punto[]
	enlaces: [number, number][][]
	O: Punto
}

const dist = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)
const limpio = (s: string) =>
	s.replace(/^[,\s]+/, '').replace(/ (De|Del) /g, (d) => d.toLowerCase())
export const cada = (r: Ruta, dia: string, t: number) =>
	r.ln ? r.ln.interv[dia][Math.min(23, Math.floor(t / 60))] : TREN_CADA

export function motor(red: Red): Motor {
	const O = { x: mx(-99.62), y: my(19.29) },
		ids = new Map<string, number>(),
		nodos: Punto[] = []
	const rutas = trazos(red).map((T): Ruta => {
		const x = Array.from(T.x, (v) => (v - O.x) / METRO),
			y = Array.from(T.y, (v) => (v - O.y) / METRO)
		const l = T.ln,
			nom = l
				? l.stops[T.dir as 0 | 1].map(limpio)
				: (T.dir ? [...red.tren.names].reverse() : red.tren.names).map(
						(n) => `Estación ${n}`,
					)
		const total = T.d[T.d.length - 1],
			dura = l ? l.min[T.dir] : total / TREN_M_MIN
		const nodo = T.si.map((v) => {
			const k = `${Math.round(x[v])},${Math.round(y[v])}`
			if (!ids.has(k)) {
				ids.set(k, nodos.length)
				nodos.push({ x: x[v], y: y[v] })
			}
			return ids.get(k)!
		})
		return {
			ln: l,
			cod: l?.code ?? 'Tren',
			color: l?.color ?? '#8A1538',
			hacia: l ? (T.dir ? l.a : l.b) : red.tren.names[T.dir ? 0 : 3],
			x,
			y,
			si: T.si,
			nodo,
			nom,
			min: T.si.map((v) => (T.d[v] / total) * dura),
		}
	})
	const celdas = new Map<string, number[]>(),
		celda = (v: number) => Math.floor(v / ENLACE)
	nodos.forEach((p, i) => {
		const k = `${celda(p.x)},${celda(p.y)}`
		celdas.set(k, [...(celdas.get(k) ?? []), i])
	})
	const enlaces = nodos.map((p) => {
		const v: [number, number][] = []
		for (let a = -1; a < 2; a++)
			for (let b = -1; b < 2; b++)
				for (const j of celdas.get(`${celda(p.x) + a},${celda(p.y) + b}`) ??
					[]) {
					const d = dist(p, nodos[j])
					if (d <= ENLACE) v.push([j, d / M_MIN])
				}
		return v
	})
	return { rutas, nodos, enlaces, O }
}

export function lugares({ rutas, O }: Motor, poi: Poi[]): Lugar[] {
	const P: Lugar[] = poi.map((p) => ({
		n: p.n,
		x: (mx(p.c[0]) - O.x) / METRO,
		y: (my(p.c[1]) - O.y) / METRO,
		poi: true,
		cerca: '',
		cods: [],
		pasa: [],
	}))
	const porNombre = new Map<string, Lugar[]>()
	rutas.forEach((r, k) =>
		r.nodo.forEach((_, i) => {
			const p = { x: r.x[r.si[i]], y: r.y[r.si[i]] },
				g = porNombre.get(r.nom[i]) ?? []
			let l = g.find((q) => dist(p, q) < 400)
			if (!l) {
				l = {
					...p,
					n: r.nom[i],
					poi: false,
					cerca: P.reduce((a, b) => (dist(p, b) < dist(p, a) ? b : a)).n,
					cods: [],
					pasa: [],
				}
				g.push(l)
				porNombre.set(l.n, g)
			}
			if (!l.cods.includes(r.cod)) l.cods.push(r.cod)
			if (!l.pasa.some((q) => q[0] === k)) l.pasa.push([k, i])
		}),
	)
	return [...P, ...[...porNombre.values()].flat()]
}

function cercanos(nodos: Punto[], p: Punto): [number, number][] {
	const d = nodos.map((q) => dist(p, q)),
		min = Math.min(...d)
	// La UAM Lerma queda a 832 m de su parada más próxima; sin esta holgura no tendría rutas.
	const tope = Math.max(ACCESO, Math.min(min + 50, 1500))
	return d.flatMap((v, i): [number, number][] =>
		v <= tope ? [[i, v / M_MIN]] : [],
	)
}

type Ronda = {
	t: Float64Array
	de: Int32Array
	baja: Float64Array
	r: Int16Array
	i: Int16Array
	j: Int16Array
}
function buscar(
	m: Motor,
	A: [number, number][],
	B: [number, number][],
	de: Punto,
	a: Punto,
	hasta: string,
	dia: string,
	t0: number,
	sin: Set<string>,
): Opcion[] {
	const N = m.nodos.length,
		R: Ronda[] = []
	const nueva = (): Ronda => ({
		t: new Float64Array(N).fill(Infinity),
		de: new Int32Array(N),
		baja: new Float64Array(N).fill(Infinity),
		r: new Int16Array(N),
		i: new Int16Array(N),
		j: new Int16Array(N),
	})
	R.push(nueva())
	for (const [n, w] of A) R[0].t[n] = t0 + w
	const out: Opcion[] = []
	for (let k = 1; k <= VIAJES; k++) {
		const p = R[k - 1],
			q = nueva()
		R.push(q)
		m.rutas.forEach((r, ri) => {
			if (sin.has(r.cod)) return
			let salida = Infinity,
				sube = -1
			for (let i = 0; i < r.nodo.length; i++) {
				const n = r.nodo[i],
					o = r.min[i]
				if (salida + o < q.baja[n]) {
					q.baja[n] = salida + o
					q.r[n] = ri
					q.i[n] = sube
					q.j[n] = i
				}
				if (p.t[n] === Infinity) continue
				const s = Math.max(p.t[n] + cada(r, dia, p.t[n]) / 2, ABRE + o) - o
				if (s <= CIERRA && s < salida) {
					salida = s
					sube = i
				}
			}
		})
		for (let n = 0; n < N; n++)
			if (q.baja[n] < Infinity)
				for (const [v, w] of m.enlaces[n])
					if (q.baja[n] + w < q.t[v]) {
						q.t[v] = q.baja[n] + w
						q.de[v] = n
					}
		let fin = -1,
			t1 = Infinity
		for (const [n, w] of B)
			if (q.baja[n] + w < t1) {
				t1 = q.baja[n] + w
				fin = n
			}
		if (fin >= 0) out.push(armar(m, R, k, fin, t0, t1, de, a, hasta, dia))
	}
	return out
}

function armar(
	m: Motor,
	R: Ronda[],
	k: number,
	fin: number,
	t0: number,
	t1: number,
	de: Punto,
	a: Punto,
	hasta: string,
	dia: string,
): Opcion {
	const pasos: Paso[] = [],
		camina = (p: Punto, q: Punto, ini: number, f: number, h: string) => {
			if (dist(p, q) > 1)
				pasos.unshift({
					k: 'camina',
					t0: ini,
					t1: f,
					de: p,
					a: q,
					m: dist(p, q) * 1.3,
					hasta: h,
				})
		}
	camina(m.nodos[fin], a, R[k].baja[fin], t1, hasta)
	for (let n = fin; k > 0; k--) {
		const q = R[k],
			r = q.r[n],
			i = q.i[n],
			j = q.j[n],
			T = m.rutas[r],
			b = T.nodo[i],
			llega = R[k - 1].t[b],
			sube = q.baja[n] - (T.min[j] - T.min[i])
		pasos.unshift(
			{ k: 'espera', t0: llega, t1: sube, r, i, cada: cada(T, dia, llega) },
			{ k: 'viaja', t0: sube, t1: q.baja[n], r, i, j },
		)
		if (k > 1) {
			const v = R[k - 1].de[b]
			camina(m.nodos[v], m.nodos[b], R[k - 1].baja[v], llega, T.nom[i])
			n = v
		} else camina(de, m.nodos[b], t0, llega, T.nom[i])
	}
	const V = pasos.filter((p) => p.k === 'viaja'),
		bus = V.filter((p) => m.rutas[p.r].ln)
	let pagos = 0,
		vence = -1
	for (const p of bus)
		if (p.t0 > vence) {
			pagos++
			vence = p.t0 + 90
		}
	return {
		t0,
		t1,
		pasos,
		viajes: V.length,
		anda: pasos.reduce((s, p) => s + (p.k === 'camina' ? p.t1 - p.t0 : 0), 0),
		tren: V.length > bus.length,
		pagos,
	}
}

/** Hasta tres opciones distintas. Vacío si origen y destino son el mismo lugar o si ya no hay servicio. */
export function planear(
	m: Motor,
	de: Punto,
	a: Punto & { n?: string },
	dia: string,
	t0: number,
): Opcion[] {
	const d = dist(de, a),
		hasta = a.n ?? 'tu destino'
	if (d < 30) return []
	const A = cercanos(m.nodos, de),
		B = cercanos(m.nodos, a),
		corre = (sin: string[]) =>
			buscar(m, A, B, de, a, hasta, dia, t0, new Set(sin))
	const cods = (o: Opcion) =>
			o.pasos.flatMap((p) => (p.k === 'viaja' ? [m.rutas[p.r].cod] : [])),
		peso = (o: Opcion) => o.t1 + 4 * o.viajes
	const todas = corre([]).sort((x, y) => peso(x) - peso(y))
	if (todas[0])
		for (const c of new Set(cods(todas[0]))) todas.push(...corre([c]))
	if (d <= ACCESO)
		todas.push({
			t0,
			t1: t0 + d / M_MIN,
			pasos: [
				{ k: 'camina', t0, t1: t0 + d / M_MIN, de, a, m: d * 1.3, hasta },
			],
			viajes: 0,
			anda: d / M_MIN,
			tren: false,
			pagos: 0,
		})
	todas.sort((x, y) => peso(x) - peso(y))
	const vistas = new Set<string>(),
		tope = todas[0] ? (todas[0].t1 - t0) * 1.6 + 10 : 0
	const utiles = todas.filter((o) => {
		const k = cods(o).join()
		return (
			o.t1 - t0 <= tope &&
			!todas.some((x) => x.viajes < o.viajes && x.t1 <= o.t1) &&
			!vistas.has(k) &&
			vistas.add(k)
		)
	})
	const directa = utiles.reduce(
		(x, y) => (y.viajes < x.viajes ? y : x),
		utiles[0],
	)
	return utiles.filter(
		(o, i) =>
			i < 2 || o === directa || (i === 2 && utiles.indexOf(directa) < 2),
	)
}

/** Llegadas simuladas: cada línea pasa a intervalos fijos desde un desfase propio. */
export function llegadas(
	r: Ruta,
	ri: number,
	i: number,
	dia: string,
	t: number,
): number[] {
	const h = cada(r, dia, t),
		o = r.min[i],
		prim = ABRE + o,
		fase = prim + (((ri * 7919) % 97) / 97) * h
	const s = t <= fase ? fase : fase + Math.ceil((t - fase) / h) * h
	return [s, s + h].filter((v) => v <= CIERRA + o)
}

/** 0 hay asientos, 1 de pie con espacio, 2 lleno. Supone que a bordo va la mitad de quienes suben en el recorrido. */
export function ocupacion(l: Linea, dia: string, t: number): 0 | 1 | 2 {
	const h = Math.min(23, Math.floor(t / 60)),
		van = (l.asc[dia][h + 1] * l.interv[dia][h]) / 120 / 2,
		b = BUS[l.veh]
	return van < b.asientos ? 0 : van < b.plazas * 0.6 ? 1 : 2
}
