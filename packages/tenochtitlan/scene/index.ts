import {
	AgXToneMapping,
	BasicShadowMap,
	BoxGeometry,
	ConeGeometry,
	CubicInterpolant,
	EdgesGeometry,
	Frustum,
	LineBasicMaterial,
	LineSegments,
	MathUtils,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	Plane,
	Raycaster,
	Scene,
	Vector2,
	Vector3,
	WebGLRenderer,
	WrapAroundEnding,
} from 'three'
import type { FogExp2 } from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'

import type { City } from '../city'
import { buildCrowd } from '../crowd'
import { LANDMARKS } from '../data'
import type { Vec2 } from '../geo'
import { createLife } from '../life'
import type { Figure, LifeOptions, Portrait } from '../life'
import type { View } from '../places'
import { TERRAIN } from '../terrain'
import type { Building } from '../world'

import { createCityView } from './city'
import { createCrowd, createPeople } from './crowd'
import { SMALL } from './device'
import { createEnvironment, createWater } from './environment'
import { createFilm } from './film'
import { createFires } from './fires'
import { heightSampler, terrainMesh } from './ground'
import { HOUSE_MODELS } from './houses'
import { LANDMARK_MODELS } from './landmarks'
import { createLeaves, createMatte, createSurfaces } from './materials'
import { createRain } from './rain'
import { createResolution } from './resolution'
import { createTouch } from './touch'
import type { Carry } from './touch'
import { AIR, weatherAt } from './weather'
import type { Spell, Weather } from './weather'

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

export type Assets = {
	near: Float32Array
	far: Float32Array
	/** RGBA pixels of the layers of `surfaces.webp`, one after another. */
	surfaces: Uint8Array
	leaves: ImageBitmap
	clouds: ImageBitmap
}

export type TenochtitlanScene = Awaited<ReturnType<typeof createScene>>

/** What lies under a point of the screen. */
export type Pick = {
	point: Vector3 | null
	building: Building | undefined
	person: Portrait | undefined
}

/** Farthest the view may stray from the city, so that it is never lost. */
const RANGE = 5000
/** Seconds between redraws of the people of a growing city. */
const CROWD_REST = 12
/** Seconds between redraws of the shadows while the camera moves. */
const SHADOW_REST = SMALL ? 0.2 : 0.08
/** The most pixels worth drawing. */
const PIXELS = SMALL ? 1_300_000 : 5_000_000
/** Metres round the view within which citizens are followed one by one. */
const LIVING = 170
/** Height of the camera above which they are too small to tell apart. */
const LOFTY = 330
/** Hours the light stays as it is. */
const LIGHT_REST = 0.08

/** Seconds at least between two changes of the light. */
const LIGHT_PAUSE = 0.4
/** Seconds from one view of a tour to the next. */
const LEG = 15
/** Seconds a tour takes to pick up the camera from wherever it is. */
const JOIN = 4
/** 8 November 1519. */
const ENTRY = 2_276_184

/** Share of people out of doors. */
const awakeAt = (hour: number) =>
	Math.min(
		MathUtils.smoothstep(hour, 4.6, 6.8),
		1 - 0.95 * MathUtils.smoothstep(hour, 18.2, 21),
	)

export async function createScene(
	canvas: HTMLCanvasElement,
	{ world }: City,
	options: {
		hour: number
		/** Julian day the city wakes to; the day Cortés came in when left out. */
		date?: number
		/** What the city offers its people. */
		life: Omit<LifeOptions, 'zones'>
		onHour?: (hour: number) => void
		view: View
		still: boolean
		labels: Label[]
		onPick: (pick: Pick) => void
		/** A click of the right button, which a drag would turn into a turn. */
		onOrder?: (pick: Pick) => void
		/** What a finger put on this spot carries along, if anything. */
		onGrab?: (ground: Vector3) => Carry | undefined
		/** Runs before each frame is drawn. */
		onFrame?: (seconds: number) => void
		/** Height at the top that labels keep clear of. */
		headroom: number
		/** For the iOS simulator, whose graphics cannot compare depths in a sampler. */
		hardShadows?: boolean
		debug?: boolean
		assets: Assets
		/** Runs `carver.worker.ts`; without it sculptures are carved between frames. */
		carver?: Worker
	},
) {
	const { near: nearHeights, far: farHeights } = options.assets
	const surfaces = createSurfaces(options.assets.surfaces)
	const heightAt = heightSampler(TERRAIN.near, nearHeights)

	const renderer = new WebGLRenderer({
		canvas,
		powerPreference: 'high-performance',
	})
	const sharpest = Math.min(
		devicePixelRatio,
		2,
		Math.sqrt(PIXELS / (canvas.clientWidth * canvas.clientHeight || 1)),
	)
	renderer.setPixelRatio(sharpest)
	const resolution = createResolution(sharpest)
	// Asking whether a shader failed makes the page wait for the graphics card.
	renderer.debug.checkShaderErrors = options.debug ?? false
	renderer.toneMapping = AgXToneMapping
	renderer.toneMappingExposure = 1.15
	renderer.shadowMap.enabled = true
	if (options.hardShadows) renderer.shadowMap.type = BasicShadowMap
	renderer.shadowMap.autoUpdate = false

	const film = createFilm(renderer)
	const scene = new Scene()
	let shadowStale = true
	const camera = new PerspectiveCamera(42, 1, 1, 180_000)
	const environment = createEnvironment(renderer, scene, options.assets.clouds)
	let date = options.date ?? ENTRY
	/** Midnights gone by, and the date the sun keeps to until the next. */
	let days = 0
	let sunDate = date
	let spell: Spell | undefined
	let air = weatherAt(date, date, options.hour, spell)

	const time = environment.sky.uniforms['uTime'] as { value: number }
	const water = createWater(time, film.memory)
	const fires = createFires(time)
	const rain = createRain(time, film.picture.depthTexture!)
	scene.add(fires.root)
	const materials = {
		building: createMatte(surfaces, 0.3),
		ground: createMatte(surfaces, 0.45),
		foliage: createMatte(surfaces, 0.5, undefined, {
			leaves: createLeaves(options.assets.leaves),
			time,
		}),
		terrain: createMatte(surfaces, 0.45, 'plant'),
	}
	scene.add(
		water,
		terrainMesh(TERRAIN.near, nearHeights, materials.terrain),
		terrainMesh(TERRAIN.far, farHeights, materials.terrain, TERRAIN.near),
	)
	const city = await createCityView(
		world,
		materials,
		heightAt,
		fires,
		options.carver,
	)
	scene.add(city.root)
	const sun = environment.sky.uniforms['uSun'] as { value: Vector3 }
	const zones = Object.fromEntries(
		Object.entries({ ...LANDMARK_MODELS, ...HOUSE_MODELS }).map(
			([id, model]) => [id, model.zones],
		),
	)
	const crowding = {
		time,
		sun,
		bubble: { value: new Vector3() },
		awake: { value: awakeAt(options.hour) },
	}
	const life = createLife(world, { ...options.life, zones })
	life.setHour(options.hour)
	const people = createPeople(crowding)
	scene.add(people.root)
	let lit = options.hour
	let litCloud = 0
	let litRest = 0
	let dark = 0
	const light = (hour: number) => {
		lit = hour
		litCloud = air.cloud + air.eclipse
		litRest = LIGHT_PAUSE
		dark = environment.setHour(hour, sunDate, air)
		fires.uniforms.uHour.value = hour
		const mist = scene.fog as FogExp2
		fires.uniforms.uFog.value = mist.density
		fires.uniforms.uLit.value.copy(mist.color).multiplyScalar(1.15)
		rain.light.copy(mist.color)
		// Rain keeps people in.
		crowding.awake.value = awakeAt(hour) * (1 - 0.55 * air.rain)
		shadowStale = true
	}
	/** Brings the air `share` of the way to what the hour asks for. */
	const breathe = (hour: number, share: number) => {
		const next = weatherAt(date + days, date + days, hour, spell)
		for (const key of Object.keys(next) as (keyof Weather)[])
			next[key] = MathUtils.lerp(air[key], next[key], share)
		air = next
		AIR.uWet.value = air.wet
		AIR.uRain.value = air.rain
		AIR.uGreen.value = air.green
		AIR.uFrost.value = air.frost
		AIR.uWind.value = air.wind
		fires.uniforms.uFires.value = air.fires
		rain.scene.visible = air.rain > 0.01
	}
	breathe(options.hour, 1)
	light(options.hour)
	let flash = 0
	const lightning = environment.sky.uniforms['uFlash'] as { value: number }
	const gather = async () =>
		createCrowd(await buildCrowd(world, zones), crowding)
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
	controls.minDistance = 12
	controls.maxDistance = 11_000
	controls.maxPolarAngle = MathUtils.degToRad(87.5)
	controls.zoomToCursor = true
	// Fingers have controls of their own.
	controls.touches = {}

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
		touch.stop()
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

	/** Where a tour is after so many seconds, going round its views for ever. */
	const route = (views: View[]) => {
		const stops = [...views, views[0]!]
		const way = new CubicInterpolant(
			Float32Array.from(stops, (_, i) => i * LEG),
			new Float32Array(
				stops.flatMap((v) => [v.x, v.z, v.distance, v.heading, v.pitch]),
			),
			5,
		)
		way.settings = {
			endingStart: WrapAroundEnding,
			endingEnd: WrapAroundEnding,
		}
		return (seconds: number): View => {
			const [x, z, distance, heading, pitch] = way.evaluate(
				seconds % (views.length * LEG),
			) as unknown as [number, number, number, number, number]
			return { x, z, distance, heading, pitch }
		}
	}
	let toured = 0
	let tour:
		| {
				at: ReturnType<typeof route>
				joined: number
				from: [eye: Vector3, target: Vector3]
				to: [eye: Vector3, target: Vector3]
		  }
		| undefined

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
	/** Moves the view until what lies at one point of the screen is at another. */
	const slide = (from: Vec2, to: Vec2) => {
		const delta = spot(...from)
		const end = spot(...to)
		if (!delta || !end) return
		delta.sub(end)
		touch.stop()
		const { position } = camera
		const { target } = controls
		flight = {
			t: 0,
			eye: [position.clone(), position.clone().add(delta)],
			target: [target.clone(), target.clone().add(delta)],
		}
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
		const person = personAt(point)
		return {
			point,
			person: person && life.describe(person),
			building:
				id === undefined
					? point
						? world.buildingAt(point.x, point.z)
						: undefined
					: world.buildings.get(id),
		}
	}
	/** Whoever stands closest to the line of sight. */
	const personAt = (point: Vector3 | null): Figure | undefined => {
		const { ray } = raycaster
		const eye = ray.origin
		// Someone behind the ground that was tapped is not meant.
		// Nor is anyone too small on the screen to point at.
		const farthest = Math.min(250, (point?.distanceTo(eye) ?? 400) + 25)
		let best: Figure | undefined
		let least = 1
		for (const person of life) {
			chest.set(person.x, person.y + 0.9, person.z)
			const away = chest.distanceTo(eye)
			if (away > farthest) continue
			const gap = ray.distanceToPoint(chest) / Math.max(0.9, away * 0.03)
			if (gap < least) {
				least = gap
				best = person
			}
		}
		return best
	}
	const chest = new Vector3()
	const mark = new Mesh(
		new ConeGeometry(0.28, 0.6, 4).rotateX(Math.PI),
		new MeshBasicMaterial({ color: '#ffd166' }),
	)
	mark.visible = false
	scene.add(mark)
	let followed: string | undefined
	let pace = 1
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
			down =
				event.pointerType === 'touch'
					? undefined
					: { x: event.clientX, y: event.clientY }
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

	const touch = createTouch(canvas, camera, controls.target, {
		still: options.still,
		minDistance: controls.minDistance,
		maxDistance: controls.maxDistance,
		minPitch: Math.PI / 2 - controls.maxPolarAngle,
		onTap(x, y) {
			options.onPick(pick(x, y))
		},
		onGrab: options.onGrab,
		signal: events.signal,
	})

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
				sx > w / 2 &&
				sx < width - w / 2 &&
				Math.abs(point.y) < 1 &&
				sy > options.headroom + 28 &&
				distance < (major ? Math.max(1_600, camera.position.y * 40) : 450) &&
				taken.length < 6 &&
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
	let shadowRest = 0
	const view = new Frustum()
	const looking = new Matrix4()
	const looked = new Matrix4()
	environment.aimSun(controls.target, 1.5 ** 18)
	// What is drawn to the screen itself needs other shaders.
	renderer.setRenderTarget(film.picture)
	await renderer.compileAsync(scene, camera)
	let hourBefore = life.hour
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
		} else if (tour) {
			toured += seconds
			tour.joined = Math.min(1, tour.joined + seconds / JOIN)
			place(tour.at(toured), ...tour.to)
			const ease = MathUtils.smootherstep(tour.joined, 0, 1)
			camera.position.lerpVectors(tour.from[0], tour.to[0], ease)
			controls.target.lerpVectors(tour.from[1], tour.to[1], ease)
		} else touch.update(seconds)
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
		// Over the roofs, never through the walls.
		const roof =
			city.roofAt(camera.position.x, camera.position.z) + 2 - camera.position.y
		if (roof > 0)
			camera.position.y += options.still
				? roof
				: roof * (1 - Math.exp(-seconds * 8))

		const altitude = camera.position.y - floor + 3
		const near = MathUtils.clamp(altitude * 0.1, 0.8, 50)
		if (Math.abs(near - camera.near) > camera.near * 0.05) {
			camera.near = near
			camera.updateProjectionMatrix()
		}

		options.onFrame?.(seconds)
		const passed = options.still ? 0 : seconds * pace
		time.value += passed
		const { x: tx, z: tz } = controls.target
		// Between the eye and what it looks at, but not far from either.
		const lean = Math.min(0.5, 60 / camera.position.distanceTo(controls.target))
		life.update(
			passed,
			[
				tx + (camera.position.x - tx) * lean,
				tz + (camera.position.z - tz) * lean,
			],
			altitude < LOFTY ? LIVING : 0,
		)
		crowding.bubble.value.set(
			tx + (camera.position.x - tx) * lean,
			tz + (camera.position.z - tz) * lean,
			life.reach,
		)
		people.update(life, camera)
		if (life.hour < hourBefore - 12) {
			days += 1
			sunDate = date + days
		}
		hourBefore = life.hour
		breathe(life.hour, options.still ? 1 : 1 - Math.exp(-seconds / 3))
		litRest -= seconds
		const turned = Math.abs(life.hour - lit) > LIGHT_REST
		const clouded = Math.abs(air.cloud + air.eclipse - litCloud) > 0.03
		if (turned || (clouded && litRest < 0)) {
			light(life.hour)
			if (turned) options.onHour?.(life.hour)
		}
		// One soft flash now and then; never a flicker.
		if (!options.still && air.rain > 0.7 && Math.random() < seconds / 14)
			flash = 1
		flash *= Math.exp(-seconds * 5)
		lightning.value = flash > 0.01 ? flash : 0
		const shown = followed === undefined ? undefined : life.find(followed)
		mark.visible = Boolean(shown?.seen)
		if (shown)
			mark.position.set(
				shown.x,
				shown.y + 2.5 + Math.sin(time.value * 3) * 0.12,
				shown.z,
			)
		crowdRest -= seconds
		if (crowdStale && crowdRest < 0) {
			crowdStale = false
			crowdRest = CROWD_REST
			void gather().then((walkers) => {
				if (events.signal.aborted) {
					walkers.dispose()
					return
				}
				scene.remove(crowd.root)
				crowd.dispose()
				crowd = walkers
				scene.add(crowd.root)
				shadowStale = true
			})
		}
		environment.dome.position.copy(camera.position)
		camera.updateMatrixWorld()

		if (city.refresh(camera.position, flight?.eye[1])) shadowStale = true
		const distance = camera.position.distanceTo(controls.target)
		shadowRest -= seconds
		let lamp: Frustum | undefined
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
			lamp = environment.aimSun(controls.target, reach)
			renderer.shadowMap.needsUpdate = true
		}
		looking.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
		if (lamp || !looking.equals(looked)) {
			looked.copy(looking)
			view.setFromProjectionMatrix(looking)
			crowd.update(camera, view)
			city.update(camera, view, lamp)
		}
		water.reflect(renderer, scene, camera, [
			crowd.root,
			people.root,
			...city.foliage,
			fires.root,
		])
		fires.uniforms.uView.value.x =
			(2 * Math.tan(MathUtils.degToRad(camera.fov / 2))) /
			(height * renderer.getPixelRatio())
		fires.update(renderer, controls.target, distance, dark)
		film.render(scene, camera, sun.value, rain.scene)
		placeLabels(width, height)
	})

	return {
		spot,
		/** For whoever draws more on the map. */
		stage: { root: scene, crowding, camera, modelOf: city.modelOf },
		/** Where the camera looks. */
		get centre(): Vec2 {
			return [controls.target.x, controls.target.z]
		},
		/** What there is to hear: the hour, the rain and how high the camera is. */
		get air() {
			return { hour: life.hour, rain: air.rain, height: camera.position.y }
		},
		select,
		flyTo,
		/** Flies round the views until told to stop, going on where it left off. */
		tour(views: View[] | undefined) {
			flight = undefined
			touch.stop()
			tour =
				views && !options.still
					? {
							at: route(views),
							joined: 0,
							from: [camera.position.clone(), controls.target.clone()],
							to: [new Vector3(), new Vector3()],
						}
					: undefined
		},
		slide,
		setHour(hour: number) {
			life.setHour(hour)
			light(hour)
		},
		/** Julian day that tells the season, and what weather is forced on it. */
		setDate(next = date + days, forced?: Spell) {
			date = next - days
			spell = forced
		},
		setYear(year: number) {
			life.setYear(year)
		},
		/** How fast people live; at nought everyone stands still. */
		setPace(next: number) {
			pace = next
		},
		/** Marks someone on the map, until told of another. */
		follow(id: string | undefined) {
			followed = id
		},
		/** How someone fares now; undefined once out of the view's reach. */
		person(id: string) {
			const person = life.find(id)
			return person && life.describe(person)
		},
		dispose() {
			events.abort()
			observer.disconnect()
			renderer.setAnimationLoop(null)
			controls.dispose()
			stopCrowd()
			city.dispose()
			fires.dispose()
			rain.dispose()
			film.dispose()
			environment.dispose()
			scene.traverse((object) => {
				if (object instanceof Mesh) object.geometry.dispose()
			})
			crowd.dispose()
			people.dispose()
			life.dispose()
			water.dispose()
			for (const material of Object.values(materials)) material.dispose()
			surfaces.dispose()
			renderer.dispose()
		},
	}
}
