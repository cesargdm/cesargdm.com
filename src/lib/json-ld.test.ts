import { describe, expect, test } from 'bun:test'

import { BASE_URL } from '@/lib/constants'
import {
	buildBlogPostingJsonLd,
	buildBreadcrumbs,
	buildCollectionPageJsonLd,
	buildContactPageJsonLd,
	buildProfilePageJsonLd,
	buildProjectJsonLd,
	buildSiteGraph,
	buildWebAppJsonLd,
	PERSON_ID,
	WEBSITE_ID,
} from '@/lib/json-ld'

describe('buildSiteGraph', () => {
	test('links Person and WebSite via stable @ids and localizes jobTitle', () => {
		const en = buildSiteGraph('en')
		const es = buildSiteGraph('es')

		const enPerson = en['@graph'][0] as Record<string, unknown>
		const enSite = en['@graph'][1] as Record<string, unknown>
		const esPerson = es['@graph'][0] as Record<string, unknown>

		expect(enPerson['@id']).toBe(PERSON_ID)
		expect(enPerson.jobTitle).toBe('Product Engineer')
		expect(esPerson.jobTitle).toBe('Ingeniero de Producto')
		expect(enSite['@id']).toBe(WEBSITE_ID)
		expect(enSite.author).toEqual({ '@id': PERSON_ID })
		expect(enSite.potentialAction).toEqual({
			'@type': 'SearchAction',
			target: {
				'@type': 'EntryPoint',
				urlTemplate: `${BASE_URL}/en/search?query={search_term_string}`,
			},
			'query-input': 'required name=search_term_string',
		})
	})
})

describe('buildBreadcrumbs', () => {
	test('assigns 1-based positions and absolute URLs', () => {
		const crumbs = buildBreadcrumbs([
			{ name: 'Home', path: '/en' },
			{ name: 'Blog', path: '/en/blog' },
		])

		expect(crumbs['@type']).toBe('BreadcrumbList')
		expect(crumbs.itemListElement).toEqual([
			{
				'@type': 'ListItem',
				position: 1,
				name: 'Home',
				item: `${BASE_URL}/en`,
			},
			{
				'@type': 'ListItem',
				position: 2,
				name: 'Blog',
				item: `${BASE_URL}/en/blog`,
			},
		])
	})
})

describe('page structured data builders', () => {
	test('buildProfilePageJsonLd references #person and #website', () => {
		const profile = buildProfilePageJsonLd('en', `${BASE_URL}/en`)
		expect(profile['@type']).toBe('ProfilePage')
		expect(profile.mainEntity).toEqual({ '@id': PERSON_ID })
		expect(profile.isPartOf).toEqual({ '@id': WEBSITE_ID })
	})

	test('buildBlogPostingJsonLd includes reading metadata and omits missing dates', () => {
		const graph = buildBlogPostingJsonLd({
			locale: 'en',
			title: 'Test Post',
			description: 'Summary',
			canonical: `${BASE_URL}/en/blog/test`,
			image: `${BASE_URL}/en/blog/test/opengraph-image.png`,
			datePublished: '2026-01-01',
			dateModified: null,
			wordCount: 400,
			readingMinutes: 2,
			breadcrumbs: [{ name: 'Home', path: '/en' }],
		})

		const post = graph['@graph'][0] as Record<string, unknown>
		expect(post['@type']).toBe('BlogPosting')
		expect(post.datePublished).toBe('2026-01-01')
		expect(post.dateModified).toBeUndefined()
		expect(post.wordCount).toBe(400)
		expect(post.timeRequired).toBe('PT2M')
		expect(post.author).toEqual({ '@id': PERSON_ID })
	})

	test('buildProjectJsonLd uses SoftwareSourceCode when repositoryUrl is present', () => {
		const withRepo = buildProjectJsonLd({
			locale: 'en',
			name: 'C Chess',
			description: 'Chess in C',
			canonical: `${BASE_URL}/en/projects/c-chess`,
			image: `${BASE_URL}/en/projects/c-chess/opengraph-image.png`,
			repositoryUrl: 'https://github.com/cesargdm/c-chess',
			tags: ['c', 'webassembly'],
			breadcrumbs: [{ name: 'Home', path: '/en' }],
		})

		const withoutRepo = buildProjectJsonLd({
			locale: 'en',
			name: 'TOLO',
			description: 'Coffee platform',
			canonical: `${BASE_URL}/en/projects/tolo`,
			image: `${BASE_URL}/en/projects/tolo/opengraph-image.png`,
			breadcrumbs: [{ name: 'Home', path: '/en' }],
		})

		const repoNode = withRepo['@graph'][0] as Record<string, unknown>
		const noRepoNode = withoutRepo['@graph'][0] as Record<string, unknown>

		expect(repoNode['@type']).toBe('SoftwareSourceCode')
		expect(repoNode.codeRepository).toBe('https://github.com/cesargdm/c-chess')
		expect(repoNode.keywords).toBe('c, webassembly')
		expect(noRepoNode['@type']).toBe('CreativeWork')
	})

	test('buildWebAppJsonLd emits free WebApplication offer', () => {
		const app = buildWebAppJsonLd({
			locale: 'es',
			name: 'Generador de códigos QR',
			description: 'Crea códigos QR',
			canonical: `${BASE_URL}/es/projects/codigo-qr`,
			applicationCategory: 'UtilitiesApplication',
			breadcrumbs: [{ name: 'Inicio', path: '/es' }],
		})

		const node = app['@graph'][0] as Record<string, unknown>
		expect(node['@type']).toBe('WebApplication')
		expect(node.offers).toEqual({
			'@type': 'Offer',
			price: '0',
			priceCurrency: 'USD',
		})
	})
	test('buildCollectionPageJsonLd and buildContactPageJsonLd include breadcrumbs', () => {
		const collection = buildCollectionPageJsonLd({
			locale: 'en',
			name: 'Blog',
			description: 'Posts',
			canonical: `${BASE_URL}/en/blog`,
			breadcrumbs: [
				{ name: 'About', path: '/en' },
				{ name: 'Blog', path: '/en/blog' },
			],
		})
		const contact = buildContactPageJsonLd({
			locale: 'es',
			name: 'Contacto',
			description: 'Redes',
			canonical: `${BASE_URL}/es/contact`,
			breadcrumbs: [
				{ name: 'Inicio', path: '/es' },
				{ name: 'Contacto', path: '/es/contact' },
			],
		})

		expect((collection['@graph'][0] as Record<string, unknown>)['@type']).toBe(
			'CollectionPage',
		)
		expect((collection['@graph'][1] as Record<string, unknown>)['@type']).toBe(
			'BreadcrumbList',
		)
		expect((contact['@graph'][0] as Record<string, unknown>)['@type']).toBe(
			'ContactPage',
		)
		expect(
			(contact['@graph'][0] as Record<string, unknown>).mainEntity,
		).toEqual({ '@id': PERSON_ID })
	})
})
