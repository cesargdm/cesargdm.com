import type { APIRoute } from 'astro'

import { getPosts } from '@/lib/blog'
import { BASE_URL } from '@/lib/constants'
import {
	cacheControl,
	ONE_DAY_SECONDS,
	ONE_HOUR_SECONDS,
} from '@/lib/fetch-cache'
import { text } from '@/lib/frontmatter'
import { getProjects } from '@/lib/projects'
import type { Tool } from '@/lib/tools'
import { getTools } from '@/lib/tools'

export const prerender = true

type Entry = { slug: string; data: Record<string, unknown> }

/**
 * llmstxt.org asks for one bullet per resource, as
 * `- [title](url): description`. The description is optional in the spec but it
 * is the whole point here — a list of bare links tells a model nothing it could
 * not have guessed from the slug.
 */
function toLink(section: string, entry: Entry) {
	const title = text(entry.data.title) || entry.slug
	// Projects carry `description`; posts carry `extract`. Neither is guaranteed.
	const description = text(entry.data.description) || text(entry.data.extract)
	const url = `${BASE_URL}/en/${section}/${entry.slug}`

	return description
		? `- [${title}](${url}): ${description}`
		: `- [${title}](${url})`
}

// Tools live in tools.ts, not as markdown Entry objects, so they get their own
// mapping — same `- [title](url): description` format as toLink.
function toToolLink(tool: Tool) {
	return `- [${tool.title}](${BASE_URL}/en/projects/${tool.path}): ${tool.description}`
}

export const GET: APIRoute = () => {
	const projects = getProjects('en')
	const posts = getPosts('en')
	const tools = getTools('en')

	const body = `# César Guadarrama Cantú

> Product engineer from Mexico (Toluca / Mexico City), working full time since
> 2019 in TypeScript, React, React Native, Node.js, GraphQL and Cloudflare
> Workers. Currently at OCHO (insurtech); previously Tesorio, Aura, Covalto and
> IBM (mostly fintech). Independently builds TOLO (a specialty coffee company
> running on Cloudflare Workers with POS, mobile ordering and an MCP server) and
> Cretia (an ERP for Mexican SMEs). Upstream open-source contributor to Expo,
> wagmi, React Native Skia, ENS docs and PDFKit.

Everything below is available in English under /en/ and in Spanish under /es/.
The Spanish pages are translations, not separate content. For the full text of
every project and post in a single document, fetch [llms-full.txt](${BASE_URL}/llms-full.txt).

## Projects

${projects.map((entry) => toLink('projects', entry)).join('\n')}

## Writing

${posts.map((entry) => toLink('blog', entry)).join('\n')}

## Tools

${tools.map(toToolLink).join('\n')}

## Optional

- [Full site text (llms-full.txt)](${BASE_URL}/llms-full.txt): Complete plain-text compilation of bio, projects, writing and tools.
- [RSS Feed (English)](${BASE_URL}/en/rss.xml): Atom-linked RSS 2.0 feed of English posts.
- [RSS Feed (Spanish)](${BASE_URL}/es/rss.xml): Atom-linked RSS 2.0 feed of Spanish posts.
- [Contact](${BASE_URL}/en/contact): Where to find me, and the links I keep current.
- [AI Chat](${BASE_URL}/en/chat): A chat grounded in this site's own projects and posts, running on Workers AI.
- [Search](${BASE_URL}/en/search): Client-side search over everything listed here.
- [Source](https://github.com/cesargdm/cesargdm.com): This website's repository.
- [Sitemap](${BASE_URL}/sitemap.xml): Every URL, both locales, with hreflang pairs.
`

	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': cacheControl(ONE_DAY_SECONDS, ONE_HOUR_SECONDS),
		},
	})
}
