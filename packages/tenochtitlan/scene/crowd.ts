/* oxlint-disable no-bitwise -- figure kinds are bit flags, shared with the shader */
import {
	Color,
	CustomBlending,
	DoubleSide,
	DynamicDrawUsage,
	Group,
	InstancedBufferGeometry,
	InstancedInterleavedBuffer,
	InterleavedBufferAttribute,
	LessDepth,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	Sphere,
	SrcColorFactor,
	Vector3,
	Vector4,
	ZeroFactor,
} from 'three'
import type { BufferGeometry, Camera, Frustum } from 'three'

import { breathe } from '../breathe'
import { random } from '../city'
import { KIND } from '../crowd'
import type { Walker } from '../crowd'
import { POSE } from '../life'
import type { Citizen, Figure as Person } from '../life'

import { SMALL } from './device'
import { NOISE } from './materials'
import { DYE, figures, HULL, LIMB, PROPS, WEAR } from './people'
import { AIR, FIRELIGHT } from './weather'

const CELL = 150
/** Metres to which people are drawn in full, as figures, as silhouettes and as specks. */
const REACH = SMALL
	? { near: 20, middle: 50, far: 150, speck: 900, canoe: 2000 }
	: { near: 45, middle: 120, far: 350, speck: 1300, canoe: 3200 }
/** Most drawn at each of the first two. */
const MOST = SMALL ? { near: 36, middle: 180 } : { near: 160, middle: 1300 }
/** Cosine of half the field of view the distances are meant for, over its sine. */
const LENS = 2.605
/** Seconds between choices of who is drawn how finely. */
const REST = 0.3
/** Metres either side of the view within which people are still drawn. */
const MARGIN = 7

const {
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
	child,
	maiden,
	captor,
	armed,
	broom,
	youth,
} = KIND
const CANOES = cargo | ferry
/** Someone in a canoe, `seat` metres ahead of its middle. */
const RIDER = 1 << 22

/** Undyed maguey for commoners; cotton and colour were for lords. */
const DYES = {
	plain: ['#d3c29d', '#bfaa82', '#dccfb1', '#b0976e', '#c9b893', '#a89068'],
	priest: ['#3d352f', '#463c33', '#35302e'],
	fine: ['#f1e8d6', '#a93c2a', '#2f7385', '#d3a23b', '#ead9b8', '#7b3a50'],
	blouse: ['#eee4cf', '#ddcba8', '#f1e8d6', '#cfb688', '#e6d6b6'],
	skirt: ['#97432e', '#3b5672', '#d6c49d', '#6d4530', '#b58339', '#e3d6bb'],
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

/** Added to a pose: gives way to citizens, and placed by whoever moves them. */
const LOCAL = 32
const PLACED = 64

/** Where a walker is, from the clock: no work on the CPU, however many. */
const WALK = /* glsl */ `
	attribute vec4 way;
	attribute vec4 gait;
	attribute vec4 rise;
	attribute vec4 cloth;
	attribute vec4 trim;
	uniform float uTime;
	uniform float uAwake;
	uniform vec3 uBubble;
	struct Walk { vec3 spot; vec2 ahead; float gone; float go; bool shown; };
	Walk walkOf() {
		Walk walk;
		vec2 along = way.zw - way.xy;
		float span = max(length(along), 0.001);
		along /= span;
		int mode = int(rise.z + 0.5);
		walk.ahead = along;
		walk.spot = vec3(way.x, rise.x, way.y);
		walk.shown = true;
		walk.gone = gait.y;
		walk.go = gait.x;
		if (mode < ${PLACED}) {
			walk.gone = 0.0;
			walk.go = 0.0;
			if (gait.x > 0.0) {
				// They linger at each end and turn round slowly before going back.
				float seed = fract(gait.w * 23.0);
				float leg = span + gait.x * (2.0 + seed * 9.0);
				float at = mod(uTime * gait.x + gait.y * leg * 2.0, leg * 2.0);
				float back = step(leg, at);
				at -= back * leg;
				walk.gone = min(at, span);
				walk.go = smoothstep(0.0, 0.45, min(at, span - at));
				float t = mix(walk.gone, span - walk.gone, back) / span;
				float spin = (int(gait.z + 0.5) & ${CANOES | RIDER}) != 0 ? leg - span : 1.1 * gait.x;
				float turn = 3.14159 * (back + smoothstep(leg - spin, leg, at));
				float drift = sin(t * span * 0.16 + seed * 40.0) * 0.35
					* clamp(min(t, 1.0 - t) * span / 4.0, 0.0, 1.0);
				walk.ahead = vec2(along.x * cos(turn) - along.y * sin(turn), along.x * sin(turn) + along.y * cos(turn));
				walk.spot = vec3(mix(way.x, way.z, t), mix(rise.x, rise.y, t), mix(way.y, way.w, t));
				walk.spot.xz += vec2(-along.y, along.x) * drift;
			}
			walk.shown = fract(gait.w * 31.0) < uAwake
				&& ((mode & ${LOCAL}) == 0 || distance(walk.spot.xz, uBubble.xy) > uBubble.z);
		}
		walk.spot.xz += walk.ahead * trim.w;
		return walk;
	}`

/** The same place for the CPU, which only needs to know how far away it is. */
const spot = { x: 0, y: 0, z: 0 }
function locate(data: Float32Array, at: number, seconds: number) {
	const [x0, z0, x1, z1] = [
		data[at]!,
		data[at + 1]!,
		data[at + 2]!,
		data[at + 3]!,
	]
	const speed = data[at + 4]!
	let t = 0
	if (speed > 0) {
		const span = Math.max(Math.hypot(x1 - x0, z1 - z0), 0.001)
		const leg = span + speed * (2 + ((data[at + 7]! * 23) % 1) * 9)
		const gone = (seconds * speed + data[at + 5]! * leg * 2) % (leg * 2)
		t =
			gone < leg
				? Math.min(1, gone / span)
				: 1 - Math.min(1, (gone - leg) / span)
	}
	spot.x = x0 + (x1 - x0) * t
	spot.y = data[at + 8]! + (data[at + 9]! - data[at + 8]!) * t
	spot.z = z0 + (z1 - z0) * t
}

/**
 * The skeleton. Each vertex turns by its weight times the angle of each joint
 * above it, so elbows bend in an arc; feet and hands are put where they belong
 * and the joints between follow.
 */
const HIP = 0.845
const POSTURE = /* glsl */ `
	attribute vec3 part;
	attribute vec4 bend;
	struct Posture {
		float hip, lean, twist, size, stroke, phase, go;
		bool low, female, cloaked;
	};
	mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
	void turnBy(inout vec3 p, inout vec3 n, vec2 at, float angle) {
		mat2 turn = spin(angle);
		p.xy = turn * (p.xy - at) + at;
		n.xy = turn * n.xy;
	}
	/** Angles at the root and the middle of two bones reaching \`to\`; fold 1 is a knee, -1 an elbow. */
	vec2 bones(vec2 to, float a, float b, float fold) {
		float l = clamp(length(to), abs(a - b) + 0.04, (a + b) * 0.9995);
		float open = acos(clamp((a * a + l * l - b * b) / (2.0 * a * l), -1.0, 1.0));
		float inner = acos(clamp((a * a + b * b - l * l) / (2.0 * a * b), -1.0, 1.0));
		return vec2(atan(to.x, -to.y) + fold * open, -fold * (3.14159 - inner));
	}
	/** Ankle x, y and toe-down pitch; the planted foot does not slide. */
	vec3 footAt(float p, float cycle) {
		float travel = 0.6 * cycle, front = 0.44 * travel, x, y = 0.0, pitch;
		if (p < 0.6) {
			x = front - p * cycle;
			pitch = mix(-0.25, 0.0, smoothstep(0.0, 0.08, p)) + 0.6 * smoothstep(0.36, 0.6, p);
		} else {
			float t = (p - 0.6) / 0.4, s = sin(3.14159 * t);
			x = mix(front - travel, front, t * t * (3.0 - 2.0 * t));
			y = 0.06 * s * s;
			pitch = mix(0.6, -0.25, smoothstep(0.1, 0.95, t));
		}
		float roll = pitch > 0.0 ? 0.13 : -0.05;
		return vec3(x + roll * (1.0 - cos(pitch)) + 0.065 * sin(pitch),
			y + roll * sin(pitch) + 0.065 * cos(pitch), pitch);
	}
	/** How far forward a leg is, \`deep\` metres below the hip. */
	float legAt(vec2 leg, float deep) {
		return sin(leg.x) * min(deep, 0.39) + sin(leg.x + leg.y) * max(deep - 0.39, 0.0);
	}
	const vec3 SHOULDER = vec3(-0.01, 1.28, 0.172);
	const float UPPER = 0.23, LOWER = 0.325;
	/** From the chest at rest to where the pose carries it, and back. */
	vec3 chest(vec3 p, Posture it) {
		p.xz = spin(it.twist) * p.xz;
		p.xy = spin(-it.lean) * (p.xy - vec2(0.0, ${HIP})) + vec2(0.0, it.hip);
		return p;
	}
	vec3 unchest(vec3 p, Posture it) {
		p.xy = spin(it.lean) * (p.xy - vec2(0.0, it.hip)) + vec2(0.0, ${HIP});
		p.xz = spin(-it.twist) * p.xz;
		return p;
	}
	/** What an arm does to put its hand somewhere in the chest's frame: x, y, turn inward. */
	vec3 reachTo(vec3 hand, float side) {
		vec3 d = hand - vec3(SHOULDER.xy, SHOULDER.z * side);
		return vec3(length(d.xz), d.y, atan(-side * d.z, d.x));
	}
	vec3 handOf(vec3 goal, float side) {
		vec2 far = goal.xy * min(1.0, (UPPER + LOWER) * 0.9995 / length(goal.xy));
		return vec3(SHOULDER.xy, SHOULDER.z * side) + vec3(far.x * cos(goal.z), far.y, -side * far.x * sin(goal.z));
	}
	/** Moves a vertex and its normal from rest into the pose. */
	Posture strike(inout vec3 body, inout vec3 n, Walk walk) {
		Posture it;
		int kind = int(gait.z + 0.5), wears = int(rise.w + 0.5), pose = int(rise.z + 0.5) & 31;
		float limb = abs(part.y), side = sign(part.y), look = fract(gait.w * 97.0 + trim.w * 0.37);
		bool rides = (kind & ${RIDER}) != 0;
		bool low = (pose & ${POSE.kneel}) != 0, works = (pose & ${POSE.work}) != 0, bends = (pose & ${POSE.bend}) != 0;
		bool prays = (pose & ${POSE.pray}) != 0, talks = (pose & ${POSE.talk}) != 0;
		bool grinds = low && works && bends;
		bool poles = (wears & ${WEAR.pole}) != 0, paddles = (wears & ${WEAR.paddle}) != 0;
		bool laden = (wears & ${WEAR.load | WEAR.jar}) != 0 && !low;
		bool old = (kind & ${elder}) != 0, armed = (wears & ${WEAR.arms}) != 0;
		it.female = (wears & ${WEAR.woman}) != 0;
		it.cloaked = (wears & ${WEAR.cape | WEAR.mantle}) != 0;
		it.low = low;
		it.size = cloth.w * (it.female ? 0.92 : 1.0) * (old ? 0.97 : 1.0) * (0.95 + fract(look * 13.0) * 0.1);
		float beat = uTime * 2.4 + gait.w * 40.0 + trim.w * 2.0;
		float sway = sin(uTime * 0.6 + look * 40.0);
		float moves = rides ? 0.0 : walk.go;
		it.go = moves;
		it.stroke = sin(beat * 1.6);
		float row = beat * 0.62, rows = rides ? walk.go : 0.0;
		float cycle = clamp(0.55 + 0.5 * (int(rise.z + 0.5) < ${PLACED} ? gait.x : 1.15), 0.75, 1.12)
			* (old ? 0.8 : 1.0) * (it.female ? 0.92 : 1.0);
		it.phase = fract(walk.gone / (cycle * it.size) + gait.w * 7.0);
		it.hip = grinds ? 0.4 : low ? (it.female ? 0.2 : 0.24)
			: mix(poles ? 0.8 : 0.836, 0.815 - 0.0145 * cycle * cos(12.566 * (it.phase - 0.06)), moves);
		it.lean = 0.04 * moves + 0.012 * sway + (old ? 0.16 : 0.0) + (laden ? 0.26 : 0.0)
			+ (low && !it.female ? 0.22 : 0.0)
			+ (poles || paddles ? 0.12 + 0.12 * sin(row) * rows : 0.0)
			+ (grinds ? 0.62 + 0.1 * it.stroke : bends ? 0.36 + 0.08 * it.stroke : 0.0);
		it.twist = 0.11 * cos(6.283 * it.phase) * moves + (bends && works && !low ? 0.2 * it.stroke : 0.0)
			+ 0.05 * (look - 0.5) * (1.0 - moves);
		if (limb == ${LIMB.still}.0) return it;

		if (limb == ${LIMB.trunk}.0 && bend.x > 0.0) {
			// Children have large heads for their height.
			vec3 neck = vec3(-0.01, 1.385, 0.0);
			body = mix(body, neck + (body - neck) * (1.0 + 0.95 * max(0.0, 0.95 - cloth.w)), bend.x);
			float nod = it.lean * (grinds ? -0.1 : laden ? 0.35 : 0.75) + 0.05 * sin(uTime * 0.43 + look * 30.0)
				+ (talks ? 0.06 * sin(beat * 0.9) : 0.0) + (prays ? 0.12 : 0.0);
			float glance = sin(uTime * 0.31 + look * 60.0);
			glance = (abs(glance) > 0.3 ? glance : 0.0) * (laden || works ? 0.12 : 0.42) * bend.x - it.twist * bend.x;
			turnBy(body, n, vec2(-0.015, 1.37), nod * bend.x);
			body.xz = spin(glance) * body.xz;
			n.xz = spin(glance) * n.xz;
		} else if (limb < 3.0) {
			// Stout or slight, never in the face.
			body += n * mix(-0.004, 0.009, look) * (limb == 2.0 ? 0.5 : 1.0) * (1.0 - bend.y);
		}

		vec3 rest = vec3(0.0, 0.065, 0.0);
		vec3 restR = rest + vec3(0.05 * look, 0.0, 0.0), restL = rest - vec3(0.05 * look, 0.0, 0.0);
		if (grinds) restR = restL = vec3(-0.25, 0.06, 1.35);
		else if (low) restR = restL = it.female || paddles ? vec3(-0.05, 0.05, 2.2) : vec3(0.17, 0.065, 0.0);
		else if (poles) { restR.x = -0.13; restL.x = 0.17; }
		else if (works) { restR.x = -0.1; restL.x = 0.13; }
		vec3 footR = mix(restR, footAt(it.phase, cycle), moves);
		vec3 footL = mix(restL, footAt(fract(it.phase + 0.5), cycle), moves);
		vec2 legR = bones(footR.xy - vec2(0.0, it.hip), 0.39, 0.39, 1.0);
		vec2 legL = bones(footL.xy - vec2(0.0, it.hip), 0.39, 0.39, 1.0);

		if (limb == ${LIMB.leg}.0) {
			vec2 leg = side > 0.0 ? legR : legL;
			float pitch = side > 0.0 ? footR.z : footL.z;
			turnBy(body, n, vec2(0.0, 0.065), (-pitch - leg.x - leg.y) * bend.y);
			turnBy(body, n, vec2(0.0, 0.455), leg.y * bend.x);
			turnBy(body, n, vec2(0.0, ${HIP}), leg.x);
			// Squatting knees part, and toes point a little outward.
			mat2 splay = spin(side * (low && !it.female ? 0.32 : 0.09) * (1.0 - moves * 0.5));
			body.xz = splay * (body.xz - vec2(0.0, 0.08 * side)) + vec2(0.0, 0.08 * side);
			n.xz = splay * n.xz;
			body.y += it.hip - ${HIP};
			body.y = max(body.y, 0.004);
			return it;
		}

		float shafted = 0.0;
		vec3 tip = vec3(0.0), top = vec3(0.0, 1.0, 0.0);
		vec3 goalR = vec3(0.015, -0.572, 0.0), goalL = goalR;
		if (limb == ${LIMB.arm}.0 || limb == ${LIMB.shaft}.0 || limb == ${LIMB.staff}.0) {
			float own = 6.283 * it.phase;
			goalR = mix(goalR, vec3(0.03 - 0.2 * cos(own), -0.535 - 0.02 * cos(own), 0.1), moves);
			goalL = mix(goalL, vec3(0.03 + 0.2 * cos(own) * (it.cloaked ? 0.25 : 1.0), -0.535 + 0.02 * cos(own), 0.1), moves);
			if (it.cloaked && !works) goalL = vec3(0.1 + 0.03 * cos(own) * moves, -0.5, 0.5);
			else if (look > 0.62 && moves < 0.5) goalL = reachTo(vec3(0.15, 0.99, -0.07), -1.0);
			if (poles || paddles || (bends && works && !low)) {
				shafted = 1.0;
				if (poles) {
					tip = vec3(-0.35 - 0.45 * sin(row) * rows, -0.75 + 0.3 * max(0.0, cos(row)) * rows, 0.72);
					top = chest(vec3(0.3 + 0.06 * sin(row) * rows, 1.4 + 0.08 * cos(row) * rows, 0.2), it);
				} else if (paddles) {
					tip = vec3(0.34 + 0.42 * cos(row) * rows, -0.3 + 0.22 * max(0.0, sin(row)) * rows, 0.62);
					top = chest(vec3(0.3 + 0.1 * cos(row) * rows, 1.3, 0.12), it);
				} else if ((wears & ${WEAR.broom}) != 0) {
					tip = vec3(0.62 + 0.1 * cos(beat * 1.6), 0.0, 0.05 + 0.3 * it.stroke);
					top = chest(vec3(0.26, 1.16, 0.02), it);
				} else {
					float lift = 0.22 * max(0.0, it.stroke);
					tip = vec3(0.52, lift - 0.03, 0.06);
					top = chest(vec3(0.3, 1.15, 0.08), it) + vec3(0.0, lift * 0.5, 0.0);
				}
				vec3 down = normalize(tip - top);
				goalR = reachTo(unchest(top, it), 1.0);
				goalL = reachTo(unchest(top + down * (poles ? 0.42 : 0.4), it), -1.0);
			} else if (prays) {
				goalR = reachTo(vec3(0.33, 1.4 + 0.02 * sin(beat * 0.5), 0.17), 1.0);
				if (!it.cloaked) goalL = reachTo(vec3(0.33, 1.4 + 0.02 * sin(beat * 0.5), -0.17), -1.0);
			} else if (grinds) {
				vec3 stone = vec3(0.5 + 0.09 * it.stroke, 0.285 - 0.01 * it.stroke, 0.1);
				goalR = reachTo(unchest(stone, it), 1.0);
				goalL = reachTo(unchest(stone * vec3(1.0, 1.0, -1.0), it), -1.0);
			} else if (works) {
				goalR = reachTo(vec3(0.36, 1.08 + 0.05 * it.stroke, 0.1), 1.0);
				goalL = reachTo(vec3(0.34, 1.06 - 0.03 * it.stroke, -0.1), -1.0);
			} else if (bends) {
				goalR = reachTo(vec3(0.34, 0.92, 0.09), 1.0);
				goalL = reachTo(vec3(0.34, 0.92, -0.09), -1.0);
			} else if (low) {
				float knee = it.female ? 0.25 : 0.43;
				goalR = reachTo(unchest(vec3(it.female ? 0.2 : 0.36, knee, 0.09), it), 1.0);
				goalL = reachTo(unchest(vec3(it.female ? 0.22 : 0.36, knee, -0.07), it), -1.0);
			}
			if (talks) goalR = mix(goalR, reachTo(vec3(0.33 + 0.03 * sin(beat * 1.9), 1.2 + 0.07 * sin(beat * 1.3), 0.14), 1.0),
				smoothstep(-0.3, 0.3, sin(beat * 0.45)));
			if (laden) goalR = reachTo(vec3(0.075, 1.5, 0.145), 1.0);
			else if ((wears & ${WEAR.staff}) != 0 && !shafted_(shafted)) goalR = reachTo(vec3(0.3, 1.12, 0.21), 1.0);
			else if (armed) {
				goalR = reachTo(vec3(0.2, 1.06, 0.26), 1.0);
				goalL = reachTo(vec3(0.24, 1.1, -0.06), -1.0);
			}
		}

		if (limb == ${LIMB.arm}.0) {
			vec3 goal = side > 0.0 ? goalR : goalL;
			vec2 arm = bones(goal.xy, UPPER, LOWER, -1.0);
			vec3 root = vec3(SHOULDER.xy, SHOULDER.z * side);
			float bent = smoothstep(0.35, 1.0, -arm.y + 1.0 - 0.65);
			bool grips = grinds || shafted > 0.0 || armed || (side > 0.0 && (laden || (wears & ${WEAR.staff}) != 0));
			// Fingers close towards the palm.
			float curl = side * (grips ? 1.7 : talks || prays ? 0.15 : 0.45) * bend.y;
			vec2 knuckle = vec2(0.72, 0.194 * side);
			body.yz = spin(curl) * (body.yz - knuckle) + knuckle;
			n.yz = spin(curl) * n.yz;
			turnBy(body, n, vec2(SHOULDER.x, 1.05), arm.y * bend.x);
			turnBy(body, n, SHOULDER.xy, arm.x);
			// Elbows hang a little away from the ribs.
			vec3 axis = vec3(normalize(goal.xy), 0.0);
			float wing = -side * (armed ? 0.5 : grinds ? 0.3 : it.cloaked && side < 0.0 ? 0.05 : 0.28);
			vec3 from = body - root;
			body = root + from * cos(wing) + cross(axis, from) * sin(wing) + axis * dot(axis, from) * (1.0 - cos(wing));
			n = n * cos(wing) + cross(axis, n) * sin(wing) + axis * dot(axis, n) * (1.0 - cos(wing));
			mat2 yaw = spin(-side * goal.z);
			body.xz = yaw * (body.xz - root.xz) + root.xz;
			n.xz = yaw * n.xz;
		} else if (limb == ${LIMB.shaft}.0) {
			vec3 up = normalize(top - tip), across = normalize(cross(up, vec3(0.0, 0.0, 1.0))), third = cross(across, up);
			body = tip + across * body.x + up * body.y + third * body.z;
			n = across * n.x + up * n.y + third * n.z;
			return it;
		} else if (limb == ${LIMB.staff}.0) {
			vec3 hand = chest(handOf(goalR, 1.0), it);
			body.xz += hand.xz;
			return it;
		} else if (limb == ${LIMB.mano}.0) {
			body.x += 0.09 * it.stroke;
			body.y -= 0.01 * it.stroke;
			return it;
		} else if (limb == ${LIMB.skirt}.0 || limb == ${LIMB.cloak}.0) {
			float deep = max(${HIP} - body.y, 0.0);
			vec2 round2 = normalize(body.xz / vec2(0.15, 0.19) + 1e-4);
			if (low && (it.female || limb == ${LIMB.skirt}.0) ) {
				// Cloth folds over the thighs and spreads on the ground.
				float t = min(deep / (it.female ? 0.64 : 0.4), 1.0);
				vec2 wide = grinds ? vec2(0.26, 0.4) : it.female ? vec2(0.43, 0.26) : vec2(0.2, 0.16);
				float spread = smoothstep(0.0, 0.75, t) * (it.female || (wears & ${WEAR.tunic}) != 0 ? 1.0 : 0.0);
				body.xz = mix(body.xz, vec2(round2.x * (round2.x > 0.0 ? wide.x : wide.y), round2.y * 0.22), spread);
				body.y = ${HIP} - it.hip * (deep > 0.0 ? mix(t, t * t, 0.7) : 0.0) + max(body.y - ${HIP}, 0.0);
				n = normalize(mix(n, vec3(n.x * 0.6, 1.0, n.z * 0.6), 0.6 * spread * (1.0 - t * 0.6)));
			} else if (low) {
				// A squatting man's cloak falls from his shoulders over his knees.
				float u = clamp((1.27 - body.y) / (1.27 - ((wears & ${WEAR.mantle}) != 0 ? 0.21 : 0.5)), 0.0, 1.0);
				float bow = sin(it.lean) * 0.43;
				vec2 fore = u < 0.5 ? mix(vec2(0.14 + bow, it.hip + 0.4), vec2(0.45, 0.47), u * 2.0)
					: mix(vec2(0.45, 0.47), vec2(0.5, 0.03), u * 2.0 - 1.0);
				vec2 rear = mix(vec2(0.16 - bow, it.hip + 0.4), vec2(0.21, 0.02), u);
				float c = round2.x, front = smoothstep(-0.2, 0.55, c);
				vec3 seat = vec3(c > 0.0 ? c * fore.x : c * rear.x, mix(rear.y, fore.y, front), round2.y * mix(0.2, 0.27, u));
				float k = smoothstep(0.0, 0.12, u);
				vec3 upper = chest(body, it);
				body = mix(upper, seat, k);
				n = normalize(mix(n, vec3(n.x, 0.55, n.z), 0.5 * k * front));
				return it;
			} else {
				float r = legAt(legR, deep), l = legAt(legL, deep);
				float dx = mix(l, r, smoothstep(-0.09, 0.09, body.z));
				float back = min(dx, 0.5 * min(l, r)), fore = max(dx, 0.5 * max(l, r));
				body.x += limb == ${LIMB.skirt}.0 ? mix(back, fore, smoothstep(-0.1, 0.1, position.x))
					: mix(min(back, 0.0) * 0.75, max(fore, 0.0) * 0.6, smoothstep(-0.1, 0.1, position.x));
				float loose = bend.w * bend.w;
				body.x -= loose * moves * (0.03 + 0.02 * sin(12.566 * it.phase - position.y * 6.0));
				body.z += loose * 0.014 * sin(uTime * 1.7 + position.y * 5.0 + look * 40.0);
			}
		}
		mat2 turned = spin(it.twist * bend.z);
		body.xz = turned * body.xz;
		n.xz = turned * n.xz;
		turnBy(body, n, vec2(0.0, ${HIP}), -it.lean * bend.z);
		body.y = max(body.y + it.hip - ${HIP}, 0.004);
		return it;
	}
	/** Where a vertex ends up, from the person's own axes to the world. */
	vec3 onWay(vec3 body, inout vec3 n, Walk walk, float size) {
		body *= size;
		int kind = int(gait.z + 0.5);
		if ((kind & ${RIDER | CANOES}) != 0) {
			float roll = sin(uTime * 0.9 + gait.w * 40.0) * 0.035;
			if ((kind & ${RIDER}) != 0) body.y -= 0.055;
			body.z += body.y * roll;
			// High enough that the lake never shows through the floor.
			body.y += 0.12 + sin(uTime * 1.3 + gait.w * 70.0) * 0.012 - body.z * roll;
		}
		n.xz = vec2(n.x * walk.ahead.x - n.z * walk.ahead.y, n.x * walk.ahead.y + n.z * walk.ahead.x);
		return walk.spot + vec3(
			body.x * walk.ahead.x - body.z * walk.ahead.y,
			body.y,
			body.x * walk.ahead.y + body.z * walk.ahead.x);
	}`.replaceAll('!shafted_(shafted)', 'shafted == 0.0')

const watch = ({ time, sun, bubble, awake }: Crowding) => ({
	uTime: time,
	uSun: sun,
	uBubble: bubble,
	uAwake: awake,
})

/** Faces, hair, hems and weave, from where a point lies on the body at rest. */
const PAINTING = /* glsl */ `
	int dye = int(vWho.y + 0.5), worn = int(vWho.x + 0.5);
	float look = vWho.z;
	vec3 p = vRest;
	float away = length(vViewPosition);
	float soft = max(fwidth(p.y) + fwidth(p.z), 0.0004);
	float grey = vWho.w;
	bool female = (worn & ${WEAR.woman}) != 0;
	float rough = 0.95;
	float bump = 0.0;
	vec3 hairs = mix(vec3(0.0105, 0.0065, 0.005), vec3(0.2, 0.19, 0.175), grey);
	if (dye == ${DYE.flesh}) {
		rough = 0.62;
		vec3 skin = diffuseColor.rgb;
		float limb = abs(vLimb);
		if (limb < 0.5 && p.y > 1.385) {
			float z = abs(p.z);
			float front = smoothstep(0.02, 0.05, p.x);
			float fade = 1.0 - smoothstep(0.004, 0.016, soft);
			// Warmer over the cheeks and lips, cooler round the eyes.
			skin *= mix(vec3(1.0), vec3(1.1, 0.92, 0.88), front * exp(-pow(length(vec2(z - 0.045, p.y - 1.462)) / 0.024, 2.0)));
			skin *= 1.0 - 0.3 * front * exp(-pow(length(vec2((z - 0.032) / 0.024, (p.y - 1.493) / 0.013)), 2.0));
			// Eyes: long, with heavy upper lids.
			vec2 e = vec2(z - 0.0325, p.y - 1.4885);
			float up = 0.0062 * sqrt(max(0.0, 1.0 - pow(e.x / 0.0155, 2.0))) + e.x * 0.05;
			float inside = smoothstep(-soft, soft, up - abs(e.y + 0.0005)) * front * step(abs(e.x), 0.0155);
			vec3 eye = mix(vec3(0.3, 0.25, 0.21), vec3(0.018, 0.009, 0.006), smoothstep(0.0076 + soft, 0.0076 - soft, length(e - vec2(0.0, 0.0008))));
			skin = mix(skin, eye, inside);
			rough = mix(rough, 0.18, inside);
			float lid = smoothstep(0.0022 + soft, 0.0006, abs(e.y - up - 0.0006)) * step(abs(e.x), 0.0175);
			skin = mix(skin, skin * 0.16, lid * front);
			float brow = smoothstep(0.0034 + soft, 0.001, abs(p.y - 1.5105 + 14.0 * (z - 0.034) * (z - 0.034)))
				* smoothstep(0.01, 0.017, z) * smoothstep(0.057, 0.045, z);
			skin = mix(skin, hairs * 1.3, brow * front * (female ? 0.6 : 0.85));
			// Lips, the line between them, and nostrils.
			float bow = 1.0 - smoothstep(0.012, 0.026, z);
			float lips = smoothstep(0.0095 + soft, 0.006, abs(p.y - 1.4235) / max(bow, 0.05));
			skin = mix(skin, skin * vec3(0.82, 0.55, 0.54), lips * front * step(z, 0.026));
			skin *= 1.0 - 0.62 * front * smoothstep(0.0016 + soft, 0.0004, abs(p.y - 1.4238 + z * z * 3.0)) * step(z, 0.025);
			skin *= 1.0 - 0.6 * front * smoothstep(0.0036 + soft, 0.0016, length(vec2(z - 0.0085, p.y - 1.4505)));
			// Lines of age.
			skin *= 1.0 - 0.28 * grey * front * fade * smoothstep(0.0025, 0.0005, abs(length(vec2(z - 0.004, p.y - 1.42)) - 0.036)) * step(p.y, 1.455);
			skin *= 1.0 - 0.2 * grey * front * fade * smoothstep(0.3, 0.9, sin(p.y * 900.0)) * smoothstep(1.52, 1.53, p.y);
			// The hairline, over which the hair itself is laid.
			float line = length((p - vec3(0.085, 1.456, 0.0)) / vec3(0.105, female ? 0.105 : 0.098, 0.083)) - 1.0;
			float scalp = smoothstep(-soft * 6.0 - 0.03, soft * 6.0 + 0.03, line) * smoothstep(1.4, 1.43, p.y)
				* (1.0 - smoothstep(0.03, 0.014, length(vec2(p.x + 0.006, p.y - 1.478))) * step(0.06, z));
			skin = mix(skin, (worn & ${WEAR.tuft}) != 0 ? mix(skin, hairs, 0.68) : hairs, scalp);
		} else if (limb > 1.5) {
			// Fingers, and nails too small to draw.
			float gap = smoothstep(0.0026 + soft, 0.0006, abs(fract((p.x + 0.0085) / 0.0165 + 0.5) - 0.5) * 0.0165);
			skin *= 1.0 - 0.5 * gap * smoothstep(0.712, 0.695, p.y);
			skin *= mix(vec3(1.0), vec3(1.05, 0.88, 0.84), smoothstep(0.05, 0.03, abs(p.y - 0.7)) * 0.7);
		} else if (limb > 0.5) {
			float gap = smoothstep(0.0028 + soft, 0.0006, abs(fract((p.z * sign(vLimb) - 0.052) / 0.0165 + 0.5) - 0.5) * 0.0165);
			skin *= 1.0 - 0.5 * gap * smoothstep(0.128, 0.142, p.x) * step(p.y, 0.05);
			// Streets of beaten earth.
			skin *= mix(vec3(0.72, 0.64, 0.56), vec3(1.0), smoothstep(0.0, 0.2, p.y + (noise(p.xz * 40.0) - 0.5) * 0.06));
		}
		skin *= 0.93 + 0.14 * noise(p.xy * 26.0 + p.z * 31.0);
		diffuseColor.rgb = skin;
	} else if (dye == ${DYE.hair}) {
		rough = 0.42;
		float strand = noise(vec2(atan(p.z, p.x + 0.01) * 46.0, p.y * 7.0));
		diffuseColor.rgb = hairs * (0.6 + 0.9 * strand);
		bump = strand * 0.0022;
		if ((worn & ${WEAR.tunic}) != 0) { diffuseColor.rgb *= vec3(1.25, 1.0, 0.85); rough = 0.8; }
	} else {
		float weave = 1.0 - smoothstep(4.0, 16.0, away);
		if (dye == ${DYE.painted}) {
			diffuseColor.rgb *= 0.82 + 0.36 * noise(vec2(p.x + p.z, p.y) * vec2(60.0, 24.0));
			rough = 0.85;
		}
		if (dye == ${DYE.cloth} || dye == ${DYE.trim} || vLoose > 0.0) {
			float round2 = atan(p.z, p.x);
			vec3 other = vTrim;
			bool blouse = female && dye == ${DYE.cloth} && abs(vLimb) == 3.0;
			bool skirt = female && dye == ${DYE.trim};
			if (blouse) {
				// A panel at the breast and a border at the hem, brocaded.
				float zig = abs(fract(round2 * 7.0) - 0.5) * 0.03;
				float hem = smoothstep(0.7 + soft, 0.7 - soft, p.y) * (0.55 + 0.45 * smoothstep(-soft, soft, abs(p.y - 0.668) - zig));
				float panel = step(0.0, p.x) * smoothstep(0.052 + soft, 0.052 - soft, abs(p.z)) * smoothstep(1.2 - soft, 1.2 + soft, p.y)
					* smoothstep(0.25, 0.4, abs(fract(p.y * 32.0) - 0.5) + 0.12);
				float neck = smoothstep(1.352 - soft, 1.352 + soft, p.y);
				if (look > 0.25) diffuseColor.rgb = mix(diffuseColor.rgb, other, clamp(hem * step(0.45, look) + panel + neck, 0.0, 1.0) * 0.9);
			} else if (skirt) {
				float band = abs(fract(p.y / 0.11) - 0.5) * 0.11;
				if (look > 0.4) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 1.7, 1.45) + 0.05, smoothstep(0.012 + soft, 0.012 - soft, band) * 0.6);
			} else if ((worn & ${WEAR.mantle}) != 0 && dye == ${DYE.cloth}) {
				float hem = smoothstep(0.29 + soft, 0.29 - soft, p.y);
				float eyes = smoothstep(0.022 - soft, 0.022 + soft, length(vec2((fract(round2 * 4.5) - 0.5) * 0.055, p.y - 0.25)));
				diffuseColor.rgb = mix(diffuseColor.rgb, other * mix(0.5, 1.0, eyes), hem);
				diffuseColor.rgb = mix(diffuseColor.rgb, other, 0.8 * smoothstep(0.012 + soft, 0.012 - soft, abs(p.y - 0.325)));
			}
			// Folds hang from the shoulder or the waist and widen to the hem.
			float swing = round2 * 9.0 + noise(vec2(round2 * 1.3, p.y * 2.2) + look * 9.0) * 5.0;
			if (abs(vLimb) == 4.0) swing += p.y * 7.0;
			float fold = sin(swing) * 0.5 + 0.5;
			float hang = 0.35 + 0.65 * vLoose;
			bump = (fold * 0.011 + noise(vec2(round2 * 16.0, p.y * 9.0)) * 0.004) * hang;
			diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.018, 0.016, 0.015));
			diffuseColor.rgb *= mix(mix(1.0, 0.7, hang), 1.06, fold);
			vec2 thread = vec2(round2 * 60.0, p.y * 420.0);
			diffuseColor.rgb *= 1.0 + (noise(thread) + noise(thread.yx * vec2(0.14, 7.0)) - 1.0) * 0.22 * weave;
			diffuseColor.rgb *= mix(vec3(0.66, 0.57, 0.47), vec3(1.0), smoothstep(0.05, 0.55, p.y + noise(vec2(round2 * 3.0, look * 9.0)) * 0.12));
			if (!gl_FrontFacing) diffuseColor.rgb *= 0.42;
		}
	}`

function crowdMaterial(crowding: Crowding) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.95,
		side: DoubleSide,
	})
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, watch(crowding), AIR)
		const seen = /* glsl */ `
			varying vec3 vRest, vTrim;
			flat varying vec4 vWho;
			flat varying float vLimb;
			varying float vLoose;`
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				${seen}
				${WALK}
				${POSTURE}`,
			)
			.replace(
				'#include <beginnormal_vertex>',
				`Walk walk = walkOf();
				vec3 transformed = position;
				vec3 objectNormal = normal;
				bool shown = walk.shown && (int(part.x + 0.5) & int(rise.w + 0.5)) != 0;
				if (shown) {
					bool afloat = (int(gait.z + 0.5) & ${CANOES}) != 0;
					float size = 1.0;
					if (!afloat) size = strike(transformed, objectNormal, walk).size;
					transformed = onWay(transformed, objectNormal, walk, size);
				} else transformed = walk.spot;
				vRest = position;
				vLoose = bend.w;
				vLimb = part.y;`,
			)
			.replace('#include <begin_vertex>', '')
			.replace(
				'#include <color_vertex>',
				`#include <color_vertex>
				{
					int kind = int(gait.z + 0.5);
					float look = fract(gait.w * 97.0 + trim.w * 0.37);
					if (part.z == ${DYE.cloth}.0) vColor.rgb = cloth.rgb;
					if (part.z == ${DYE.trim}.0) vColor.rgb = trim.rgb;
					if (part.z == ${DYE.flesh}.0) {
						float tan2 = fract(look * 7.0);
						vColor.rgb *= mix(vec3(0.62, 0.58, 0.54), vec3(1.18, 1.17, 1.16), tan2);
						if ((kind & ${priest}) != 0) vColor.rgb = mix(vColor.rgb * 0.22, vec3(0.022, 0.02, 0.019), 0.35);
					}
					vColor.rgb *= vColor.a;
					vColor.a = 1.0;
					vTrim = trim.rgb;
					vWho = vec4(rise.w, part.z, look, (kind & ${elder}) != 0 ? 1.0 : 0.0);
				}`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>\n${seen}\n${NOISE}\n${FIRELIGHT}`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>\n${PAINTING}`,
			)
			.replace(
				'#include <lights_fragment_end>',
				`#include <lights_fragment_end>
				reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * firelight(
					cameraPosition - inverseTransformDirection(vViewPosition, viewMatrix) * length(vViewPosition),
					inverseTransformDirection(normal, viewMatrix));`,
			)
			.replace(
				'#include <roughnessmap_fragment>',
				`#include <roughnessmap_fragment>
				roughnessFactor = rough;`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`#include <normal_fragment_maps>
				{
					// Heights in metres lean the normal, as in three's own bump maps.
					vec3 across = dFdx(vViewPosition), along = dFdy(vViewPosition);
					vec3 r1 = cross(along, normal), r2 = cross(normal, across);
					float det = dot(across, r1);
					vec2 slope = vec2(dFdx(bump), dFdy(bump)) * smoothstep(60.0, 20.0, away);
					normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
				}`,
			)
	}
	return material
}

const frame = { value: new Vector4() }
/**
 * Takes the sun off the ground, as much of it as the shadow map lets through:
 * as dark as the shadows buildings cast, and nothing where one already lies.
 */
function shadeMaterial(crowding: Crowding, whole: boolean, place: string) {
	const material = new MeshStandardMaterial({
		roughness: 1,
		side: DoubleSide,
		// In two passes three would light one side from below.
		forceSinglePass: true,
		transparent: true,
		blending: CustomBlending,
		blendSrc: ZeroFactor,
		blendDst: SrcColorFactor,
		depthFunc: LessDepth,
		depthWrite: whole,
		polygonOffset: true,
		polygonOffsetFactor: -4,
		polygonOffsetUnits: -4,
		fog: false,
	})
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, watch(crowding), { uFrame: frame })
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec2 vAt;
				flat varying float vGround;
				uniform vec3 uSun;
				${WALK}
				${whole ? POSTURE : ''}`,
			)
			.replace(
				'#include <beginnormal_vertex>',
				'vec3 objectNormal = vec3(0.0, 1.0, 0.0);',
			)
			.replace(
				'#include <begin_vertex>',
				`Walk walk = walkOf();
				vec3 transformed = walk.spot;
				bool shown = walk.shown && uSun.y > 0.02 && (int(gait.z + 0.5) & ${RIDER}) == 0;
				vAt = vec2(0.0);
				
				${place}
				vGround = walk.spot.y + 0.04;
				transformed.y = vGround;`,
			)
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				gl_Position = shown ? gl_Position : vec4(2.0, 2.0, 2.0, 1.0);
				`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec2 vAt;
				flat varying float vGround;
				uniform mat4 projectionMatrix;
				uniform vec4 uFrame;`,
			)

			.replace(
				'#include <normal_fragment_begin>',
				`vec3 normal = normalize(vNormal);
				vec3 nonPerturbedNormal = normal;`,
			)
			.replace(
				'#include <opaque_fragment>',
				`const vec3 LIGHT = vec3(0.2126, 0.7152, 0.0722);
				float sky = dot(reflectedLight.indirectDiffuse, LIGHT);
				float left = sky / max(sky + dot(reflectedLight.directDiffuse, LIGHT), 1e-5);
				#ifdef TONE_MAPPING
					left = pow(left, 1.0 / 2.2);
				#endif
				float cover = 1.0 - smoothstep(0.35, 1.0, length(vec2(vAt.x, vAt.y * vAt.y * vAt.y)));
				gl_FragColor = vec4(vec3(mix(1.0, left, cover)), 1.0);
				${
					whole
						? `
				// The ground's own depth, worked out from the pixel alone: limbs laid
				// over one another agree on it exactly, so only the first darkens it.
				vec2 at = (gl_FragCoord.xy - uFrame.xy) / uFrame.zw * 2.0 - 1.0;
				vec3 ray = vec3(at.x / projectionMatrix[0][0], at.y / projectionMatrix[1][1], -1.0);
				float deep = 0.9985 * (vGround - cameraPosition.y) / dot(viewMatrix[1].xyz, ray);
				gl_FragDepth = 0.5 + 0.5 * (projectionMatrix[3][2] / deep - projectionMatrix[2][2]);`
						: ''
				}`,
			)
			.replace('#include <tonemapping_fragment>', '')
			.replace('#include <colorspace_fragment>', '')
	}
	return material
}

/** The figure itself, laid on the ground away from the sun. */
const silhouetteMaterial = (crowding: Crowding) =>
	shadeMaterial(
		crowding,
		true,
		/* glsl */ `
			shown = shown && (int(part.x + 0.5) & int(rise.w + 0.5)) != 0;
			if (shown) {
				vec3 body = position, n = vec3(0.0, 1.0, 0.0);
				float size = strike(body, n, walk).size;
				transformed = onWay(body, n, walk, size);
				transformed.xz -= uSun.xz * max(transformed.y - walk.spot.y, 0.0) / max(uSun.y, 0.22);
				
			}`,
	)

/** A soft patch, for those too far away to tell its shape. */
const patchMaterial = (crowding: Crowding) =>
	shadeMaterial(
		crowding,
		false,
		/* glsl */ `
			float tall = ((int(rise.z + 0.5) & ${POSE.kneel}) != 0 ? 1.0 : 1.55) * cloth.w;
			vec2 away = -normalize(uSun.xz);
			float reach = min(tall * length(uSun.xz) / max(uSun.y, 0.05), 7.0);
			vAt = position.xy * 2.0;
			transformed.xz += away * (position.y + 0.5) * reach + vec2(-away.y, away.x) * position.x * 0.62;`,
	)

/** How the numbers of a person or canoe follow one another in a buffer. */
const FIELDS = ['way', 'gait', 'rise', 'cloth', 'trim'] as const
const STRIDE = FIELDS.length * 4

type Placed = Trooper & {
	/** Metres they have gone, which their steps follow. */
	gone: number
	pose: number
	/** Share of an adult's height. */
	size: number
	kind: number
	seed: number
	wears: number
	/** 0 to 1, from standing to walking. */
	going: number
	/** Metres ahead of the middle of their canoe. */
	seat?: number
}
function write(who: Placed, out: Float32Array) {
	const { x, y, z, facing, kind, seed, pose, gone, wears } = who
	out[0] = x
	out[1] = z
	out[2] = x + Math.cos(facing)
	out[3] = z - Math.sin(facing)
	out[4] = who.going
	out[5] = gone
	out[6] = kind
	out[7] = seed
	out[8] = y
	out[9] = y
	out[10] = PLACED + pose
	out[11] = wears
	who.cloth.toArray(out, 12)
	out[15] = who.size
	who.trim.toArray(out, 16)
	out[19] = who.seat ?? 0
}

/** What someone has on, from what they are. */
function dressOf(kind: number, pose: number) {
	const held =
		(kind & jar ? WEAR.jar : 0) |
		(kind & staff ? WEAR.staff : 0) |
		(kind & stick ? WEAR.stick : 0) |
		(kind & metate ? WEAR.metate : 0) |
		(kind & loom ? WEAR.loom : 0) |
		(kind & broom ? WEAR.broom : 0) |
		(kind & seller ? WEAR.goods : 0)
	if (kind & woman)
		return (
			held | WEAR.woman | (kind & (maiden | child) ? WEAR.loose : WEAR.horns)
		)
	if (kind & priest) return held | WEAR.man | WEAR.tunic
	const body = held | WEAR.man | WEAR.loincloth
	const hair =
		kind & (child | youth)
			? WEAR.tuft
			: kind & captor
				? WEAR.bob | WEAR.topknot
				: WEAR.bob
	const shod = kind & (noble | captor) ? WEAR.sandals : 0
	if (kind & armed) return body | hair | shod | WEAR.arms
	if (kind & noble) return body | hair | shod | WEAR.mantle
	if (kind & porter) return body | hair | WEAR.load
	// Nobody works in a cloak.
	return body | hair | shod | (pose & POSE.work ? 0 : WEAR.cape)
}
const PLAIN = 0
const HIGH = 1
const HOLY = 2
const ARMED = 3
const FEMALE = 4
const classOf = (wears: number) =>
	wears & WEAR.woman
		? FEMALE
		: wears & WEAR.mantle
			? HIGH
			: wears & WEAR.tunic
				? HOLY
				: wears & WEAR.arms
					? ARMED
					: PLAIN

/** Everything drawn of one crowd, whoever decides where its people are. */
function createStage(
	crowding: Crowding,
	/** Most people and canoes there can be. */
	most: { people: number; canoes: number; specks?: number },
) {
	const root = new Group()
	const bodies = crowdMaterial(crowding)
	const silhouettes = silhouetteMaterial(crowding)
	const patches = patchMaterial(crowding)
	const patch = new PlaneGeometry(1, 1)
	const shapes = figures()

	/** All who are drawn with one shape, in one call. */
	const flock = (
		shape: BufferGeometry,
		material: MeshStandardMaterial,
		size: number,
	) => {
		const geometry = new InstancedBufferGeometry()
		for (const [name, attribute] of Object.entries(shape.attributes))
			geometry.setAttribute(name, attribute)
		geometry.setIndex(shape.index)
		const buffer = new InstancedInterleavedBuffer(
			new Float32Array(size * STRIDE),
			STRIDE,
		).setUsage(DynamicDrawUsage)
		for (const [i, name] of FIELDS.entries())
			geometry.setAttribute(
				name,
				new InterleavedBufferAttribute(buffer, 4, i * 4),
			)
		const mesh = new Mesh(geometry, material)
		mesh.frustumCulled = false
		mesh.matrixAutoUpdate = false
		mesh.visible = false
		mesh.receiveShadow = true
		mesh.onBeforeRender = (renderer) => {
			renderer.getCurrentViewport(frame.value)
		}
		root.add(mesh)
		let count = 0
		return {
			/** Adds records `from` up to `to`; false once full. */
			add(data: Float32Array, from: number, to: number) {
				if (count + to - from > size) return false
				const start = count * STRIDE
				if (to - from === 1)
					for (let i = 0; i < STRIDE; i++)
						buffer.array[start + i] = data[from * STRIDE + i]!
				else buffer.array.set(data.subarray(from * STRIDE, to * STRIDE), start)
				count += to - from
				return true
			},
			finish() {
				if (count) {
					buffer.clearUpdateRanges()
					buffer.addUpdateRange(0, count * STRIDE)
					buffer.needsUpdate = true
				}
				geometry.instanceCount = count
				mesh.visible = count > 0
				const drawn = count
				count = 0
				return drawn
			},
		}
	}
	const { people, canoes } = most
	const near = Math.min(MOST.near, people)
	const middle = Math.min(MOST.middle, people)
	const flocks = {
		near: shapes.near.map((shape) => flock(shape, bodies, near)),
		middle: shapes.middle.map((shape) => flock(shape, bodies, middle)),
		props: flock(shapes.props, bodies, near + middle),
		silhouettes: flock(shapes.far, silhouettes, near + middle),
		far: flock(shapes.far, bodies, people),
		patches: flock(patch, patches, people),
		speck: flock(shapes.speck, bodies, most.specks ?? people),
		canoe: flock(shapes.canoe, bodies, canoes),
		canoeFar: flock(shapes.canoeFar, bodies, canoes),
	}
	/** Shrinks a level's reach while more are inside it than it may draw. */
	const dial = (base: number, room: number) => {
		let now = base
		return {
			get reach() {
				return now
			},
			settle(count: number) {
				now = Math.min(base, now * Math.sqrt(room / Math.max(count, 1)))
			},
		}
	}
	const dials = {
		near: dial(REACH.near, near),
		middle: dial(REACH.middle, middle),
	}
	const wanted = { near: 0, middle: 0 }

	return {
		root,
		/** Distance as if seen through the usual lens. */
		lens: (camera: Camera) =>
			LENS / Math.max(camera.projectionMatrix.elements[5]!, 0.01),
		/** Draws one person; returns how finely, for the next choice to lean on. */
		person(data: Float32Array, i: number, gap: number, before = 0) {
			const wears = data[i * STRIDE + 11]!
			const kind = classOf(wears)
			const props = (wears & PROPS) !== 0
			if (gap < dials.near.reach * (before === 1 ? 1.1 : 1)) {
				wanted.near++
				if (flocks.near[kind]!.add(data, i, i + 1)) {
					flocks.silhouettes.add(data, i, i + 1)
					if (props) flocks.props.add(data, i, i + 1)
					return 1
				}
			}
			if (gap < dials.middle.reach * (before === 2 ? 1.1 : 1)) {
				wanted.middle++
				if (flocks.middle[kind]!.add(data, i, i + 1)) {
					flocks.silhouettes.add(data, i, i + 1)
					if (props) flocks.props.add(data, i, i + 1)
					return 2
				}
			}
			if (gap < REACH.far) {
				flocks.far.add(data, i, i + 1)
				flocks.patches.add(data, i, i + 1)
				return 3
			}
			if (gap < REACH.speck) flocks.speck.add(data, i, i + 1)
			return 0
		},
		/** Draws a whole cell roughly. */
		cell(data: Float32Array, count: number, gap: number) {
			if (gap > REACH.speck) return
			flocks[gap < REACH.far ? 'far' : 'speck'].add(data, 0, count)
			if (gap < REACH.far) flocks.patches.add(data, 0, count)
		},
		canoe(data: Float32Array, i: number, gap: number) {
			if (gap < REACH.canoe)
				flocks[gap < REACH.middle * 1.5 ? 'canoe' : 'canoeFar'].add(
					data,
					i,
					i + 1,
				)
		},
		finish() {
			for (const each of Object.values(flocks).flat()) each.finish()
			dials.near.settle(wanted.near)
			dials.middle.settle(wanted.middle)
			wanted.near = 0
			wanted.middle = 0
		},
		dispose() {
			for (const child of root.children) (child as Mesh).geometry.dispose()
			for (const material of [bodies, silhouettes, patches]) material.dispose()
			patch.dispose()
		},
	}
}

/** Who sits in each canoe, from its middle forward. */
const CREW = {
	[cargo]: [[-2, 'pole']],
	[ferry]: [
		[-2, 'pole'],
		[0.15, 'woman'],
		[1.15, 'man'],
	],
} as const satisfies Record<number, readonly (readonly [number, string])[]>

export async function createCrowd(walkers: Walker[], crowding: Crowding) {
	const rand = random(77)
	const pick = (list: string[]) =>
		new Color(list[Math.floor(rand() * list.length)])
	const cells = new Map<string, number[][]>()
	let canoes = 0
	let people = 0
	const file = (group: string, record: number[]) => {
		const size = group === 'canoes' ? CELL * 3 : CELL
		const x = Math.floor((record[0]! + record[2]!) / 2 / size)
		const z = Math.floor((record[1]! + record[3]!) / 2 / size)
		const key = `${group}|${x}|${z}`
		const list = cells.get(key)
		if (list) list.push(record)
		else cells.set(key, [record])
	}
	for (const { from, to, lift, speed, phase, kind, local } of walkers) {
		const seed = rand()
		const add = (
			group: string,
			what: number,
			{ pose = 0, wears = dressOf(what, pose), size = 1, seat = 0 },
		) => {
			const cloth = pick(
				what & woman
					? DYES.blouse
					: what & noble
						? DYES.fine
						: what & priest
							? DYES.priest
							: DYES.plain,
			)
			const trim = pick(what & woman ? DYES.skirt : DYES.fine)
			const record = [...from, ...to, speed, phase, what, seed, ...lift]
			// Some stay among the residents, or the streets close by stand empty.
			record.push(pose + (local && seed > 0.4 ? LOCAL : 0), wears)
			record.push(cloth.r, cloth.g, cloth.b, size, trim.r, trim.g, trim.b, seat)
			file(group, record)
		}
		if (kind & CANOES) {
			canoes++
			add('canoes', kind, {
				wears: HULL.any | (kind & cargo ? HULL.cargo : HULL.ferry),
			})
			for (const [seat, who] of CREW[kind & cargo ? cargo : ferry]) {
				people++
				if (who === 'pole')
					add('people', RIDER | KIND.commoner, {
						wears: WEAR.man | WEAR.loincloth | WEAR.bob | WEAR.pole,
						seat,
					})
				else
					add('people', RIDER | (who === 'woman' ? woman : KIND.commoner), {
						pose: POSE.kneel,
						seat,
					})
			}
			continue
		}
		people++
		const pose =
			kind & metate
				? POSE.kneel | POSE.bend | POSE.work
				: kind & broom
					? POSE.bend | POSE.work
					: kind & seller
						? POSE.kneel
						: speed === 0 && rand() < 0.5
							? POSE.talk
							: 0
		add('people', kind, { pose, size: kind & child ? 0.52 + rand() * 0.33 : 1 })
	}

	const stage = createStage(crowding, { people, canoes })
	const group = ([key, list]: [string, number[][]]) => {
		const data = new Float32Array(list.length * STRIDE)
		const middle = new Vector3()
		for (const [i, record] of list.entries()) {
			data.set(record, i * STRIDE)
			middle.x += (record[0]! + record[2]!) / 2 / list.length
			middle.z += (record[1]! + record[3]!) / 2 / list.length
		}
		let radius = 0
		for (const [x0, z0, x1, z1] of list)
			radius = Math.max(
				radius,
				Math.hypot(x0! - middle.x, z0! - middle.z),
				Math.hypot(x1! - middle.x, z1! - middle.z),
			)
		return {
			data,
			count: list.length,
			sphere: new Sphere(middle, radius + 4),
			afloat: key.startsWith('canoes'),
			levels: new Uint8Array(list.length),
		}
	}
	const groups: ReturnType<typeof group>[] = []
	for (const cell of cells) {
		groups.push(group(cell))
		await breathe()
	}

	const one = new Sphere(new Vector3(), MARGIN)
	const eye = new Vector3(Infinity)
	const gaze = new Vector3()
	const ahead = new Vector3()
	let chosen = -Infinity
	return {
		root: stage.root,
		/** Picks who is drawn, and how finely, for where the camera stands. */
		update(camera: Camera, view: Frustum) {
			const now = crowding.time.value
			camera.getWorldDirection(ahead)
			if (
				Math.abs(now - chosen) < REST &&
				eye.distanceTo(camera.position) < 1.5 &&
				gaze.dot(ahead) > 0.9985
			)
				return
			chosen = now
			eye.copy(camera.position)
			gaze.copy(ahead)
			const lens = stage.lens(camera)
			const { value: bubble } = crowding.bubble
			for (const { data, count, sphere, afloat, levels } of groups) {
				if (!view.intersectsSphere(sphere)) continue
				const gap = Math.max(0, sphere.center.distanceTo(eye) - sphere.radius)
				if (!afloat && gap * lens > REACH.middle) {
					stage.cell(data, count, gap * lens)
					continue
				}
				if (afloat && gap * lens > REACH.canoe) continue
				for (let i = 0; i < count; i++) {
					const at = i * STRIDE
					if ((data[at + 7]! * 31) % 1 >= crowding.awake.value) continue
					locate(data, at, now)
					if (
						data[at + 10]! >= LOCAL &&
						Math.hypot(spot.x - bubble.x, spot.z - bubble.y) < bubble.z - 2
					)
						continue
					one.center.set(spot.x, spot.y, spot.z)
					if (!view.intersectsSphere(one)) continue
					const far = one.center.distanceTo(eye) * lens
					if (afloat) stage.canoe(data, i, far)
					else levels[i] = stage.person(data, i, far, levels[i])
				}
			}
			stage.finish()
		},
		dispose: () => {
			stage.dispose()
		},
	}
}

/** Most warriors drawn at once, on foot and afloat. */
const TROOPS = 2400
const WAR_CANOES = 400
/** Seats of a war canoe, from stern to bow; those at its ends paddle. */
const SEATS = [-2.05, -1.2, -0.4, 0.4, 1.2, 2.05]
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

const scratch = new Float32Array(STRIDE)

export function createTroops(crowding: Crowding) {
	const stage = createStage(crowding, {
		people: TROOPS + WAR_CANOES * SEATS.length,
		canoes: WAR_CANOES,
	})
	const fighter = dressOf(KIND.commoner | armed, 0)
	const rower = WEAR.man | WEAR.loincloth | WEAR.bob | WEAR.paddle
	return {
		root: stage.root,
		update(men: Trooper[], canoes: Trooper[], camera: Camera) {
			const lens = stage.lens(camera)
			const draw = (trooper: Trooper, i: number, more: Partial<Placed>) => {
				const { x, y, z } = camera.position
				const gap =
					Math.hypot(trooper.x - x, trooper.y - y, trooper.z - z) * lens
				write(
					{
						...trooper,
						kind: warrior,
						gone: crowding.time.value * 1.25,
						going: trooper.marching ? 1 : 0,
						pose: 0,
						size: 1,
						seed: (i * 0.618) % 1,
						wears: fighter | (i % 3 ? 0 : WEAR.topknot | WEAR.sandals),
						...more,
					},
					scratch,
				)
				return gap
			}
			for (const [i, man] of men.slice(0, TROOPS).entries())
				stage.person(scratch, 0, draw(man, i, {}))
			for (const [i, canoe] of canoes.slice(0, WAR_CANOES).entries()) {
				stage.canoe(
					scratch,
					0,
					draw(canoe, i, { kind: ferry, wears: HULL.any }),
				)
				for (const [n, seat] of SEATS.entries()) {
					const rows = n === 0 || n === SEATS.length - 1
					stage.person(
						scratch,
						0,
						draw(canoe, i, {
							seat,
							kind: warrior | RIDER,
							pose: rows ? POSE.kneel : 0,
							wears: rows
								? rower
								: fighter | ((i + n) % 3 ? 0 : WEAR.topknot | WEAR.sandals),
						}),
					)
				}
			}
			stage.finish()
		},
		dispose: () => {
			stage.dispose()
		},
	}
}

/** Seconds in which someone gets going, or stops. */
const EASE = 0.25

/** The citizens whose lives are followed one by one. */
export function createPeople(crowding: Crowding) {
	const stage = createStage(crowding, { people: 6000, canoes: 1 })
	const looks = new WeakMap<
		Citizen,
		{ cloth: Color; trim: Color; going: number }
	>()
	const lookOf = (citizen: Citizen, seed: number) => {
		let look = looks.get(citizen)
		if (!look) {
			const pick = (list: string[], turn: number) =>
				new Color(list[Math.floor(((seed * turn) % 1) * list.length)])
			const { woman: female, noble: high, trade } = citizen
			const { fine, blouse, plain, skirt } = DYES
			look = {
				cloth: pick(
					trade === 'priest' || trade === 'novice'
						? DYES.priest
						: high
							? fine
							: female
								? blouse
								: plain,
					97,
				),
				trim: pick(female ? skirt : fine, 53),
				going: 0,
			}
			looks.set(citizen, look)
		}
		return look
	}
	const kindOf = ({ woman: female, noble: high, trade, age }: Citizen) => {
		const young = age < 10 ? child : 0
		if (female) return woman | young | (age < 17 ? maiden : 0)
		if (trade === 'priest' || trade === 'novice') return priest | young
		if (trade === 'watchman') return warrior | armed | captor
		return (
			(high ? noble : KIND.commoner) |
			young |
			(age >= 10 && age < 20 ? youth : 0)
		)
	}
	let before = crowding.time.value
	return {
		root: stage.root,
		update(people: Iterable<Person>, camera: Camera) {
			const step = Math.abs(crowding.time.value - before) / EASE
			before = crowding.time.value
			const lens = stage.lens(camera)
			for (const person of people) {
				const { citizen, leg, x, y, z, facing, walking, gone, pose } = person
				const { age, trade } = citizen
				const seed = (person.seed * 0.618) % 1
				const look = lookOf(citizen, seed)
				look.going = Math.max(
					0,
					Math.min(1, look.going + (walking ? step : -step)),
				)
				const laden =
					walking &&
					(leg.task === 'firewood' ||
						((trade === 'porter' || trade === 'builder') &&
							leg.task === 'work'))
				const kind =
					(laden
						? porter | (kindOf(citizen) & (child | youth))
						: kindOf(citizen)) |
					(leg.task === 'sweep' ? broom : person.prop) |
					(age >= 60 ? elder : 0)
				write(
					{
						x,
						y,
						z,
						facing,
						marching: walking,
						going: look.going,
						gone,
						pose,
						size: age >= 16 ? 1 : 0.42 + (age / 16) * 0.55,
						kind,
						seed,
						wears: dressOf(kind, pose),
						cloth: look.cloth,
						trim: look.trim,
					},
					scratch,
				)
				const { position } = camera
				stage.person(
					scratch,
					0,
					Math.hypot(x - position.x, y - position.y, z - position.z) * lens,
				)
			}
			stage.finish()
		},
		dispose: () => {
			stage.dispose()
		},
	}
}
