/* oxlint-disable no-bitwise -- figure kinds are bit flags, shared with the shader */
import {
	BoxGeometry,
	BufferAttribute,
	Color,
	CylinderGeometry,
	DoubleSide,
	DynamicDrawUsage,
	Group,
	InstancedBufferAttribute,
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

import { breathe } from '@/lib/tenochtitlan/breathe'
import { random } from '@/lib/tenochtitlan/city'
import { KIND, SPAN } from '@/lib/tenochtitlan/crowd'
import type { Walker } from '@/lib/tenochtitlan/crowd'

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
} = KIND
const MEN = commoner | noble | porter | priest | warrior
const PEOPLE = MEN | woman
const CANOES = cargo | ferry

/** How a part takes its colour: as given, or from the person wearing it. */
const PAINTED = 0
const CLOTH = 1
const TRIM = 2
const FLESH = 3
type Dye = typeof PAINTED | typeof CLOTH | typeof TRIM | typeof FLESH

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

/** Looking along +x, 1.6 m tall. */
const PERSON = new Figure((f) => {
	f.add(
		PEOPLE,
		ball(0.105, 0.01, 1.5, 0).scale(1, 1.12, 0.9).translate(0, -0.18, 0),
		FLESH,
		SKIN,
	)
	f.add(PEOPLE, tube(0.05, 0.05, 1.3, 1.42, 0, 0, 6), FLESH, SKIN)
	f.add(PEOPLE, ball(0.115, -0.025, 1.53, 0).scale(1, 1.02, 1), PAINTED, HAIR)
	// Married women wound their hair into two horns over the brow.
	for (const side of [-1, 1])
		f.add(woman, ball(0.045, 0.04, 1.65, side * 0.06, 5), PAINTED, HAIR)
	// Priests let it grow, matted, down the back.
	f.add(priest, block(0.06, 0.5, 0.2, -0.12, 1.05, 0), PAINTED, HAIR)
	f.add(
		noble | warrior,
		tube(0.03, 0.05, 1.62, 1.76, -0.03, 0, 6),
		PAINTED,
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
		f.add(PEOPLE, tube(0.045, 0.075, 0.06, 0.84, 0, z, 6), FLESH, SKIN, side)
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

/** Where a walker is, from the clock: no work on the CPU, however many. */
const WALK = /* glsl */ `
	attribute vec4 way;
	attribute vec4 gait;
	attribute vec3 rise;
	uniform float uTime;
	vec2 headingOf(out vec3 spot, out float gone) {
		vec2 along = way.zw - way.xy;
		float span = max(length(along), 0.001);
		// Below zero they march where they stand, for a squad others move.
		if (gait.x < 0.0) {
			gone = uTime * -gait.x;
			spot = vec3(way.x, rise.x, way.y);
			return along / span;
		}
		gone = mod(uTime * gait.x + gait.y * span * 2.0, span * 2.0);
		float there = step(gone, span);
		float t = (there > 0.5 ? gone : span * 2.0 - gone) / span;
		spot = vec3(mix(way.x, way.z, t), mix(rise.x, rise.y, t), mix(way.y, way.w, t));
		return along / span * (there * 2.0 - 1.0);
	}`

function crowdMaterial(time: { value: number }) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.92,
		side: DoubleSide,
	})
	material.onBeforeCompile = (shader) => {
		shader.uniforms['uTime'] = time
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				attribute vec3 part;
				attribute vec3 cloth;
				attribute vec3 trim;
				${WALK}`,
			)
			.replace(
				'#include <beginnormal_vertex>',
				`vec3 spot;
				float gone;
				vec2 ahead = headingOf(spot, gone);
				bool worn = (int(part.x + 0.5) & kind) != 0;
				bool afloat = kind >= ${cargo};
				float moving = step(0.01, abs(gait.x));
				float stride = sin(gone * 4.6) * moving;
				float swing = 0.0;
				float hinge = 0.0;
				if (abs(part.y) == 1.0) { swing = stride * part.y * 0.5; hinge = 0.84; }
				if (abs(part.y) == 2.0) { swing = stride * part.y * 0.2 + 0.12; hinge = 1.3; }
				float sway = afloat ? sin(uTime * 0.9 + gait.w * 40.0) * 0.03
					: sin(uTime * 0.7 + gait.w * 40.0) * 0.02 * (1.0 - moving);
				float cs = cos(swing), sn = sin(swing);
				vec3 objectNormal = vec3(normal.x * cs - normal.y * sn, normal.x * sn + normal.y * cs, normal.z);
				objectNormal.xz = vec2(
					objectNormal.x * ahead.x - objectNormal.z * ahead.y,
					objectNormal.x * ahead.y + objectNormal.z * ahead.x);`,
			)
			.replace(
				'#include <begin_vertex>',
				`vec3 transformed = position;
				float drop = transformed.y - hinge;
				if (swing != 0.0) transformed.xy = vec2(
					transformed.x * cs - drop * sn, hinge + transformed.x * sn + drop * cs);
				if ((kind & ${seller}) != 0 && int(part.x + 0.5) != ${seller})
					transformed.y = transformed.y < 0.9 ? transformed.y * 0.4 : transformed.y - 0.54;
				if ((kind & ${porter}) != 0) transformed.x += max(0.0, transformed.y - 0.8) * 0.22;
				if (!afloat) {
					transformed *= 0.93 + gait.w * 0.12;
					transformed.y += abs(stride) * 0.025;
				}
				transformed.z += transformed.y * sway;
				if (!worn) transformed = vec3(0.0);
				transformed.xz = vec2(
					transformed.x * ahead.x - transformed.z * ahead.y,
					transformed.x * ahead.y + transformed.z * ahead.x);
				transformed += spot;`,
			)
			.replace(
				'#include <color_vertex>',
				`#include <color_vertex>
				int kind = int(gait.z + 0.5);
				if (part.z == 1.0) vColor.rgb = cloth;
				if (part.z == 2.0) vColor.rgb = trim;
				if (part.z == 3.0) vColor.rgb *= (kind & ${priest}) != 0 ? 0.22 : 0.75 + fract(gait.w * 7.0) * 0.45;`,
			)
	}
	return material
}

function shadowMaterial(time: { value: number }, sun: { value: Vector3 }) {
	return new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -4,
		polygonOffsetUnits: -4,
		uniforms: { uTime: time, uSun: sun },
		vertexShader: /* glsl */ `
			${WALK}
			uniform vec3 uSun;
			varying vec2 vAt;
			varying float vFade;
			void main() {
				vec3 spot;
				float gone;
				headingOf(spot, gone);
				bool afloat = gait.z >= ${cargo.toFixed(1)};
				float tall = int(gait.z) >= ${seller} && !afloat ? 1.0 : 1.55;
				vec2 away = -normalize(uSun.xz);
				float reach = min(tall * length(uSun.xz) / max(uSun.y, 0.05), 7.0);
				vAt = position.xy * 2.0;
				vFade = afloat ? 0.0 : smoothstep(0.02, 0.15, uSun.y);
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

export async function createCrowd(
	walkers: Walker[],
	time: { value: number },
	sun: { value: Vector3 },
) {
	const rand = random(77)
	const pick = (list: string[]) =>
		new Color(list[Math.floor(rand() * list.length)])
	const root = new Group()
	const materials = [crowdMaterial(time), shadowMaterial(time, sun)] as const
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
		for (const [i, { from, to, lift, speed, phase, kind }] of list.entries()) {
			const at = i * STRIDE
			data.set([...from, ...to, speed, phase, kind, rand(), ...lift, 0], at)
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

/** Warriors that stand wherever each frame puts them. */
export function createTroops(time: { value: number }, sun: { value: Vector3 }) {
	const root = new Group()
	const materials = [crowdMaterial(time), shadowMaterial(time, sun)] as const
	const shade = new PlaneGeometry(1, 1)
	const corps = (
		size: number,
		kind: number,
		near: readonly (readonly [string, BufferAttribute])[],
		far: readonly (readonly [string, BufferAttribute])[],
	) => {
		const own = Object.entries({ way: 4, gait: 4, rise: 3, cloth: 3, trim: 3 })
		const attributes = Object.fromEntries(
			own.map(([name, width]) => [
				name,
				new InstancedBufferAttribute(new Float32Array(size * width), width),
			]),
		) as Record<
			'way' | 'gait' | 'rise' | 'cloth' | 'trim',
			InstancedBufferAttribute
		>
		const draw = (
			figure: readonly (readonly [string, BufferAttribute])[],
			material: (typeof materials)[number],
		) => {
			const geometry = new InstancedBufferGeometry()
			for (const [name, attribute] of [
				...figure,
				...Object.entries(attributes),
			])
				geometry.setAttribute(name, attribute)
			geometry.instanceCount = 0
			const mesh = new Mesh(geometry, material)
			mesh.frustumCulled = false
			root.add(mesh)
			return mesh
		}
		const shadow = draw(
			[['position', shade.attributes['position'] as BufferAttribute]],
			materials[1],
		)
		const body = draw(near, materials[0])
		const distant = draw(far, materials[0])
		shadow.geometry.setIndex(shade.index)
		return (troops: Trooper[], camera: Camera) => {
			const count = Math.min(size, troops.length)
			let gap = Infinity
			for (let i = 0; i < count; i++) {
				const { x, y, z, facing, marching, cloth, trim } = troops[i]!
				attributes.way.setXYZW(
					i,
					x,
					z,
					x + Math.cos(facing),
					z - Math.sin(facing),
				)
				attributes.gait.setXYZW(
					i,
					marching ? -1.7 : 0,
					0,
					kind,
					(i * 0.618) % 1,
				)
				attributes.rise.setXYZ(i, y, y, 0)
				cloth.toArray(attributes.cloth.array, i * 3)
				trim.toArray(attributes.trim.array, i * 3)
				gap = Math.min(
					gap,
					Math.hypot(
						x - camera.position.x,
						y - camera.position.y,
						z - camera.position.z,
					),
				)
			}
			for (const attribute of Object.values(attributes))
				attribute.needsUpdate = true
			for (const mesh of [shadow, body, distant])
				mesh.geometry.instanceCount = count
			const close = gap < CLOSE * 2
			shadow.visible = count > 0 && close
			body.visible = count > 0 && close
			distant.visible = count > 0 && !close
		}
	}
	const foot = corps(
		TROOPS,
		warrior,
		PERSON.attributes(warrior),
		PERSON_FAR.attributes(warrior),
	)
	const afloat = corps(
		WAR_CANOES,
		ferry,
		CANOE.attributes(ferry),
		CANOE_FAR.attributes(ferry),
	)
	return {
		root,
		update(men: Trooper[], canoes: Trooper[], camera: Camera) {
			foot(men, camera)
			afloat(canoes, camera)
		},
		dispose() {
			for (const child of root.children) (child as Mesh).geometry.dispose()
			for (const material of materials) material.dispose()
			shade.dispose()
		},
	}
}
