import { LANDMARKS } from '@city/data'
import { HOUSE_NOTES } from '@city/house-notes'
import { NAHUATL_KINDS } from '@city/nahuatl'
import { phaseOf } from '@city/works'
import type { Building } from '@city/world'
import { Fragment, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'

import { GAME_COPY, rulerOf, veintena, yearName } from '../game/copy'
import { CONDITIONS, embassy, SEAT_RANKS, SEATS } from '../game/council'
import { GOD_RULES, NEAR_GAIN } from '../game/gods'
import { PROVINCE_IDS, provinceRule } from '../game/provinces'
import type { Province } from '../game/provinces'
import {
	CHAPTERS,
	CLASSES,
	GOODS,
	NEEDS,
	ROTA,
	rule,
	TECH_IDS,
	techRule,
	UNIT_IDS,
	unitRule,
	WANTS,
	WORK_IDS,
} from '../game/rules'
import type { Good, Need, Tech } from '../game/rules'
import { YEAR } from '../game/sim'
import { mustered, rankOf, strengthOf } from '../game/war'
import { PACK_IDS, PACKS } from '../shop/packs'
import type { PackId } from '../shop/packs'
import type { Shop } from '../shop/useShop'
import { useWallet } from '../store'

import { APP_COPY } from './copy'
import EmpireMap from './EmpireMap'
import {
	Bar,
	Button,
	Card,
	COLOR,
	Cost,
	Facts,
	Goods,
	Heading,
	Icon,
	Line,
	Row,
	s as kit,
	Say,
} from './kit'
import type { Desk } from './kit'
import {
	amount,
	fill,
	goalText,
	kindName,
	NAHUATL_GOODS,
	newsText,
	opening,
	signed,
	workName,
} from './words'

/** What the homes are coloured by. */
export type Tint = Need | 'staff' | ''
export type Command = { chosen: number[]; choose: (ids: number[]) => void }

export function GoalsPanel({
	game,
	locale,
	onReign,
	children,
}: Pick<Desk, 'game' | 'locale'> & {
	onReign: () => void
	/** The next step of a first game. */
	children?: React.ReactNode
}) {
	const copy = GAME_COPY[locale]
	const { chapter, extras, won, day } = game.state
	const year = 1325 + Math.floor(day / YEAR)
	return (
		<>
			<Say as="title">{won ? copy.ui.won : copy.chapters[chapter]!.title}</Say>
			<Say color={COLOR.faint}>
				{year} · {yearName(year)} · {veintena(day)} · {rulerOf(year)}
			</Say>
			{game.ready ? (
				<Button
					main
					label={copy.ui[CHAPTERS[chapter + 1] ? 'nextReign' : 'finish']}
					onPress={onReign}
				/>
			) : null}
			{children}
			{(['goals', 'extra'] as const).map((list) =>
				CHAPTERS[chapter]![list].length ? (
					<Fragment key={list}>
						<Heading>{copy.ui[list === 'goals' ? 'goals' : 'extras']}</Heading>
						{CHAPTERS[chapter]![list].map((goal, i) => {
							const { now, of } = game.progress(goal)
							const met = now >= of || (list === 'extra' && extras.includes(i))
							const name = goalText(goal, locale)
							return (
								<Line
									key={name}
									name={name}
									color={met ? COLOR.jade : undefined}
								>
									{met ? '✓' : `${amount(Math.min(now, of))}/${amount(of)}`}
								</Line>
							)
						})}
					</Fragment>
				) : null,
			)}
		</>
	)
}

function Choices<T extends string | number>({
	items,
	at,
	onChange,
}: {
	items: readonly { id: T; label: string }[]
	at: T
	onChange: (id: T) => void
}) {
	return (
		<Row style={s.wrap}>
			{items.map(({ id, label }) => (
				<Button
					key={id}
					label={label}
					on={id === at}
					onPress={() => {
						onChange(id)
					}}
				/>
			))}
		</Row>
	)
}

export function CityPanel({
	game,
	locale,
	act,
	tint,
	setTint,
}: Desk & { tint: Tint; setTint: (tint: Tint) => void }) {
	const copy = GAME_COPY[locale]
	const { vitals } = APP_COPY[locale]
	const { state, workers } = game
	return (
		<>
			<Row style={s.vitals}>
				{(
					[
						['mood', game.mood],
						['favour', game.favour],
						['prestige', state.prestige],
						['unrest', state.unrest],
					] as const
				).map(([id, value]) => (
					<View key={id} accessible style={s.vital}>
						<Icon id={id} color={COLOR.gold} />
						<Say as="title">
							{id === 'mood' && !game.people ? '–' : amount(value)}
						</Say>
						<Say as="small" color={COLOR.faint}>
							{vitals[id]}
						</Say>
					</View>
				))}
			</Row>

			{game.conditions.size ? (
				<>
					<Heading>{copy.ui.conditions}</Heading>
					{[...game.conditions].map((id) => (
						<Say key={id}>
							<Say as="strong" color={CONDITIONS[id] ? COLOR.jade : COLOR.red}>
								{copy.conditions[id].name}.
							</Say>{' '}
							{copy.conditions[id].about}
						</Say>
					))}
				</>
			) : null}

			<Heading>{copy.ui.tax}</Heading>
			<Choices
				items={copy.taxes.map((label, id) => ({ id, label }))}
				at={state.tax}
				onChange={(level) => {
					act(() => {
						game.setTax(level)
					})
				}}
			/>
			<Say color={COLOR.faint}>
				{copy.ui.income} +{amount(game.income)} · {copy.ui.upkeep} −
				{amount(game.upkeep)}
			</Say>

			<Heading>{copy.ui.rota}</Heading>
			<Choices
				items={copy.rota.map((label, id) => ({ id, label }))}
				at={state.rota}
				onChange={(level) => {
					act(() => {
						game.setRota(level)
					})
				}}
			/>
			<Say color={COLOR.faint}>
				{copy.ui.mood} {signed(ROTA[state.rota]!.mood)} · {copy.menus.works} ×
				{ROTA[state.rota]!.pace}
			</Say>

			<Heading>{copy.ui.people}</Heading>
			{CLASSES.map((kind) => (
				<Line key={kind} name={`${copy.classes[kind]} (${kind})`}>
					{`${amount(game.peopleOf(kind))} · ${copy.ui.hands} ${amount(workers[kind].have)} · ${copy.ui.jobs} ${amount(workers[kind].need)}`}
				</Line>
			))}

			<Heading>{copy.ui.view}</Heading>
			<Choices<Tint>
				items={[
					{ id: '', label: copy.ui.viewNone },
					{ id: 'staff', label: copy.ui.viewStaff },
					...NEEDS.filter((need) => need !== 'food' && need !== 'variety').map(
						(id) => ({ id, label: copy.needs[id] }),
					),
				]}
				at={tint}
				onChange={setTint}
			/>
		</>
	)
}

export function CouncilPanel({ game, locale, act, flyTo }: Desk) {
	const copy = GAME_COPY[locale]
	const { news } = game.state
	return (
		<>
			<Say color={COLOR.faint}>
				{fill(copy.ui.councilHint, { n: game.seats })}
			</Say>
			{SEATS.map((seat) => {
				const rank = game.rank(seat)
				return (
					<Card key={seat}>
						<Row style={s.between}>
							<Say as="strong" style={s.grow}>
								{copy.seats[seat].name}
							</Say>
							<Say color={COLOR.gold}>
								{'●'.repeat(rank)}
								{'○'.repeat(SEAT_RANKS - rank)}
							</Say>
						</Row>
						<Say color={COLOR.faint}>{copy.seats[seat].about}</Say>
						{game.seats > 0 && rank < SEAT_RANKS ? (
							<Button
								main
								label={rank ? copy.ui.raise : copy.ui.appoint}
								onPress={() => {
									act(() => game.appoint(seat))
								}}
							/>
						) : null}
					</Card>
				)
			})}
			<Heading>{copy.ui.news}</Heading>
			{news.length ? null : <Say>{copy.ui.noNews}</Say>}
			{news.toReversed().map((item, i) => (
				<Pressable
					key={`${item.day}-${item.id}-${news.length - i}`}
					disabled={!item.at}
					onPress={() => {
						flyTo(item.at!)
					}}
					style={s.news}
				>
					<Say as="small" color={COLOR.faint}>
						{1325 + Math.floor(item.day / YEAR)}
					</Say>
					<Say style={s.grow}>{newsText(item, locale)}</Say>
				</Pressable>
			))}
		</>
	)
}

/** What still keeps the city from learning something. */
function missing({ game, locale }: Pick<Desk, 'game' | 'locale'>, id: Tech) {
	const copy = GAME_COPY[locale]
	const { chapter, after, staffed, work, held } = techRule(id)
	const refusal = game.checkTech(id)
	if (!refusal || refusal === 'cost') return undefined
	if (refusal === 'done') return copy.ui.learned
	if (refusal === 'chapter') return opening(chapter, locale)
	const wanted =
		refusal === 'tech'
			? after
					?.filter((tech) => !game.has(tech))
					.map((tech) => copy.techs[tech].name)
					.join(', ')
			: refusal === 'province'
				? held && provinceRule(held).name
				: refusal === 'works'
					? (work && workName(work, locale)) ||
						(staffed && kindName(staffed, locale))
					: undefined
	return wanted ? `${copy.ui.requires}: ${wanted}` : copy.refusals[refusal]
}

export function LearningPanel({ game, locale, act }: Desk) {
	const copy = GAME_COPY[locale]
	const { research } = game.state
	const [open, setOpen] = useState<Tech>()
	const card = (id: Tech) => {
		const { cost, pays } = techRule(id)
		const { name, about, note } = copy.techs[id]
		const current = research?.id === id
		const lacks = current ? undefined : missing({ game, locale }, id)
		return (
			<Card key={id} style={lacks && open !== id ? kit.off : undefined}>
				<Row style={s.between}>
					<Pressable
						style={s.grow}
						disabled={!note}
						accessibilityRole={note ? 'button' : undefined}
						accessibilityState={note ? { expanded: open === id } : undefined}
						onPress={() => {
							setOpen(open === id ? undefined : id)
						}}
					>
						<Say as="strong">{name}</Say>
						<Say color={COLOR.faint}>{about}</Say>
					</Pressable>
					{lacks || current ? null : (
						<Button
							label={`${copy.ui.study} · ${cost}`}
							disabled={game.checkTech(id) === 'cost'}
							onPress={() => {
								act(() => game.study(id))
							}}
						/>
					)}
				</Row>
				{current ? (
					<Bar value={research.done / cost} label={copy.ui.studying} />
				) : null}
				{pays && !current && !game.has(id) ? (
					<Cost cost={pays} game={game} locale={locale} />
				) : null}
				{lacks ? <Say as="small">{lacks}</Say> : null}
				{note && open === id ? <Say>{note}</Say> : null}
			</Card>
		)
	}
	return (
		<>
			<Say color={COLOR.faint}>
				{fill(copy.ui.points, { n: amount(game.learning) })}
			</Say>
			<Heading>{copy.ui.inventions}</Heading>
			{TECH_IDS.filter((id) => copy.techs[id].note).map(card)}
			<Heading>{copy.ui.knowledge}</Heading>
			{TECH_IDS.filter((id) => !copy.techs[id].note).map(card)}
		</>
	)
}

export function TradePanel({ game, locale, act }: Desk) {
	const copy = GAME_COPY[locale]
	const { routes, stocks } = game.state
	const load = Math.round(game.load)
	return (
		<>
			<Say color={COLOR.faint}>
				{fill(copy.ui.tradeHint, {
					n: load,
					x: `${routes.length}/${game.routeSlots}`,
				})}
			</Say>
			{GOODS.map((good) => (
				<Row key={good}>
					<Icon id={good} size={18} color={COLOR.gold} />
					<View style={s.grow}>
						<Say as="strong" lines={2}>
							{copy.stocks[good]}
						</Say>
						<Say as="small" color={COLOR.faint}>
							{amount(stocks[good])} · {signed(game.rates[good])}
						</Say>
					</View>
					{(['buy', 'sell'] as const).map((way) => {
						const on = routes.some((r) => r.good === good && r.way === way)
						const price = Math.round((game.price(good, way) * load) / 10)
						return (
							<Button
								key={way}
								label={`${copy.ui[way]} ${way === 'buy' ? '−' : '+'}${price}`}
								on={on}
								disabled={!on && routes.length >= game.routeSlots}
								onPress={() => {
									act(() => {
										const rest = routes.filter((r) => r.good !== good)
										game.setRoutes(on ? rest : [...rest, { good, way }])
									})
								}}
							/>
						)
					})}
				</Row>
			))}
		</>
	)
}

function Squads({
	game,
	locale,
	act,
	chosen,
	choose,
	brief = false,
}: Desk & Command & { brief?: boolean }) {
	const copy = GAME_COPY[locale]
	const squads = mustered(game)
	const [sure, setSure] = useState<number>()
	const here = squads.filter((squad) => !squad.away).map(({ id }) => id)
	if (!squads.length) return <Say>{copy.ui.noSquads}</Say>
	return (
		<>
			<Button
				label={copy.ui.selectAll}
				disabled={!here.length}
				on={here.length > 0 && chosen.length === here.length}
				onPress={() => {
					choose(chosen.length === here.length ? [] : here)
				}}
			/>
			{squads.map((squad) => {
				const on = chosen.includes(squad.id)
				const others = chosen.filter((id) => id !== squad.id)
				const rising = game.checkRise(squad)
				return (
					<Fragment key={squad.id}>
						<Row>
							<Pressable
								accessibilityRole="checkbox"
								accessibilityLabel={copy.units[squad.unit]}
								accessibilityState={{ checked: on, disabled: squad.away }}
								disabled={squad.away}
								onPress={() => {
									choose(on ? others : [...chosen, squad.id])
								}}
								style={[
									kit.card,
									s.grow,
									on && s.chosen,
									squad.away && kit.off,
								]}
							>
								<Row style={s.between}>
									<Say as="strong" style={s.grow}>
										{copy.units[squad.unit]}
									</Say>
									<Say as="small">
										{squad.away
											? copy.ui.away
											: `${copy.ranks[rankOf(squad)]} · ${squad.men}/${unitRule(squad.unit).men}`}
									</Say>
								</Row>
								<Bar value={squad.morale / 100} label={copy.ui.morale} />
							</Pressable>
							{brief || squad.away ? null : (
								<Button
									label={
										sure === squad.id ? copy.ui.disbandSure : copy.ui.disband
									}
									onPress={() => {
										if (sure !== squad.id) {
											setSure(squad.id)
											return
										}
										choose(others)
										act(() => {
											game.disband(squad.id)
										})
									}}
								/>
							)}
						</Row>
						{brief || !(rising === undefined || rising === 'cost') ? null : (
							<Button
								label={copy.ui.rise}
								disabled={Boolean(rising)}
								onPress={() => {
									act(() => game.rise(squad))
								}}
							>
								{squad.men > unitRule('eagle').men ? (
									<Say as="small">
										{fill(copy.ui.men, {
											n: `${squad.men} → ${unitRule('eagle').men}`,
										})}
									</Say>
								) : null}
								<Cost
									cost={unitRule('eagle').cost}
									game={game}
									locale={locale}
								/>
							</Button>
						)}
					</Fragment>
				)
			})}
		</>
	)
}

export function ArmyPanel(props: Desk & Command) {
	const { game, locale, act } = props
	const copy = GAME_COPY[locale]
	return (
		<>
			<Heading>
				{`${copy.ui.squads} ${mustered(game).length}/${game.armySlots}`}
			</Heading>
			<Squads {...props} />
			<Heading>{copy.ui.recruit}</Heading>
			{UNIT_IDS.map((unit) => {
				const refusal = game.checkRecruit(unit)
				const { cost, men, skill, class: kind, chapter } = unitRule(unit)
				return (
					<Card key={unit}>
						<Row style={s.between}>
							<View style={s.grow}>
								<Say as="strong">{copy.units[unit]}</Say>
								<Say as="small" color={COLOR.faint}>
									{fill(copy.ui.men, { n: men })} · {copy.classes[kind]}
								</Say>
							</View>
							{refusal && refusal !== 'cost' ? (
								<Say as="small" color={COLOR.gold} style={s.refusal}>
									{refusal === 'chapter'
										? opening(chapter, locale)
										: refusal === 'people'
											? `${copy.refusals.people}: ${amount(game.peopleOf(kind))}/${men * 2}`
											: copy.refusals[refusal]}
								</Say>
							) : (
								<Button
									label={copy.ui.recruit}
									disabled={refusal === 'cost'}
									onPress={() => {
										act(() => game.recruit(unit))
									}}
								/>
							)}
						</Row>
						<Cost cost={cost} game={game} locale={locale} />
						<Say color={COLOR.faint}>
							{copy.skills[skill].name}: {copy.skills[skill].about}
						</Say>
					</Card>
				)
			})}
		</>
	)
}

export function EmpirePanel(props: Desk & Command) {
	const { game, locale, chosen } = props
	const copy = GAME_COPY[locale]
	const { provinces, chapter, expeditions, squads } = game.state
	const shown = PROVINCE_IDS.filter(
		(id) => provinceRule(id).chapter <= chapter + 1,
	)
	const [open, setOpen] = useState<Province | undefined>(() =>
		shown
			.filter((id) => provinces[id].status !== 'held')
			.toSorted((a, b) => provinceRule(a).strength - provinceRule(b).strength)
			.at(0),
	)
	const ours = squads
		.filter((squad) => chosen.includes(squad.id))
		.reduce((sum, squad) => sum + strengthOf(game, squad), 0)
	return (
		<>
			<EmpireMap
				game={game}
				locale={locale}
				shown={shown}
				chosen={open}
				choose={setOpen}
			/>
			{open ? <ProvinceCard {...props} id={open} /> : null}
			<Line name={copy.ui.tributaries}>{String(game.held().length)}</Line>
			<Line name={copy.ui.ours}>{amount(ours)}</Line>
			{game.allied ? (
				<Line name={copy.ui.allies}>{amount(game.allied)}</Line>
			) : null}
			{expeditions.length ? <Say>{copy.ui.marching}</Say> : null}
			<Squads {...props} brief />
		</>
	)
}

type EnvoyProps = Pick<Desk, 'game' | 'locale' | 'act'> & { id: Province }

function ProvinceCard({
	game,
	locale,
	act,
	chosen,
	choose,
	id,
}: Desk & Command & { id: Province }) {
	const copy = GAME_COPY[locale]
	const { status, loyalty, burden } = game.state.provinces[id]
	const { name, tribute, strength, flower, chapter, march } = provinceRule(id)
	const held = status === 'held'
	return (
		<Card>
			<Say as="strong">{name}</Say>
			<Say color={COLOR.faint}>
				{flower
					? copy.ui.flower
					: held && burden === 'ally'
						? copy.ui.ally
						: copy.ui[status]}
			</Say>
			{Object.keys(tribute).length ? (
				<Line name={copy.ui.tribute}>
					<Goods
						goods={Object.fromEntries(
							Object.entries(tribute).map(([good, n]) => [
								good,
								held ? Math.round(n * game.dues(id) * 10) / 10 : n,
							]),
						)}
						locale={locale}
					/>
				</Line>
			) : null}
			{held ? (
				<Line name={copy.ui.loyalty}>
					<Bar value={loyalty / 100} label={copy.ui.loyalty} />
				</Line>
			) : (
				<Line name={copy.ui.strength}>{amount(strength)}</Line>
			)}
			{held && burden !== 'ally' ? (
				<>
					<Say color={COLOR.faint}>{copy.ui.burdenHint}</Say>
					<Button
						label={burden === 'heavy' ? copy.ui.light : copy.ui.heavy}
						onPress={() => {
							act(() => {
								game.setBurden(id, burden === 'heavy' ? 'light' : 'heavy')
							})
						}}
					/>
				</>
			) : null}
			{held || flower || chapter > game.state.chapter ? null : (
				<Envoys game={game} locale={locale} act={act} id={id} />
			)}
			{held ? null : chapter > game.state.chapter ? (
				<Say as="small" color={COLOR.gold}>
					{opening(chapter, locale)}
				</Say>
			) : game.state.expeditions.some(
					(e) => e.to === id,
			  ) ? null : !game.mustered(chosen).length ? (
				<Say as="small" color={COLOR.gold}>
					{copy.ui.pickSquads}
				</Say>
			) : (
				<Button
					label={fill(copy.ui.march, { n: march })}
					disabled={Boolean(game.checkMarch(chosen, id))}
					onPress={() => {
						act(() => game.march(chosen, id))
						choose([])
					}}
				>
					<Cost cost={game.supplies(chosen, id)} game={game} locale={locale} />
				</Button>
			)}
		</Card>
	)
}

function Envoys({ game, locale, act, id }: EnvoyProps) {
	const { ui, phases } = GAME_COPY[locale]
	const { embassy: sent, prestige: renown, day } = game.state
	if (sent)
		return (
			<Say color={COLOR.gold}>
				{sent.to === id ? '' : `${provinceRule(sent.to).name}: `}
				{fill(ui.envoysOut, { n: Math.max(1, Math.ceil(sent.until - day)) })}
			</Say>
		)
	const { cost, prestige, days } = embassy(id)
	return (
		<>
			<Cost cost={cost} game={game} locale={locale} />
			{renown < prestige ? (
				<Say as="small" color={COLOR.gold}>
					{fill(ui.needsPrestige, { n: prestige })}
				</Say>
			) : null}
			<Button
				main
				label={fill(ui.embassy, { n: days })}
				disabled={Boolean(game.checkEmbassy(id))}
				onPress={() => {
					act(() => game.sendEmbassy(id))
				}}
			/>
		</>
	)
}

/** Where every good stands, and one good's comings and goings. */
export function GoodsPanel({ game, locale }: Pick<Desk, 'game' | 'locale'>) {
	const copy = GAME_COPY[locale]
	const [open, setOpen] = useState<Good>()
	return (
		<>
			<Say color={COLOR.faint}>
				{copy.ui.capacity}: {amount(game.capacity)}
			</Say>
			{(['cacao', ...GOODS] as const).map((good) => (
				<View key={good}>
					<Pressable
						accessibilityRole="button"
						accessibilityState={{ expanded: open === good }}
						disabled={good === 'cacao'}
						onPress={() => {
							if (good !== 'cacao') setOpen(open === good ? undefined : good)
						}}
						style={s.goodRow}
					>
						<Icon id={good} size={18} color={COLOR.gold} />
						<Say style={s.grow}>
							{copy.stocks[good]}
							{NAHUATL_GOODS[good] && (
								<Say as="small" color={COLOR.faint}>
									{` ${NAHUATL_GOODS[good]}`}
								</Say>
							)}
						</Say>
						<Say as="strong">{amount(game.state.stocks[good])}</Say>
						<Say as="small" color={COLOR.faint} style={s.rate}>
							{signed(game.rates[good])}
						</Say>
					</Pressable>
					{good === 'cacao' ? (
						<View style={s.inset}>
							<Say as="small" color={COLOR.faint}>
								{fill(copy.ui.quachtli, {
									n: amount(Math.floor(game.state.stocks.cacao / 100)),
								})}
							</Say>
							<Line name={copy.ui.income}>{signed(game.income)}</Line>
							{game.levies ? (
								<Line name={copy.flows.tribute}>{signed(game.levies)}</Line>
							) : null}
							{game.state.routes.length ? (
								<Line name={copy.flows.trade}>{signed(game.traded)}</Line>
							) : null}
							<Line name={copy.ui.upkeep}>{signed(-game.upkeep)}</Line>
							{game.splendour ? (
								<Line name={copy.ui.court}>
									{Math.ceil(game.splendour * 100)}%
								</Line>
							) : null}
						</View>
					) : open === good ? (
						<View style={s.inset}>
							{game
								.ledger(good)
								.toSorted((a, b) => b.amount - a.amount)
								.map(({ from, amount: count }) => (
									<Line
										key={from}
										name={
											from in copy.flows
												? copy.flows[from as keyof typeof copy.flows]
												: kindName(
														from as Parameters<typeof kindName>[0],
														locale,
													)
										}
									>
										{signed(count)}
									</Line>
								))}
						</View>
					) : null}
				</View>
			))}
		</>
	)
}

const Nahuatl = ({ word }: { word: string | undefined }) =>
	word ? <Say color={COLOR.faint}>{word}</Say> : null

function Progress({
	locale,
	kind,
	built,
	days,
}: Pick<Desk, 'locale'> & {
	kind: Building['kind']
	built: number
	days: number
}) {
	const { ui, phases } = GAME_COPY[locale]
	return (
		<>
			<Line name={fill(ui.days, { n: days })}>
				<Bar value={built} label={ui.underway} />
			</Line>
			<Say color={COLOR.faint}>{phases[phaseOf(kind, built)]}</Say>
		</>
	)
}

export function Inspector({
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
		const id = WORK_IDS.find((work) => work === mark?.id)
		const progress = id && game.state.works[id]?.progress
		if (mark)
			return (
				<>
					<Say as="title">{mark.name[locale]}</Say>
					{progress === undefined ? null : (
						<Progress
							locale={locale}
							kind="landmark"
							built={progress}
							days={game.daysLeft(id!)}
						/>
					)}
					<Say>{mark.description[locale]}</Say>
				</>
			)
		return building.kind === 'landmark' ? null : (
			<>
				<Say as="title">{kindName(building.kind, locale)}</Say>
				<Nahuatl word={NAHUATL_KINDS[building.kind]} />
				<Say>{HOUSE_NOTES[building.kind][locale]}</Say>
			</>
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
	const gauge = (name: string, value: number) => (
		<Line key={name} name={name}>
			<Bar value={value} label={name} />
		</Line>
	)
	return (
		<>
			<Say as="title">{kindName(kind, locale)}</Say>
			<Nahuatl word={NAHUATL_KINDS[kind]} />
			{built < 1 ? (
				<Progress
					locale={locale}
					kind={kind}
					built={built}
					days={game.daysToBuild(placed)}
				/>
			) : null}
			{fire ? <Say color={COLOR.red}>{copy.ui.onFire}</Say> : null}
			{sick ? (
				<Say>
					<Say as="strong" color={COLOR.red}>
						{copy.ailments[sick.id].name}.
					</Say>{' '}
					{copy.ailments[sick.id].cure}
				</Say>
			) : null}
			{game.brackish(placed) ? (
				<Say color={COLOR.gold}>{copy.ui.brackish}</Say>
			) : null}
			{kind === 'temple' ? (
				<>
					<Heading>{copy.ui.dedicated}</Heading>
					<Choices
						items={game.pantheon.map((id) => ({
							id,
							label: copy.gods[id].name,
						}))}
						at={placed.god ?? 'huitzilopochtli'}
						onChange={(god) => {
							act(() => {
								game.dedicate(placed.id, god)
							})
						}}
					/>
					<Say color={game.hasCompany(kind, placed) ? COLOR.jade : COLOR.faint}>
						{fill(copy.ui.beside, {
							x: GOD_RULES[placed.god ?? 'huitzilopochtli'].near
								.map((id) => kindName(id, locale))
								.join(' / '),
						})}{' '}
						+{Math.round(NEAR_GAIN * 100 - 100)}%
					</Say>
				</>
			) : null}
			{home && built === 1 ? (
				<>
					{gauge(
						`${copy.ui.residents} ${Math.round(people)}/${home.people}`,
						people / home.people,
					)}
					{gauge(`${copy.ui.mood} ${Math.round(mood)}`, mood / 100)}
					{(Object.keys(WANTS[home.class].needs) as Need[])
						.filter((need) => game.expects(need))
						.map((need) => gauge(copy.needs[need], game.meets(placed, need)))}
				</>
			) : null}
			{jobs && built === 1
				? gauge(
						`${copy.ui.workers} ${Math.round(staff * jobs.count)}/${jobs.count}`,
						staff,
					)
				: null}
			{why.length ? (
				<>
					<Heading>{copy.ui.reasons}</Heading>
					{why.map(({ id, points }) => (
						<Line key={id} name={copy.reasons[id]}>
							{signed(points)}
						</Line>
					))}
				</>
			) : null}
			<Facts game={game} kind={kind} locale={locale} />
			<Say color={COLOR.faint}>{HOUSE_NOTES[kind][locale]}</Say>
			<Row style={s.wrap}>
				{jobs && built === 1 ? (
					<Button
						label={paused ? copy.ui.openBuilding : copy.ui.closeBuilding}
						onPress={() => {
							act(() => {
								game.pause(placed.id)
							})
						}}
					/>
				) : null}
				<Button
					label={sure ? copy.ui.demolishSure : copy.ui.demolish}
					onPress={() => {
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
						<Goods goods={game.refund(placed.id)} locale={locale} />
					) : null}
				</Button>
			</Row>
		</>
	)
}

export function ShopPanel({
	shop,
	locale,
	onOpen,
}: Pick<Desk, 'locale'> & { shop: Shop; onOpen: (id: PackId) => void }) {
	const copy = APP_COPY[locale]
	const wallet = useWallet()
	return (
		<>
			{shop.note ? <Say color={COLOR.gold}>{copy[shop.note]}</Say> : null}
			{PACK_IDS.map((id) => {
				const owned = wallet?.packs[id] ?? 0
				const price = shop.priceOf(id)
				return (
					<Card key={id}>
						<Row style={s.between}>
							<View style={s.grow}>
								<Say as="strong">{copy.packs[id].name}</Say>
								<Say color={COLOR.faint}>{copy.packs[id].about}</Say>
							</View>
							{shop.buying === id ? (
								<ActivityIndicator color={COLOR.gold} />
							) : (
								<Button
									main={!owned}
									label={price ? `${copy.buy} · ${price}` : copy.buy}
									disabled={!price || Boolean(shop.buying)}
									onPress={() => {
										shop.buy(id)
									}}
								/>
							)}
						</Row>
						<Goods sign goods={PACKS[id]} locale={locale} />
						{owned ? (
							<Row style={s.between}>
								<Say color={COLOR.gold}>{fill(copy.owned, { n: owned })}</Say>
								<Button
									main
									label={copy.open}
									onPress={() => {
										onOpen(id)
									}}
								/>
							</Row>
						) : null}
					</Card>
				)
			})}
		</>
	)
}

const s = StyleSheet.create({
	wrap: { flexWrap: 'wrap' },
	between: { justifyContent: 'space-between' },
	grow: { flex: 1 },
	vitals: { justifyContent: 'space-around' },
	vital: { alignItems: 'center', gap: 2 },
	news: { flexDirection: 'row', gap: 10, minHeight: 32, alignItems: 'center' },
	chosen: { backgroundColor: 'rgba(232, 182, 76, 0.28)' },
	refusal: { maxWidth: 150, textAlign: 'right' },
	goodRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 10,
		minHeight: 44,
	},
	rate: { width: 52, textAlign: 'right' },
	inset: { paddingLeft: 28, paddingBottom: 6 },
})
