import {
	useEffect,
	useEffectEvent,
	useId,
	useMemo,
	useRef,
	useState,
} from 'react'
import type { SubmitEvent } from 'react'

import TextInput from '@/components/TextInput'
import { parseAppTarget } from '@/lib/app-target'
import type { Locale } from '@/lib/i18n'
import { readJson } from '@/lib/json'
import type { StoreListing as Listing } from '@/lib/store-listing'
import type { StoreListingCopy } from '@/lib/store-listing-copy'

import AppStorePage from './AppStorePage'
import PlayStorePage from './PlayStorePage'
import * as s from './styles.css'

// Storefronts both stores serve; names come from Intl in the reader's locale.
const COUNTRIES = (
	'ae ar at au be br ca ch cl cn co cz de dk eg es fi fr gb gr hk hu id ie il ' +
	'in it jp kr mx my ng nl no nz pe ph pl pt ro ru sa se sg th tr tw ua us vn za'
).split(' ')

const LANGUAGES = (
	'ar cs da de el en es fi fr he hi hu id it ja ko ms nb nl pl pt ro ru sv th ' +
	'tr uk vi zh'
).split(' ')

type Status = 'idle' | 'loading' | 'invalid' | 'notFound' | 'failed'

/** The language a storefront defaults to, e.g. MX → es, from CLDR likely subtags. */
function defaultLanguage(country: string): string {
	const language = new Intl.Locale(`und-${country.toUpperCase()}`).maximize()
		.language
	return LANGUAGES.includes(language) ? language : 'en'
}

export default function StoreListing({
	copy,
	locale,
}: {
	copy: StoreListingCopy
	locale: Locale
}) {
	const appId = useId()
	const countryId = useId()
	const languageId = useId()

	// A shared link (?app=…&country=…&language=…) restores its preview.
	const initial = useMemo(() => {
		const params = new URLSearchParams(window.location.search)
		const country =
			COUNTRIES.find((code) => code === params.get('country')) ??
			(locale === 'es' ? 'mx' : 'us')
		return {
			app: params.get('app') ?? '',
			country,
			language:
				LANGUAGES.find((code) => code === params.get('language')) ??
				defaultLanguage(country),
		}
	}, [locale])
	const [app, setApp] = useState(initial.app)
	const [country, setCountry] = useState(initial.country)
	const [language, setLanguage] = useState(initial.language)
	const request = useRef<AbortController>(undefined)
	const submittedApp = useRef<string>(undefined)
	const [status, setStatus] = useState<Status>('idle')
	const [listing, setListing] = useState<Listing>()

	const countries = useMemo(() => {
		const names = new Intl.DisplayNames([locale], { type: 'region' })
		return COUNTRIES.map((code) => ({
			code,
			name: names.of(code.toUpperCase()) ?? code,
		})).sort((a, b) => a.name.localeCompare(b.name, locale))
	}, [locale])

	const languages = useMemo(() => {
		const names = new Intl.DisplayNames([locale], { type: 'language' })
		return LANGUAGES.map((code) => ({
			code,
			name: names.of(code) ?? code,
		})).sort((a, b) => a.name.localeCompare(b.name, locale))
	}, [locale])

	async function load(
		input: string,
		nextCountry: string,
		nextLanguage: string,
	) {
		request.current?.abort()
		if (!parseAppTarget(input)) {
			setStatus('invalid')
			return
		}

		submittedApp.current = input
		const controller = new AbortController()
		request.current = controller
		setStatus('loading')

		const params = new URLSearchParams({
			app: input.trim(),
			country: nextCountry,
			language: `${nextLanguage}-${nextCountry.toUpperCase()}`,
		})
		window.history.replaceState(
			null,
			'',
			`?${new URLSearchParams({ app: input.trim(), country: nextCountry, language: nextLanguage })}`,
		)

		try {
			const response = await fetch(`/api/store-listing?${params}`, {
				signal: controller.signal,
			})
			if (response.status === 404) {
				setListing(undefined)
				setStatus('notFound')
				return
			}
			if (!response.ok) throw new Error(String(response.status))

			setListing(await readJson<Listing>(response))
			setStatus('idle')
		} catch {
			if (!controller.signal.aborted) setStatus('failed')
		}
	}

	const restore = useEffectEvent(() => {
		if (initial.app) void load(initial.app, initial.country, initial.language)
	})
	useEffect(() => restore(), [])

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault()
		void load(app, country, language)
	}

	function changeCountry(next: string) {
		const nextLanguage = defaultLanguage(next)
		setCountry(next)
		setLanguage(nextLanguage)
		if (submittedApp.current)
			void load(submittedApp.current, next, nextLanguage)
	}

	function changeLanguage(next: string) {
		setLanguage(next)
		if (submittedApp.current) void load(submittedApp.current, country, next)
	}

	const message =
		status === 'invalid'
			? copy.invalid
			: status === 'notFound'
				? copy.notFound
				: status === 'failed'
					? copy.failed
					: undefined

	return (
		<div className={s.container}>
			<form className={s.form} onSubmit={handleSubmit}>
				<label className={`${s.field} ${s.appField}`} htmlFor={appId}>
					{copy.appLabel}
					<TextInput
						id={appId}
						inputMode="url"
						value={app}
						placeholder={copy.appPlaceholder}
						onChange={(event) => setApp(event.target.value)}
					/>
				</label>
				<label className={s.field} htmlFor={countryId}>
					{copy.countryLabel}
					<select
						id={countryId}
						value={country}
						onChange={(event) => changeCountry(event.target.value)}
					>
						{countries.map(({ code, name }) => (
							<option key={code} value={code}>
								{name}
							</option>
						))}
					</select>
				</label>
				<label className={s.field} htmlFor={languageId}>
					{copy.languageLabel}
					<select
						id={languageId}
						value={language}
						onChange={(event) => changeLanguage(event.target.value)}
					>
						{languages.map(({ code, name }) => (
							<option key={code} value={code}>
								{name}
							</option>
						))}
					</select>
				</label>
				<button
					className={s.button}
					type="submit"
					disabled={status === 'loading'}
				>
					{status === 'loading' ? copy.loading : copy.preview}
				</button>
			</form>

			{message && (
				<p className={s.hint} role="alert">
					{message}
				</p>
			)}

			{listing && (
				<>
					<div
						key={listing.url}
						className={s.screen}
						data-store={listing.store}
						aria-busy={status === 'loading'}
						lang={listing.language}
					>
						{listing.store === 'apple' ? (
							<AppStorePage listing={listing} />
						) : (
							<PlayStorePage listing={listing} />
						)}
					</div>
					<a
						className={s.hint}
						href={listing.url}
						target="_blank"
						rel="noreferrer"
					>
						{copy.openInStore} ↗
					</a>
				</>
			)}
		</div>
	)
}
