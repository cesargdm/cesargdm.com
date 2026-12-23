import { StyleSheet, View } from 'react-native'

import { GAME_COPY } from '../game/copy'
import { FEAST_IDS, feastRule } from '../game/gods'
import { MONTH, YEAR } from '../game/sim'

import { Bar, Button, Card, COLOR, Cost, Heading, Row, Say } from './kit'
import type { Desk } from './kit'
import { fill } from './words'

export default function GodsPanel({ game, locale, act }: Desk) {
	const copy = GAME_COPY[locale]
	const { gods, feasts, wish, captives, day } = game.state
	const wait = (veintena: number) =>
		(veintena * MONTH - game.dayOfYear + YEAR) % YEAR
	return (
		<>
			{game.pantheon.map((god) => (
				<Card key={god}>
					<Row>
						<Say as="strong" style={s.grow}>
							{copy.gods[god].name}
						</Say>
						<View style={s.bar}>
							<Bar value={gods[god] / 100} label={copy.gods[god].name} />
						</View>
					</Row>
					<Say color={game.boon(god) > 1 ? COLOR.jade : COLOR.faint}>
						{copy.gods[god].about}
					</Say>
					{wish?.god === god ? (
						<>
							<Say color={COLOR.gold}>
								{fill(copy.ui.wish, {
									n: Math.max(1, Math.ceil(wish.until - day)),
								})}
							</Say>
							<Cost cost={wish.gift} game={game} locale={locale} />
							<Button
								main
								label={copy.ui.grant}
								disabled={!game.affords(wish.gift)}
								onPress={() => {
									act(() => game.grant())
								}}
							/>
						</>
					) : null}
					{god === 'huitzilopochtli' && captives ? (
						<Button
							label={`${copy.ui.offer} (${captives})`}
							onPress={() => {
								act(() => game.offer())
							}}
						/>
					) : null}
				</Card>
			))}

			<Heading>{copy.ui.feasts}</Heading>
			{FEAST_IDS.map((id) => {
				const kept = feasts.includes(id)
				const honoured = game.feastGods(id)
				return (
					<Row key={id}>
						<View style={s.grow}>
							<Say as="strong">{copy.feasts[id]}</Say>
							<Say as="small" color={COLOR.faint}>
								{[
									...honoured.map((god) => copy.gods[god].name),
									fill(copy.ui.days, { n: wait(feastRule(id).veintena) }),
								].join(' · ')}
							</Say>
							<Cost cost={game.feastCost(id)} game={game} locale={locale} />
						</View>
						<Button
							label={kept ? copy.ui.kept : copy.ui.keep}
							on={kept}
							onPress={() => {
								act(() => {
									game.keepFeast(id, !kept)
								})
							}}
						/>
					</Row>
				)
			})}
		</>
	)
}

const s = StyleSheet.create({
	grow: { flex: 1 },
	bar: { width: 130 },
})
