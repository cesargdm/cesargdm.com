import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'

import {
	cacheControl,
	ONE_HOUR_SECONDS,
	ONE_MINUTE_SECONDS,
} from '@/lib/fetch-cache'
import { parseOgTags } from '@/lib/og-preview'

export const prerender = false

const FETCH_TIMEOUT_MS = 8000
const MAX_HTML_BYTES = 1_000_000

function json(body: unknown, status: number, seconds: number) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'cache-control': cacheControl(seconds),
		},
	})
}

function parseTarget(value: string | null): URL | undefined {
	if (!value) return undefined

	try {
		const url = new URL(
			/^https?:\/\//i.test(value) ? value : `https://${value}`,
		)
		return url.protocol === 'http:' || url.protocol === 'https:'
			? url
			: undefined
	} catch {
		return undefined
	}
}

/** Reads until `</head>` or MAX_HTML_BYTES, so a huge page is never buffered whole. */
async function readHead(response: Response): Promise<string> {
	const reader = response.body?.getReader()
	if (!reader) return ''

	const decoder = new TextDecoder()
	let html = ''
	let bytes = 0

	while (bytes < MAX_HTML_BYTES) {
		const { done, value } = await reader.read()
		if (done) break

		bytes += value.byteLength
		html += decoder.decode(value, { stream: true })

		const headEnd = html.search(/<\/head>/i)
		if (headEnd !== -1) {
			html = html.slice(0, headEnd)
			break
		}
	}

	await reader.cancel()
	return html
}

export const GET: APIRoute = async ({ url }) => {
	const target = parseTarget(url.searchParams.get('url'))

	if (!target) {
		return json({ message: 'Invalid URL' }, 400, ONE_MINUTE_SECONDS)
	}

	try {
		// A Worker cannot fetch its own zone over HTTP (Cloudflare answers 522), so
		// this site's own pages, all prerendered, come from the assets binding.
		const fetcher = target.host === url.host ? env.ASSETS : globalThis
		const response = await fetcher.fetch(target, {
			redirect: 'follow',
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
			headers: {
				accept: 'text/html,application/xhtml+xml',
				'user-agent':
					'Mozilla/5.0 (compatible; OGPreview/1.0; +https://cesargdm.com)',
			},
		})

		if (!response.ok) {
			return json(
				{ message: `The page answered ${response.status}` },
				502,
				ONE_MINUTE_SECONDS,
			)
		}

		if (!response.headers.get('content-type')?.includes('html')) {
			await response.body?.cancel()
			return json({ message: 'Not an HTML page' }, 422, ONE_MINUTE_SECONDS)
		}

		return json(
			parseOgTags(await readHead(response), response.url || target.href),
			200,
			ONE_HOUR_SECONDS,
		)
	} catch {
		// A visitor's URL being unreachable is not an integration of this site
		// failing, so it is reported to them rather than logged.
		return json(
			{ message: 'Could not reach that page' },
			502,
			ONE_MINUTE_SECONDS,
		)
	}
}
