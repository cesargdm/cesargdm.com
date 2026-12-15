import type { APIRoute } from 'astro'

import { getPosts } from '@/lib/blog'
import { BASE_URL } from '@/lib/constants'
import { toIsoDate } from '@/lib/date'
import {
	cacheControl,
	ONE_DAY_SECONDS,
	ONE_HOUR_SECONDS,
} from '@/lib/fetch-cache'
import { text } from '@/lib/frontmatter'
import { getProjects } from '@/lib/projects'
import social from '@/lib/social.json'
import { getTools, TOOL_PATHS } from '@/lib/tools'

export const prerender = true

function stripLeadingH1(markdown: string) {
	return markdown.replace(/^\s*#\s+[^\n]+\n+/, '').trim()
}

function formatProject(entry: {
	slug: string
	data: Record<string, unknown>
	content: string
}) {
	const title = text(entry.data.title, entry.slug)
	const description = text(entry.data.description)
	const url = `${BASE_URL}/en/projects/${entry.slug}`
	const liveUrl = text(entry.data.url)
	const repo = entry.data.repository as { url?: string } | undefined
	const date = toIsoDate(entry.data.date)
	const tags = Array.isArray(entry.data.tags)
		? (entry.data.tags as string[]).join(', ')
		: ''

	const meta = [
		`- URL: ${url}`,
		date ? `- Date: ${date}` : '',
		liveUrl ? `- Live: ${liveUrl}` : '',
		repo?.url ? `- Repository: ${repo.url}` : '',
		tags ? `- Tags: ${tags}` : '',
		description ? `- Summary: ${description}` : '',
	]
		.filter(Boolean)
		.join('\n')

	const body = stripLeadingH1(entry.content)

	return `### ${title}\n\n${meta}${body ? `\n\n${body}` : ''}`
}

function formatPost(entry: {
	slug: string
	data: Record<string, unknown>
	content: string
}) {
	const title = text(entry.data.title, entry.slug)
	const extract = text(entry.data.extract)
	const url = `${BASE_URL}/en/blog/${entry.slug}`
	const date = toIsoDate(entry.data.date)
	const updated = toIsoDate(entry.data.updated)

	const meta = [
		`- URL: ${url}`,
		date ? `- Published: ${date}` : '',
		updated ? `- Updated: ${updated}` : '',
		extract ? `- Summary: ${extract}` : '',
	]
		.filter(Boolean)
		.join('\n')

	const body = stripLeadingH1(entry.content)

	return `### ${title}\n\n${meta}${body ? `\n\n${body}` : ''}`
}

export const GET: APIRoute = () => {
	const projects = getProjects('en')
	const posts = getPosts('en')
	const tools = getTools('en')
	const esTools = getTools('es')

	const toolSection = tools
		.map((tool, index) => {
			const esTool = esTools[index]
			const enUrl = `${BASE_URL}/en/projects/${tool.path}`
			const esUrl = esTool
				? `${BASE_URL}/es/projects/${esTool.path}`
				: undefined

			return [
				`### ${tool.title}`,
				'',
				`- URL (EN): ${enUrl}`,
				esUrl ? `- URL (ES): ${esUrl}` : '',
				`- Summary: ${tool.description}`,
			]
				.filter(Boolean)
				.join('\n')
		})
		.join('\n\n')

	// Keep TOOL_PATHS imported check unused-free by referencing count
	const toolCount = Object.keys(TOOL_PATHS).length

	const body = `# César Guadarrama Cantú — Full Site Index

> Product engineer from Mexico (Toluca / Mexico City). Computer Engineering
> graduate from Tecnológico de Monterrey, working full time since 2019.
> Currently at OCHO (insurtech); previously Tesorio, Aura, Covalto and IBM
> (mostly fintech). Builds with TypeScript, React, React Native, Node.js,
> GraphQL and Cloudflare Workers.

## Profile & Links

- Website: ${BASE_URL}
- Index: ${BASE_URL}/llms.txt
- Sitemap: ${BASE_URL}/sitemap.xml
- RSS (EN): ${BASE_URL}/en/rss.xml
- RSS (ES): ${BASE_URL}/es/rss.xml
- GitHub: ${social.github.url}
- LinkedIn: ${social.linkedin.url}
- X: ${social.x.url}
- Bluesky: ${social.bluesky.url}
- Email: yo@cesargdm.com
- Open Source Contributions: Expo, wagmi, React Native Skia, ENS docs, PDFKit
- Independent Projects (not employers): TOLO (specialty coffee company platform on Cloudflare Workers: POS, mobile ordering, MCP server), Cretia (ERP for Mexican SMEs)

## Projects (${projects.length})

${projects.map(formatProject).join('\n\n---\n\n')}

## Writing (${posts.length})

${posts.map(formatPost).join('\n\n---\n\n')}

## Interactive Browser Tools (${toolCount})

${toolSection}
`

	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': cacheControl(ONE_DAY_SECONDS, ONE_HOUR_SECONDS),
		},
	})
}
