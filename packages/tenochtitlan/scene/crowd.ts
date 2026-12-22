/* oxlint-disable no-bitwise -- figure kinds are bit flags, shared with the shader */
import {
	BoxGeometry,
	BufferAttribute,
	Color,
	CylinderGeometry,
	DoubleSide,
	DynamicDrawUsage,
	Group,
	InstancedBufferGeometry,
	InstancedInterleavedBuffer,
	InterleavedBufferAttribute,
	LatheGeometry,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	ShaderMaterial,
	Sphere,
	SphereGeometry,
	Vector2,
	Vector3,
} from 'three'
import type { BufferGeometry, Camera, Frustum } from 'three'

import { breathe } from '../breathe'
import { random } from '../city'
import { KIND, SPAN } from '../crowd'
import type { Walker } from '../crowd'
import { POSE } from '../life'
import type { Citizen, Figure as Person } from '../life'

import { PAINT } from './kit'

const CELL = 150
/** Metres within which people are drawn limb by limb, and at all. */
const CLOSE = 90
/** Metres beyond which a person is a few pixels tall. */
const SPECK = 260
const FAR = 1300
const FAR_CANOE = 3200

const HAIR = '#17110d'
const SKIN = '#8a5636'
const {
	commoner,
	noble,
	woman,
	porter,
	priest,
	warrior,
	seller,
	cargo,
	ferry,
	jar,
	staff,
	stick,
	elder,
	metate,
	loom,
} = KIND
const MEN = commoner | noble | porter | priest | warrior
const PEOPLE = MEN | woman
const CANOES = cargo | ferry

/** How a part takes its colour: as given, or from the person wearing it. */
const PAINTED = 0
const CLOTH = 1
const TRIM = 2
const FLESH = 3
/** Greys with age. */
const HAIRED = 4
type Dye =
	| typeof HAIRED
	| typeof PAINTED
	| typeof CLOTH
	| typeof TRIM
	| typeof FLESH

/** Swings with the stride: legs from the hip, arms from the shoulder. */
type Limb = 0 | 1 | -1 | 2 | -2

class Figure {
	private readonly position: number[] = []
	private readonly normal: number[] = []
	private readonly color: number[] = []
	private readonly part: number[] = []

	constructor(build: (figure: Figure) => void) {
		build(this)
	}

	add(
		kinds: number,
		source: BufferGeometry,
		dye: Dye,
		color = '#ffffff',
		limb: Limb = 0,
	) {
		const flat = source.index ? source.toNonIndexed() : source
		const { position, normal } = flat.attributes
		const { r, g, b } = new Color(color)
		for (let i = 0; i < position!.count; i++) {
			this.position.push(
				position!.getX(i),
				position!.getY(i),
				position!.getZ(i),
			)
			this.normal.push(normal!.getX(i), normal!.getY(i), normal!.getZ(i))
			this.color.push(r, g, b)
			this.part.push(kinds, limb, dye)
		}
		flat.dispose()
		source.dispose()
	}

	/** Attributes of the parts that any of `kinds` wear. */
	attributes(kinds: number) {
		const kept = (values: number[]) =>
			values.filter((_, i) => this.part[Math.floor(i / 3) * 3]! & kinds)
		return Object.entries({
			position: kept(this.position),
			normal: kept(this.normal),
			color: kept(this.color),
			part: kept(this.part),
		}).map(
			([name, values]) =>
				[name, new BufferAttribute(new Float32Array(values), 3)] as const,
		)
	}
}

const tube = (
	low: number,
	high: number,
	from: number,
	to: number,
	x = 0,
	z = 0,
	sides = 7,
) =>
	new CylinderGeometry(high, low, to - from, sides, 1).translate(
		x,
		(from + to) / 2,
		z,
	)
const block = (
	w: number,
	h: number,
	d: number,
	x: number,
	y: number,
	z: number,
) => new BoxGeometry(w, h, d).translate(x, y + h / 2, z)
const ball = (r: number, x: number, y: number, z: number, detail = 8) =>
	new SphereGeometry(r, detail, Math.ceil(detail * 0.7)).translate(x, y, z)
/** Cloth hanging round the body; `turn` and `sweep` leave it open. */
const drape = (
	profile: [radius: number, height: number][],
	turn = 0,
	sweep = Math.PI * 2,
	depth = 0.72,
) =>
	new LatheGeometry(
		profile.map(([r, y]) => new Vector2(r, y)),
		12,
		turn,
		sweep,
	).scale(depth, 1, 1)

const KNEE = 0.46
/** Looking along +x, 1.6 m tall. */
const PERSON = new Figure((f) => {
	f.add(
		PEOPLE,
		ball(0.105, 0.01, 1.5, 0).scale(1, 1.12, 0.9).translate(0, -0.18, 0),
		FLESH,
		SKIN,
	)
	f.add(PEOPLE, tube(0.05, 0.05, 1.3, 1.42, 0, 0, 6), FLESH, SKIN)
	f.add(PEOPLE, ball(0.115, -0.025, 1.53, 0).scale(1, 1.02, 1), HAIRED, HAIR)
	// Married women wound their hair into two horns over the brow.
	for (const side of [-1, 1])
		f.add(woman, ball(0.045, 0.04, 1.65, side * 0.06, 5), HAIRED, HAIR)
	// Priests let it grow, matted, down the back.
	f.add(priest, block(0.06, 0.5, 0.2, -0.12, 1.05, 0), HAIRED, HAIR)
	f.add(
		noble | warrior,
		tube(0.03, 0.05, 1.62, 1.76, -0.03, 0, 6),
		HAIRED,
		HAIR,
	)
	f.add(noble, block(0.03, 0.05, 0.2, 0.08, 1.56, 0), TRIM)

	f.add(
		MEN,
		drape([
			[0.13, 0.85],
			[0.155, 1.05],
			[0.185, 1.25],
			[0.14, 1.34],
			[0.05, 1.37],
		]),
		FLESH,
		SKIN,
	)
	f.add(
		MEN,
		drape([
			[0.15, 0.76],
			[0.155, 0.93],
		]),
		PAINTED,
		'#eee3ca',
	)
	f.add(MEN, block(0.02, 0.34, 0.13, 0.13, 0.56, 0), PAINTED, '#eee3ca')
	for (const side of [-1, 1] as const) {
		const z = side * 0.075
		f.add(PEOPLE, tube(0.045, 0.058, 0.06, KNEE, 0, z, 6), FLESH, SKIN, side)
		f.add(PEOPLE, tube(0.058, 0.075, KNEE, 0.84, 0, z, 6), FLESH, SKIN, side)
		f.add(PEOPLE, block(0.22, 0.06, 0.08, 0.04, 0, z), PAINTED, '#7d6238', side)
		f.add(
			PEOPLE,
			tube(0.032, 0.045, 0.74, 1.32, 0, side * 0.2, 6),
			FLESH,
			SKIN,
			side === 1 ? -2 : 2,
		)
	}

	// The tilmatli knots over the right shoulder and hangs open on that side.
	const open = Math.PI * 0.62
	f.add(
		commoner | porter | warrior,
		drape(
			[
				[0.25, 0.55],
				[0.23, 0.95],
				[0.21, 1.24],
				[0.07, 1.39],
			],
			open,
			Math.PI * 1.35,
			0.85,
		),
		CLOTH,
	)
	f.add(
		noble,
		drape(
			[
				[0.32, 0.2],
				[0.27, 0.8],
				[0.22, 1.24],
				[0.07, 1.39],
			],
			open,
			Math.PI * 1.45,
			0.85,
		),
		CLOTH,
	)
	f.add(
		noble,
		drape(
			[
				[0.325, 0.19],
				[0.316, 0.31],
			],
			open,
			Math.PI * 1.45,
			0.86,
		),
		TRIM,
	)
	f.add(
		priest,
		drape([
			[0.26, 0.4],
			[0.24, 0.9],
			[0.22, 1.24],
			[0.07, 1.39],
		]),
		PAINTED,
		'#2b2723',
	)
	f.add(MEN & ~priest, ball(0.045, 0.06, 1.36, -0.1, 5), CLOTH)

	f.add(
		woman,
		drape([
			[0.23, 0.1],
			[0.2, 0.55],
			[0.17, 0.95],
		]),
		TRIM,
	)
	f.add(
		woman,
		drape([
			[0.25, 0.58],
			[0.24, 0.95],
			[0.25, 1.2],
			[0.07, 1.39],
		]),
		CLOTH,
	)
	f.add(
		woman,
		drape([
			[0.255, 0.57],
			[0.253, 0.64],
		]),
		TRIM,
	)

	// A tlameme's load hangs from a band across the brow.
	f.add(porter, block(0.32, 0.62, 0.44, -0.36, 0.82, 0), PAINTED, '#a9834f')
	f.add(porter, block(0.34, 0.05, 0.46, -0.36, 1.1, 0), PAINTED, '#5e4327')
	f.add(porter, block(0.3, 0.12, 0.4, -0.36, 1.44, 0), CLOTH)
	for (const side of [-1, 1])
		f.add(
			porter,
			block(0.42, 0.025, 0.02, -0.12, 1.52, side * 0.11),
			PAINTED,
			'#c9b184',
		)

	f.add(
		warrior,
		new CylinderGeometry(0.3, 0.3, 0.03, 14)
			.rotateX(Math.PI / 2)
			.translate(0.08, 1, 0.3),
		TRIM,
	)
	f.add(
		warrior,
		tube(0.014, 0.014, 0, 2.1, 0.12, -0.26, 5),
		PAINTED,
		PAINT.timber,
	)
	f.add(warrior, tube(0.045, 0, 2.05, 2.32, 0.12, -0.26, 4), PAINTED, '#1c1f20')

	f.add(seller, block(1, 0.02, 1.3, 0.85, 0, 0), PAINTED, '#c0a468')
	const goods = [
		'#c9762f',
		'#7f9a3f',
		'#b23a2a',
		'#e6d9a8',
		'#5d3b26',
		'#d8b443',
	]
	for (const [i, color] of goods.entries())
		f.add(
			seller,
			new CylinderGeometry(0.06, 0.17, 0.16, 7).translate(
				0.65 + (i % 2) * 0.42,
				0.1,
				(Math.floor(i / 2) - 1) * 0.4,
			),
			PAINTED,
			color,
		)

	// Water jars, like any load, hung from a band across the brow.
	f.add(jar, ball(0.2, -0.36, 0.98, 0, 10), PAINTED, '#a4552f')
	f.add(jar, tube(0.07, 0.1, 1.14, 1.26, -0.36, 0, 8), PAINTED, '#8a4526')
	for (const side of [-1, 1])
		f.add(
			jar,
			block(0.42, 0.025, 0.02, -0.14, 1.52, side * 0.11),
			PAINTED,
			'#c9b184',
		)
	f.add(staff, tube(0.016, 0.014, 0, 1.45, 0.28, -0.24, 5), PAINTED, '#5e4327')
	// The coa, a digging stick with a broad foot.
	f.add(
		stick,
		tube(0.018, 0.018, 0.2, 1.6, 0.1, -0.24, 5),
		PAINTED,
		PAINT.timber,
		2,
	)
	f.add(
		stick,
		block(0.03, 0.26, 0.12, 0.1, -0.02, -0.24),
		PAINTED,
		'#5e4327',
		2,
	)
	f.add(metate, block(0.42, 0.07, 0.3, 0.62, 0.12, 0), PAINTED, '#4b4a49')
	for (const x of [0.46, 0.78])
		f.add(metate, block(0.05, 0.13, 0.24, x, 0, 0), PAINTED, '#4b4a49')
	f.add(metate, block(0.09, 0.07, 0.38, 0.56, 0.19, 0), PAINTED, '#6a6866')
	// A backstrap loom, tied to a post and to the weaver's waist.
	f.add(
		loom,
		new BoxGeometry(0.95, 0.012, 0.36).rotateZ(0.42).translate(0.72, 0.6, 0),
		TRIM,
	)
	for (const [x, y] of [
		[0.29, 0.4],
		[1.15, 0.8],
	] as const)
		f.add(loom, block(0.035, 0.035, 0.52, x, y, 0), PAINTED, PAINT.timber)
	f.add(loom, tube(0.03, 0.03, 0, 1, 1.2, 0, 5), PAINTED, PAINT.timber)
})

const PERSON_FAR = new Figure((f) => {
	f.add(PEOPLE, tube(0.09, 0.09, 1.38, 1.62, 0, 0, 4), PAINTED, '#38241a')
	f.add(MEN & ~priest, tube(0.09, 0.13, 0, 0.6, 0, 0, 4), FLESH, SKIN)
	f.add(MEN & ~priest, tube(0.24, 0.13, 0.5, 1.38, 0, 0, 5), CLOTH)
	f.add(priest, tube(0.24, 0.13, 0.2, 1.38, 0, 0, 5), PAINTED, '#2b2723')
	f.add(woman, tube(0.22, 0.17, 0.05, 0.75, 0, 0, 5), TRIM)
	f.add(woman, tube(0.25, 0.14, 0.6, 1.38, 0, 0, 5), CLOTH)
	f.add(porter, block(0.32, 0.72, 0.44, -0.36, 0.82, 0), PAINTED, '#a9834f')
	f.add(seller, block(1, 0.1, 1.2, 0.85, 0, 0), PAINTED, '#b58a48')
})

const PERSON_SPECK = new Figure((f) => {
	f.add(PEOPLE, tube(0.09, 0.09, 1.38, 1.62, 0, 0, 3), PAINTED, '#38241a')
	f.add(
		PEOPLE,
		new CylinderGeometry(0.15, 0.24, 1.38, 4, 1, true).translate(0, 0.69, 0),
		CLOTH,
	)
})

/** A dugout: flat bottom, square raised ends. */
const hull = (inner: number, sections: number) => {
	const geometry = new BoxGeometry(5.6, 0.5, 0.95, sections, 1, 1)
	const position = geometry.attributes['position']!
	for (let i = 0; i < position.count; i++) {
		const along = Math.abs(position.getX(i)) / 2.8
		const low = position.getY(i) < 0
		position.setXYZ(
			i,
			position.getX(i) * (low ? 0.86 : 1) * inner,
			(low ? -0.12 : 0.36) + along ** 3 * 0.24 + (inner < 1 ? 0.012 : 0),
			position.getZ(i) * (low ? 0.7 : 1) * (1 - along ** 3 * 0.45) * inner,
		)
	}
	geometry.computeVertexNormals()
	return geometry
}
const boat = (f: Figure, detail: boolean) => {
	f.add(CANOES, hull(1, detail ? 10 : 4), PAINTED, '#6b4a2e')
	if (detail) f.add(CANOES, hull(0.9, 10), PAINTED, '#2c1d13')
	const body = (kinds: number, x: number, y: number, dye: Dye) => {
		const sides = detail ? 9 : 4
		f.add(kinds, tube(0.23, 0.13, y, y + 0.78, x, 0, sides), dye)
		f.add(
			kinds,
			ball(0.12, x, y + 0.93, 0, detail ? 8 : 4),
			PAINTED,
			detail ? '#4a2d1d' : HAIR,
		)
	}
	// The boatman stands at the stern with a pole.
	f.add(
		CANOES,
		tube(0.07, 0.09, 0.15, 0.95, -2, 0, detail ? 7 : 4),
		FLESH,
		SKIN,
	)
	body(CANOES, -2, 0.85, CLOTH)
	f.add(
		CANOES,
		tube(0.022, 0.022, -0.9, 2.7, -1.75, 0.36, 4),
		PAINTED,
		PAINT.timber,
		2,
	)
	body(ferry, 0.1, 0.32, TRIM)
	body(ferry, 1.2, 0.32, CLOTH)
	for (const [i, x] of [-0.9, 0, 0.9, 1.6].entries())
		f.add(
			cargo,
			ball(0.42 - i * 0.03, 0, 0, 0, detail ? 9 : 4)
				.scale(1.15, 0.8, 0.85)
				.translate(x, 0.38, 0),
			i % 2 ? TRIM : PAINTED,
			i % 2 ? undefined : '#8e8c45',
		)
}
const CANOE = new Figure((f) => {
	boat(f, true)
})
const CANOE_FAR = new Figure((f) => {
	boat(f, false)
})

/** Undyed maguey for commoners; the law kept cotton and colour for lords. */
const DYES = {
	plain: ['#d8c8a6', '#c8b48e', '#e2d6bb', '#b9a27a', '#cfc0a0'],
	priest: ['#2b2723'],
	fine: ['#f7f1e3', '#b8402c', '#2f7f93', '#e2b23f', '#f1e3c8', '#7f3550'],
	blouse: ['#f1e8d4', '#e3d3b3', '#f6efe0', '#d5bd92'],
	skirt: ['#a5452d', '#3a5674', '#e0d0ac', '#74462b', '#c28b3b', '#efe5cf'],
	load: ['#d99a2f', '#b5522d', '#6f8f3c', '#e4d7b0', '#a03a55'],
}

/** What every walker follows besides the clock. */
export type Crowding = {
	time: { value: number }
	sun: { value: Vector3 }
	/** Centre and radius within which each citizen is followed one by one. */
	bubble: { value: Vector3 }
	/** Share of people out of doors at this hour. */
	awake: { value: number }
}

/** Where a walker is, from the clock: no work on the CPU, however many. */
const WALK = /* glsl */ `
	attribute vec4 way;
	attribute vec4 gait;
	attribute vec3 rise;
	uniform float uTime;
	uniform float uAwake;
	uniform vec3 uBubble;
	struct Walk { vec3 spot; vec2 ahead; float gone; float pace; bool shown; };
	Walk walkOf() {
		Walk walk;
		vec2 along = way.zw - way.xy;
		float span = max(length(along), 0.001);
		along /= span;
		walk.ahead = along;
		walk.spot = vec3(way.x, rise.x, way.y);
		walk.shown = true;
		// Placed by whoever moves them, who also counts their steps.
		if (rise.z >= 1.0) {
			walk.gone = gait.y;
			walk.pace = gait.x;
			return walk;
		}
		walk.gone = 0.0;
		walk.pace = 0.0;
		if (gait.x > 0.0) {
			// They linger at each end and turn round slowly before going back.
			float seed = fract(gait.w * 23.0);
			float leg = span + gait.x * (2.0 + seed * 9.0);
			float at = mod(uTime * gait.x + gait.y * leg * 2.0, leg * 2.0);
			float back = step(leg, at);
			at -= back * leg;
			walk.gone = min(at, span);
			walk.pace = at < span ? gait.x : 0.0;
			float t = mix(walk.gone, span - walk.gone, back) / span;
			float turn = 3.14159 * (back + smoothstep(leg - 1.1 * gait.x, leg, at));
			float drift = sin(t * span * 0.16 + seed * 40.0) * 0.35
				* clamp(min(t, 1.0 - t) * span / 4.0, 0.0, 1.0);
			walk.ahead = vec2(along.x * cos(turn) - along.y * sin(turn), along.x * sin(turn) + along.y * cos(turn));
			walk.spot = vec3(mix(way.x, way.z, t), mix(rise.x, rise.y, t), mix(way.y, way.w, t));
			walk.spot.xz += vec2(-along.y, along.x) * drift;
		}
		walk.shown = fract(gait.w * 31.0) < uAwake
			&& (rise.z > -0.5 || distance(walk.spot.xz, uBubble.xy) > uBubble.z);
		return walk;
	}`
const watch = ({ time, sun, bubble, awake }: Crowding) => ({
	uTime: time,
	uSun: sun,
	uBubble: bubble,
	uAwake: awake,
})

function crowdMaterial(crowding: Crowding) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.92,
		side: DoubleSide,
	})
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, watch(crowding))
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				attribute vec3 part;
				attribute vec3 cloth;
				attribute vec3 trim;
				${WALK}
				void turnBy(inout vec3 p, inout vec3 n, vec2 at, float angle) {
					mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
					p.xy = turn * (p.xy - at) + at;
					n.xy = turn * n.xy;
				}`,
			)
			.replace(
				'#include <beginnormal_vertex>',
				`Walk walk = walkOf();
				vec3 body = position;
				vec3 objectNormal = normal;
				int belongs = int(part.x + 0.5);
				bool worn = walk.shown && (belongs & kind) != 0;
				bool afloat = (kind & ${CANOES}) != 0;
				float moving = step(0.01, walk.pace);
				int pose = rise.z >= 1.0 ? int(rise.z) - 1 : (kind & ${seller}) != 0 ? ${POSE.kneel} : 0;
				float size = (rise.z >= 1.0 ? 1.0 - fract(rise.z) : 1.0) * (0.93 + gait.w * 0.12);
				bool onGround = (belongs & ${seller | metate | loom}) != 0;
				// Short legs take more steps, and quick walkers longer ones.
				float step2 = walk.gone * 4.6 / mix(1.0, size, 0.8);
				float reach = clamp(0.34 + walk.pace * 0.13, 0.0, 0.62);
				float beat = uTime * 2.4 + gait.w * 40.0;
				float limb = abs(part.y);
				float side = sign(part.y);
				if (limb == 1.0) {
					if (body.y < ${KNEE}) turnBy(body, objectNormal, vec2(0.0, ${KNEE}),
						-max(0.0, cos(step2) * side) * 0.95 * moving);
					turnBy(body, objectNormal, vec2(0.0, 0.84), sin(step2) * side * reach * moving + 0.06 * moving);
				} else if (limb == 2.0) {
					float arm = sin(step2) * side * reach * 0.6 * moving + 0.12;
					if ((pose & ${POSE.work}) != 0) arm = 0.85 + sin(beat * 1.6 + side * 0.5) * 0.3;
					else if ((pose & ${POSE.pray}) != 0) arm = 2.3 + sin(beat * 0.5) * 0.12;
					else if ((pose & ${POSE.talk}) != 0 && side > 0.0)
						arm = 0.35 + max(0.0, sin(beat * 0.45)) * (0.7 + sin(beat * 1.3) * 0.25);
					else if ((kind & ${staff}) != 0 && side > 0.0) arm = 0.55;
					turnBy(body, objectNormal, vec2(0.0, 1.3), arm);
				}
				if (!afloat && !onGround) {
					bool stoops = (pose & ${POSE.bend}) != 0;
					float lean = stoops ? 0.62 + sin(beat * 1.6) * 0.08 : 0.03 * moving;
					if ((kind & ${porter | jar}) != 0 && (pose & ${POSE.kneel}) == 0) lean += 0.2;
					if ((kind & ${elder}) != 0) lean += 0.12;
					if (body.y > 0.84 && (belongs & ${staff}) == 0) turnBy(body, objectNormal, vec2(0.0, 0.84), -lean);
					if ((pose & ${POSE.kneel}) != 0) body.y = body.y < 0.9 ? body.y * 0.4 : body.y - 0.54;
					// Weight goes from foot to foot, also while they stand.
					body.y += abs(cos(step2)) * 0.03 * moving;
					body.z += body.y * (sin(step2) * 0.018 * moving + sin(uTime * 0.7 + gait.w * 40.0) * 0.02 * (1.0 - moving));
				}
				if (afloat) body.z += body.y * sin(uTime * 0.9 + gait.w * 40.0) * 0.03;
				else {
					// Children have large heads for their height.
					if (body.y > 1.3 && size < 0.8 && limb == 0.0) body.xz *= 1.0 + (0.8 - size) * 0.8;
					body *= size;
				}
				objectNormal.xz = vec2(
					objectNormal.x * walk.ahead.x - objectNormal.z * walk.ahead.y,
					objectNormal.x * walk.ahead.y + objectNormal.z * walk.ahead.x);`,
			)
			.replace(
				'#include <begin_vertex>',
				`vec3 transformed = worn ? body : vec3(0.0);
				transformed.xz = vec2(
					transformed.x * walk.ahead.x - transformed.z * walk.ahead.y,
					transformed.x * walk.ahead.y + transformed.z * walk.ahead.x);
				transformed += walk.spot;`,
			)
			.replace(
				'#include <color_vertex>',
				`#include <color_vertex>
				int kind = int(gait.z + 0.5);
				if (part.z == 1.0) vColor.rgb = cloth;
				if (part.z == 2.0) vColor.rgb = trim;
				if (part.z == 3.0) vColor.rgb *= (kind & ${priest}) != 0 ? 0.22 : 0.75 + fract(gait.w * 7.0) * 0.45;
				if (part.z == 4.0 && (kind & ${elder}) != 0) vColor.rgb = vec3(0.52, 0.5, 0.47);`,
			)
	}
	return material
}

function shadowMaterial(crowding: Crowding) {
	return new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -4,
		polygonOffsetUnits: -4,
		uniforms: watch(crowding),
		vertexShader: /* glsl */ `
			${WALK}
			uniform vec3 uSun;
			varying vec2 vAt;
			varying float vFade;
			void main() {
				Walk walk = walkOf();
				vec3 spot = walk.spot;
				int kind = int(gait.z + 0.5);
				bool afloat = (kind & ${CANOES}) != 0;
				bool low = (kind & ${seller}) != 0 || (rise.z >= 1.0 && ((int(rise.z) - 1) & ${POSE.kneel}) != 0);
				float tall = (low ? 1.0 : 1.55) * (rise.z >= 1.0 ? 1.0 - fract(rise.z) : 1.0);
				vec2 away = -normalize(uSun.xz);
				float reach = min(tall * length(uSun.xz) / max(uSun.y, 0.05), 7.0);
				vAt = position.xy * 2.0;
				vFade = afloat || !walk.shown ? 0.0 : smoothstep(0.02, 0.15, uSun.y);
				vec2 flat2 = away * (position.y + 0.5) * reach + vec2(-away.y, away.x) * position.x * 0.62;
				gl_Position = projectionMatrix * viewMatrix * vec4(spot.x + flat2.x, spot.y + 0.03, spot.z + flat2.y, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			varying vec2 vAt;
			varying float vFade;
			void main() {
				float edge = 1.0 - smoothstep(0.35, 1.0, length(vec2(vAt.x, vAt.y * vAt.y * vAt.y)));
				gl_FragColor = vec4(0.06, 0.06, 0.1, edge * 0.5 * vFade);
			}`,
	})
}

/** How the numbers of a walker follow one another in a flock's buffer. */
const FIELDS = [
	['way', 4],
	['gait', 4],
	['rise', 3],
	['cloth', 3],
	['trim', 3],
] as const
const STRIDE = 17

type Span = { data: Float32Array; from: number; to: number }

export async function createCrowd(walkers: Walker[], crowding: Crowding) {
	const rand = random(77)
	const pick = (list: string[]) =>
		new Color(list[Math.floor(rand() * list.length)])
	const root = new Group()
	const materials = [crowdMaterial(crowding), shadowMaterial(crowding)] as const
	const shade = new PlaneGeometry(1, 1)

	/** All who are drawn with one figure, in one call. */
	const flock = (
		figure: readonly (readonly [string, BufferAttribute])[],
		material: MeshStandardMaterial | ShaderMaterial,
		most: number,
	) => {
		const geometry = new InstancedBufferGeometry()
		for (const [name, attribute] of figure)
			geometry.setAttribute(name, attribute)
		const buffer = new InstancedInterleavedBuffer(
			new Float32Array(most * STRIDE),
			STRIDE,
		).setUsage(DynamicDrawUsage)
		let offset = 0
		for (const [name, size] of FIELDS) {
			geometry.setAttribute(
				name,
				new InterleavedBufferAttribute(buffer, size, offset),
			)
			offset += size
		}
		const mesh = new Mesh(geometry, material)
		mesh.frustumCulled = false
		mesh.matrixAutoUpdate = false
		mesh.visible = false
		root.add(mesh)
		return {
			mesh,
			pack(spans: Span[]) {
				let at = 0
				for (const { data, from, to } of spans) {
					buffer.array.set(data.subarray(from * STRIDE, to * STRIDE), at)
					at += (to - from) * STRIDE
				}
				buffer.clearUpdateRanges()
				buffer.addUpdateRange(0, at)
				buffer.needsUpdate = true
				geometry.instanceCount = at / STRIDE
				mesh.visible = at > 0
			},
		}
	}

	const cells = new Map<string, Walker[]>()
	const totals = new Map<number, number>()
	for (const walker of walkers) {
		const x = (walker.from[0] + walker.to[0]) / 2
		const z = (walker.from[1] + walker.to[1]) / 2
		const group = walker.kind & CANOES ? 'canoes' : 'people'
		const size = group === 'canoes' ? CELL * 3 : CELL
		const key = `${group}|${Math.floor(x / size)}|${Math.floor(z / size)}`
		const list = cells.get(key)
		if (list) list.push(walker)
		else cells.set(key, [walker])
		totals.set(walker.kind, (totals.get(walker.kind) ?? 0) + 1)
	}
	const canoes = [...totals]
		.filter(([kind]) => kind & CANOES)
		.reduce((sum, [, count]) => sum + count, 0)
	const people = walkers.length - canoes

	const shadows = flock(
		[['position', shade.attributes['position'] as BufferAttribute]],
		materials[1],
		walkers.length,
	)
	shadows.mesh.geometry.setIndex(shade.index)
	const closeUps = new Map(
		[...totals].map(([kind, count]) => {
			const figure = (kind & CANOES ? CANOE : PERSON).attributes(kind)
			const bodies = flock(figure, materials[0], count)
			bodies.mesh.receiveShadow = true
			return [kind, bodies] as const
		}),
	)
	const distant = {
		far: flock(PERSON_FAR.attributes(PEOPLE | seller), materials[0], people),
		speck: flock(PERSON_SPECK.attributes(PEOPLE), materials[0], people),
		canoe: flock(CANOE_FAR.attributes(CANOES), materials[0], canoes),
	}

	const group = ([key, list]: [string, Walker[]]) => {
		const afloat = key.startsWith('canoes')
		list.sort((a, b) => a.kind - b.kind)
		const data = new Float32Array(list.length * STRIDE)
		const middle = new Vector3()
		const kinds = new Map<number, Span>()
		for (const [i, walker] of list.entries()) {
			const { from, to, lift, speed, phase, kind, local } = walker
			const at = i * STRIDE
			data.set(
				[...from, ...to, speed, phase, kind, rand(), ...lift, local ? -1 : 0],
				at,
			)
			const worn =
				kind & woman
					? DYES.blouse
					: kind & noble
						? DYES.fine
						: kind & priest
							? DYES.priest
							: DYES.plain
			const second =
				kind & woman ? DYES.skirt : kind & CANOES ? DYES.load : DYES.fine
			pick(worn).toArray(data, at + 11)
			pick(second).toArray(data, at + 14)
			middle.x += (from[0] + to[0]) / 2 / list.length
			middle.z += (from[1] + to[1]) / 2 / list.length
			const span = kinds.get(kind)
			if (span) span.to = i + 1
			else kinds.set(kind, { data, from: i, to: i + 1 })
		}
		return {
			all: { data, from: 0, to: list.length },
			kinds,
			sphere: new Sphere(middle, (afloat ? CELL * 3 : CELL) * 1.42 + SPAN / 2),
			afloat,
			level: 'hidden' as 'hidden' | 'close' | keyof typeof distant,
		}
	}
	const groups: ReturnType<typeof group>[] = []
	for (const cell of cells) {
		groups.push(group(cell))
		await breathe()
	}

	const levelOf = (afloat: boolean, gap: number) => {
		if (gap < CLOSE) return 'close'
		if (afloat) return gap < FAR_CANOE ? 'canoe' : 'hidden'
		if (gap < SPECK) return 'far'
		return gap < FAR ? 'speck' : 'hidden'
	}

	return {
		root,
		/** Picks who is drawn, and how finely, for where the camera stands. */
		update(camera: Camera, view: Frustum) {
			let changed = false
			for (const cell of groups) {
				const { sphere, afloat, level } = cell
				cell.level = view.intersectsSphere(sphere)
					? levelOf(
							afloat,
							sphere.center.distanceTo(camera.position) - sphere.radius,
						)
					: 'hidden'
				if (cell.level !== level) changed = true
			}
			if (!changed) return
			const at = (level: (typeof groups)[number]['level']) =>
				groups.filter((cell) => cell.level === level)
			const close = at('close')
			shadows.pack(close.map(({ all }) => all))
			for (const [kind, bodies] of closeUps)
				bodies.pack(close.flatMap(({ kinds }) => kinds.get(kind) ?? []))
			for (const level of ['far', 'speck', 'canoe'] as const)
				distant[level].pack(at(level).map(({ all }) => all))
		},
		dispose() {
			for (const child of root.children) (child as Mesh).geometry.dispose()
			for (const material of materials) material.dispose()
			shade.dispose()
		},
	}
}

/** Most warriors drawn at once, on foot and afloat. */
const TROOPS = 2400
const WAR_CANOES = 400
export type Trooper = {
	x: number
	y: number
	z: number
	/** Radians counter-clockwise from the x axis. */
	facing: number
	marching: boolean
	cloth: Color
	trim: Color
}
type Placed = Trooper & {
	/** Metres they have gone, which their steps follow. */
	gone: number
	pose: number
	/** Share of an adult's height. */
	size: number
	kind: number
	seed: number
}
type Shape = readonly (readonly [string, BufferAttribute])[]

/** People that stand wherever each frame puts them. */
function createPlaced(crowding: Crowding) {
	const root = new Group()
	const materials = [crowdMaterial(crowding), shadowMaterial(crowding)] as const
	const shade = new PlaneGeometry(1, 1)
	const shadow = [
		['position', shade.attributes['position'] as BufferAttribute],
	] as const
	const flock = (
		size: number,
		figure: Shape,
		material: (typeof materials)[number],
	) => {
		const geometry = new InstancedBufferGeometry()
		for (const [name, attribute] of figure)
			geometry.setAttribute(name, attribute)
		const buffer = new InstancedInterleavedBuffer(
			new Float32Array(size * STRIDE),
			STRIDE,
		).setUsage(DynamicDrawUsage)
		let offset = 0
		for (const [name, width] of FIELDS) {
			geometry.setAttribute(
				name,
				new InterleavedBufferAttribute(buffer, width, offset),
			)
			offset += width
		}
		const mesh = new Mesh(geometry, material)
		mesh.frustumCulled = false
		mesh.matrixAutoUpdate = false
		root.add(mesh)
		let count = 0
		return {
			mesh,
			add(who: Placed) {
				if (count === size) return
				const { x, y, z, facing, marching, gone, pose, kind, seed } = who
				const { array } = buffer
				const at = count++ * STRIDE
				array[at] = x
				array[at + 1] = z
				array[at + 2] = x + Math.cos(facing)
				array[at + 3] = z - Math.sin(facing)
				array[at + 4] = marching ? 1.2 : 0
				array[at + 5] = gone
				array[at + 6] = kind
				array[at + 7] = seed
				array[at + 8] = y
				array[at + 9] = y
				array[at + 10] = 1 + pose + Math.min(0.95, 1 - who.size)
				who.cloth.toArray(array, at + 11)
				who.trim.toArray(array, at + 14)
			},
			finish() {
				buffer.clearUpdateRanges()
				buffer.addUpdateRange(0, count * STRIDE)
				buffer.needsUpdate = true
				geometry.instanceCount = count
				mesh.visible = count > 0
				count = 0
			},
		}
	}
	return {
		root,
		/** Draws those near in full, with their shadow, and the rest roughly. */
		corps(size: number, near: Shape, far: Shape) {
			const shadows = flock(size, shadow, materials[1])
			shadows.mesh.geometry.setIndex(shade.index)
			const bodies = flock(size, near, materials[0])
			bodies.mesh.receiveShadow = true
			const distant = flock(size, far, materials[0])
			return {
				add(who: Placed, camera: Camera, close: number) {
					const { x, y, z } = camera.position
					if (Math.hypot(who.x - x, who.y - y, who.z - z) > close)
						distant.add(who)
					else {
						bodies.add(who)
						shadows.add(who)
					}
				},
				finish() {
					for (const each of [shadows, bodies, distant]) each.finish()
				},
			}
		},
		dispose() {
			for (const child of root.children) (child as Mesh).geometry.dispose()
			for (const material of materials) material.dispose()
			shade.dispose()
		},
	}
}

export function createTroops(crowding: Crowding) {
	const placed = createPlaced(crowding)
	const foot = placed.corps(
		TROOPS,
		PERSON.attributes(warrior),
		PERSON_FAR.attributes(warrior),
	)
	const afloat = placed.corps(
		WAR_CANOES,
		CANOE.attributes(ferry),
		CANOE_FAR.attributes(ferry),
	)
	return {
		root: placed.root,
		update(men: Trooper[], canoes: Trooper[], camera: Camera) {
			for (const [troops, group, kind] of [
				[men, foot, warrior],
				[canoes, afloat, ferry],
			] as const) {
				for (const [i, trooper] of troops.entries())
					group.add(
						{
							...trooper,
							kind,
							gone: crowding.time.value * 1.7,
							pose: 0,
							size: 1,
							seed: (i * 0.618) % 1,
						},
						camera,
						CLOSE * 2,
					)
				group.finish()
			}
		},
		dispose: () => {
			placed.dispose()
		},
	}
}

const CARRIED = jar | staff | stick | elder | metate | loom | seller

/** The citizens whose lives are followed one by one. */
export function createPeople(crowding: Crowding) {
	const placed = createPlaced(crowding)
	const classes = new Map(
		[commoner, woman, porter, noble, priest, warrior].map((kind) => [
			kind,
			placed.corps(
				1000,
				PERSON.attributes(kind | CARRIED),
				PERSON_FAR.attributes(kind | seller),
			),
		]),
	)
	const looks = new WeakMap<Citizen, { cloth: Color; trim: Color }>()
	const lookOf = (citizen: Citizen, seed: number) => {
		let look = looks.get(citizen)
		if (!look) {
			const pick = (list: string[], turn: number) =>
				new Color(list[Math.floor(((seed * turn) % 1) * list.length)])
			const { woman: female, noble: high, trade } = citizen
			const { fine, blouse, plain, skirt } = DYES
			look = {
				cloth:
					trade === 'priest'
						? new Color(DYES.priest[0])
						: pick(high ? fine : female ? blouse : plain, 97),
				trim: pick(female ? skirt : fine, 53),
			}
			looks.set(citizen, look)
		}
		return look
	}
	const kindOf = ({ woman: female, noble: high, trade }: Citizen) => {
		if (female) return woman
		if (trade === 'priest') return priest
		if (high) return noble
		if (trade === 'watchman') return warrior
		return commoner
	}
	return {
		root: placed.root,
		update(people: Iterable<Person>, camera: Camera) {
			for (const person of people) {
				const { citizen, leg, x, y, z, facing, walking, gone } = person
				const { age, trade } = citizen
				const seed = (person.seed * 0.618) % 1
				const laden = trade === 'porter' && leg.task === 'work' && walking
				const kind = laden ? porter : kindOf(citizen)
				classes.get(kind)!.add(
					{
						x,
						y,
						z,
						facing,
						marching: walking,
						gone,
						pose: person.pose,
						size: age >= 16 ? 1 : 0.42 + (age / 16) * 0.55,
						kind: kind | person.prop,
						seed,
						...lookOf(citizen, seed),
					},
					camera,
					CLOSE,
				)
			}
			for (const each of classes.values()) each.finish()
		},
		dispose: () => {
			placed.dispose()
		},
	}
}
