import type { Rect } from '@city/world'

import { BUILDINGS } from './rules'
import type { GameBuilding } from './rules'
import type { Game, Refusal } from './sim'

/** Metres a plan gives way to stand in line with its neighbours. */
const SNAP = 3
/** Metres it keeps from the edge of its block. */
const EDGE = 0.25

const steps = (strides: number[]) =>
	strides
		.flatMap((dx) => strides.map((dz) => [dx, dz] as const))
		.toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b))
/** Steps out from the point aimed at, nearest first. */
const NEAR = steps([-12, -9, -6, -4, -2, 0, 2, 4, 6, 9, 12])
const FAR = steps([-26, -21, -16, -8, 0, 8, 16, 21, 26]).filter(
	([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz)) > 12,
)

const lies = (angle: number) => Math.abs(Math.sin(angle)) > 0.7

/** Brings either side of a plan onto the nearest line, if one is close. */
function inLine(at: number, half: number, lines: number[]) {
	const spots = lines.flatMap((line) => [line - half, line + half])
	const best = Math.min(...spots.map((spot) => Math.abs(spot - at)), Infinity)
	return best < SNAP
		? spots.find((spot) => Math.abs(spot - at) === best)
		: undefined
}

/** Sites beside the spot that share a wall or a front with what is there. */
function* aligned(game: Game, rect: Rect) {
	const block = game.plan.blocks[game.land.blockAt(rect.x, rect.z)]
	if (!block) return
	const xs = [block.x0 + EDGE, block.x1 - EDGE]
	const zs = [block.z0 + EDGE, block.z1 - EDGE]
	const round = { ...rect, w: rect.w + SNAP * 2, d: rect.d + SNAP * 2 }
	for (const { x, z, w, d, angle } of game.world.buildingsIn(round)) {
		if (Math.abs(Math.sin(angle * 2)) > 0.01) continue
		const [a, b] = lies(angle) ? [d / 2, w / 2] : [w / 2, d / 2]
		xs.push(x - a, x + a)
		zs.push(z - b, z + b)
	}
	const [a, b] = lies(rect.angle)
		? [rect.d / 2, rect.w / 2]
		: [rect.w / 2, rect.d / 2]
	const x = inLine(rect.x, a, xs)
	const z = inLine(rect.z, b, zs)
	if (x !== undefined && z !== undefined) yield { ...rect, x, z }
	if (x !== undefined) yield { ...rect, x }
	if (z !== undefined) yield { ...rect, z }
}

/**
 * The best free site by a point, or why there is none. Without an angle the
 * building turns to whichever way it fits.
 */
export function siteAt(
	game: Game,
	kind: GameBuilding,
	x: number,
	z: number,
	angle?: number,
): { rect: Rect; refusal: Refusal | undefined } {
	const { w, d } = BUILDINGS[kind]
	const at = { x: Math.round(x), z: Math.round(z), w, d }
	const turns =
		angle === undefined ? (w === d ? [0] : [0, Math.PI / 2]) : [angle]
	const plans = turns.map((turn) => ({ ...at, angle: turn }))
	const why = game.check(kind, plans[0]!)
	if (why === 'chapter') return { rect: plans[0]!, refusal: why }
	const free = (rect: Rect) => {
		const refusal = game.check(kind, rect)
		return !refusal || refusal === 'cost' ? { rect, refusal } : undefined
	}
	for (const nudges of [NEAR, FAR])
		for (const plan of plans) {
			if (nudges === NEAR)
				for (const rect of aligned(game, plan)) {
					const found = free(rect)
					if (found) return found
				}
			for (const [dx, dz] of nudges) {
				const found = free({ ...plan, x: at.x + dx, z: at.z + dz })
				if (found) return found
			}
		}
	return { rect: plans[0]!, refusal: why }
}

/** The nearest site a building may take on the land held, searched coarsely. */
export function nearestSite(
	game: Game,
	kind: GameBuilding,
	x: number,
	z: number,
): [x: number, z: number] | undefined {
	const { w, d } = BUILDINGS[kind]
	const far = (a: number, b: number) => Math.hypot(a - x, b - z)
	const blocks = [...game.land.claimed.keys()]
		.map((index) => game.plan.blocks[index]!)
		.map((b) => ({ b, gap: far((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) }))
		.toSorted((a, b) => a.gap - b.gap)
	// ponytail: only the nearest blocks, or a full city would hold up the frame.
	for (const { b } of blocks.slice(0, 30)) {
		const spots: [x: number, z: number][] = []
		for (let i = Math.ceil(b.x0) + 5; i < b.x1; i += 5)
			for (let j = Math.ceil(b.z0) + 5; j < b.z1; j += 5) spots.push([i, j])
		const found = spots
			.toSorted((p, q) => far(...p) - far(...q))
			.find(([i, j]) =>
				[0, Math.PI / 2].some((angle) => {
					const no = game.check(kind, { x: i, z: j, w, d, angle })
					return !no || no === 'cost'
				}),
			)
		if (found) return found
	}
	return undefined
}
