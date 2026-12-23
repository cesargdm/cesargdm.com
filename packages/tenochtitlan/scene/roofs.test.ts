import { expect, test } from 'bun:test'

import { BoxGeometry } from 'three'

import { roofOver } from './roofs'

test('the camera is kept above a roof and not beside it', () => {
	const box = new BoxGeometry(10, 6, 4).toNonIndexed()
	expect(roofOver(box, 0, 0)).toBe(3)
	expect(roofOver(box, 40, 0)).toBe(0)
	expect(roofOver(box, 0, 40)).toBe(0)
})
