import { buildCity } from '@city/city'
import { groupBy } from '@city/group'
import type { Portrait } from '@city/life'
import type { Building, Rect } from '@city/world'
import * as Haptics from 'expo-haptics'
import { useKeepAwake } from 'expo-keep-awake'
import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react'
import {
	AppState,
	BackHandler,
	Pressable,
	ScrollView,
	StyleSheet,
	useWindowDimensions,
	View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { Drawing, Rank, Report, Tile } from './city/protocol'
import { omenAt } from './game/chronicle'
import { GAME_COPY } from './game/copy'
import type { Menu } from './game/copy'
import { FIELD_LOT } from './game/land'
import { provinceRule } from './game/provinces'
import { BUILDINGS, CHAPTERS, GOODS, rule, unitRule } from './game/rules'
import type { GameBuilding } from './game/rules'
import { Game } from './game/sim'
import type { News, Refusal, State } from './game/sim'
import { lessonOf } from './game/tutorial'
import { mustered, order, spendSkill } from './game/war'
import { PACKS } from './shop/packs'
import type { PackId } from './shop/packs'
import type { Shop } from './shop/useShop'
import {
	NEWS_CUES,
	play,
	playAt,
	score,
	setSilent,
	setUnsung,
	silent,
	unsung,
} from './sound'
import type { CityLink } from './Start'
import { openPack, writeSave } from './store'
import BuildSheet from './ui/BuildSheet'
import type { BuildTab, Tool } from './ui/BuildSheet'
import { APP_COPY } from './ui/copy'
import GodsPanel from './ui/GodsPanel'
import type { IconId } from './ui/icons'
import {
	Button,
	COLOR,
	Cost,
	Facts,
	Icon,
	Round,
	Row,
	Say,
	Tabs,
} from './ui/kit'
import type { Desk } from './ui/kit'
import { PetitionLetter, StoryLetter, TermsLetter } from './ui/Letters'
import {
	ArmyPanel,
	CityPanel,
	CouncilPanel,
	EmpirePanel,
	GoalsPanel,
	GoodsPanel,
	Inspector,
	LearningPanel,
	ShopPanel,
	TradePanel,
} from './ui/Panels'
import type { Tint } from './ui/Panels'
import { Profile } from './ui/PersonNotes'
import {
	amount,
	besideText,
	fill,
	goalText,
	kindName,
	newsText,
	signed,
} from './ui/words'

const SPEEDS = [1, 3, 8]
// Told apart by those who confuse red and green.
const LEVELS = ['#d64533', '#e5a93a', '#3b82c4'] as const
const TOAST_SECONDS = 7
/** Julian day of the first day of 1325. */
const FOUNDED = 2_205_047
/** Width of the column of notes on the left. */
const SIDE = 250

const CITY_TABS = [
	'city',
	'gods',
	'goods',
	'trade',
	'empire',
	'learning',
	'council',
] as const
const WAR_TABS = ['army'] as const
type Panel =
	| (typeof CITY_TABS)[number]
	| (typeof WAR_TABS)[number]
	| 'goals'
	| 'shop'
	| 'menu'

/** The one thing that lies open over the city. */
type Open =
	| { type: 'sheet' }
	| { type: 'panel'; panel: Panel }
	| { type: 'building'; building: Building }
	/** `next` is the relative asked for, until the page tells of them. */
	| { type: 'person'; person: Portrait; next?: string }
	| { type: 'tool'; tool: Tool }

/** Steps out from the point aimed at, nearest first. */
const STRIDES = [-12, -9, -6, -4, -2, 0, 2, 4, 6, 9, 12]
const NUDGES = STRIDES.flatMap((dx) =>
	STRIDES.map((dz) => [dx, dz] as const),
).toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b))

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

/** The nearest site a building may take on the land held, searched coarsely. */
function nearestSite(
	game: Game,
	kind: GameBuilding,
	x: number,
	z: number,
	angle: number,
): [x: number, z: number] | undefined {
	const { w, d } = BUILDINGS[kind]
	const far = (a: number, b: number) => Math.hypot(a - x, b - z)
	const blocks = [...game.land.claimed.keys()]
		.map((index) => game.plan.blocks[index]!)
		.map((b) => ({ b, gap: far((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) }))
		.toSorted((a, b) => a.gap - b.gap)
	// ponytail: only the nearest blocks, or a full city would hold up the frame.
	for (const { b } of blocks.slice(0, 30)) {
		const spots: [x: number, z: number][] = []
		for (let i = Math.ceil(b.x0) + 5; i < b.x1; i += 5)
			for (let j = Math.ceil(b.z0) + 5; j < b.z1; j += 5) spots.push([i, j])
		const found = spots
			.toSorted((p, q) => far(...p) - far(...q))
			.find(([i, j]) => {
				const no = game.check(kind, { x: i, z: j, w, d, angle })
				return !no || no === 'cost'
			})
		if (found) return found
	}
	return undefined
}

function tilesOf(
	game: Game,
	tool: Tool | undefined,
	tint: Tint,
	over: number,
): Tile[] {
	if (tool?.type === 'claim')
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
	const { serves, near, makes } =
		tool?.type === 'build' ? rule(tool.kind) : { serves: undefined }
	if (makes?.site === 'fields')
		return [...game.land.claimed].flatMap(([index, use]) => {
			if (use !== 'fields') return []
			const { x0, x1, z0, z1 } = game.plan.blocks[index]!
			const x = (x0 + x1) / 2
			const z = (z0 + z1) / 2
			const ground = { x, z, w: FIELD_LOT, d: z1 - z0, angle: 0 }
			return { ...ground, y: 1.8, color: '#d99a1c' }
		})
	if (near && !serves)
		return game.state.buildings
			.filter(({ kind, built }) => built === 1 && near.kinds.includes(kind))
			.map(({ x, z, angle, kind }) => {
				const { w, d } = BUILDINGS[kind]
				return { x, z, w, d, angle, y: 2.5, color: '#d99a1c' }
			})
	const shown = serves?.need ?? tint
	if (!shown) return []
	return game.state.buildings.flatMap((placed) => {
		const { home, jobs } = rule(placed.kind)
		if (placed.built < 1) return []
		if (shown === 'staff' ? !jobs : !home) return []
		const met = shown === 'staff' ? placed.staff : game.meets(placed, shown)
		const { x, z, angle } = placed
		const { w, d } = BUILDINGS[placed.kind]
		const color = LEVELS[met < 0.34 ? 0 : met < 0.67 ? 1 : 2]
		return { x, z, w, d, angle, y: 2.5, color }
	})
}

export default function Play({
	locale,
	send,
	listen,
	state,
	shop,
	onLeave,
}: CityLink & { state: State; shop: Shop; onLeave: () => void }) {
	const copy = GAME_COPY[locale]
	const app = APP_COPY[locale]
	const insets = useSafeAreaInsets()
	const screen = useWindowDimensions()
	useKeepAwake()

	const [game, setGame] = useState<Game>()
	const [status, setStatus] = useState<'loading' | 'shown' | 'failed'>(
		'loading',
	)
	const [, redraw] = useReducer((n: number) => n + 1, 0)
	const [speed, setSpeed] = useState(1)
	const [paused, setPaused] = useState(false)
	const [open, setOpen] = useState<Open>()
	const [tab, setTab] = useState<BuildTab>('homes')
	const [angle, setAngle] = useState(0)
	const [details, setDetails] = useState(false)
	const [tint, setTint] = useState<Tint>('')
	const [picked, setChosen] = useState<number[]>([])
	const chosen = picked.filter((id) => state.squads.some((s) => s.id === id))
	/** The game waits while a letter lies open. */
	const [letter, setLetter] = useState<
		'story' | 'petition' | 'terms' | undefined
	>(state.day === 0 ? 'story' : undefined)
	const [mute, setMute] = useState(silent)
	const [songless, setSongless] = useState(unsung)
	const [refusal, setRefusal] = useState<Refusal>()
	const [toasts, setToasts] = useState<{ item: News; until: number }[]>([])
	/** The point of the city under the aim. */
	const [aim, setAim] = useState<{ x: number; z: number }>()
	const clock = useRef({
		seconds: 0,
		ui: 0,
		save: 30,
		ranks: 0,
		seen: state.news.at(-1),
	})
	/** A tool just opened, and its first site is still to be found. */
	const seeking = useRef(false)
	/** What the page draws now, so that only changes cross over. */
	const drawn = useRef<Partial<Record<keyof Drawing, string>>>({})

	const tool = open?.type === 'tool' ? open.tool : undefined
	const waits =
		paused ||
		Boolean(letter) ||
		(open?.type === 'panel' && ['shop', 'menu'].includes(open.panel)) ||
		// A first reign leaves time to read.
		(state.chapter === 0 && Boolean(open) && !tool)

	const act: Desk['act'] = (deed) => {
		const no = deed() ?? undefined
		setRefusal(no)
		if (no) {
			play('refuse')
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
		}
		redraw()
	}
	const flyTo: Desk['flyTo'] = ([x, z], distance = 190) => {
		send({ type: 'fly', view: { x, z, distance, heading: 52, pitch: 36 } })
	}
	const show = (next: Open | undefined) => {
		setOpen(next)
		setRefusal(undefined)
		setDetails(false)
		seeking.current = next?.type === 'tool'
		if (next?.type === 'tool') setChosen([])
		if (next?.type === 'person' && !state.tutor?.met) game?.teach('met')
		send({
			type: 'select',
			id: next?.type === 'building' ? next.building.id : null,
		})
		send({
			type: 'follow',
			id: next?.type === 'person' ? next.person.id : null,
		})
		send({
			type: 'aim',
			at:
				next?.type === 'tool'
					? { x: screen.width / 2, y: screen.height * 0.45 }
					: null,
		})
	}
	const showMenu = (menu: Menu) => {
		if (
			menu === 'learning' ||
			menu === 'trade' ||
			menu === 'army' ||
			menu === 'empire' ||
			menu === 'city'
		)
			show({ type: 'panel', panel: menu })
		else {
			setTab(menu)
			show({ type: 'sheet' })
		}
	}
	const draw = (next: Drawing) => {
		const news = (Object.keys(next) as (keyof Drawing)[]).filter((key) => {
			const text = JSON.stringify(next[key])
			if (drawn.current[key] === text) return false
			drawn.current[key] = text
			return true
		})
		if (news.length)
			send({
				type: 'draw',
				drawing: Object.fromEntries(news.map((key) => [key, next[key]])),
			})
	}

	const site =
		game && aim && tool?.type === 'build'
			? siteAt(game, tool.kind, aim.x, aim.z, angle)
			: undefined
	const block =
		game && aim && tool?.type === 'claim' ? game.land.blockAt(aim.x, aim.z) : -1
	const blocked =
		site?.refusal ??
		(tool?.type === 'claim' ? game?.checkClaim(block) : undefined)

	const confirm = () => {
		if (!game || !tool) return
		const taught = lessonOf(game)
		act(() => {
			const no =
				tool.type === 'claim'
					? game.claim(block, tool.use)
					: site && game.build(tool.kind, site.rect.x, site.rect.z, angle)
			if (!no) {
				play('build')
				void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
			}
			return no
		})
		const next = lessonOf(game)
		if (next?.aim === taught?.aim) return
		if (next?.menu) showMenu(next.menu)
		else show(undefined)
	}

	const drawPlan = () => {
		if (!game) return
		const placed =
			open?.type === 'building' ? game.byWorld(open.building.id) : undefined
		const kind = tool?.type === 'build' ? tool.kind : placed?.kind
		const spot = site?.rect ?? placed
		const radius = kind && game.reach(kind)
		draw({
			tiles: tilesOf(game, tool, tint, block),
			ghost:
				site && tool?.type === 'build'
					? {
							...site.rect,
							kind: tool.kind,
							y: game.world.groundAt(site.rect.x, site.rect.z)?.top ?? 1.5,
							allowed: !site.refusal,
						}
					: null,
			ring: spot && radius ? { x: spot.x, z: spot.z, radius } : null,
			fires: game.state.buildings
				.filter((b) => b.fire)
				.map(({ x, z }) => ({ x, z })),
		})
	}
	useEffect(() => {
		if (status === 'shown') send({ type: 'pace', pace: waits ? 0 : 1 })
	}, [status, waits])
	const war = state.squads.some(({ side, away }) => side === 'enemy' && !away)
	useEffect(() => {
		score(war ? 'war' : 'city')
	}, [war])
	const year = game?.year
	useEffect(() => {
		if (status === 'shown' && year) send({ type: 'year', year })
	}, [status, year])
	/** Ten days pass as one, so that the page is not told of every day. */
	const tenth = game && Math.floor(state.day / 10)
	useEffect(() => {
		if (status !== 'shown' || !game || tenth === undefined) return
		const spell = omenAt(game.year, game.dayOfYear)
		send({
			type: 'date',
			date: FOUNDED + Math.floor((state.day * 365.25) / 365),
			...(spell && { spell }),
		})
	}, [status, tenth])
	// The plan follows every redraw, which comes four times a second at least.
	useEffect(drawPlan)

	const onReport = useEffectEvent((report: Report) => {
		switch (report.type) {
			case 'shown':
			case 'failed': {
				setStatus(report.type)
				break
			}
			case 'aim': {
				const { x, z } = report
				setAim({ x, z })
				if (!seeking.current || !game || !tool) return
				seeking.current = false
				if (tool.type !== 'build') return
				const no = siteAt(game, tool.kind, x, z, angle).refusal
				if (!no || no === 'cost' || no === 'chapter') return
				const found = nearestSite(game, tool.kind, x, z, angle)
				if (found) flyTo(found, 120)
				break
			}
			case 'rank': {
				const squad = state.squads.find(({ id }) => id === report.id)
				if (!squad || !game) return
				if (squad.side === 'enemy') order(game, chosen, squad.x, squad.z)
				else {
					show(undefined)
					setChosen(
						chosen.includes(squad.id)
							? chosen.filter((id) => id !== squad.id)
							: [...chosen, squad.id],
					)
				}
				break
			}
			case 'pick': {
				if (!game) return
				if (tool) send({ type: 'aim', at: report.screen })
				else if (chosen.length && !open) {
					if (report.point) order(game, chosen, report.point.x, report.point.z)
				} else {
					const { person, building } = report
					if (building && !person) playAt(building)
					show(
						person
							? { type: 'person', person }
							: building && { type: 'building', building },
					)
					const { x, y } = report.screen
					// The panel takes the right half.
					if ((person || building) && x > screen.width * 0.4)
						send({ type: 'slide', from: [x, y], to: [screen.width / 4, y] })
				}
				break
			}
			case 'person': {
				if (
					open?.type === 'person' &&
					(open.next ?? open.person.id) === report.person.id
				)
					setOpen({ type: 'person', person: report.person })
			}
		}
	})

	const onFrame = useEffectEvent((seconds: number) => {
		if (!game || status !== 'shown') return
		if (!waits) game.tick(seconds * speed)
		const now = clock.current
		now.seconds += seconds
		if (now.seconds >= now.ranks) {
			now.ranks = now.seconds + 1 / 30
			draw({
				ranks: state.squads
					.filter((squad) => !squad.away)
					.map((squad): Rank => {
						const { hp, men } = unitRule(squad.unit)
						return {
							id: squad.id,
							unit: squad.unit,
							side: squad.side,
							x: Math.round(squad.x * 10) / 10,
							z: Math.round(squad.z * 10) / 10,
							men: squad.men,
							facing: Math.round((squad.facing ?? 0) * 100) / 100,
							marching: squad.path.length > 0,
							name: copy.units[squad.unit],
							health: Math.round((squad.health / (hp * men)) * 50) / 50,
							chosen: chosen.includes(squad.id),
						}
					}),
			})
		}
		if (now.seconds < now.ui) return
		now.ui = now.seconds + 0.25
		if (!state.tutor?.off && !lessonOf(game)) game.teach('off')
		const { news } = state
		const fresh = news.slice(now.seen ? news.lastIndexOf(now.seen) + 1 : 0)
		now.seen = news.at(-1)
		if (fresh.some(({ id }) => id === 'raid')) setSpeed(1)
		const cue = fresh.map(({ id }) => NEWS_CUES[id]).find(Boolean)
		if (cue) play(cue)
		if (fresh.length || toasts.some(({ until }) => until < now.seconds))
			setToasts(
				[
					...toasts,
					...fresh
						// Several a year, and the chronicle has them.
						.filter(({ id }) => id !== 'feast')
						.map((item) => ({
							item,
							until: now.seconds + TOAST_SECONDS,
						})),
				]
					.filter(({ until }) => until > now.seconds)
					.slice(-2),
			)
		if (now.seconds > now.save) {
			now.save = now.seconds + 30
			writeSave(state)
		}
		redraw()
	})

	// Android's own way back: out of what is open, then out of the game.
	const onBack = useEffectEvent(() => {
		if (open) show(undefined)
		else onLeave()
		return true
	})
	useEffect(() => {
		const back = BackHandler.addEventListener('hardwareBackPress', onBack)
		return () => {
			back.remove()
		}
	}, [])

	useEffect(() => {
		listen.current = (report) => {
			onReport(report)
		}
		let frame = 0
		let last = performance.now()
		// After the loading note is on the screen: raising the city holds the thread.
		const start = setTimeout(() => {
			// Before the rules touch it, so that the page raises the same city.
			const snapshot = JSON.parse(JSON.stringify(state)) as State
			let made: Game
			try {
				made = new Game(buildCity(), state)
			} catch (error) {
				console.error('Tenochtitlan save failed', error)
				setStatus('failed')
				return
			}
			send({ type: 'show', locale, state: snapshot })
			made.world.onChange((change) => {
				send({ type: 'world', change })
			})
			setGame(made)
			const turn = (time: number) => {
				frame = requestAnimationFrame(turn)
				onFrame(Math.min(0.1, (time - last) / 1000))
				last = time
			}
			frame = requestAnimationFrame(turn)
		}, 60)
		const away = AppState.addEventListener('change', (next) => {
			if (next !== 'active') writeSave(state)
		})
		return () => {
			listen.current = null
			clearTimeout(start)
			cancelAnimationFrame(frame)
			away.remove()
			writeSave(state)
		}
	}, [])

	if (!game || status !== 'shown')
		return (
			<View style={s.loading}>
				<Say as="title">{status === 'failed' ? copy.failed : app.loading}</Say>
				{status === 'failed' ? (
					<Button main label={copy.ui.close} onPress={onLeave} />
				) : null}
			</View>
		)

	const edge = {
		left: Math.max(insets.left, 12),
		right: Math.max(insets.right, 12),
		bottom: Math.max(insets.bottom, 10),
	}
	const desk: Desk = { game, locale, act, flyTo }
	const lesson = lessonOf(game)
	const goal = CHAPTERS[state.chapter]!.goals.map((item) => ({
		name: goalText(item, locale),
		...game.progress(item),
	})).find(({ now, of }) => now < of)
	const calls: { icon: IconId; text: string; onPress: () => void }[] = []
	const verdict = state.verdicts?.[0]
	if (verdict)
		calls.push({
			icon: 'war',
			text: fill(copy.ui.settle, { x: provinceRule(verdict).name }),
			onPress() {
				setLetter('terms')
			},
		})
	if (state.petition)
		calls.push({
			icon: 'letter',
			text: `${copy.petitions[state.petition.id].title} · ${fill(copy.ui.days, { n: Math.max(1, Math.ceil(state.petition.until - state.day)) })}`,
			onPress() {
				setLetter('petition')
			},
		})
	if (state.wish)
		calls.push({
			icon: 'favour',
			text: fill(copy.news.wish, { x: copy.gods[state.wish.god].name }),
			onPress() {
				show({ type: 'panel', panel: 'gods' })
			},
		})
	for (const { id, at, count: n = 0 } of game.alerts())
		calls.push({
			icon: id === 'enemy' ? 'war' : 'unrest',
			text: copy.alerts[id].replace('{n}', String(n)),
			onPress() {
				if (at) flyTo(at)
				if (id in copy.needs) setTint(id as Tint)
				if (id === 'favour') show({ type: 'panel', panel: 'gods' })
				if (id === 'cacao') show({ type: 'panel', panel: 'goods' })
				if (id === 'timber') show({ type: 'panel', panel: 'trade' })
			},
		})
	const panel = open?.type === 'panel' ? open.panel : undefined
	const near = tool?.type === 'build' ? rule(tool.kind).near : undefined
	const company =
		site && tool?.type === 'build' && game.hasCompany(tool.kind, site.rect)
	const reignOver = game.ready
	const panelWidth =
		panel || open?.type === 'building' || open?.type === 'person'
			? Math.min(
					(panel === 'empire' ? 460 : 390) + insets.right,
					screen.width * 0.75,
				)
			: 0
	const armed =
		state.squads.length > 0 || state.chapter > 0 || game.armySlots > 0
	const notes = (
		<>
			{toasts.slice(panelWidth ? -1 : 0).map(({ item, until }) => (
				<Pressable
					key={`${item.id}-${item.about}-${until}`}
					accessibilityLiveRegion="polite"
					disabled={!item.at}
					onPress={() => {
						flyTo(item.at!)
					}}
					style={s.toast}
				>
					<Say as="strong">{newsText(item, locale)}</Say>
				</Pressable>
			))}
			{refusal && !tool ? (
				<View style={s.toast}>
					<Say as="strong" color={COLOR.red}>
						{copy.refusals[refusal]}
					</Say>
				</View>
			) : null}
		</>
	)

	return (
		<View style={StyleSheet.absoluteFill} pointerEvents="box-none">
			<View
				style={[s.top, { left: edge.left, right: edge.right }]}
				pointerEvents="box-none"
			>
				<View style={s.stocks}>
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={s.stockRow}
					>
						{(
							[
								'cacao',
								...GOODS.filter(
									(id) =>
										state.stocks[id] >= 0.5 || Math.abs(game.rates[id]) >= 0.05,
								),
							] as const
						).map((id) => {
							const low = game.rates[id] < -0.5 && state.stocks[id] < 40
							return (
								<Pressable
									key={id}
									accessibilityRole="button"
									accessibilityLabel={`${copy.stocks[id]} ${amount(state.stocks[id])}, ${signed(game.rates[id])}`}
									onPress={() => {
										show({ type: 'panel', panel: 'goods' })
									}}
									style={s.stock}
								>
									<Icon
										id={id}
										size={17}
										color={low ? COLOR.red : COLOR.gold}
									/>
									<View>
										<Say
											as="small"
											color={low ? COLOR.red : COLOR.paper}
											style={s.stockCount}
										>
											{amount(state.stocks[id])}
											{low ? ' !' : ''}
										</Say>
										<Say as="small" color={COLOR.faint} style={s.stockRate}>
											{signed(game.rates[id])}
										</Say>
									</View>
								</Pressable>
							)
						})}
					</ScrollView>
				</View>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={`${copy.ui.people} ${amount(game.people)}/${amount(game.room)}, ${copy.ui.mood} ${game.people ? amount(game.mood) : '–'}`}
					onPress={() => {
						show({ type: 'panel', panel: 'city' })
					}}
					style={s.people}
				>
					<Icon id="life" size={17} color={COLOR.gold} />
					<Say as="small" style={s.stockCount}>
						{amount(game.people)}/{amount(game.room)}
					</Say>
					<Icon
						id="mood"
						size={17}
						color={game.mood < 34 ? COLOR.red : COLOR.gold}
					/>
					<Say as="small" style={s.stockCount}>
						{game.people ? amount(game.mood) : '–'}
					</Say>
				</Pressable>
				<Round
					icon={paused ? 'play' : 'pause'}
					label={copy.ui.pause}
					on={paused}
					onPress={() => {
						setPaused(!paused)
					}}
				/>
				<Round
					icon="play"
					text={`${speed}×`}
					label={`${copy.ui.speed} ${speed}×`}
					onPress={() => {
						setPaused(false)
						setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)
					}}
				/>
				<Round
					icon="menu"
					label={app.settings}
					onPress={() => {
						show({ type: 'panel', panel: 'menu' })
					}}
				/>
			</View>

			<View style={[s.side, { left: edge.left }]} pointerEvents="box-none">
				{tool ? null : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={`${copy.ui.goals}: ${copy.chapters[state.chapter]!.title}`}
						onPress={() => {
							show({ type: 'panel', panel: 'goals' })
						}}
						style={[s.chip, reignOver && s.chipMain]}
					>
						<Icon
							id="goals"
							size={17}
							color={reignOver ? COLOR.ink : COLOR.gold}
						/>
						<View style={s.chipText}>
							<Say
								as="strong"
								lines={1}
								color={reignOver ? COLOR.ink : COLOR.paper}
							>
								{reignOver
									? copy.ui[
											CHAPTERS[state.chapter + 1] ? 'nextReign' : 'finish'
										]
									: `${game.year} · ${copy.chapters[state.chapter]!.title}`}
							</Say>
							{goal && !lesson ? (
								<Say as="small" color={COLOR.faint} lines={1}>
									{goal.name} {amount(goal.now)}/{amount(goal.of)}
								</Say>
							) : null}
						</View>
					</Pressable>
				)}
				{lesson ? (
					<View style={[s.chip, s.lesson]}>
						<Pressable
							accessibilityRole="button"
							disabled={Boolean(tool)}
							onPress={() => {
								if (lesson.menu) showMenu(lesson.menu)
								else show(undefined)
							}}
							style={s.lessonText}
						>
							<Say as="small">{copy.steps[lesson.id]}</Say>
						</Pressable>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={`${app.skip}: ${app.tutorial}`}
							hitSlop={{ top: 14, bottom: 14, right: 12 }}
							onPress={() => {
								act(() => {
									game.teach('off')
								})
							}}
						>
							<Say as="small" color={COLOR.gold}>
								{app.skip}
							</Say>
						</Pressable>
					</View>
				) : null}
				{tint && !tool ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={`${copy.ui.close}: ${tint === 'staff' ? copy.ui.viewStaff : copy.needs[tint]}`}
						onPress={() => {
							setTint('')
						}}
						style={s.chip}
					>
						<Say as="small" style={s.chipText}>
							{tint === 'staff' ? copy.ui.viewStaff : copy.needs[tint]}
						</Say>
						<Icon id="close" size={16} color={COLOR.gold} />
					</Pressable>
				) : null}
				{tool || open?.type === 'sheet'
					? null
					: calls
							.slice(0, 4 - (lesson ? 1 : 0) - (tint ? 1 : 0))
							.map(({ icon, text, onPress }) => (
								<Pressable
									key={text}
									accessibilityRole="button"
									onPress={onPress}
									style={s.chip}
								>
									<Icon id={icon} size={16} color={COLOR.gold} />
									<Say as="small" lines={2} style={s.chipText}>
										{text}
									</Say>
								</Pressable>
							))}
				{panelWidth ? notes : null}
			</View>

			{panelWidth ? null : (
				<View
					style={[
						s.toasts,
						{ top: 60, left: edge.left + SIDE + 12, right: edge.right },
					]}
					pointerEvents="box-none"
				>
					{notes}
				</View>
			)}

			{open || chosen.length ? null : (
				<View style={[s.dock, { right: edge.right, bottom: edge.bottom }]}>
					{armed ? (
						<Round
							icon="war"
							label={copy.menus.army}
							size={52}
							onPress={() => {
								show({ type: 'panel', panel: 'army' })
							}}
						/>
					) : null}
					<Round
						icon="city"
						label={copy.menus.city}
						size={52}
						badge={game.seats > 0}
						onPress={() => {
							show({
								type: 'panel',
								panel: game.seats > 0 ? 'council' : 'city',
							})
						}}
					/>
					<Round
						main
						icon="build"
						label={copy.ui.build}
						size={64}
						hint={Boolean(lesson?.menu)}
						onPress={() => {
							show({ type: 'sheet' })
						}}
					/>
				</View>
			)}

			{open?.type === 'sheet' ? (
				<View
					style={[
						s.sheet,
						{
							paddingLeft: edge.left,
							paddingRight: edge.right,
							paddingBottom: insets.bottom / 2,
						},
					]}
				>
					<BuildSheet
						{...desk}
						lesson={lesson}
						tab={tab}
						onTab={setTab}
						onClose={() => {
							show(undefined)
						}}
						hold={(next) => {
							show({ type: 'tool', tool: next })
						}}
					/>
				</View>
			) : null}

			{tool ? (
				<View
					style={[
						s.bar,
						{ left: edge.left, right: edge.right, bottom: edge.bottom },
					]}
				>
					<Round
						icon="close"
						label={copy.ui.cancel}
						size={52}
						onPress={() => {
							show({ type: 'sheet' })
						}}
					/>
					<View style={s.plan}>
						{details && tool.type === 'build' ? (
							<ScrollView style={s.details}>
								<Facts game={game} kind={tool.kind} locale={locale} />
							</ScrollView>
						) : null}
						<Row style={s.planRow}>
							<Say as="strong">
								{tool.type === 'build'
									? kindName(tool.kind, locale)
									: copy.uses[tool.use].name}
							</Say>
							<Cost
								cost={
									tool.type === 'build' ? rule(tool.kind).cost : game.claimCost
								}
								game={game}
								locale={locale}
							/>
							{tool.type === 'build' ? (
								<Pressable
									accessibilityRole="button"
									accessibilityState={{ expanded: details }}
									hitSlop={14}
									onPress={() => {
										setDetails(!details)
									}}
								>
									<Say as="strong" color={COLOR.gold}>
										{app.info}
									</Say>
								</Pressable>
							) : null}
						</Row>
						{blocked ? (
							<Say as="small" color={COLOR.red}>
								{tool.type === 'claim' && blocked === 'land'
									? copy.ui.claimHint
									: copy.refusals[blocked]}
							</Say>
						) : (
							<>
								{near && state.buildings.length ? null : (
									<Say as="small" color={COLOR.faint}>
										{tool.type === 'build'
											? copy.ui.placeTouch
											: copy.ui.claimHint}
									</Say>
								)}
								{near ? (
									<Say as="small" color={company ? COLOR.jade : COLOR.faint}>
										{company ? '✓ ' : ''}
										{besideText(
											(tool as { kind: GameBuilding }).kind,
											locale,
										)}{' '}
										+{near.gain}
										{rule((tool as { kind: GameBuilding }).kind).home
											? ''
											: '%'}
									</Say>
								) : null}
							</>
						)}
					</View>
					{tool.type === 'build' ? (
						<Round
							icon="turn"
							label={copy.ui.turn}
							size={52}
							onPress={() => {
								setAngle(angle + Math.PI / 2)
							}}
						/>
					) : null}
					<Round
						main
						icon="check"
						label={tool.type === 'build' ? copy.ui.build : copy.ui.claim}
						size={64}
						hint={
							lesson?.aim === (tool.type === 'build' ? tool.kind : tool.use)
						}
						disabled={Boolean(blocked) || !aim}
						onPress={confirm}
					/>
				</View>
			) : null}

			{chosen.length && !open ? (
				<View
					style={[
						s.bar,
						{ left: edge.left, right: edge.right, bottom: edge.bottom },
					]}
				>
					<View style={s.plan}>
						<Say as="small" color={COLOR.faint}>
							{app.order}
						</Say>
						<Row style={s.planRow}>
							{[
								...groupBy(
									mustered(game).filter(
										({ id, away }) => chosen.includes(id) && !away,
									),
									({ unit }) => unit,
								),
							].map(([unit, squads]) => {
								const { name } = copy.skills[unitRule(unit).skill]
								const rest = Math.min(...squads.map((squad) => squad.rest))
								return (
									<Button
										key={unit}
										label={`${copy.units[unit]}${squads.length > 1 ? ` ×${squads.length}` : ''}: ${name}${rest > 0 ? ` ${Math.ceil(rest)}` : ''}`}
										disabled={rest > 0}
										onPress={() => {
											act(() => {
												for (const { id } of squads) spendSkill(game, id)
											})
										}}
									/>
								)
							})}
						</Row>
					</View>
					<Button
						label={copy.ui.selectAll}
						style={s.solid}
						onPress={() => {
							setChosen(
								mustered(game)
									.filter(({ away }) => !away)
									.map(({ id }) => id),
							)
						}}
					/>
					<Button
						main
						label={app.cancelOrder}
						onPress={() => {
							setChosen([])
						}}
					/>
				</View>
			) : null}

			{panelWidth ? (
				<View
					style={[
						s.panel,
						{
							width: panelWidth,
							paddingRight: edge.right,
						},
					]}
				>
					<Tabs
						compact
						tabs={(CITY_TABS.some((id) => id === panel)
							? CITY_TABS
							: WAR_TABS.some((id) => id === panel)
								? WAR_TABS
								: []
						).map((id) => ({
							id,
							icon: TAB_ICONS[id],
							label:
								id === 'council'
									? copy.ui.council
									: id === 'gods'
										? copy.ui.gods
										: id === 'goods'
											? copy.ui.summary
											: copy.menus[id],
						}))}
						at={panel as (typeof CITY_TABS)[number]}
						onChange={(id) => {
							show({ type: 'panel', panel: id })
						}}
					>
						<Round
							icon="close"
							label={copy.ui.close}
							onPress={() => {
								show(undefined)
							}}
						/>
					</Tabs>
					<ScrollView
						key={
							open?.type === 'person' ? open.person.id : (panel ?? 'building')
						}
						contentContainerStyle={[s.body, { paddingBottom: edge.bottom + 8 }]}
					>
						{open?.type === 'building' ? (
							<Inspector
								key={open.building.id}
								{...desk}
								building={open.building}
								onGone={() => {
									show(undefined)
								}}
							/>
						) : null}
						{open?.type === 'person' ? (
							<Profile
								key={open.person.id}
								{...desk}
								person={open.person}
								onFollow={(id) => {
									setOpen({ ...open, next: id })
									send({ type: 'follow', id })
								}}
							/>
						) : null}
						{panel === 'goals' ? (
							<GoalsPanel
								{...desk}
								onReign={() => {
									act(() => {
										game.advance()
									})
									show(undefined)
									setLetter('story')
									play('reign')
								}}
							>
								{lesson ? <Say>{copy.steps[lesson.id]}</Say> : null}
							</GoalsPanel>
						) : null}
						{panel === 'city' ? (
							<CityPanel {...desk} tint={tint} setTint={setTint} />
						) : null}
						{panel === 'gods' ? <GodsPanel {...desk} /> : null}
						{panel === 'council' ? <CouncilPanel {...desk} /> : null}
						{panel === 'goods' ? <GoodsPanel {...desk} /> : null}
						{panel === 'trade' ? <TradePanel {...desk} /> : null}
						{panel === 'learning' ? <LearningPanel {...desk} /> : null}
						{panel === 'army' ? (
							<ArmyPanel {...desk} chosen={chosen} choose={setChosen} />
						) : null}
						{panel === 'empire' ? (
							<EmpirePanel {...desk} chosen={chosen} choose={setChosen} />
						) : null}
						{panel === 'shop' ? (
							<ShopPanel
								shop={shop}
								locale={locale}
								onOpen={(id: PackId) => {
									act(() => {
										openPack(id, state, () => {
											game.receive(PACKS[id])
										})
									})
									play('good')
								}}
							/>
						) : null}
						{panel === 'menu' ? (
							<>
								<Say as="title">{app.settings}</Say>
								<Button
									label={mute ? copy.ui.silence : copy.ui.sound}
									onPress={() => {
										setSilent(!mute)
										setMute(!mute)
									}}
								/>
								<Button
									label={songless ? copy.ui.noMusic : copy.ui.music}
									disabled={mute}
									onPress={() => {
										setUnsung(!songless)
										setSongless(!songless)
									}}
								/>
								<Button
									label={app.shop}
									onPress={() => {
										show({ type: 'panel', panel: 'shop' })
									}}
								/>
								<Button
									label={app.tutorial}
									onPress={() => {
										game.teach('again')
										show(undefined)
									}}
								/>
								<Button main label={copy.leave} onPress={onLeave} />
							</>
						) : null}
					</ScrollView>
				</View>
			) : null}

			{letter === 'story' ? (
				<StoryLetter
					{...desk}
					onClose={() => {
						setLetter(undefined)
					}}
				/>
			) : null}
			{letter === 'petition' ? (
				<PetitionLetter
					{...desk}
					onClose={() => {
						setLetter(undefined)
					}}
				/>
			) : null}
			{letter === 'terms' ? (
				<TermsLetter
					{...desk}
					onClose={() => {
						setLetter(undefined)
					}}
				/>
			) : null}
		</View>
	)
}

const TAB_ICONS = {
	city: 'city',
	gods: 'favour',
	council: 'letter',
	goods: 'trade',
	trade: 'cacao',
	learning: 'learning',
	army: 'army',
	empire: 'empire',
} as const satisfies Record<string, IconId>

const s = StyleSheet.create({
	loading: {
		...StyleSheet.absoluteFill,
		alignItems: 'center',
		justifyContent: 'center',
		gap: 16,
		backgroundColor: COLOR.ink,
	},
	top: {
		position: 'absolute',
		top: 8,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
	},
	stocks: {
		flex: 1,
		height: 44,
		borderRadius: 22,
		backgroundColor: COLOR.glass,
		overflow: 'hidden',
	},
	stockRow: { paddingHorizontal: 12, gap: 4 },
	stock: {
		height: 44,
		minWidth: 58,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 5,
	},
	stockCount: { fontSize: 13, fontWeight: '700' },
	stockRate: { marginTop: -2 },
	people: {
		height: 44,
		paddingHorizontal: 12,
		borderRadius: 22,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 5,
		backgroundColor: COLOR.glass,
	},
	side: {
		position: 'absolute',
		top: 60,
		width: SIDE,
		gap: 6,
		alignItems: 'flex-start',
	},
	chip: {
		minHeight: 44,
		maxWidth: SIDE,
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 22,
		borderCurve: 'continuous',
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		backgroundColor: COLOR.glass,
	},
	chipMain: { backgroundColor: COLOR.gold },
	chipText: { flexShrink: 1 },
	lesson: { borderWidth: 1.5, borderColor: COLOR.gold },
	lessonText: { flexShrink: 1, minHeight: 32, justifyContent: 'center' },
	toasts: {
		position: 'absolute',
		gap: 6,
		alignItems: 'center',
	},
	toast: {
		minHeight: 40,
		justifyContent: 'center',
		paddingHorizontal: 16,
		paddingVertical: 8,
		borderRadius: 20,
		backgroundColor: COLOR.glass,
	},
	dock: {
		position: 'absolute',
		flexDirection: 'row',
		alignItems: 'flex-end',
		gap: 10,
	},
	sheet: {
		position: 'absolute',
		left: 0,
		right: 0,
		bottom: 0,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		borderCurve: 'continuous',
		backgroundColor: COLOR.ink,
	},
	bar: {
		position: 'absolute',
		flexDirection: 'row',
		alignItems: 'flex-end',
		justifyContent: 'center',
		gap: 10,
	},
	plan: {
		flexShrink: 1,
		minHeight: 52,
		justifyContent: 'center',
		paddingHorizontal: 16,
		paddingVertical: 8,
		gap: 4,
		borderRadius: 20,
		borderCurve: 'continuous',
		backgroundColor: COLOR.glass,
	},
	planRow: { flexWrap: 'wrap', columnGap: 14 },
	details: { maxHeight: 150, width: 320 },
	solid: { backgroundColor: COLOR.glass },
	panel: {
		position: 'absolute',
		top: 0,
		right: 0,
		bottom: 0,
		paddingLeft: 16,
		paddingTop: 8,
		backgroundColor: COLOR.ink,
	},
	body: { gap: 10, paddingTop: 6 },
})
