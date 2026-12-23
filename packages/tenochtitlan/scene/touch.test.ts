import { describe, expect, test } from 'bun:test'

import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'

import { createTouch } from './touch'
import type { Carry } from './touch'

const W = 860
const H = 400
const FRAME = 1 / 60

function phone({
	pitch = 40,
	distance = 300,
	onGrab,
}: {
	pitch?: number
	distance?: number
	onGrab?: () => Carry
} = {}) {
	const element = Object.assign(new EventTarget(), {
		clientHeight: H,
		getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
	}) as unknown as HTMLElement
	const camera = new PerspectiveCamera(42, W / H, 1, 1e5)
	const target = new Vector3(40, 1.5, -30)
	const angle = (pitch * Math.PI) / 180
	camera.position.set(
		target.x,
		target.y + Math.sin(angle) * distance,
		target.z + Math.cos(angle) * distance,
	)
	camera.lookAt(target)
	const taps: [number, number][] = []
	const touch = createTouch(element, camera, target, {
		still: false,
		minDistance: 12,
		maxDistance: 11_000,
		minPitch: 0.05,
		onTap: (x, y) => taps.push([x, y]),
		onGrab,
		signal: new AbortController().signal,
	})
	const send = (type: string, pointerId: number, x: number, y: number) => {
		element.dispatchEvent(
			Object.assign(new Event(type), {
				pointerId,
				pointerType: 'touch',
				clientX: x,
				clientY: y,
			}),
		)
	}
	const ground = (x: number, y: number) => {
		camera.updateMatrixWorld()
		const caster = new Raycaster()
		caster.setFromCamera(new Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera)
		return caster.ray.intersectPlane(
			new Plane(new Vector3(0, 1, 0), -1.5),
			new Vector3(),
		)!
	}
	const pitchNow = () => {
		const eye = camera.position.clone().sub(target)
		return Math.asin(eye.y / eye.length())
	}
	return { camera, target, touch, send, ground, taps, pitchNow }
}

type Path = (t: number) => [x: number, y: number]
/** Draws paths with as many fingers, and leaves them on the glass. */
function drag({ send, touch }: ReturnType<typeof phone>, ...paths: Path[]) {
	paths.forEach((path, id) => {
		send('pointerdown', id, ...path(0))
	})
	for (let i = 1; i <= 30; i++) {
		paths.forEach((path, id) => {
			send('pointermove', id, ...path(i / 30))
		})
		touch.update(FRAME)
	}
}

describe('the ground under a finger', () => {
	test.each([15, 40, 80])('stays there while dragged at %p°', (pitch) => {
		const view = phone({ pitch })
		const path: Path = (t) => [300 + 260 * t, 340 - 90 * t]
		// The finger takes hold once it has strayed too far for a tap.
		const held = view.ground(...path(1 / 30))
		drag(view, path)
		expect(view.ground(...path(1)).distanceTo(held)).toBeLessThan(0.01)
	})

	test('stays under both while they pinch, turn and move', () => {
		const view = phone({ pitch: 70 })
		const hand =
			(side: number): Path =>
			(t) => {
				const reach = 60 + 80 * t
				const turn = 0.9 * t
				return [
					400 + 60 * t + side * reach * Math.cos(turn),
					200 + 30 * t + side * reach * Math.sin(turn),
				]
			}
		const middle = view.ground(400, 200)
		const far = view.camera.position.distanceTo(view.target)
		drag(view, hand(-1), hand(1))
		expect(view.ground(460, 230).distanceTo(middle)).toBeLessThan(3)
		const near = view.camera.position.distanceTo(view.target)
		expect(near / far).toBeCloseTo(60 / 140, 1)
		// The turn is that of the fingers, less what it took to notice it.
		const eye = view.camera.position.clone().sub(view.target)
		expect(Math.atan2(eye.x, eye.z)).toBeGreaterThan(0.7)
		expect(Math.atan2(eye.x, eye.z)).toBeLessThan(0.9)
	})
})

test('ground that rises under the view does not lift it', () => {
	const view = phone()
	const { y } = view.camera.position
	view.send('pointerdown', 0, 300, 200)
	for (let i = 1; i <= 30; i++) {
		view.send('pointermove', 0, 300 + 8 * i, 200)
		view.touch.update(FRAME)
		// The scene sets what is looked at on the ground after each move.
		view.target.y = 1.5 + i * 0.1
	}
	expect(view.camera.position.y).toBeCloseTo(y, 5)
})

test('a pinch does not turn the city', () => {
	const view = phone()
	drag(
		view,
		(t) => [350 - 90 * t, 200 - 6 * t],
		(t) => [450 + 90 * t, 200 + 6 * t],
	)
	const eye = view.camera.position.clone().sub(view.target)
	expect(eye.x).toBeCloseTo(0, 5)
})

test('two fingers drawn down raise the view and nothing else', () => {
	const view = phone()
	const before = { at: view.target.clone(), pitch: view.pitchNow() }
	drag(
		view,
		(t) => [350, 120 + 100 * t],
		(t) => [450, 120 + 104 * t],
	)
	expect(view.pitchNow()).toBeGreaterThan(before.pitch + 0.4)
	expect(view.target.distanceTo(before.at)).toBe(0)
})

test('a drag into the sky keeps the city in reach', () => {
	const view = phone({ pitch: 6 })
	const at = view.target.clone()
	drag(view, (t) => [430, 390 - 380 * t])
	expect(view.target.distanceTo(at)).toBeLessThan(1500)
})

test('a flick carries on, a finger that rests first does not', () => {
	const slip = (rest: boolean) => {
		const view = phone()
		drag(view, (t) => [300 + 300 * t, 200])
		if (rest) for (let i = 0; i < 20; i++) view.touch.update(FRAME)
		view.send('pointerup', 0, 600, 200)
		const at = view.target.clone()
		for (let i = 0; i < 200; i++) view.touch.update(FRAME)
		return view.target.distanceTo(at)
	}
	expect(slip(false)).toBeGreaterThan(10)
	expect(slip(true)).toBeLessThan(1.5)
})

test('only one finger that stays put taps', () => {
	const view = phone()
	view.send('pointerdown', 0, 100, 100)
	view.send('pointermove', 0, 104, 103)
	view.send('pointerup', 0, 104, 103)
	expect(view.taps).toEqual([[104, 103]])
	view.send('pointerdown', 0, 100, 100)
	view.send('pointerdown', 1, 200, 100)
	view.send('pointerup', 0, 100, 100)
	view.send('pointerup', 1, 200, 100)
	expect(view.taps).toHaveLength(1)
})

test('what a finger carries moves instead of the view', () => {
	const carried: Vector3[] = []
	const view = phone({
		onGrab: () => (at) => {
			carried.push(at.clone())
		},
	})
	const eye = view.camera.position.clone()
	drag(view, (t) => [300 + 200 * t, 200])
	expect(view.camera.position.distanceTo(eye)).toBe(0)
	expect(carried.at(-1)!.distanceTo(view.ground(500, 200))).toBeLessThan(0.01)
})
