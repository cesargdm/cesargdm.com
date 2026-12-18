import { load } from 'cheerio/slim'

export type StoreKind = 'apple' | 'google'

export type AppTarget = { store: StoreKind; id: string }

export type Screenshot = { url: string; width: number; height: number }

export type AppStoreListing = {
	store: 'apple'
	language: string
	url: string
	title: string
	subtitle: string
	icon: string
	offer: { label: string; subtitle: string }
	badges: {
		key: string
		heading: string
		value: string
		caption: string
		stars?: number
	}[]
	screenshots: Screenshot[]
	description: string
	whatsNew?: { title: string; version: string; date: string; text: string }
	ratings?: {
		title: string
		average: number
		count: string
		histogram: number[]
	}
	reviews: {
		title: string
		body: string
		rating: number
		author: string
		date: string
	}[]
	information?: { title: string; items: { label: string; value: string }[] }
}

export type PlayStoreListing = {
	store: 'google'
	language: string
	url: string
	title: string
	developer: string
	notes: string[]
	icon: string
	badges: { value: string; image: string; caption: string }[]
	installLabel: string
	screenshots: Screenshot[]
	about: {
		title: string
		summary: string
		description: string
		updatedLabel: string
		updated: string
		tags: string[]
	}
	ratings?: {
		title: string
		score: string
		average: number
		count: string
		histogram: number[]
	}
	reviews: {
		author: string
		avatar: string
		rating: number
		date: string
		body: string
		helpful: string
	}[]
}

export type StoreListing = AppStoreListing | PlayStoreListing

const APPLE_ID = /^(?:id)?(\d{6,12})$/i
const PACKAGE_NAME = /^[a-z_][\w]*(?:\.[a-z_][\w]*)+$/i

/** Accepts an App Store or Google Play link, an App Store id, or a package name. */
export function parseAppTarget(input: string): AppTarget | undefined {
	const value = input.trim()
	if (!value) return undefined

	const appleId = APPLE_ID.exec(value)?.[1]
	if (appleId) return { store: 'apple', id: appleId }

	if (
		!value.includes('/') &&
		PACKAGE_NAME.test(value) &&
		!/(^|\.)(apple|google)\.com$/i.test(value)
	) {
		return { store: 'google', id: value }
	}

	let url: URL
	try {
		url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
	} catch {
		return undefined
	}

	if (/(^|\.)apps\.apple\.com$|(^|\.)itunes\.apple\.com$/.test(url.hostname)) {
		const id = /\/id(\d+)/.exec(url.pathname)?.[1]
		return id ? { store: 'apple', id } : undefined
	}

	if (url.hostname === 'play.google.com') {
		const id = url.searchParams.get('id')
		return id && PACKAGE_NAME.test(id) ? { store: 'google', id } : undefined
	}

	return undefined
}

export function appStoreUrl(id: string, country: string, language: string) {
	const url = new URL(`https://apps.apple.com/${country}/app/id${id}`)
	if (language) url.searchParams.set('l', language)
	return url
}

export function playStoreUrl(id: string, country: string, language: string) {
	const url = new URL('https://play.google.com/store/apps/details')
	url.searchParams.set('id', id)
	url.searchParams.set('hl', language || 'en')
	url.searchParams.set('gl', country.toUpperCase())
	return url
}

// --- App Store -------------------------------------------------------------

type Artwork = { template: string; width: number; height: number }

function artwork(art: Artwork | undefined, width: number): string {
	if (!art?.template || art.template.startsWith('systemimage:')) return ''

	const height = Math.round((width * art.height) / art.width)
	return art.template
		.replace('{w}', String(width))
		.replace('{h}', String(height))
		.replace('{c}', 'bb')
		.replace('{f}', 'jpg')
}

type AppleShelf<T> = { title?: string | null; items?: T[] } | null | undefined

type ApplePage = {
	title: string
	canonicalURL: string
	lockup: { title: string; subtitle?: string; icon: Artwork }
	titleOfferDisplayProperties?: {
		titles?: { standard?: string }
		subtitles?: { standard?: string }
	}
	shelfMapping: {
		informationRibbon?: AppleShelf<{
			key: string
			type: string
			heading?: string
			caption?: string
			content: {
				rating?: number
				ratingFormatted?: string
				contentRating?: string
				position?: string
				paragraphText?: string
			}
		}>
		product_media_phone_?: AppleShelf<{ screenshot?: Artwork }>
		description?: AppleShelf<{ paragraph?: { text: string } }>
		mostRecentVersion?: AppleShelf<{
			text: string
			primarySubtitle?: string
			secondarySubtitle?: string
		}>
		productRatings?: AppleShelf<{
			ratingAverage: number
			ratingCounts: number[]
		}>
		allProductReviews?: AppleShelf<{
			review?: {
				title: string
				contents: string
				rating: number
				reviewerName: string
				date: string
			}
		}>
		information?: AppleShelf<{ title: string; summary?: string }>
	}
}

/**
 * Reads the page model the App Store web app serializes into its own HTML:
 * the same shelves, localized labels and artwork the native App Store renders,
 * so nothing here is a translation of ours.
 */
export function parseAppStorePage(html: string): AppStoreListing {
	const $ = load(html)
	const raw = $('script#serialized-server-data').first().text()
	if (!raw) throw new Error('App Store page has no serialized-server-data')

	const entry = (
		JSON.parse(raw) as {
			data: { intent?: { language?: string }; data: ApplePage }[]
		}
	).data[0]
	const page = entry?.data
	if (!page?.lockup) throw new Error('App Store page model changed shape')

	const shelves = page.shelfMapping
	const ribbon = shelves.informationRibbon?.items ?? []
	const ratingBadge = ribbon.find((badge) => badge.type === 'rating')
	const version = shelves.mostRecentVersion?.items?.[0]
	const ratings = shelves.productRatings?.items?.[0]

	return {
		store: 'apple',
		language: entry.intent?.language ?? 'en-US',
		url: page.canonicalURL,
		title: page.lockup.title,
		subtitle: page.lockup.subtitle ?? '',
		icon: artwork(page.lockup.icon, 256),
		offer: {
			label: page.titleOfferDisplayProperties?.titles?.standard ?? '',
			subtitle: page.titleOfferDisplayProperties?.subtitles?.standard ?? '',
		},
		badges: ribbon.map((badge) => {
			const { content } = badge
			const value =
				content.ratingFormatted ??
				content.contentRating ??
				(content.position ? `#${content.position}` : content.paragraphText) ??
				''

			return {
				key: badge.key,
				heading: badge.heading ?? '',
				value,
				caption: badge.type === 'rating' ? '' : (badge.caption ?? ''),
				stars: content.rating,
			}
		}),
		screenshots: (shelves.product_media_phone_?.items ?? []).flatMap(
			({ screenshot }) =>
				screenshot
					? [
							{
								url: artwork(screenshot, 600),
								width: screenshot.width,
								height: screenshot.height,
							},
						]
					: [],
		),
		description: shelves.description?.items?.[0]?.paragraph?.text ?? '',
		whatsNew: version
			? {
					title: shelves.mostRecentVersion?.title ?? '',
					version: version.primarySubtitle ?? '',
					date: version.secondarySubtitle ?? '',
					text: version.text,
				}
			: undefined,
		ratings: ratings
			? {
					title: shelves.productRatings?.title ?? '',
					average: ratings.ratingAverage,
					count: ratingBadge?.heading ?? '',
					histogram: ratings.ratingCounts,
				}
			: undefined,
		reviews: (shelves.allProductReviews?.items ?? []).flatMap(({ review }) =>
			review
				? [
						{
							title: review.title,
							body: review.contents,
							rating: review.rating,
							author: review.reviewerName,
							date: review.date,
						},
					]
				: [],
		),
		information: shelves.information?.items?.length
			? {
					title: shelves.information.title ?? '',
					items: shelves.information.items.map((item) => ({
						label: item.title,
						value: item.summary ?? '',
					})),
				}
			: undefined,
	}
}

// --- Google Play -----------------------------------------------------------

/** Finds an `AF_initDataCallback` payload by key; ds:5 holds the app details. */
function playData(html: string, key: string): unknown {
	const marker = `AF_initDataCallback({key: '${key}'`
	const start = html.indexOf(marker)
	if (start === -1) return undefined

	const dataStart = html.indexOf('data:', start) + 'data:'.length
	const dataEnd = html.indexOf(', sideChannel:', dataStart)
	if (dataStart < 'data:'.length || dataEnd === -1) return undefined

	return JSON.parse(html.slice(dataStart, dataEnd))
}

function at(value: unknown, ...path: number[]): unknown {
	let current = value
	for (const index of path) {
		if (!Array.isArray(current)) return undefined
		current = current[index]
	}
	return current
}

const str = (value: unknown) => (typeof value === 'string' ? value : '')

function htmlToText(html: string): string {
	const $ = load(html.replace(/<br\s*\/?>/gi, '\n'))
	return $.root().text()
}

function playImage(url: string, params: string): string {
	return url ? `${url}=${params}` : ''
}

/**
 * Google Play has no public listing API. The page embeds its data as
 * positional arrays (ds:5) and renders its localized labels into the HTML,
 * so values come from the former and the chrome copy from the latter.
 */
export function parsePlayStorePage(
	html: string,
	pageUrl: string,
	language: string,
): PlayStoreListing {
	const app = at(playData(html, 'ds:5'), 1, 2)
	const title = str(at(app, 0, 0))
	if (!title) throw new Error('Play page ds:5 has no title')

	const $ = load(html)
	// Icon-font glyphs render as their ligature names ("star", "info") in text.
	$('.google-material-icons, .material-icons-extended').remove()
	const sectionTitle = (selector: string) =>
		$(selector).first().closest('section').find('h2').first().text().trim()

	const badgeRow = $('[itemprop="starRating"]')
		.first()
		.parent()
		.parent()
		.parent()
	const badges = badgeRow
		.children()
		.toArray()
		.map((badge) => {
			const [value, caption] = $(badge).children().toArray()
			return {
				value: $(value).text().trim(),
				image: $(value).find('img').attr('src') ?? '',
				caption:
					$(caption).find('[itemprop]').first().text().trim() ||
					$(caption).text().trim(),
			}
		})

	const histogram = [5, 4, 3, 2, 1].map((stars) => {
		const count = at(app, 51, 1, stars, 1)
		return typeof count === 'number' ? count : 0
	})
	const score = str(at(app, 51, 0, 0))

	const about = $('meta[itemprop="description"]').first().closest('section')

	return {
		store: 'google',
		language: $('html').attr('lang') || language,
		url: pageUrl,
		title,
		developer: str(at(app, 68, 0)),
		notes: $('[itemprop="name"]')
			.first()
			.closest('div')
			.next()
			.find('span')
			.toArray()
			.map((note) => $(note).text().trim())
			.filter((note, index, notes) => note && notes.indexOf(note) === index)
			.slice(1),
		icon: playImage(str(at(app, 95, 0, 3, 2)), 's240-rw'),
		badges,
		installLabel:
			$('[itemprop="offers"]')
				.parents()
				.filter((_, node) => $(node).find('button[aria-label]').length > 0)
				.first()
				.find('button[aria-label]')
				.first()
				.attr('aria-label') ?? '',
		screenshots: ((at(app, 78, 0) as unknown[] | undefined) ?? []).flatMap(
			(shot) => {
				const url = str(at(shot, 3, 2))
				const width = at(shot, 2, 0)
				const height = at(shot, 2, 1)
				return url && typeof width === 'number' && typeof height === 'number'
					? [{ url: playImage(url, 'h720-rw'), width, height }]
					: []
			},
		),
		about: {
			title: about.find('h2').first().text().trim(),
			summary: htmlToText(str(at(app, 73, 0, 1))),
			description: htmlToText(str(at(app, 72, 0, 1))),
			updatedLabel: about.find('.lXlx5').first().text().trim(),
			updated: str(at(app, 145, 0, 0)),
			tags: about
				.find('.Uc6QCc span')
				.toArray()
				.map((tag) => $(tag).text().trim())
				.filter(Boolean),
		},
		ratings: score
			? {
					title: sectionTitle('[id^="formFactor_"]'),
					score,
					average: Number(at(app, 51, 0, 1)) || 0,
					count: badges[0]?.caption ?? '',
					histogram,
				}
			: undefined,
		reviews: $('[data-review-id]')
			.toArray()
			.filter(
				(header, index, headers) =>
					headers.findIndex(
						(other) =>
							$(other).attr('data-review-id') ===
							$(header).attr('data-review-id'),
					) === index,
			)
			.map((header) => {
				const review = $(header).parent()
				return {
					author: review.find('.X5PpBb').first().text().trim(),
					avatar: review.find('header img').first().attr('src') ?? '',
					// Filled stars carry Z1Dz7b; empty ones Wi7KIe.
					rating: review.find('[role="img"] .Z1Dz7b').length,
					date: review.find('.bp9Aid').first().text().trim(),
					body: review.find('.h3YV2d').first().text().trim(),
					helpful: review.find('.AJTPZc').first().text().trim(),
				}
			}),
	}
}
