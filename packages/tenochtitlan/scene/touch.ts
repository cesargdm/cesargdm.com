import { MathUtils, Vector2, Vector3 } from 'three'
import type { PerspectiveCamera } from 'three'

/** Pixels a finger may stray and still have tapped. */
const SLOP = 9
/** Radians two fingers turn before the city turns with them. */
const TWIST = 0.12
/** Radians the view tips when two fingers cross the height of the screen. */
const TIP = 2.4
/** Share of its speed that a view let go of loses in a second, as an exponent. */
const DRAG = 4.2

type Point = { x: number; y: number }
/** Told where on the ground a finger is that took hold of something. */
export type Carry = (ground: Vector3) => void

/**
 * Moves the view so that the ground under each finger stays under it.
 * three's own controls pan by a guess at the scale, and turn and zoom at once.
 */
export function createTouch(
	element: HTMLElement,
	camera: PerspectiveCamera,
	target: Vector3,
	options: {
		still: boolean
		minDistance: number
		maxDistance: number
		minPitch: number
		onTap: (x: number, y: number) => void
		/** Lets a finger carry what it was put on, instead of moving the view. */
		onGrab?: ((ground: Vector3) => Carry | undefined) | undefined
		signal: AbortSignal
	},
) {
	const fingers = new Map<number, Point>()
	const ray = new Vector3()
	const speed = new Vector3()
	const move = new Vector3()
	const up = new Vector3(0, 1, 0)
	let start: Point | undefined
	let mode: 'none' | 'pan' | 'carry' | 'pair' | 'free' | 'tip' = 'none'
	let carry: Carry | undefined
	/** What lies under the finger, or midway between two. */
	const held = new Vector3()
	/** Height of the ground the fingers took hold of, kept while they do. */
	let level = target.y
	let before = { x: 0, y: 0, spread: 1, turn: 0 }
	let first = before
	let twisting = false

	/** The ground under a point; the sky counts as ground far off. */
	const groundAt = ({ x, y }: Point, to = new Vector3()) => {
		const box = element.getBoundingClientRect()
		const spot = new Vector2(
			((x - box.left) / box.width) * 2 - 1,
			1 - ((y - box.top) / box.height) * 2,
		)
		camera.updateMatrixWorld()
		ray
			.set(spot.x, spot.y, 0.5)
			.unproject(camera)
			.sub(camera.position)
			.normalize()
		const height = Math.max(1, camera.position.y - level)
		const far = Math.max(4 * height, 2.5 * camera.position.distanceTo(target))
		const flat = Math.hypot(ray.x, ray.z) || 1e-6
		const slope = -ray.y / flat
		const least = height / far
		const away =
			slope > least ? height / slope : far * (1 + 2 * (least - slope))
		return to.set(
			camera.position.x + (ray.x / flat) * away,
			level,
			camera.position.z + (ray.z / flat) * away,
		)
	}
	const shift = (by: Vector3) => {
		camera.position.add(by)
		target.add(by)
	}
	const pair = () => {
		const [a, b] = [...fingers.values()] as [Point, Point]
		return {
			x: (a.x + b.x) / 2,
			y: (a.y + b.y) / 2,
			spread: Math.max(24, Math.hypot(b.x - a.x, b.y - a.y)),
			turn: Math.atan2(b.y - a.y, b.x - a.x),
		}
	}
	const begin = () => {
		speed.set(0, 0, 0)
		level = target.y
		if (fingers.size >= 2) {
			mode = 'pair'
			carry = undefined
			start = undefined
			twisting = false
			before = pair()
			first = before
			groundAt(before, held)
		} else if (fingers.size === 1) {
			mode = 'pan'
			groundAt([...fingers.values()][0]!, held)
		} else mode = 'none'
	}

	const { signal } = options
	element.addEventListener(
		'pointerdown',
		(event) => {
			if (event.pointerType !== 'touch' || fingers.size === 2) return
			const at = { x: event.clientX, y: event.clientY }
			fingers.set(event.pointerId, at)
			if (fingers.size === 2) {
				begin()
				return
			}
			speed.set(0, 0, 0)
			start = at
			mode = 'none'
			level = target.y
			carry = options.onGrab?.(groundAt(at))
		},
		{ signal },
	)
	element.addEventListener(
		'pointermove',
		(event) => {
			if (!fingers.has(event.pointerId)) return
			const at = { x: event.clientX, y: event.clientY }
			fingers.set(event.pointerId, at)
			if (!start || Math.hypot(at.x - start.x, at.y - start.y) < SLOP) return
			start = undefined
			if (carry) mode = 'carry'
			else begin()
		},
		{ signal },
	)
	const lift = (event: PointerEvent) => {
		if (!fingers.delete(event.pointerId)) return
		if (fingers.size) {
			begin()
			return
		}
		const tapped = start && event.type === 'pointerup'
		start = undefined
		carry = undefined
		mode = 'none'
		if (tapped) options.onTap(event.clientX, event.clientY)
	}
	element.addEventListener('pointerup', lift, { signal })
	element.addEventListener('pointercancel', lift, { signal })

	const now = new Vector3()
	return {
		/** For whoever moves the view next; the fingers have to start over. */
		stop() {
			speed.set(0, 0, 0)
			mode = 'none'
		},
		update(seconds: number) {
			// The view was lifted over roofs since it was last turned.
			camera.lookAt(target)
			if (mode === 'none') {
				if (!speed.lengthSq()) return
				shift(move.copy(speed).multiplyScalar(seconds))
				speed.multiplyScalar(Math.exp(-DRAG * seconds))
				if (speed.length() < camera.position.distanceTo(target) * 0.004)
					speed.set(0, 0, 0)
				return
			}
			if (mode === 'pan' || mode === 'carry') {
				const [finger] = fingers.values()
				if (!finger) return
				groundAt(finger, now)
				if (mode === 'carry') {
					carry?.(now)
					return
				}
				shift(move.copy(held).sub(now))
				if (options.still || seconds <= 0) return
				// Over some 60 ms, so that a finger that rests before it lifts throws nothing.
				speed
					.lerp(move.divideScalar(seconds), 1 - Math.exp(-seconds / 0.06))
					.clampLength(0, camera.position.distanceTo(target) * 3)
				return
			}
			const next = pair()
			const turned = (turn: number) =>
				MathUtils.euclideanModulo(next.turn - turn + Math.PI, 2 * Math.PI) -
				Math.PI
			if (mode === 'pair') {
				const rise = Math.abs(next.y - first.y)
				const apart = Math.abs(next.spread - first.spread)
				const swept = Math.abs(turned(first.turn)) * (first.spread / 2)
				if (Math.max(rise, apart, swept, Math.abs(next.x - first.x)) < SLOP)
					return
				mode =
					rise > 1.5 * Math.max(apart, swept, Math.abs(next.x - first.x))
						? 'tip'
						: 'free'
			}
			if (mode === 'tip') {
				const offset = move.copy(camera.position).sub(target)
				const flat = Math.hypot(offset.x, offset.z) || 1e-3
				const length = offset.length()
				const pitch = MathUtils.clamp(
					Math.atan2(offset.y, flat) +
						((next.y - before.y) / element.clientHeight) * TIP,
					options.minPitch,
					Math.PI / 2 - 0.02,
				)
				const wide = (Math.cos(pitch) * length) / flat
				camera.position.set(
					target.x + offset.x * wide,
					target.y + Math.sin(pitch) * length,
					target.z + offset.z * wide,
				)
				camera.lookAt(target)
				before = next
				return
			}
			if (!twisting && Math.abs(turned(first.turn)) > TWIST) twisting = true
			else if (twisting) {
				const by = turned(before.turn)
				for (const part of [camera.position, target])
					part.sub(held).applyAxisAngle(up, by).add(held)
				camera.lookAt(target)
			}
			const distance = camera.position.distanceTo(target)
			const scale =
				MathUtils.clamp(
					distance * (before.spread / next.spread),
					options.minDistance,
					options.maxDistance,
				) / distance
			for (const part of [camera.position, target])
				part.sub(held).multiplyScalar(scale).add(held)
			shift(move.copy(held).sub(groundAt(next, now)))
			before = next
		},
	}
}
