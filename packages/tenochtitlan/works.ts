import type { BuildingKind } from './world'

/** These grow or are laid out rather than built up. */
export const GROWN = new Set<BuildingKind>([
	'garden',
	'ahuehuete',
	'magueyes',
	'farm',
	'saltworks',
])
/** Earth and tezontle faced with stone; the rest in adobe over stone footings. */
export const RUBBLE = new Set<BuildingKind>([
	'landmark',
	'temple',
	'statue',
	'brazier',
	'fountain',
])
/** Posts, woven canes and mud under a thatch. */
export const LIGHT = new Set<BuildingKind>([
	'hut',
	'fishery',
	'woodyard',
	'shipyard',
	'tianquiztli',
])
/** So heavy that the lake bed must be staked first. */
export const PILED = new Set<BuildingKind>(['landmark', 'temple'])

/** Shares of the work: the ground, then walls, then lime, then paint. */
export const clearedAt = (kind: BuildingKind) => (PILED.has(kind) ? 0.16 : 0.08)
export const WALLED = 0.8
export const PAINTED = 0.93

/** What the builders are at. */
export function phaseOf(kind: BuildingKind, built: number) {
	if (GROWN.has(kind)) return 'soil'
	if (built < clearedAt(kind)) return PILED.has(kind) ? 'stakes' : 'footing'
	if (LIGHT.has(kind)) return built < WALLED ? 'daub' : 'thatch'
	if (built < WALLED) return RUBBLE.has(kind) ? 'core' : 'adobe'
	return built < PAINTED ? 'plaster' : 'paint'
}
export type Phase = ReturnType<typeof phaseOf>
