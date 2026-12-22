import { useState } from 'react'

import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import { provinceRule } from '@/lib/tenochtitlan/game/provinces'
import type { Province } from '@/lib/tenochtitlan/game/provinces'
import type { LatLon } from '@/lib/tenochtitlan/geo'
import { ORIGIN } from '@/lib/tenochtitlan/geo'
import { LAKE_SHORE } from '@/lib/tenochtitlan/lakes'

import type { Desk } from './parts'
import * as s from './styles.css'

/** West, east, south and north edges, in degrees. */
const VIEWS = {
	valley: [-99.95, -98, 18.78, 20.1],
	empire: [-104, -91.6, 14.3, 22.4],
} as const
type MapView = keyof typeof VIEWS

/** Coasts, drawn by hand at the scale of the whole empire. */
const GULF: LatLon[] = [
	[22.4, -97.86],
	[21.9, -97.65],
	[21.2, -97.35],
	[20.5, -96.98],
	[19.8, -96.45],
	[19.2, -96.13],
	[18.75, -95.75],
	[18.7, -95.1],
	[18.15, -94.45],
	[18.35, -93.4],
	[18.65, -92.5],
	[18.65, -91.6],
	[22.4, -91.6],
]
const PACIFIC: LatLon[] = [
	[18.9, -104],
	[18.3, -103.5],
	[17.95, -102.2],
	[17.55, -101.45],
	[16.85, -99.9],
	[16.3, -98.6],
	[15.95, -97.2],
	[15.7, -96.5],
	[16.15, -95.2],
	[16.2, -94.6],
	[15.95, -93.85],
	[15.3, -93],
	[14.55, -92.25],
	[14.3, -91.95],
	[14.3, -104],
]
/** Names that would run into a neighbour's on the right. */
const LEFTWARD = new Set<Province>([
	'azcapotzalco',
	'coyoacan',
	'xochimilco',
	'quauhnahuac',
	'cihuatlan',
	'huexotzinco',
	'tepequacuilco',
	'tlaxcallan',
	'xoconochco',
	'cuetlaxtlan',
])

const placed = (view: MapView, [lat, lon]: LatLon) => {
	const [west, east, south, north] = VIEWS[view]
	return [
		((lon - west) / (east - west)) * 100,
		((north - lat) / (north - south)) * 100,
	] as const
}
const outline = (view: MapView, points: readonly LatLon[]) =>
	points.map((at) => placed(view, at).join(',')).join(' ')
const inside = (view: MapView, at: LatLon) =>
	placed(view, at).every((part) => part >= 0 && part <= 100)

export default function EmpireMap({
	game,
	locale,
	shown,
	chosen,
	choose,
}: Pick<Desk, 'game' | 'locale'> & {
	shown: Province[]
	chosen: Province | undefined
	choose: (id: Province) => void
}) {
	const { ui } = GAME_COPY[locale]
	const [view, setView] = useState<MapView>('valley')
	const { provinces, chapter } = game.state
	const [left, top] = placed('empire', [VIEWS.valley[3], VIEWS.valley[0]])
	const [right, bottom] = placed('empire', [VIEWS.valley[2], VIEWS.valley[1]])
	const [homeX, homeY] = placed(view, ORIGIN)
	return (
		<div>
			<div className={s.row}>
				{(['valley', 'empire'] as const).map((id) => (
					<button
						key={id}
						type="button"
						className={s.toggle}
						aria-pressed={view === id}
						onClick={() => {
							setView(id)
						}}
					>
						{ui[id]}
					</button>
				))}
			</div>
			<div className={s.map}>
				<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
					{view === 'valley' ? (
						<polygon points={outline(view, LAKE_SHORE)} />
					) : (
						<>
							<polygon points={outline(view, GULF)} />
							<polygon points={outline(view, PACIFIC)} />
							<rect
								x={left}
								y={top}
								width={right - left}
								height={bottom - top}
							/>
						</>
					)}
				</svg>
				<i className={s.home} style={{ left: `${homeX}%`, top: `${homeY}%` }} />
				{shown
					.filter(
						(id) =>
							inside(view, provinceRule(id).at) &&
							(view === 'valley' || !inside('valley', provinceRule(id).at)),
					)
					.map((id) => {
						const rule = provinceRule(id)
						const { status, burden } = provinces[id]
						const [x, y] = placed(view, rule.at)
						return (
							<button
								key={id}
								type="button"
								className={s.town}
								style={{ left: `${x}%`, top: `${y}%` }}
								aria-pressed={chosen === id}
								data-left={LEFTWARD.has(id) || undefined}
								data-status={
									rule.flower
										? 'flower'
										: rule.chapter > chapter
											? 'closed'
											: status === 'held' && burden === 'ally'
												? 'ally'
												: status
								}
								onClick={() => {
									choose(id)
								}}
							>
								{rule.name}
							</button>
						)
					})}
			</div>
		</div>
	)
}
