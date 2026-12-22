/* oxlint-disable react/no-multi-comp -- small parts of one interface */
import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import {
	petitionRule,
	priceOf,
	spoils,
	SEAT_RANKS,
	SEATS,
	TERMS,
} from '@/lib/tenochtitlan/game/council'
import type { Effect } from '@/lib/tenochtitlan/game/council'
import { provinceRule } from '@/lib/tenochtitlan/game/provinces'
import type { Stock } from '@/lib/tenochtitlan/game/rules'

import Dialog from './Dialog'
import { fill, signed, StockIcon } from './parts'
import type { Desk } from './parts'
import * as s from './styles.css'

function Effects({
	effect,
	game,
	locale,
}: { effect: Effect } & Pick<Desk, 'game' | 'locale'>) {
	const { ui } = GAME_COPY[locale]
	const { goods = {}, raid } = effect
	const counts = (
		[
			['people', ui.people],
			['favour', ui.favour],
			['prestige', ui.prestige],
			['unrest', ui.unrest],
			['loyalty', ui.loyaltyOf],
		] as const
	).filter(([key]) => effect[key])
	if (!Object.keys(effect).length) return <span>{ui.nothing}</span>
	return (
		<span className={s.cost}>
			{(Object.entries(goods) as [Stock, number][]).map(([id, count]) => (
				<span
					key={id}
					data-short={game.state.stocks[id] + count < 0 || undefined}
				>
					<StockIcon id={id} locale={locale} />
					{signed(count, locale)}
				</span>
			))}
			{counts.map(([key, name]) => (
				<span key={key}>
					{name} {signed(effect[key]!, locale)}
				</span>
			))}
			{raid ? <span className={s.warn}>{ui.raidOf}</span> : null}
		</span>
	)
}

type Props = Pick<Desk, 'game' | 'locale' | 'act'> & { onClose: () => void }

export function PetitionDialog({ game, locale, act, onClose }: Props) {
	const copy = GAME_COPY[locale]
	const { petition } = game.state
	if (!petition) return null
	const { title, story, choices } = copy.petitions[petition.id]
	return (
		<Dialog label={title} onClose={onClose}>
			<h2>{title}</h2>
			<p>{story}</p>
			<div className={s.answers}>
				{([0, 1] as const).map((choice) => {
					const effect = petitionRule(petition.id).choices[choice]
					return (
						<button
							key={choice}
							type="button"
							className={s.card}
							disabled={!game.affords(priceOf(effect))}
							onClick={() => {
								act(() => game.answer(choice))
								onClose()
							}}
						>
							<strong>{choices[choice]}</strong>
							<Effects effect={effect} game={game} locale={locale} />
						</button>
					)
				})}
			</div>
			<button type="button" className={s.link} onClick={onClose}>
				{copy.ui.later}
			</button>
		</Dialog>
	)
}

export function TermsDialog({ game, locale, act, onClose }: Props) {
	const copy = GAME_COPY[locale]
	const id = game.state.verdicts?.[0]
	if (!id) return null
	const title = fill(copy.ui.settle, { x: provinceRule(id).name })
	return (
		<Dialog label={title} onClose={onClose}>
			<h2>{title}</h2>
			<div className={s.answers}>
				{TERMS.map((terms) => (
					<button
						key={terms}
						type="button"
						className={s.card}
						onClick={() => {
							act(() => {
								game.impose(terms)
							})
							onClose()
						}}
					>
						<strong>{copy.terms[terms].name}</strong>
						<span>{copy.terms[terms].about}</span>
						{terms === 'sack' ? (
							<Effects
								effect={{ goods: spoils(id).goods }}
								game={game}
								locale={locale}
							/>
						) : null}
					</button>
				))}
			</div>
			<button type="button" className={s.link} onClick={onClose}>
				{copy.ui.later}
			</button>
		</Dialog>
	)
}

export function Council({
	game,
	locale,
	act,
}: Pick<Desk, 'game' | 'locale' | 'act'>) {
	const copy = GAME_COPY[locale]
	return (
		<>
			<h3>{copy.ui.council}</h3>
			<p>{fill(copy.ui.councilHint, { n: game.seats })}</p>
			<ul className={s.cards}>
				{SEATS.map((seat) => {
					const rank = game.rank(seat)
					return (
						<li key={seat} className={s.card}>
							<strong>
								{copy.seats[seat].name}{' '}
								<span aria-label={`${rank}/${SEAT_RANKS}`}>
									{'●'.repeat(rank)}
									{'○'.repeat(SEAT_RANKS - rank)}
								</span>
							</strong>
							<span>{copy.seats[seat].about}</span>
							{game.seats > 0 && rank < SEAT_RANKS ? (
								<button
									type="button"
									className={s.action}
									onClick={() => {
										act(() => game.appoint(seat))
									}}
								>
									{rank ? copy.ui.raise : copy.ui.appoint}
								</button>
							) : null}
						</li>
					)
				})}
			</ul>
		</>
	)
}
