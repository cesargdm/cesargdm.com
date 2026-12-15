import { BASE_URL } from '@/lib/constants'
import type { Locale } from '@/lib/i18n'
import type { Alternate } from '@/lib/locale-path'
import { getAlternates } from '@/lib/locale-path'

const DEFAULT_TITLE: Record<Locale, string> = {
	en: 'César Guadarrama — Product Engineer',
	es: 'César Guadarrama — Ingeniero de Producto',
}

const DEFAULT_DESCRIPTION: Record<Locale, string> = {
	en: 'César Guadarrama, product engineer: TypeScript, React, React Native and Cloudflare Workers. Fintech work, side projects like TOLO and Cretia, and a blog.',
	es: 'César Guadarrama, ingeniero de producto: TypeScript, React, React Native y Cloudflare Workers. Fintech, proyectos propios como TOLO y Cretia, y un blog.',
}

export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_MX' }

const DEFAULT_IMAGES = [`${BASE_URL}/opengraph-image.png`]

const DEFAULT_KEYWORDS: Record<Locale, string[]> = {
	en: [
		'César Guadarrama Cantú',
		'Product Engineer',
		'TypeScript',
		'React',
		'React Native',
		'Cloudflare Workers',
	],
	es: [
		'César Guadarrama Cantú',
		'Ingeniero de Producto',
		'TypeScript',
		'React',
		'React Native',
		'Cloudflare Workers',
	],
}

export const TWITTER_USERNAME = '@cesargdm'

export type MetadataInput = {
	locale: Locale
	title?: string
	description?: string
	keywords?: string[]
	images?: string[]
	imageAlt?: string
	type?: 'article' | 'website'
	publishedTime?: string | null
	modifiedTime?: string | null
	/** Path appended after the locale for the canonical URL, e.g. "/blog". */
	canonicalPath?: string
	/** Utility and not-found pages: kept out of search results and hreflang. */
	noindex?: boolean
}

export type ResolvedMetadata = {
	title: string
	description: string
	keywords: string[]
	images: string[]
	imageAlt: string
	type: 'article' | 'website'
	publishedTime?: string
	modifiedTime?: string
	canonical: string
	alternates: Alternate[]
	noindex: boolean
	creator: string
	twitterUsername: string
}

export function getMetadata(input: MetadataInput): ResolvedMetadata {
	const {
		locale,
		title,
		description = DEFAULT_DESCRIPTION[locale],
		keywords = DEFAULT_KEYWORDS[locale],
		images = DEFAULT_IMAGES,
		imageAlt,
		type = 'website',
		publishedTime,
		modifiedTime,
		canonicalPath = '',
		noindex = false,
	} = input
	const path = `/${locale}${canonicalPath}`

	const defaultTitle = DEFAULT_TITLE[locale]
	const resolvedTitle = title ? `${title} — ${defaultTitle}` : defaultTitle

	return {
		title: resolvedTitle,
		description,
		keywords,
		images,
		imageAlt: imageAlt ?? resolvedTitle,
		type,
		...(publishedTime ? { publishedTime } : {}),
		...(modifiedTime ? { modifiedTime } : {}),
		canonical: `${BASE_URL}${path}`,
		alternates: noindex ? [] : getAlternates(locale, path),
		noindex,
		creator: 'César Guadarrama Cantú',
		twitterUsername: TWITTER_USERNAME,
	}
}
