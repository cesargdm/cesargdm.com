/* oxlint-disable react/no-multi-comp -- small parts of one interface */
import { useState } from 'react'

import { GAME_COPY, yearName } from '@/lib/tenochtitlan/game/copy'
import type { Menu } from '@/lib/tenochtitlan/game/copy'
import type { Use } from '@/lib/tenochtitlan/game/land'
import { PROVINCE_IDS, provinceRule } from '@/lib/tenochtitlan/game/provinces'
import type { Province } from '@/lib/tenochtitlan/game/provinces'
import {
	CHAPTERS,
	CLASSES,
	GAME_BUILDINGS,
	GOODS,
	NEEDS,
	OPENS,
	PRICES,
	ROUTE,
	rule,
	TECH_IDS,
	techRule,
	UNIT_IDS,
	unitRule,
	WORK_IDS,
	workRule,
} from '@/lib/tenochtitlan/game/rules'
import type { GameBuilding, Need, Work } from '@/lib/tenochtitlan/game/rules'
import { MONTH } from '@/lib/tenochtitlan/game/sim'
import { mustered, rankOf, strengthOf } from '@/lib/tenochtitlan/game/war'

import {
	amount,
	Bar,
	Cost,
	Facts,
	fill,
	kindName,
	newsText,
	signed,
	StockIcon,
	workName,
} from './parts'
import type { Desk } from './parts'
import * as s from './styles.css'

export type Tool =
	| { type: 'build'; kind: GameBuilding }
	| { type: 'claim'; use: Use }
/** What the homes are coloured by. */
export type Tint = Need | 'staff' | ''

type Props = Desk & {
	menu: Menu
	setTool: (tool: Tool) => void
	chosen: number[]
	choose: (ids: number[]) => void
	tint: Tint
	setTint: (tint: Tint) => void
}

export default function MenuPanel(props: Props) {
	switch (props.menu) {
		case 'land': {
			return <LandMenu {...props} />
		}
		case 'works': {
			return <WorksMenu {...props} />
		}
		case 'learning': {
			return <LearningMenu {...props} />
		}
		case 'trade': {
			return <TradeMenu {...props} />
		}
		case 'empire': {
			return <EmpireMenu {...props} />
		}
		case 'army': {
			return <ArmyMenu {...props} />
		}
		case 'city': {
			return <CityMenu {...props} />
		}
		default: {
			return <BuildMenu {...props} />
		}
	}
}

const opening = (chapter: number, locale: Props['locale']) =>
	`${GAME_COPY[locale].ui.opens} ${CHAPTERS[chapter]?.year}`

function BuildMenu({ game, locale, menu, setTool }: Props) {
	return (
		<ul className={s.cards}>
			{GAME_BUILDINGS.filter((kind) => rule(kind).menu === menu).map((kind) => {
				const chapter = OPENS[kind] ?? 0
				const closed = chapter > game.state.chapter
				return (
					<li key={kind}>
						<button
							type="button"
							className={s.card}
							disabled={closed}
							onClick={() => {
								setTool({ type: 'build', kind })
							}}
						>
							<strong>{kindName(kind, locale)}</strong>
							{closed ? (
								<span>{opening(chapter, locale)}</span>
							) : (
								<Cost cost={rule(kind).cost} game={game} locale={locale} />
							)}
							<Facts kind={kind} locale={locale} />
						</button>
					</li>
				)
			})}
		</ul>
	)
}

function LandMenu({ game, locale, setTool }: Props) {
	const copy = GAME_COPY[locale]
	return (
		<ul className={s.cards}>
			{(['lots', 'fields'] as const).map((use) => (
				<li key={use}>
					<button
						type="button"
						className={s.card}
						onClick={() => {
							setTool({ type: 'claim', use })
						}}
					>
						<strong>{copy.uses[use].name}</strong>
						<Cost cost={game.claimCost} game={game} locale={locale} />
						<span>{copy.uses[use].about}</span>
					</button>
				</li>
			))}
		</ul>
	)
}

function WorksMenu({ game, locale, act, flyTo }: Props) {
	const copy = GAME_COPY[locale]
	const { works, chapter } = game.state
	const shown = WORK_IDS.filter((id) => workRule(id).chapter <= chapter + 1)
	const order = (id: Work) => {
		const refusal = game.checkWork(id)
		if (refusal === 'wait') return 0
		if (refusal === 'done') return 3
		return refusal && refusal !== 'cost' ? 2 : 1
	}
	return (
		<ul className={s.cards}>
			{shown
				.toSorted((a, b) => order(a) - order(b))
				.map((id) => {
					const { stages = 1, serves, days, prestige } = workRule(id)
					const { stage = 0, progress } = works[id] ?? {}
					const refusal = game.checkWork(id)
					const site = game.plan.world.buildings
					const at = [...site.values()].find((b) => b.landmark === id)
					return (
						<li key={id} className={s.card}>
							<strong>
								{at ? (
									<button
										type="button"
										className={s.link}
										onClick={() => {
											flyTo([at.x, at.z], 260)
										}}
									>
										{workName(id, locale)}
									</button>
								) : (
									workName(id, locale)
								)}
							</strong>
							{stages > 1 ? (
								<span>{fill(copy.ui.stage, { n: stage, x: stages })}</span>
							) : null}
							{progress === undefined ? null : (
								<Bar value={progress} label={copy.ui.underway} />
							)}
							{refusal === 'done' ? (
								<span>{copy.ui.done}</span>
							) : (
								<>
									<Cost cost={game.workCost(id)} game={game} locale={locale} />
									<span>
										{fill(copy.ui.days, { n: days })} · {copy.ui.prestige} +
										{prestige}
										{serves ? ` · ${copy.needs[serves.need]}` : ''}
									</span>
								</>
							)}
							{refusal && refusal !== 'cost' && refusal !== 'done' ? (
								<span className={s.warn}>
									{refusal === 'chapter' && workRule(id).chapter > chapter
										? opening(workRule(id).chapter, locale)
										: copy.refusals[refusal]}
								</span>
							) : null}
							{!refusal || refusal === 'cost' ? (
								<button
									type="button"
									className={s.action}
									disabled={refusal === 'cost'}
									onClick={() => {
										act(() => game.startWork(id))
									}}
								>
									{copy.ui.begin}
								</button>
							) : null}
						</li>
					)
				})}
		</ul>
	)
}

function LearningMenu({ game, locale, act }: Props) {
	const copy = GAME_COPY[locale]
	const { research } = game.state
	return (
		<>
			<p>{fill(copy.ui.points, { n: amount(game.learning, locale) })}</p>
			<ul className={s.cards}>
				{TECH_IDS.map((id) => {
					const refusal = game.checkTech(id)
					const { cost, chapter, after } = techRule(id)
					const current = research?.id === id
					return (
						<li key={id} className={s.card}>
							<strong>{copy.techs[id].name}</strong>
							<span>{copy.techs[id].about}</span>
							{current ? (
								<Bar value={research.done / cost} label={copy.ui.studying} />
							) : null}
							{refusal === 'done' ? <span>{copy.ui.learned}</span> : null}
							{refusal === 'chapter' ? (
								<span>{opening(chapter, locale)}</span>
							) : null}
							{refusal === 'tech' ? (
								<span className={s.warn}>
									{after
										?.filter((tech) => !game.has(tech))
										.map((tech) => copy.techs[tech].name)
										.join(', ')}
								</span>
							) : null}
							{refusal || current ? null : (
								<button
									type="button"
									className={s.action}
									onClick={() => {
										act(() => game.study(id))
									}}
								>
									{copy.ui.study} · {cost}
								</button>
							)}
						</li>
					)
				})}
			</ul>
		</>
	)
}

function TradeMenu({ game, locale, act }: Props) {
	const copy = GAME_COPY[locale]
	const { routes, stocks, chapter } = game.state
	const load = Math.round(
		(ROUTE * (game.has('porters') ? 1.5 : 1) * (chapter + 2)) / 2,
	)
	return (
		<>
			<p>
				{fill(copy.ui.tradeHint, {
					n: load,
					x: `${routes.length}/${game.routeSlots}`,
				})}
			</p>
			<table className={s.table}>
				<thead>
					<tr>
						<th>{copy.ui.summary}</th>
						<th>{copy.ui.stock}</th>
						<th>{copy.ui.net}</th>
						<th>{copy.ui.buy}</th>
						<th>{copy.ui.sell}</th>
					</tr>
				</thead>
				<tbody>
					{GOODS.map((good) => (
						<tr key={good}>
							<th scope="row">
								<StockIcon id={good} locale={locale} /> {copy.stocks[good]}
							</th>
							<td>{amount(stocks[good], locale)}</td>
							<td>{signed(game.rates[good], locale)}</td>
							{(['buy', 'sell'] as const).map((way) => {
								const on = routes.some((r) => r.good === good && r.way === way)
								return (
									<td key={way}>
										<button
											type="button"
											className={s.toggle}
											aria-pressed={on}
											aria-label={`${copy.ui[way]} ${copy.stocks[good]}`}
											disabled={!on && routes.length >= game.routeSlots}
											onClick={() => {
												act(() => {
													const rest = routes.filter((r) => r.good !== good)
													game.setRoutes(on ? rest : [...rest, { good, way }])
												})
											}}
										>
											{Math.round((PRICES[good][way] * load) / 10)}
											<StockIcon id="cacao" locale={locale} />
										</button>
									</td>
								)
							})}
						</tr>
					))}
				</tbody>
			</table>
		</>
	)
}

function SquadPicker({
	game,
	locale,
	chosen,
	choose,
	act,
	brief,
}: Props & { brief?: boolean }) {
	const copy = GAME_COPY[locale]
	const squads = mustered(game)
	const here = squads.filter((squad) => !squad.away).map(({ id }) => id)
	if (!squads.length) return <p>{copy.ui.noSquads}</p>
	return (
		<>
			<button
				type="button"
				className={s.action}
				disabled={!here.length}
				onClick={() => {
					choose(chosen.length === here.length ? [] : here)
				}}
			>
				{copy.ui.selectAll}
			</button>
			<ul className={brief ? s.row : s.cards}>
				{squads.map((squad) => (
					<li key={squad.id} className={brief ? s.chip : s.card}>
						<label className={s.check}>
							<input
								type="checkbox"
								disabled={squad.away}
								checked={chosen.includes(squad.id)}
								onChange={() => {
									choose(
										chosen.includes(squad.id)
											? chosen.filter((id) => id !== squad.id)
											: [...chosen, squad.id],
									)
								}}
							/>
							<strong>{copy.units[squad.unit]}</strong>
						</label>
						<span>
							{copy.ranks[rankOf(squad)]} ·{' '}
							{fill(copy.ui.men, {
								n: `${squad.men}/${unitRule(squad.unit).men}`,
							})}
						</span>
						{brief ? null : (
							<Bar value={squad.morale / 100} label={copy.ui.morale} />
						)}
						{squad.away ? (
							<span>{copy.ui.away}</span>
						) : brief ? null : (
							<button
								type="button"
								className={s.link}
								onClick={() => {
									choose(chosen.filter((id) => id !== squad.id))
									act(() => {
										game.disband(squad.id)
									})
								}}
							>
								{copy.ui.disband}
							</button>
						)}
					</li>
				))}
			</ul>
		</>
	)
}

function ArmyMenu(props: Props) {
	const { game, locale, act } = props
	const copy = GAME_COPY[locale]
	return (
		<>
			<ul className={s.cards}>
				{UNIT_IDS.map((unit) => {
					const refusal = game.checkRecruit(unit)
					const { cost, men, skill, class: kind, chapter } = unitRule(unit)
					return (
						<li key={unit} className={s.card}>
							<strong>{copy.units[unit]}</strong>
							<Cost cost={cost} game={game} locale={locale} />
							<span>
								{fill(copy.ui.men, { n: men })} · {copy.classes[kind]}
							</span>
							<span>
								{copy.skills[skill].name}: {copy.skills[skill].about}
							</span>
							{refusal && refusal !== 'cost' ? (
								<span className={s.warn}>
									{refusal === 'chapter'
										? opening(chapter, locale)
										: copy.refusals[refusal]}
								</span>
							) : (
								<button
									type="button"
									className={s.action}
									disabled={refusal === 'cost'}
									onClick={() => {
										act(() => game.recruit(unit))
									}}
								>
									{copy.ui.recruit}
								</button>
							)}
						</li>
					)
				})}
			</ul>
			<h3>
				{copy.ui.squads} {mustered(game).length}/{game.armySlots}
			</h3>
			<SquadPicker {...props} />
		</>
	)
}

function EmpireMenu(props: Props) {
	const { game, locale, act, chosen, choose } = props
	const copy = GAME_COPY[locale]
	const { provinces, chapter, expeditions } = game.state
	const [open, setOpen] = useState<Province>()
	const ours = game.state.squads
		.filter((squad) => chosen.includes(squad.id))
		.reduce((sum, squad) => sum + strengthOf(game, squad), 0)
	const shown = PROVINCE_IDS.filter(
		(id) => provinceRule(id).chapter <= chapter + 1,
	).toSorted((a, b) => {
		const held = (id: Province) => Number(provinces[id].status === 'held')
		return (
			held(a) - held(b) || provinceRule(a).strength - provinceRule(b).strength
		)
	})
	return (
		<>
			<p>
				{copy.ui.held}: {game.held().length} · {copy.ui.ours}:{' '}
				{amount(ours, locale)}
			</p>
			<SquadPicker {...props} brief />
			<ul className={s.cards}>
				{shown.map((id) => {
					const { status, loyalty, burden } = provinces[id]
					const target = provinceRule(id)
					const refusal = game.checkMarch(chosen, id)
					return (
						<li key={id} className={s.card}>
							<strong>
								<button
									type="button"
									className={s.link}
									aria-expanded={open === id}
									onClick={() => {
										setOpen(open === id ? undefined : id)
									}}
								>
									{target.name}
								</button>
							</strong>
							<span>{target.flower ? copy.ui.flower : copy.ui[status]}</span>
							{Object.keys(target.tribute).length ? (
								<Cost
									cost={
										burden === 'heavy'
											? Object.fromEntries(
													Object.entries(target.tribute).map(([good, n]) => [
														good,
														n * 2,
													]),
												)
											: target.tribute
									}
									game={game}
									locale={locale}
								/>
							) : null}
							{status === 'held' ? (
								<>
									<Bar value={loyalty / 100} label={copy.ui.loyalty} />
									{open === id ? <span>{copy.ui.burdenHint}</span> : null}
									<button
										type="button"
										className={s.action}
										onClick={() => {
											act(() => {
												game.setBurden(
													id,
													burden === 'heavy' ? 'light' : 'heavy',
												)
											})
										}}
									>
										{burden === 'heavy' ? copy.ui.light : copy.ui.heavy}
									</button>
								</>
							) : (
								<>
									<span>
										{copy.ui.strength}: {amount(target.strength, locale)}
									</span>
									{target.chapter > chapter ? (
										<span>{opening(target.chapter, locale)}</span>
									) : expeditions.some((e) => e.to === id) ? (
										<span>{copy.ui.marching}</span>
									) : (
										<button
											type="button"
											className={s.action}
											disabled={Boolean(refusal)}
											onClick={() => {
												act(() => game.march(chosen, id))
												choose([])
											}}
										>
											{fill(copy.ui.march, { n: target.march })}
										</button>
									)}
								</>
							)}
						</li>
					)
				})}
			</ul>
		</>
	)
}

function CityMenu({ game, locale, act, flyTo, tint, setTint }: Props) {
	const copy = GAME_COPY[locale]
	const { state, rates, capacity, workers } = game
	return (
		<>
			<label className={s.field}>
				{copy.ui.view}
				<select
					value={tint}
					onChange={(event) => {
						setTint(event.currentTarget.value as Tint)
					}}
				>
					<option value="">{copy.ui.viewNone}</option>
					<option value="staff">{copy.ui.viewStaff}</option>
					{NEEDS.filter((need) => need !== 'food' && need !== 'variety').map(
						(need) => (
							<option key={need} value={need}>
								{copy.needs[need]}
							</option>
						),
					)}
				</select>
			</label>

			<h3>{copy.ui.tax}</h3>
			<div className={s.row}>
				{copy.taxes.map((name, level) => (
					<button
						key={name}
						type="button"
						className={s.toggle}
						aria-pressed={state.tax === level}
						onClick={() => {
							act(() => {
								game.setTax(level)
							})
						}}
					>
						{name}
					</button>
				))}
			</div>
			<p>
				{copy.ui.income} +{amount(game.income, locale)} · {copy.ui.upkeep} −
				{amount(game.upkeep, locale)}
			</p>

			<h3>{copy.ui.rites}</h3>
			<div className={s.row}>
				{state.festival > MONTH * 4 ? (
					<span>{copy.ui.festivalOn}</span>
				) : (
					<button
						type="button"
						className={s.action}
						disabled={!game.affords(game.festivalCost)}
						onClick={() => {
							act(() => game.celebrate())
						}}
					>
						{copy.ui.festival}{' '}
						<Cost cost={game.festivalCost} game={game} locale={locale} />
					</button>
				)}
				{state.captives ? (
					<button
						type="button"
						className={s.action}
						onClick={() => {
							act(() => game.offer())
						}}
					>
						{copy.ui.offer} ({state.captives})
					</button>
				) : null}
			</div>

			<table className={s.table}>
				<thead>
					<tr>
						<th>{copy.ui.people}</th>
						<th>{copy.ui.residents}</th>
						<th>{copy.ui.hands}</th>
						<th>{copy.ui.jobs}</th>
					</tr>
				</thead>
				<tbody>
					{CLASSES.map((kind) => (
						<tr key={kind}>
							<th scope="row">{copy.classes[kind]}</th>
							<td>{amount(game.peopleOf(kind), locale)}</td>
							<td>{amount(workers[kind].have, locale)}</td>
							<td>{amount(workers[kind].need, locale)}</td>
						</tr>
					))}
				</tbody>
			</table>

			<table className={s.table}>
				<thead>
					<tr>
						<th>{copy.ui.summary}</th>
						<th>{copy.ui.stock}</th>
						<th>{copy.ui.net}</th>
					</tr>
				</thead>
				<tbody>
					{(['cacao', ...GOODS] as const).map((good) => (
						<tr key={good}>
							<th scope="row">
								<StockIcon id={good} locale={locale} /> {copy.stocks[good]}
							</th>
							<td>{amount(state.stocks[good], locale)}</td>
							<td>{signed(rates[good], locale)}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p>
				{copy.ui.capacity}: {amount(capacity, locale)}
			</p>

			<h3>{copy.ui.news}</h3>
			{state.news.length ? (
				<ul className={s.log}>
					{state.news.toReversed().map((item, i) => (
						<li key={`${item.day}-${item.id}-${state.news.length - i}`}>
							<time>{yearName(1325 + Math.floor(item.day / 365))}</time>{' '}
							{item.at ? (
								<button
									type="button"
									className={s.link}
									onClick={() => {
										flyTo(item.at!)
									}}
								>
									{newsText(item, locale)}
								</button>
							) : (
								newsText(item, locale)
							)}
						</li>
					))}
				</ul>
			) : (
				<p>{copy.ui.noNews}</p>
			)}
		</>
	)
}
