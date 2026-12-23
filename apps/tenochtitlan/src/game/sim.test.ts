import { describe, expect, test } from 'bun:test'

import { buildCity } from '@city/city'

import { omenAt } from './chronicle'
import { BUILDINGS, buildDays, unitRule, workDays } from './rules'
import type { GameBuilding } from './rules'
import { Game, newState, upgrade, VERSION } from './sim'
import type { State } from './sim'
import { lessonOf } from './tutorial'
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

	test('the bigger the building, the longer it takes to raise', () => {
		const homes = (['hut', 'house', 'compound', 'noble'] as const).map(
			buildDays,
		)
		const stages = [1, 2, 3, 4, 5, 6, 7].map((stage) =>
			workDays('templo-mayor', stage),
		)
		const ladder = [...homes, buildDays('temple'), workDays('moctezuma', 1)]
		for (const days of [ladder, stages])
			expect(days).toEqual([...new Set(days)].toSorted((a, b) => a - b))
	})

	test('hands leave a shop whose stores are full for one with work to do', () => {
		const game = start()
		for (const kind of ['hut', 'woodyard', 'stoneyard'] as const)
			place(game, kind)
		days(game, 150)
		const { stocks, buildings } = game.state
		Object.assign(stocks, { timber: game.capacity, stone: 0, fish: 200 })
		days(game, 1)
		const staff = (kind: GameBuilding) =>
			buildings.find((b) => b.kind === kind)!.staff
		expect(staff('stoneyard')).toBeGreaterThan(0)
		expect(staff('stoneyard')).toBeGreaterThanOrEqual(staff('woodyard'))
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
		game.teach('off')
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

	test('a gift to a home costs once, lifts its mood, and the wait survives loading', () => {
		const game = start()
		place(game, 'hut')
		place(game, 'hut')
		const [home, next] = game.state.buildings
		Object.assign(home!, { built: 1, people: 5, sick: { id: 'flux', days: 9 } })
		Object.assign(next!, { built: 1, people: 5 })
		Object.assign(game.state.stocks, { maize: 90, cacao: 30, maguey: 2 })
		const cared = (city: Game) =>
			city.reasons(city.state.buildings[0]!).find(({ id }) => id === 'care')
				?.points
		expect(game.doDeed(home!, 'maize')).toBeUndefined()
		expect(game.state.stocks.maize).toBe(88)
		expect(game.doDeed(home!, 'heal')).toBeUndefined()
		expect(home!.sick).toBeUndefined()
		expect(game.checkDeed(home!, 'heal')).toBe('done')
		expect(game.checkDeed(home!, 'hear')).toBe('calm')
		expect(game.checkDeed(home!, 'offer')).toBe('cost')

		const loaded = start(copy(game.state))
		const [same, other] = loaded.state.buildings
		expect(cared(loaded)).toBe(6)
		expect(loaded.doDeed(other!, 'maize')).toBe('wait')
		loaded.state.day += 20
		expect(loaded.checkDeed(other!, 'maize')).toBeUndefined()
		expect(loaded.deedWait(same!, 'maize')).toBe(100)
		loaded.state.day += 100
		expect(cared(loaded)).toBeUndefined()
		expect(loaded.checkDeed(same!, 'maize')).toBeUndefined()
	})

	test('the tutorial follows what is placed, can be skipped and started over', () => {
		const game = start()
		game.state.stocks.cacao = 9999
		for (const aim of ['hut', 'hut', 'hut'] as const) {
			expect(lessonOf(game)).toMatchObject({ id: 'homes', aim })
			place(game, aim)
		}
		expect(lessonOf(game)).toMatchObject({ id: 'food', aim: 'fishery' })
		game.teach('off')
		expect(lessonOf(game)).toBeUndefined()

		const later = start(copy(game.state))
		later.state.chapter = 1
		later.teach('again')
		expect(lessonOf(later)?.id).toBe('homes')
		place(later, 'hut')
		expect(lessonOf(later)?.id).toBe('homes')
	})

	test('commoners with enough captives rise to eagle warriors', () => {
		const game = start()
		place(game, 'hut')
		const squad = {
			id: 9,
			side: 'mexica' as const,
			unit: 'levy' as const,
			x: 0,
			z: 0,
			men: 20,
			health: 90,
			morale: 80,
			captives: 31,
			path: [],
			rest: 0,
			skill: 0,
		}
		game.state.squads.push(squad)
		game.state.chapter = 2
		game.state.techs.push('armour')
		game.state.works.eagles = { stage: 1 }
		Object.assign(game.state.stocks, { cacao: 220, weapons: 14, cloth: 10 })
		expect(game.rise(squad)).toBe('people')
		squad.captives++
		expect(game.rise(squad)).toBe('cost')
		game.state.stocks.finery = 6
		expect(game.rise(squad)).toBeUndefined()
		expect(squad).toMatchObject({ unit: 'eagle', men: 16, health: 320 })
		expect(game.checkRise(squad)).toBe('done')
		for (const home of game.state.buildings)
			Object.assign(home, { built: 1, people: 0 })
		const before = game.peopleOf('macehualtin')
		game.disband(squad.id)
		expect(game.peopleOf('macehualtin')).toBeGreaterThan(before)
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
		game.teach('off')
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

	test('an invention waits for its province, takes its goods, and gives them back when dropped', () => {
		const game = start()
		const { state } = game
		state.chapter = 2
		state.techs.push('seedbeds', 'calendar', 'piles')
		state.stocks.timber = 100
		state.stocks.stone = 100
		expect(game.study('chinampas')).toBe('province')
		expect(state.stocks.timber).toBe(100)
		state.provinces.xochimilco.status = 'held'
		expect(game.study('chinampas')).toBeUndefined()
		expect(game.study('chinampas')).toBeUndefined()
		expect(state.stocks.timber).toBe(60)
		expect(game.study('hydraulics')).toBeUndefined()
		expect(state.stocks).toMatchObject({ timber: 70, stone: 70 })
	})

	test('a save from before inventions keeps what it learned and is studying', () => {
		const { state } = start()
		state.chapter = 3
		state.techs = ['calendar', 'healers']
		state.research = { id: 'masonry', done: 139.99 }
		const game = start(copy(state))
		days(game, 1)
		expect(game.state.techs).toEqual(['calendar', 'healers', 'masonry'])
	})

	test('tribute books raise what the provinces send, and the ledger agrees', () => {
		const game = start()
		game.state.provinces.quauhnahuac.status = 'held'
		const sent = () =>
			game.ledger('cloth').find(({ from }) => from === 'tribute')?.amount
		expect(sent()).toBe(3)
		game.state.techs.push('lists')
		expect(sent()).toBeCloseTo(3.6)
		const before = game.state.stocks.cloth
		days(game, 5)
		expect(game.state.stocks.cloth - before).toBeCloseTo(3.6, 0)
	})

	test('the frost of 1450 comes once, in its year', () => {
		const game = start()
		game.state.chapter = 3
		game.state.day = (1450 - 1325) * 365 + 235
		days(game, 20)
		expect(game.state.news.filter(({ id }) => id === 'frost')).toHaveLength(1)
		expect(game.state.dearth).toBeGreaterThan(0)
	})

	test('the omens of the annals bring their weather for as long as they last', () => {
		expect(omenAt(1450, 239)).toBeUndefined()
		expect(omenAt(1450, 240)).toBe('frost')
		expect(omenAt(1450, 300)).toBeUndefined()
		expect(omenAt(1451, 240)).toBeUndefined()
		expect(omenAt(1506, 60)).toBeUndefined()
	})

	test('both armies of the Tepanec siege reach the temple within a reign', () => {
		const game = start()
		game.teach('off')
		const { state } = game
		state.chapter = 2
		state.works.tepeyac = { stage: 1 }
		const besieged = start(copy(state))
		days(besieged, 280)
		const { news } = besieged.state
		expect(news.filter(({ id }) => id === 'raid')).toHaveLength(2)
		expect(news.filter(({ id }) => id === 'sacked')).toHaveLength(2)
	})

	test('an emptied city says it is hungry and fills again once it has food', () => {
		const game = start()
		for (const kind of ['hut', 'hut', 'hut', 'fishery'] as const)
			place(game, kind)
		for (const home of game.state.buildings) home.built = 1
		Object.assign(game.state.stocks, { maize: 0, greens: 0, fish: 0 })
		expect(game.alerts().map(({ id }) => id)).toContain('hungry')
		days(game, 300)
		expect(game.people).toBeGreaterThan(10)
	})

	test('games saved by earlier builds go on, their annals not told twice', () => {
		const game = start()
		const { tutor: _, ...old } = copy(game.state)
		const saved = upgrade({
			...old,
			version: 2,
			events: ['1-1382-locusts', '1-flood', '1382-flood'],
		})
		expect(saved?.version).toBe(VERSION)
		expect(saved?.events).toEqual(['1382-locusts', '1-flood', '1382-flood'])
		const later = upgrade({ ...game.state, events: ['1-1382-locusts'] })
		expect(later?.events).toEqual(['1382-locusts'])
		expect(upgrade({ ...old, version: 1 })).toBeUndefined()
	})

	test('squads go home when their youth house is gone', () => {
		const game = start()
		game.state.stocks.cacao = 9999
		place(game, 'hut')
		game.state.chapter = 2
		Object.assign(game.state.stocks, { timber: 500, stone: 500, lime: 100 })
		place(game, 'telpochcalli')
		const [home, school] = game.state.buildings
		Object.assign(home!, { built: 1, people: 10 })
		school!.built = 1
		expect(game.armySlots).toBeGreaterThan(0)
		game.state.stocks.weapons = 100
		home!.people = 100
		expect(game.recruit('levy')).toBeUndefined()
		game.demolish(school!.id)
		days(game, 1)
		expect(game.state.squads).toHaveLength(0)
	})

	test('gods and petitioners wait for the tutorial to end', () => {
		const game = start()
		game.state.petition = { id: 'fishers', until: 5 }
		game.state.wish = { god: 'tlaloc', gift: { fish: 9999 }, until: 5 }
		days(game, 400)
		expect(game.state.petition).toBeDefined()
		expect(game.state.wish).toBeDefined()
		delete game.state.petition
		delete game.state.wish
		days(game, 400)
		expect(game.state.petition).toBeUndefined()
		expect(game.state.wish).toBeUndefined()
	})

	test('cacao left idle stops growing, and none already saved is taken', () => {
		const game = start()
		Object.assign(game.state.stocks, { cacao: 50_000, finery: 200 })
		game.setRoutes([{ good: 'finery', way: 'sell' }])
		days(game, 40)
		expect(game.state.stocks.finery).toBeLessThan(200)
		const { cacao } = game.state.stocks
		expect(cacao).toBeLessThanOrEqual(50_000)
		expect(cacao).toBeGreaterThan(49_900)
	})
})
