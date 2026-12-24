import { defineConfig, type Plugin } from 'vite'

import { llenar } from './cifras'

const SITIO = 'https://transportedetoluca.cesargdm.com'
export const NAV = [
	['El caso', '/caso/'],
	['Diseño', '/diseno/'],
	['App', '/app/'],
	['Plan', '/plan/'],
	['Laboratorio', '/laboratorio/'],
	['Metodología', '/metodologia/'],
	['Descargas', '/plan/#descargas'],
]
const cabeza = (t: string, d: string, r: string) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="${SITIO}${r}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_MX"><meta property="og:site_name" content="Matla"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${SITIO}${r}">
<meta property="og:image" content="${SITIO}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Mapa nocturno del Valle de Toluca con las líneas de Matla"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B1322">
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">`
const paginas: Plugin = {
	name: 'paginas',
	transformIndexHtml: {
		order: 'pre',
		handler: (h, { path }) =>
			llenar(
				h
					.replace(/<!--cabeza (.+?)\|(.+?)\|(.+?)-->/, (_, t, d, r) =>
						cabeza(t, d, r),
					)
					.replace(
						'<!--nav-->',
						() => `<a class="salta" href="#contenido">Ir al contenido</a>
<header class="barra-n"><span id="marca"></span><nav aria-label="Páginas">${NAV.map(([n, u]) => `<a href="${u}"${path.startsWith(u) ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><a class="boton" href="/simulador/">Abrir simulador</a><button id="menu" class="boton claro2" aria-expanded="false" aria-label="Menú">Menú</button></header>`,
					)
					.replace(
						'<!--pie-->',
						() =>
							`<footer><div class="hoja"><span id="marca2"></span><nav aria-label="Pie">${NAV.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}<a href="/simulador/">Simulador</a></nav><p>Propuesta ciudadana independiente de <a href="https://cesargdm.com">cesargdm</a>, 2026. No es un proyecto oficial. Mapas © colaboradores de OpenStreetMap.</p><p class="autor">Del mismo autor: <a href="https://miracalle.mx">Miracalle</a>, para reportar lo que pasa en tu calle.</p></div></footer>`,
					),
			),
	},
}

export default defineConfig({
	plugins: [paginas],
	build: {
		target: 'es2022',
		chunkSizeWarningLimit: 1200,
		rolldownOptions: {
			input: [
				'index.html',
				'simulador/index.html',
				'laboratorio/index.html',
				'caso/index.html',
				'diseno/index.html',
				'app/index.html',
				'plan/index.html',
				'metodologia/index.html',
				'404.html',
			],
		},
	},
	worker: { format: 'es' },
})
