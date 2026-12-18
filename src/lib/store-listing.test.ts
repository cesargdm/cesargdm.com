import { describe, expect, test } from 'bun:test'

import { parseAppTarget } from './store-listing'

describe('parseAppTarget', () => {
	test.each([
		[
			'https://apps.apple.com/mx/app/facebook/id284882215',
			'apple',
			'284882215',
		],
		['apps.apple.com/us/app/id284882215?l=es', 'apple', '284882215'],
		['https://itunes.apple.com/app/id284882215', 'apple', '284882215'],
		['id284882215', 'apple', '284882215'],
		['284882215', 'apple', '284882215'],
		[
			'https://play.google.com/store/apps/details?id=com.facebook.katana&hl=es',
			'google',
			'com.facebook.katana',
		],
		['com.facebook.katana', 'google', 'com.facebook.katana'],
	])('%s', (input, store, id) => {
		expect(parseAppTarget(input)).toEqual({ store, id } as never)
	})

	test.each([
		'',
		'facebook',
		'apps.apple.com',
		'play.google.com',
		'https://apps.apple.com/mx/app/facebook',
		'https://play.google.com/store/apps/details',
		'https://example.com/id284882215',
		'https://play.google.com/store/apps/details?id=../etc',
	])('rejects %p', (input) => {
		expect(parseAppTarget(input)).toBeUndefined()
	})
})
