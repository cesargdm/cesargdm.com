import { useState } from 'react'

import { TENOCHTITLAN_COPY } from '@/lib/tenochtitlan/copy'
import { LANDMARKS } from '@/lib/tenochtitlan/data'
import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import { rule, WANTS } from '@/lib/tenochtitlan/game/rules'
import type { Need } from '@/lib/tenochtitlan/game/rules'
import { HOUSE_NOTES } from '@/lib/tenochtitlan/house-notes'
import type { Building } from '@/lib/tenochtitlan/world'

import { Bar, Facts, Goods, kindName, signed } from './parts'
import type { Desk } from './parts'
import * as s from './styles.css'

export default function Inspector({
	game,
	locale,
	act,
	building,
	onGone,
}: Desk & { building: Building; onGone: () => void }) {
	const copy = GAME_COPY[locale]
	const [sure, setSure] = useState(false)
	const placed = game.byWorld(building.id)
	if (!placed) {
		const mark = LANDMARKS.find((item) => item.id === building.landmark)
		if (mark)
			return (
				<>
					<h2>{mark.name[locale]}</h2>
					<p>{mark.description[locale]}</p>
				</>
			)
		return building.kind === 'landmark' ? null : (
			<h2>{TENOCHTITLAN_COPY[locale].kinds[building.kind]}</h2>
		)
	}
	const { kind, built, people, mood, staff, paused, fire, sick } = placed
	const { home, jobs } = rule(kind)
	// The needs have bars of their own.
	const why =
		home && built === 1
			? game
					.reasons(placed)
					.flatMap(({ id, points }) =>
						id in copy.reasons && Math.abs(points) >= 0.5
							? [{ id: id as keyof typeof copy.reasons, points }]
							: [],
					)
			: []
	return (
		<>
			<h2>{kindName(kind, locale)}</h2>
			{built < 1 ? (
				<>
					<p>{copy.ui.underway}</p>
					<Bar value={built} label={copy.ui.underway} />
				</>
			) : null}
			{fire ? <p className={s.warn}>{copy.ui.onFire}</p> : null}
			{sick ? <p className={s.warn}>{copy.ui.sick}</p> : null}
			{home && built === 1 ? (
				<dl className={s.gauges}>
					<div>
						<dt>
							{copy.ui.residents} {Math.round(people)}/{home.people}
						</dt>
						<dd>
							<Bar value={people / home.people} label={copy.ui.residents} />
						</dd>
					</div>
					<div>
						<dt>
							{copy.ui.mood} {Math.round(mood)}
						</dt>
						<dd>
							<Bar value={mood / 100} label={copy.ui.mood} />
						</dd>
					</div>
					{(Object.keys(WANTS[home.class].needs) as Need[])
						.filter((need) => game.expects(need))
						.map((need) => (
							<div key={need}>
								<dt>{copy.needs[need]}</dt>
								<dd>
									<Bar
										value={game.meets(placed, need)}
										label={copy.needs[need]}
									/>
								</dd>
							</div>
						))}
				</dl>
			) : null}
			{jobs && built === 1 ? (
				<dl className={s.gauges}>
					<div>
						<dt>
							{copy.ui.workers} {Math.round(staff * jobs.count)}/{jobs.count}
						</dt>
						<dd>
							<Bar value={staff} label={copy.ui.workers} />
						</dd>
					</div>
				</dl>
			) : null}
			{why.length ? (
				<>
					<p className={s.note}>{copy.ui.reasons}</p>
					<dl className={s.facts}>
						{why.map(({ id, points }) => (
							<div key={id}>
								<dt>{copy.reasons[id]}</dt>
								<dd>{signed(points, locale)}</dd>
							</div>
						))}
					</dl>
				</>
			) : null}
			<Facts kind={kind} locale={locale} />
			<p className={s.note}>{HOUSE_NOTES[kind][locale]}</p>
			<div className={s.row}>
				{jobs && built === 1 ? (
					<button
						type="button"
						className={s.action}
						onClick={() => {
							act(() => {
								game.pause(placed.id)
							})
						}}
					>
						{paused ? copy.ui.openBuilding : copy.ui.closeBuilding}
					</button>
				) : null}
				<button
					type="button"
					className={s.action}
					onClick={() => {
						if (!sure) {
							setSure(true)
							return
						}
						act(() => {
							game.demolish(placed.id)
						})
						onGone()
					}}
				>
					{sure ? (
						<>
							{copy.ui.demolishSure}{' '}
							<Goods goods={game.refund(placed.id)} locale={locale} />
						</>
					) : (
						copy.ui.demolish
					)}
				</button>
			</div>
		</>
	)
}
