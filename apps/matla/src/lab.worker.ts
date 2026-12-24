import {
	type Red,
	abrir,
	json,
	METRO,
	trazos,
	trazosHoy,
	type Hoy,
} from './datos'
import type { Trazo } from './datos'
import {
	type Escenario,
	type Insumos,
	leerInsumos,
	simular,
	ubicar,
} from './motor'

export type NombreRed = 'hoy' | 'matla'
export type Pedido = { id: number; red: NombreRed; e: Escenario }
type Lista = { q: Insumos; T: Trazo[]; F: Parameters<typeof simular>[1] }
const cargas = new Map<NombreRed, Promise<Lista>>()
const cargar = (k: NombreRed) => {
	let p = cargas.get(k)
	if (!p) {
		p = (async () => {
			const [red, b] = await Promise.all([
					json<Red>('/data/red.json'),
					abrir(`/data/lab-${k}.bin`),
				]),
				M = trazos(red)
			const T =
				k === 'matla'
					? M
					: [...trazosHoy(await json<Hoy>('/data/hoy.json')), ...M.slice(-2)]
			return {
				q: leerInsumos(b),
				T,
				F: T.map((t, i) => ({
					km: t.d[t.d.length - 1] / 1000,
					plazas: t.plazas,
					troncal: i >= T.length - 2 || t.ln?.sector === 'M',
				})),
			}
		})()
		p.catch(() => cargas.delete(k))
		cargas.set(k, p)
	}
	return p
}
let ultimo = 0
self.onmessage = async ({ data }: MessageEvent<Pedido>) => {
	ultimo = data.id
	try {
		const { q, T, F } = await cargar(data.red)
		if (data.id !== ultimo) return
		const { r, c } = simular(q, F, data.e),
			cor = ubicar(q, T, c, METRO)
		postMessage(
			{ id: data.id, red: data.red, r, cor },
			{
				transfer: Object.values(cor)
					.filter((x) => ArrayBuffer.isView(x) && x.byteLength)
					.map((x) => (x as Uint8Array).buffer as ArrayBuffer),
			},
		)
	} catch (e) {
		postMessage({ id: data.id, error: String(e) })
	}
}
