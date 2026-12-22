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
	x: -120,
	z: -120,
	distance: 1250,
	heading: 62,
	pitch: 24,
}
export const START_HOUR = 15.6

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
