import { Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import type { Material } from 'three'

import { random, TOP } from '@/lib/tenochtitlan/city'
import type { TravelMode, World } from '@/lib/tenochtitlan/world'

import { CANOE, PERSON } from './models'

const UP = new Vector3(0, 1, 0)
const CLOTH = ['#f3ead6', '#e6d5b8', '#fffaf0', '#b9492f', '#3c7f94', '#d9a441']

type Agent = {
	from: number
	edge: number
	along: number
	speed: number
	aside: number
}

/** People and canoes wandering the network at random; they decide nothing. */
export function createTraffic(
	world: World,
	mode: TravelMode,
	count: number,
	material: Material,
) {
	const rand = random(mode === 'walk' ? 3 : 4)
	const model = mode === 'walk' ? PERSON : CANOE
	const mesh = new InstancedMesh(model.geometry, material, count)
	mesh.frustumCulled = false
	const starts = world.nodes.filter(
		(node) =>
			world.edges[node.id]!.some((edge) => edge.lanes[mode]) &&
			Math.hypot(node.x + 300, node.z + 300) < 4200,
	)
	const choose = (node: number, avoid: number) => {
		const options = world.edges[node]!.flatMap((edge, i) =>
			edge.lanes[mode] ? [{ i, to: edge.to }] : [],
		)
		const onward = options.filter((option) => option.to !== avoid)
		const list = onward.length ? onward : options
		return list[Math.floor(rand() * list.length)]!.i
	}
	const agents: Agent[] = Array.from({ length: count }, (_, i) => {
		const node = starts[Math.floor(rand() * starts.length)]!.id
		mesh.setColorAt(i, new Color(CLOTH[Math.floor(rand() * CLOTH.length)]))
		return {
			from: node,
			edge: choose(node, -1),
			along: rand(),
			speed: (mode === 'walk' ? 1.1 : 1.5) + rand() * 0.6,
			aside: (rand() - 0.5) * 3,
		}
	})

	const matrix = new Matrix4()
	const position = new Vector3()
	const turn = new Quaternion()
	const scale = new Vector3(1, 1, 1)
	const step = (seconds: number) => {
		for (const [i, agent] of agents.entries()) {
			let edge = world.edges[agent.from]![agent.edge]!
			agent.along += (agent.speed * seconds) / edge.length
			if (agent.along >= 1) {
				const arrived = edge.to
				agent.edge = choose(arrived, agent.from)
				agent.from = arrived
				agent.along = 0
				edge = world.edges[arrived]![agent.edge]!
			}
			const a = world.nodes[agent.from]!
			const b = world.nodes[edge.to]!
			const lane = edge.lanes[mode]!
			const dx = (b.x - a.x) / edge.length
			const dz = (b.z - a.z) / edge.length
			position.set(
				a.x + (b.x - a.x) * agent.along + lane[0] - dz * agent.aside,
				mode === 'walk' ? TOP.street : 0,
				a.z + (b.z - a.z) * agent.along + lane[1] + dx * agent.aside,
			)
			turn.setFromAxisAngle(UP, Math.atan2(-dz, dx))
			mesh.setMatrixAt(i, matrix.compose(position, turn, scale))
		}
		mesh.instanceMatrix.needsUpdate = true
	}
	step(0)
	return { mesh, step }
}
