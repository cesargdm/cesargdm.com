import type { Petition } from './council'

export type Omen =
	| 'flood'
	| 'frost'
	| 'newfire'
	| 'rats'
	| 'quake'
	| 'eclipse'
	| 'locusts'
	| 'drought'
type Entry = { year: number; day: number } & (
	| { omen: Omen }
	| { petition: Petition }
)

/**
 * What the annals set down, in the year they set it down. Days are only known
 * for the eclipses; the rest keep to the season told.
 */
export const CHRONICLE: readonly Entry[] = [
	{ year: 1428, day: 40, petition: 'alliance' },
	{ year: 1449, day: 200, omen: 'flood' },
	{ year: 1450, day: 240, omen: 'frost' },
	{ year: 1453, day: 200, petition: 'granaries' },
	{ year: 1454, day: 60, petition: 'totonacs' },
	{ year: 1455, day: 290, omen: 'newfire' },
	{ year: 1456, day: 180, omen: 'rats' },
	{ year: 1475, day: 100, omen: 'quake' },
	{ year: 1477, day: 11, omen: 'eclipse' },
	{ year: 1488, day: 140, omen: 'locusts' },
	{ year: 1496, day: 187, omen: 'eclipse' },
	{ year: 1502, day: 150, omen: 'drought' },
	{ year: 1506, day: 60, omen: 'rats' },
	{ year: 1507, day: 290, omen: 'newfire' },
	{ year: 1509, day: 120, petition: 'comet' },
	{ year: 1518, day: 60, petition: 'strangers' },
]
/** Petitions that come in their year and are never drawn by chance. */
export const DATED = new Set(
	CHRONICLE.flatMap((entry) => ('petition' in entry ? [entry.petition] : [])),
)
