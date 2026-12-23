import { expect, test } from 'bun:test'

import { dayOfYear, moonAge, weatherAt } from './weather'

/** Cortés enters the city, 8 November 1519 by the calendar of the time. */
const ENTRY = 2276184
const HOURS = Array.from({ length: 96 }, (_, i) => i / 4)

test('dates fall where they should', () => {
	expect(dayOfYear(ENTRY)).toBeCloseTo(321, 0)
	// Just past full: 15.4 days by the tables.
	expect(Math.abs(moonAge(ENTRY) - 15.4)).toBeLessThan(1)
})

test('storms keep to the season and the afternoon, and nothing jumps', () => {
	const rainy = (from: number) => {
		let days = 0
		for (let day = 0; day < 300; day++) {
			const hours = HOURS.map((h) => weatherAt(2451545 + from, day, h))
			if (hours.some(({ rain }) => rain > 0.1)) days++
			for (const { rain } of hours.slice(0, 44)) expect(rain).toBe(0)
		}
		return days / 300
	}
	expect(rainy(200)).toBeGreaterThan(0.5)
	expect(rainy(15)).toBeLessThan(0.1)
	for (let day = 0; day < 60; day++) {
		const midnight = [weatherAt(200, day, 24), weatherAt(200, day + 1, 0)]
		const [a, b] = midnight as [(typeof midnight)[0], (typeof midnight)[0]]
		expect(Math.abs(a.cloud - b.cloud)).toBeLessThan(0.1)
		expect(Math.abs(a.wet - b.wet)).toBeLessThan(0.1)
	}
})
