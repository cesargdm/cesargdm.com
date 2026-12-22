import type { APIRoute } from 'astro'

import type { Locale } from '@/lib/i18n'
import { LOCALES } from '@/lib/i18n'
import { TENOCHTITLAN_COPY } from '@/lib/tenochtitlan/copy'
import { TOOL_PATHS } from '@/lib/tools'

export const prerender = true

export function getStaticPaths() {
	return LOCALES.map((locale) => ({ params: { locale } }))
}

export const GET: APIRoute = ({ params }) => {
	const locale = params.locale as Locale
	const { title, description } = TENOCHTITLAN_COPY[locale]
	const path = `/${locale}/projects/${TOOL_PATHS.tenochtitlan[locale]}`

	return Response.json(
		{
			id: path,
			start_url: `${path}?app`,
			scope: path,
			name: title,
			short_name: 'Tenochtitlan',
			description,
			lang: locale,
			display: 'fullscreen',
			orientation: 'landscape',
			theme_color: '#18140f',
			background_color: '#8fb0c4',
			icons: [192, 512].flatMap((size) =>
				['any', 'maskable'].map((purpose) => ({
					src: `/tenochtitlan/icon-${size}.png`,
					sizes: `${size}x${size}`,
					type: 'image/png',
					purpose,
				})),
			),
		},
		{ headers: { 'Content-Type': 'application/manifest+json' } },
	)
}
