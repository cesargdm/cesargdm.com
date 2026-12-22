import type { Assets } from '@tenochtitlan/scene'
import { decodeHeights, TERRAIN } from '@tenochtitlan/terrain'

async function read(name: string, signal: AbortSignal) {
	const response = await fetch(`/tenochtitlan/${name}`, { signal })
	if (!response.ok) throw new Error(`${name}: ${response.status}`)
	return response
}

async function heights(id: keyof typeof TERRAIN, signal: AbortSignal) {
	const { body } = await read(`${id}.bin`, signal)
	if (!body) throw new Error(`${id}.bin: empty`)
	const bytes = await new Response(
		body.pipeThrough(new DecompressionStream('gzip')),
	).arrayBuffer()
	return decodeHeights(bytes, TERRAIN[id].size)
}

async function surfaces(signal: AbortSignal) {
	const response = await read('surfaces.webp', signal)
	const image = await createImageBitmap(await response.blob())
	const context = new OffscreenCanvas(image.width, image.height).getContext(
		'2d',
	)!
	context.drawImage(image, 0, 0)
	const { data } = context.getImageData(0, 0, image.width, image.height)
	return new Uint8Array(data.buffer)
}

export async function loadAssets(signal: AbortSignal): Promise<Assets> {
	const [near, far, pixels] = await Promise.all([
		heights('near', signal),
		heights('far', signal),
		surfaces(signal),
	])
	return { near, far, surfaces: pixels }
}
