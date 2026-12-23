/**
 * Bakes the valley relief to public/tenochtitlan/*.bin.
 * Run: bun scripts/tenochtitlan/bake-terrain.ts <tile-cache-dir>
 *
 * Source: Mapzen/AWS Terrain Tiles (SRTM, public domain). Each file is a gzip
 * of Int16 fifths of a metre relative to the lake surface, delta-coded along rows.
 */
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'

import sharp from 'sharp'

import type { LatLon, Vec2 } from '../../packages/tenochtitlan/geo'
import {
	inPolygon,
	LAKE_ELEVATION,
	project,
	unproject,
} from '../../packages/tenochtitlan/geo'
import { LAKE_SHORE } from '../../packages/tenochtitlan/lakes'
import type { TerrainPatch } from '../../packages/tenochtitlan/terrain'
import { encodeHeights, TERRAIN } from '../../packages/tenochtitlan/terrain'

const cache = process.argv[2] ?? '.tmp/dem'
await mkdir(cache, { recursive: true })
const SHORE = LAKE_SHORE.map(project)
const LAKEBED = -3
/** Modern fill and subsidence hide the old relief below this height. */
const LOWLAND = 18

const tiles = new Map<string, Promise<Uint8Array>>()
async function loadTile(z: number, x: number, y: number) {
	const path = `${cache}/${z}_${x}_${y}.png`
	if (!existsSync(path)) {
		const response = await fetch(
			`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
		)
		if (!response.ok) throw new Error(`${path}: ${response.status}`)
		await Bun.write(path, response)
	}
	return new Uint8Array(await sharp(path).removeAlpha().raw().toBuffer())
}

async function pixel(z: number, px: number, py: number) {
	const tx = Math.floor(px / 256)
	const ty = Math.floor(py / 256)
	const key = `${z}/${tx}/${ty}`
	let tile = tiles.get(key)
	if (!tile) tiles.set(key, (tile = loadTile(z, tx, ty)))
	const data = await tile
	const i = ((py - ty * 256) * 256 + (px - tx * 256)) * 3
	return data[i]! * 256 + data[i + 1]! + data[i + 2]! / 256 - 32768
}

async function elevation(z: number, [lat, lon]: LatLon) {
	const size = 256 * 2 ** z
	const x = ((lon + 180) / 360) * size - 0.5
	const y =
		((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * size -
		0.5
	const x0 = Math.floor(x)
	const y0 = Math.floor(y)
	const [a, b, c, d] = await Promise.all([
		pixel(z, x0, y0),
		pixel(z, x0 + 1, y0),
		pixel(z, x0, y0 + 1),
		pixel(z, x0 + 1, y0 + 1),
	])
	const fx = x - x0
	const fy = y - y0
	return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
}

async function bake(name: string, patch: TerrainPatch) {
	const { size, half, center, zoom } = patch
	const raw = new Float32Array(size * size)
	const wet = new Uint8Array(size * size)
	const lake = new Uint8Array(size * size)
	const step = (half * 2) / (size - 1)
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			const p: Vec2 = [center[0] - half + i * step, center[1] - half + j * step]
			const h = (await elevation(zoom, unproject(p))) - LAKE_ELEVATION
			raw[j * size + i] = h
			wet[j * size + i] = inPolygon(p, SHORE) ? 1 : 0
		}
	// A hill rises over a whole neighbourhood; a downtown tower, which SRTM
	// also records, over one or two samples.
	const reach = Math.round(140 / step)
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			let low = 0
			for (let dj = -reach; dj <= reach; dj++)
				for (let di = -reach; di <= reach; di++)
					if ((raw[(j + dj) * size + i + di] ?? 0) < LOWLAND) low++
			const hill = low < (reach * 2 + 1) ** 2 / 2
			lake[j * size + i] = wet[j * size + i] && !hill ? 1 : 0
		}
	const radius = Math.max(1, Math.round(300 / step))
	const out = new Float32Array(size * size)
	for (let j = 0; j < size; j++)
		for (let i = 0; i < size; i++) {
			const at = j * size + i
			if (lake[at]) {
				out[at] = LAKEBED
				continue
			}
			let sum = 0
			let count = 0
			for (let dj = -radius; dj <= radius; dj++)
				for (let di = -radius; di <= radius; di++) {
					const jj = j + dj
					const ii = i + di
					if (jj < 0 || ii < 0 || jj >= size || ii >= size) continue
					sum += raw[jj * size + ii]!
					count++
				}
			const keep = Math.min(1, Math.max(0, raw[at]! / LOWLAND))
			const smooth = Math.min(sum / count, LOWLAND)
			out[at] = Math.max(1.2, raw[at]! * keep + smooth * (1 - keep))
		}
	const packed = Bun.gzipSync(encodeHeights(out, size), { level: 9 })
	await Bun.write(`public/tenochtitlan/${name}.bin`, packed)
}

for (const [name, patch] of Object.entries(TERRAIN)) await bake(name, patch)
