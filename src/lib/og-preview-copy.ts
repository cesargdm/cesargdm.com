import type { Locale } from '@/lib/i18n'

/**
 * Copy for the link preview tool, shared by the two locale-slugged pages that
 * render it (/en/projects/og-image-preview and /es/projects/vista-previa-og).
 */
export const OG_PREVIEW_COPY = {
	en: {
		title: 'OG Image Preview',
		description:
			'See how a link or an Open Graph image will look when shared on X, Facebook, LinkedIn, Slack, Discord, WhatsApp and iMessage.',
		intro:
			'Paste a link to read its Open Graph tags, or drop an image to try it before you publish. Edit the title and description to see how each platform crops and truncates them.',
		urlLabel: 'Link',
		urlPlaceholder: 'https://cesargdm.com',
		fetch: 'Preview',
		fetching: 'Reading…',
		fetchError:
			'Could not read that page. Check the link, or drop the image instead.',
		drop: 'Drop an image here, or click to choose one',
		titleLabel: 'Title',
		descriptionLabel: 'Description',
		imageSize: 'Image',
		imageAdvice: 'Most platforms expect 1200 × 630px (1.91:1).',
		noImage: 'No image',
		noscript:
			'This tool needs JavaScript, because it renders the previews in your browser.',
	},
	es: {
		title: 'Vista previa de imágenes OG',
		description:
			'Mira cómo se verá un enlace o una imagen Open Graph al compartirse en X, Facebook, LinkedIn, Slack, Discord, WhatsApp e iMessage.',
		intro:
			'Pega un enlace para leer sus etiquetas Open Graph, o suelta una imagen para probarla antes de publicar. Edita el título y la descripción para ver cómo los recorta cada plataforma.',
		urlLabel: 'Enlace',
		urlPlaceholder: 'https://cesargdm.com',
		fetch: 'Previsualizar',
		fetching: 'Leyendo…',
		fetchError:
			'No se pudo leer esa página. Revisa el enlace, o suelta la imagen.',
		drop: 'Suelta una imagen aquí, o haz clic para elegir una',
		titleLabel: 'Título',
		descriptionLabel: 'Descripción',
		imageSize: 'Imagen',
		imageAdvice: 'La mayoría de las plataformas esperan 1200 × 630px (1.91:1).',
		noImage: 'Sin imagen',
		noscript:
			'Esta herramienta necesita JavaScript, porque genera las vistas previas en tu navegador.',
	},
} as const

export type OgPreviewCopy = (typeof OG_PREVIEW_COPY)[Locale]
