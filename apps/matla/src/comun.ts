import { marca } from './marca'
export const $ = <T extends HTMLElement>(s: string) =>
	document.querySelector<T>(s)!
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
$('#marca').innerHTML = marca()
$('#marca2').innerHTML = marca()
const menu = $('#menu')
menu.onclick = () =>
	menu.setAttribute(
		'aria-expanded',
		String(document.body.classList.toggle('menu')),
	)
$('.barra-n nav').onclick = () => {
	document.body.classList.remove('menu')
	menu.setAttribute('aria-expanded', 'false')
}
document.querySelectorAll<HTMLElement>('.compara').forEach((c) => {
	const r = c.querySelector('input')!
	r.oninput = () => c.style.setProperty('--p', r.value + '%')
})
