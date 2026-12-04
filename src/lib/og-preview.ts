export type OgData = {
	url: string
	title: string
	description: string
	image: string
	siteName: string
	themeColor: string
	favicon: string
}

const TAG = /<(meta|link|title)\b([^>]*)>/gi
const ATTR = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g
const MAX_CODE_POINT = 1_114_111
const TITLE = /<title[^>]*>([^<]*)<\/title>/i

const ENTITIES: Record<string, string> = {
	amp: '&',
	quot: '"',
	apos: "'",
	lt: '<',
	gt: '>',
	nbsp: ' ',
	ndash: '–',
	mdash: '—',
	hellip: '…',
	copy: '©',
}

function decode(value: string): string {
	return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, entity: string) => {
		if (entity.startsWith('#')) {
			const code =
				entity[1]?.toLowerCase() === 'x'
					? Number.parseInt(entity.slice(2), 16)
					: Number.parseInt(entity.slice(1), 10)

			return code >= 0 && code <= MAX_CODE_POINT
				? String.fromCodePoint(code)
				: match
		}

		return ENTITIES[entity.toLowerCase()] ?? match
	})
}

function attributes(source: string): Record<string, string> {
	const result: Record<string, string> = {}

	for (const [, name, double, single, bare] of source.matchAll(ATTR)) {
		if (name)
			result[name.toLowerCase()] = decode(double ?? single ?? bare ?? '')
	}

	return result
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
	const meta = new Map<string, string>()
	let icon = ''

	for (const [, tag, attrs = ''] of html.matchAll(TAG)) {
		const parsed = attributes(attrs)

		if (tag?.toLowerCase() === 'link') {
			const rel = parsed.rel?.toLowerCase().split(/\s+/) ?? []
			if (!icon && rel.includes('icon') && parsed.href) icon = parsed.href
			continue
		}

		const key = (parsed.property ?? parsed.name)?.toLowerCase()
		if (key && parsed.content && !meta.has(key)) meta.set(key, parsed.content)
	}

	const get = (...keys: string[]) =>
		keys.map((key) => meta.get(key)).find(Boolean) ?? ''

	const url = absolute(get('og:url'), pageUrl) || pageUrl

	return {
		url,
		title:
			get('og:title', 'twitter:title') ||
			decode(TITLE.exec(html)?.[1] ?? '').trim(),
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
