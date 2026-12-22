import { IconX } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'

import Slider from '@/components/Slider'
import type { Locale } from '@/lib/i18n'
import { TENOCHTITLAN_COPY } from '@/lib/tenochtitlan/copy'
import {
	LANDMARKS,
	ROUTE_LABELS,
	SOURCES,
	TOWNS,
} from '@/lib/tenochtitlan/data'
import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import { project } from '@/lib/tenochtitlan/geo'
import { HOUSE_NOTES } from '@/lib/tenochtitlan/house-notes'
import type { Building } from '@/lib/tenochtitlan/world'

import type { TenochtitlanScene, View } from './scene'
import * as s from './styles.css'

const CITY: View = { x: -120, z: -120, distance: 1250, heading: 62, pitch: 24 }
const STREET: View = { x: -330, z: 13, distance: 75, heading: 90, pitch: 7 }
const LAKE: View = { x: 600, z: 900, distance: 7200, heading: 118, pitch: 11 }
const VIEWS: Record<string, View> = { city: CITY, street: STREET, lake: LAKE }

const PLACES = [
	...LANDMARKS,
	...ROUTE_LABELS.map((route) => {
		const [x, z] = project(route.at)
		return { ...route, x, z, w: 260, d: 260, h: 6, major: true }
	}),
]
type Place = (typeof PLACES)[number]

function viewOf(place: Place): View {
	return {
		x: place.x,
		z: place.z,
		distance: Math.max(130, Math.max(place.w, place.d) * 2.6),
		// Most temples face west, so arrive from the south-west.
		heading: place.id === 'ehecatl' ? -50 : 52,
		pitch: 27,
	}
}

const LABELS = [
	...PLACES.map(({ id, x, z, h, major }) => ({ id, x, y: h + 8, z, major })),
	...TOWNS.map(({ id, at }) => {
		const [x, z] = project(at)
		return { id: `town-${id}`, x, y: 45, z, major: true }
	}),
].toSorted((a, b) => Number(b.major ?? false) - Number(a.major ?? false))

const START_HOUR = 15.6

export default function Preview({
	locale,
	onPlay,
}: {
	locale: Locale
	onPlay: () => void
}) {
	const copy = TENOCHTITLAN_COPY[locale]
	const canvas = useRef<HTMLCanvasElement>(null)
	const labels = useRef(new Map<string, HTMLElement>())
	const scene = useRef<TenochtitlanScene>(undefined)
	const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
	const [hour, setHour] = useState(START_HOUR)
	const [place, setPlace] = useState<Place>()
	const [building, setBuilding] = useState<Building>()

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller
		void (async () => {
			try {
				const [{ createScene }, { buildCity }] = await Promise.all([
					import('./scene'),
					import('@/lib/tenochtitlan/city'),
				])
				if (signal.aborted || !canvas.current) return
				const created = await createScene(canvas.current, buildCity(), {
					hour: START_HOUR,
					view: CITY,
					still: matchMedia('(prefers-reduced-motion: reduce)').matches,
					labels: LABELS.flatMap((label) => {
						const element = labels.current.get(label.id)
						return element
							? [{ ...label, major: label.major ?? false, element }]
							: []
					}),
					onPick({ building: picked }) {
						scene.current?.select(picked)
						setBuilding(picked)
						setPlace(PLACES.find((item) => item.id === picked?.landmark))
					},
					signal,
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

	const open = (next: Place) => {
		setPlace(next)
		setBuilding(undefined)
		scene.current?.select(undefined)
		scene.current?.flyTo(viewOf(next))
	}
	const show = (view: View) => {
		close()
		scene.current?.flyTo(view)
	}
	const close = () => {
		setPlace(undefined)
		setBuilding(undefined)
		scene.current?.select(undefined)
	}

	const clock = `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`

	return (
		<section className={s.frame} aria-label={copy.canvas}>
			{/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the keyboard moves the camera */}
			<canvas ref={canvas} className={s.canvas} tabIndex={0} title={copy.help}>
				{copy.canvas}
			</canvas>

			<div className={s.labels} hidden={status !== 'ready'}>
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

			{status === 'ready' ? (
				<div className={s.controls}>
					<button type="button" className={s.play} onClick={onPlay}>
						{GAME_COPY[locale].play}
					</button>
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
							min={6.5}
							max={17.6}
							step={0.1}
							value={hour}
							onChange={(event) => {
								const next = event.currentTarget.valueAsNumber
								setHour(next)
								scene.current?.setHour(next)
							}}
						/>
					</label>
					<p className={s.help}>{copy.help}</p>
				</div>
			) : (
				<output className={s.status}>
					{status === 'loading' ? copy.loading : copy.error}
				</output>
			)}

			{place || building ? (
				<aside className={s.panel}>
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
							<h2>{place.name[locale]}</h2>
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
					{!place && building && building.kind !== 'landmark' ? (
						<>
							<h2>{copy.kinds[building.kind]}</h2>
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
