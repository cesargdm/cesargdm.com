import {
	ACESFilmicToneMapping,
	BoxGeometry,
	EdgesGeometry,
	Frustum,
	LineBasicMaterial,
	LineSegments,
	MathUtils,
	Matrix4,
	Mesh,
	PerspectiveCamera,
	Plane,
	Raycaster,
	Scene,
	Vector2,
	Vector3,
	WebGLRenderer,
} from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'

import type { City } from '../city'
import { buildCrowd } from '../crowd'
import { LANDMARKS } from '../data'
import type { Vec2 } from '../geo'
import { TERRAIN } from '../terrain'
import type { Building } from '../world'

import { createCityView } from './city'
import { createCrowd } from './crowd'
import { createEnvironment, createWater } from './environment'
import { heightSampler, terrainMesh } from './ground'
import { HOUSE_MODELS } from './houses'
import { LANDMARK_MODELS } from './landmarks'
import { createMatte, createSurfaces } from './materials'
import { createResolution } from './resolution'

export type Label = {
	element: {
		offsetWidth: number
		style: { visibility: string; transform: string }
	}
	x: number
	y: number
	z: number
	/** Kept visible at any distance. */
	major: boolean
}

export type View = {
	x: number
	z: number
	/** Metres from the eye to the point looked at. */
	distance: number
	/** Compass heading in the city's grid: 0 looks north. */
	heading: number
	/** Degrees down from the horizon. */
	pitch: number
}

/** What the host reads from the network, or from the app's own files. */
export type Assets = {
	near: Float32Array
	far: Float32Array
	/** RGBA pixels of the layers of `surfaces.webp`, one after another. */
	surfaces: Uint8Array
}

export type TenochtitlanScene = Awaited<ReturnType<typeof createScene>>

/** What lies under a point of the screen. */
export type Pick = {
	point: Vector3 | null
	building: Building | undefined
}

const RANGE = 14_000
/** Seconds between redraws of the people of a growing city. */
const CROWD_REST = 12
/** Seconds between redraws of the shadows while the camera moves. */
const SHADOW_REST = 0.08
/** Height of the site's floating navigation, which labels keep clear of. */
const NAV = 64

export async function createScene(
	canvas: HTMLCanvasElement,
	{ world }: City,
	options: {
		hour: number
		view: View
		still: boolean
		labels: Label[]
		onPick: (pick: Pick) => void
		/** A click of the right button, which a drag would turn into a turn. */
		onOrder?: (pick: Pick) => void
		/** Runs before each frame is drawn. */
		onFrame?: (seconds: number) => void
		/** Runs after each frame is drawn. */
		onDrawn?: () => void
		/** Pixels for each point of the screen, for a host that cannot change them as it draws. */
		pixelRatio?: number
		debug?: boolean
		assets: Assets
	},
) {
	const { near: nearHeights, far: farHeights } = options.assets
	const surfaces = createSurfaces(options.assets.surfaces)
	const heightAt = heightSampler(TERRAIN.near, nearHeights)

	const renderer = new WebGLRenderer({
		canvas,
		antialias: true,
		powerPreference: 'high-performance',
	})
	const sharpest = options.pixelRatio ?? Math.min(devicePixelRatio, 2)
	renderer.setPixelRatio(sharpest)
	const resolution = options.pixelRatio
		? () => sharpest
		: createResolution(sharpest)
	// Asking whether a shader failed makes the page wait for the graphics card.
	renderer.debug.checkShaderErrors = options.debug ?? false
	renderer.toneMapping = ACESFilmicToneMapping
	renderer.toneMappingExposure = 0.85
	renderer.shadowMap.enabled = true
	renderer.shadowMap.autoUpdate = false

	const scene = new Scene()
	const camera = new PerspectiveCamera(42, 1, 1, 180_000)
	const environment = createEnvironment(renderer, scene)
	environment.setHour(options.hour)

	const time = environment.sky.uniforms['uTime'] as { value: number }
	const water = createWater(time)
	const materials = {
		building: createMatte(surfaces, 0.3),
		ground: createMatte(surfaces, 0.45),
		foliage: createMatte(surfaces, 0.5, 'plant'),
		terrain: createMatte(surfaces, 0.45, 'plant'),
	}
	scene.add(
		water,
		terrainMesh(TERRAIN.near, nearHeights, materials.terrain),
		terrainMesh(TERRAIN.far, farHeights, materials.terrain, TERRAIN.near),
	)
	const city = await createCityView(world, materials, heightAt)
	scene.add(city.root)
	const sun = environment.sky.uniforms['uSun'] as { value: Vector3 }
	const zones = Object.fromEntries(
		Object.entries({ ...LANDMARK_MODELS, ...HOUSE_MODELS }).map(
			([id, model]) => [id, model.zones],
		),
	)
	const gather = async () =>
		createCrowd(await buildCrowd(world, zones), time, sun)
	let crowd = await gather()
	scene.add(crowd.root)
	let crowdStale = false
	let crowdRest = CROWD_REST
	const stopCrowd = world.onChange(({ type }) => {
		if (type !== 'change') crowdStale = true
	})

	const outline = new LineSegments(
		new EdgesGeometry(new BoxGeometry(1, 1, 1)),
		new LineBasicMaterial({ color: '#ffd166', depthTest: false }),
	)
	outline.visible = false
	scene.add(outline)

	const controls = new MapControls(camera, canvas)
	controls.enableDamping = !options.still
	controls.dampingFactor = 0.08
	controls.minDistance = 25
	controls.maxDistance = 18_000
	controls.maxPolarAngle = MathUtils.degToRad(87.5)
	controls.zoomToCursor = true

	const place = (view: View, eye: Vector3, target: Vector3) => {
		target.set(view.x, Math.max(1.5, heightAt(view.x, view.z)), view.z)
		const heading = MathUtils.degToRad(view.heading)
		const pitch = MathUtils.degToRad(view.pitch)
		// Portrait screens see a narrow slice, so stand further back.
		const distance =
			view.distance * MathUtils.clamp(1.1 / camera.aspect, 1, 1.9)
		eye.set(
			target.x - Math.sin(heading) * Math.cos(pitch) * distance,
			target.y + Math.sin(pitch) * distance,
			target.z + Math.cos(heading) * Math.cos(pitch) * distance,
		)
	}
	camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
	place(options.view, camera.position, controls.target)

	let flight:
		| { t: number; eye: [Vector3, Vector3]; target: [Vector3, Vector3] }
		| undefined
	const flyTo = (view: View) => {
		const eye = new Vector3()
		const target = new Vector3()
		place(view, eye, target)
		if (options.still) {
			camera.position.copy(eye)
			controls.target.copy(target)
			return
		}
		flight = {
			t: 0,
			eye: [camera.position.clone(), eye],
			target: [controls.target.clone(), target],
		}
	}

	const events = new AbortController()
	const listen = { signal: events.signal }

	const raycaster = new Raycaster()
	const lake = new Plane(new Vector3(0, 1, 0), -1.5)
	const aim = (clientX: number, clientY: number) => {
		const box = canvas.getBoundingClientRect()
		raycaster.setFromCamera(
			new Vector2(
				((clientX - box.left) / box.width) * 2 - 1,
				1 - ((clientY - box.top) / box.height) * 2,
			),
			camera,
		)
	}
	/** Where the lake's level lies under a point of the screen. */
	const spot = (clientX: number, clientY: number) => {
		aim(clientX, clientY)
		return raycaster.ray.intersectPlane(lake, new Vector3())
	}
	const pick = (clientX: number, clientY: number): Pick => {
		aim(clientX, clientY)
		const hit = raycaster.intersectObjects(city.pickable(), false)[0]
		const id: number | undefined =
			hit &&
			(hit.instanceId === undefined
				? hit.object.userData['building']
				: hit.object.userData['buildings'][hit.instanceId])
		const point = raycaster.ray.intersectPlane(lake, new Vector3())
		return {
			point,
			building:
				id === undefined
					? point
						? world.buildingAt(point.x, point.z)
						: undefined
					: world.buildings.get(id),
		}
	}
	const select = (building: Building | undefined) => {
		outline.visible = Boolean(building)
		if (!building) return
		const mark = LANDMARKS.find((item) => item.id === building.landmark)
		const height = mark?.h ?? (building.kind === 'temple' ? 15 : 6)
		const base =
			building.district === 'mainland' && !mark
				? heightAt(building.x, building.z)
				: building.base
		outline.position.set(building.x, base + height / 2, building.z)
		outline.scale.set(building.w + 1, height, building.d + 1)
		outline.rotation.y = building.angle
	}

	let down: { x: number; y: number } | undefined
	canvas.addEventListener(
		'pointerdown',
		(event) => {
			flight = undefined
			down = event.isPrimary
				? { x: event.clientX, y: event.clientY }
				: undefined
		},
		listen,
	)
	canvas.addEventListener(
		'pointerup',
		(event) => {
			const start = down
			down = undefined
			if (
				!start ||
				Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5
			)
				return
			if (event.button === 0) options.onPick(pick(event.clientX, event.clientY))
			else if (event.button === 2)
				options.onOrder?.(pick(event.clientX, event.clientY))
		},
		listen,
	)
	canvas.addEventListener(
		'wheel',
		() => {
			flight = undefined
		},
		{ ...listen, passive: true },
	)

	const keys = new Set<string>()
	canvas.addEventListener(
		'keydown',
		(event) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return
			if (!/^(?:Key[WASDQERF]|Arrow\w+)$/.test(event.code)) return
			event.preventDefault()
			flight = undefined
			keys.add(event.code)
		},
		listen,
	)
	canvas.addEventListener('keyup', (event) => keys.delete(event.code), listen)
	canvas.addEventListener(
		'blur',
		() => {
			keys.clear()
		},
		listen,
	)
	const held = (...codes: string[]) =>
		codes.some((code) => keys.has(code)) ? 1 : 0
	const offset = new Vector3()
	const steer = (seconds: number) => {
		if (!keys.size) return
		offset.copy(camera.position).sub(controls.target)
		const flat = Math.hypot(offset.x, offset.z) || 1
		const speed = offset.length() * 0.9 * seconds
		const ahead = (held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')) * speed
		const side =
			(held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')) * speed
		const fx = -offset.x / flat
		const fz = -offset.z / flat
		const dx = fx * ahead - fz * side
		const dz = fz * ahead + fx * side
		controls.target.x += dx
		controls.target.z += dz
		offset.applyAxisAngle(
			camera.up,
			(held('KeyQ') - held('KeyE')) * seconds * 1.2,
		)
		const zoom = 1 + (held('KeyF') - held('KeyR')) * seconds
		const length = offset.length()
		offset.setLength(
			MathUtils.clamp(
				length * zoom,
				controls.minDistance,
				controls.maxDistance,
			),
		)
		camera.position.copy(controls.target).add(offset)
	}

	const point = new Vector3()
	const placeLabels = (width: number, height: number) => {
		const taken: { x: number; y: number; w: number }[] = []
		for (const { element, x, y, z, major } of options.labels) {
			point.set(x, y, z)
			const distance = point.distanceTo(camera.position)
			point.project(camera)
			const sx = ((point.x + 1) / 2) * width
			const sy = ((1 - point.y) / 2) * height
			const w = element.offsetWidth
			const visible =
				point.z < 1 &&
				Math.abs(point.x) < 1 &&
				Math.abs(point.y) < 1 &&
				sy > NAV + 28 &&
				distance < (major ? Math.max(1_600, camera.position.y * 40) : 1_600) &&
				taken.every(
					(other) =>
						Math.abs(other.x - sx) > (other.w + w) / 2 + 6 ||
						Math.abs(other.y - sy) > 30,
				)
			element.style.visibility = visible ? 'visible' : 'hidden'
			if (!visible) continue
			taken.push({ x: sx, y: sy, w })
			element.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`
		}
	}

	let width = 0
	let height = 0
	const resize = () => {
		width = canvas.clientWidth
		height = canvas.clientHeight
		renderer.setSize(width, height, false)
		camera.aspect = width / Math.max(1, height)
		camera.updateProjectionMatrix()
	}
	const observer = new ResizeObserver(resize)
	observer.observe(canvas)
	resize()

	const shadowEye = new Vector3()
	let shadowStale = true
	let shadowRest = 0
	const view = new Frustum()
	const looking = new Matrix4()
	const looked = new Matrix4()
	environment.aimSun(controls.target, 1.5 ** 18)
	await renderer.compileAsync(scene, camera)
	let last = performance.now()
	renderer.setAnimationLoop((now) => {
		const elapsed = now - last
		const seconds = Math.min(0.1, elapsed / 1000)
		last = now
		if (canvas.getBoundingClientRect().bottom <= 0) return
		const ratio = resolution(elapsed)
		if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
		if (flight) {
			flight.t = Math.min(1, flight.t + seconds / 2.2)
			const ease = MathUtils.smootherstep(flight.t, 0, 1)
			camera.position.lerpVectors(...flight.eye, ease)
			controls.target.lerpVectors(...flight.target, ease)
			if (flight.t === 1) flight = undefined
		}
		steer(seconds)
		controls.target.x = MathUtils.clamp(controls.target.x, -RANGE, RANGE)
		controls.target.z = MathUtils.clamp(controls.target.z, -RANGE, RANGE)
		controls.target.y = Math.max(
			1.5,
			heightAt(controls.target.x, controls.target.z),
		)
		controls.update()
		const floor =
			Math.max(1.5, heightAt(camera.position.x, camera.position.z)) + 3
		if (camera.position.y < floor) camera.position.y = floor

		const altitude = camera.position.y - floor + 3
		const near = MathUtils.clamp(altitude * 0.1, 0.5, 50)
		if (Math.abs(near - camera.near) > camera.near * 0.05) {
			camera.near = near
			camera.updateProjectionMatrix()
		}

		options.onFrame?.(seconds)
		if (!options.still) time.value += seconds
		crowdRest -= seconds
		if (crowdStale && crowdRest < 0) {
			crowdStale = false
			crowdRest = CROWD_REST
			void gather().then((people) => {
				if (events.signal.aborted) {
					people.dispose()
					return
				}
				scene.remove(crowd.root)
				crowd.dispose()
				crowd = people
				scene.add(crowd.root)
				shadowStale = true
			})
		}
		environment.dome.position.copy(camera.position)
		camera.updateMatrixWorld()

		if (city.refresh()) shadowStale = true
		const distance = camera.position.distanceTo(controls.target)
		shadowRest -= seconds
		let light: Frustum | undefined
		if (
			shadowRest < 0 &&
			(shadowStale || shadowEye.distanceTo(camera.position) > distance * 0.04)
		) {
			shadowRest = SHADOW_REST
			shadowEye.copy(camera.position)
			shadowStale = false
			// Powers of 1.5, so zooming does not make the shadows crawl.
			const reach =
				1.5 **
				Math.ceil(Math.log(MathUtils.clamp(distance, 90, 2600)) / Math.log(1.5))
			light = environment.aimSun(controls.target, reach)
			renderer.shadowMap.needsUpdate = true
		}
		looking.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
		if (light || !looking.equals(looked)) {
			looked.copy(looking)
			view.setFromProjectionMatrix(looking)
			crowd.update(camera, view)
			city.update(camera, view, light)
		}
		renderer.render(scene, camera)
		placeLabels(width, height)
		options.onDrawn?.()
	})

	return {
		spot,
		/** For whoever draws more on the map. */
		stage: { root: scene, time, sun, camera, modelOf: city.modelOf },
		/** Where the camera looks. */
		get centre(): Vec2 {
			return [controls.target.x, controls.target.z]
		},
		select,
		flyTo,
		setHour(hour: number) {
			environment.setHour(hour)
			shadowStale = true
		},
		dispose() {
			events.abort()
			observer.disconnect()
			renderer.setAnimationLoop(null)
			controls.dispose()
			stopCrowd()
			city.dispose()
			environment.dispose()
			scene.traverse((object) => {
				if (object instanceof Mesh) object.geometry.dispose()
			})
			crowd.dispose()
			for (const material of [...Object.values(materials), water.material])
				material.dispose()
			surfaces.dispose()
			renderer.dispose()
		},
	}
}
