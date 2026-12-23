import { Color, Vector4 } from 'three'
import type { Texture } from 'three'

/** What the sky is made to do whatever the season says. */
export type Spell = 'storm' | 'drought' | 'frost' | 'eclipse' | 'newfire'

/**
 * The basin month by month. Rain and wind are Tacubaya's, which agree with
 * what sixteenth-century sources say of the seasons; the share of days with a
 * storm, cloud and haze are read off them.
 */
const MONTHS = [
	// storm: chance, hour, length; cloud: morning, afternoon; haze; wind; green
	[0.03, 17, 0.5, 0.15, 0.25, 0.3, 2, 0.15],
	[0.03, 17, 0.5, 0.1, 0.25, 0.45, 3, 0.08],
	[0.07, 17, 0.7, 0.15, 0.3, 0.6, 3.5, 0],
	[0.15, 17, 0.8, 0.2, 0.45, 0.65, 3, 0.05],
	[0.3, 16, 1, 0.25, 0.6, 0.55, 2.5, 0.35],
	[0.5, 16, 1.5, 0.4, 0.75, 0.25, 2, 0.8],
	[0.65, 15, 2, 0.45, 0.85, 0.15, 2, 1],
	[0.62, 15, 2, 0.45, 0.8, 0.15, 2, 1],
	[0.55, 16, 2, 0.5, 0.85, 0.15, 2, 1],
	[0.25, 16, 1, 0.3, 0.55, 0.15, 2, 0.7],
	[0.07, 17, 0.7, 0.2, 0.35, 0.2, 2, 0.4],
	[0.02, 17, 0.5, 0.15, 0.25, 0.25, 2, 0.25],
] as const

const YEAR = 365.2425
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ramp = (from: number, to: number, x: number) => {
	const t = clamp((x - from) / (to - from))
	return t * t * (3 - 2 * t)
}
const wrap = (x: number, by: number) => ((x % by) + by) % by
const chance = (day: number, salt: number) =>
	wrap(Math.sin(day * 127.1 + salt * 311.7) * 43758.5453, 1)

/** Days since the first of January, by our calendar, of a Julian day. */
export const dayOfYear = (date: number) => wrap(date - 2451545, YEAR)

/** Days since the last new moon. */
export const moonAge = (date: number) => wrap(date - 2451550.26, 29.530589)

/** Degrees the noon sun stands north of the equator. */
export const declination = (date: number) =>
	-23.44 * Math.cos(((dayOfYear(date) + 10) / YEAR) * Math.PI * 2)

export type Weather = {
	cloud: number
	rain: number
	/** Water left on the ground and the walls. */
	wet: number
	haze: number
	/** Metres a second. */
	wind: number
	green: number
	frost: number
	eclipse: number
	/** 0 when every fire is put out for the new one. */
	fires: number
}

/**
 * The weather at an hour of a day. `date` gives the season; `day` is any
 * number that changes from one day to the next and decides its own weather.
 */
export function weatherAt(
	date: number,
	day: number,
	hour: number,
	spell?: Spell,
): Weather {
	const month = (dayOfYear(date) / YEAR) * 12 - 0.5
	const before = MONTHS[wrap(Math.floor(month), 12)]!
	const after = MONTHS[wrap(Math.floor(month) + 1, 12)]!
	const [odds, at, lasts, morning, afternoon, haze, wind, green] = before.map(
		(value, i) => value + (after[i]! - value) * wrap(month, 1),
	) as [number, number, number, number, number, number, number, number]

	const storm = (on: number) => {
		if (spell === 'drought' || chance(on, 1) >= odds) return
		const from = at + (chance(on, 2) - 0.5) * 2
		return { from, to: from + lasts * (0.6 + 0.8 * chance(on, 3)) }
	}
	const today = storm(day)
	const falling = today
		? ramp(today.from, today.from + 0.25, hour) *
			(1 - ramp(today.to - 0.2, today.to + 0.3, hour))
		: 0
	// Two hours after it stops, a third is left; a night dries the rest.
	const left = (since: number) => (since > 0 ? Math.exp(-since / 1.8) : 0)
	const last = storm(day - 1)
	const wet = Math.max(
		today && hour > today.to ? left(hour - today.to) : 0,
		last ? left(hour + 24 - last.to) : 0,
		today
			? ramp(today.from, today.from + 0.5, hour) * Number(hour <= today.to)
			: 0,
	)
	const some = 0.6 + 0.8 * chance(day, 4)
	const usual =
		(0.12 +
			(morning - 0.12) * ramp(5, 8, hour) +
			(afternoon - morning) * ramp(10, 14, hour)) *
			(1 - ramp(18.5, 21.5, hour)) +
		0.12 * ramp(18.5, 21.5, hour)
	const gathering = today
		? ramp(today.from - 1.2, today.from, hour) *
			(1 - ramp(today.to, today.to + 1.5, hour))
		: 0
	const season = dayOfYear(date)
	const cold = ramp(0.7, 0.95, Math.cos(((season - 5) / YEAR) * Math.PI * 2))
	const weather: Weather = {
		cloud: clamp(Math.max(usual * some, gathering)),
		rain: falling * (0.6 + 0.4 * chance(day, 5)),
		wet: clamp(wet),
		haze: clamp(haze * some * (1 - 0.7 * wet)),
		wind: wind * (0.7 + 0.6 * chance(day, 6)) + falling * 5,
		green,
		frost:
			cold *
			Number(chance(day, 7) < 0.4) *
			ramp(3, 5.5, hour) *
			(1 - ramp(7.2, 8.8, hour)) *
			0.6,
		eclipse: 0,
		fires: 1,
	}
	switch (spell) {
		case 'storm': {
			return {
				...weather,
				cloud: 1,
				rain: 1,
				wet: 1,
				haze: 0,
				wind: 7,
				frost: 0,
			}
		}
		case 'drought': {
			return { ...weather, cloud: weather.cloud * 0.3, haze: 0.9, green: 0 }
		}
		case 'frost': {
			return { ...weather, cloud: 0.5, frost: 1, green: green * 0.4 }
		}
		case 'eclipse': {
			return { ...weather, cloud: weather.cloud * 0.3, rain: 0, eclipse: 1 }
		}
		case 'newfire': {
			return { ...weather, fires: 0 }
		}
		default: {
			return weather
		}
	}
}

/** What the materials of everything out of doors are told of the weather. */
export const AIR = {
	uWet: { value: 0 },
	uRain: { value: 0 },
	uGreen: { value: 0.4 },
	uFrost: { value: 0 },
	uWind: { value: 2 },
	/** Firelight seen from above: strength, then where it comes from. */
	uFireMap: { value: null as Texture | null },
	/** Corner of the map, metres a side, and how bright fires are. */
	uFireArea: { value: new Vector4(0, 0, 1, 0) },
	uFireColor: { value: new Color(1, 0.36, 0.09) },
}

/** Light of the fires on a surface; needs `AIR` and the place in the world. */
export const FIRELIGHT = /* glsl */ `
	uniform sampler2D uFireMap;
	uniform vec4 uFireArea;
	uniform vec3 uFireColor;
	vec3 firelight(vec3 at, vec3 facing) {
		vec2 spot = (at.xz - uFireArea.xy) / uFireArea.z;
		vec2 rim = min(spot, 1.0 - spot);
		if (uFireArea.w <= 0.0 || min(rim.x, rim.y) <= 0.0) return vec3(0.0);
		vec4 fire = texture2D(uFireMap, spot);
		if (fire.r < 0.0005) return vec3(0.0);
		vec3 to = vec3(fire.g, fire.a, fire.b) / fire.r;
		to.y -= at.y;
		float flat2 = dot(to.xz, to.xz) + 0.6;
		float reach = flat2 / (flat2 + to.y * to.y);
		float lit = clamp(dot(facing, normalize(to)) * 0.8 + 0.2, 0.0, 1.0);
		return uFireColor * (fire.r * reach * lit * uFireArea.w
			* smoothstep(0.0, 0.08, min(rim.x, rim.y)));
	}`
