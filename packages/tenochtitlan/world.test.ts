import { describe, expect, test } from 'bun:test'

import { buildCity } from './city'
import { LANDMARKS } from './data'
import type { Building } from './world'
import { overlaps, World } from './world'

const { world, island } = buildCity()
const buildings = [...world.buildings.values()]

describe('the generated city', () => {
	test('is the same on every build', () => {
		const again = buildCity().world
		expect([...again.buildings.values()]).toEqual(buildings)
	})

	test('keeps the surveyed island area', () => {
		let twice = 0
		for (const [i, [x, z]] of island.entries()) {
			const [nextX, nextZ] = island[(i + 1) % island.length]!
			twice += x * nextZ - nextX * z
		}
		// Jiménez Martínez 2020: 944.8 ha.
		expect(Math.abs(twice) / 2e6 / 9.448).toBeWithin(0.97, 1.03)
	})

	test('no building stands inside another', () => {
		const clashes: [Building, Building][] = []
		for (const a of buildings)
			// Seen from the larger of a pair, the other's centre is this close.
			for (const b of world.near(a.x, a.z, Math.hypot(a.w, a.d)))
				if (a !== b && overlaps(a, b)) clashes.push([a, b])
		expect(clashes).toEqual([])
	})

	test('places every landmark', () => {
		const placed = new Set(buildings.map((building) => building.landmark))
		expect(LANDMARKS.filter(({ id }) => !placed.has(id))).toEqual([])
	})

	test.each([
		['walk', 'Tlatelolco', -849, -1500],
		['walk', 'Tlacopan', -6222, -1813],
		['walk', 'the southern shore', -177, 8000],
		['canoe', 'the western canals', -1030, -600],
	] as const)('%s reaches %s', (mode, _, x, z) => {
		const path = world.findPath(
			world.nearestNode(400, 500, mode),
			world.nearestNode(x, z, mode),
			mode,
		)
		expect(path?.length).toBeGreaterThan(5)
	})
})

describe('placing', () => {
	const site = () => {
		const small = new World()
		const lot = { kind: 'lot', z: 0, w: 20, d: 20, angle: 0, top: 1 } as const
		small.addGround({ ...lot, x: 0 })
		small.addGround({ ...lot, x: 22 })
		return small
	}
	const hut = {
		kind: 'hut',
		district: 'moyotlan',
		x: 0,
		z: 0,
		w: 6,
		d: 6,
		angle: 0.4,
	} as const

	test('refuses occupied ground until it is cleared', () => {
		const small = site()
		const changes: string[] = []
		small.onChange(({ type }) => changes.push(type))
		const first = small.place(hut)!
		expect(small.place({ ...hut, x: 3 })).toBeUndefined()
		expect(small.near(0, 0, 5)).toEqual([first])
		small.remove(first.id)
		expect(small.place({ ...hut, x: 3 })).toBeDefined()
		expect(changes).toEqual(['add', 'remove', 'add'])
	})

	test('refuses a footprint across a canal', () => {
		expect(site().canPlace({ ...hut, x: 14, w: 30, angle: 0 })).toBe(false)
	})
})
