import { $ } from './comun'
const f = (x: number) => '$' + Math.round(x).toLocaleString('es-MX')
/** Tarifa mínima de hoy: $14 por cada autobús que se toma. Matla: $13 por viaje, o $6.50 con descuento. */
export function calculadora() {
	const v = (id: string) => Number($<HTMLInputElement>(id).value)
	const pon = () => {
		const cam = v('#c-cam'),
			dias = v('#c-dias'),
			per = v('#c-per'),
			medio = $<HTMLInputElement>('#c-medio').checked
		$('#o-cam').textContent = String(cam)
		$('#o-dias').textContent = String(dias)
		$('#o-per').textContent = String(per)
		const viajes = 2 * dias * per,
			hoy = viajes * cam * 14,
			mat = viajes * (medio ? 6.5 : 13)
		$('#c-anio').textContent = f((hoy - mat) * 12)
		$('#c-det').textContent = `Al mes pagarías ${f(mat)} en vez de ${f(hoy)}.`
	}
	$('#calc').oninput = pon
	pon()
}
