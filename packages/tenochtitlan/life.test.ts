import { expect, test } from 'bun:test'

import { buildCity } from './city'
import { createLife, planDay } from './life'
import type { Spot } from './life'

const { world } = buildCity()
const home = [...world.buildings.values()].find(
	({ kind, x, z }) => kind === 'compound' && Math.hypot(x + 497, z + 1943) < 90,
)!

test('needs and rules shape the day', () => {
	const spot = (x: number): Spot => ({ door: [x, 0] })
	const places = { home: spot(0), work: spot(80), water: spot(40) }
	const person = {
		id: '',
		name: '',
		woman: false,
		age: 30,
		trade: 'mason',
		noble: false,
		home,
	} as const
	const day = planDay(person, 0, places, () => 0.5)
	const doing = (hour: number) =>
		day.find(({ leaves, until }) => hour >= leaves && hour < until)?.task
	expect(doing(2 + 24)).toBe('sleep')
	expect(doing(4.2)).toBe('sleep')
	const hours = (task: string) =>
		day
			.filter((leg) => leg.task === task)
			.reduce((sum, { arrives, until }) => sum + until - arrives, 0)
	expect(hours('sleep')).toBeGreaterThan(6)
	expect(hours('work')).toBeGreaterThan(5)
	expect(day.filter(({ task }) => task === 'eat').length).toBeGreaterThan(1)
	expect(
		day.some(({ task, to }) => task === 'drink' && to === places.water),
	).toBe(true)
	for (const [i, leg] of day.entries())
		if (i) expect(leg.leaves).toBe(day[i - 1]!.until)
	const elder = planDay(
		{ ...person, trade: 'elder', age: 66 },
		0,
		{ home: places.home },
		() => 0.5,
	)
	expect(elder.some(({ task }) => task === 'work')).toBe(false)
})

test('people walk on ground and never through a building', () => {
	const life = createLife(world, {
		zones: {},
		year: 1519,
		serves: ({ kind }) =>
			kind === 'temple' ? { need: 'faith', radius: 500 } : undefined,
		peddlers: true,
	})
	life.setHour(11)
	for (let i = 0; i < 600; i++) life.update(0.1, [home.x, home.z], 90)
	let steps = 0
	let astray = 0
	for (let i = 0; i < 400; i++) {
		life.update(0.1, [home.x, home.z], 90)
		if (i % 10) continue
		for (const { x, z, walking, gone } of life) {
			if (!walking || gone < 4) continue
			steps++
			if (world.buildingAt(x, z)) astray++
		}
	}
	expect(steps).toBeGreaterThan(50)
	expect(astray / steps).toBeLessThan(0.02)
	life.dispose()
}, 30_000)

test('a household is one family, and each names the others by kin', () => {
	const life = createLife(world, {
		zones: {},
		year: 1450,
		serves: () => undefined,
		peddlers: false,
	})
	// Homes come to life a few milliseconds' worth at a time.
	for (let i = 0; i < 40; i++) life.update(0.1, [home.x, home.z], 200)
	const people = life.people
		.map((figure) => life.describe(figure))
		.filter(({ family }) => family.length)
	expect(people.length).toBeGreaterThan(20)
	const back = { spouse: 'spouse', child: 'parent', parent: 'child' } as const
	const tie = (from: string, to: string) =>
		people.find(({ id }) => id === from)?.family.find(({ id }) => id === to)
			?.kin
	for (const { id, age, family } of people)
		for (const { id: other, age: years, kin } of family) {
			if (kin === 'child') expect(age - years).toBeGreaterThan(14)
			if (kin in back)
				expect(tie(other, id)).toBe(back[kin as keyof typeof back])
		}
	life.dispose()
})
