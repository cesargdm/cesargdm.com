import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three'

import { random } from '@/lib/tenochtitlan/city'

import { PAINT } from '../kit'
import type { LandmarkModel } from '../kit'
import type { Mesher } from '../mesher'

// Layout, profile and murals: PTM reconstruction (López Luján 2017, lámina 3) and
// elevations by Carrizosa and De Anda (López Luján and De Anda 2017, figs. 18-20).

const RED = '#96382a'
const BLUE = '#3f7f93'
const OCHRE = '#c08a3a'
const WHITE = '#e9e1d0'
const BLACK = PAINT.black

type Point = [number, number, number]
type UV = [number, number]

/** A painted face: `u` to the viewer's right, `v` up, `layer` coats of paint proud. */
type Canvas = (u: number, v: number, layer: number) => Point

/** `o` is the bottom left corner, `n` the way it faces, `slope` run per rise. */
function canvas(
	[x, y, z]: Point,
	[nx, nz]: readonly [number, number],
	slope = 0,
): Canvas {
	const k = Math.hypot(1, slope)
	return (u, v, layer) => {
		const lift = layer * 0.03
		const out = lift / k - slope * v
		return [
			x + nz * u + nx * out,
			y + v + (lift * slope) / k,
			z - nx * u + nz * out,
		]
	}
}

function poly(
	m: Mesher,
	c: Canvas,
	points: UV[],
	color: string,
	layer: number,
) {
	m.face(
		points.map(([u, v]) => c(u, v, layer)),
		color,
	)
}

function rect(
	m: Mesher,
	c: Canvas,
	u0: number,
	v0: number,
	u1: number,
	v1: number,
	color: string,
	layer: number,
) {
	poly(
		m,
		c,
		[
			[u0, v0],
			[u1, v0],
			[u1, v1],
			[u0, v1],
		],
		color,
		layer,
	)
}

/** A straight brush stroke of width `t`. */
function stroke(
	m: Mesher,
	c: Canvas,
	[u0, v0]: UV,
	[u1, v1]: UV,
	t: number,
	color: string,
	layer: number,
) {
	const length = Math.hypot(u1 - u0, v1 - v0)
	const du = ((v0 - v1) / length) * (t / 2)
	const dv = ((u1 - u0) / length) * (t / 2)
	poly(
		m,
		c,
		[
			[u0 - du, v0 - dv],
			[u1 - du, v1 - dv],
			[u1 + du, v1 + dv],
			[u0 + du, v0 + dv],
		],
		color,
		layer,
	)
}

/** Part of an ellipse from angle `a0` to `a1`, closed by its chord. */
function disc(
	m: Mesher,
	c: Canvas,
	[u, v]: UV,
	[ru, rv]: UV,
	color: string,
	layer: number,
	a0 = 0,
	a1 = Math.PI * 2,
	sides = 10,
) {
	const full = a1 - a0 >= Math.PI * 2
	poly(
		m,
		c,
		Array.from({ length: full ? sides : sides + 1 }, (_, i): UV => {
			const a = a0 + ((a1 - a0) * i) / sides
			return [u + Math.cos(a) * ru, v + Math.sin(a) * rv]
		}),
		color,
		layer,
	)
}

/** The red rings that crown the atrium walls: Xochipilli's insignia. */
function ring(m: Mesher, c: Canvas, u: number, v: number, r: number) {
	const sides = 14
	const at = (i: number, k: number): UV => {
		const a = (i / sides) * Math.PI * 2
		return [u + Math.cos(a) * r * k, v + Math.sin(a) * r * k]
	}
	disc(m, c, [u, v], [r * 0.4, r * 0.4], WHITE, 1)
	for (let i = 0; i < sides; i++) {
		poly(m, c, [at(i, 0.4), at(i, 1), at(i + 1, 1), at(i + 1, 0.4)], RED, 2)
		m.detail(() => {
			stroke(m, c, at(i, 1.02), at(i + 1, 1.02), 0.025, BLACK, 3)
			stroke(m, c, at(i, 0.42), at(i + 1, 0.42), 0.02, BLACK, 3)
		})
	}
}

/** A band of interlaced red and white ribbons: weave and knot in turn. */
function interlace(
	m: Mesher,
	c: Canvas,
	length: number,
	v0: number,
	h: number,
) {
	rect(m, c, 0, v0, length, v0 + h, RED, 1)
	const count = Math.max(1, Math.round(length / h / 1.15))
	const w = length / count
	for (let i = 0; i < count; i++) {
		const u = i * w
		for (let j = 0; j < 3; j++) {
			const t = (j + 1) / 4
			if (i % 2) {
				rect(
					m,
					c,
					u + w * 0.12,
					v0 + h * t - h * 0.05,
					u + w * 0.88,
					v0 + h * t + h * 0.05,
					WHITE,
					2,
				)
			} else {
				const d = (t - 0.5) * w * 0.55
				const up = Math.floor(i / 2) % 2
				stroke(
					m,
					c,
					[u + w * 0.2 + d, v0 + h * (up ? 0.1 : 0.9)],
					[u + w * 0.8 + d, v0 + h * (up ? 0.9 : 0.1)],
					0.045,
					WHITE,
					2,
				)
			}
		}
		m.detail(() => {
			rect(m, c, u - 0.015, v0, u + 0.015, v0 + h, BLACK, 3)
		})
	}
	for (const v of [v0, v0 + h - 0.03])
		rect(m, c, 0, v, length, v + 0.03, BLACK, 3)
}

/** Paired ribbon ends hanging from a knot, spreading as they fall. */
function tails(
	m: Mesher,
	c: Canvas,
	u: number,
	top: number,
	h: number,
	spread: number,
) {
	for (const s of [-1, 1]) {
		poly(
			m,
			c,
			[
				[u + s * spread - spread * 0.34, top - h],
				[u + s * spread + spread * 0.34, top - h],
				[u + s * spread * 0.34 + spread * 0.2, top],
				[u + s * spread * 0.34 - spread * 0.2, top],
			],
			RED,
			2,
		)
		m.detail(() => {
			stroke(
				m,
				c,
				[u + s * spread * 0.34, top],
				[u + s * spread, top - h],
				0.025,
				WHITE,
				3,
			)
			stroke(
				m,
				c,
				[u + s * spread * 1.45, top - h],
				[u + s * spread * 0.62, top],
				0.02,
				BLACK,
				3,
			)
		})
	}
}

/** Both faces of an atrium wall: hanging ribbons, interlace, rings. */
function wallMural(m: Mesher, c: Canvas, length: number) {
	rect(m, c, 0, 0.03, length, 0.62, WHITE, 1)
	interlace(m, c, length, 0.62, 0.34)
	const rings = Math.floor(length / 0.6)
	const gap = length / rings
	for (let i = 0; i < rings; i++) ring(m, c, (i + 0.5) * gap, 1.27, 0.29)
	const pairs = Math.round(length / 0.85)
	for (let i = 0; i < pairs; i++)
		tails(m, c, ((i + 0.5) * length) / pairs, 0.62, 0.57, 0.2)
}

/** The talud: a canvas whose two ends lean in with the corners. */
type Slope = {
	c: Canvas
	length: number
	/** Whether the left and right ends are battered corners. */
	left: boolean
	right: boolean
}

const H = 1.39
const BATTER = 0.6

/** North temple: Teotihuacan "elongated eyes" on blue and ochre in turn. */
function eyes(m: Mesher, { c, length, left, right }: Slope) {
	const count = Math.max(1, Math.round(length / 0.78))
	const w = length / count
	const lean = (v: number) => (BATTER * v) / H
	for (let i = 0; i < count; i++) {
		const clamp = (u: number, v: number): UV => [
			Math.min(Math.max(u, left ? lean(v) : 0), length - (right ? lean(v) : 0)),
			v,
		]
		poly(
			m,
			c,
			[
				clamp(i * w, 0.04),
				clamp((i + 1) * w, 0.04),
				clamp((i + 1) * w, H),
				clamp(i * w, H),
			],
			i % 2 ? OCHRE : BLUE,
			1,
		)
		// The flat side of the eye sits at the left of its field.
		const u = i * w + 0.07
		if (left && u < 0.45) continue
		if (right && u + w * 0.85 > length - 0.3) continue
		for (const [k, color, layer] of [
			[1, RED, 2],
			[0.66, WHITE, 3],
			[0.34, BLACK, 4],
		] as const)
			disc(
				m,
				c,
				[u, H * 0.5],
				[(w - 0.12) * k, 0.55 * k],
				color,
				layer,
				-Math.PI / 2,
				Math.PI / 2,
			)
	}
}

/** South temple: great ribbon bows, four knots stacked, on white. */
function bows(m: Mesher, { c, length, left, right }: Slope) {
	const lean = (v: number) => (BATTER * v) / H

	poly(
		m,
		c,
		[
			[left ? lean(0.04) : 0, 0.04],
			[length - (right ? lean(0.04) : 0), 0.04],
			[length - (right ? lean(H) : 0), H],
			[left ? lean(H) : 0, H],
		],
		WHITE,
		1,
	)
	const from = left ? 0.35 : 0
	const to = length - (right ? 0.35 : 0)
	const count = Math.floor((to - from) / 1.05)
	for (let i = 0; i < count; i++) {
		const u = from + ((i + 0.5) * (to - from)) / count
		for (let j = 0; j < 4; j++) {
			const v = H - 0.13 - j * 0.13
			rect(m, c, u - 0.24, v, u + 0.24, v + 0.09, RED, 2)
			for (const s of [-1, 1])
				disc(m, c, [u + s * 0.24, v + 0.045], [0.07, 0.06], RED, 2)
			rect(m, c, u - 0.05, v, u + 0.05, v + 0.09, WHITE, 3)
			m.detail(() => {
				rect(m, c, u - 0.24, v + 0.035, u - 0.07, v + 0.055, WHITE, 3)
				rect(m, c, u + 0.07, v + 0.035, u + 0.24, v + 0.055, WHITE, 3)
			})
		}
		tails(m, c, u, H - 0.52, 0.8, 0.26)
	}
}

/** The band under the panel: cut shells (north) or interlace (south). */
function frieze(m: Mesher, c: Canvas, length: number, south: boolean) {
	if (south) return interlace(m, c, length, 0.04, 0.34)
	rect(m, c, 0, 0.03, length, 0.39, RED, 1)
	const count = Math.floor(length / 0.62)
	for (let i = 0; i < count; i++) {
		const u = ((i + 0.5) * length) / count
		poly(
			m,
			c,
			Array.from({ length: 12 }, (_, j): UV => {
				const a = (j / 12) * Math.PI * 2
				const r = j % 2 ? 0.07 : 0.15
				return [u + Math.cos(a) * r, 0.21 + Math.sin(a) * r]
			}),
			BLUE,
			2,
		)
		disc(m, c, [u, 0.21], [0.045, 0.045], WHITE, 3, 0, Math.PI * 2, 6)
		m.detail(() => {
			disc(m, c, [u, 0.21], [0.02, 0.02], RED, 4, 0, Math.PI * 2, 6)
		})
	}
}

/** The recessed panel. Only the north one keeps enough paint to copy. */
function panel(m: Mesher, c: Canvas, length: number, south: boolean) {
	rect(m, c, 0, 0.03, length, 1.14, RED, 1)
	const count = Math.max(1, Math.round(length / 1.5))
	const w = length / count
	for (let i = 0; i < count; i++) {
		const u = (i + 0.5) * w
		if (south) {
			// Surmised, the south panel is lost: a plain ground with the rings.
			for (const du of [-0.45, 0, 0.45]) ring(m, c, u + du, 0.66, 0.19)
			continue
		}
		// Blue feather fan, scroll and eyes in water, after the surviving scraps.
		for (let j = 0; j < 7; j++) {
			const a = Math.PI * (0.12 + j * 0.127)
			stroke(
				m,
				c,
				[u - w * 0.18 + Math.cos(a) * 0.1, 0.36 + Math.sin(a) * 0.1],
				[u - w * 0.18 + Math.cos(a) * 0.52, 0.36 + Math.sin(a) * 0.52],
				0.07,
				BLUE,
				2,
			)
		}
		disc(m, c, [u - w * 0.18, 0.36], [0.12, 0.12], WHITE, 3, 0, Math.PI)
		const curl: UV[] = [
			[-0.02, 0.28],
			[-0.02, 0.78],
			[0.42, 0.78],
			[0.42, 0.45],
			[0.16, 0.45],
			[0.16, 0.62],
			[0.28, 0.62],
		]
		for (let j = 1; j < curl.length; j++)
			stroke(
				m,
				c,
				[u + curl[j - 1]![0], curl[j - 1]![1]],
				[u + curl[j]![0], curl[j]![1]],
				0.08,
				BLUE,
				2,
			)
		for (const du of [-0.3, 0.3]) {
			disc(m, c, [u + du, 0.2], [0.16, 0.14], RED, 3, 0, Math.PI, 8)
			disc(m, c, [u + du, 0.2], [0.08, 0.07], WHITE, 4, 0, Math.PI, 8)
		}
		rect(m, c, u - w * 0.4, 0.92, u + w * 0.3, 1.12, BLACK, 2)
		for (const du of [-0.3, 0, 0.28])
			rect(m, c, u + du - 0.06, 0.98, u + du + 0.06, 1.07, BLUE, 3)
	}
	rect(m, c, 0, 0.07, length, 0.2, BLUE, 2)
}

/** Alfarda of the north temple: elongated eyes turned downward, stacked. */
function eyeStair(m: Mesher, c: Canvas, w: number, h: number) {
	rect(m, c, 0, 0, w, h, OCHRE, 1)
	const cell = h / 5
	for (let i = 0; i < 5; i++) {
		const v = (i + 1) * cell - 0.05
		rect(m, c, 0, v + 0.03, w, v + 0.05, BLACK, 2)
		for (const [k, color, layer] of [
			[1, RED, 2],
			[0.66, WHITE, 3],
			[0.34, BLACK, 4],
		] as const)
			disc(
				m,
				c,
				[w / 2, v],
				[w * 0.4 * k, cell * 0.82 * k],
				color,
				layer,
				Math.PI,
				Math.PI * 2,
			)
	}
}

/** Alfarda of the south temple: a sun bird climbing, under a feather crown. */
function birdStair(m: Mesher, c: Canvas, w: number, h: number, macaw: boolean) {
	rect(m, c, 0, 0, w, h, WHITE, 1)
	for (const u of [0.1, w - 0.2]) rect(m, c, u, 0, u + 0.1, h, RED, 2)
	rect(m, c, 0.2, h * 0.68, w - 0.2, h, RED, 2)
	for (let i = 0; i < 5; i++) {
		const u = w / 2 + (i - 2) * 0.09
		poly(
			m,
			c,
			[
				[u - 0.035, h * 0.98],
				[u, h * 0.7],
				[u + 0.035, h * 0.98],
			],
			BLUE,
			3,
		)
	}
	for (let i = 0; i < 6; i++) {
		const u = 0.24 + (i * (w - 0.48)) / 5
		disc(m, c, [u, h * 0.66], [0.065, 0.06], BLACK, 3, 0, Math.PI * 2, 8)
		disc(m, c, [u, h * 0.66], [0.04, 0.037], WHITE, 4, 0, Math.PI * 2, 8)
	}
	const mid = w / 2
	const body: readonly [UV, UV, string][] = [
		[[mid, h * 0.33], [0.22, 0.34], BLACK],
		[[mid + 0.04, h * 0.53], [0.15, 0.15], BLACK],
	]
	for (const [at, [ru, rv], color] of body) {
		disc(m, c, at, [ru, rv], color, 3)
		disc(m, c, at, [ru - 0.035, rv - 0.035], macaw ? RED : WHITE, 4)
	}
	disc(m, c, [mid + 0.06, h * 0.55], [0.055, 0.055], BLACK, 5)
	disc(m, c, [mid + 0.06, h * 0.55], [0.025, 0.025], WHITE, 6)
	poly(
		m,
		c,
		[
			[mid + 0.14, h * 0.5],
			[mid + 0.34, h * 0.51],
			[mid + 0.3, h * 0.6],
			[mid + 0.14, h * 0.59],
		],
		OCHRE,
		5,
	)
	for (let i = 0; i < 5; i++) {
		// Wing on one side, tail below.
		stroke(
			m,
			c,
			[mid - 0.12, h * 0.4 - i * 0.07],
			[0.22 + i * 0.03, h * 0.52 - i * 0.16],
			0.045,
			macaw && i % 2 ? BLUE : BLACK,
			5,
		)
		stroke(
			m,
			c,
			[mid + (i - 2) * 0.04, h * 0.2],
			[mid + (i - 2) * 0.13, h * 0.03],
			0.035,
			macaw && i % 2 ? BLUE : BLACK,
			5,
		)
	}
}

/** A block between two levels, its sides leaning in by the given amounts. */
function block(
	m: Mesher,
	[x0, x1]: UV,
	[z0, z1]: UV,
	[y0, y1]: UV,
	color: string,
	{ w = 0, e = 0, n = 0, s = 0 } = {},
	top = color,
) {
	m.loft(
		[
			[x0, y0, z0],
			[x1, y0, z0],
			[x1, y0, z1],
			[x0, y0, z1],
		],
		[
			[x0 + w, y1, z0 + n],
			[x1 - e, y1, z0 + n],
			[x1 - e, y1, z1 - s],
			[x0 + w, y1, z1 - s],
		],
		color,
		top,
	)
}

/** A prism along z from a convex outline in x and y, listed anticlockwise. */
function prism(m: Mesher, outline: UV[], [z0, z1]: UV, color: string) {
	m.face(
		outline.map(([x, y]): Point => [x, y, z1]),
		color,
	)
	m.face(outline.map(([x, y]): Point => [x, y, z0]).reverse(), color)
	for (let i = 0; i < outline.length; i++) {
		const [ax, ay] = outline[i]!
		const [bx, by] = outline[(i + 1) % outline.length]!
		m.face(
			[
				[ax, ay, z1],
				[ax, ay, z0],
				[bx, by, z0],
				[bx, by, z1],
			],
			color,
		)
	}
}

const FLOOR = 0.37
const TOP = 3.8
const STAIR_BACK = -0.96
const WALL = 1.6

function temple(m: Mesher, south: boolean) {
	// Two shallow steps all round; the open east side is entered over them.
	block(m, [-6.95, 6.95], [-4.3, 4.3], [0, 0.19], WHITE)
	block(m, [-6.8, 6.75], [-4.12, 4.12], [0.19, FLOOR], WHITE, {}, PAINT.paving)

	// Splash and damp of the rains along the foot.
	for (const [x, z, w, d] of [
		[0, -4.31, 13.9, 0.03],
		[0, 4.31, 13.9, 0.03],
		[-6.96, 0, 0.03, 8.6],
		[6.96, 0, 0.03, 8.6],
	] as const)
		block(
			m,
			[x - w / 2, x + w / 2],
			[z - d / 2, z + d / 2],
			[0, 0.07],
			'#a8997d',
		)

	// Talud, band, recessed panel, cornice; split round the stair.
	const lean = { w: BATTER, n: BATTER, s: BATTER }
	const talud: UV = [FLOOR, FLOOR + H]
	const band: UV = [talud[1], talud[1] + 0.42]
	const middle: UV = [band[1], TOP - 0.45]
	const cornice: UV = [middle[1], TOP]
	block(m, [-6.7, STAIR_BACK], [-4, 4], talud, WHITE, lean)
	for (const side of [-1, 1]) {
		const z = (a: number, b: number): UV => (side < 0 ? [-b, -a] : [a, b])
		block(m, [STAIR_BACK, 0.5], z(2, 4), talud, WHITE, {
			e: BATTER,
			[side < 0 ? 'n' : 's']: BATTER,
		})
		for (const y of [band, cornice])
			block(m, [STAIR_BACK, 0.15], z(2, 3.65), y, WHITE, {}, PAINT.paving)
		block(m, [STAIR_BACK, 0], z(2, 3.5), middle, WHITE)
		// Jambs of the panel frame, at each corner.
		for (const x of [-6.2, 0])
			block(m, [x - 0.15, x + 0.15], z(3.35, 3.65), middle, WHITE)
	}
	for (const y of [band, cornice])
		block(m, [-6.35, STAIR_BACK], [-3.65, 3.65], y, WHITE, {}, PAINT.paving)
	block(m, [-6.2, STAIR_BACK], [-3.5, 3.5], middle, WHITE)

	const slope = BATTER / H
	const faces: Slope[] = [
		// North, west, south, then the two slivers beside the stair.
		{
			c: canvas([0.5, FLOOR, -4], [0, -1], slope),
			length: 7.2,
			left: true,
			right: true,
		},
		{
			c: canvas([-6.7, FLOOR, -4], [-1, 0], slope),
			length: 8,
			left: true,
			right: true,
		},
		{
			c: canvas([-6.7, FLOOR, 4], [0, 1], slope),
			length: 7.2,
			left: true,
			right: true,
		},
		{
			c: canvas([0.5, FLOOR, 4], [1, 0], slope),
			length: 0.9,
			left: true,
			right: false,
		},
		{
			c: canvas([0.5, FLOOR, -3.1], [1, 0], slope),
			length: 0.9,
			left: false,
			right: true,
		},
	]
	for (const face of faces) (south ? bows : eyes)(m, face)

	// The tablero frame, below and above the panel.
	for (const [y] of [band, cornice]) {
		frieze(m, canvas([0.15, y, -3.65], [0, -1]), 6.5, south)
		frieze(m, canvas([-6.35, y, -3.65], [-1, 0]), 7.3, south)
		frieze(m, canvas([-6.35, y, 3.65], [0, 1]), 6.5, south)
		frieze(m, canvas([0.15, y, 3.65], [1, 0]), 0.55, south)
		frieze(m, canvas([0.15, y, -3.1], [1, 0]), 0.55, south)
	}
	panel(m, canvas([-0.15, middle[0], -3.5], [0, -1]), 5.9, south)
	panel(m, canvas([-6.2, middle[0], -3.35], [-1, 0]), 6.7, south)
	panel(m, canvas([-6.05, middle[0], 3.5], [0, 1]), 5.9, south)

	// Stair of eleven risers.
	const rise = (TOP - FLOOR) / 11
	for (let i = 0; i < 11; i++)
		block(
			m,
			[STAIR_BACK, 1.9 - i * 0.26],
			[-2, 2],
			[FLOOR + i * rise, FLOOR + (i + 1) * rise],
			i % 2 ? WHITE : PAINT.stuccoShade,
		)

	// Alfardas with their two slopes and the moulding between.
	for (const side of [-1, 1]) {
		const z: UV = side < 0 ? [-3.1, -2] : [2, 3.1]
		prism(
			m,
			[
				[STAIR_BACK, FLOOR],
				[2.15, FLOOR],
				[2.15, 0.72],
				[0.55, 2.7],
				[STAIR_BACK, 2.7],
			],
			z,
			WHITE,
		)
		block(m, [STAIR_BACK, 0.68], [z[0] - 0.06, z[1] + 0.06], [2.7, 2.9], BLUE)
		prism(
			m,
			[
				[STAIR_BACK, 2.9],
				[0.55, 2.9],
				[0.3, 4.15],
				[STAIR_BACK, 4.15],
			],
			z,
			WHITE,
		)
		block(
			m,
			[STAIR_BACK - 0.05, 0.36],
			[z[0] - 0.05, z[1] + 0.05],
			[4.15, 4.27],
			WHITE,
		)
		const lower = canvas([2.15, 0.72, z[1]], [1, 0], 1.6 / 1.98)
		const upper = canvas([0.55, 2.9, z[1]], [1, 0], 0.2)
		if (south) {
			birdStair(m, lower, 1.1, 1.98, side > 0)
			rect(m, upper, 0, 0.03, 1.1, 1.23, WHITE, 1)
			for (const u of [0.1, 0.9]) rect(m, upper, u, 0.03, u + 0.1, 1.23, RED, 2)
			for (let i = 0; i < 4; i++)
				stroke(
					m,
					upper,
					[0.34 + i * 0.14, 0.08],
					[0.25 + i * 0.2, 1.15],
					0.06,
					i % 2 ? BLUE : BLACK,
					2,
				)
		} else {
			eyeStair(m, lower, 1.1, 1.98)
			rect(m, upper, 0, 0.03, 1.1, 1.23, OCHRE, 1)
			// Only patches of black, red and blue survive here; no figure is made up.
			rect(m, upper, 0, 1, 1.1, 1.23, BLUE, 2)
			poly(
				m,
				upper,
				[
					[0.2, 0.55],
					[0.48, 0.42],
					[0.62, 0.66],
					[0.92, 0.6],
					[0.86, 1],
					[0.6, 0.92],
					[0.4, 1.12],
					[0.16, 0.95],
				],
				BLACK,
				3,
			)
			rect(m, upper, 0.3, 0.72, 0.52, 0.84, RED, 4)
			rect(m, upper, 0.66, 0.78, 0.76, 0.96, BLUE, 4)
			disc(m, upper, [0.55, 0.3], [0.3, 0.2], RED, 4, 0, Math.PI)
			disc(m, upper, [0.55, 0.3], [0.17, 0.11], WHITE, 5, 0, Math.PI)
		}
	}

	// Atrium walls, painted inside and out, and their short returns.
	for (const side of [-1, 1]) {
		const outer = side * 4
		const inner = side * 3.55
		const z: UV = side < 0 ? [outer, inner] : [inner, outer]
		block(m, [0.5, 6.55], z, [FLOOR, FLOOR + WALL], WHITE)
		block(
			m,
			[0.45, 6.6],
			[z[0] - 0.05, z[1] + 0.05],
			[FLOOR + WALL, FLOOR + WALL + 0.12],
			PAINT.stucco,
		)
		const along = (n: number): number => (n > 0 ? 0.5 : 6.55)
		wallMural(m, canvas([along(side), FLOOR, outer], [0, side]), 6.05)
		wallMural(m, canvas([along(-side), FLOOR, inner], [0, -side]), 6.05)
		const end = canvas([6.55, FLOOR, z[1]], [1, 0])
		rect(m, end, 0, 0.03, 0.45, 0.62, WHITE, 1)
		tails(m, end, 0.225, 0.62, 0.55, 0.11)
		interlace(m, end, 0.45, 0.62, 0.34)

		const stub: UV = side < 0 ? [-3.55, -3.1] : [3.1, 3.55]
		block(m, [0.5, 0.95], stub, [FLOOR, FLOOR + WALL], WHITE)
		block(m, [0.45, 1], stub, [FLOOR + WALL, FLOOR + WALL + 0.12], PAINT.stucco)
		wallMural(m, canvas([0.95, FLOOR, stub[1]], [1, 0]), 0.45)
	}

	furnish(m, south)
}

const lathe = (profile: UV[], sides = 10) =>
	new LatheGeometry(
		profile.map(([r, y]) => new Vector2(r, y)),
		sides,
	)

/** Hourglass incense brazier with its embers. */
function brazier(m: Mesher, x: number, y: number, z: number) {
	m.add(
		lathe([
			[0.3, 0],
			[0.17, 0.35],
			[0.19, 0.45],
			[0.36, 0.78],
			[0.29, 0.78],
			[0.02, 0.68],
		]),
		[x, y, z],
		'#a9623f',
	)
	m.add(new CylinderGeometry(0.28, 0.28, 0.04, 10), [x, y + 0.73, z], BLACK)
	m.detail(() => {
		for (let i = 0; i < 4; i++)
			m.box(
				[x + Math.cos(i * 2) * 0.12, y + 0.75, z + Math.sin(i * 2) * 0.12],
				[0.07, 0.06, 0.07],
				'#d2642c',
			)
	})
}

function furnish(m: Mesher, south: boolean) {
	const rand = random(south ? 1520 : 1519)
	// The round altar of the atrium.
	m.add(
		lathe(
			[
				[0.88, 0],
				[0.88, 0.12],
				[0.8, 0.14],
				[0.8, 0.86],
				[0.9, 0.9],
				[0.9, 1.05],
				[0.01, 1.05],
			],
			18,
		),
		[4.1, FLOOR, 0],
		WHITE,
	)
	brazier(m, 2.6, FLOOR, -2.95)
	brazier(m, 2.6, FLOOR, 2.95)

	// Image of Xochipilli, seated and facing the rising sun.
	m.box([-3.9, TOP, 0], [1.5, 0.3, 1.7], WHITE)
	m.box([-3.9, TOP + 0.3, 0], [1.1, 0.14, 1.3], RED)
	m.made('stone', () => {
		const y = TOP + 0.44
		const tuff = '#9a5240'
		// Cross-legged, hands on the knees, under a crest of feathers.
		for (const side of [-1, 1]) {
			m.add(
				new CylinderGeometry(0.13, 0.15, 0.62, 8),
				[-3.66, y + 0.14, side * 0.2],
				tuff,
				{
					turn: [Math.PI / 2 - 0.1, side * 0.55, 0],
				},
			)
			m.add(
				new SphereGeometry(0.15, 8, 6),
				[-3.55, y + 0.16, side * 0.45],
				tuff,
			)
			m.add(
				new CylinderGeometry(0.07, 0.09, 0.62, 7),
				[-3.75, y + 0.48, side * 0.36],
				tuff,
				{
					turn: [side * -0.2, 0, -0.55],
				},
			)
			m.add(
				new CylinderGeometry(0.09, 0.09, 0.07, 10),
				[-3.9, y + 1.02, side * 0.25],
				'#4f8a6a',
				{
					turn: [Math.PI / 2, 0, 0],
				},
			)
		}
		m.add(
			lathe(
				[
					[0.28, 0],
					[0.22, 0.25],
					[0.3, 0.6],
					[0.1, 0.72],
				],
				8,
			),
			[-3.95, y + 0.08, 0],
			tuff,
			{ scale: [0.8, 1, 1.1] },
		)
		m.add(new SphereGeometry(0.23, 10, 8), [-3.9, y + 1, 0], tuff, {
			scale: [0.95, 1.1, 1],
		})
		m.box([-3.92, y + 1.18, 0], [0.4, 0.13, 0.52], OCHRE)
	})
	for (let i = 0; i < 9; i++) {
		const a = (i - 4) * 0.2
		m.box(
			[-4.1, TOP + 1.62 + Math.cos(a) * 0.14, Math.sin(a) * 0.5],
			[0.08, 0.42, 0.1],
			i % 2 ? '#3f7a4c' : OCHRE,
		)
	}
	for (const side of [-1, 1]) {
		brazier(m, -1.6, TOP, side * 2.7)
		// Feather standards.
		const z = side * 2.4
		m.made('timber', () => m.box([-5.4, TOP, z], [0.1, 1.9, 0.1], PAINT.timber))
		m.box([-5.4, TOP, z], [0.45, 0.2, 0.45], WHITE)
		for (let i = 0; i < 10; i++) {
			const a = (i / 10) * Math.PI * 2
			m.box(
				[-5.4, TOP + 1.78 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3],
				[0.06, 0.24, 0.18],
				i % 2 ? (south ? RED : BLUE) : OCHRE,
			)
		}
		m.add(new CylinderGeometry(0.2, 0.2, 0.12, 10), [-5.4, TOP + 1.9, z], RED, {
			turn: [0, 0, Math.PI / 2],
		})
	}

	m.detail(() => {
		// Huehuetl, the standing drum, and teponaztli, the slit drum.
		m.made('timber', () => {
			m.add(
				new CylinderGeometry(0.29, 0.25, 0.75, 12),
				[5.9, FLOOR + 0.55, -2.8],
				PAINT.timber,
			)
			for (let i = 0; i < 3; i++)
				m.box(
					[
						5.9 + Math.cos(i * 2.1) * 0.19,
						FLOOR,
						-2.8 + Math.sin(i * 2.1) * 0.19,
					],
					[0.11, 0.2, 0.11],
					PAINT.timber,
				)
			m.add(
				new CylinderGeometry(0.17, 0.17, 0.85, 10),
				[5.7, FLOOR + 0.3, 2.8],
				'#7a5030',
				{
					turn: [0, 0, Math.PI / 2],
				},
			)
			for (const dx of [-0.28, 0.28])
				m.box([5.7 + dx, FLOOR, 2.8], [0.1, 0.16, 0.42], PAINT.thatch)
		})
		m.add(
			new CylinderGeometry(0.3, 0.3, 0.04, 12),
			[5.9, FLOOR + 0.94, -2.8],
			'#c9a57a',
		)
		// Marigolds of the season on the altar and at the stair foot.
		m.made('plant', () => {
			const bloom = (x: number, y: number, z: number) =>
				m.add(
					new SphereGeometry(0.06, 5, 3),
					[x, y, z],
					rand() > 0.4 ? '#d69a2d' : '#c2641f',
					{
						scale: [1, 0.65, 1],
					},
				)
			for (let i = 0; i < 40; i++) {
				const a = rand() * Math.PI * 2
				bloom(4.1 + Math.cos(a) * 0.72, FLOOR + 1.09, Math.sin(a) * 0.72)
			}
			for (let i = 0; i < 24; i++)
				bloom(2.02 + rand() * 0.3, FLOOR + 0.05, (rand() - 0.5) * 3.4)
		})
		m.add(
			lathe([
				[0.02, 0],
				[0.2, 0.02],
				[0.24, 0.16],
				[0.18, 0.16],
			]),
			[4.1, FLOOR + 1.05, 0],
			'#a9623f',
		)
		// Soot and foot-worn plaster.
		for (let i = 0; i < 26; i++) {
			const x = 2.2 + rand() * 4
			const z = (rand() - 0.5) * 6.4
			m.box(
				[x, FLOOR, z],
				[0.2 + rand() * 0.4, 0.004 + i * 0.0002, 0.15 + rand() * 0.3],
				'#bdae91',
			)
		}
	})
}

export function redTemple(south: boolean): LandmarkModel {
	return {
		// Drawn facing east (+x), towards the rising sun.
		draw: (m) => temple(m, south),
		zones: [
			// Two priests tending incense, and two nobles or singers by the drums.
			{
				x: 3,
				z: -1.9,
				w: 1.4,
				d: 1.2,
				y: FLOOR,
				people: 2,
				mix: { priest: 1 },
				still: 0.7,
				facing: Math.PI,
			},
			{
				x: 4.6,
				z: 2,
				w: 1.8,
				d: 1.2,
				y: FLOOR,
				people: 2,
				mix: { priest: 1, noble: 2 },
				still: 0.8,
				facing: Math.PI,
			},
		],
	}
}

export const redTempleNorth = redTemple(false)
