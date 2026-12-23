import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native'

import { GAME_COPY } from '../game/copy'
import type { Use } from '../game/land'
import {
	buildDays,
	GAME_BUILDINGS,
	OPENS,
	rule,
	WORK_IDS,
	workRule,
} from '../game/rules'
import type { GameBuilding, Work } from '../game/rules'
import type { Lesson } from '../game/tutorial'

import type { IconId } from './icons'
import { Bar, Button, COLOR, Card, Cost, Goods, Round, Say, Tabs } from './kit'
import type { Desk } from './kit'
import { fill, kindName, opening, workName } from './words'

export type Tool =
	| { type: 'build'; kind: GameBuilding }
	| { type: 'claim'; use: Use }
export type BuildTab = Extract<
	IconId,
	'homes' | 'food' | 'crafts' | 'life' | 'beauty' | 'war' | 'land' | 'works'
>
const TABS: BuildTab[] = [
	'homes',
	'food',
	'crafts',
	'life',
	'beauty',
	'war',
	'land',
	'works',
]

type Props = Desk & {
	hold: (tool: Tool) => void
	lesson: Lesson | undefined
}

/** What the tutorial asks for comes first, where it can be seen. */
const asked = <T extends string>(
	ids: readonly T[],
	lesson: Lesson | undefined,
) =>
	ids.toSorted((a, b) => Number(b === lesson?.aim) - Number(a === lesson?.aim))

export default function BuildSheet({
	tab,
	onTab,
	onClose,
	...props
}: Props & {
	tab: BuildTab
	onTab: (tab: BuildTab) => void
	onClose: () => void
}) {
	const copy = GAME_COPY[props.locale]
	return (
		<>
			<Tabs
				tabs={TABS.map((id) => ({ id, icon: id, label: copy.menus[id] }))}
				at={tab}
				hint={TABS.find((id) => id === props.lesson?.menu)}
				onChange={onTab}
			>
				<Round icon="close" label={copy.ui.close} onPress={onClose} />
			</Tabs>
			<ScrollView
				key={tab}
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerStyle={s.cards}
			>
				{tab === 'land' ? (
					<Uses {...props} />
				) : tab === 'works' ? (
					<Works {...props} />
				) : (
					asked(
						GAME_BUILDINGS.filter((kind) => rule(kind).menu === tab),
						props.lesson,
					).map((kind) => <Building key={kind} {...props} kind={kind} />)
				)}
			</ScrollView>
		</>
	)
}

const WIDTH = 152

/** Pictures of the models, in rows of six and in the order of the rules. */
export function Preview({
	kind,
	width,
}: {
	kind: GameBuilding
	width: number
}) {
	const at = GAME_BUILDINGS.indexOf(kind)
	return (
		<View style={{ width, height: width / 2, overflow: 'hidden' }}>
			<Image
				source={require('../../assets/buildings.webp')}
				style={{
					width: width * 6,
					height: (width / 2) * 5,
					marginLeft: -width * (at % 6),
					marginTop: (-width / 2) * Math.floor(at / 6),
				}}
			/>
		</View>
	)
}

function Building({
	kind,
	game,
	locale,
	hold,
	lesson,
}: Props & { kind: GameBuilding }) {
	const copy = GAME_COPY[locale]
	const chapter = OPENS[kind] ?? 0
	const closed = chapter > game.state.chapter
	const { cost, home, makes, serves, charm, trains, stores, routes } =
		rule(kind)
	const name = kindName(kind, locale)
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={name}
			accessibilityState={{ disabled: closed }}
			disabled={closed}
			onPress={() => {
				hold({ type: 'build', kind })
			}}
			style={({ pressed }) => [
				s.card,
				kind === lesson?.aim && s.asked,
				closed && s.closed,
				pressed && s.pressed,
			]}
		>
			<Preview kind={kind} width={WIDTH} />
			<View style={s.text}>
				<Say as="strong" lines={2}>
					{name}
				</Say>
				{closed ? (
					<Say as="small" color={COLOR.faint}>
						{opening(chapter, locale)}
					</Say>
				) : (
					<>
						<Cost cost={cost} game={game} locale={locale} />
						<Say as="small" color={COLOR.faint}>
							{fill(copy.ui.days, { n: buildDays(kind) })}
						</Say>
					</>
				)}
				{makes ? (
					<View style={s.makes}>
						<Say as="small" color={COLOR.faint}>
							{copy.ui.makes}
						</Say>
						<Goods goods={makes.out} locale={locale} />
					</View>
				) : (
					<Say as="small" color={COLOR.faint} lines={1}>
						{home
							? `${home.people} · ${copy.classes[home.class]}`
							: serves
								? copy.needs[serves.need]
								: trains
									? `${copy.ui.squadRoom} +${trains}`
									: stores
										? `${copy.ui.stores} +${stores}`
										: routes
											? `${copy.ui.routes} +${routes}`
											: charm
												? `${copy.ui.mood} +${charm.gain}`
												: ''}
					</Say>
				)}
			</View>
		</Pressable>
	)
}

const Uses = ({ game, locale, hold, lesson }: Props) =>
	(['lots', 'fields'] as const).map((use) => {
		const { name, about } = GAME_COPY[locale].uses[use]
		return (
			<Pressable
				key={use}
				accessibilityRole="button"
				accessibilityLabel={name}
				onPress={() => {
					hold({ type: 'claim', use })
				}}
				style={({ pressed }) => pressed && s.pressed}
			>
				<Card style={[s.wide, use === lesson?.aim && s.asked]}>
					<Say as="strong">{name}</Say>
					<Cost cost={game.claimCost} game={game} locale={locale} />
					<Say color={COLOR.faint}>{about}</Say>
				</Card>
			</Pressable>
		)
	})

function Works({ game, locale, act, flyTo, lesson }: Props) {
	const copy = GAME_COPY[locale]
	const { works, chapter } = game.state
	const rank = (id: Work) => {
		const refusal = game.checkWork(id)
		if (refusal === 'wait') return 0
		if (refusal === 'done') return 3
		return refusal && refusal !== 'cost' ? 2 : 1
	}
	return asked(
		WORK_IDS.filter((id) => workRule(id).chapter <= chapter + 1).sort(
			(a, b) => rank(a) - rank(b),
		),
		lesson,
	).map((id) => {
		const { stages = 1, serves, prestige, chapter: from } = workRule(id)
		const { stage = 0, progress } = works[id] ?? {}
		const refusal = game.checkWork(id)
		const at = [...game.plan.world.buildings.values()].find(
			(b) => b.landmark === id,
		)
		return (
			<Card key={id} style={[s.wide, id === lesson?.aim && s.asked]}>
				<Say as="strong" lines={1}>
					{workName(id, locale)}
					{stages > 1
						? ` · ${fill(copy.ui.stage, { n: stage, x: stages })}`
						: ''}
				</Say>
				{progress === undefined ? null : (
					<Bar value={progress} label={copy.ui.underway} />
				)}
				{refusal === 'done' ? (
					<Say color={COLOR.jade}>{copy.ui.done}</Say>
				) : (
					<>
						<Cost cost={game.workCost(id)} game={game} locale={locale} />
						<Say as="small" color={COLOR.faint} lines={1}>
							{fill(copy.ui.days, { n: game.daysLeft(id) })} ·{' '}
							{copy.ui.prestige} +{prestige}
							{serves ? ` · ${copy.needs[serves.need]}` : ''}
						</Say>
					</>
				)}
				{refusal && refusal !== 'cost' && refusal !== 'done' ? (
					<Say as="small" color={COLOR.gold}>
						{refusal === 'chapter' && from > chapter
							? opening(from, locale)
							: copy.refusals[refusal]}
					</Say>
				) : null}
				<View style={s.actions}>
					{!refusal || refusal === 'cost' ? (
						<Button
							main
							label={copy.ui.begin}
							disabled={refusal === 'cost'}
							onPress={() => {
								act(() => game.startWork(id))
							}}
						/>
					) : null}
					{at ? (
						<Button
							label={copy.ui.show}
							onPress={() => {
								flyTo([at.x, at.z], 260)
							}}
						/>
					) : null}
				</View>
			</Card>
		)
	})
}

const s = StyleSheet.create({
	cards: { gap: 8, paddingVertical: 8 },
	card: {
		width: WIDTH,
		borderRadius: 14,
		borderCurve: 'continuous',
		overflow: 'hidden',
		backgroundColor: COLOR.raised,
	},
	asked: { borderWidth: 2, borderColor: COLOR.gold },
	closed: { opacity: 0.45 },
	pressed: { opacity: 0.7 },
	text: { padding: 8, gap: 4 },
	makes: { flexDirection: 'row', gap: 6 },
	wide: { width: 270, minHeight: 148 },
	actions: { flexDirection: 'row', gap: 8, marginTop: 'auto' },
})
