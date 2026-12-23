import type { LatLon } from '@city/geo'
import { ORIGIN } from '@city/geo'
import { LAKE_SHORE } from '@city/lakes'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Polygon, Rect } from 'react-native-svg'

import { GAME_COPY } from '../game/copy'
import { provinceRule } from '../game/provinces'
import type { Province } from '../game/provinces'

import { Button, COLOR, Row, Say } from './kit'
import type { Desk } from './kit'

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
	'tepeacac',
	'tuluca',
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

const DOT = {
	free: COLOR.faint,
	held: COLOR.jade,
	ally: COLOR.gold,
	rebel: '#e2503a',
	flower: '#e58cb2',
} as const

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
	const towns = shown.filter((id) => {
		const { at } = provinceRule(id)
		return inside(view, at) && (view === 'valley' || !inside('valley', at))
	})
	return (
		<View style={s.frame}>
			<Row>
				{(['valley', 'empire'] as const).map((id) => (
					<Button
						key={id}
						label={ui[id]}
						on={view === id}
						onPress={() => {
							setView(id)
						}}
					/>
				))}
			</Row>
			<View style={s.map}>
				<Svg
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					width="100%"
					height="100%"
				>
					{view === 'valley' ? (
						<Polygon points={outline(view, LAKE_SHORE)} fill={WATER} />
					) : (
						<>
							<Polygon points={outline(view, GULF)} fill={WATER} />
							<Polygon points={outline(view, PACIFIC)} fill={WATER} />
							<Rect
								x={left}
								y={top}
								width={right - left}
								height={bottom - top}
								fill="none"
								stroke={COLOR.gold}
								strokeWidth={0.4}
							/>
						</>
					)}
				</Svg>
				<View style={[s.home, { left: `${homeX}%`, top: `${homeY}%` }]} />
				{towns.map((id) => {
					const { at, name, flower, chapter: from } = provinceRule(id)
					const { status, burden } = provinces[id]
					const [x, y] = placed(view, at)
					const leftward = LEFTWARD.has(id)
					return (
						<Pressable
							key={id}
							accessibilityRole="button"
							accessibilityLabel={name}
							accessibilityState={{ selected: chosen === id }}
							hitSlop={4}
							onPress={() => {
								choose(id)
							}}
							style={[
								s.town,
								{ top: `${y}%` },
								leftward
									? { right: `${100 - x}%`, flexDirection: 'row-reverse' }
									: { left: `${x}%` },
								from > chapter && s.closed,
							]}
						>
							<View
								style={[
									s.dot,
									{
										backgroundColor:
											DOT[
												flower
													? 'flower'
													: status === 'held' && burden === 'ally'
														? 'ally'
														: status
											],
									},
								]}
							/>
							<Say as="small" color={chosen === id ? COLOR.gold : COLOR.paper}>
								{name}
							</Say>
						</Pressable>
					)
				})}
			</View>
			{towns.length ? null : <Say color={COLOR.faint}>{ui.inValley}</Say>}
		</View>
	)
}

const WATER = '#2f5561'
const s = StyleSheet.create({
	frame: { gap: 8 },
	map: {
		aspectRatio: 1.25,
		borderRadius: 14,
		borderCurve: 'continuous',
		overflow: 'hidden',
		backgroundColor: '#4a4430',
	},
	home: {
		position: 'absolute',
		width: 12,
		height: 12,
		margin: -6,
		borderRadius: 3,
		borderWidth: 2,
		borderColor: COLOR.ink,
		backgroundColor: COLOR.gold,
	},
	town: {
		position: 'absolute',
		height: 26,
		marginTop: -13,
		marginHorizontal: -6,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 4,
	},
	closed: { opacity: 0.6 },
	dot: { width: 11, height: 11, borderRadius: 6 },
})
