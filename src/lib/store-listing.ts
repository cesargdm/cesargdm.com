import { load } from 'cheerio/slim'

export type Screenshot = { url: string; width: number; height: number }

export type AppStoreListing = {
	store: 'apple'
	language: string
	url: string
	title: string
	subtitle: string
	icon: string
	headerArt: string
	tabs: string[]
	moreLabel: string
	developer?: { name: string; label: string }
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
		outOf: string
		count: string
		histogram: number[]
	}
	reviews: {
		title: string
		body: string
		/** Missing on the editors' own note, which has no author or stars. */
		byline?: { rating: number; author: string; date: string }
	}[]
	privacy?: {
		title: string
		text: string
		types: { title: string; detail: string; categories: string[] }[]
	}
	information?: { title: string; items: { label: string; value: string }[] }
	links: string[]
	related: {
		title: string
		apps: { title: string; subtitle: string; icon: string }[]
	}[]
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
	tabs: { games: string; apps: string; search: string; books: string }
	screenshots: Screenshot[]
	about: {
		title: string
		summary: string
		description: string
		updatedLabel: string
		updated: string
		tags: string[]
	}
	dataSafety?: {
		title: string
		summary: string
		items: { icon: string; text: string; detail: string }[]
		detailsLabel: string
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

type Artwork = {
	template: string
	width: number
	height: number
	crop?: string
}

// The header fills a 402pt-wide screen down to 260pt.
const HEADER_ART = { width: 1206, height: 780 }

function artwork(
	art: Artwork | null | undefined,
	width: number,
	height = art ? Math.round((width * art.height) / art.width) : 0,
	crop = 'bb',
): string {
	if (!art?.template || art.template.startsWith('systemimage:')) return ''

	return art.template
		.replace('{w}', String(width))
		.replace('{h}', String(height))
		.replace('{c}', crop)
		.replace('{f}', 'jpg')
}

type AppleShelf<T> = { title?: string | null; items?: T[] } | null | undefined

type AppleLockup = { title: string; subtitle?: string; icon?: Artwork }

type AppleText = { bodyText?: { styledText?: { rawText?: string } } }

type ApplePage = {
	title: string
	canonicalURL: string
	lockup: AppleLockup
	uber?: { artwork?: Artwork | null } | null
	developerAction?: { title?: string } | null
	webNavigation?: { tabs?: { action?: { title?: string } }[] }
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
			accessibilityTitle?: string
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
			review?:
				| { $kind: 'EditorsChoice'; notes?: string }
				| {
						$kind: 'Review'
						title: string
						contents: string
						rating: number
						reviewerName: string
						date: string
				  }
		}>
		information?: AppleShelf<{ title: string; summary?: string }>
		privacyHeader?: AppleShelf<AppleText>
		privacyTypes?: AppleShelf<{
			title: string
			detail?: string
			categories?: { title: string }[]
		}>
		notPurchasedLinks?: AppleShelf<{ text?: string }>
		moreByDeveloper?: AppleShelf<AppleLockup>
		similarItems?: AppleShelf<AppleLockup>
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
	const editorsChoice = ribbon.find(
		(badge) => badge.type === 'editorsChoice',
	)?.accessibilityTitle
	const developerName = page.developerAction?.title
	const header = page.uber?.artwork

	return {
		store: 'apple',
		language: entry.intent?.language ?? 'en-US',
		url: page.canonicalURL,
		title: page.lockup.title,
		subtitle: page.lockup.subtitle ?? '',
		icon: artwork(page.lockup.icon, 354),
		headerArt: artwork(
			header,
			HEADER_ART.width,
			HEADER_ART.height,
			header?.crop,
		),
		tabs: (page.webNavigation?.tabs ?? []).map(
			({ action }) => action?.title ?? '',
		),
		moreLabel: $('#mostRecentVersion button').last().text().trim(),
		developer: developerName
			? {
					name: developerName,
					label:
						ribbon.find((badge) => badge.key === 'developer')?.heading ?? '',
				}
			: undefined,
		offer: {
			label: page.titleOfferDisplayProperties?.titles?.standard ?? '',
			subtitle: page.titleOfferDisplayProperties?.subtitles?.standard ?? '',
		},
		badges: ribbon.flatMap((badge) => {
			const { content } = badge
			const value =
				content.ratingFormatted ??
				content.contentRating ??
				(content.position ? `#${content.position}` : content.paragraphText) ??
				(badge.type === 'editorsChoice' ? editorsChoice : '') ??
				''

			// Friends playing needs a signed-in account; category is only an SF Symbol.
			if (!value && badge.key !== 'developer') return []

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
								url: artwork(screenshot, 705),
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
					outOf: $('[data-testid="amp-rating__total-text"]')
						.first()
						.text()
						.trim(),
					count: ratingBadge?.heading ?? '',
					histogram: ratings.ratingCounts,
				}
			: undefined,
		reviews: (shelves.allProductReviews?.items ?? []).flatMap(({ review }) => {
			if (review?.$kind === 'Review') {
				return [
					{
						title: review.title,
						body: review.contents,
						byline: {
							rating: review.rating,
							author: review.reviewerName,
							date: review.date,
						},
					},
				]
			}
			return review?.notes
				? [{ title: editorsChoice ?? '', body: htmlToText(review.notes) }]
				: []
		}),
		privacy: shelves.privacyTypes?.items?.length
			? {
					title: shelves.privacyHeader?.title ?? '',
					text: htmlToText(
						shelves.privacyHeader?.items?.[0]?.bodyText?.styledText?.rawText ??
							'',
					),
					types: shelves.privacyTypes.items.map((type) => ({
						title: type.title,
						detail: type.detail ?? '',
						categories: (type.categories ?? []).map(({ title }) => title),
					})),
				}
			: undefined,
		links: (shelves.notPurchasedLinks?.items ?? []).flatMap(
			({ text }) => text ?? [],
		),
		related: [shelves.moreByDeveloper, shelves.similarItems].flatMap((shelf) =>
			shelf?.items?.length
				? [
						{
							title: shelf.title ?? '',
							apps: shelf.items.slice(0, 9).map((app) => ({
								title: app.title,
								subtitle: app.subtitle ?? '',
								icon: artwork(app.icon, 192),
							})),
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
	const searchLabel =
		$('button[aria-label] i')
			.filter((_, icon) => $(icon).text() === 'search')
			.first()
			.closest('button')
			.attr('aria-label') ?? ''
	const tab = (path: string) =>
		$(`a[href^="/store/${path}"]`).first().text().trim()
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

	const safety = $('a[href*="/datasafety"]').first().closest('section')
	const safetyList = safety.find('[role="list"]').first()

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
		tabs: {
			games: tab('games'),
			apps: tab('apps'),
			search: searchLabel,
			books: tab('books'),
		},
		screenshots: ((at(app, 78, 0) as unknown[] | undefined) ?? []).flatMap(
			(shot) => {
				const url = str(at(shot, 3, 2))
				// Play stores the size as [height, width].
				const height = at(shot, 2, 0)
				const width = at(shot, 2, 1)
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
		dataSafety: safetyList.length
			? {
					title: safety.find('h2').first().text().trim(),
					summary: safetyList
						.parent()
						.parent()
						.contents()
						.first()
						.text()
						.trim(),
					items: safetyList
						.children()
						.toArray()
						.map((item) => {
							const body = $(item).children('div').first()
							const detail = body.children('div').first().text().trim()
							return {
								icon: $(item).find('img').attr('src') ?? '',
								text: body.contents().first().text().trim(),
								detail,
							}
						}),
					detailsLabel: safety
						.find('a[href*="/datasafety"]')
						.last()
						.siblings('span')
						.first()
						.text()
						.trim(),
				}
			: undefined,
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
