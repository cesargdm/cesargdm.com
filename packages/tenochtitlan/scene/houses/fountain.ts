import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three'

import { PAINT } from '../kit'
import type { HouseModel } from '../kit'
import type { Mesher } from '../mesher'

import { ware } from './wares'

type P = [number, number, number]

const C = {
	paving: '#bfae8d',
	lime: '#e9e1d0',
	wet: '#8d806a',
	stone: '#a89c8b',
	red: '#96382a',
	water: '#3f7f93',
	foam: '#b9d3d4',
	mud: '#4a3d30',
	clay: '#a9603c',
	clayDark: '#6e4330',
	reed: '#87a04a',
}

/** A pole, strap or stream between two points. */
function beam(
	m: Mesher,
	a: P,
	b: P,
	r: number,
	color: string,
	sides = 3,
	tip = r,
) {
	const from = new Vector3(...a)
	const dir = new Vector3(...b).sub(from)
	const length = dir.length()
	const e = new Euler().setFromQuaternion(
		new Quaternion().setFromUnitVectors(
			new Vector3(0, 1, 0),
			dir.clone().normalize(),
		),
	)
	const mid = from.addScaledVector(dir, 0.5)
	const g = new CylinderGeometry(tip, r, length, sides, 1, true)
	m.add(g, [mid.x, mid.y, mid.z], color, { turn: [e.x, e.y, e.z] })
	g.dispose()
}

/** A stone rim `len` long, limed, with a red band and a flagged coping. */
function rim(m: Mesher, x: number, z: number, len: number, angle: number) {
	m.at(x, 0, z, angle, () => {
		m.box([0, 0, 0], [len, 0.62, 0.3], C.lime)
		m.box([0, 0.06, 0], [len + 0.04, 0.16, 0.36], C.red)
		m.made('stone', () =>
			m.box([0, 0.62, 0], [len + 0.08, 0.12, 0.42], C.stone),
		)
	})
}

/** Where the overflow leaves: a low sill, then a stone gutter to `end`. */
function overflow(m: Mesher, x: number, z: number, end: number) {
	m.box([x, 0, z], [0.5, 0.5, 0.3], C.lime)
	beam(m, [x, 0.55, z - 0.1], [x, 0.09, z + 0.32], 0.07, C.water)
	const len = end - z - 0.15
	const mid = z + 0.15 + len / 2
	m.box([x, 0.04, mid], [0.3, 0.04, len], C.water)
	m.made('stone', () => {
		for (const s of [-1, 1])
			m.box([x + s * 0.22, 0, mid], [0.14, 0.16, len], C.stone)
	})
}

/**
 * The branch of the aqueduct: a limed channel on stone piers, ending in a
 * hollowed log. Runs `len` along its own +x, pouring at x = 0.
 */
function conduit(m: Mesher, x: number, z: number, angle: number, len: number) {
	m.at(x, 0, z, angle, () => {
		const start = 1
		const run = len - start
		const mid = start + run / 2
		m.made('stone', () => {
			for (const px of [start + 0.25, len - 0.3])
				m.frustum([px, 0, 0], [0.6, 0.8], [0.45, 0.62], 1.2, C.stone)
		})
		m.box([mid, 1.2, 0], [run, 0.16, 0.66], C.lime)
		for (const s of [-1, 1])
			m.box([mid, 1.36, s * 0.26], [run, 0.24, 0.14], C.lime)
		m.box([mid, 1.36, 0], [run - 0.06, 0.14, 0.36], C.water)
		m.made('timber', () => {
			m.box([0.65, 1.3, 0], [1.3, 0.1, 0.34], PAINT.timber)
			for (const s of [-1, 1])
				m.box([0.65, 1.4, s * 0.14], [1.3, 0.12, 0.08], PAINT.timber)
		})
		m.box([0.66, 1.4, 0], [1.3, 0.05, 0.18], C.water)
		// The falling stream and its splash.
		beam(m, [0, 1.43, 0], [-0.2, 1.05, 0], 0.06, C.water, 4)
		beam(m, [-0.2, 1.05, 0], [-0.29, 0.56, 0], 0.06, C.water, 4, 0.08)
		m.round([-0.29, 0.56, 0], 0.28, 0.08, 0.04, C.foam, { sides: 7 })
	})
}

/** A dugout along x with water jars standing in it. */
function canoe(m: Mesher, x: number, z: number, length: number) {
	const ring = (l: number, w: number, y: number): P[] => [
		[-l / 2, y, 0],
		[-l * 0.32, y, -w / 2],
		[l * 0.32, y, -w / 2],
		[l / 2, y, 0],
		[l * 0.32, y, w / 2],
		[-l * 0.32, y, w / 2],
	]
	m.at(x, 0.05, z, 0, () => {
		m.made('timber', () => {
			const low = ring(length * 0.86, 0.55, 0)
			const out = ring(length, 0.95, 0.5)
			const inner = ring(length - 0.3, 0.76, 0.5)
			const floor = ring(length * 0.8, 0.45, 0.12)
			for (let i = 0; i < 6; i++) {
				const j = (i + 1) % 6
				m.face([low[j]!, low[i]!, out[i]!, out[j]!], PAINT.timber)
				m.face([floor[i]!, floor[j]!, inner[j]!, inner[i]!], PAINT.dark)
				m.face([out[j]!, out[i]!, inner[i]!, inner[j]!], PAINT.timber)
			}
			m.face([...floor].reverse(), PAINT.dark)
		})
		for (let i = 0; i < 4; i++)
			ware(m, 'cantaro', [(i - 1.5) * 0.55, 0.17, 0], {
				h: 0.45,
				fill: C.water,
			})
		beam(
			m,
			[-length * 0.42, 0.56, -0.3],
			[length * 0.42, 0.6, 0.36],
			0.035,
			PAINT.timber,
		)
	})
}

/** Paved lot with a muddy landing and mooring stakes at the back. */
function lot(m: Mesher) {
	m.made('stone', () => m.box([0, 0, -0.9], [8, 0.06, 6.2], C.paving))
	m.made('earth', () => m.box([0, 0, 3.1], [8, 0.05, 1.8], C.mud))
	m.made('timber', () => {
		for (const x of [-3.7, -1.9, 1.9, 3.7])
			beam(m, [x, 0, 2.4], [x, 0.55, 2.4], 0.08, PAINT.timber, 5)
	})
}

function jars(
	m: Mesher,
	spots: readonly (readonly [number, number, number])[],
) {
	for (const [x, z, s] of spots)
		ware(m, s > 1 ? 'tinaja' : 'cantaro', [x, 0.06, z], {
			h: 0.55 * s,
			fill: C.water,
		})
}

function rectangular(m: Mesher, w: number, z0: number, z1: number) {
	const cz = (z0 + z1) / 2
	const gap = 0.25
	rim(m, 0, z0, w + 0.3, 0)
	for (const s of [-1, 1]) {
		rim(m, (s * w) / 2, cz, z1 - z0 - 0.3, Math.PI / 2)
		const len = w / 2 - gap + 0.15
		rim(m, s * (gap + len / 2), z1, len, 0)
	}
	m.box([0, 0, cz], [w - 0.3, 0.55, z1 - z0 - 0.3], C.water)
	// Splashed, dark paving round the basin.
	m.made('stone', () =>
		m.box([0, 0.06, cz], [w + 1, 0.015, z1 - z0 + 1], C.wet),
	)
}

export const fountain: HouseModel = {
	w: 8,
	d: 8,
	variants: [
		// A long basin fed from the east, a canoe loading behind.
		(m) => {
			lot(m)
			rectangular(m, 3.6, -0.6, 1.5)
			overflow(m, 0, 1.5, 2.5)
			conduit(m, 1.2, 0.3, 0, 2.75)
			canoe(m, -0.9, 3.2, 4)
			jars(m, [
				[-0.9, -1.2, 0.85],
				[1.6, 2.5, 0.95],
				[0.5, -1.05, 1],
				[1.05, -1.15, 0.8],
				[-2.9, 1.3, 1.2],
				[-3.3, 0.7, 0.9],
				[2.6, 1.6, 1],
			])
		},
		// A round basin fed from the west, a reed shade over the full jars.
		(m) => {
			lot(m)
			const r = 1.5
			const z = 0.5
			const n = 10
			for (let i = 0; i < n; i++) {
				const a = (i / n) * Math.PI * 2
				// Side 2 is the sill of the overflow, at the back.
				if (i !== 0)
					rim(
						m,
						Math.sin(a) * r,
						z + Math.cos(a) * r,
						2 * r * Math.tan(Math.PI / n) + 0.04,
						a,
					)
			}
			m.round([0, 0, z], r, r, 0.55, C.water, { sides: n })
			m.made('stone', () =>
				m.round([0, 0.04, z], r + 0.6, r + 0.6, 0.035, C.wet, { sides: n }),
			)
			overflow(m, 0, z + r, 2.6)
			conduit(m, -1, z, Math.PI, 2.95)
			m.made('timber', () => {
				for (const x of [1.95, 3.75])
					for (const pz of [-0.5, 1.7])
						beam(m, [x, 0, pz], [x, 2.05, pz], 0.08, PAINT.timber, 4)
			})
			m.made('thatch', () =>
				m.box([2.85, 2.05, 0.6], [2.15, 0.14, 2.55], PAINT.thatch),
			)
			jars(m, [
				[2.3, -0.1, 1.2],
				[3.1, 0, 1],
				[3.4, 0.8, 1.2],
				[2.6, 1.2, 0.9],
				[-2.3, -0.5, 1],
			])
			canoe(m, 1.2, 3.2, 4.2)
		},
		// The channel crosses the landing; two canoes wait beside it.
		(m) => {
			lot(m)
			rectangular(m, 3, -0.7, 1.4)
			overflow(m, -0.9, 1.4, 2.5)
			conduit(m, 0, 0.55, -Math.PI / 2, 3.35)
			canoe(m, -2.2, 3.2, 3.2)
			canoe(m, 2.2, 3.2, 3.2)
			jars(m, [
				[2.1, 0.8, 1],
				[2.5, 1.3, 1.2],
				[3.1, 1, 0.9],
				[-2.7, -0.4, 1],
			])
			m.made('plant', () => m.box([3, 0.06, -0.5], [1, 0.05, 0.7], C.reed))
		},
	],
	plain(m) {
		m.box([0, 0, 0.45], [3.6, 0.7, 2.3], C.lime, { top: C.water })
		m.box([2.6, 0, 0.4], [2.7, 1.55, 0.6], C.lime, { top: C.water })
		m.made('timber', () => m.box([-0.5, 0, 3.2], [4, 0.5, 0.8], PAINT.timber))
	},
	zones: [
		{
			x: 0,
			z: -2.85,
			w: 6.4,
			d: 1.8,
			y: 0.06,
			people: 5,
			mix: { woman: 3, porter: 2 },
			still: 0.6,
		},
	],
}
