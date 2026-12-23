import type { Locale } from '@/lib/i18n'
import { LOCALES } from '@/lib/i18n'

/**
 * Locale-routed micro-apps that live under /projects but are Astro pages rather
 * than markdown, so `getProjects` cannot see them and the projects index used to
 * omit them entirely. Listing them here keeps one place to add the next one.
 */
export type Tool = {
	path: string
	title: string
	description: string
}

/**
 * The URL segment for each tool, per locale.
 *
 * Single source of truth: the page files, the projects index and the language
 * switcher all read it from here. A tool's slug is part of its content — a
 * Spanish reader should get /es/projects/codigo-qr, not an English word — so
 * these deliberately differ per locale, and `getAlternateLocalePath` pairs them
 * the way `translationKey` pairs translated markdown slugs.
 */
export const TOOL_PATHS = {
	coffeeAtlas: { en: 'coffee-atlas', es: 'atlas-del-cafe' },
	qrCodeGenerator: { en: 'qr-code-generator', es: 'codigo-qr' },
	cvReview: { en: 'cv-review', es: 'revisor-cv' },
	photoMosaic: { en: 'photo-mosaic', es: 'mosaico-de-fotos' },
	ogPreview: { en: 'og-image-preview', es: 'vista-previa-og' },
	tenochtitlan: { en: 'tenochtitlan', es: 'tenochtitlan' },
	storeListing: { en: 'app-store-preview', es: 'vista-previa-app-store' },
} as const

export type ToolKey = keyof typeof TOOL_PATHS

const TOOLS: Record<Locale, Tool[]> = {
	en: [
		{
			path: TOOL_PATHS.tenochtitlan.en,
			title: 'Tenochtitlan in 3D',
			description:
				'The Mexica capital in November 1519, at true scale and on its real coordinates: temples, canals, chinampas and causeways on Lake Texcoco. Explore it, and read about the city-building game made from it.',
		},
		{
			path: TOOL_PATHS.coffeeAtlas.en,
			title: 'Coffee Atlas',
			description:
				'Explore coffee species, varieties, origins and documented family relationships in an interactive botanical atlas.',
		},
		{
			path: TOOL_PATHS.qrCodeGenerator.en,
			title: 'QR Code Generator',
			description:
				'Turn any text into a QR code and download it as SVG or PNG. Runs entirely in your browser.',
		},
		{
			path: TOOL_PATHS.cvReview.en,
			title: 'CV Review',
			description:
				'Extract the text from a PDF résumé in the browser, so you can see what a parser sees.',
		},
		{
			path: TOOL_PATHS.photoMosaic.en,
			title: 'Photo Mosaic',
			description:
				'Rebuild any photo as a mosaic of your own images, matched by color and rendered entirely in your browser.',
		},
		{
			path: TOOL_PATHS.ogPreview.en,
			title: 'OG Image Preview',
			description:
				'See how a link or an Open Graph image will look when shared on X, Facebook, LinkedIn, Slack, Discord, WhatsApp and iMessage.',
		},
		{
			path: TOOL_PATHS.storeListing.en,
			title: 'App Store Listing Preview',
			description:
				'See an app’s live App Store or Google Play listing as it appears in any country and language.',
		},
	],
	es: [
		{
			path: TOOL_PATHS.tenochtitlan.es,
			title: 'Tenochtitlan en 3D',
			description:
				'La capital mexica en noviembre de 1519, a escala real y en sus coordenadas: templos, canales, chinampas y calzadas sobre el lago de Texcoco. Recórrela y conoce el juego de construir la ciudad que salió de ella.',
		},
		{
			path: TOOL_PATHS.coffeeAtlas.es,
			title: 'Atlas del café',
			description:
				'Explora especies, variedades, orígenes y relaciones documentadas del café en un atlas botánico interactivo.',
		},
		{
			path: TOOL_PATHS.qrCodeGenerator.es,
			title: 'Generador de códigos QR',
			description:
				'Convierte cualquier texto en un código QR y descárgalo en SVG o PNG. Funciona por completo en tu navegador.',
		},
		{
			path: TOOL_PATHS.cvReview.es,
			title: 'Revisión de CV',
			description:
				'Extrae el texto de un CV en PDF desde el navegador, para ver lo que ve un parser.',
		},
		{
			path: TOOL_PATHS.photoMosaic.es,
			title: 'Mosaico de fotos',
			description:
				'Reconstruye cualquier foto como un mosaico hecho con tus propias imágenes, emparejadas por color y generado por completo en tu navegador.',
		},
		{
			path: TOOL_PATHS.ogPreview.es,
			title: 'Vista previa de imágenes OG',
			description:
				'Mira cómo se verá un enlace o una imagen Open Graph al compartirse en X, Facebook, LinkedIn, Slack, Discord, WhatsApp e iMessage.',
		},
		{
			path: TOOL_PATHS.storeListing.es,
			title: 'Vista previa de fichas de App Store',
			description:
				'Mira la ficha en vivo de una app en App Store o Google Play tal como aparece en cualquier país e idioma.',
		},
	],
}

export function getTools(locale: Locale): Tool[] {
	return TOOLS[locale]
}

/** The tool a slug belongs to, whichever locale's slug it is. */
export function getToolKeyByPath(path: string): ToolKey | undefined {
	return (Object.keys(TOOL_PATHS) as ToolKey[]).find((key) =>
		LOCALES.some((locale) => TOOL_PATHS[key][locale] === path),
	)
}
