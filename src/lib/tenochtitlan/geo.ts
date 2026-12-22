/**
 * The world frame, shared by the terrain bake, the city generator and the
 * renderer: metres, origin at the Templo Mayor, `x` along the Mexica grid's
 * east, `z` along its south, `y` up from the lake surface.
 *
 * The frame is turned to the city's own grid rather than to true north, so
 * every street, canal and plot is axis-aligned.
 */
export type Vec2 = readonly [x: number, z: number]
export type LatLon = readonly [lat: number, lon: number]

export const ORIGIN: LatLon = [19.43492, -99.13149]

/** Clockwise from true north; fitted to calles Guatemala and Argentina. */
export const GRID_AZIMUTH = (7.5 * Math.PI) / 180

/** Lake Texcoco's surface, metres above sea level: `y = 0`. */
export const LAKE_ELEVATION = 2240

const M_PER_LAT = 110_660
const M_PER_LON = 111_320 * Math.cos((ORIGIN[0] * Math.PI) / 180)
const COS = Math.cos(GRID_AZIMUTH)
const SIN = Math.sin(GRID_AZIMUTH)

export function project([lat, lon]: LatLon): Vec2 {
	const east = (lon - ORIGIN[1]) * M_PER_LON
	const south = (ORIGIN[0] - lat) * M_PER_LAT
	return [east * COS + south * SIN, south * COS - east * SIN]
}

export function unproject([x, z]: Vec2): LatLon {
	const east = x * COS - z * SIN
	const south = z * COS + x * SIN
	return [ORIGIN[0] - south / M_PER_LAT, ORIGIN[1] + east / M_PER_LON]
}

export function inPolygon([x, z]: Vec2, polygon: readonly Vec2[]) {
	let inside = false
	for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
		const [xi, zi] = polygon[i]!
		const [xj, zj] = polygon[j]!
		if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)
			inside = !inside
	}
	return inside
}

/** Distance from a point to a polyline. */
export function distanceToPath([x, z]: Vec2, path: readonly Vec2[]) {
	let best = Infinity
	for (let i = 1; i < path.length; i++) {
		const [ax, az] = path[i - 1]!
		const [bx, bz] = path[i]!
		const dx = bx - ax
		const dz = bz - az
		const t = Math.max(
			0,
			Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)),
		)
		best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
	}
	return best
}
