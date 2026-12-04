import { load } from 'cheerio/slim'

export type OgData = {
	url: string
	title: string
	description: string
	image: string
	siteName: string
	themeColor: string
	favicon: string
}

function absolute(value: string, base: string): string {
	if (!value) return ''

	try {
		return new URL(value, base).href
	} catch {
		return ''
	}
}

/** Reads the tags link-preview crawlers use, from the page's `<head>`. */
export function parseOgTags(html: string, pageUrl: string): OgData {
	const $ = load(html)

	const get = (...keys: string[]) =>
		keys
			.map((key) =>
				$(`meta[property="${key}" i], meta[name="${key}" i]`)
					.first()
					.attr('content')
					?.trim(),
			)
			.find(Boolean) ?? ''

	const url = absolute(get('og:url'), pageUrl) || pageUrl
	const icon = $('link[rel~="icon" i]').first().attr('href')

	return {
		url,
		title: get('og:title', 'twitter:title') || $('title').first().text().trim(),
		description: get('og:description', 'twitter:description', 'description'),
		image: absolute(
			get('og:image', 'og:image:url', 'og:image:secure_url', 'twitter:image'),
			pageUrl,
		),
		siteName: get('og:site_name', 'application-name'),
		themeColor: get('theme-color'),
		favicon: absolute(icon || '/favicon.ico', pageUrl),
	}
}
