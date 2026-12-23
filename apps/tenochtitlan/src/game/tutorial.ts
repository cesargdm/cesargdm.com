import type { Menu, Step } from './copy'
import type { Use } from './land'
import { rule } from './rules'
import type { GameBuilding, Work } from './rules'
import type { Game } from './sim'

/** What a step still asks for; `person` is anyone in the streets. */
type Aim = GameBuilding | Use | Work | 'person'
export type Lesson = { id: Step; menu: Menu | undefined; aim: Aim }

/** Placed since the tutorial began. */
const made = ({ state }: Game, kind: GameBuilding) =>
	state.buildings.filter((b) => b.kind === kind).length -
	(state.tutor?.base?.[kind] ?? 0)
/** The first of some kinds not placed yet. */
const missing = (game: Game, ...kinds: GameBuilding[]) =>
	kinds.find((kind) => made(game, kind) < 1)
/** A service, until one is placed within reach of a home. */
function serving(game: Game, kind: GameBuilding) {
	const { buildings } = game.state
	const { radius } = rule(kind).serves!
	const reached = buildings.some(
		(b) =>
			b.kind === kind &&
			buildings.some(
				(home) =>
					rule(home.kind).home &&
					Math.hypot(home.x - b.x, home.z - b.z) < radius,
			),
	)
	return reached ? missing(game, kind) : kind
}

const STEPS: [Step, Menu | undefined, (game: Game) => Aim | undefined][] = [
	[
		'homes',
		'homes',
		(game) => (made(game, 'hut') + made(game, 'house') < 3 ? 'hut' : undefined),
	],
	['food', 'food', (game) => missing(game, 'fishery', 'farm')],
	['wood', 'crafts', (game) => missing(game, 'woodyard', 'stoneyard')],
	['water', 'life', (game) => serving(game, 'fountain')],
	['faith', 'life', (game) => serving(game, 'temple')],
	['market', 'crafts', (game) => serving(game, 'tianquiztli')],
	['meet', undefined, ({ state }) => (state.tutor?.met ? undefined : 'person')],
	[
		'land',
		'land',
		({ state }) =>
			state.blocks.length > (state.tutor?.base?.blocks ?? 2)
				? undefined
				: 'lots',
	],
	[
		'temple',
		'works',
		({ state }) => (state.works['templo-mayor'] ? undefined : 'templo-mayor'),
	],
]

/** What to teach next, in the first reign or once the tutorial is started over. */
export function lessonOf(game: Game): Lesson | undefined {
	const { chapter, tutor } = game.state
	if (tutor?.off || (chapter && !tutor?.base)) return undefined
	for (const [id, menu, next] of STEPS) {
		const aim = next(game)
		if (aim) return { id, menu, aim }
	}
	return undefined
}
