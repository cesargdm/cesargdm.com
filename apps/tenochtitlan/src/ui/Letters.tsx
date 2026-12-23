import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { GAME_COPY } from '../game/copy'
import { petitionRule, priceOf, spoils, TERMS } from '../game/council'
import type { Effect } from '../game/council'
import { provinceRule } from '../game/provinces'

import { Button, COLOR, Goods, Say, s as kit } from './kit'
import type { Desk } from './kit'
import { fill, signed } from './words'

type Props = Pick<Desk, 'game' | 'locale' | 'act'> & { onClose: () => void }

export function Letter({
	title,
	children,
}: {
	title: string
	children: ReactNode
}) {
	return (
		<View style={s.veil} accessibilityViewIsModal>
			<View style={s.letter}>
				<ScrollView contentContainerStyle={s.body}>
					<Say as="title">{title}</Say>
					{children}
				</ScrollView>
			</View>
		</View>
	)
}

function Effects({
	effect,
	game,
	locale,
}: { effect: Effect } & Pick<Desk, 'game' | 'locale'>) {
	const { ui } = GAME_COPY[locale]
	const { goods, raid, takes, people = 0 } = effect
	const moved = Math.round(game.moved(people))
	const counts = (
		[
			['people', ui.people],
			['favour', ui.favour],
			['prestige', ui.prestige],
			['unrest', ui.unrest],
			['loyalty', ui.loyaltyOf],
		] as const
	).filter(([key]) => effect[key])
	if (!Object.keys(effect).length)
		return <Say color={COLOR.faint}>{ui.nothing}</Say>
	return (
		<View style={s.effects}>
			{goods ? (
				<Goods
					sign
					goods={goods}
					locale={locale}
					short={(id, count) => game.state.stocks[id] + count < 0}
				/>
			) : null}
			{counts.map(([key, name]) => (
				<Say key={key} as="small">
					{name} {signed(key === 'people' ? moved : effect[key]!)}
				</Say>
			))}
			{people > moved ? (
				<Say as="small" color={COLOR.gold}>
					{fill(ui.homeless, { n: people - moved })}
				</Say>
			) : null}
			{takes ? (
				<Say as="small" color={COLOR.jade}>
					{fill(ui.joins, { x: provinceRule(takes).name })}
				</Say>
			) : null}
			{raid ? (
				<Say as="small" color={COLOR.red}>
					{ui.raidOf}
				</Say>
			) : null}
		</View>
	)
}

function Answer({
	label,
	disabled = false,
	onPress,
	children,
}: {
	label: string
	disabled?: boolean
	onPress: () => void
	children: ReactNode
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				kit.card,
				s.answer,
				disabled && kit.off,
				pressed && kit.pressed,
			]}
		>
			<Say as="strong">{label}</Say>
			{children}
		</Pressable>
	)
}

export function PetitionLetter({ game, locale, act, onClose }: Props) {
	const copy = GAME_COPY[locale]
	const { petition } = game.state
	if (!petition) return null
	const { title, story, choices } = copy.petitions[petition.id]
	return (
		<Letter title={title}>
			<Say>{story}</Say>
			<View style={s.answers}>
				{([0, 1] as const).map((choice) => {
					const effect = petitionRule(petition.id).choices[choice]
					return (
						<Answer
							key={choice}
							label={choices[choice]}
							disabled={!game.affords(priceOf(effect))}
							onPress={() => {
								act(() => game.answer(choice))
								onClose()
							}}
						>
							<Effects effect={effect} game={game} locale={locale} />
						</Answer>
					)
				})}
			</View>
			<Button label={copy.ui.later} onPress={onClose} />
		</Letter>
	)
}

export function TermsLetter({ game, locale, act, onClose }: Props) {
	const copy = GAME_COPY[locale]
	const id = game.state.verdicts?.[0]
	if (!id) return null
	return (
		<Letter title={fill(copy.ui.settle, { x: provinceRule(id).name })}>
			<View style={s.answers}>
				{TERMS.map((terms) => (
					<Answer
						key={terms}
						label={copy.terms[terms].name}
						onPress={() => {
							act(() => {
								game.impose(terms)
							})
							onClose()
						}}
					>
						<Say color={COLOR.faint}>{copy.terms[terms].about}</Say>
						{terms === 'sack' ? (
							<Goods sign goods={spoils(id).goods} locale={locale} />
						) : null}
					</Answer>
				))}
			</View>
			<Button label={copy.ui.later} onPress={onClose} />
		</Letter>
	)
}

export function StoryLetter({ game, locale, onClose }: Omit<Props, 'act'>) {
	const copy = GAME_COPY[locale]
	const { won, chapter } = game.state
	const { title, story } = copy.chapters[chapter]!
	return (
		<Letter title={won ? copy.ui.won : title}>
			<Say>{won ? copy.ui.wonStory : story}</Say>
			<Button main label={copy.continue} onPress={onClose} />
		</Letter>
	)
}

const s = StyleSheet.create({
	veil: {
		...StyleSheet.absoluteFill,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.45)',
	},
	letter: {
		width: 540,
		maxWidth: '86%',
		maxHeight: '90%',
		borderRadius: 24,
		borderCurve: 'continuous',
		borderWidth: 1,
		borderColor: COLOR.gold,
		backgroundColor: COLOR.ink,
		overflow: 'hidden',
	},
	body: { padding: 20, gap: 14 },
	answers: { flexDirection: 'row', gap: 10 },
	answer: { flex: 1 },
	effects: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 4 },
})
