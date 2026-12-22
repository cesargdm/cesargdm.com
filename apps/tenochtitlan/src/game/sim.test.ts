import { describe, expect, test } from 'bun:test'

import { buildCity } from '@city/city'

import { BUILDINGS, unitRule } from './rules'
import type { GameBuilding } from './rules'
import { Game, newState } from './sim'
import type { State } from './sim'
import { order } from './war'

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

	test('an army needs living men, and spares a town that became an ally', () => {
		const game = start()
		game.state.chapter = 4
		game.state.stocks.maize = 1000
		expect(game.checkMarch([99], 'tlatelolco')).toBe('people')
		game.state.squads.push({
			id: 99,
			side: 'mexica',
			unit: 'levy',
			x: 0,
			z: 0,
			men: 20,
			health: 20 * unitRule('levy').hp,
			morale: 80,
			captives: 0,
			path: [],
			rest: 0,
			skill: 0,
		})
		expect(game.march([99, 100], 'tlatelolco')).toBeUndefined()
		const [sent] = game.state.expeditions
		expect(sent!.squads).toEqual([99])
		const ally = { status: 'held', burden: 'ally', loyalty: 100 } as const
		game.state.provinces.tlatelolco = { ...ally }
		game.arrive(sent!)
		expect(game.state.provinces.tlatelolco).toEqual(ally)
		expect(game.state.squads[0]!.men).toBe(20)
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

	test('warriors reach raiders who stop in the middle of a causeway', () => {
		const game = start()
		for (const [id, unit, side, x, men] of [
			[1, 'spear', 'mexica', -647, 20],
			[2, 'slinger', 'enemy', -706, 1],
		] as const) {
			const { hp } = unitRule(unit)
			game.state.squads.push({
				id,
				unit,
				side,
				x,
				z: 87,
				facing: 0,
				men,
				health: men * hp,
				morale: 100,
				captives: 0,
				path: [],
				rest: 0,
				skill: 0,
			})
		}
		order(game, [1], -706, 87)
		expect(game.state.squads[0]!.path.at(-1)).toEqual([-706, 87])
	})

	test('a petition no one answers takes its second course, once', () => {
		const game = start()
		game.state.petition = { id: 'fishers', until: game.state.day + 5 }
		game.state.stocks.timber = 0
		expect(game.answer(0)).toBe('cost')
		days(game, 8)
		expect(game.state.petition).toBeUndefined()
		expect(game.state.news.filter(({ id }) => id === 'lapsed')).toHaveLength(1)
	})

	test('an ally sends half its tribute and never rebels', () => {
		const game = start()
		const town = game.state.provinces.azcapotzalco
		town.status = 'held'
		town.burden = 'light'
		const sent = () =>
			game.ledger('maize').find(({ from }) => from === 'tribute')?.amount ?? 0
		const whole = sent()
		game.state.verdicts = ['azcapotzalco']
		game.impose('ally')
		expect(sent()).toBe(whole / 2)
		town.loyalty = 0
		days(game, 600)
		expect(town.status).toBe('held')
	})

	test('a kept feast is paid for on its day and pleases its god', () => {
		const game = start()
		game.keepFeast('etzalcualiztli', true)
		game.state.day = 90
		game.state.stocks.cacao = 500
		const before = game.state.gods.tlaloc
		days(game, 15)
		expect(game.state.news.filter(({ id }) => id === 'feast')).toHaveLength(1)
		expect(game.state.gods.tlaloc).toBeGreaterThan(before)
	})

	test('a god left waiting takes offence', () => {
		const game = start()
		const gods = { ...game.state.gods }
		game.state.wish = { god: 'tlaloc', gift: { fish: 9999 }, until: 2 }
		expect(game.grant()).toBe('cost')
		days(game, 4)
		expect(game.state.wish).toBeUndefined()
		expect(game.state.gods.tlaloc).toBeLessThan(gods.tlaloc)
	})

	test('envoys win Tlatelolco without a blow, and it survives loading', () => {
		const game = start()
		game.state.chapter = 4
		Object.assign(game.state.stocks, { cacao: 9999, cloth: 500 })
		expect(game.sendEmbassy('tlatelolco')).toBe('prestige')
		game.state.prestige = 999
		expect(game.sendEmbassy('tlatelolco')).toBeUndefined()
		game.state.day = game.state.embassy!.until
		days(game, 1)
		expect(game.state.provinces.tlatelolco).toMatchObject({
			status: 'held',
			burden: 'ally',
		})
		expect(start(copy(game.state)).tlatelolco).toBe(true)
	})

	test('the frost of 1450 comes once, in its year', () => {
		const game = start()
		game.state.chapter = 3
		game.state.day = (1450 - 1325) * 365 + 235
		days(game, 20)
		expect(game.state.news.filter(({ id }) => id === 'frost')).toHaveLength(1)
		expect(game.state.dearth).toBeGreaterThan(0)
	})
})
