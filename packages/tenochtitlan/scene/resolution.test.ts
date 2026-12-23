import { expect, test } from 'bun:test'

import { createResolution } from './resolution'

/** Runs frames whose length follows from the ratio they are drawn at. */
const run = (frames: number, pace: (ratio: number) => number) => {
	const next = createResolution(2)
	let ratio = 2
	const seen = new Set([ratio])
	for (let i = 0; i < frames; i++) {
		ratio = next(pace(ratio))
		seen.add(ratio)
	}
	return { ratio, least: Math.min(...seen), changes: seen.size - 1 }
}

test('a fast card keeps every pixel', () => {
	expect(run(4000, () => 16.7)).toEqual({ ratio: 2, least: 2, changes: 0 })
})

test('a card short of fill rate settles where it keeps up', () => {
	const { ratio } = run(4000, (r) => Math.max(16.7, r * r * 12))
	expect(ratio * ratio * 12).toBeLessThanOrEqual(20)
	expect(ratio).toBeGreaterThan(1)
})

test('a cut that buys nothing is undone, and seldom tried again', () => {
	expect(run(4000, () => 33)).toMatchObject({ ratio: 2, changes: 1 })
})

test('sharpness comes back after a slow spell', () => {
	let frame = 0
	expect(run(4000, (r) => (frame++ < 400 ? r * 20 : 16.7)).ratio).toBe(2)
})
