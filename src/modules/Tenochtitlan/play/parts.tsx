/* oxlint-disable react/no-multi-comp -- small parts of one interface */
import {
	IconBowl,
	IconCoin,
	IconCube,
	IconDiamond,
	IconFeather,
	IconFish,
	IconNeedle,
	IconPlant2,
	IconSalad,
	IconSalt,
	IconShirt,
	IconSparkles,
	IconSword,
	IconWood,
} from '@tabler/icons-react'
import type { Icon } from '@tabler/icons-react'

import type { Locale } from '@/lib/i18n'
import { TENOCHTITLAN_COPY } from '@/lib/tenochtitlan/copy'
import { LANDMARKS, ROUTE_LABELS } from '@/lib/tenochtitlan/data'
import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import type { Petition } from '@/lib/tenochtitlan/game/council'
import { provinceRule } from '@/lib/tenochtitlan/game/provinces'
import type { Province } from '@/lib/tenochtitlan/game/provinces'
import { rule } from '@/lib/tenochtitlan/game/rules'
import type {
	Amounts,
	GameBuilding,
	Goal,
	Good,
	Stock,
	Tech,
	Unit,
	Work,
} from '@/lib/tenochtitlan/game/rules'
import type { Game, News, Refusal } from '@/lib/tenochtitlan/game/sim'

import * as s from './styles.css'

/** What every part of the interface reads and calls. */
export type Desk = {
	game: Game
	locale: Locale
	/** Does something to the game, then redraws; tells why if it was refused. */
	act: (deed: () => Refusal | undefined) => void
	flyTo: (at: readonly [number, number], distance?: number) => void
}

const STOCK_ICONS: Record<Stock, Icon> = {
	cacao: IconCoin,
	maize: IconPlant2,
	greens: IconSalad,
	fish: IconFish,
	salt: IconSalt,
	timber: IconWood,
	stone: IconCube,
	obsidian: IconDiamond,
	cotton: IconNeedle,
	cloth: IconShirt,
	pottery: IconBowl,
	feathers: IconFeather,
	finery: IconSparkles,
	weapons: IconSword,
}
export function StockIcon({ id, locale }: { id: Stock; locale: Locale }) {
	const Shape = STOCK_ICONS[id]
	return (
		<Shape
			size={16}
			// oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an inline SVG
			role="img"
			title={GAME_COPY[locale].stocks[id]}
			className={s.stockIcon}
			data-stock={id}
		/>
	)
}

export const fill = (text: string, values: Record<string, string | number>) =>
	text.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

export const amount = (value: number, locale: Locale) =>
	new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)
export const signed = (value: number, locale: Locale) =>
	new Intl.NumberFormat(locale, {
		maximumFractionDigits: Math.abs(value) < 10 ? 1 : 0,
		signDisplay: 'exceptZero',
	}).format(value)

export const kindName = (kind: GameBuilding, locale: Locale) =>
	TENOCHTITLAN_COPY[locale].kinds[kind]
export function workName(id: Work, locale: Locale) {
	const place =
		LANDMARKS.find((item) => item.id === id) ??
		ROUTE_LABELS.find((item) =>
			[id === 'dike' ? 'albarradon' : id, `${id}-causeway`].includes(item.id),
		)
	return place?.name[locale] ?? id
}

export function Goods({ goods, locale }: { goods: Amounts; locale: Locale }) {
	return (
		<span className={s.cost}>
			{(Object.entries(goods) as [Stock, number][]).map(([id, count]) => (
				<span key={id}>
					<StockIcon id={id} locale={locale} />
					{count}
				</span>
			))}
		</span>
	)
}

/** What a building likes to stand near. */
export function besideText(kind: GameBuilding, locale: Locale) {
	const { kinds = [], count = 1 } = rule(kind).near ?? {}
	const names = kinds
		.map((other) => kindName(other as GameBuilding, locale))
		.join(' / ')
	return fill(GAME_COPY[locale].ui.beside, {
		x: count > 1 ? `${count} × ${names}` : names,
	})
}

export function newsText({ id, about = '' }: News, locale: Locale) {
	const copy = GAME_COPY[locale]
	const name = {
		work: () => workName(about as Work, locale),
		petition: () => copy.petitions[about as Petition].title,
		lapsed: () => copy.petitions[about as Petition].title,
		tech: () => copy.techs[about as Tech].name,
		fallen: () => copy.units[about as Unit],
		fire: () => kindName(about as GameBuilding, locale),
		burnt: () => kindName(about as GameBuilding, locale),
	}[id as string]
	return fill(copy.news[id], {
		x: name?.() ?? (about && (provinceRule(about as Province)?.name ?? '')),
	})
}

export function goalText(goal: Goal, locale: Locale) {
	const copy = GAME_COPY[locale]
	switch (goal.type) {
		case 'people': {
			return copy.ui.people
		}
		case 'class': {
			return copy.classes[goal.class]
		}
		case 'building': {
			return kindName(goal.kind, locale)
		}
		case 'work': {
			return workName(goal.id, locale)
		}
		case 'province': {
			return provinceRule(goal.id).name
		}
		case 'provinces': {
			return copy.menus.empire
		}
		case 'stock': {
			return copy.stocks[goal.good]
		}
		default: {
			return copy.ui[goal.type]
		}
	}
}

export function Cost({
	cost,
	game,
	locale,
}: { cost: Amounts } & Omit<Desk, 'act' | 'flyTo'>) {
	return (
		<span className={s.cost}>
			{(Object.entries(cost) as [Stock, number][]).map(([id, count]) => (
				<span key={id} data-short={game.state.stocks[id] < count || undefined}>
					<StockIcon id={id} locale={locale} />
					{count}
				</span>
			))}
		</span>
	)
}

/** The numbers behind one kind of building. */
export function Facts({
	kind,
	locale,
}: {
	kind: GameBuilding
	locale: Locale
}) {
	const copy = GAME_COPY[locale]
	const { home, jobs, makes, serves, stores, routes, trains, near, charm } =
		rule(kind)
	const flow = (goods: Amounts) => <Goods goods={goods} locale={locale} />
	const rows = [
		home && [copy.ui.room, `${home.people} · ${copy.classes[home.class]}`],
		jobs && [copy.ui.jobs, `${jobs.count} · ${copy.classes[jobs.class]}`],
		makes?.in && [copy.ui.uses, flow(makes.in)],
		makes && [copy.ui.makes, flow(makes.out)],
		serves && [
			copy.ui.serves,
			`${copy.needs[serves.need]} · ${serves.radius} m`,
		],
		stores && [copy.ui.stores, `+${stores}`],
		routes && [copy.ui.routes, `+${routes}`],
		trains && [copy.ui.squadRoom, `+${trains}`],
		near && [
			besideText(kind, locale),
			home ? `${copy.ui.mood} +${near.gain}` : `+${near.gain}%`,
		],
		charm && [copy.ui.charm, `+${charm.gain} · ${charm.radius} m`],
	].filter((row) => Array.isArray(row))
	return (
		<dl className={s.facts}>
			{rows.map(([term, value]) => (
				<div key={String(term)}>
					<dt>{term}</dt>
					<dd>{value}</dd>
				</div>
			))}
		</dl>
	)
}

export function Bar({ value, label }: { value: number; label: string }) {
	return (
		<meter
			className={s.meter}
			min={0}
			max={1}
			low={0.34}
			high={0.67}
			optimum={1}
			value={value}
			aria-label={label}
		/>
	)
}

/** Where a good comes from and goes in a month. */
export function Ledger({
	good,
	game,
	locale,
}: { good: Good } & Pick<Desk, 'game' | 'locale'>) {
	const copy = GAME_COPY[locale]
	return (
		<>
			<h2>{copy.stocks[good]}</h2>
			<p>{copy.ui.ledger}</p>
			<dl className={s.facts}>
				{game
					.ledger(good)
					.toSorted((a, b) => b.amount - a.amount)
					.map(({ from, amount: count }) => (
						<div key={from}>
							<dt>
								{from in copy.flows
									? copy.flows[from as keyof typeof copy.flows]
									: kindName(from as GameBuilding, locale)}
							</dt>
							<dd>{signed(count, locale)}</dd>
						</div>
					))}
			</dl>
		</>
	)
}
