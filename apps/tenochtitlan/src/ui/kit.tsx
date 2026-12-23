import type { Locale } from '@city/locale'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, TextStyle, ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { GAME_COPY } from '../game/copy'
import { rule } from '../game/rules'
import type { Amounts, GameBuilding, Stock } from '../game/rules'
import type { Game, Refusal } from '../game/sim'

import { ICONS } from './icons'
import type { IconId } from './icons'
import { besideText, signed } from './words'

export const COLOR = {
	ink: '#1c1813',
	glass: 'rgba(28, 24, 19, 0.88)',
	raised: 'rgba(244, 234, 214, 0.09)',
	line: 'rgba(244, 234, 214, 0.16)',
	paper: '#f4ead6',
	faint: '#c5b99f',
	gold: '#e8b64c',
	red: '#ff8a70',
	jade: '#5fbf72',
} as const

/** What every part of the interface reads and calls. */
export type Desk = {
	game: Game
	locale: Locale
	/** Does something to the game, then redraws; tells why if it was refused. */
	act: (deed: () => Refusal | undefined | void) => void
	flyTo: (at: readonly [number, number], distance?: number) => void
}

export function Icon({
	id,
	size = 20,
	color = COLOR.paper,
}: {
	id: IconId
	size?: number
	color?: string
}) {
	return (
		<Svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<Path d={ICONS[id]} />
		</Svg>
	)
}

export function Say({
	as = 'body',
	color,
	style,
	lines,
	children,
}: {
	as?: 'title' | 'strong' | 'body' | 'small'
	color?: string
	style?: StyleProp<TextStyle>
	lines?: number
	children: ReactNode
}) {
	return (
		<Text
			numberOfLines={lines}
			maxFontSizeMultiplier={1.25}
			accessibilityRole={as === 'title' ? 'header' : undefined}
			style={[s[as], color ? { color } : null, style]}
		>
			{children}
		</Text>
	)
}

export function Button({
	label,
	children,
	onPress,
	disabled = false,
	main = false,
	on = false,
	style,
}: {
	/** Also what is read aloud. */
	label: string
	children?: ReactNode
	onPress: () => void
	disabled?: boolean
	main?: boolean
	on?: boolean
	style?: StyleProp<ViewStyle>
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled, selected: on }}
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				s.button,
				(main || on) && s.main,
				disabled && s.off,
				pressed && s.pressed,
				style,
			]}
		>
			<Say as="strong" color={main || on ? COLOR.ink : COLOR.paper}>
				{label}
			</Say>
			{children}
		</Pressable>
	)
}

export function Round({
	icon,
	label,
	text,
	onPress,
	size = 44,
	on = false,
	main = false,
	badge = false,
	hint = false,
	disabled = false,
}: {
	icon: IconId
	label: string
	/** Shown in place of the icon. */
	text?: string | undefined
	onPress: () => void
	size?: number
	on?: boolean
	main?: boolean
	badge?: boolean
	/** Ringed as the next thing to press in the tutorial. */
	hint?: boolean
	disabled?: boolean
}) {
	const color = on || main ? COLOR.ink : COLOR.paper
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ selected: on, disabled }}
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				s.round,
				{ width: size, height: size },
				(on || main) && s.main,
				hint && s.hint,
				disabled && s.off,
				pressed && s.pressed,
			]}
		>
			{text ? (
				<Say as="strong" color={color}>
					{text}
				</Say>
			) : (
				<Icon id={icon} size={size * 0.48} color={color} />
			)}
			{badge ? <View style={s.badge} /> : null}
		</Pressable>
	)
}

export function Tabs<T extends string>({
	tabs,
	at,
	onChange,
	compact = false,
	hint,
	children,
}: {
	tabs: readonly { id: T; label: string; icon: IconId }[]
	at: T
	onChange: (id: T) => void
	/** Names only the open tab. */
	compact?: boolean
	/** Ringed as the next one to press in the tutorial. */
	hint?: T | undefined
	/** Stands at the end, such as the button that closes. */
	children?: ReactNode
}) {
	const row = tabs.map(({ id, label, icon }) => (
		<Pressable
			key={id}
			accessibilityRole="tab"
			accessibilityLabel={label}
			accessibilityState={{ selected: id === at }}
			onPress={() => {
				onChange(id)
			}}
			style={[
				s.tab,
				id === at && s.tabOn,
				id === at && compact && s.shrink,
				id === hint && id !== at && s.hint,
			]}
		>
			<Icon id={icon} size={18} color={id === at ? COLOR.gold : COLOR.faint} />
			{compact && id !== at ? null : (
				<Say
					as="small"
					lines={1}
					style={compact && s.shrink}
					color={id === at ? COLOR.gold : COLOR.faint}
				>
					{label}
				</Say>
			)}
		</Pressable>
	))
	return (
		<View style={s.tabs}>
			{compact ? (
				<View style={[s.tabRow, s.fixed]} accessibilityRole="tablist">
					{row}
				</View>
			) : (
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={s.tabRow}
					accessibilityRole="tablist"
				>
					{row}
				</ScrollView>
			)}
			{children}
		</View>
	)
}

export const Card = ({
	children,
	style,
}: {
	children: ReactNode
	style?: StyleProp<ViewStyle>
}) => <View style={[s.card, style]}>{children}</View>

export const Row = ({
	children,
	style,
}: {
	children: ReactNode
	style?: StyleProp<ViewStyle>
}) => <View style={[s.row, style]}>{children}</View>

/** A name on the left and its value on the right. */
export const Line = ({
	name,
	children,
	color,
}: {
	name: ReactNode
	children: ReactNode
	color?: string | undefined
}) => (
	<View style={s.pair}>
		<View style={s.pairName}>
			{typeof name === 'string' ? <Say color={COLOR.faint}>{name}</Say> : name}
		</View>
		{typeof children === 'string' ? (
			<Say {...(color && { color })}>{children}</Say>
		) : (
			children
		)}
	</View>
)

export function Bar({ value, label }: { value: number; label: string }) {
	const share = Math.min(1, Math.max(0, value))
	return (
		<View
			accessible
			accessibilityRole="progressbar"
			accessibilityLabel={label}
			accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
			style={s.bar}
		>
			<View
				style={[
					s.barFill,
					{
						width: `${share * 100}%`,
						backgroundColor:
							share < 0.34 ? COLOR.red : share < 0.67 ? COLOR.gold : COLOR.jade,
					},
				]}
			/>
		</View>
	)
}

/** Goods and how many of each; those the city lacks in red. */
export function Goods({
	goods,
	locale,
	short,
	sign = false,
}: {
	goods: Amounts
	locale: Locale
	short?: (id: Stock, count: number) => boolean
	sign?: boolean
}) {
	return (
		<View style={s.goods}>
			{(Object.entries(goods) as [Stock, number][]).map(([id, count]) => {
				const color = short?.(id, count) ? COLOR.red : COLOR.paper
				const text = sign ? signed(count) : String(count)
				return (
					<View
						key={id}
						accessible
						accessibilityLabel={`${GAME_COPY[locale].stocks[id]} ${text}`}
						style={s.good}
					>
						<Icon id={id} size={15} color={color} />
						<Say as="small" color={color}>
							{text}
						</Say>
					</View>
				)
			})}
		</View>
	)
}

export const Cost = ({
	cost,
	game,
	locale,
}: { cost: Amounts } & Pick<Desk, 'game' | 'locale'>) => (
	<Goods
		goods={cost}
		locale={locale}
		short={(id, count) => game.state.stocks[id] < count}
	/>
)

export const Heading = ({ children }: { children: string }) => (
	<Say as="strong" color={COLOR.gold} style={s.heading}>
		{children}
	</Say>
)

/** The numbers behind one kind of building. */
export function Facts({
	game,
	kind,
	locale,
}: {
	game: Game
	kind: GameBuilding
	locale: Locale
}) {
	const copy = GAME_COPY[locale]
	const { home, jobs, makes, serves, stores, routes, trains, near, charm } =
		rule(kind)
	const rows: [string, ReactNode][] = []
	if (home)
		rows.push([copy.ui.room, `${home.people} · ${copy.classes[home.class]}`])
	if (jobs)
		rows.push([copy.ui.jobs, `${jobs.count} · ${copy.classes[jobs.class]}`])
	if (makes?.in)
		rows.push([copy.ui.uses, <Goods goods={makes.in} locale={locale} />])
	if (makes)
		rows.push([copy.ui.makes, <Goods goods={makes.out} locale={locale} />])
	if (serves)
		rows.push([
			copy.ui.serves,
			`${copy.needs[serves.need]} · ${Math.round(game.reach(kind)!)} m`,
		])
	if (stores) rows.push([copy.ui.stores, `+${stores}`])
	if (routes) rows.push([copy.ui.routes, `+${routes}`])
	if (trains) rows.push([copy.ui.squadRoom, `+${trains}`])
	if (near)
		rows.push([
			besideText(kind, locale),
			home ? `${copy.ui.mood} +${near.gain}` : `+${near.gain}%`,
		])
	if (charm) rows.push([copy.ui.charm, `+${charm.gain} · ${charm.radius} m`])
	return rows.map(([name, value]) => (
		<Line key={name} name={name}>
			{value}
		</Line>
	))
}

export const s = StyleSheet.create({
	heading: { marginTop: 8 },
	title: { color: COLOR.paper, fontSize: 19, fontWeight: '700' },
	strong: { color: COLOR.paper, fontSize: 14, fontWeight: '600' },
	body: { color: COLOR.paper, fontSize: 14, lineHeight: 19 },
	small: {
		color: COLOR.paper,
		fontSize: 12,
		fontWeight: '500',
		fontVariant: ['tabular-nums'],
	},
	button: {
		minHeight: 44,
		paddingHorizontal: 16,
		borderRadius: 22,
		borderCurve: 'continuous',
		backgroundColor: COLOR.raised,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 8,
	},
	main: { backgroundColor: COLOR.gold },
	hint: { borderWidth: 3, borderColor: COLOR.paper, borderRadius: 999 },
	off: { opacity: 0.4 },
	pressed: { opacity: 0.7 },
	round: {
		borderRadius: 999,
		backgroundColor: COLOR.glass,
		alignItems: 'center',
		justifyContent: 'center',
	},
	badge: {
		position: 'absolute',
		top: 2,
		right: 2,
		width: 11,
		height: 11,
		borderRadius: 6,
		backgroundColor: COLOR.gold,
	},
	tabs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	tabRow: { gap: 2, flexGrow: 1 },
	fixed: { flex: 1, flexDirection: 'row' },
	shrink: { flexShrink: 1 },
	tab: {
		minHeight: 44,
		paddingHorizontal: 8,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 5,
		borderBottomWidth: 2,
		borderColor: 'transparent',
	},
	tabOn: { borderColor: COLOR.gold },
	card: {
		padding: 12,
		gap: 6,
		borderRadius: 14,
		borderCurve: 'continuous',
		backgroundColor: COLOR.raised,
	},
	row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	pair: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		minHeight: 24,
	},
	pairName: { flexShrink: 1 },
	bar: {
		height: 6,
		minWidth: 90,
		borderRadius: 3,
		backgroundColor: COLOR.line,
		overflow: 'hidden',
	},
	barFill: { height: '100%', borderRadius: 3 },
	goods: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 9, rowGap: 3 },
	good: { flexDirection: 'row', alignItems: 'center', gap: 3 },
})
