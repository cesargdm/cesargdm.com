import { LANDMARKS } from '@city/data'
import { HOUSE_NOTES } from '@city/house-notes'
import type { Portrait } from '@city/life'
import type { Locale } from '@city/locale'
import { PLACES, viewOf } from '@city/places'
import type { Building } from '@city/world'
import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { Send } from './city/CityView'
import type { Report } from './city/protocol'
import { GAME_COPY } from './game/copy'
import { CLANS, DIFFICULTIES } from './game/rules'
import type { Clan, Difficulty } from './game/rules'
import { newState, YEAR } from './game/sim'
import type { State } from './game/sim'
import { playAt, score } from './sound'
import { readSave } from './store'
import { APP_COPY } from './ui/copy'
import { Button, COLOR, Row, Say, Round } from './ui/kit'
import { PersonNotes } from './ui/PersonNotes'
import { fill, kindName } from './ui/words'

export type CityLink = {
	locale: Locale
	send: Send
	listen: RefObject<((report: Report) => void) | null>
}

/** What a tap on the city found. */
type Sight =
	| { title: string; about: string }
	| { title: string; person: Portrait }

export default function Start({
	locale,
	send,
	listen,
	ready,
	onStart,
}: CityLink & { ready: boolean; onStart: (state: State) => void }) {
	const copy = GAME_COPY[locale]
	const insets = useSafeAreaInsets()
	const [saved, setSaved] = useState<State>()
	const [status, setStatus] = useState<'loading' | 'shown' | 'failed'>(
		'loading',
	)
	const [founding, setFounding] = useState(false)
	const [sight, setSight] = useState<Sight>()
	const [clan, setClan] = useState<Clan>(CLANS[0])
	const [difficulty, setDifficulty] = useState<Difficulty>('even')

	useEffect(() => {
		score('title')
		void readSave().then(setSaved)
	}, [])
	useEffect(() => {
		listen.current = (report) => {
			if (report.type === 'shown') setStatus('shown')
			if (report.type === 'failed') setStatus('failed')
			if (report.type === 'place') {
				const place = PLACES.find((item) => item.id === report.id)
				if (!place) return
				setSight({
					title: place.name[locale],
					about: place.description[locale],
				})
				send({ type: 'follow', id: null })
				send({ type: 'fly', view: viewOf(place) })
			}
			if (report.type === 'pick') {
				const { person } = report
				if (report.building && !person) playAt(report.building)
				const next = person
					? { title: person.name, person }
					: report.building && sightOf(report.building, locale)
				setSight(next)
				send({ type: 'follow', id: person?.id ?? null })
				send({
					type: 'select',
					id: next && !person ? report.building!.id : null,
				})
			}
			if (report.type === 'person') {
				const { person } = report
				setSight((now) =>
					now && 'person' in now && now.person.id === person.id
						? { title: person.name, person }
						: now,
				)
			}
		}
		if (ready) send({ type: 'show', locale })
		return () => {
			listen.current = null
		}
	}, [ready])

	const edge = {
		left: Math.max(insets.left, 16),
		right: Math.max(insets.right, 16),
		bottom: Math.max(insets.bottom, 14),
	}
	return (
		<View style={StyleSheet.absoluteFill} pointerEvents="box-none">
			<View
				style={[s.menu, { left: edge.left, bottom: edge.bottom, top: 14 }]}
				pointerEvents="box-none"
			>
				<View style={s.panel}>
					<ScrollView contentContainerStyle={s.body}>
						{founding ? (
							<>
								<Row style={s.between}>
									<Say as="title">{copy.newGame}</Say>
									<Round
										icon="close"
										label={copy.ui.cancel}
										onPress={() => {
											setFounding(false)
										}}
									/>
								</Row>
								<Say as="strong" color={COLOR.gold}>
									{copy.clan}
								</Say>
								{CLANS.map((id) => (
									<Pressable
										key={id}
										accessibilityRole="radio"
										accessibilityLabel={copy.clans[id].name}
										accessibilityState={{ checked: clan === id }}
										onPress={() => {
											setClan(id)
										}}
										style={[s.clan, clan === id && s.clanOn]}
									>
										<Say as="strong">{copy.clans[id].name}</Say>
										<Say as="small" color={COLOR.faint}>
											{copy.clans[id].gift}
										</Say>
									</Pressable>
								))}
								<Say as="strong" color={COLOR.gold}>
									{copy.difficulty}
								</Say>
								<Row>
									{(Object.keys(DIFFICULTIES) as Difficulty[]).map((id) => (
										<Button
											key={id}
											label={copy.difficulties[id]}
											on={difficulty === id}
											style={s.grow}
											onPress={() => {
												setDifficulty(id)
											}}
										/>
									))}
								</Row>
								{saved ? <Say color={COLOR.red}>{copy.replaces}</Say> : null}
								<Button
									main
									label={copy.start}
									disabled={!ready}
									onPress={() => {
										onStart(
											newState(
												Math.floor(Math.random() * 2 ** 31),
												clan,
												difficulty,
											),
										)
									}}
								/>
							</>
						) : (
							<>
								<Say as="title" style={s.name}>
									Tenochtitlan
								</Say>
								<Say color={COLOR.faint}>{APP_COPY[locale].by}</Say>
								{saved ? (
									<Button
										main
										label={copy.continue}
										disabled={!ready}
										onPress={() => {
											onStart(saved)
										}}
									>
										<Say as="small" color={COLOR.ink}>
											{fill('{year}', {
												year: 1325 + Math.floor(saved.day / YEAR),
											})}
										</Say>
									</Button>
								) : null}
								<Button
									main={!saved}
									label={copy.newGame}
									onPress={() => {
										setFounding(true)
									}}
								/>
								<Pressable
									accessibilityRole="link"
									style={s.link}
									onPress={() => {
										void Linking.openURL(
											`https://cesargdm.com/${locale}/projects/tenochtitlan/privacy`,
										)
									}}
								>
									<Say as="small" color={COLOR.faint}>
										{APP_COPY[locale].privacy}
									</Say>
								</Pressable>
							</>
						)}
					</ScrollView>
				</View>
			</View>
			{sight ? (
				<View style={[s.sight, { right: edge.right, bottom: edge.bottom }]}>
					<ScrollView contentContainerStyle={s.sightBody}>
						<Row style={s.between}>
							<Say as="strong" color={COLOR.gold} style={s.grow}>
								{sight.title}
							</Say>
							<Round
								icon="close"
								label={copy.ui.close}
								onPress={() => {
									setSight(undefined)
									send({ type: 'follow', id: null })
									send({ type: 'select', id: null })
								}}
							/>
						</Row>
						{'person' in sight ? (
							<PersonNotes person={sight.person} locale={locale} />
						) : (
							<Say>{sight.about}</Say>
						)}
					</ScrollView>
				</View>
			) : null}
			{status === 'shown' ? null : (
				<View
					style={[s.note, { right: edge.right, bottom: edge.bottom }]}
					pointerEvents="none"
				>
					<Say color={COLOR.faint}>
						{status === 'failed' ? copy.failed : APP_COPY[locale].loading}
					</Say>
				</View>
			)}
		</View>
	)
}

function sightOf(building: Building, locale: Locale): Sight | undefined {
	const mark = LANDMARKS.find((item) => item.id === building.landmark)
	if (mark) return { title: mark.name[locale], about: mark.description[locale] }
	if (building.kind === 'landmark') return undefined
	return {
		title: kindName(building.kind, locale),
		about: HOUSE_NOTES[building.kind][locale],
	}
}

const s = StyleSheet.create({
	menu: { position: 'absolute', width: 320, justifyContent: 'flex-end' },
	panel: {
		maxHeight: '100%',
		borderRadius: 24,
		borderCurve: 'continuous',
		backgroundColor: COLOR.ink,
		overflow: 'hidden',
	},
	body: { padding: 18, gap: 10 },
	name: { fontSize: 30, letterSpacing: -0.3 },
	between: { justifyContent: 'space-between' },
	grow: { flex: 1, paddingHorizontal: 6 },
	clan: {
		minHeight: 48,
		justifyContent: 'center',
		paddingHorizontal: 12,
		paddingVertical: 6,
		gap: 2,
		borderRadius: 12,
		borderWidth: 1.5,
		borderColor: 'transparent',
		backgroundColor: COLOR.raised,
	},
	link: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
	clanOn: { borderColor: COLOR.gold },
	sight: {
		position: 'absolute',
		width: 320,
		maxHeight: 190,
		borderRadius: 20,
		borderCurve: 'continuous',
		backgroundColor: COLOR.glass,
		overflow: 'hidden',
	},
	sightBody: { padding: 14, gap: 6 },
	note: {
		position: 'absolute',
		paddingHorizontal: 14,
		paddingVertical: 10,
		borderRadius: 20,
		backgroundColor: COLOR.glass,
	},
})
