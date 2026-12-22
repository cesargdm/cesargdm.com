import type { APIRoute } from 'astro'

import { parseAppTarget } from '@/lib/app-target'
import {
	cacheControl,
	cached,
	ONE_HOUR_SECONDS,
	ONE_MINUTE_SECONDS,
} from '@/lib/fetch-cache'
import { logIntegrationFailure } from '@/lib/log'
import {
	appStoreUrl,
	parseAppStorePage,
	parsePlayStorePage,
	playStoreUrl,
} from '@/lib/store-listing'

export const prerender = false

const FETCH_TIMEOUT_MS = 10_000
const COUNTRY = /^[a-z]{2}$/i
const LANGUAGE = /^[a-z]{2,3}(?:-[a-z0-9]{2,4})?$/i

function json(body: unknown, status: number, seconds: number) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'cache-control': cacheControl(seconds),
		},
	})
}

export const GET: APIRoute = async ({ url }) => {
	const target = parseAppTarget(url.searchParams.get('app') ?? '')
	const country = url.searchParams.get('country') ?? 'us'
	const language = url.searchParams.get('language') ?? ''

	if (
		!target ||
		!COUNTRY.test(country) ||
		(language && !LANGUAGE.test(language))
	) {
		return json({ message: 'Invalid request' }, 400, ONE_MINUTE_SECONDS)
	}

	const pageUrl =
		target.store === 'apple'
			? appStoreUrl(target.id, country.toLowerCase(), language)
			: playStoreUrl(target.id, country, language)

	let response: Response
	try {
		response = await fetch(pageUrl, {
			...cached(ONE_HOUR_SECONDS),
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
			headers: {
				accept: 'text/html',
				'accept-language': language || 'en',
				'user-agent':
					'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
			},
		})
	} catch (error) {
		logIntegrationFailure(`store-listing:${target.store}`, error)
		return json(
			{ message: 'The store did not answer' },
			502,
			ONE_MINUTE_SECONDS,
		)
	}

	if (response.status === 404) {
		await response.body?.cancel()
		return json(
			{ message: 'Not available in this country' },
			404,
			ONE_MINUTE_SECONDS,
		)
	}

	if (!response.ok) {
		await response.body?.cancel()
		logIntegrationFailure(
			`store-listing:${target.store}`,
			new Error(`${pageUrl.host} answered ${response.status}`),
		)
		return json(
			{ message: 'The store did not answer' },
			502,
			ONE_MINUTE_SECONDS,
		)
	}

	try {
		const html = await response.text()
		const listing =
			target.store === 'apple'
				? parseAppStorePage(html)
				: parsePlayStorePage(html, pageUrl.href, language || 'en')

		return json(listing, 200, ONE_HOUR_SECONDS)
	} catch (error) {
		// The store changed its markup: every lookup now fails the same way.
		logIntegrationFailure(`store-listing:${target.store}`, error)
		return json(
			{ message: 'Could not read the listing' },
			502,
			ONE_MINUTE_SECONDS,
		)
	}
}
