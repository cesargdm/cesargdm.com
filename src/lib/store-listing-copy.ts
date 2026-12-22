import type { Locale } from '@/lib/i18n'

/**
 * Copy for the store listing preview, shared by the two locale-slugged pages
 * (/en/projects/app-store-preview and /es/projects/vista-previa-app-store).
 * The previews themselves use the store's own localized labels.
 */
export const STORE_LISTING_COPY = {
	en: {
		title: 'App Store Listing Preview',
		description:
			'See an app’s live App Store or Google Play listing as it appears in any country and language.',
		intro:
			'Paste an App Store or Google Play link, an App Store ID or an Android package name. The preview reads the live listing, so the copy, screenshots and ratings are what people in that country see.',
		appLabel: 'App',
		appPlaceholder: 'apps.apple.com/us/app/…/id123 or com.example.app',
		countryLabel: 'Country',
		languageLabel: 'Language',
		preview: 'Preview',
		loading: 'Reading…',
		invalid: 'Paste an App Store or Google Play link, an ID or a package name.',
		notFound: 'This app is not available in that country.',
		failed: 'Could not read that listing. Try again in a moment.',
		openInStore: 'Open in store',
		noscript:
			'This tool needs JavaScript, because it loads the listing in your browser.',
	},
	es: {
		title: 'Vista previa de fichas de App Store',
		description:
			'Mira la ficha en vivo de una app en App Store o Google Play tal como aparece en cualquier país e idioma.',
		intro:
			'Pega un enlace de App Store o Google Play, un ID de App Store o el nombre de paquete de Android. La vista previa lee la ficha en vivo, así que el texto, las capturas y las calificaciones son los que ve la gente en ese país.',
		appLabel: 'App',
		appPlaceholder: 'apps.apple.com/mx/app/…/id123 o com.example.app',
		countryLabel: 'País',
		languageLabel: 'Idioma',
		preview: 'Previsualizar',
		loading: 'Leyendo…',
		invalid:
			'Pega un enlace de App Store o Google Play, un ID o un nombre de paquete.',
		notFound: 'Esta app no está disponible en ese país.',
		failed: 'No se pudo leer esa ficha. Inténtalo de nuevo en un momento.',
		openInStore: 'Abrir en la tienda',
		noscript:
			'Esta herramienta necesita JavaScript, porque carga la ficha en tu navegador.',
	},
} as const

export type StoreListingCopy = (typeof STORE_LISTING_COPY)[Locale]
