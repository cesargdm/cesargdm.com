import { TENOCHTITLAN_COPY } from '@city/copy'
import { LANDMARKS } from '@city/data'
import { DRIVES } from '@city/life'
import type { Portrait } from '@city/life'
import { doingNow, LIFE_COPY, tradeOf } from '@city/life-copy'
import type { Locale } from '@city/locale'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { GAME_COPY } from '../game/copy'
import { DEED_IDS, deedRule, rule, WANTS } from '../game/rules'
import type { Need } from '../game/rules'

import { APP_COPY } from './copy'
import { Bar, Button, COLOR, Cost, Heading, Line, Row, Say } from './kit'
import type { Desk } from './kit'
import { fill } from './words'

type Props = { person: Portrait; locale: Locale }

function Who({ person, locale }: Props) {
	const copy = LIFE_COPY[locale]
	const [count, sign] = person.sign
	return (
		<>
			<Say color={COLOR.faint}>
				{tradeOf(locale, person)}, {copy.years(person.age)}.{' '}
				{copy.sign(count, copy.signs[sign]!)}.
			</Say>
			<Say>
				{doingNow(locale, person)}. {copy.reasons[person.reason]}.
			</Say>
		</>
	)
}

function Drives({ person, locale }: Props) {
	const { wellbeing } = LIFE_COPY[locale]
	return (
		<View style={s.grid}>
			{DRIVES.map((drive) => (
				<View key={drive} style={s.drive}>
					<Say as="small" color={COLOR.faint}>
						{wellbeing[drive]}
					</Say>
					<Bar value={1 - person.drives[drive]} label={wellbeing[drive]} />
				</View>
			))}
		</View>
	)
}

/** Who someone is, what they are about and how they fare. */
export const PersonNotes = (props: Props) => (
	<>
		<Who {...props} />
		<Drives {...props} />
	</>
)

function placeName({ post }: Portrait, locale: Locale) {
	const mark = LANDMARKS.find(({ id }) => id === post?.landmark)
	if (mark) return mark.name[locale]
	return post && post.kind !== 'landmark'
		? TENOCHTITLAN_COPY[locale].kinds[post.kind]
		: undefined
}

/** A citizen of the game: their home, their family and what the city can do for them. */
export function Profile({
	person,
	onFollow,
	...desk
}: Desk & { person: Portrait; onFollow: (id: string) => void }) {
	const { game, locale, act, flyTo } = desk
	const copy = GAME_COPY[locale]
	const app = APP_COPY[locale]
	const { kin } = LIFE_COPY[locale]
	const { districts, imagined } = TENOCHTITLAN_COPY[locale]
	const [details, setDetails] = useState(false)
	// People carry the world's number of their home before the dash.
	const home = game.byWorld(Number.parseInt(person.id, 10))
	const dwelling = home && rule(home.kind).home
	const lacks =
		home && dwelling
			? (Object.keys(WANTS[dwelling.class].needs) as Need[])
					.filter((need) => game.expects(need))
					.map((need) => ({ need, met: game.meets(home, need) }))
					.filter(({ met }) => met < 0.34)
					.toSorted((a, b) => a.met - b.met)
					.slice(0, 2)
			: []
	const work = placeName(person, locale)
	const learns = person.trade === 'pupil' || person.trade === 'novice'
	return (
		<>
			<Say as="title">{person.name}</Say>
			<Who person={person} locale={locale} />
			{home && dwelling ? (
				<>
					<Say color={COLOR.faint}>
						{app.families[dwelling.class]}, {districts[person.district]} ·
						calpulli {copy.clans[game.state.clan].name}
					</Say>
					<Line name={`${app.home}: ${copy.ui.mood} ${Math.round(home.mood)}`}>
						<Bar value={home.mood / 100} label={copy.ui.mood} />
					</Line>
					<Line name={copy.ui.residents}>
						{`${Math.round(home.people)}/${dwelling.people}`}
					</Line>
					{home.sick ? (
						<Say color={COLOR.red}>{copy.ailments[home.sick.id].name}</Say>
					) : null}
					{lacks.length ? (
						<Say color={COLOR.red}>
							{app.lacks}:{' '}
							{lacks.map(({ need }) => copy.needs[need]).join(', ')}
						</Say>
					) : null}
					{home.people < 1 ? null : (
						<View style={s.grid}>
							{DEED_IDS.filter(
								(id) =>
									(id !== 'heal' || home.sick) &&
									(id !== 'offer' || person.age >= 15),
							).map((id) => {
								const refusal = game.checkDeed(home, id)
								return (
									<Button
										key={id}
										label={app.deeds[id]}
										disabled={Boolean(refusal)}
										style={[s.deed, refusal && s.off]}
										onPress={() => {
											act(() => game.doDeed(home, id))
										}}
									>
										{refusal && refusal !== 'cost' ? (
											<Say as="small">
												{refusal === 'wait'
													? fill(copy.ui.days, { n: game.deedWait(home, id) })
													: copy.refusals[refusal]}
											</Say>
										) : (
											<Cost
												cost={deedRule(id).cost(home.people)}
												game={game}
												locale={locale}
											/>
										)}
									</Button>
								)
							})}
							<Button
								label={app.seeHome}
								style={s.deed}
								onPress={() => {
									flyTo([home.x, home.z])
								}}
							/>
						</View>
					)}
				</>
			) : null}
			{work ? <Line name={learns ? app.school : app.work}>{work}</Line> : null}
			{person.family.length ? (
				<>
					<Heading>{app.household}</Heading>
					<Row style={s.grid}>
						{person.family.map(({ id, name, woman, age, kin: tie }) => (
							<Button
								key={id}
								label={`${kin[tie][woman ? 1 : 0]}: ${name}, ${age}`}
								onPress={() => {
									onFollow(id)
								}}
							/>
						))}
					</Row>
				</>
			) : null}
			<Button
				label={app.info}
				on={details}
				onPress={() => {
					setDetails(!details)
				}}
			/>
			{details ? (
				<>
					<Drives person={person} locale={locale} />
					<Say as="small" color={COLOR.faint}>
						{imagined}
					</Say>
				</>
			) : null}
		</>
	)
}

const s = StyleSheet.create({
	grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	drive: { width: '47%', gap: 4 },
	deed: {
		width: '48%',
		minHeight: 52,
		paddingVertical: 6,
		flexDirection: 'column',
		gap: 2,
	},
	off: { opacity: 0.6 },
})
