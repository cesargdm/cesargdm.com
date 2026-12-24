import type { Corridas, Trazo } from './datos'

/** Insumos que escribe `sim/07_sim.py lab`: líneas, intervalos y 1 de cada 10 personas de un martes. */
export type Insumos = {
	nLD: number
	nA: number
	ini: Uint32Array
	T: Float32Array
	celda: Uint16Array
	H: Uint8Array
	carril: Uint8Array
	t0: Uint16Array
	lp: Uint32Array
	linea: Uint16Array
	sube: Uint16Array
	baja: Uint16Array
	pie: Uint16Array
	fin: Uint16Array
}
export function leerInsumos(buf: ArrayBuffer): Insumos {
	const [magia, nLD, nS, nA, nL] = new Uint32Array(buf, 0, 5)
	if (magia !== 0x4c41424e) throw new Error('archivo de laboratorio inválido')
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
	const t0 = u16(nA),
		linea = u16(nL),
		T12 = u16(nS),
		fin = u16(nA),
		pie = u16(nL),
		celda = u16(nS),
		np = u16(nLD),
		sube = u16(nL),
		baja = u16(nL),
		H = u8(nLD * 24),
		carril = u8(nS),
		nl = u8(nA)
	const ini = new Uint32Array(nLD + 1),
		lp = new Uint32Array(nA + 1)
	for (let l = 0; l < nLD; l++) ini[l + 1] = ini[l] + np[l]
	for (let a = 0; a < nA; a++) lp[a + 1] = lp[a] + nl[a]
	if (ini[nLD] !== nS || lp[nA] !== nL)
		throw new Error('archivo de laboratorio incompleto')
	return {
		nLD,
		nA,
		ini,
		T: Float32Array.from(T12, (x) => x / 12),
		celda,
		H,
		carril,
		t0,
		lp,
		linea,
		sube,
		baja,
		pie,
		fin,
	}
}

export type Escenario = {
	frecuencia: number
	demanda: number
	trafico: number
	carriles: boolean
	cupo: number
	cerrada: number
}
export const PROPUESTA: Escenario = {
	frecuencia: 1,
	demanda: 1,
	trafico: 1,
	carriles: true,
	cupo: 1,
	cerrada: -1,
}
export type Ficha = { km: number; plazas: number; troncal: boolean }
export type Resultado = {
	viajes: number
	sinViaje: number
	min: number
	espera: number
	dejados: number
	mas60: number
	enRuta: number
	flota: number
	km: number
	kmLinea: Float64Array
	horasLinea: Float64Array
	flotaLinea: Uint16Array
	lleno: number
	esperan: number[]
}

const FAC = [
	...Array(6).fill(0.88),
	1.05,
	1.15,
	1.12,
	1.03,
	0.98,
	0.98,
	0.98,
	1.08,
	1.1,
	1,
	1,
	1.08,
	1.15,
	1.1,
	1,
	0.92,
	...Array(8).fill(0.88),
]
const GRUPO = 10,
	PIE = 61,
	CARRIL = 24,
	CALLE = 22.2,
	REGULA = 5
export const LAPSO = 10

export function simular(
	q: Insumos,
	F: Ficha[],
	e: Escenario,
	semilla = 7,
): {
	r: Resultado
	c: Omit<Corridas, 'ox' | 'oy' | 'dx' | 'dy' | 'uso' | 'suben'> & {
		quien: Uint32Array
	}
} {
	let s = semilla >>> 0
	const az = () => {
		s = (s + 0x6d2b79f5) | 0
		let t = Math.imul(s ^ (s >>> 15), 1 | s)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
	const normal = () => (az() + az() + az() + az() - 2) * 1.732

	const quien: number[] = []
	for (let a = 0; a < q.nA; a++) {
		const n = Math.floor(e.demanda) + (az() < e.demanda % 1 ? 1 : 0)
		for (let k = 0; k < n; k++) quien.push(a)
	}
	const nA = quien.length,
		lp = new Uint32Array(nA + 1)
	for (let a = 0; a < nA; a++)
		lp[a + 1] = lp[a] + q.lp[quien[a] + 1] - q.lp[quien[a]]
	const nL = lp[nA],
		sube = new Uint32Array(nL),
		baja = new Uint32Array(nL),
		pie = new Float32Array(nL),
		t0 = new Float64Array(nA)
	for (let a = 0; a < nA; a++) {
		t0[a] =
			q.t0[quien[a]] / 12 + (a && quien[a] === quien[a - 1] ? az() * 6 : 0)
		for (let i = lp[a], j = q.lp[quien[a]]; i < lp[a + 1]; i++, j++) {
			sube[i] = q.ini[q.linea[j]] + q.sube[j]
			baja[i] = q.ini[q.linea[j]] + q.baja[j]
			pie[i] = q.pie[j] / 12
		}
	}

	const sal: { t: number; l: number }[] = []
	for (let l = 0; l < q.nLD; l++) {
		if (l >> 1 === e.cerrada) continue
		const tren = l >= q.nLD - 2
		const h0 = q.H[l * 24 + 5] / 10
		for (let t = 285 + az() * Math.min(8, h0); t < 1415;) {
			sal.push({ t, l })
			t +=
				q.H[l * 24 + Math.min(23, Math.floor(t / 60))] /
				10 /
				(tren ? 1 : e.frecuencia)
		}
	}
	sal.sort((a, b) => a.t - b.t)
	const nR = sal.length,
		ld = Uint16Array.from(sal, (x) => x.l),
		rt = Float32Array.from(sal, (x) => x.t),
		off = new Uint32Array(nR + 1)
	for (let r = 0; r < nR; r++)
		off[r + 1] = off[r] + q.ini[ld[r] + 1] - q.ini[ld[r]]
	const nP = off[nR],
		arr = new Float32Array(nP),
		carga = new Uint8Array(nP),
		bajan = new Int32Array(nP).fill(-1)
	const nC = q.celda.reduce((u, v) => Math.max(u, v), 0) + 1,
		cab = new Int32Array(nC).fill(-1),
		cola = new Int32Array(nC).fill(-1),
		marca = new Int32Array(nC).fill(-1),
		sig = new Int32Array(nA).fill(-1)
	const cupo = F.map((f) =>
		Math.max(
			1,
			Math.round(
				(f.plazas * (f.troncal && f.plazas > 500 ? 1 : e.cupo)) / GRUPO,
			),
		),
	)
	const tren = q.nLD - 2

	// montículo binario: id ≥ 0 es una corrida; id < 0, una persona que llega a su parada
	const cap = nR + nA + 8,
		ht = new Float64Array(cap),
		hi = new Int32Array(cap)
	let n = 0
	const mete = (t: number, id: number) => {
		let i = n++
		while (i) {
			const p = (i - 1) >> 1
			if (ht[p] <= t) break
			ht[i] = ht[p]
			hi[i] = hi[p]
			i = p
		}
		ht[i] = t
		hi[i] = id
	}
	const saca = () => {
		const t = ht[--n],
			id = hi[n]
		let i = 0
		for (;;) {
			let c = 2 * i + 1
			if (c >= n) break
			if (c + 1 < n && ht[c + 1] < ht[c]) c++
			if (ht[c] >= t) break
			ht[i] = ht[c]
			hi[i] = hi[c]
			i = c
		}
		ht[i] = t
		hi[i] = id
	}
	const leg = lp.slice(0, nA),
		lr = new Uint32Array(nL).fill(0xffffffff),
		lista = new Float64Array(nA),
		espera = new Float64Array(nA),
		negado = new Uint8Array(nA),
		fin = new Float64Array(nA).fill(-1)
	const pos = new Uint16Array(nR),
		abordo = new Uint16Array(nR),
		sesgo = new Float32Array(nR),
		cuantos = new Int32Array(1440 / LAPSO + 8)
	const anota = (t: number, d: number) => {
		cuantos[Math.min(cuantos.length - 1, Math.floor(t / LAPSO))] += d
	}
	for (let r = 0; r < nR; r++) {
		sesgo[r] = 1 + 0.05 * normal()
		mete(rt[r], r)
	}
	for (let a = 0; a < nA; a++) mete(t0[a] + pie[lp[a]], -a - 1)
	while (n) {
		const t = ht[0],
			id = hi[0]
		saca()
		if (id < 0) {
			const a = -id - 1,
				p = q.celda[sube[leg[a]]]
			lista[a] = t
			sig[a] = -1
			anota(t, 1)
			if (cab[p] < 0) cab[p] = a
			else sig[cola[p]] = a
			cola[p] = a
			continue
		}
		const k = pos[id],
			l = ld[id],
			p = q.ini[l] + k,
			o = off[id] + k,
			tope = q.ini[l + 1],
			ultima = p === tope - 1,
			c = q.celda[p]
		arr[o] = t
		for (let a = bajan[o]; a >= 0;) {
			const s1 = sig[a]
			abordo[id]--
			if (++leg[a] < lp[a + 1]) mete(t + pie[leg[a]], -a - 1)
			else fin[a] = t + q.fin[quien[a]] / 12
			a = s1
		}
		let nb = 0
		if (!ultima && cab[c] >= 0) {
			for (let z = tope - 1; z > p; z--) marca[q.celda[z]] = z
			for (let a = cab[c], previo = -1; a >= 0;) {
				const s1 = sig[a],
					i = leg[a],
					z = sube[i] === p ? baja[i] : marca[q.celda[baja[i]]]
				const sirve =
					z > p &&
					z < tope &&
					q.T[z] - q.T[p] <= 1.2 * (q.T[baja[i]] - q.T[sube[i]]) + 2
				if (sirve && abordo[id] < cupo[l]) {
					if (previo < 0) cab[c] = s1
					else sig[previo] = s1
					if (cola[c] === a) cola[c] = previo
					const y = off[id] + z - q.ini[l]
					sube[i] = p
					baja[i] = z
					sig[a] = bajan[y]
					bajan[y] = a
					abordo[id]++
					nb++
					espera[a] += t - lista[a]
					lr[i] = id
					anota(t, -1)
				} else {
					if (sirve) negado[a] = 1
					previo = a
				}
				a = s1
			}
		}
		carga[o] = Math.min(255, abordo[id] * GRUPO)
		if (ultima) continue
		const tr = F[l].troncal,
			ex = q.carril[p] / 255,
			calle = FAC[Math.min(29, Math.floor(t / 60))] * e.trafico
		const f =
			l >= tren
				? 1
				: e.carriles
					? ex + (1 - ex) * calle
					: (1 + ex * (CARRIL / CALLE - 1)) * calle
		const detenido =
			(Math.max(0, nb * GRUPO - (tr ? 18 : 8)) * (tr ? 0.35 : 1.4)) / 60
		pos[id]++
		mete(
			t +
				detenido +
				(q.T[p + 1] - q.T[p]) * f * sesgo[id] * (1 + 0.06 * normal()),
			id,
		)
	}

	const tf = new Float32Array(nR),
		kmLinea = new Float64Array(q.nLD >> 1),
		horasLinea = new Float64Array(q.nLD >> 1),
		flotaLinea = new Uint16Array(q.nLD >> 1),
		veh = new Uint16Array(nR),
		libres = new Map<number, [number, number][]>(),
		dif = new Int32Array(1800)
	let km = 0,
		llenos = 0,
		nB = 0
	for (let r = 0; r < nR; r++) {
		tf[r] = arr[off[r + 1] - 1]
		const l = ld[r]
		if (l >= tren) continue
		km += F[l].km
		kmLinea[l >> 1] += F[l].km
		horasLinea[l >> 1] += (tf[r] - rt[r] + REGULA) / 60
		nB++
		let mx = 0
		for (let i = off[r]; i < off[r + 1]; i++) mx = Math.max(mx, carga[i])
		if (mx >= Math.min(250, cupo[l] * GRUPO)) llenos++
		dif[Math.floor(rt[r])]++
		dif[Math.min(1799, Math.floor(tf[r]))]--
		const cola1 = libres.get(l) ?? [],
			k = cola1.findIndex((x) => x[0] <= rt[r])
		veh[r] = k >= 0 ? cola1.splice(k, 1)[0][1] : flotaLinea[l >> 1]++
		const cola2 = libres.get(l ^ 1) ?? []
		cola2.push([tf[r] + REGULA, veh[r]])
		libres.set(l ^ 1, cola2)
		libres.set(l, cola1)
	}
	let enRuta = 0,
		x = 0
	for (let i = 0; i < 1440; i++) enRuta = Math.max(enRuta, (x += dif[i]))
	let done = 0,
		sm = 0,
		se = 0,
		s60 = 0,
		sn = 0
	for (let a = 0; a < nA; a++) {
		sn += negado[a]
		if (fin[a] < 0) {
			if (lr[leg[a]] === 0xffffffff) anota(lista[a], -1)
			continue
		}
		done++
		const d = fin[a] - t0[a]
		sm += d
		se += espera[a]
		if (d > 60) s60++
	}

	// al mapa solo van las personas que terminan su viaje
	const si: number[] = []
	for (let a = 0; a < nA; a++) if (fin[a] > 0) si.push(a)
	const orden = Uint32Array.from(si).sort((a, b) => t0[a] - t0[b]),
		m = orden.length
	const vp = new Uint32Array(m + 1),
		a0 = new Uint16Array(m),
		a1 = new Uint16Array(m),
		q2 = new Uint32Array(m)
	let c = 0
	const vr = new Uint32Array(nL),
		vb = new Uint16Array(nL),
		va = new Uint16Array(nL)
	orden.forEach((a, i) => {
		a0[i] = t0[a] * 12
		a1[i] = Math.min(65535, fin[a] * 12)
		q2[i] = quien[a]
		for (let j = lp[a]; j < lp[a + 1]; j++) {
			vr[c] = lr[j]
			const p0 = q.ini[ld[lr[j]]]
			vb[c] = sube[j] - p0
			va[c++] = baja[j] - p0
		}
		vp[i + 1] = c
	})
	let ac = 0
	return {
		r: {
			viajes: done * GRUPO,
			sinViaje: (nA - done) * GRUPO,
			min: sm / done,
			espera: se / done,
			dejados: sn / nA,
			mas60: s60 / done,
			enRuta,
			flota: flotaLinea.reduce((u, v) => u + v, 0),
			km,
			kmLinea,
			horasLinea,
			flotaLinea,
			lleno: llenos / nB,
			esperan: Array.from(
				cuantos.subarray(0, 1440 / LAPSO),
				(v) => (ac += v) * GRUPO,
			),
		},
		c: {
			nR,
			nA: m,
			ld,
			veh,
			t0: rt,
			tf,
			off,
			arr,
			carga,
			a0,
			a1,
			lp: vp,
			lr: vr.slice(0, c),
			lb: vb.slice(0, c),
			la: va.slice(0, c),
			quien: q2,
		},
	}
}

/** Origen y destino en el mapa: a la distancia que cada quien camina, en un rumbo fijo por persona. */
export function ubicar(
	q: Insumos,
	T: Trazo[],
	c: ReturnType<typeof simular>['c'],
	metro: number,
): Corridas {
	const X = [0, 1, 2, 3].map(() => new Float64Array(c.nA))
	for (let a = 0; a < c.nA; a++) {
		const w = c.quien[a],
			i = c.lp[a],
			j = c.lp[a + 1] - 1,
			g = (((w * 2654435761) >>> 0) / 4294967296) * 6.2832
		const p = T[c.ld[c.lr[i]]],
			u = T[c.ld[c.lr[j]]],
			vi = p.si[c.lb[i]],
			vj = u.si[c.la[j]],
			d0 = (q.pie[q.lp[w]] / 12) * PIE * metro,
			d1 = (q.fin[w] / 12) * PIE * metro
		X[0][a] = p.x[vi] + Math.cos(g) * d0
		X[1][a] = p.y[vi] + Math.sin(g) * d0
		X[2][a] = u.x[vj] + Math.cos(g * 3) * d1
		X[3][a] = u.y[vj] + Math.sin(g * 3) * d1
	}
	return {
		...c,
		ox: X[0],
		oy: X[1],
		dx: X[2],
		dy: X[3],
		uso: new Uint8Array(0),
		suben: new Uint8Array(0),
	}
}
