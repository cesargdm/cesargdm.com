import { useState } from 'react'

import type { Locale } from '@/lib/i18n'
import { GAME_COPY } from '@/lib/tenochtitlan/game/copy'
import { CLANS, DIFFICULTIES } from '@/lib/tenochtitlan/game/rules'
import type { Clan, Difficulty } from '@/lib/tenochtitlan/game/rules'
import { newState, YEAR } from '@/lib/tenochtitlan/game/sim'
import type { State } from '@/lib/tenochtitlan/game/sim'

import Dialog from './Dialog'
import { fill } from './parts'
import { readSave } from './save'
import * as s from './styles.css'

export default function Start({
	locale,
	onStart,
	onClose,
}: {
	locale: Locale
	onStart: (state: State) => void
	onClose: () => void
}) {
	const copy = GAME_COPY[locale]
	// oxlint-disable-next-line react/hook-use-state -- read once
	const [saved] = useState(readSave)
	const [clan, setClan] = useState<Clan>('huitznahuac')
	const [difficulty, setDifficulty] = useState<Difficulty>('even')
	return (
		<Dialog label={copy.newGame} onClose={onClose}>
			{saved ? (
				<section className={s.saved}>
					<p>
						{fill(copy.saved, { year: 1325 + Math.floor(saved.day / YEAR) })}
					</p>
					<button
						type="button"
						className={s.primary}
						onClick={() => {
							onStart(saved)
						}}
					>
						{copy.continue}
					</button>
				</section>
			) : null}
			<h2>{copy.newGame}</h2>
			<fieldset className={s.choices}>
				<legend>{copy.clan}</legend>
				{CLANS.map((id) => (
					// oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the text is in <strong>
					<label key={id} className={s.choice}>
						<input
							type="radio"
							name="clan"
							checked={clan === id}
							onChange={() => {
								setClan(id)
							}}
						/>
						<span>
							<strong>{copy.clans[id].name}</strong>
							<small>{copy.clans[id].gift}</small>
						</span>
					</label>
				))}
			</fieldset>
			<fieldset className={s.row}>
				<legend>{copy.difficulty}</legend>
				{(Object.keys(DIFFICULTIES) as Difficulty[]).map((id) => (
					<button
						key={id}
						type="button"
						className={s.toggle}
						aria-pressed={difficulty === id}
						onClick={() => {
							setDifficulty(id)
						}}
					>
						{copy.difficulties[id]}
					</button>
				))}
			</fieldset>
			{saved ? <p className={s.warn}>{copy.replaces}</p> : null}
			<div className={s.row}>
				<button
					type="button"
					className={s.primary}
					onClick={() => {
						onStart(
							newState(Math.floor(Math.random() * 2 ** 31), clan, difficulty),
						)
					}}
				>
					{copy.start}
				</button>
				<button type="button" className={s.action} onClick={onClose}>
					{copy.ui.cancel}
				</button>
			</div>
		</Dialog>
	)
}
