import { LANDMARKS, ROUTE_LABELS, TOWNS } from './data'
import { project } from './geo'

/** Where the camera stands. */
export type View = {
	x: number
	z: number
	/** Metres from the eye to the point looked at. */
	distance: number
	/** Compass heading in the city's grid: 0 looks north. */
	heading: number
	/** Degrees down from the horizon. */
	pitch: number
}

export const CITY: View = {
	x: -40,
	z: -10,
	distance: 560,
	heading: 118,
	pitch: 13,
}
/** An aerial round of the city, over its great places and gardens. */
export const TOUR: View[] = [
	CITY,
	{ x: -20, z: 0, distance: 260, heading: 62, pitch: 18 },
	{ x: 0, z: 240, distance: 430, heading: 24, pitch: 24 },
	{ x: -760, z: 160, distance: 560, heading: -8, pitch: 20 },
	{ x: -660, z: -1700, distance: 400, heading: 38, pitch: 20 },
	{ x: -300, z: -900, distance: 900, heading: 104, pitch: 18 },
	{ x: -60, z: 700, distance: 760, heading: 150, pitch: 17 },
]
export const START_HOUR = 16.5

export const PLACES = [
	...LANDMARKS,
	...ROUTE_LABELS.map((route) => {
		const [x, z] = project(route.at)
		return { ...route, x, z, w: 260, d: 260, h: 6, major: true }
	}),
]
export type Place = (typeof PLACES)[number]

export function viewOf(place: Place): View {
	return {
		x: place.x,
		z: place.z,
		distance: Math.max(130, Math.max(place.w, place.d) * 2.6),
		// Most temples face west, so arrive from the south-west.
		heading: place.id === 'ehecatl' ? -50 : 52,
		pitch: 27,
	}
}

export const LABELS = [
	...PLACES.map(({ id, x, z, h, major }) => ({ id, x, y: h + 8, z, major })),
	...TOWNS.map(({ id, at }) => {
		const [x, z] = project(at)
		return { id: `town-${id}`, x, y: 45, z, major: true }
	}),
].toSorted((a, b) => Number(b.major ?? false) - Number(a.major ?? false))
