import { Group, Mesh, Vector3 } from 'three'
import type { BufferGeometry, Material } from 'three'

import { SMALL } from './device'
import type { Placement } from './mesher'
import { SCULPTURES } from './pieces'
import type { PieceName } from './pieces'
import { sculpt, shapeOf } from './sculpt'
import type { Carving } from './sculpt'

/** Cells along the longest side of a piece, seen from afar and from close by. */
const CELLS = { rough: 28, fine: SMALL ? 64 : 100 }
const FINE_WITHIN = 70
/** A piece is left out once it is this many times its size away. */
const SEEN = SMALL ? 150 : 260

export type CarveOrder = { name: PieceName; size: number }
type Shapes = { rough?: BufferGeometry; fine?: BufferGeometry }
type Statue = { name: PieceName; mesh: Mesh; at: Vector3; reach: number }

const longest = (name: PieceName) => {
	const { from, to } = SCULPTURES[name]
	return Math.max(...to.map((value, i) => value - from[i]!))
}

/**
 * The carved pieces of the landmarks. Each kind is carved once, when the
 * camera first comes near enough to see it, and finely only from close by.
 */
export function createStatues(material: Material, carver?: Worker) {
	const root = new Group()
	const shapes = new Map<PieceName, Shapes>()
	const places = new Map<number, { group: Group; statues: Statue[] }>()
	let busy = false
	let arrived = false
	let disposed = false

	let worker = carver
	const carving = async ({ name, size }: CarveOrder) => {
		const elsewhere =
			worker &&
			(await new Promise<Carving | undefined>((resolve) => {
				const once = { once: true }
				worker!.addEventListener(
					'message',
					({ data }: MessageEvent<Carving>) => resolve(data),
					once,
				)
				worker!.addEventListener('error', () => resolve(undefined), once)
				worker!.postMessage({ name, size } satisfies CarveOrder, [])
			}))
		if (elsewhere) return elsewhere
		worker = undefined
		return sculpt(SCULPTURES[name], size)
	}

	const carve = async (name: PieceName, level: keyof Shapes) => {
		busy = true
		const size = longest(name) / CELLS[level]
		const geometry = shapeOf(await carving({ name, size }))
		busy = false
		if (disposed) {
			geometry.dispose()
			return
		}
		shapes.set(name, { ...shapes.get(name), [level]: geometry })
		arrived = true
	}

	return {
		root,
		/** Stands `pieces` at a building, in place of those it had. */
		set(
			id: number,
			pieces: Placement[],
			at: { x: number; y: number; z: number; scale: number },
		) {
			const old = places.get(id)
			if (old) root.remove(old.group)
			places.delete(id)
			if (!pieces.length) return
			const group = new Group()
			group.position.set(at.x, at.y, at.z)
			group.scale.setScalar(at.scale)
			const statues = pieces.map((piece) => {
				const mesh = new Mesh(undefined, material)
				mesh.position.set(...piece.at)
				mesh.rotation.y = piece.angle
				mesh.scale.setScalar(piece.scale)
				mesh.castShadow = true
				mesh.receiveShadow = true
				mesh.visible = false
				group.add(mesh)
				return { name: piece.name, mesh, at: new Vector3(), reach: 0 }
			})
			group.updateMatrixWorld(true)
			for (const statue of statues) {
				statue.at.setFromMatrixPosition(statue.mesh.matrixWorld)
				statue.reach =
					longest(statue.name) * statue.mesh.matrixWorld.getMaxScaleOnAxis()
				statue.mesh.matrixAutoUpdate = false
			}
			group.matrixAutoUpdate = false
			places.set(id, { group, statues })
			root.add(group)
		},
		/**
		 * Chooses how finely each is shown; true when a newly carved one appears.
		 * `bound` is where the eye is flying to: that is carved on the way.
		 */
		update(eye: Vector3, bound = eye) {
			let next:
				| { name: PieceName; level: keyof Shapes; away: number }
				| undefined
			for (const { statues } of places.values())
				for (const { name, mesh, at, reach } of statues) {
					const away = at.distanceTo(eye)
					const seen = away < reach * SEEN
					const { rough, fine } = shapes.get(name) ?? {}
					const near = away < FINE_WITHIN
					const shape = (near && fine) || rough
					mesh.visible = seen && shape !== undefined
					if (shape) mesh.geometry = shape
					const soon = Math.min(away, at.distanceTo(bound))
					if (soon >= reach * SEEN) continue
					if (rough && (soon >= FINE_WITHIN || fine)) continue
					if (next && next.away < soon) continue
					next = { name, level: rough ? 'fine' : 'rough', away: soon }
				}
			if (next && !busy) void carve(next.name, next.level)
			const changed = arrived
			arrived = false
			return changed
		},
		dispose() {
			disposed = true
			carver?.terminate()
			for (const { rough, fine } of shapes.values()) {
				rough?.dispose()
				fine?.dispose()
			}
		},
	}
}
