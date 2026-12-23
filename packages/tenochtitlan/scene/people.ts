/* oxlint-disable no-bitwise -- what people wear is bit flags, shared with the shader */
import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Color,
	CylinderGeometry,
} from 'three'

import { PAINT } from './kit'
import { Mesher } from './mesher'
import type { Point } from './mesher'
import { pot } from './pottery'
import { ball, block, tube } from './sculpt'
import type { Solid } from './sculpt'

/**
 * What each part belongs to; a person draws the parts whose bits they have.
 * Below 1 << 23, past which a shader's floats round halves away.
 */
export const WEAR = {
	man: 1,
	woman: 1 << 1,
	loincloth: 1 << 2,
	cape: 1 << 3,
	/** A lord's long cotton cloak, with jade at the ears. */
	mantle: 1 << 4,
	/** A priest's, with his long matted hair. */
	tunic: 1 << 5,
	bob: 1 << 6,
	/** Married women's hair, wound into two points over the brow. */
	horns: 1 << 7,
	loose: 1 << 8,
	/** Shaved but for the nape, until a youth takes his first captive. */
	tuft: 1 << 9,
	topknot: 1 << 10,
	pole: 1 << 11,
	sandals: 1 << 12,
	load: 1 << 13,
	paddle: 1 << 14,
	arms: 1 << 15,
	goods: 1 << 16,
	jar: 1 << 17,
	staff: 1 << 18,
	stick: 1 << 19,
	metate: 1 << 20,
	loom: 1 << 21,
	broom: 1 << 22,
} as const
/** The same for canoes. */
export const HULL = { any: 1, cargo: 2, ferry: 4 } as const

/** What moves a part; `limb` in the shader. Right limbs are +, left ones -. */
export const LIMB = {
	trunk: 0,
	leg: 1,
	arm: 2,
	skirt: 3,
	cloak: 4,
	/** Held in both hands; y 0 is its tip. */
	shaft: 5,
	mano: 6,
	/** Stands upright in the right hand. */
	staff: 7,
	/** Lies on the ground, or is too far away to move. */
	still: 8,
} as const

/** How a part takes its colour: as given, or from the person wearing it. */
export const DYE = { painted: 0, cloth: 1, trim: 2, flesh: 3, hair: 4 } as const
type Dye = (typeof DYE)[keyof typeof DYE]

const { man, woman, loincloth, cape, mantle, tunic, bob, horns } = WEAR
const { loose, tuft, topknot, sandals, load, arms, goods } = WEAR
const { jar, staff, stick, metate, loom, broom, pole, paddle } = WEAR
export const PROPS =
	load |
	arms |
	goods |
	jar |
	staff |
	stick |
	metate |
	loom |
	broom |
	pole |
	paddle

/** Each is drawn with its own geometry, which leaves out what they never wear. */
export const CLASSES = {
	commoner: man | loincloth | cape | bob | tuft | topknot | sandals,
	noble: man | loincloth | mantle | bob | topknot | sandals,
	priest: man | tunic,
	warrior: man | loincloth | arms | bob | topknot | sandals,
	woman: woman | horns | loose,
} as const

export const HAIR = '#1a1310'
const SKIN = '#8f5b3c'
const COTTON = '#e9dec6'
const { cos, sin, max, min, abs, hypot, PI } = Math
const ss = (from: number, to: number, x: number) => {
	const t = max(0, min(1, (x - from) / (to - from)))
	return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t

type Shape = (...at: Parameters<Solid['d']>) => number
type Melt = readonly [solid: Pick<Solid, 'd'>, soft: number]

/** Solids melted into one another, each over its own softness. */
const blend =
	(...parts: Melt[]): Shape =>
	(x, y, z) => {
		let d = 1e3
		for (const [solid, k] of parts) {
			const own = solid.d(x, y, z)
			const near = max(k - abs(d - own), 0)
			d = min(d, own) - (k ? (near * near) / (4 * k) : 0)
		}
		return d
	}
const less =
	(shape: Shape, cut: Shape, k: number): Shape =>
	(x, y, z) => {
		const d = shape(x, y, z)
		const own = -cut(x, y, z)
		const near = max(k - abs(d - own), 0)
		return max(d, own) + (near * near) / (4 * k)
	}
const grown = (shape: Shape, by: number) => ({
	d: (x: number, y: number, z: number) => shape(x, y, z) - by,
})
/** Cloth hanging free: [height, radius forward, radius aside, centre x]. */
const hang = (
	rows: readonly (readonly [number, number, number, number?])[],
) => ({
	d: (x: number, y: number, z: number) => {
		let i = 1
		while (i < rows.length - 1 && rows[i]![0] < y) i++
		const [y0, a0, b0, c0 = 0] = rows[i - 1]!
		const [y1, a1, b1, c1 = 0] = rows[i]!
		const t = max(0, min(1, (y - y0) / (y1 - y0)))
		const a = mix(a0, a1, t)
		const b = mix(b0, b1, t)
		const flat = (hypot((x - mix(c0, c1, t)) / a, z / b) - 1) * min(a, b)
		return max(flat, y - rows.at(-1)![0], rows[0]![0] - y)
	},
})

const even = (count: number) =>
	Array.from({ length: count }, (_, i) => (i / count) * PI * 2)
/** Angles given for one side in degrees, from the front round to the back. */
const facing = (half: readonly number[]) => {
	const right = half.map((a) => (a * PI) / 180)
	const left = right
		.filter((a) => a > 0.01 && a < PI - 0.01)
		.map((a) => PI * 2 - a)
	return [...right, ...left.toReversed()]
}

type LoftOptions = {
	/** How far from the middle to start looking for the surface. */
	reach?: number
	axis?: 'x' | 'y'
	/** Leaves a gap between the last column and the first. */
	open?: boolean
	/** Pushes the surface out, for folds. */
	swell?: (angle: number, at: number) => number
}

/**
 * Drops rings of points onto a shape: edge loops where joints bend, and any
 * number of triangles from one definition. Rings are [along, across, across]
 * in ascending order; one past the end closes the shape.
 */
function loft(
	shape: Shape,
	rings: readonly Point[],
	turns: readonly number[] | ((at: number) => readonly number[]),
	{ reach = 0.5, axis = 'y', open = false, swell }: LoftOptions = {},
) {
	const position: number[] = []
	const normal: number[] = []
	const index: number[] = []
	const place = (s: number, u: number, v: number): Point =>
		axis === 'y' ? [u, s, v] : [s, u, v]
	let wide = 0
	for (const [s, cu, cv] of rings) {
		const angles = typeof turns === 'function' ? turns(s) : turns
		wide = angles.length
		for (const a of angles) {
			const on = (r: number) => place(s, cu + cos(a) * r, cv + sin(a) * r)
			let r = reach
			for (let i = 0; i < 60 && r > 0; i++) {
				const gap = shape(...on(r))
				if (gap < 2e-4) break
				r -= gap * 0.8
			}
			r = max(r, 0)
			const [x, y, z] = on(r)
			const e = 0.004
			const n = [
				shape(x + e, y, z) - shape(x - e, y, z),
				shape(x, y + e, z) - shape(x, y - e, z),
				shape(x, y, z + e) - shape(x, y, z - e),
			] as const
			const l = hypot(...n) || 1
			position.push(...on(swell && r ? r + swell(a, s) : r))
			normal.push(n[0] / l, n[1] / l, n[2] / l)
		}
	}
	const last = open ? wide - 1 : wide
	for (let i = 0; i < rings.length - 1; i++)
		for (let j = 0; j < last; j++) {
			const a = i * wide + j
			const b = i * wide + ((j + 1) % wide)
			const [c, e] = [a + wide, b + wide]
			if (axis === 'y') index.push(a, c, b, b, c, e)
			else index.push(a, b, c, b, e, c)
		}
	const geometry = new BufferGeometry()
	geometry.setAttribute(
		'position',
		new BufferAttribute(new Float32Array(position), 3),
	)
	geometry.setAttribute(
		'normal',
		new BufferAttribute(new Float32Array(normal), 3),
	)
	geometry.setIndex(index)
	if (swell) geometry.computeVertexNormals()
	return geometry
}

/** The left one of a pair. */
function mirrored(source: BufferGeometry) {
	const geometry = source.clone().scale(1, 1, -1)
	const index = geometry.index!
	for (let i = 0; i < index.count; i += 3) {
		const a = index.getX(i)
		index.setX(i, index.getX(i + 1))
		index.setX(i + 1, a)
	}
	return geometry
}

type Bend = readonly [number, number, number, number]
/** How far each joint above a point of a limb turns it. */
function bendOf(limb: number, y: number, hem: readonly [number, number]): Bend {
	const spine = ss(0.86, 1.12, y)
	const kind = abs(limb)
	if (kind === LIMB.trunk) return [ss(1.34, 1.41, y), 0, spine, 0]
	if (kind === LIMB.leg)
		return [1 - ss(0.405, 0.505, y), 1 - ss(0.045, 0.1, y), 0, 0]
	if (kind === LIMB.arm)
		return [1 - ss(1.01, 1.09, y), 1 - ss(0.65, 0.74, y), 1, 0]
	if (kind === LIMB.skirt || kind === LIMB.cloak)
		return [0, 0, spine, max(0, min(1, (hem[1] - y) / (hem[1] - hem[0])))]
	return [0, 0, 1, 0]
}

type Look = {
	dye?: Dye
	color?: string
	limb?: number
	/** Bottom and top of hanging cloth, which stirs most at the bottom. */
	hem?: readonly [number, number]
	/** For stiff things strapped to a limb. */
	bend?: Bend
	/** Light that reaches a point, 0 to 1. */
	shade?: (at: Point, normal: Point) => number
}

export class Figure {
	private readonly parts: {
		kinds: number
		position: number[]
		normal: number[]
		color: number[]
		part: number[]
		bend: number[]
		index: number[]
	}[] = []

	constructor(build: (figure: Figure) => void) {
		build(this)
	}

	add(
		kinds: number,
		source: BufferGeometry,
		{
			dye = DYE.painted,
			color = '#ffffff',
			limb = 0,
			hem = [0, 1],
			bend,
			shade,
		}: Look = {},
	) {
		const { position, normal, color: painted } = source.attributes
		const { r, g, b } = new Color(color)
		const part: Figure['parts'][number] = {
			kinds,
			position: [],
			normal: [],
			color: [],
			part: [],
			bend: [],
			index: source.index
				? Array.from(source.index.array)
				: Array.from({ length: position!.count }, (_, i) => i),
		}
		for (let i = 0; i < position!.count; i++) {
			const at = [
				position!.getX(i),
				position!.getY(i),
				position!.getZ(i),
			] as const
			const out = [normal!.getX(i), normal!.getY(i), normal!.getZ(i)] as const
			part.position.push(...at)
			part.normal.push(...out)
			if (painted)
				part.color.push(painted.getX(i), painted.getY(i), painted.getZ(i))
			else part.color.push(r, g, b)
			part.color.push(shade ? shade(at, out) : 1)
			part.part.push(kinds, limb, dye)
			part.bend.push(...(bend ?? bendOf(limb, at[1], hem)))
		}
		this.parts.push(part)
		source.dispose()
	}

	/** The parts that any of `kinds` wear. */
	geometry(kinds: number) {
		const all = {
			position: [] as number[],
			normal: [] as number[],
			color: [] as number[],
			part: [] as number[],
			bend: [] as number[],
		}
		const index: number[] = []
		for (const part of this.parts) {
			if (!(part.kinds & kinds)) continue
			const start = all.position.length / 3
			for (const i of part.index) index.push(i + start)
			for (const name of [
				'position',
				'normal',
				'color',
				'part',
				'bend',
			] as const)
				for (const value of part[name]) all[name].push(value)
		}
		const whole = (values: number[], most: number) =>
			values.map((value) => Math.round(max(-1, min(1, value)) * most))
		const count = all.position.length / 3
		// Metal reads attributes in steps of four bytes, hence the fourth value.
		const normal = new Int8Array(count * 4)
		for (const [i, value] of whole(all.normal, 127).entries())
			normal[Math.floor(i / 3) * 4 + (i % 3)] = value
		const geometry = new BufferGeometry()
		for (const [name, attribute] of [
			['position', new BufferAttribute(new Float32Array(all.position), 3)],
			['normal', new BufferAttribute(normal, 4, true)],
			[
				'color',
				new BufferAttribute(new Uint16Array(whole(all.color, 65_535)), 4, true),
			],
			['part', new BufferAttribute(new Float32Array(all.part), 3)],
			[
				'bend',
				new BufferAttribute(new Uint8Array(whole(all.bend, 255)), 4, true),
			],
		] as const)
			geometry.setAttribute(name, attribute)
		geometry.setIndex(index)
		return geometry
	}
}

/** Bodies face +x with their right hand to +z: 1.6 m tall, arms hanging. */
function bodyOf(female: boolean) {
	const wide = female ? 0.9 : 1
	const twin = (at: Point, radii: Point, soft: number): Melt[] =>
		[-1, 1].map((side) => [ball([at[0], at[1], at[2] * side], radii), soft])
	const neck = tube(
		[
			[-0.022, 1.3, 0],
			[0, 1.43, 0],
		],
		female ? 0.046 : 0.055,
		female ? 0.041 : 0.05,
	)
	const shoulder = female ? 0.13 : 0.148
	const trunk = blend(
		[ball([0, 0.88, 0], [0.095, 0.1, female ? 0.152 : 0.14]), 0],
		[ball([0.005, 1.03, 0], [0.086, 0.16, female ? 0.112 : 0.124]), 0.08],
		[ball([-0.005, 1.2, 0], [0.102, 0.17, female ? 0.132 : 0.15]), 0.08],
		[
			tube(
				[
					[-0.012, 1.272, -shoulder],
					[-0.018, 1.335, -0.045],
					[-0.018, 1.335, 0.045],
					[-0.012, 1.272, shoulder],
				],
				female ? 0.04 : 0.047,
			),
			0.06,
		],
		...(female ? [] : twin([0.066, 1.215, 0.062], [0.036, 0.05, 0.062], 0.04)),
		...twin([-0.048, 0.86, 0.06], [0.07, 0.085, 0.072], 0.05),
		[neck, 0.045],
	)
	const leg = blend(
		[
			tube(
				[
					[0, 0.86, 0.078],
					[0.004, 0.455, 0.08],
				],
				0.079 * wide,
				0.05 * wide,
			),
			0,
		],
		[ball([0.014, 0.455, 0.08], [0.044, 0.055, 0.044]), 0.03],
		[
			tube(
				[
					[0.002, 0.45, 0.08],
					[-0.006, 0.25, 0.08],
					[0, 0.07, 0.08],
				],
				0.047 * wide,
				0.031 * wide,
			),
			0.03,
		],
		[ball([-0.022, 0.335, 0.08], [0.046 * wide, 0.095, 0.046 * wide]), 0.03],
	)
	const foot = blend(
		[
			tube(
				[
					[-0.03, 0.038, 0.08],
					[0.045, 0.05, 0.08],
					[0.13, 0.026, 0.084],
				],
				0.036,
				0.021,
			),
			0,
		],
		[block([0.115, 0.02, 0.084], [0.062, 0.02, 0.043], 0.018), 0.03],
		[
			tube(
				[
					[0, 0.13, 0.08],
					[0, 0.05, 0.08],
				],
				0.033,
			),
			0.03,
		],
	)
	const arm = blend(
		[
			tube(
				[
					[-0.01, 1.27, 0.168],
					[-0.01, 1.05, 0.187],
				],
				0.047 * wide,
				0.036 * wide,
			),
			0,
		],
		[ball([-0.01, 1.262, 0.174], [0.056 * wide, 0.068, 0.05 * wide]), 0.04],
		[
			tube(
				[
					[-0.01, 1.05, 0.187],
					[-0.004, 0.79, 0.194],
				],
				0.036 * wide,
				0.024 * wide,
			),
			0.02,
		],
		[ball([-0.006, 0.985, 0.19], [0.041 * wide, 0.075, 0.037 * wide]), 0.02],
		[block([0.004, 0.735, 0.195], [0.037 * wide, 0.052, 0.015], 0.014), 0.025],
		[block([0.008, 0.665, 0.192], [0.033 * wide, 0.052, 0.011], 0.011), 0.015],
	)
	const thumb = blend([
		tube(
			[
				[0.02, 0.775, 0.192],
				[0.048, 0.735, 0.186],
				[0.05, 0.695, 0.182],
			],
			0.014,
			0.01,
		),
		0,
	])
	const head = less(
		blend(
			[ball([-0.01, 1.518, 0], [0.095, 0.088, 0.076]), 0],
			[
				ball(
					[0.018, 1.452, 0],
					female ? [0.06, 0.068, 0.054] : [0.066, 0.07, 0.059],
				),
				0.05,
			],
			[ball([0.056, 1.407, 0], [0.026, 0.022, female ? 0.022 : 0.03]), 0.03],
			// The nose: high-bridged, broad at the wings.
			[
				tube(
					[
						[0.079, 1.503, 0],
						[0.101, 1.464, 0],
					],
					0.009,
					female ? 0.012 : 0.0145,
				),
				0.016,
			],
			...twin([0.085, 1.458, 0.011], [0.013, 0.009, 0.01], 0.01),
			[ball([0.083, 1.429, 0], [0.011, 0.007, 0.025]), 0.012],
			[ball([0.081, 1.418, 0], [0.011, 0.008, 0.021]), 0.01],
			...(female
				? []
				: ([
						[
							tube(
								[
									[0.074, 1.511, -0.03],
									[0.074, 1.511, 0.03],
								],
								0.011,
							),
							0.02,
						],
					] satisfies Melt[])),
			...twin([0.052, 1.466, 0.043], [0.026, 0.02, 0.022], 0.025),
			...twin([-0.008, 1.48, 0.077], [0.02, 0.031, 0.009], 0.008),
			[neck, 0.03],
		),
		blend(...twin([0.094, 1.49, 0.032], [0.02, 0.012, 0.019], 0)),
		0.014,
	)
	const both =
		(shape: Shape): Shape =>
		(x, y, z) =>
			shape(x, y, abs(z))
	const [legs, feet, sleeves] = [both(leg), both(foot), both(arm)]
	const whole: Shape = (x, y, z) =>
		min(
			trunk(x, y, z),
			legs(x, y, z),
			feet(x, y, z),
			sleeves(x, y, z),
			head(x, y, z),
		)
	return { trunk, leg, foot, arm, thumb, head, whole }
}

/** Soft shadow in hollows: under the chin, between the legs, behind cloth. */
const hollow =
	(occluder: Shape, floor = 0.35) =>
	([x, y, z]: Point, [nx, ny, nz]: Point) => {
		let open = 1
		for (const h of [0.03, 0.07, 0.14]) {
			const d = occluder(x + nx * h, y + ny * h, z + nz * h)
			open -= (max(0, h - d) / h) * 0.3
		}
		return max(floor, open)
	}

const row = (heights: readonly number[], x = 0, z = 0): Point[] =>
	heights.map((y) => [y, x, z])

const HEAD_RINGS = [
	1.37, 1.394, 1.407, 1.418, 1.4235, 1.43, 1.443, 1.457, 1.473, 1.49, 1.507,
	1.53, 1.56, 1.585, 1.6, 1.608,
]
/** Three levels: every fold of the face, a figure, and a silhouette. */
const LEVELS = [
	{
		trunk: facing([0, 20, 42, 66, 90, 114, 138, 160, 180]),
		trunkRows: [
			0.77, 0.8, 0.85, 0.91, 0.97, 1.03, 1.1, 1.16, 1.21, 1.26, 1.3, 1.33, 1.35,
			1.375, 1.41,
		],
		leg: 10,
		legRows: [
			0.05, 0.09, 0.15, 0.22, 0.29, 0.35, 0.405, 0.44, 0.475, 0.515, 0.6, 0.7,
			0.79, 0.86,
		],
		foot: [-0.067, -0.058, -0.03, 0.01, 0.055, 0.1, 0.14, 0.164, 0.178],
		footTurns: 10,
		arm: 8,
		armRows: [
			0.61, 0.62, 0.65, 0.69, 0.735, 0.775, 0.8, 0.88, 0.96, 1.01, 1.05, 1.09,
			1.16, 1.22, 1.27, 1.305, 1.325, 1.336,
		],
		head: facing([0, 7, 14, 22, 32, 46, 64, 82, 92, 104, 126, 152, 180]),
		headRows: HEAD_RINGS,
		cloth: 34,
		clothRows: 9,
		fold: 1,
	},
	{
		trunk: facing([0, 40, 90, 140, 180]),
		trunkRows: [0.77, 0.86, 1.02, 1.2, 1.31, 1.35, 1.41],
		leg: 5,
		legRows: [0.05, 0.1, 0.32, 0.42, 0.49, 0.62, 0.84],
		foot: [-0.067, -0.05, 0.05, 0.14, 0.18],
		footTurns: 4,
		arm: 5,
		armRows: [0.61, 0.66, 0.735, 0.8, 0.98, 1.05, 1.1, 1.26, 1.335],
		head: facing([0, 24, 50, 92, 136, 180]),
		headRows: [1.37, 1.41, 1.44, 1.472, 1.505, 1.56, 1.608],
		cloth: 14,
		clothRows: 4,
		fold: 0.6,
	},
	{
		trunk: facing([0, 90, 180]),
		trunkRows: [0.8, 1.03, 1.32, 1.4],
		leg: 3,
		legRows: [0.02, 0.45, 0.84],
		foot: [],
		footTurns: 0,
		arm: 3,
		armRows: [0.62, 1.05, 1.34],
		head: facing([0, 70, 130]),
		headRows: [1.38, 1.5, 1.607],
		cloth: 7,
		clothRows: 2,
		fold: 0,
	},
] as const

const between = (from: number, to: number, steps: number) =>
	Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps)

function drawPerson(f: Figure, detail: 0 | 1 | 2) {
	const level = LEVELS[detail]
	const flesh = { dye: DYE.flesh, color: SKIN }
	const hair = { dye: DYE.hair, color: HAIR }
	const folds = (count: number, most: number, top: number, bottom: number) =>
		level.fold
			? {
					swell: (a: number, y: number) =>
						most *
						level.fold *
						(1 - ss(bottom, top, y)) *
						(0.7 +
							sin(a * count + y * 2.5) +
							0.45 * sin(a * (count * 2 - 3) - y * 4)),
				}
			: { swell: () => 0 }
	const round = even(level.cloth)
	const steps = level.clothRows

	for (const female of [false, true]) {
		const kind = female ? woman : man
		const body = bodyOf(female)
		const shade = detail < 2 ? { shade: hollow(body.whole) } : {}
		const rows = female
			? level.trunkRows.filter((y) => y > 1.19)
			: level.trunkRows
		f.add(kind, loft(body.trunk, row(rows, -0.005), level.trunk), {
			...flesh,
			...shade,
		})
		f.add(
			kind,
			loft(body.head, row(level.headRows, 0), level.head, { reach: 0.2 }),
			{
				...flesh,
				...shade,
			},
		)
		const limbs: [number, BufferGeometry][] = [
			[
				LIMB.leg,
				loft(
					body.leg,
					row(
						female ? level.legRows.filter((y) => y < 0.65) : level.legRows,
						0,
						0.08,
					),
					even(level.leg),
					{ reach: 0.16 },
				),
			],
			[
				LIMB.arm,
				loft(
					body.arm,
					level.armRows.map((y): Point => [
						y,
						-0.004,
						mix(0.193, 0.174, ss(0.8, 1.3, y)),
					]),
					even(level.arm),
					{ reach: 0.12 },
				),
			],
		]
		if (level.foot.length)
			limbs.push([
				LIMB.leg,
				loft(
					body.foot,
					level.foot.map((x): Point => [x, 0.028, 0.081]),
					even(level.footTurns),
					{ reach: 0.12, axis: 'x' },
				),
			])
		if (detail === 0)
			limbs.push([
				LIMB.arm,
				loft(
					body.thumb,
					[
						[0.683, 0.05, 0.182],
						[0.695, 0.05, 0.182],
						[0.735, 0.047, 0.186],
						[0.775, 0.02, 0.192],
					],
					even(5),
					{ reach: 0.03 },
				),
			])
		for (const [limb, right] of limbs) {
			f.add(kind, mirrored(right), { ...flesh, ...shade, limb: -limb })
			f.add(kind, right, { ...flesh, ...shade, limb })
		}
		if (female) drawWoman(f, body)
		else drawMan(f, body)
	}

	function cap(shape: Shape, from: number, to: number, rowCount: number) {
		return loft(
			shape,
			row(between(from, to, detail ? 3 - detail : rowCount), -0.012),
			level.head,
			{ reach: 0.3 },
		)
	}

	function drawMan(f: Figure, body: ReturnType<typeof bodyOf>) {
		const cotton = { color: COTTON }
		if (detail < 2) {
			const wrap = grown(
				blend(
					[{ d: body.trunk }, 0],
					[{ d: body.leg }, 0.02],
					[{ d: (x, y, z) => body.leg(x, y, -z) }, 0.02],
				),
				0.015,
			)
			f.add(
				loincloth,
				loft(
					wrap.d,
					row(detail ? [0.8, 0.94] : [0.785, 0.83, 0.88, 0.935, 0.95]),
					level.trunk,
				),
				{ ...cotton, shade: hollow(body.whole, 0.6) },
			)
			f.add(
				loincloth,
				loft(
					ball([0.118, 0.905, 0], [0.026, 0.034, 0.042]).d,
					row(
						detail ? [0.86, 0.905, 0.95] : [0.868, 0.88, 0.905, 0.93, 0.942],
						0.118,
					),
					even(detail ? 4 : 8),
				),
				cotton,
			)
			const flap = (x: number, bottom: number) =>
				loft(
					hang([
						[bottom, 0.012, 0.062, x],
						[0.9, 0.012, 0.045, x > 0 ? 0.118 : -0.1],
					]).d,
					between(bottom, 0.89, detail ? 1 : 4).map((y): Point => [
						y,
						mix(x, x > 0 ? 0.118 : -0.1, (y - bottom) / (0.9 - bottom)),
						0,
					]),
					even(detail ? 4 : 8),
					{ reach: 0.1, ...folds(4, 0.004, 0.9, bottom) },
				)
			f.add(loincloth, flap(0.125, 0.54), {
				...cotton,
				limb: LIMB.skirt,
				hem: [0.54, 0.9],
			})
			f.add(loincloth, flap(-0.12, 0.62), {
				...cotton,
				limb: LIMB.skirt,
				hem: [0.62, 0.9],
			})
		}

		// Hair to the nape with a fringe over the brow, swept clear of the face.
		const mass = blend(
			[ball([-0.014, 1.522, 0], [0.108, 0.103, 0.092]), 0],
			[ball([-0.05, 1.445, 0], [0.066, 0.075, 0.078]), 0.05],
		)
		const face = blend([ball([0.085, 1.452, 0], [0.1, 0.092, 0.081]), 0])
		f.add(bob, cap(less(mass, face, 0.012), 1.385, 1.625, 9), hair)
		if (detail < 2) {
			f.add(
				tuft,
				loft(
					ball([-0.088, 1.45, 0], [0.034, 0.07, 0.042]).d,
					row([1.385, 1.41, 1.45, 1.49, 1.515], -0.088),
					even(6),
				),
				hair,
			)
			f.add(
				topknot,
				loft(
					blend(
						[ball([-0.03, 1.638, 0], [0.036, 0.03, 0.036]), 0],
						[
							tube(
								[
									[-0.03, 1.65, 0],
									[-0.055, 1.74, 0],
								],
								0.018,
								0.034,
							),
							0.01,
						],
					),
					[1.6, 1.625, 1.65, 1.67, 1.72, 1.76, 1.775].map((y): Point => [
						y,
						mix(-0.03, -0.055, max(0, (y - 1.65) / 0.09)),
						0,
					]),
					even(detail ? 5 : 8),
				),
				hair,
			)
			f.add(
				topknot,
				new CylinderGeometry(0.024, 0.024, 0.02, 8).translate(-0.034, 1.664, 0),
				{ color: '#a5342a' },
			)
			for (const side of [-1, 1])
				f.add(
					mantle,
					new CylinderGeometry(0.016, 0.016, 0.014, 8)
						.rotateX(PI / 2)
						.translate(0, 1.45, side * 0.082),
					{ color: '#4f9a7c' },
				)
			for (const side of [1, -1])
				f.add(
					sandals,
					detail
						? new BoxGeometry(0.25, 0.012, 0.094).translate(
								0.055,
								0,
								side * 0.082,
							)
						: new CylinderGeometry(0.052, 0.047, 0.014, 12)
								.scale(2.5, 1, 0.98)
								.translate(0.054, 0.001, side * 0.082),
					{ color: '#a98a58', limb: side * LIMB.leg },
				)
			for (const side of [1, -1])
				f.add(
					sandals,
					new CylinderGeometry(
						0.044,
						0.046,
						0.055,
						8,
						1,
						true,
						PI * 0.95,
						PI * 1.1,
					).translate(-0.016, 0.034, side * 0.08),
					{ color: '#c7a56b', limb: side * LIMB.leg },
				)
		}

		// The tilmatli: over the left arm, knotted on the right shoulder, open
		// down that side.
		const left: Shape = (x, y, z) => body.arm(x, y, -z)
		const cloak = (long: boolean) => {
			const hem = long ? 0.21 : 0.5
			const under = blend(
				[grown(body.trunk, 0.018), 0],
				[grown(left, 0.02), 0.09],
				[
					hang([
						[hem, long ? 0.2 : 0.185, long ? 0.265 : 0.25],
						[0.95, 0.168, 0.228],
						[1.2, 0.122, 0.175],
						[1.27, 0.07, 0.12],
					]),
					0.08,
				],
			)
			const turns = (y: number) => {
				// The gap closes at the knot.
				const gap = mix(0.95, 0.16, ss(1.05, 1.36, y))
				const middle = mix(1.5, 1.12, ss(1.05, 1.36, y))
				return between(middle + gap, middle - gap + PI * 2, level.cloth)
			}
			const heights =
				detail === 2
					? [hem, 0.95, 1.31, 1.39]
					: [
							...between(hem, 1.18, steps),
							...(detail
								? [1.29, 1.35, 1.392]
								: [1.23, 1.28, 1.315, 1.34, 1.36, 1.378, 1.392, 1.4]),
						]
			f.add(
				long ? mantle : cape,
				loft(under, row(heights, -0.008, -0.012), turns, {
					open: true,
					...folds(6, 0.017, 1.3, hem),
				}),
				{
					dye: DYE.cloth,
					limb: LIMB.cloak,
					hem: [hem, 1.3],
					...(detail < 2 && { shade: hollow(body.whole, 0.75) }),
				},
			)
		}
		cloak(false)
		cloak(true)
		if (detail < 2)
			for (const [at, radii] of [
				[
					[0.052, 1.358, 0.098],
					[0.03, 0.024, 0.032],
				],
				[
					[0.09, 1.325, 0.108],
					[0.02, 0.042, 0.02],
				],
			] as const)
				f.add(
					cape | mantle,
					loft(
						ball(at, radii).d,
						row(
							[-1.05, -0.7, 0, 0.7, 1.05].map((h) => at[1] + h * radii[1]),
							at[0],
							at[2],
						),
						even(detail ? 4 : 7),
						{ reach: 0.08 },
					),
					{ dye: DYE.cloth, bend: [0, 0, 1, 0] },
				)

		// The priest's sleeveless xicolli, tied in front, with a fringe.
		const gown = blend(
			[grown(body.trunk, 0.022), 0],
			[
				hang([
					[0.5, 0.17, 0.205],
					[0.95, 0.135, 0.185],
					[1.2, 0.118, 0.17],
					[1.27, 0.07, 0.12],
				]),
				0.06,
			],
		)
		f.add(
			tunic,
			loft(
				gown,
				row(
					detail === 2
						? [0.5, 1, 1.31, 1.39]
						: [
								...between(0.5, 1.2, steps),
								1.25,
								1.29,
								1.32,
								1.345,
								1.365,
								1.383,
								1.396,
							],
					-0.008,
				),
				round,
				folds(7, 0.008, 1.2, 0.5),
			),
			{ dye: DYE.cloth, limb: LIMB.skirt, hem: [0.5, 1.2] },
		)
		const mane = blend(
			[ball([-0.016, 1.524, 0], [0.112, 0.108, 0.096]), 0],
			[
				tube(
					[
						[-0.08, 1.5, 0],
						[-0.115, 1.3, 0],
						[-0.13, 1.06, 0],
					],
					0.082,
					0.042,
				),
				0.05,
			],
		)
		f.add(
			tunic,
			loft(
				less(mane, face, 0.012),
				[
					...(detail
						? [1.03, 1.3, 1.44, 1.54]
						: [1.01, 1.03, 1.1, 1.2, 1.3, 1.38, 1.42, 1.46, 1.5, 1.54, 1.58]
					).map((y): Point => [y, mix(-0.12, -0.012, ss(1.32, 1.44, y)), 0]),
					...row(detail ? [1.632] : [1.61, 1.628, 1.633], -0.012),
				],
				level.head,
				{
					reach: 0.3,
					...(!detail && {
						swell: (a: number, y: number) =>
							0.006 * sin(a * 9 + y * 60) * (1 - ss(1.3, 1.5, y)),
					}),
				},
			),
			hair,
		)
		if (detail === 0)
			f.add(
				tunic,
				new CylinderGeometry(0.066, 0.066, 0.035, 10).translate(-0.12, 1.25, 0),
				{ color: '#ddd3bd' },
			)
		if (detail === 0)
			f.add(
				arms,
				loft(
					grown(body.trunk, 0.02).d,
					row([0.775, 0.79, 0.86, 0.95, 1.05, 1.15, 1.24, 1.3, 1.335, 1.355]),
					level.trunk,
				),
				{ color: '#d6c7a4' },
			)
		else
			f.add(
				arms,
				loft(
					grown(body.trunk, 0.022).d,
					row([0.79, 1.03, 1.33, 1.36]),
					level.trunk,
				),
				{ color: '#d6c7a4' },
			)
	}

	function drawWoman(f: Figure, body: ReturnType<typeof bodyOf>) {
		const skirt = hang([
			[0.13, 0.165, 0.195],
			[0.5, 0.15, 0.185],
			[0.63, 0.124, 0.168],
			[0.96, 0.1, 0.14],
		])
		if (detail < 2)
			f.add(
				woman,
				loft(
					skirt.d,
					row([...between(0.13, 0.62, steps - 1), 0.75]),
					round,
					folds(7, 0.009, 0.85, 0.13),
				),
				{ dye: DYE.trim, limb: LIMB.skirt, hem: [0.13, 0.93] },
			)
		else
			f.add(woman, loft(skirt.d, row([0.13, 0.72]), round), {
				dye: DYE.trim,
				limb: LIMB.skirt,
				hem: [0.13, 0.93],
			})
		const upper: Shape = (x, y, z) => body.arm(x, max(y, 1.2), abs(z))
		const blouse = blend(
			[grown(body.trunk, 0.018), 0],
			[grown(upper, 0.014), 0.05],
			[
				hang([
					[0.64, 0.172, 0.212],
					[0.95, 0.146, 0.195],
					[1.17, 0.13, 0.182],
					[1.25, 0.09, 0.14],
				]),
				0.06,
			],
		)
		f.add(
			woman,
			loft(
				blouse,
				row(
					detail === 2
						? [0.64, 1.05, 1.31, 1.385]
						: [
								...between(0.64, 1.18, steps),
								...(detail
									? [1.28, 1.34, 1.382]
									: [1.23, 1.275, 1.31, 1.335, 1.355, 1.372, 1.384]),
							],
					-0.006,
				),
				round,
				folds(6, 0.009, 1.22, 0.64),
			),
			{
				dye: DYE.cloth,
				limb: LIMB.skirt,
				hem: [0.64, 1.22],
				...(detail < 2 && { shade: hollow(body.whole, 0.75) }),
			},
		)
		if (detail < 2) {
			const aside = (y: number) => mix(0.192, 0.155, (y - 1.08) / 0.25)
			const wrap = hang([
				[1.08, 0.082, 0.07, -0.01],
				[1.2, 0.074, 0.06, -0.01],
				[1.29, 0.058, 0.046, -0.01],
				[1.335, 0.018, 0.018, -0.01],
			])
			const sleeve = loft(
				(x, y, z) => wrap.d(x, y, z - aside(y)),
				[1.08, 1.14, 1.2, 1.26, 1.3, 1.328]
					.filter((_, i) => !detail || i % 2 === 0)
					.map((y): Point => [y, -0.01, aside(y)]),
				even(detail ? 6 : 12),
				{ reach: 0.2, ...folds(3, 0.005, 1.33, 1.08) },
			)
			const sway = (side: number): Look => ({
				dye: DYE.cloth,
				limb: side * LIMB.arm,
				bend: [0, 0, 1, 0],
			})
			f.add(woman, mirrored(sleeve), sway(-1))
			f.add(woman, sleeve, sway(1))
		}
		const mass = blend(
			[ball([-0.014, 1.523, 0], [0.104, 0.1, 0.086]), 0],
			[ball([-0.045, 1.45, 0], [0.066, 0.068, 0.072]), 0.05],
		)
		const face = blend([ball([0.09, 1.468, 0], [0.1, 0.098, 0.076]), 0])
		f.add(horns, cap(less(mass, face, 0.012), 1.39, 1.624, 9), hair)
		for (const side of [-1, 1])
			f.add(
				horns,
				detail === 2
					? new CylinderGeometry(0.012, 0.034, 0.07, 3).translate(
							0.035,
							1.64,
							side * 0.045,
						)
					: horn(side, detail),
				hair,
			)
		const fall = blend(
			[{ d: mass }, 0],
			[ball([-0.075, 1.36, 0], [0.05, 0.13, 0.082]), 0.05],
			[ball([-0.098, 1.22, 0], [0.034, 0.15, 0.085]), 0.05],
		)
		f.add(
			loose,
			loft(
				less(fall, face, 0.012),
				[
					...(detail
						? [1.08, 1.26, 1.44, 1.54]
						: [1.07, 1.09, 1.16, 1.24, 1.32, 1.38, 1.42, 1.46, 1.5, 1.54, 1.58]
					).map((y): Point => [y, mix(-0.095, -0.012, ss(1.34, 1.46, y)), 0]),
					...row(detail ? [1.622] : [1.605, 1.62, 1.624], -0.012),
				],
				level.head,
				{ reach: 0.3 },
			),
			hair,
		)
	}
}

/** A coil from the nape up over the ear, its end standing over the brow. */
function horn(side: number, detail: number) {
	const path: Point[] = [
		[-0.085, 1.43, 0.03],
		[-0.05, 1.46, 0.085],
		[0, 1.52, 0.094],
		[0.036, 1.578, 0.074],
		[0.06, 1.606, 0.052],
		[0.068, 1.622, 0.03],
	]
	const radii = [0.018, 0.026, 0.029, 0.028, 0.026, 0.017]
	const sides = detail ? 4 : 7
	const position: number[] = []
	const index: number[] = []
	for (const [i, [x, y, z]] of path.entries()) {
		const a = path[max(0, i - 1)]!
		const b = path[min(path.length - 1, i + 1)]!
		const along = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
		const l = hypot(...along)
		const t = along.map((v) => v / l) as [number, number, number]
		// Across the coil and away from the head.
		const away = hypot(x, z) || 1
		const u = [x / away, 0, z / away] as const
		const v = [
			t[1] * u[2] - t[2] * u[1],
			t[2] * u[0] - t[0] * u[2],
			t[0] * u[1] - t[1] * u[0],
		] as const
		for (const turn of even(sides)) {
			const [c, s] = [cos(turn) * radii[i]!, sin(turn) * radii[i]!]
			position.push(
				x + u[0] * c + v[0] * s,
				y + u[1] * c + v[1] * s,
				z + u[2] * c + v[2] * s,
			)
		}
		if (!i) continue
		for (let j = 0; j < sides; j++) {
			const [e, g] = [(i - 1) * sides + j, (i - 1) * sides + ((j + 1) % sides)]
			index.push(e, g, e + sides, g, g + sides, e + sides)
		}
	}
	const geometry = new BufferGeometry()
	geometry.setAttribute(
		'position',
		new BufferAttribute(new Float32Array(position), 3),
	)
	geometry.setIndex(index)
	geometry.computeVertexNormals()
	return side > 0 ? geometry : mirrored(geometry)
}

const rod = (r0: number, r1: number, from: number, to: number, x = 0, z = 0) =>
	new CylinderGeometry(r1, r0, to - from, 6, 1).translate(x, (from + to) / 2, z)
const crate = (size: Point, at: Point) =>
	new BoxGeometry(...size).translate(...at)

const vessel = (kind: 'olla' | 'cantaro', sides: number) => {
	const mesher = new Mesher(true)
	pot(mesher, kind, [0, 0, 0], { sides })
	return mesher.build()
}
/** A round basket heaped with something. */
const heap = (
	f: Figure,
	kinds: number,
	[x, y, z]: Point,
	r: number,
	color: string,
	look: Look = { limb: LIMB.still },
) => {
	f.add(
		kinds,
		new CylinderGeometry(r, r * 0.72, r * 0.75, 9, 1, true).translate(
			x,
			y + r * 0.375,
			z,
		),
		{ color: '#b08d55', ...look },
	)
	f.add(
		kinds,
		new CylinderGeometry(r * 0.3, r * 0.92, r * 0.4, 9).translate(
			x,
			y + r * 0.85,
			z,
		),
		{ color, ...look },
	)
}

/** What people carry and work with. */
function drawProps(f: Figure) {
	const strap = (kinds: number, x: number, y: number, wide: number) => {
		// The mecapal: from the load's sides, over the ears, across the brow.
		const path = facing([0, 25, 55, 90]).map((a): Point => [
			-0.01 + cos(a) * 0.106,
			1.555,
			sin(a) * 0.094,
		])
		const right = path.slice(0, 4)
		const band: Point[] = [
			...right.map(([px, py, pz]): Point => [px, py, -pz]).toReversed(),
			...right.slice(1),
		]
		const position: number[] = []
		const index: number[] = []
		for (const [px, py, pz] of [
			[x, y, -wide] as const,
			...band,
			[x, y, wide] as const,
		])
			position.push(px, py - 0.018, pz, px, py + 0.018, pz)
		for (let i = 0; i < position.length / 6 - 1; i++)
			index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
		const geometry = new BufferGeometry()
		geometry.setAttribute(
			'position',
			new BufferAttribute(new Float32Array(position), 3),
		)
		geometry.setIndex(index)
		geometry.computeVertexNormals()
		f.add(kinds, geometry, { color: '#c9b184', bend: [0, 0, 1, 0] })
	}
	// A cane frame packed with bales, hung from the brow.
	for (const side of [-1, 1])
		f.add(load, rod(0.014, 0.014, 0.8, 1.5, -0.17, side * 0.17), {
			color: '#7d6238',
			bend: [0, 0, 1, 0],
		})
	const pack: Look = { bend: [0, 0, 1, 0] }
	f.add(load, crate([0.26, 0.4, 0.38], [-0.31, 1.03, 0]), {
		...pack,
		color: '#a9834f',
	})
	f.add(load, crate([0.22, 0.17, 0.42], [-0.29, 1.32, 0]), {
		...pack,
		color: '#cfc0a0',
	})
	for (const y of [0.92, 1.12])
		f.add(load, crate([0.27, 0.018, 0.39], [-0.31, y, 0]), {
			...pack,
			color: '#5e4327',
		})
	f.add(
		load,
		new CylinderGeometry(0.06, 0.06, 0.46, 8)
			.rotateX(PI / 2)
			.translate(-0.29, 1.46, 0),
		{ ...pack, color: '#b98f4e' },
	)
	strap(load, -0.2, 1.36, 0.17)

	f.add(jar, vessel('cantaro', 9).translate(-0.33, 0.92, 0), pack)
	strap(jar, -0.33, 1.17, 0.19)

	for (const [r, x, color] of [
		[0.25, 0, '#c7a056'],
		[0.19, 0.008, '#ffffff'],
		[0.09, 0.016, '#7c2f25'],
	] as const)
		f.add(
			arms,
			new CylinderGeometry(r, r, 0.012, 16)
				.rotateX(-PI / 2)
				.translate(0, 0.93, -0.235 - x),
			{
				color,
				limb: -LIMB.arm,
				bend: [1, 0, 1, 0],
				...(color === '#ffffff' && { dye: DYE.trim }),
			},
		)
	const upright = (kinds: number, source: BufferGeometry, color: string) => {
		f.add(kinds, source, { color, limb: LIMB.staff })
	}
	upright(arms, rod(0.014, 0.012, 0, 1.9), PAINT.timber)
	// Obsidian blades set in the broad head of a tepoztopilli.
	for (const [top, bottom, from, to] of [
		[0.034, 0.014, 1.86, 1.95],
		[0.003, 0.034, 1.95, 2.16],
	] as const)
		upright(arms, rod(bottom, top, from, to).scale(1, 1, 0.3), '#1c1f20')
	upright(staff, rod(0.013, 0.016, 0, 1.36), '#5e4327')

	const held = (kinds: number, source: BufferGeometry, color: string) => {
		f.add(kinds, source, { color, limb: LIMB.shaft })
	}
	held(stick, rod(0.017, 0.015, 0.2, 1.55), PAINT.timber)
	held(
		stick,
		new CylinderGeometry(0.02, 0.07, 0.28, 6)
			.scale(0.25, 1, 1)
			.translate(0, 0.14, 0),
		'#5e4327',
	)
	held(broom, rod(0.011, 0.012, 0.42, 1.3), '#a8854f')
	held(
		broom,
		new CylinderGeometry(0.018, 0.085, 0.5, 9).translate(0, 0.25, 0),
		'#b9974f',
	)
	held(pole, rod(0.02, 0.016, 0, 3.4), PAINT.timber)
	held(paddle, rod(0.014, 0.014, 0.4, 1.32), PAINT.timber)
	held(
		paddle,
		new CylinderGeometry(0.055, 0.075, 0.45, 8)
			.scale(0.22, 1, 1)
			.translate(0, 0.225, 0),
		'#6d4c2e',
	)

	const lying: Look = { limb: LIMB.still }
	const slab = crate([0.5, 0.05, 0.27], [0, 0, 0]).rotateZ(-0.12)
	f.add(metate, slab.translate(0.52, 0.2, 0), { ...lying, color: '#55524f' })
	for (const [x, z, h] of [
		[0.32, 0.09, 0.2],
		[0.32, -0.09, 0.2],
		[0.7, 0, 0.16],
	] as const)
		f.add(metate, rod(0.022, 0.036, 0, h, x, z), { ...lying, color: '#4b4846' })
	f.add(
		metate,
		new CylinderGeometry(0.03, 0.03, 0.36, 8)
			.rotateX(PI / 2)
			.translate(0.5, 0.262, 0),
		{ color: '#6f6b66', limb: LIMB.mano },
	)
	f.add(
		metate,
		new CylinderGeometry(0.02, 0.09, 0.03, 8).translate(0.58, 0.225, 0),
		{ ...lying, color: '#e2cf9d' },
	)
	heap(f, metate, [0.45, 0, 0.36], 0.12, '#dcc06a')

	// A backstrap loom, tied to a post and to the weaver's waist.
	f.add(
		loom,
		new BoxGeometry(0.86, 0.008, 0.36).rotateZ(0.45).translate(0.72, 0.62, 0),
		{ ...lying, dye: DYE.trim },
	)
	for (const [x, y] of [
		[0.33, 0.43],
		[0.52, 0.54],
		[1.12, 0.81],
	] as const)
		f.add(
			loom,
			new CylinderGeometry(0.014, 0.014, 0.5, 6)
				.rotateX(PI / 2)
				.translate(x, y, 0),
			{
				...lying,
				color: PAINT.timber,
			},
		)
	f.add(loom, rod(0.035, 0.03, 0, 1.05, 1.17, 0), {
		...lying,
		color: PAINT.timber,
	})

	f.add(goods, crate([0.95, 0.014, 1.3], [0.98, 0.006, 0]), {
		...lying,
		color: '#c0a468',
	})
	for (const [i, color] of [
		'#c9762f',
		'#7f9a3f',
		'#b23a2a',
		'#e6d9a8',
		'#5d3b26',
		'#d8b443',
	].entries())
		heap(
			f,
			goods,
			[0.78 + (i % 2) * 0.4, 0.012, (Math.floor(i / 2) - 1) * 0.41],
			0.16,
			color,
		)
}

/** A dugout: flat bottom and square, lifted ends. */
function hull(stations: readonly number[], wood: string) {
	const outline = [
		[-1, 1],
		[-0.97, 0.5],
		[-0.74, 0.07],
		[0, 0],
		[0.74, 0.07],
		[0.97, 0.5],
		[1, 1],
		[0.87, 1],
		[0.82, 0.5],
		[0.6, 0.2],
		[-0.6, 0.2],
		[-0.82, 0.5],
		[-0.87, 1],
	] as const
	const position: number[] = []
	const index: number[] = []
	const wide = outline.length
	for (const x of stations) {
		const end = ss(0.55, 1, abs(x) / 2.8)
		const half = 0.47 - 0.17 * end
		const low = -0.15 + 0.3 * end * end
		const high = 0.27 + 0.16 * end
		for (const [i, [u, v]] of outline.entries()) {
			const solid = i > 6 ? max(0, (abs(x) - 1.9) / 0.9) : 0
			const rise = mix(v, 1, solid)
			position.push(
				x + (rise - 1) * 0.16 * end * Math.sign(x),
				mix(low, high, rise),
				u * half,
			)
		}
	}
	for (let i = 0; i < stations.length - 1; i++)
		for (let j = 0; j < wide; j++) {
			const a = i * wide + j
			const b = i * wide + ((j + 1) % wide)
			index.push(a, a + wide, b, b, a + wide, b + wide)
		}
	const last = (stations.length - 1) * wide
	for (let j = 1; j < 6; j++) {
		index.push(0, j, j + 1)
		index.push(last, last + j + 1, last + j)
	}
	const geometry = new BufferGeometry()
	geometry.setAttribute(
		'position',
		new BufferAttribute(new Float32Array(position), 3),
	)
	geometry.setIndex(index)
	const flat = geometry.toNonIndexed()
	flat.computeVertexNormals()
	const { r, g, b } = new Color(wood)
	const color = new Float32Array(flat.attributes['position']!.count * 3)
	for (let i = 0; i < color.length / 3; i++) {
		const y = flat.attributes['position']!.getY(i)
		// Dark where it is wet, inside and below the waterline.
		const dry = 0.78 + 0.22 * ss(0, 0.2, y)
		color.set([r * dry, g * dry, b * dry], i * 3)
	}
	flat.setAttribute('color', new BufferAttribute(color, 3))
	return flat
}

function drawCanoe(f: Figure, detail: boolean) {
	const lying: Look = { limb: LIMB.still }
	f.add(
		HULL.any,
		hull(
			detail
				? [
						-2.8, -2.5, -2.3, -2.1, -1.9, -1.7, -1.4, 0, 1.4, 1.7, 1.9, 2.1,
						2.3, 2.5, 2.8,
					]
				: [-2.8, -2.45, -1.6, 1.6, 2.45, 2.8],
			'#7a5636',
		),
		lying,
	)
	f.add(HULL.ferry, crate([2.4, 0.02, 0.56], [0.6, -0.045, 0]), {
		...lying,
		color: '#b99b62',
	})
	if (!detail) {
		f.add(HULL.cargo, crate([2.6, 0.4, 0.62], [0.3, 0.2, 0]), {
			...lying,
			color: '#9b8a4e',
		})
		return
	}
	for (const [i, color] of ['#d8b443', '#7f9a3f', '#c9762f'].entries())
		heap(
			f,
			HULL.cargo,
			[-0.95 + i * 0.52, -0.05, i % 2 ? 0.1 : -0.1],
			0.25,
			color,
		)
	for (const [x, z] of [
		[0.62, 0.16],
		[0.72, -0.17],
	] as const)
		f.add(HULL.cargo, vessel('olla', 7).translate(x, -0.04, z), lying)
	for (let i = 0; i < 5; i++)
		f.add(
			HULL.cargo,
			new CylinderGeometry(0.075, 0.075, 1.2, 7)
				.rotateZ(PI / 2)
				.translate(
					1.65,
					0.04 + (i > 2 ? 0.13 : 0),
					(i > 2 ? i - 3.5 : i - 1) * 0.15,
				),
			{ ...lying, color: i % 2 ? '#a8a05a' : '#8d9150' },
		)
}

function drawFar(f: Figure) {
	drawPerson(f, 2)
	f.add(load, crate([0.28, 0.62, 0.38], [-0.31, 1.1, 0]), {
		color: '#a9834f',
		bend: [0, 0, 1, 0],
	})
	f.add(jar, rod(0.1, 0.14, 0.93, 1.35, -0.33), {
		color: '#a8633a',
		bend: [0, 0, 1, 0],
	})
	f.add(arms, rod(0.03, 0.02, 0, 2.2), { color: '#5e4327', limb: LIMB.staff })
	f.add(pole, rod(0.025, 0.02, 0, 3.4), { color: '#5e4327', limb: LIMB.shaft })
	f.add(goods, crate([0.95, 0.12, 1.2], [0.98, 0.06, 0]), {
		color: '#b58a48',
		limb: LIMB.still,
	})
	f.add(metate, crate([0.5, 0.12, 0.27], [0.5, 0.17, 0]), {
		color: '#55524f',
		limb: LIMB.still,
	})
}

/** Beyond a few pixels tall: a head on a cone. */
function drawSpeck(f: Figure) {
	const look: Look = { limb: LIMB.still }
	f.add(
		man | woman,
		new CylinderGeometry(0.09, 0.09, 0.24, 3).translate(0, 1.5, 0),
		{ ...look, color: '#38241a' },
	)
	f.add(
		man | woman,
		new CylinderGeometry(0.15, 0.24, 1.38, 4, 1, true).translate(0, 0.69, 0),
		{ ...look, dye: DYE.cloth },
	)
}

const everyone = Object.values(CLASSES).reduce<number>(
	(all, kind) => all | kind,
	0,
)

/** Built once, on first use, and shared by every crowd. */
let built: ReturnType<typeof build> | undefined
function build() {
	const near = new Figure((f) => {
		drawPerson(f, 0)
	})
	const middle = new Figure((f) => {
		drawPerson(f, 1)
	})
	const classes = (figure: Figure) =>
		Object.values(CLASSES).map((kinds) => figure.geometry(kinds))
	return {
		near: classes(near),
		middle: classes(middle),
		props: new Figure(drawProps).geometry(PROPS),
		far: new Figure(drawFar).geometry(everyone | PROPS),
		speck: new Figure(drawSpeck).geometry(everyone),
		canoe: new Figure((f) => {
			drawCanoe(f, true)
		}).geometry(~0),
		canoeFar: new Figure((f) => {
			drawCanoe(f, false)
		}).geometry(~0),
	}
}
export const figures = () => (built ??= build())
