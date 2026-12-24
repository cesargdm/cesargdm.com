import { IconX } from '@tabler/icons-react'
import { TENOCHTITLAN_COPY } from '@tenochtitlan/copy'
import { SOURCES, TOWNS } from '@tenochtitlan/data'
import { HOUSE_NOTES } from '@tenochtitlan/house-notes'
import { DRIVES } from '@tenochtitlan/life'
import type { Portrait } from '@tenochtitlan/life'
import { doingNow, LIFE_COPY, tradeOf } from '@tenochtitlan/life-copy'
import { NAHUATL_KINDS } from '@tenochtitlan/nahuatl'
import {
	CITY,
	LABELS,
	PLACES,
	START_HOUR,
	TOUR,
	viewOf,
} from '@tenochtitlan/places'
import type { Place, View } from '@tenochtitlan/places'
import type { TenochtitlanScene } from '@tenochtitlan/scene'
import { loadAssets } from '@tenochtitlan/scene/assets'
import type { Building } from '@tenochtitlan/world'
import { useEffect, useRef, useState } from 'react'

import Slider from '@/components/Slider'
import type { Locale } from '@/lib/i18n'

import { GAME_COPY, PLAY_URL } from './game'
import * as s from './styles.css'

const STREET: View = { x: -330, z: 13, distance: 75, heading: 90, pitch: 7 }
const LAKE: View = { x: 600, z: 900, distance: 7200, heading: 118, pitch: 11 }
const VIEWS: Record<string, View> = { city: CITY, street: STREET, lake: LAKE }

/** Where the steam baths stood is not known, so no one here can reach one. */
const SHOWN = DRIVES.filter((drive) => drive !== 'dirt')

/** The city of the game seen from the air, to look round once asked to. */
export default function Tenochtitlan({ locale }: { locale: Locale }) {
	const copy = TENOCHTITLAN_COPY[locale]
	const life = LIFE_COPY[locale]
	const game = GAME_COPY[locale]
	const canvas = useRef<HTMLCanvasElement>(null)
	const explore = useRef<HTMLButtonElement>(null)
	const panel = useRef<HTMLElement>(null)
	const labels = useRef(new Map<string, HTMLElement>())
	const scene = useRef<TenochtitlanScene>(undefined)
	const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'lost'>(
		'loading',
	)
	const [exploring, setExploring] = useState(false)
	const [hour, setHour] = useState(START_HOUR)
	const [rain, setRain] = useState(false)
	const [place, setPlace] = useState<Place>()
	const [building, setBuilding] = useState<Building>()
	const [person, setPerson] = useState<Portrait>()

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller
		canvas.current?.addEventListener(
			'webglcontextlost',
			() => {
				setStatus('lost')
			},
			{ signal },
		)
		canvas.current?.addEventListener(
			'webglcontextrestored',
			() => {
				setStatus('ready')
			},
			{ signal },
		)
		void (async () => {
			try {
				const [{ createScene }, { buildCity }, assets] = await Promise.all([
					import('@tenochtitlan/scene'),
					import('@tenochtitlan/city'),
					loadAssets(async (name) => {
						const response = await fetch(`/tenochtitlan/${name}`, { signal })
						if (!response.ok) throw new Error(`${name}: ${response.status}`)
						return response
					}),
				])
				if (signal.aborted || !canvas.current) return
				const created = await createScene(canvas.current, buildCity(), {
					hour: START_HOUR,
					view: CITY,
					// The site's floating navigation.
					headroom: 64,
					still: matchMedia('(prefers-reduced-motion: reduce)').matches,
					labels: LABELS.flatMap((label) => {
						const element = labels.current.get(label.id)
						return element
							? [{ ...label, major: label.major ?? false, element }]
							: []
					}),
					life: {
						year: 1519,
						serves: ({ kind, landmark }) =>
							landmark === 'market'
								? { need: 'market', radius: 190 }
								: kind === 'temple'
									? { need: 'faith', radius: 280 }
									: undefined,
						peddlers: true,
					},
					onHour: setHour,
					onPick({ building: found, person: met }) {
						const picked = met ? undefined : found
						setPerson(met)
						scene.current?.follow(met?.id)
						scene.current?.select(picked)
						setBuilding(picked)
						setPlace(PLACES.find((item) => item.id === picked?.landmark))
					},
					debug: import.meta.env.DEV,
					assets,
					carver: new Worker(
						new URL(
							'../../../packages/tenochtitlan/scene/carver.worker.ts',
							import.meta.url,
						),
						{ type: 'module' },
					),
				})
				if (signal.aborted) {
					created.dispose()
					return
				}
				scene.current = created
				setStatus('ready')
			} catch (error) {
				if (signal.aborted) return
				console.error('Tenochtitlan view failed', error)
				setStatus('error')
			}
		})()
		return () => {
			controller.abort()
			scene.current?.dispose()
			scene.current = undefined
		}
	}, [])

	const live = exploring && status === 'ready'
	useEffect(() => {
		if (status === 'ready') scene.current?.tour(live ? undefined : TOUR)
	}, [status, live])
	useEffect(() => {
		if (!live) return
		const button = explore.current
		canvas.current?.focus({ preventScroll: true })
		return () => button?.focus({ preventScroll: true })
	}, [live])

	const opened = Boolean(place ?? building ?? person)
	useEffect(() => {
		if (!opened) return
		const opener = document.activeElement
		const view = canvas.current
		// The arrow keys go on choosing in the list of places.
		if (opener instanceof HTMLSelectElement) return
		const shown = panel.current
		shown?.focus({ preventScroll: true })
		return () => {
			if (
				!shown?.contains(document.activeElement) &&
				document.activeElement !== document.body
			)
				return
			const back =
				opener instanceof HTMLElement && opener !== document.body
					? opener
					: view
			back?.focus({ preventScroll: true })
		}
	}, [opened])

	const personId = person?.id
	useEffect(() => {
		if (!personId) return
		const timer = setInterval(() => {
			const now = scene.current?.person(personId)
			if (now) setPerson(now)
		}, 500)
		return () => {
			clearInterval(timer)
		}
	}, [personId])

	const open = (next: Place) => {
		close()
		setPlace(next)
		scene.current?.flyTo(viewOf(next))
	}
	const show = (view: View) => {
		close()
		scene.current?.flyTo(view)
	}
	const close = () => {
		setPlace(undefined)
		setBuilding(undefined)
		setPerson(undefined)
		scene.current?.select(undefined)
		scene.current?.follow(undefined)
	}

	const leave = () => {
		close()
		setExploring(false)
	}

	const minutes = Math.floor(hour * 60)
	const clock = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

	return (
		// oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes the panel, then the view, from anywhere in it
		<section
			className={s.frame}
			aria-label={copy.canvas}
			onKeyDown={(event) => {
				if (event.key !== 'Escape') return
				if (opened) close()
				else leave()
			}}
		>
			<picture>
				<source
					media="(max-aspect-ratio: 1)"
					srcSet="/images/tenochtitlan/aerial-tall.webp"
				/>
				<img
					className={s.poster}
					src="/images/tenochtitlan/aerial.webp"
					alt=""
					fetchPriority="high"
				/>
			</picture>
			{/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the keyboard moves the camera */}
			<canvas
				ref={canvas}
				className={s.canvas}
				data-shown={status === 'ready' || undefined}
				data-live={live || undefined}
				tabIndex={live ? 0 : -1}
				title={live ? copy.help : undefined}
			>
				{copy.canvas}
			</canvas>

			<div className={s.labels} hidden={!live}>
				{LABELS.map(({ id }) => {
					const ref = (element: HTMLElement | null) => {
						if (element) labels.current.set(id, element)
						else labels.current.delete(id)
					}
					const target = PLACES.find((item) => item.id === id)
					return target ? (
						<button
							key={id}
							ref={ref}
							type="button"
							className={s.label}
							onClick={() => {
								open(target)
							}}
						>
							{target.name[locale]}
						</button>
					) : (
						<span key={id} ref={ref} className={s.town}>
							{TOWNS.find((town) => `town-${town.id}` === id)?.name}
						</span>
					)
				})}
			</div>

			<div className={s.title} inert={live} data-away={live || undefined}>
				<h1>{copy.title}</h1>
				<p>{game.tagline}</p>
				<a className={s.play} href={`${PLAY_URL}&hl=${locale}`}>
					{game.play}
				</a>
				{status === 'error' || status === 'lost' ? (
					<output>{copy[status]}</output>
				) : (
					<button
						ref={explore}
						type="button"
						className={s.explore}
						aria-busy={exploring && !live}
						onClick={() => {
							setExploring(true)
						}}
					>
						{exploring && !live ? copy.loading : copy.explore}
					</button>
				)}
			</div>

			{live ? (
				<button type="button" className={s.leave} onClick={leave}>
					<IconX size={16} aria-hidden />
					{copy.leave}
				</button>
			) : null}

			{live ? (
				<div className={s.controls}>
					<select
						aria-label={copy.places}
						className={s.select}
						value={place?.id ?? ''}
						onChange={(event) => {
							const { value } = event.currentTarget
							const next = PLACES.find((item) => item.id === value)
							if (next) open(next)
							else if (value) show(VIEWS[value] ?? CITY)
						}}
					>
						<option value="" disabled>
							{copy.places}
						</option>
						<option value="city">{copy.city}</option>
						<option value="street">{copy.street}</option>
						<option value="lake">{copy.lake}</option>
						{PLACES.map((item) => (
							<option key={item.id} value={item.id}>
								{item.name[locale]}
							</option>
						))}
					</select>
					<label className={s.hour}>
						<span className={s.clock}>{clock}</span>
						<Slider
							aria-label={copy.hour}
							aria-valuetext={clock}
							min={0}
							max={23.9}
							step={0.1}
							value={hour}
							onChange={(event) => {
								const next = event.currentTarget.valueAsNumber
								setHour(next)
								scene.current?.setHour(next)
							}}
						/>
					</label>
					<label className={s.rain}>
						<input
							type="checkbox"
							checked={rain}
							onChange={(event) => {
								const { checked } = event.currentTarget
								setRain(checked)
								scene.current?.setDate(undefined, checked ? 'storm' : undefined)
							}}
						/>
						{copy.rain}
					</label>
					<p className={s.help}>{copy.help}</p>
					<p className={s.touch}>{copy.touch}</p>
				</div>
			) : null}

			{opened ? (
				<aside
					ref={panel}
					className={s.panel}
					tabIndex={-1}
					aria-labelledby="tenochtitlan-panel"
				>
					<button
						type="button"
						className={s.close}
						aria-label={copy.close}
						onClick={close}
					>
						<IconX size={18} />
					</button>
					{place ? (
						<>
							<h2 id="tenochtitlan-panel">{place.name[locale]}</h2>
							<p className={s.evidence}>{copy.evidence[place.evidence]}</p>
							<p>{place.description[locale]}</p>
							<ul className={s.sources}>
								{place.sources.map((id) => (
									<li key={id}>
										<a href={SOURCES[id].url}>{SOURCES[id].title}</a>
									</li>
								))}
							</ul>
						</>
					) : null}
					{person ? (
						<>
							<h2 id="tenochtitlan-panel">{person.name}</h2>
							<p>
								{tradeOf(locale, person)}, {life.years(person.age)}
							</p>
							<p>
								{doingNow(locale, person)}. {life.reasons[person.reason]}.
							</p>
							<dl className={s.drives}>
								{SHOWN.map((drive) => (
									<div key={drive}>
										<dt>{life.wellbeing[drive]}</dt>
										<dd>
											<meter
												aria-label={life.wellbeing[drive]}
												value={1 - person.drives[drive]}
												high={0.7}
												low={0.35}
												optimum={1}
											/>
										</dd>
									</div>
								))}
							</dl>
							<p className={s.evidence}>{copy.imagined}</p>
						</>
					) : null}
					{!place && building && building.kind !== 'landmark' ? (
						<>
							<h2 id="tenochtitlan-panel">{copy.kinds[building.kind]}</h2>
							{NAHUATL_KINDS[building.kind] ? (
								<p lang="nci">{NAHUATL_KINDS[building.kind]}</p>
							) : null}
							<p>{copy.districts[building.district]}</p>
							<p>{HOUSE_NOTES[building.kind][locale]}</p>
							<p className={s.evidence}>
								{copy.evidence.conjectural}. {copy.generated}
							</p>
						</>
					) : null}
				</aside>
			) : null}
		</section>
	)
}
