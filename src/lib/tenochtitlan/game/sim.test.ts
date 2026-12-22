import { describe, expect, test } from 'bun:test'

import { buildCity } from '../city'

import { BUILDINGS } from './rules'
import type { GameBuilding } from './rules'
import { Game, newState } from './sim'
import type { State } from './sim'

const plan = buildCity()
const start = (state = newState(7, 'huitznahuac', 'even')) =>
	new Game(plan, state)
const days = (game: Game, count: number) => {
	for (let i = 0; i < count * 4; i++) game.tick(0.25)
}
// oxlint-disable-next-line unicorn/prefer-structured-clone -- the save is JSON
const copy = (state: State) => JSON.parse(JSON.stringify(state)) as State

function place(game: Game, kind: GameBuilding) {
	const { w, d } = BUILDINGS[kind]
	for (const index of game.land.claimed.keys()) {
		const { x0, x1, z0, z1 } = plan.blocks[index]!
		for (let x = x0 + w / 2 + 1; x < x1 - w / 2; x += 3)
			for (let z = z0 + d / 2 + 1; z < z1 - d / 2; z += 3)
				if (!game.check(kind, { x, z, w, d, angle: 0 })) {
					game.build(kind, x, z, 0)
					return { x, z, w, d, angle: 0 }
				}
	}
	throw new Error(`No room for ${kind}`)
}

describe('the game', () => {
	test('builds once per plot, for its price, on claimed land', () => {
		const game = start()
		const before = game.state.stocks.cacao
		const plot = place(game, 'hut')
		expect(before - game.state.stocks.cacao).toBe(BUILDINGS.hut.cost.cacao)
		expect(game.check('hut', plot)).toBe('taken')
		expect(game.check('hut', { ...plot, x: 1400, z: 1400 })).toBe('land')
		game.state.stocks.cacao = 0
		expect(game.build('hut', plot.x, plot.z, 0)).toBeDefined()
		expect(game.state.buildings.filter((b) => b.kind === 'hut')).toHaveLength(1)
	})

	test('a saved city goes on as if it had never stopped', () => {
		const game = start()
		for (const kind of ['hut', 'hut', 'fountain'] as const) place(game, kind)
		days(game, 200)
		expect(game.people).toBeGreaterThan(0)
		const loaded = start(copy(game.state))
		days(game, 200)
		days(loaded, 200)
		expect(loaded.state).toEqual(copy(game.state))
	})

	test('Tlatelolco, once won, is still there after loading', () => {
		const game = start()
		game.raid(2)
		for (const squad of game.state.squads) squad.men = 9999
		const squads = game.state.squads.map(({ id }) => id)
		game.arrive({ to: 'tlatelolco', squads, arrives: 0, returns: 0 })
		const loaded = start(copy(game.state))
		expect(game.tlatelolco).toBe(true)
		expect([...loaded.land.claimed]).toEqual([...game.land.claimed])
		expect([...loaded.world.features]).toEqual([...game.world.features])
	})

	test('stocks stay between nothing and the size of the stores', () => {
		const game = start()
		for (let i = 0; i < 6; i++) {
			game.state.stocks.cacao = 200
			place(game, 'hut')
		}
		for (let i = 0; i < 40; i++) {
			days(game, 30)
			for (const [good, amount] of Object.entries(game.state.stocks)) {
				expect(amount).toBeGreaterThanOrEqual(0)
				if (good !== 'cacao')
					expect(amount).toBeLessThanOrEqual(game.capacity + 1e-6)
			}
		}
	})

	test('a raid nobody meets reaches the temple and plunders the city', () => {
		const game = start()
		game.raid(2)
		expect(game.state.squads.some((s) => s.side === 'enemy')).toBe(true)
		const { cacao } = game.state.stocks
		for (let i = 0; i < 4000 && game.state.squads.length; i++) game.tick(0.25)
		expect(game.state.squads).toHaveLength(0)
		expect(game.state.news.some(({ id }) => id === 'sacked')).toBe(true)
		expect(game.state.stocks.cacao).toBeLessThan(cacao)
	})
})
