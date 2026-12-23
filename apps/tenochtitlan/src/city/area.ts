import { GROWN } from '@city/works'
import type { Building, BuildingKind, World } from '@city/world'

/** What sounds like itself on coming close to it. */
export type Area =
	| 'temple'
	| 'market'
	| 'stone'
	| 'wood'
	| 'clay'
	| 'loom'
	| 'birds'
	| 'water'
	| 'song'
	| 'ball'
	| 'site'

const KINDS: Partial<Record<BuildingKind, Area>> = {
	temple: 'temple',
	tianquiztli: 'market',
	pochteca: 'market',
	stoneyard: 'stone',
	armoury: 'stone',
	woodyard: 'wood',
	shipyard: 'wood',
	potter: 'clay',
	weaver: 'loom',
	amantla: 'loom',
	garden: 'birds',
	ahuehuete: 'birds',
	farm: 'water',
	fishery: 'water',
	saltworks: 'water',
	fountain: 'water',
	cuicacalli: 'song',
	telpochcalli: 'song',
}
const LANDMARKS: Record<string, Area> = {
	'templo-mayor': 'temple',
	ehecatl: 'temple',
	tzompantli: 'temple',
	cuauhxicalco: 'temple',
	eagles: 'temple',
	'red-temple-north': 'temple',
	'red-temple-south': 'temple',
	tezcatlipoca: 'temple',
	'sun-temple': 'temple',
	'tlatelolco-temple': 'temple',
	yopico: 'temple',
	coacalco: 'temple',
	'serpent-temple': 'temple',
	market: 'market',
	ballcourt: 'ball',
	calmecac: 'song',
	totocalli: 'birds',
	teotlalpan: 'birds',
	tozpalatl: 'water',
}
const areaOf = ({ kind, landmark, built }: Building) =>
	built !== undefined && !GROWN.has(kind)
		? 'site'
		: landmark
			? LANDMARKS[landmark]
			: KINDS[kind]

/** Metres from its walls at which a place is no longer heard. */
const REACH = 45
/** Half the longest building, so that its walls count and not its middle. */
const HALF = 130

/** The place closest to a spot, and from 0 to 1 how close the ear is. */
export function areaAt(world: World, x: number, z: number, height: number) {
	let best: { area: Area; away: number } | undefined
	for (const building of world.near(x, z, REACH + HALF)) {
		const area = areaOf(building)
		if (!area) continue
		const { w, d, angle } = building
		const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
		const [dx, dz] = [x - building.x, z - building.z]
		const away = Math.hypot(
			Math.max(0, Math.abs(dx * cos - dz * sin) - w / 2),
			Math.max(0, Math.abs(dx * sin + dz * cos) - d / 2),
		)
		if (away < (best?.away ?? REACH)) best = { area, away }
	}
	const near =
		best &&
		(1 - best.away / REACH) * Math.min(1, Math.max(0, 1.4 - height / 140))
	return best && near ? { area: best.area, near } : undefined
}
