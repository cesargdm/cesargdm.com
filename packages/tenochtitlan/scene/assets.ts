import { decodeHeights, TERRAIN } from '../terrain'

import type { Assets } from './index'

type Name =
	| `${keyof typeof TERRAIN}.bin`
	| 'surfaces.webp'
	| 'leaves.webp'
	| 'clouds.webp'
type Read = (name: Name) => Promise<Response>

async function heights(id: keyof typeof TERRAIN, read: Read) {
	const { body } = await read(`${id}.bin`)
	if (!body) throw new Error(`${id}.bin: empty`)
	const bytes = await new Response(
		body.pipeThrough(new DecompressionStream('gzip')),
	).arrayBuffer()
	return decodeHeights(bytes, TERRAIN[id].size)
}

async function surfaces(read: Read) {
	const response = await read('surfaces.webp')
	const image = await createImageBitmap(await response.blob())
	const context = new OffscreenCanvas(image.width, image.height).getContext(
		'2d',
	)!
	context.drawImage(image, 0, 0)
	const { data } = context.getImageData(0, 0, image.width, image.height)
	return new Uint8Array(data.buffer)
}

const picture = async (name: Name, read: Read) =>
	createImageBitmap(await (await read(name)).blob(), {
		imageOrientation: 'flipY',
		premultiplyAlpha: 'none',
	})

/** Unpacks the files of `public/tenochtitlan`, wherever the host keeps them. */
export async function loadAssets(read: Read): Promise<Assets> {
	const [near, far, pixels, leaves, clouds] = await Promise.all([
		heights('near', read),
		heights('far', read),
		surfaces(read),
		picture('leaves.webp', read),
		picture('clouds.webp', read),
	])
	return { near, far, surfaces: pixels, leaves, clouds }
}
