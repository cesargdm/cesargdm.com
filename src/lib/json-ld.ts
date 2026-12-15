import { AUTHOR, BASE_URL } from '@/lib/constants'
import type { Locale } from '@/lib/i18n'
import social from '@/lib/social.json'

export const PERSON_ID = `${BASE_URL}/#person`
export const WEBSITE_ID = `${BASE_URL}/#website`

const JOB_TITLE: Record<Locale, string> = {
	en: 'Product Engineer',
	es: 'Ingeniero de Producto',
}

const SITE_DESCRIPTION: Record<Locale, string> = {
	en: 'Personal website of César Guadarrama Cantú, product engineer building with TypeScript, React, React Native, and Cloudflare Workers.',
	es: 'Sitio personal de César Guadarrama Cantú, ingeniero de producto trabajando con TypeScript, React, React Native y Cloudflare Workers.',
}

const SITE_NAME: Record<Locale, string> = {
	en: 'César Guadarrama — Product Engineer',
	es: 'César Guadarrama — Ingeniero de Producto',
}

export type BreadcrumbItem = {
	name: string
	path: string
}

/**
 * Site-wide Person + WebSite Knowledge Graph rendered on every page.
 * Giving both nodes stable `@id`s lets page-level schemas (BlogPosting,
 * WebApplication, ProfilePage) link to the same Person entity instead of
 * emitting disconnected anonymous author nodes.
 */
export function buildSiteGraph(locale: Locale) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Person',
				'@id': PERSON_ID,
				...AUTHOR,
				alternateName: 'cesargdm',
				image: `${BASE_URL}/apple-touch-icon.png`,
				jobTitle: JOB_TITLE[locale],
				worksFor: {
					'@type': 'Organization',
					name: 'OCHO',
				},
				alumniOf: {
					'@type': 'CollegeOrUniversity',
					name: 'Tecnológico de Monterrey',
				},
				knowsAbout: [
					'TypeScript',
					'React',
					'React Native',
					'Cloudflare Workers',
					'Node.js',
					'GraphQL',
					'Fintech',
					'Product Engineering',
				],
				knowsLanguage: ['en', 'es'],
				sameAs: [
					social.github.url,
					social.linkedin.url,
					social.x.url,
					social.bluesky.url,
					'https://unsplash.com/@cesargdm',
				],
			},
			{
				'@type': 'WebSite',
				'@id': WEBSITE_ID,
				name: SITE_NAME[locale],
				description: SITE_DESCRIPTION[locale],
				url: BASE_URL,
				inLanguage: ['en', 'es'],
				author: { '@id': PERSON_ID },
				publisher: { '@id': PERSON_ID },
				potentialAction: {
					'@type': 'SearchAction',
					target: {
						'@type': 'EntryPoint',
						urlTemplate: `${BASE_URL}/${locale}/search?query={search_term_string}`,
					},
					'query-input': 'required name=search_term_string',
				},
			},
		],
	}
}

export function buildBreadcrumbs(items: BreadcrumbItem[]) {
	return {
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: `${BASE_URL}${item.path}`,
		})),
	}
}

export function buildProfilePageJsonLd(locale: Locale, canonical: string) {
	return {
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		url: canonical,
		inLanguage: locale,
		isPartOf: { '@id': WEBSITE_ID },
		mainEntity: { '@id': PERSON_ID },
	}
}

export function buildCollectionPageJsonLd(options: {
	locale: Locale
	name: string
	description: string
	canonical: string
	breadcrumbs: BreadcrumbItem[]
}) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'CollectionPage',
				name: options.name,
				description: options.description,
				url: options.canonical,
				inLanguage: options.locale,
				isPartOf: { '@id': WEBSITE_ID },
				author: { '@id': PERSON_ID },
			},
			buildBreadcrumbs(options.breadcrumbs),
		],
	}
}

export function buildContactPageJsonLd(options: {
	locale: Locale
	name: string
	description: string
	canonical: string
	breadcrumbs: BreadcrumbItem[]
}) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'ContactPage',
				name: options.name,
				description: options.description,
				url: options.canonical,
				inLanguage: options.locale,
				isPartOf: { '@id': WEBSITE_ID },
				mainEntity: { '@id': PERSON_ID },
			},
			buildBreadcrumbs(options.breadcrumbs),
		],
	}
}

export function buildBlogPostingJsonLd(options: {
	locale: Locale
	title: string
	description: string
	canonical: string
	image: string
	datePublished?: string | null
	dateModified?: string | null
	wordCount?: number
	readingMinutes?: number
	breadcrumbs: BreadcrumbItem[]
}) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'BlogPosting',
				headline: options.title,
				description: options.description,
				image: options.image,
				...(options.datePublished
					? { datePublished: options.datePublished }
					: {}),
				...(options.dateModified ? { dateModified: options.dateModified } : {}),
				...(options.wordCount ? { wordCount: options.wordCount } : {}),
				...(options.readingMinutes
					? { timeRequired: `PT${options.readingMinutes}M` }
					: {}),
				url: options.canonical,
				mainEntityOfPage: {
					'@type': 'WebPage',
					'@id': options.canonical,
				},
				isPartOf: { '@id': WEBSITE_ID },
				inLanguage: options.locale,
				author: { '@id': PERSON_ID },
				publisher: { '@id': PERSON_ID },
			},
			buildBreadcrumbs(options.breadcrumbs),
		],
	}
}

export function buildProjectJsonLd(options: {
	locale: Locale
	name: string
	description: string
	canonical: string
	image: string
	dateCreated?: string | null
	url?: string
	repositoryUrl?: string
	tags?: string[]
	breadcrumbs: BreadcrumbItem[]
}) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': options.repositoryUrl ? 'SoftwareSourceCode' : 'CreativeWork',
				name: options.name,
				description: options.description,
				url: options.canonical,
				image: options.image,
				inLanguage: options.locale,
				isPartOf: { '@id': WEBSITE_ID },
				author: { '@id': PERSON_ID },
				...(options.dateCreated ? { dateCreated: options.dateCreated } : {}),
				...(options.url ? { sameAs: options.url } : {}),
				...(options.repositoryUrl
					? { codeRepository: options.repositoryUrl }
					: {}),
				...(options.tags?.length ? { keywords: options.tags.join(', ') } : {}),
			},
			buildBreadcrumbs(options.breadcrumbs),
		],
	}
}

export function buildWebAppJsonLd(options: {
	locale: Locale
	name: string
	description: string
	canonical: string
	applicationCategory: string
	breadcrumbs: BreadcrumbItem[]
}) {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebApplication',
				name: options.name,
				description: options.description,
				url: options.canonical,
				inLanguage: options.locale,
				applicationCategory: options.applicationCategory,
				operatingSystem: 'Any',
				browserRequirements: 'Requires JavaScript',
				offers: {
					'@type': 'Offer',
					price: '0',
					priceCurrency: 'USD',
				},
				isPartOf: { '@id': WEBSITE_ID },
				author: { '@id': PERSON_ID },
			},
			buildBreadcrumbs(options.breadcrumbs),
		],
	}
}
