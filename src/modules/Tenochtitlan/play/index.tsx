import {
	IconBook,
	IconBowl,
	IconBuildingMonument,
	IconHome,
	IconLogout,
	IconMap,
	IconMaximize,
	IconPlant2,
	IconPlayerPause,
	IconPlayerPlay,
	IconPlayerTrackNext,
	IconRotate,
	IconScale,
	IconSchool,
	IconShield,
	IconShip,
	IconSwords,
	IconTree,
	IconUsers,
	IconVolume,
	IconVolumeOff,
	IconX,
} from '@tabler/icons-react'
import type { Icon } from '@tabler/icons-react'
import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react'

import type { Locale } from '@/lib/i18n'
import { TENOCHTITLAN_COPY } from '@/lib/tenochtitlan/copy'
import {
	GAME_COPY,
	rulerOf,
	veintena,
	yearName,
} from '@/lib/tenochtitlan/game/copy'
import type { Menu, Step } from '@/lib/tenochtitlan/game/copy'
import { CONDITIONS } from '@/lib/tenochtitlan/game/council'
import { provinceRule } from '@/lib/tenochtitlan/game/provinces'
import {
	BUILDINGS,
	CHAPTERS,
	GOODS,
	rule,
	unitRule,
} from '@/lib/tenochtitlan/game/rules'
import type { GameBuilding, Good } from '@/lib/tenochtitlan/game/rules'
import type { Game, News, Refusal, State } from '@/lib/tenochtitlan/game/sim'
import { mustered, order, spendSkill } from '@/lib/tenochtitlan/game/war'
import { groupBy } from '@/lib/tenochtitlan/group'
import type { Building, Rect } from '@/lib/tenochtitlan/world'

import type { Label, Pick, TenochtitlanScene, View } from '../scene'
import type { Overlay, Tile } from '../scene/overlay'

import { PetitionDialog, TermsDialog } from './Decisions'
import Dialog from './Dialog'
import Inspector from './Inspector'
import MenuPanel from './Menus'
import type { Tint, Tool } from './Menus'
import {
	amount,
	Bar,
	besideText,
	Cost,
	fill,
	goalText,
	kindName,
	Ledger,
	newsText,
	signed,
	StockIcon,
} from './parts'
import type { Desk } from './parts'
import { writeSave } from './save'
import { NEWS_CUES, play, setSilent, silent } from './sound'
import * as s from './styles.css'

const MENUS: Record<Menu, Icon> = {
	homes: IconHome,
	food: IconPlant2,
	crafts: IconBowl,
	life: IconUsers,
	beauty: IconTree,
	war: IconShield,
	land: IconMap,
	works: IconBuildingMonument,
	learning: IconSchool,
	trade: IconShip,
	army: IconSwords,
	empire: IconBook,
	city: IconScale,
}
const SPEEDS = [
	[1, IconPlayerPlay],
	[3, IconPlayerTrackNext],
	[8, IconPlayerTrackNext],
] as const
const FOUNDING: View = { x: -330, z: 20, distance: 430, heading: 62, pitch: 36 }
const LEVELS = ['#d64533', '#e5a93a', '#4caf6a'] as const
const TOAST_SECONDS = 9

/** Steps out from where the pointer is, nearest first. */
const NUDGES = [-6, -4, -2, 0, 2, 4, 6]
	.flatMap((dx) => [-6, -4, -2, 0, 2, 4, 6].map((dz) => [dx, dz] as const))
	.toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b))

/** The free site nearest to a point, or why there is none. */
function siteAt(
	game: Game,
	kind: GameBuilding,
	x: number,
	z: number,
	angle: number,
): { rect: Rect; refusal: Refusal | undefined } {
	const { w, d } = BUILDINGS[kind]
	const at = { x: Math.round(x), z: Math.round(z), w, d, angle }
	for (const [dx, dz] of NUDGES) {
		const rect = { ...at, x: at.x + dx, z: at.z + dz }
		const refusal = game.check(kind, rect)
		if (!refusal || refusal === 'cost') return { rect, refusal }
		if (refusal === 'chapter') break
	}
	return { rect: at, refusal: game.check(kind, at) }
}

const STEPS: [Step, Menu, (game: Game) => boolean][] = [
	['homes', 'homes', (game) => count(game, 'hut', 'house') >= 5],
	[
		'food',
		'food',
		(game) => count(game, 'fishery') > 0 && count(game, 'farm') > 0,
	],
	[
		'wood',
		'crafts',
		(game) => count(game, 'woodyard') > 0 && count(game, 'stoneyard') > 0,
	],
	['water', 'life', (game) => count(game, 'fountain') > 0],
	['faith', 'life', (game) => count(game, 'temple') > 0],
	['market', 'crafts', (game) => count(game, 'tianquiztli') > 0],
	['land', 'land', ({ state }) => state.blocks.length > 2],
	['temple', 'works', ({ state }) => Boolean(state.works['templo-mayor'])],
]
const count = (game: Game, ...kinds: GameBuilding[]) =>
	game.state.buildings.filter((b) => kinds.includes(b.kind)).length

/** How far a building is felt. */
function reachOf(kind: GameBuilding) {
	const { serves, charm, near } = rule(kind)
	return serves?.radius ?? charm?.radius ?? near?.radius
}

type Engine = { game: Game; scene: TenochtitlanScene; overlay: Overlay }

export default function Play({
	locale,
	state,
	onLeave,
	onFullscreen,
}: {
	locale: Locale
	state: State
	onLeave: () => void
	onFullscreen: () => void
}) {
	const copy = GAME_COPY[locale]
	const canvas = useRef<HTMLCanvasElement>(null)
	const tags = useRef(new Map<number, HTMLElement>())
	const pointer = useRef<{ x: number; y: number }>(undefined)
	const [engine, setEngine] = useState<Engine>()
	const [failed, setFailed] = useState(false)
	const [, redraw] = useReducer((n: number) => n + 1, 0)
	const [speed, setSpeed] = useState(1)
	const [paused, setPaused] = useState(false)
	const [menu, setMenu] = useState<Menu>()
	const [tool, setTool] = useState<Tool>()
	// oxlint-disable-next-line react/hook-use-state -- decided once
	const [wide] = useState(
		() => state.chapter === 0 || (innerWidth > 760 && innerHeight > 500),
	)
	const [angle, setAngle] = useState(0)
	const [tint, setTint] = useState<Tint>('')
	const [chosen, setChosen] = useState<number[]>([])
	const [building, setBuilding] = useState<Building>()
	/** The letter that lies open; the game waits meanwhile. */
	const [letter, setLetter] = useState<
		'story' | 'petition' | 'terms' | undefined
	>(state.day === 0 ? 'story' : undefined)
	const [good, setGood] = useState<Good>()
	const [company, setCompany] = useState(false)
	const [mute, setMute] = useState(silent)
	const [refusal, setRefusal] = useState<Refusal>()
	const [toasts, setToasts] = useState<{ item: News; until: number }[]>([])
	const clock = useRef({ ui: 0, save: 0, seconds: 0, seen: state.news.at(-1) })

	const act: Desk['act'] = (deed) => {
		const no = deed() ?? undefined
		setRefusal(no)
		if (no) play('refuse')
		redraw()
	}
	const flyTo: Desk['flyTo'] = ([x, z], distance = 190) => {
		engine?.scene.flyTo({ x, z, distance, heading: 52, pitch: 36 })
	}
	const hold = (next: Tool | undefined) => {
		setTool(next)
		setRefusal(undefined)
		if (next) {
			setMenu(undefined)
			setBuilding(undefined)
			setChosen([])
			engine?.scene.select(undefined)
		}
	}
	const inspect = (next: Building | undefined) => {
		setBuilding(next)
		engine?.scene.select(next)
		if (next) {
			setMenu(undefined)
			setGood(undefined)
		}
	}

	const command = (at: Pick) => {
		if (!engine || !at.point) return
		order(engine.game, chosen, at.point.x, at.point.z)
	}
	const onPick = useEffectEvent((at: Pick) => {
		if (!engine) return
		const { game } = engine
		if (!tool) {
			if (chosen.length) command(at)
			else inspect(at.building)
			return
		}
		if (!at.point) return
		const { x, z } = at.point
		if (tool.type === 'claim')
			act(() => game.claim(game.land.blockAt(x, z), tool.use))
		else {
			const { rect } = siteAt(game, tool.kind, x, z, angle)
			act(() => {
				const no = game.build(tool.kind, rect.x, rect.z, angle)
				if (!no) play('build')
				return no
			})
		}
	})
	const onOrder = useEffectEvent((at: Pick) => {
		if (tool) hold(undefined)
		else command(at)
	})

	/** What the map is coloured by just now. */
	const tiles = ({ game, scene }: Engine): Tile[] => {
		if (tool?.type === 'claim') {
			const at = pointer.current
			const point = at && scene.spot(at.x, at.y)
			const over = point ? game.land.blockAt(point.x, point.z) : -1
			return game.plan.blocks.flatMap((block, index) => {
				const no = game.checkClaim(index)
				if (no && no !== 'cost') return []
				return {
					x: (block.x0 + block.x1) / 2,
					z: (block.z0 + block.z1) / 2,
					w: block.x1 - block.x0,
					d: block.z1 - block.z0,
					angle: 0,
					y: 1.8,
					color: index === over ? '#fff0b8' : '#d99a1c',
				}
			})
		}
		const serves =
			tool?.type === 'build' ? rule(tool.kind).serves?.need : undefined
		const near = tool?.type === 'build' && !serves && rule(tool.kind).near
		if (near)
			return game.state.buildings
				.filter(({ kind, built }) => built === 1 && near.kinds.includes(kind))
				.map(({ x, z, angle: turn, kind }) => {
					const { w, d } = BUILDINGS[kind]
					return { x, z, w, d, angle: turn, y: 2.5, color: '#d99a1c' }
				})
		const shown = serves ?? tint
		if (!shown) return []
		return game.state.buildings.flatMap((placed) => {
			const { home, jobs, w, d } = BUILDINGS[placed.kind] as ReturnType<
				typeof rule
			>
			if (placed.built < 1) return []
			if (shown === 'staff' ? !jobs : !home) return []
			const met = shown === 'staff' ? placed.staff : game.meets(placed, shown)
			const { x, z } = placed
			const color = LEVELS[met < 0.34 ? 0 : met < 0.67 ? 1 : 2]
			return { x, z, w, d, angle: placed.angle, y: 2.5, color }
		})
	}

	const drawSite = ({ game, scene, overlay }: Engine) => {
		const at = pointer.current
		const point =
			tool?.type === 'build' && at ? scene.spot(at.x, at.y) : undefined
		if (!point || tool?.type !== 'build') {
			overlay.setGhost(undefined)
			const placed = building && game.byWorld(building.id)
			const reach = placed && reachOf(placed.kind)
			overlay.setRing(
				placed && reach
					? { x: placed.x, z: placed.z, radius: reach }
					: undefined,
			)
			return
		}
		const { rect, refusal: no } = siteAt(
			game,
			tool.kind,
			point.x,
			point.z,
			angle,
		)
		const y = game.world.groundAt(rect.x, rect.z)?.top ?? 1.5
		overlay.setGhost({ ...rect, kind: tool.kind, y, allowed: !no })
		setCompany(game.hasCompany(tool.kind, rect))
		const radius = reachOf(tool.kind)
		overlay.setRing(radius ? { x: rect.x, z: rect.z, radius } : undefined)
	}

	const onFrame = useEffectEvent((seconds: number, labels: Label[]) => {
		if (!engine) return
		const { game, overlay } = engine
		if (!paused && !letter) game.tick(seconds * speed)
		overlay.drawSquads(game.state.squads)
		labels.length = 0
		for (const squad of game.state.squads) {
			const element = tags.current.get(squad.id)
			if (element)
				labels.push({ element, x: squad.x, y: 9, z: squad.z, major: true })
		}
		const now = clock.current
		now.seconds += seconds
		if (tool) drawSite(engine)
		if (now.seconds < now.ui) return
		now.ui = now.seconds + 0.25
		if (!tool) drawSite(engine)
		overlay.setTiles(tiles(engine))
		overlay.setFires(game.state.buildings.filter((b) => b.fire))

		const { news } = game.state
		const fresh = news.slice(now.seen ? news.lastIndexOf(now.seen) + 1 : 0)
		now.seen = news.at(-1)
		if (fresh.some(({ id }) => id === 'raid')) setSpeed(1)
		const cue = fresh.map(({ id }) => NEWS_CUES[id]).find(Boolean)
		if (cue) play(cue)
		if (fresh.length || toasts.some(({ until }) => until < now.seconds))
			setToasts(
				[
					...toasts,
					...fresh.map((item) => ({
						item,
						until: now.seconds + TOAST_SECONDS,
					})),
				]
					.filter(({ until }) => until > now.seconds)
					.slice(-4),
			)
		if (now.seconds > now.save) {
			now.save = now.seconds + 30
			writeSave(game.state)
		}
		redraw()
	})

	const onKey = useEffectEvent((event: KeyboardEvent) => {
		if (event.metaKey || event.ctrlKey || event.altKey) return
		if (
			event.target instanceof Element &&
			event.target.closest('dialog, select')
		)
			return
		if (event.code === 'Escape') {
			if (tool) hold(undefined)
			else if (chosen.length) setChosen([])
			else {
				setMenu(undefined)
				inspect(undefined)
			}
		} else if (event.code === 'KeyX') setAngle(angle + Math.PI / 2)
		else if (
			event.code === 'Space' &&
			!(event.target instanceof HTMLButtonElement)
		) {
			event.preventDefault()
			setPaused(!paused)
		}
	})

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller
		let stop: (() => void) | undefined
		void (async () => {
			try {
				const [{ createScene }, { createOverlay }, { buildCity }, { Game }] =
					await Promise.all([
						import('../scene'),
						import('../scene/overlay'),
						import('@/lib/tenochtitlan/city'),
						import('@/lib/tenochtitlan/game/sim'),
					])
				if (signal.aborted || !canvas.current) return
				const plan = buildCity()
				const game = new Game(plan, state)
				const labels: Label[] = []
				const scene = await createScene(
					canvas.current,
					{ ...plan, world: game.world },
					{
						hour: 15.6,
						view: FOUNDING,
						still: matchMedia('(prefers-reduced-motion: reduce)').matches,
						labels,
						onPick,
						onOrder,
						onFrame: (seconds) => {
							onFrame(seconds, labels)
						},
						signal,
					},
				)
				if (signal.aborted) {
					scene.dispose()
					return
				}
				const overlay = createOverlay(scene.stage, game.world)
				const save = () => {
					writeSave(game.state)
				}
				addEventListener('pagehide', save, { signal })
				document.addEventListener('visibilitychange', save, { signal })
				addEventListener('keydown', onKey, { signal })
				stop = () => {
					save()
					overlay.dispose()
					scene.dispose()
				}
				setEngine({ game, scene, overlay })
			} catch (error) {
				if (signal.aborted) return
				console.error('Tenochtitlan game failed', error)
				setFailed(true)
			}
		})()
		return () => {
			controller.abort()
			stop?.()
		}
	}, [state])

	const step = STEPS.find((entry) => engine && !entry[2](engine.game))
	const day = state.day
	const year = 1325 + Math.floor(day / 365)
	const chapter = CHAPTERS[state.chapter]!
	const near = tool?.type === 'build' ? rule(tool.kind).near : undefined
	const desk = engine && { game: engine.game, locale, act, flyTo }

	return (
		<div className={s.game}>
			{/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the keyboard moves the camera */}
			<canvas
				ref={canvas}
				className={s.canvas}
				tabIndex={0}
				data-tool={tool?.type}
				onPointerMove={(event) => {
					if (event.pointerType !== 'touch')
						pointer.current = { x: event.clientX, y: event.clientY }
				}}
				onPointerLeave={() => {
					pointer.current = undefined
				}}
			>
				{TENOCHTITLAN_COPY[locale].canvas}
			</canvas>

			<div className={s.tags}>
				{state.squads
					.filter((squad) => !squad.away)
					.map((squad) => (
						<button
							key={squad.id}
							ref={(element) => {
								if (element) tags.current.set(squad.id, element)
								return () => {
									tags.current.delete(squad.id)
								}
							}}
							type="button"
							className={s.tag}
							data-side={squad.side}
							aria-pressed={chosen.includes(squad.id)}
							onClick={(event) => {
								if (squad.side === 'enemy') {
									if (engine) order(engine.game, chosen, squad.x, squad.z)
									return
								}
								hold(undefined)
								const others = event.shiftKey ? chosen : []
								setChosen(
									chosen.includes(squad.id)
										? chosen.filter((id) => id !== squad.id)
										: [...others, squad.id],
								)
							}}
						>
							{copy.units[squad.unit]} {squad.men}
							<Bar
								value={
									squad.health /
									(unitRule(squad.unit).hp * unitRule(squad.unit).men)
								}
								label={copy.units[squad.unit]}
							/>
						</button>
					))}
			</div>

			{desk ? null : (
				<output className={s.loading}>
					{failed ? copy.failed : TENOCHTITLAN_COPY[locale].loading}
					{failed ? (
						<button type="button" className={s.primary} onClick={onLeave}>
							{copy.ui.close}
						</button>
					) : null}
				</output>
			)}

			{desk && engine ? (
				<>
					<header className={s.top}>
						<ul className={s.stocks}>
							{(['cacao', ...GOODS] as const).map((id) => (
								<li
									key={id}
									title={copy.stocks[id]}
									data-low={
										(engine.game.rates[id] < -0.5 && state.stocks[id] < 40) ||
										undefined
									}
								>
									<button
										type="button"
										aria-pressed={id === good}
										onClick={() => {
											hold(undefined)
											inspect(undefined)
											// Cacao is taxes and pay, which the council menu shows.
											if (id === 'cacao') setMenu('city')
											else setGood(id === good ? undefined : id)
										}}
									>
										<StockIcon id={id} locale={locale} />
										{amount(state.stocks[id], locale)}
										<small>{signed(engine.game.rates[id], locale)}</small>
									</button>
								</li>
							))}
						</ul>
						<dl className={s.vitals}>
							{(
								[
									[
										'population',
										`${amount(engine.game.people, locale)}/${amount(engine.game.room, locale)}`,
									],
									['mood', amount(engine.game.mood, locale)],
									['favour', amount(state.favour, locale)],
									['prestige', amount(state.prestige, locale)],
									['unrest', amount(state.unrest, locale)],
								] as const
							).map(([id, value]) => (
								<div key={id}>
									<dt>{id === 'population' ? copy.ui.people : copy.ui[id]}</dt>
									<dd>{value}</dd>
								</div>
							))}
							<div className={s.date}>
								<dt>
									{veintena(day)} · {rulerOf(year)}
								</dt>
								<dd>
									{year} · {yearName(year)}
								</dd>
							</div>
						</dl>
						<div className={s.pace}>
							<button
								type="button"
								className={s.round}
								aria-label={copy.ui.pause}
								aria-pressed={paused}
								onClick={() => {
									setPaused(!paused)
								}}
							>
								<IconPlayerPause size={18} />
							</button>
							{SPEEDS.map(([pace, Shape]) => (
								<button
									key={pace}
									type="button"
									className={s.round}
									aria-label={`${copy.ui.speed} ${pace}×`}
									aria-pressed={!paused && speed === pace}
									onClick={() => {
										setPaused(false)
										setSpeed(pace)
									}}
								>
									{pace === 1 ? <Shape size={18} /> : `${pace}×`}
								</button>
							))}
							<button
								type="button"
								className={`${s.round} ${s.roomy}`}
								aria-label={mute ? copy.ui.silence : copy.ui.sound}
								title={mute ? copy.ui.silence : copy.ui.sound}
								onClick={() => {
									setSilent(!mute)
									setMute(!mute)
								}}
							>
								{mute ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}
							</button>
							{document.fullscreenEnabled ? (
								<button
									type="button"
									className={s.round}
									aria-label={copy.ui.fullscreen}
									onClick={onFullscreen}
								>
									<IconMaximize size={18} />
								</button>
							) : null}
							<button
								type="button"
								className={s.round}
								aria-label={copy.leave}
								title={copy.leave}
								onClick={onLeave}
							>
								<IconLogout size={18} />
							</button>
						</div>
					</header>

					<aside className={s.side}>
						<details open={wide} className={s.box}>
							<summary>
								{chapter.year} · {copy.chapters[state.chapter]?.title}
							</summary>
							{state.won ? <p>{copy.ui.won}</p> : null}
							{(['goals', 'extra'] as const).map((list) => (
								<ul
									key={list}
									className={s.goals}
									aria-label={copy.ui[list === 'goals' ? 'goals' : 'extras']}
								>
									{chapter[list].map((goal, i) => {
										const { now, of } = engine.game.progress(goal)
										const met =
											now >= of ||
											(list === 'extra' && state.extras.includes(i))
										return (
											<li
												key={goalText(goal, locale)}
												data-met={met || undefined}
											>
												<span>{goalText(goal, locale)}</span>
												<span>
													{met
														? '✓'
														: `${amount(Math.min(now, of), locale)}/${amount(of, locale)}`}
												</span>
											</li>
										)
									})}
								</ul>
							))}
							{engine.game.ready ? (
								<button
									type="button"
									className={s.primary}
									onClick={() => {
										act(() => {
											engine.game.advance()
										})
										setLetter('story')
										play('reign')
									}}
								>
									{copy.ui.nextReign}
								</button>
							) : null}
							{engine.game.conditions.size ? (
								<ul className={s.moods} aria-label={copy.ui.conditions}>
									{[...engine.game.conditions].map((id) => (
										<li
											key={id}
											title={copy.conditions[id].about}
											data-bad={!CONDITIONS[id] || undefined}
										>
											{copy.conditions[id].name}
										</li>
									))}
								</ul>
							) : null}
							{state.chapter === 0 && step ? (
								<div className={s.step}>
									<p>{copy.steps[step[0]]}</p>
									<button
										type="button"
										className={s.action}
										onClick={() => {
											hold(undefined)
											inspect(undefined)
											setMenu(step[1])
										}}
									>
										{copy.menus[step[1]]}
									</button>
								</div>
							) : null}
						</details>
						<ul className={s.calls}>
							{state.verdicts?.[0] ? (
								<li>
									<button
										type="button"
										onClick={() => {
											setLetter('terms')
										}}
									>
										{fill(copy.ui.settle, {
											x: provinceRule(state.verdicts[0]).name,
										})}
									</button>
								</li>
							) : null}
							{state.petition ? (
								<li>
									<button
										type="button"
										onClick={() => {
											setLetter('petition')
										}}
									>
										{copy.petitions[state.petition.id].title}
										<small>
											{fill(copy.ui.waits, {
												n: Math.max(1, Math.ceil(state.petition.until - day)),
											})}
										</small>
									</button>
								</li>
							) : null}
							{engine.game.seats > 0 ? (
								<li>
									<button
										type="button"
										onClick={() => {
											hold(undefined)
											inspect(undefined)
											setMenu('city')
										}}
									>
										{fill(copy.ui.councilHint, { n: engine.game.seats })}
									</button>
								</li>
							) : null}
						</ul>
						<ul className={s.alerts} hidden={Boolean(menu)}>
							{engine.game
								.alerts()
								.slice(0, 5)
								.map(({ id, at, count: n = 0 }) => (
									<li key={id}>
										<button
											type="button"
											disabled={!at}
											onClick={() => {
												if (at) flyTo(at)
												if (id in copy.needs) setTint(id as Tint)
											}}
										>
											{copy.alerts[id].replace('{n}', String(n))}
										</button>
									</li>
								))}
						</ul>
						{building ? (
							<section className={s.box}>
								<button
									type="button"
									className={s.close}
									aria-label={copy.ui.close}
									onClick={() => {
										inspect(undefined)
									}}
								>
									<IconX size={18} />
								</button>
								<Inspector
									key={building.id}
									{...desk}
									building={building}
									onGone={() => {
										inspect(undefined)
									}}
								/>
							</section>
						) : null}
						{good && !building ? (
							<section className={s.box}>
								<button
									type="button"
									className={s.close}
									aria-label={copy.ui.close}
									onClick={() => {
										setGood(undefined)
									}}
								>
									<IconX size={18} />
								</button>
								<Ledger good={good} game={engine.game} locale={locale} />
							</section>
						) : null}
					</aside>

					<output className={s.toasts}>
						{toasts.map(({ item, until }) => (
							<button
								key={`${item.id}-${item.about}-${until}`}
								type="button"
								disabled={!item.at}
								onClick={() => {
									if (item.at) flyTo(item.at)
								}}
							>
								{newsText(item, locale)}
							</button>
						))}
					</output>

					<footer className={s.bottom}>
						{menu ? (
							<section
								key={menu}
								className={s.menu}
								aria-label={copy.menus[menu]}
							>
								<h2>{copy.menus[menu]}</h2>
								<button
									type="button"
									className={s.close}
									aria-label={copy.ui.close}
									onClick={() => {
										setMenu(undefined)
									}}
								>
									<IconX size={18} />
								</button>
								<MenuPanel
									{...desk}
									menu={menu}
									setTool={hold}
									chosen={chosen}
									choose={setChosen}
									tint={tint}
									setTint={setTint}
								/>
							</section>
						) : null}
						{refusal ? (
							<output className={s.refusal}>{copy.refusals[refusal]}</output>
						) : null}
						{tool ? (
							<div className={s.bar}>
								{tool.type === 'build' ? (
									<>
										<strong>{kindName(tool.kind, locale)}</strong>
										<Cost
											cost={rule(tool.kind).cost}
											game={engine.game}
											locale={locale}
										/>
										{near ? (
											<span
												data-met={company || undefined}
												className={s.beside}
											>
												{company ? '✓ ' : ''}
												{besideText(tool.kind, locale)} +{near.gain}
												{rule(tool.kind).home ? '' : '%'}
											</span>
										) : null}
										<span className={s.mouse}>{copy.ui.place}</span>
										<span className={s.touch}>{copy.ui.placeTouch}</span>
										<button
											type="button"
											className={s.round}
											aria-label={copy.ui.turn}
											onClick={() => {
												setAngle(angle + Math.PI / 2)
											}}
										>
											<IconRotate size={18} />
										</button>
									</>
								) : (
									<>
										<strong>{copy.uses[tool.use].name}</strong>
										<Cost
											cost={engine.game.claimCost}
											game={engine.game}
											locale={locale}
										/>
										<span>{copy.ui.claimHint}</span>
									</>
								)}
								<button
									type="button"
									className={s.action}
									onClick={() => {
										hold(undefined)
									}}
								>
									{copy.ui.cancel}
								</button>
							</div>
						) : null}
						{chosen.length && !menu ? (
							<div className={s.bar}>
								<span>{copy.ui.orderHint}</span>
								{[
									...groupBy(
										mustered(engine.game).filter(
											({ id, away }) => chosen.includes(id) && !away,
										),
										({ unit }) => unit,
									),
								].map(([unit, squads]) => {
									const { name, about } = copy.skills[unitRule(unit).skill]
									const rest = Math.min(...squads.map((q) => q.rest))
									return (
										<button
											key={unit}
											type="button"
											className={s.action}
											title={about}
											disabled={rest > 0}
											onClick={() => {
												act(() => {
													for (const { id } of squads)
														spendSkill(engine.game, id)
												})
											}}
										>
											{copy.units[unit]}
											{squads.length > 1 ? ` ×${squads.length}` : ''}: {name}
											{rest > 0 ? ` ${Math.ceil(rest)}` : ''}
										</button>
									)
								})}
							</div>
						) : null}
						<nav className={s.dock} aria-label={copy.ui.build}>
							{(Object.entries(MENUS) as [Menu, Icon][]).map(([id, Shape]) => (
								<button
									key={id}
									type="button"
									aria-pressed={menu === id}
									aria-label={copy.menus[id]}
									title={copy.menus[id]}
									onClick={() => {
										hold(undefined)
										inspect(undefined)
										setMenu(menu === id ? undefined : id)
									}}
								>
									<Shape size={22} />
								</button>
							))}
						</nav>
					</footer>

					{letter === 'story' ? (
						<Dialog
							label={copy.chapters[state.chapter]!.title}
							onClose={() => {
								setLetter(undefined)
							}}
						>
							<h2>
								{state.won ? copy.ui.won : copy.chapters[state.chapter]!.title}
							</h2>
							<p>
								{state.won
									? copy.ui.wonStory
									: copy.chapters[state.chapter]!.story}
							</p>
							<button
								type="button"
								className={s.primary}
								onClick={() => {
									setLetter(undefined)
								}}
							>
								{copy.continue}
							</button>
						</Dialog>
					) : null}
					{letter === 'petition' ? (
						<PetitionDialog
							{...desk}
							onClose={() => {
								setLetter(undefined)
							}}
						/>
					) : null}
					{letter === 'terms' ? (
						<TermsDialog
							{...desk}
							onClose={() => {
								setLetter(undefined)
							}}
						/>
					) : null}
				</>
			) : null}
		</div>
	)
}
