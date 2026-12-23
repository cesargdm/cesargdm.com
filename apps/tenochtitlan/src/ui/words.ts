import { TENOCHTITLAN_COPY } from '@city/copy'
import { LANDMARKS, ROUTE_LABELS } from '@city/data'
import type { Locale } from '@city/locale'

import { GAME_COPY } from '../game/copy'
import type { Petition } from '../game/council'
import type { Feast, God } from '../game/gods'
import { provinceRule } from '../game/provinces'
import type { Province } from '../game/provinces'
import { CHAPTERS, rule } from '../game/rules'
import type { GameBuilding, Goal, Good, Tech, Unit, Work } from '../game/rules'
import type { Ailment, News } from '../game/sim'

export const fill = (text: string, values: Record<string, string | number>) =>
	text.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/** Hermes on iOS lacks parts of Intl; both languages group thousands by comma in Mexico. */
export const amount = (value: number) =>
	String(Math.round(value)).replaceAll(/\B(?=(\d{3})+$)/g, ',')
export function signed(value: number) {
	const size = Math.abs(value)
	const text = size < 10 ? String(Math.round(size * 10) / 10) : amount(size)
	return text === '0' ? text : `${value < 0 ? '−' : '+'}${text}`
}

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

export const opening = (chapter: number, locale: Locale) =>
	`${GAME_COPY[locale].ui.opens} ${CHAPTERS[chapter]?.year}`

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
		sick: () => copy.ailments[about as Ailment].name,
		feast: () => copy.feasts[about as Feast],
		missed: () => copy.feasts[about as Feast],
		wish: () => copy.gods[about as God].name,
		granted: () => copy.gods[about as God].name,
		spurned: () => copy.gods[about as God].name,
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

/** Only words found in a dictionary of Classical Nahuatl (nahuatl.wired-humanities.org). */
export const NAHUATL_GOODS: Partial<Record<Good | 'cacao', string>> = {
	cacao: 'cacahuatl',
	maize: 'tlaolli',
	fish: 'michin',
	salt: 'iztatl',
	stone: 'tetl',
	lime: 'tenextli',
	maguey: 'metl',
	obsidian: 'itztli',
	cotton: 'ichcatl',
	cloth: 'tilmatli',
	pottery: 'comitl',
	finery: 'amantecayotl',
	copal: 'copalli',
	weapons: 'yaotlatquitl',
}
