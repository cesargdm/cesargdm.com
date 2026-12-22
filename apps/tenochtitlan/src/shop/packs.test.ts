import { expect, test } from 'bun:test'

import { buildCity } from '@city/city'

import { Game, newState } from '../game/sim'

import { credit, emptyWallet, PACKS, spend } from './packs'

test('a store transaction delivered twice is counted once', () => {
	const once = credit(emptyWallet(), 't1', 'canoe', 1)
	expect(credit(once, 't1', 'canoe', 1)).toEqual(once)
	expect(credit(once, 't2', 'canoe', 1).packs.canoe).toBe(2)
})

test('a pack opens once, and only if it is owned', () => {
	const opened = spend(credit(emptyWallet(), 't1', 'caravan', 1), 'caravan')
	expect(opened?.packs.caravan).toBe(0)
	expect(spend(opened!, 'caravan')).toBeUndefined()
})

test('bought goods survive full stores and the days that follow', () => {
	const game = new Game(buildCity(), newState(1, 'huitznahuac', 'even'))
	game.state.stocks.stone = game.capacity
	game.receive(PACKS.canoe)
	expect(game.state.stocks.stone).toBe(game.capacity + 250)
	for (let i = 0; i < 40; i++) game.day()
	expect(game.state.stocks.stone).toBe(game.capacity + 250)
})
