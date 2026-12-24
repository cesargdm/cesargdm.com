import { expect, test } from 'bun:test'

import { lugares, motor, planear, CIERRA } from '../src/rutas'

const m = motor(await Bun.file('public/data/red.json').json()),
	{ poi } = await Bun.file('public/data/resumen.json').json()
const L = lugares(m, poi),
	en = (id: string) => L[poi.findIndex((p: { id: string }) => p.id === id)]

test('los lugares tienen ruta entre sí, con pasos encadenados y sumas exactas', () => {
	for (const a of poi)
		for (const b of poi) {
			if (a === b) continue
			const O = planear(m, en(a.id), en(b.id), 'martes', 480)
			// Tenango queda a cuatro camiones de algunos lugares y el buscador llega a tres.
			if (![a.id, b.id].includes('tenango'))
				expect([a.id, b.id, O.length > 0]).toEqual([a.id, b.id, true])
			for (const o of O) {
				expect(o.viajes).toBeLessThanOrEqual(3)
				let t = 480
				for (const p of o.pasos) {
					expect(p.t0).toBeCloseTo(t, 6)
					expect(p.t1).toBeGreaterThanOrEqual(p.t0)
					t = p.t1
					if (p.k === 'viaja') expect(p.j).toBeGreaterThan(p.i)
				}
				expect(t).toBeCloseTo(o.t1, 6)
			}
			expect(O.length).toBeLessThanOrEqual(3)
			expect(
				new Set(
					O.map((o) =>
						o.pasos
							.map((p) => (p.k === 'viaja' ? m.rutas[p.r].cod : ''))
							.join(''),
					),
				).size,
			).toBe(O.length)
		}
}, 60000)

test('responde en menos de 100 ms', () => {
	planear(m, en('centro'), en('metepec'), 'lunes', 480)
	const t = performance.now()
	planear(m, en('temoaya'), en('tenango'), 'lunes', 480)
	expect(performance.now() - t).toBeLessThan(100)
})

test('mismo lugar, y fuera de horario, no dan ruta', () => {
	expect(planear(m, en('centro'), en('centro'), 'martes', 480)).toEqual([])
	expect(
		planear(m, en('centro'), en('metepec'), 'martes', CIERRA + 120),
	).toEqual([])
})

test('cobra otro pasaje si un transbordo ocurre después de 90 minutos', () => {
	for (const [a, b] of [
		['temoaya', 'tenango'],
		['almoloya', 'tenango'],
		['centro', 'metepec'],
	])
		for (const o of planear(m, en(a), en(b), 'domingo', 480)) {
			const s = o.pasos.flatMap((p) =>
				p.k === 'viaja' && m.rutas[p.r].ln ? [p.t0] : [],
			)
			if (s.length) expect(o.pagos > 1).toBe(s.at(-1)! - s[0] > 90)
		}
})
