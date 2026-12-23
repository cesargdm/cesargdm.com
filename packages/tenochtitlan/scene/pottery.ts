import { TorusGeometry } from 'three'

import type { Mesher, Point, Ring } from './mesher'

/**
 * The wares of the Basin of Mexico about 1500, built without a wheel: thin
 * orange pots with black lines (Aztec III), Texcoco's burnished red with black
 * and white, Cholula's many colours, and plain ollas, comales and basins.
 */
const SLIP = {
	orange: '#c47440',
	pale: '#cf8f5d',
	buff: '#b88a62',
	brown: '#8d5638',
	red: '#8c2f22',
	black: '#29211d',
	white: '#e8dec8',
	blue: '#2f7f9e',
	sooty: '#40322a',
	inside: '#33251d',
	ember: '#e0641c',
	ash: '#5b514a',
}

type Ware = {
	/** Metres, rim to foot, as drawn below. */
	h: number
	rings: Ring[]
	/** Bodies it was made in; one is picked for each pot. */
	slips: string[]
	/** Height and radius of what it holds. */
	fill?: readonly [r: number, y: number]
	handles?: { count: number; r: number; y: number; size: number }
	feet?: { r: number; h: number }
}

const { orange, pale, buff, brown, red, black, white, blue, sooty } = SLIP

const WARES = {
	/** Comitl: the cooking pot, round so that it sits among three stones. */
	olla: {
		h: 0.34,
		rings: [
			[0.03, 0],
			[0.13, 0.03],
			[0.19, 0.1],
			[0.2, 0.16],
			[0.17, 0.23],
			[0.12, 0.28],
			[0.115, 0.3],
			[0.145, 0.34],
			[0.13, 0.34],
			[0.1, 0.3],
			[0.1, 0.27],
		],
		slips: [buff, brown, orange, brown],
		fill: [0.105, 0.28],
		handles: { count: 2, r: 0.155, y: 0.26, size: 0.045 },
	},
	/** Tzotzocolli: carried by its handles on a band across the brow. */
	cantaro: {
		h: 0.5,
		rings: [
			[0.07, 0],
			[0.15, 0.06],
			[0.2, 0.16],
			[0.2, 0.22],
			[0.17, 0.3],
			[0.1, 0.37],
			[0.07, 0.4, red],
			[0.065, 0.44],
			[0.1, 0.5, red],
			[0.085, 0.5, red],
			[0.055, 0.45, SLIP.inside],
		],
		slips: [pale, orange, buff],
		fill: [0.058, 0.44],
		handles: { count: 3, r: 0.185, y: 0.25, size: 0.045 },
	},
	/** Great store jar for water, grain or pulque, half sunk in its corner. */
	tinaja: {
		h: 0.8,
		rings: [
			[0.16, 0],
			[0.29, 0.12],
			[0.37, 0.32],
			[0.37, 0.46],
			[0.31, 0.6],
			[0.25, 0.68],
			[0.24, 0.72, red],
			[0.29, 0.8, red],
			[0.26, 0.8, red],
			[0.22, 0.72, SLIP.inside],
			[0.23, 0.66, SLIP.inside],
		],
		slips: [buff, pale, brown],
		fill: [0.225, 0.68],
	},
	/** Apaztli: the washing, dyeing and soaking basin. */
	basin: {
		h: 0.2,
		rings: [
			[0.14, 0],
			[0.2, 0.04],
			[0.27, 0.16],
			[0.3, 0.2, red],
			[0.27, 0.2, red],
			[0.24, 0.15],
			[0.2, 0.1],
		],
		slips: [orange, brown, buff],
		fill: [0.23, 0.13],
	},
	/** Aztec III serving bowl: black hoops under a black rim. */
	bowl: {
		h: 0.09,
		rings: [
			[0.05, 0],
			[0.09, 0.02],
			[0.118, 0.05],
			[0.122, 0.057, black],
			[0.126, 0.066],
			[0.129, 0.073, black],
			[0.131, 0.082, [black, orange]],
			[0.133, 0.09, black],
			[0.124, 0.09, black],
			[0.112, 0.05],
			[0.09, 0.03, black],
			[0.05, 0.016],
			[0, 0.014, [black, orange]],
		],
		slips: [orange, orange, pale],
	},
	/** Molcajete: three feet, and a floor scored for grinding chillies. */
	molcajete: {
		h: 0.1,
		rings: [
			[0, 0.035],
			[0.07, 0.035],
			[0.115, 0.075],
			[0.12, 0.085, [black, orange]],
			[0.125, 0.1, black],
			[0.114, 0.1, black],
			[0.095, 0.065],
			[0.06, 0.047, black],
			[0, 0.045, [sooty, brown]],
		],
		slips: [orange],
		feet: { r: 0.065, h: 0.045 },
	},
	/** Cholula plate, in the colours of the painted books. */
	plate: {
		h: 0.06,
		rings: [
			[0, 0.03],
			[0.08, 0.03],
			[0.125, 0.06],
			[0.118, 0.063, black],
			[0.1, 0.05, [red, white, black, white]],
			[0.085, 0.043, white],
			[0.07, 0.04, black],
			[0.045, 0.039, [orange, red]],
			[0, 0.039, white],
		],
		slips: [orange],
		feet: { r: 0.075, h: 0.035 },
	},
	/** Pulque goblet of Texcoco: red, with black and white steps. */
	goblet: {
		h: 0.17,
		rings: [
			[0.05, 0],
			[0.045, 0.012, black],
			[0.024, 0.05],
			[0.022, 0.065, white],
			[0.045, 0.09],
			[0.056, 0.115, [black, white]],
			[0.062, 0.14, [white, red]],
			[0.066, 0.155, black],
			[0.068, 0.17, red],
			[0.06, 0.17, red],
			[0.045, 0.12],
		],
		slips: [red],
		fill: [0.055, 0.15],
	},
	/** Comal: the wide griddle for tortillas, burnt black beneath. */
	comal: {
		h: 0.055,
		rings: [
			[0, 0, sooty],
			[0.12, 0.004, sooty],
			[0.21, 0.03, sooty],
			[0.235, 0.055, brown],
			[0.222, 0.055],
			[0.19, 0.033],
			[0.1, 0.02],
			[0, 0.018],
		],
		slips: [buff, brown],
	},
	/** Rough salt pots of the lake shore, printed by the cloth they dried on. */
	saltpot: {
		h: 0.26,
		rings: [
			[0.08, 0],
			[0.1, 0.05, [buff, pale]],
			[0.12, 0.12, [pale, buff]],
			[0.14, 0.19, [buff, pale]],
			[0.16, 0.26],
			[0.14, 0.26],
			[0.13, 0.2],
		],
		slips: [pale],
		fill: [0.137, 0.23],
	},
	/** Rain god's jar, blue, as buried at the Templo Mayor. */
	tlaloc: {
		h: 0.35,
		rings: [
			[0.07, 0],
			[0.13, 0.05],
			[0.16, 0.13],
			[0.15, 0.2],
			[0.11, 0.26],
			[0.1, 0.29, white],
			[0.13, 0.35, black],
			[0.115, 0.35, black],
			[0.085, 0.3, SLIP.inside],
		],
		slips: [blue],
		fill: [0.09, 0.3],
	},
} satisfies Record<string, Ware>

export type PotKind = keyof typeof WARES

type PotOptions = {
	/** Metres high, if not the usual size. */
	h?: number | undefined
	color?: string | undefined
	/** Colour of what is in it; an empty pot is dark inside. */
	fill?: string | undefined
	angle?: number
	sides?: number
	/** No painted slip: green ware, or a pot blackened on the fire. */
	bare?: boolean
}

/** The same spot always gets the same pot. */
const pickAt = <T>(list: readonly T[], [x, y, z]: Point) =>
	list[Math.abs(Math.floor(x * 37 + z * 53 + y * 71)) % list.length]!

const handle = new TorusGeometry(1, 0.24, 4, 6, Math.PI)
const loop = new TorusGeometry(1, 0.32, 5, 10)
const leanHandle = new TorusGeometry(1, 0.3, 3, 4, Math.PI)
const leanLoop = new TorusGeometry(1, 0.4, 3, 6)

/**
 * The lean profile, for vessels drawn in their thousands: rings that move the
 * outline less than `by` go, leaving their paint to the band that replaces them.
 */
function thin(rings: readonly Ring[], by: number) {
	const kept = [...rings]
	for (let i = 1; i < kept.length - 1; i++) {
		const [ar, ay] = kept[i - 1]!
		const [r, y, paint] = kept[i]!
		const [br, bh, next] = kept[i + 1]!
		const dr = br - ar
		const dy = bh - ay
		const t = Math.max(
			0,
			Math.min(1, ((r - ar) * dr + (y - ay) * dy) / (dr * dr + dy * dy || 1)),
		)
		if (Math.hypot(r - ar - dr * t, y - ay - dy * t) > by) continue
		kept.splice(i, 1)
		if (paint && !next) kept[i] = [br, bh, paint]
	}
	return kept
}
const ball = (at: Point, r: number, h: number): Ring[] =>
	[0, 0.5, 1, 1.5, 2, 2.5, 3].map((step) => {
		const a = (step / 3) * Math.PI
		return [Math.sin(a) * r, at[1] + h / 2 - (Math.cos(a) * h) / 2]
	})

export function pot(
	m: Mesher,
	kind: PotKind,
	at: Point,
	{
		h,
		color,
		fill,
		angle = 0,
		sides = kind === 'tinaja' ? 14 : 10,
		bare = false,
	}: PotOptions = {},
) {
	const ware: Ware = WARES[kind]
	const s = (h ?? ware.h) / ware.h
	const body = color ?? pickAt(ware.slips, at)
	const lean = sides <= 7
	m.made('clay', () =>
		m.at(at[0], at[1], at[2], angle, () => {
			const rings = (lean ? thin(ware.rings, 0.014) : ware.rings).map(
				([r, y, paint]): Ring => [r * s, y * s, bare ? undefined : paint],
			)
			if (ware.fill) {
				const [r, y] = ware.fill
				const inside = bare ? body : SLIP.inside
				rings.push([r * s, y * s, inside], [0, y * s, fill ?? inside])
			}
			m.lathe([0, 0, 0], rings, body, sides)
			for (let i = 0; i < (ware.handles?.count ?? 0); i++) {
				const { count, r, y, size } = ware.handles!
				m.at(0, 0, 0, (i / count) * Math.PI * 2 + 0.4, () =>
					m.add(lean ? leanHandle : handle, [r * s, y * s, 0], body, {
						turn: [0, 0, -Math.PI / 2],
						scale: [size * s, size * s, size * s],
					}),
				)
			}
			for (let i = 0; i < (ware.feet ? 3 : 0); i++) {
				const a = (i / 3) * Math.PI * 2
				const { r, h: up } = ware.feet!
				m.round(
					[Math.cos(a) * r * s, 0, Math.sin(a) * r * s],
					0.007 * s,
					0.018 * s,
					up * s,
					body,
					{ sides: lean ? 3 : 5 },
				)
			}
			if (kind !== 'tlaloc') return
			// Goggles, moustache and fangs, looking west.
			const ring = new TorusGeometry(0.036 * s, 0.011 * s, 5, 10)
			for (const side of [-1, 1])
				m.add(ring, [-0.145 * s, 0.19 * s, side * 0.055 * s], white, {
					turn: [0, Math.PI / 2, 0],
				})
			ring.dispose()
			m.box([-0.155 * s, 0.115 * s, 0], [0.03 * s, 0.022 * s, 0.13 * s], white)
			for (const side of [-1.5, -0.5, 0.5, 1.5])
				m.frustum(
					[-0.158 * s, 0.075 * s, side * 0.028 * s],
					[0.004, 0.004],
					[0.02 * s, 0.018 * s],
					0.042 * s,
					white,
				)
		}),
	)
}

/**
 * Several of a kind one in another, as potters stacked them for market. Seven
 * sides or fewer draws the lean vessel.
 */
export function stack(
	m: Mesher,
	kind: 'bowl' | 'plate' | 'comal' | 'molcajete',
	[x, y, z]: Point,
	count: number,
	sides = 8,
) {
	const gap = { bowl: 0.03, plate: 0.026, comal: 0.024, molcajete: 0.05 }[kind]
	for (let i = 0; i < count; i++)
		pot(m, kind, [x + Math.sin(i * 2.4) * 0.008, y + i * gap, z], {
			angle: i * 0.7,
			sides,
		})
}

/**
 * Tlecuil: the waisted brazier of the temples, its belt of knobs tied in front
 * (west unless turned) with a bow, live coals in the dish. Ten sides or fewer
 * draws the lean one of the neighbourhood temples and posts.
 */
export function brazier(
	m: Mesher,
	[x, y, z]: Point,
	h: number,
	{
		color = SLIP.white,
		band = red,
		angle = 0,
		sides = 16,
	}: { color?: string; band?: string; angle?: number; sides?: number } = {},
) {
	const lean = sides <= 10
	m.fire([x, y + 0.92 * h, z], 0.7 * h, 'altar')
	m.made('clay', () =>
		m.at(x, y, z, angle, () => {
			const rings = [
				[0.36, 0],
				[0.38, 0.03],
				[0.37, 0.08, band],
				[0.28, 0.24],
				[0.22, 0.4],
				[0.25, 0.42, band],
				[0.25, 0.49, band],
				[0.22, 0.51, band],
				[0.27, 0.64],
				[0.38, 0.82],
				[0.43, 0.88],
				[0.47, 0.89, band],
				[0.48, 0.97, band],
				[0.45, 1, band],
				[0.39, 1, color],
				[0.35, 0.92, black],
				[0.2, 0.95, SLIP.ash],
				[0, 0.99, sooty],
			] as Ring[]
			m.lathe(
				[0, 0, 0],
				(lean ? thin(rings, 0.03) : rings).map(([r, up, paint]) => [
					r * h,
					up * h,
					paint,
				]),
				color,
				sides,
			)
			m.detail(() => {
				const knob = (at: Point, r: number, up: number, paint: string) => {
					if (!lean) m.lathe(at, ball([0, 0, 0], r, up), paint, 5)
					else m.frustum(at, [r * 2, r * 2], [r, r], up * 0.8, paint)
				}
				for (const [row, count, r] of [
					[0.17, lean ? 5 : 9, 0.32],
					[0.7, lean ? 5 : 9, 0.31],
				] as const)
					for (let i = 0; i < count; i++) {
						const a = ((i + 0.5) / count) * Math.PI * 2
						knob(
							[Math.cos(a) * r * h, row * h, Math.sin(a) * r * h],
							0.035 * h,
							0.07 * h,
							color,
						)
					}
				// The bow: two loops, a knot and two hanging ends.
				for (const side of [-1, 1]) {
					m.add(
						lean ? leanLoop : loop,
						[-0.27 * h, 0.47 * h, side * 0.1 * h],
						band,
						{
							turn: [side * 0.35, Math.PI / 2, 0],
							scale: [0.075 * h, 0.045 * h, 0.09 * h],
						},
					)
					m.box(
						[-0.27 * h, 0.24 * h, side * 0.05 * h],
						[0.03 * h, 0.2 * h, 0.06 * h],
						band,
					)
				}
				m.box([-0.27 * h, 0.415 * h, 0], [0.06 * h, 0.08 * h, 0.07 * h], band)
				const coals = lean ? 4 : 9
				for (let i = 0; i < coals; i++) {
					const a = i * 2.4
					const r = Math.sqrt(i / coals) * 0.28 * h
					knob(
						[Math.cos(a) * r, 0.93 * h, Math.sin(a) * r],
						0.06 * h,
						0.08 * h,
						i % 3 ? SLIP.ember : sooty,
					)
				}
			})
		}),
	)
}

/** Tlemaitl, the "hand of fire": a priest's ladle for coals and copal. */
export function censer(m: Mesher, [x, y, z]: Point, angle = 0) {
	m.made('clay', () =>
		m.at(x, y, z, angle, () => {
			m.lathe(
				[0, 0, 0],
				[
					[0.03, 0],
					[0.07, 0.02, red],
					[0.09, 0.06, [orange, black]],
					[0.095, 0.075, red],
					[0.085, 0.075, red],
					[0.07, 0.05, sooty],
					[0, 0.055, SLIP.ember],
				],
				orange,
				10,
			)
			m.box([0.26, 0.035, 0], [0.38, 0.026, 0.026], red)
			// The handle ends in the head of a fire serpent.
			m.frustum([0.47, 0.02, 0], [0.09, 0.05], [0.05, 0.03], 0.055, blue)
		}),
	)
}
