/// <reference lib="dom" />
import { buildCity } from '@city/city'
import { TOWNS } from '@city/data'
import type { Locale } from '@city/locale'
import { CITY, LABELS, PLACES, START_HOUR } from '@city/places'
import type { View } from '@city/places'
import { createScene } from '@city/scene'
import type { Label, Pick, TenochtitlanScene } from '@city/scene'
import { loadAssets } from '@city/scene/assets'
import type { Building, World, WorldChange } from '@city/world'
import { Vector3 } from 'three'

import { rule } from '../game/rules'
import type { GameBuilding } from '../game/rules'
import { Game } from '../game/sim'
import type { State } from '../game/sim'

import { createOverlay } from './overlay'
import type { Drawing, Order, Rank, Report } from './protocol'

declare const FILES: Record<string, string>
declare const CARVER: string

const FOUNDING: View = { x: -330, z: 20, distance: 430, heading: 62, pitch: 36 }
/** Radians a second that the city turns behind the start menu. */
const DRIFT = 0.012

const canvas = document.querySelector('canvas')!
const layer = document.querySelector('main')!
const report = (message: Report) => {
	;(
		window as unknown as {
			ReactNativeWebView: { postMessage: (text: string) => void }
		}
	).ReactNativeWebView.postMessage(JSON.stringify(message))
}
const fail = (error: unknown) => {
	report({
		type: 'failed',
		message:
			error instanceof Error ? (error.stack ?? error.message) : String(error),
	})
}

const assets = loadAssets((name) => fetch(FILES[name]!))

/** Set by scripts/city.ts. */
declare const SIMULATOR: boolean

function servesOf({ kind, landmark }: Building, playing: boolean) {
	if (landmark === 'market') return { need: 'market', radius: 190 }
	if (playing && kind !== 'landmark') return rule(kind as GameBuilding).serves
	return kind === 'temple' ? { need: 'faith', radius: 280 } : undefined
}

/** One city on the screen, until the next takes its place. */
async function open(locale: Locale, state: State | undefined) {
	const plan = buildCity()
	// The same rules raise the same city from the same save, ids included.
	const game = state && new Game(plan, state)
	const world = game?.world ?? plan.world
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches
	const labels: Label[] = []
	let scene: TenochtitlanScene | undefined
	let overlay: ReturnType<typeof createOverlay> | undefined
	let closed = false
	let drifting = !state && !still
	let aim: { x: number; y: number } | null = null
	let aimed = ''
	let following: string | undefined
	let watched = 0
	let heard = 0
	let ranks: Rank[] = []
	const tags = new Map<number, HTMLElement>()

	const tag = (className: string, text: string, onTap?: () => void) => {
		const element = document.createElement(onTap ? 'button' : 'span')
		element.className = className
		element.append(text)
		if (onTap) element.addEventListener('click', onTap)
		layer.append(element)
		return element
	}
	if (!state)
		for (const { id, x, y, z, major = false } of LABELS) {
			const place = PLACES.find((item) => item.id === id)
			const element = place
				? tag('place', place.name[locale], () => {
						drifting = false
						report({ type: 'place', id })
					})
				: tag(
						'town',
						TOWNS.find((town) => `town-${town.id}` === id)?.name ?? '',
					)
			labels.push({ element, x, y, z, major })
		}

	const drawTags = () => {
		labels.length = 0
		for (const { id, x, z, side, name, men, health, chosen } of ranks) {
			let element = tags.get(id)
			if (!element) {
				element = tag('rank', '', () => {
					report({ type: 'rank', id })
				})
				element.append(document.createElement('i'))
				tags.set(id, element)
			}
			element.dataset['side'] = side
			element.toggleAttribute('data-chosen', chosen)
			element.firstChild!.textContent = `${name} ${men}`
			element.style.setProperty('--health', String(health))
			labels.push({ element, x, y: 9, z, major: true })
		}
		for (const [id, element] of tags)
			if (!ranks.some((rank) => rank.id === id)) {
				element.remove()
				tags.delete(id)
			}
	}

	const from = new Vector3()
	const up = new Vector3(0, 1, 0)
	canvas.onpointerdown = () => {
		drifting = false
	}
	const made = await createScene(
		canvas,
		{ ...plan, world },
		{
			hour: START_HOUR,
			view: state ? FOUNDING : CITY,
			still,
			labels,
			headroom: state ? 24 : -20,
			assets: await assets,
			carver: new Worker(URL.createObjectURL(new Blob([CARVER]))),
			hardShadows: SIMULATOR,
			life: {
				year: game?.year ?? 1519,
				serves: (building) => servesOf(building, Boolean(game)),
				peddlers: !state,
				most: 420,
			},
			onPick({ point, building, person }: Pick) {
				report({
					type: 'pick',
					point: point && { x: point.x, z: point.z },
					screen: tapped,
					...(building && { building }),
					...(person && { person }),
				})
			},
			onFrame(seconds) {
				if (!scene) return
				if (drifting) {
					const { camera } = scene.stage
					const [x, z] = scene.centre
					from.set(x, 0, z)
					camera.position
						.sub(from)
						.applyAxisAngle(up, DRIFT * seconds)
						.add(from)
				}
				heard -= seconds
				if (heard < 0) {
					heard = 1
					report({ type: 'air', ...scene.air })
				}
				watched -= seconds
				if (following && watched < 0) {
					watched = 0.5
					const person = scene.person(following)
					if (person) report({ type: 'person', person })
				}
				if (!aim) return
				const point = scene.spot(aim.x, aim.y)
				const next = point && { x: Math.round(point.x), z: Math.round(point.z) }
				if (!next || `${next.x},${next.z}` === aimed) return
				aimed = `${next.x},${next.z}`
				report({ type: 'aim', ...next })
			},
		},
	)
	const close = () => {
		closed = true
		overlay?.dispose()
		made.dispose()
		for (const { element } of labels) (element as HTMLElement).remove()
		for (const element of tags.values()) element.remove()
	}
	scene = made
	overlay = createOverlay(made.stage, world)

	return {
		close,
		take(order: Exclude<Order, { type: 'show' }>) {
			if (closed) return
			switch (order.type) {
				case 'world': {
					replay(world, order.change)
					break
				}
				case 'draw': {
					draw(order.drawing)
					break
				}
				case 'aim': {
					aim = order.at
					aimed = ''
					break
				}
				case 'fly': {
					drifting = false
					made.flyTo(order.view)
					break
				}
				case 'slide': {
					made.slide(order.from, order.to)
					break
				}
				case 'pace': {
					made.setPace(order.pace)
					break
				}
				case 'year': {
					made.setYear(order.year)
					break
				}
				case 'date': {
					made.setDate(order.date, order.spell)
					break
				}
				case 'follow': {
					following = order.id ?? undefined
					made.follow(following)
					break
				}
				case 'select': {
					made.select(
						order.id === null ? undefined : world.buildings.get(order.id),
					)
				}
			}
		},
	}

	function draw({ tiles, ghost, ring, fires, ranks: next }: Drawing) {
		if (tiles) overlay?.setTiles(tiles)
		if (ghost !== undefined) overlay?.setGhost(ghost)
		if (ring !== undefined) overlay?.setRing(ring)
		if (fires) overlay?.setFires(fires)
		if (next) {
			ranks = next
			overlay?.drawRanks(ranks)
			drawTags()
		}
	}
}

function replay(world: World, change: WorldChange) {
	switch (change.type) {
		case 'add': {
			world.addBuilding(change.building)
			break
		}
		case 'remove': {
			world.remove(change.building.id)
			break
		}
		case 'change': {
			const { id, built, size, core } = change.building
			// JSON leaves out what is undefined, and a finished building has no `built`.
			world.update(id, {
				built,
				...(size && { size }),
				...(core && { core }),
			} as object)
			break
		}
		case 'ground': {
			world.addGround(change.ground)
			break
		}
		case 'feature': {
			world.addFeature(change.feature)
			break
		}
		case 'way': {
			world.connect(change.from, change.to, change.lanes)
		}
	}
}

let tapped = { x: 0, y: 0 }
document.addEventListener(
	'pointerup',
	({ clientX, clientY }) => {
		tapped = { x: clientX, y: clientY }
	},
	{ capture: true },
)

let current: Awaited<ReturnType<typeof open>> | undefined
let queue = Promise.resolve()
const obey = ({ data }: MessageEvent) => {
	if (typeof data !== 'string') return
	const order = JSON.parse(data) as Order
	// In turn, so nothing reaches a city that is still going up.
	queue = queue
		.then(async () => {
			if (order.type !== 'show') {
				current?.take(order)
				return
			}
			current?.close()
			current = undefined
			current = await open(order.locale, order.state)
			report({ type: 'shown' })
		})
		.catch(fail)
}
window.addEventListener('message', obey)
// Android's web view hands its messages to the document.
document.addEventListener('message', obey as EventListener)
window.addEventListener('error', ({ error, message }) => {
	fail(error ?? message)
})
report({ type: 'loaded' })
