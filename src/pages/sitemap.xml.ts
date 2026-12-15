import type { APIRoute } from 'astro'

import { getPosts } from '@/lib/blog'
import { BASE_URL } from '@/lib/constants'
import { toTimestamp } from '@/lib/date'
import {
	cacheControl,
	ONE_DAY_SECONDS,
	ONE_HOUR_SECONDS,
} from '@/lib/fetch-cache'
import type { Locale } from '@/lib/i18n'
import { LOCALES } from '@/lib/i18n'
import { getAlternates } from '@/lib/locale-path'
import { getNfts } from '@/lib/open-sea'
import { getProjects } from '@/lib/projects'
import { getTools } from '@/lib/tools'

export const prerender = true

const STATIC_PATHS = ['', 'contact', 'nfts']

type Entry = {
	path: string
	locale: Locale
	lastmod?: string
}

function escapeXml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
}

function render({ path, locale, lastmod }: Entry) {
	const alternates = getAlternates(locale, path)
		.map(
			({ hreflang, path: href }) =>
				`<xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(`${BASE_URL}${href}`)}" />`,
		)
		.join('')

	const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : ''

	return `<url><loc>${escapeXml(`${BASE_URL}${path}`)}</loc>${lastmodTag}${alternates}</url>`
}

function isoDate(value: unknown): string | undefined {
	const timestamp = toTimestamp(value)

	return timestamp ? new Date(timestamp).toISOString() : undefined
}

function latestIsoDate(values: unknown[]): string | undefined {
	let latest = 0

	for (const value of values) {
		const timestamp = toTimestamp(value)
		if (timestamp && timestamp > latest) latest = timestamp
	}

	return latest ? new Date(latest).toISOString() : undefined
}

export const GET: APIRoute = async () => {
	const nfts = await getNfts()

	const entries: Entry[] = LOCALES.flatMap((locale) => {
		const projects = getProjects(locale)
		const posts = getPosts(locale)

		const latestPostDate = latestIsoDate(
			posts.map((post) => post.data.updated ?? post.data.date),
		)
		const latestProjectDate = latestIsoDate(
			projects.map((project) => project.data.date),
		)

		return [
			// Every URL carries its locale prefix. The unprefixed forms this used to
			// emit are redirects, and a sitemap should list the final URL.
			// Static pages without a real modification date omit <lastmod> rather
			// than emitting the daily build timestamp, which search engines ignore
			// once they notice it changes without content edits.
			...STATIC_PATHS.map((path) => ({
				path: path ? `/${locale}/${path}` : `/${locale}`,
				locale,
			})),
			{
				path: `/${locale}/projects`,
				locale,
				lastmod: latestProjectDate,
			},
			{
				path: `/${locale}/blog`,
				locale,
				lastmod: latestPostDate,
			},
			...projects.map((project) => ({
				path: `/${locale}/projects/${project.slug}`,
				locale,
				lastmod: isoDate(project.data.date),
			})),
			...getTools(locale).map((tool) => ({
				path: `/${locale}/projects/${tool.path}`,
				locale,
			})),
			...posts.map((post) => ({
				path: `/${locale}/blog/${post.slug}`,
				locale,
				lastmod: isoDate(post.data.updated ?? post.data.date),
			})),
			...nfts.map((nft) => ({
				path: `/${locale}/nfts/ethereum_${nft.contract}_${nft.identifier}`,
				locale,
			})),
		]
	})

	const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries
		.map(render)
		.join('')}</urlset>`

	return new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': cacheControl(ONE_DAY_SECONDS, ONE_HOUR_SECONDS),
		},
	})
}
