export type StoreKind = 'apple' | 'google'

export type AppTarget = { store: StoreKind; id: string }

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
