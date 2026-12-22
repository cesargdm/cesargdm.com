import {
	AdditiveBlending,
	BufferAttribute,
	BufferGeometry,
	Color,
	DoubleSide,
	InstancedMesh,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	Points,
	Quaternion,
	RingGeometry,
	ShaderMaterial,
	Vector3,
} from 'three'

import { unitRule } from '@/lib/tenochtitlan/game/rules'
import type { GameBuilding } from '@/lib/tenochtitlan/game/rules'
import type { Squad } from '@/lib/tenochtitlan/game/war'
import type { Rect, World } from '@/lib/tenochtitlan/world'

import type { TenochtitlanScene } from '.'
import { createTroops } from './crowd'
import type { Trooper } from './crowd'

const TILES = 6000
const FIRES = 40
const SPARKS = 90
const UP = new Vector3(0, 1, 0)

/** A flat patch of colour, seen through whatever stands on it. */
export type Tile = Rect & { y: number; color: string }
export type Ghost = Rect & { kind: GameBuilding; y: number; allowed: boolean }

const DRESS: Record<Squad['unit'], [cloth: string, trim: string]> = {
	levy: ['#d8c8a6', '#b98a4a'],
	slinger: ['#c9a86a', '#8a5a34'],
	spear: ['#f0e6cf', '#b8402c'],
	eagle: ['#e9e2cf', '#e2b23f'],
	jaguar: ['#c98f35', '#2a2118'],
	shorn: ['#e0b030', '#b8402c'],
	canoe: ['#d8c8a6', '#b8402c'],
}
const FOE: [string, string] = ['#3f4c63', '#5f2f55']
const dyes = new Map<string, Color>()
const dye = (hex: string) => {
	let color = dyes.get(hex)
	if (!color) {
		color = new Color(hex)
		dyes.set(hex, color)
	}
	return color
}

/** Draws what only a player sees: sites, reach, squads and fires. */
export function createOverlay(
	{ root, time, sun, camera, modelOf }: TenochtitlanScene['stage'],
	world: World,
) {
	const patch = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
	const tiles = new InstancedMesh(
		patch,
		new MeshBasicMaterial({
			transparent: true,
			opacity: 0.5,
			depthTest: false,
			depthWrite: false,
		}),
		TILES,
	)
	tiles.count = 0
	tiles.frustumCulled = false
	tiles.renderOrder = 5

	const ghostMaterial = new MeshBasicMaterial({
		transparent: true,
		opacity: 0.6,
		vertexColors: true,
	})
	const ghost = new Mesh(new BufferGeometry(), ghostMaterial)
	const footprint = new Mesh(
		patch,
		new MeshBasicMaterial({
			transparent: true,
			opacity: 0.55,
			depthTest: false,
		}),
	)
	footprint.renderOrder = 6
	const ring = new Mesh(
		new RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2),
		new MeshBasicMaterial({
			color: '#ffd166',
			transparent: true,
			opacity: 0.85,
			side: DoubleSide,
			depthTest: false,
		}),
	)
	ring.renderOrder = 6
	for (const mesh of [ghost, footprint, ring]) mesh.visible = false

	const sparks = new BufferGeometry()
	const seeds = new Float32Array(FIRES * SPARKS * 3)
	for (let i = 0; i < seeds.length; i++) seeds[i] = (i * 0.618034) % 1
	for (let i = 0; i < FIRES * SPARKS; i++) seeds[i * 3 + 1] = i / SPARKS
	const where = new BufferAttribute(new Float32Array(FIRES * SPARKS * 3), 3)
	sparks.setAttribute('position', where)
	sparks.setAttribute('seed', new BufferAttribute(seeds, 3))
	const smoke = (blaze: boolean) =>
		new ShaderMaterial({
			transparent: true,
			depthWrite: false,
			...(blaze && { blending: AdditiveBlending }),
			uniforms: { uTime: time },
			vertexShader: /* glsl */ `
				attribute vec3 seed;
				uniform float uTime;
				varying float vAge;
				void main() {
					float turn = seed.x * 40.0;
					vAge = fract(uTime * ${blaze ? '0.7' : '0.12'} + seed.y * 7.31 + seed.z);
					float spread = ${blaze ? '2.6 * (1.0 - vAge * 0.6)' : '2.0 + vAge * 9.0'};
					vec3 at = position + vec3(
						cos(turn) * spread + vAge * vAge * ${blaze ? '0.0' : '14.0'},
						1.5 + vAge * ${blaze ? '6.0' : '38.0'},
						sin(turn) * spread);
					vec4 view = viewMatrix * vec4(at, 1.0);
					gl_Position = projectionMatrix * view;
					gl_PointSize = min(160.0, ${blaze ? '1500.0 * (1.0 - vAge)' : '2400.0 * (0.5 + vAge * 1.6)'} / -view.z);
				}`,
			fragmentShader: /* glsl */ `
				varying float vAge;
				void main() {
					float soft = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
					gl_FragColor = ${
						blaze
							? 'vec4(mix(vec3(1.0, 0.75, 0.3), vec3(0.9, 0.18, 0.03), vAge), soft * (1.0 - vAge) * 0.5)'
							: 'vec4(vec3(0.16, 0.14, 0.13), soft * (1.0 - vAge) * smoothstep(0.0, 0.12, vAge) * 0.3)'
					};
				}`,
		})
	const fires = [smoke(false), smoke(true)].map((material) => {
		const points = new Points(sparks, material)
		points.frustumCulled = false
		points.renderOrder = 4
		return points
	})
	sparks.setDrawRange(0, 0)

	const troops = createTroops(time, sun)
	const parts = [tiles, ghost, footprint, ring, ...fires, troops.root]
	root.add(...parts)

	const matrix = new Matrix4()
	const turn = new Quaternion()
	const size = new Vector3()
	const spot = new Vector3()

	return {
		setTiles(list: Tile[]) {
			tiles.count = Math.min(TILES, list.length)
			for (let i = 0; i < tiles.count; i++) {
				const { x, y, z, w, d, angle, color } = list[i]!
				turn.setFromAxisAngle(UP, angle)
				tiles.setMatrixAt(
					i,
					matrix.compose(spot.set(x, y, z), turn, size.set(w, 1, d)),
				)
				tiles.setColorAt(i, dye(color))
			}
			tiles.instanceMatrix.needsUpdate = true
			if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true
		},
		setGhost(site: Ghost | undefined) {
			ghost.visible = Boolean(site)
			footprint.visible = ghost.visible
			if (!site) return
			const { kind, x, y, z, w, d, angle, allowed } = site
			ghost.geometry = modelOf(kind).plain
			ghost.position.set(x, y, z)
			ghost.rotation.y = angle
			ghost.scale.set(w / modelOf(kind).w, 1, d / modelOf(kind).d)
			ghostMaterial.color.set(allowed ? '#ffffff' : '#ff8d7a')
			footprint.position.set(x, y + 0.15, z)
			footprint.rotation.y = angle
			footprint.scale.set(w + 1, 1, d + 1)
			footprint.material.color.set(allowed ? '#58c26a' : '#e0402c')
		},
		setRing(circle: { x: number; z: number; radius: number } | undefined) {
			ring.visible = Boolean(circle)
			if (!circle) return
			ring.position.set(circle.x, 2.5, circle.z)
			ring.scale.set(circle.radius, 1, circle.radius)
		},
		setFires(places: { x: number; z: number }[]) {
			const count = Math.min(FIRES, places.length)
			for (let i = 0; i < count * SPARKS; i++) {
				const { x, z } = places[Math.floor(i / SPARKS)]!
				where.setXYZ(i, x, world.groundAt(x, z)?.top ?? 0, z)
			}
			where.needsUpdate = true
			sparks.setDrawRange(0, count * SPARKS)
		},
		/** Ranks each squad on the ground it holds. */
		drawSquads(squads: Squad[]) {
			const men: Trooper[] = []
			const canoes: Trooper[] = []
			for (const squad of squads) {
				if (squad.away) continue
				const afloat = unitRule(squad.unit).mode === 'canoe'
				const count = afloat ? Math.ceil(squad.men / 6) : squad.men
				const files = afloat ? 2 : 5
				const pace = afloat ? 7 : 1.25
				const facing = squad.facing ?? 0
				const [cos, sin] = [Math.cos(facing), Math.sin(facing)]
				const [cloth, trim] = squad.side === 'enemy' ? FOE : DRESS[squad.unit]
				const y = afloat ? 0 : (world.groundAt(squad.x, squad.z)?.top ?? 1.5)
				for (let i = 0; i < count; i++) {
					const back = -Math.floor(i / files) * pace * 1.2
					const aside = ((i % files) - (files - 1) / 2) * pace
					;(afloat ? canoes : men).push({
						x: squad.x + back * cos + aside * sin,
						y,
						z: squad.z - back * sin + aside * cos,
						facing,
						marching: squad.path.length > 0,
						cloth: dye(cloth),
						trim: dye(trim),
					})
				}
			}
			troops.update(men, canoes, camera)
		},
		dispose() {
			root.remove(...parts)
			troops.dispose()
			tiles.dispose()
			for (const { material } of [tiles, footprint, ring, ...fires])
				material.dispose()
			for (const geometry of [patch, ring.geometry, sparks]) geometry.dispose()
			ghostMaterial.dispose()
		},
	}
}
export type Overlay = ReturnType<typeof createOverlay>
