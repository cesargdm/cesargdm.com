import type { Assets } from '@city/scene'
import { decodeHeights, TERRAIN } from '@city/terrain'
import { Asset } from 'expo-asset'
import { File } from 'expo-file-system'

async function read(module: number) {
	const asset = await Asset.fromModule(module).downloadAsync()
	return new File(asset.localUri ?? asset.uri).bytes()
}

let loading: Promise<Assets> | undefined

export async function loadAssets() {
	loading ??= (async () => {
		const [near, far, surfaces] = await Promise.all([
			read(require('../../assets/city/near.bin')),
			read(require('../../assets/city/far.bin')),
			read(require('../../assets/city/surfaces.bin')),
		])
		return {
			near: decodeHeights(near.slice().buffer, TERRAIN.near.size),
			far: decodeHeights(far.slice().buffer, TERRAIN.far.size),
			surfaces,
		}
	})()
	return loading
}
