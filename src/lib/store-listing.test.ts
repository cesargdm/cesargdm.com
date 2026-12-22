import { describe, expect, test } from 'bun:test'

import { parseAppTarget } from './app-target'
import { parseAppStorePage, parsePlayStorePage } from './store-listing'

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

test('Play screenshots keep their orientation: the page stores [height, width]', () => {
	const app: unknown[] = []
	app[0] = ['WhatsApp']
	app[78] = [[[null, null, [1920, 1080], [null, null, 'https://img/shot']]]]
	const html = `<script>AF_initDataCallback({key: 'ds:5', hash: '1', data:${JSON.stringify([null, [null, null, app]])}, sideChannel: {}});</script>`

	expect(parsePlayStorePage(html, '', 'en').screenshots).toEqual([
		{ url: 'https://img/shot=h720-rw', width: 1080, height: 1920 },
	])
})

test("the editors' note among App Store reviews keeps its text and has no byline", () => {
	const page = {
		title: 'App',
		canonicalURL: '',
		lockup: { title: 'App' },
		shelfMapping: {
			informationRibbon: {
				items: [
					{
						key: 'editorsChoice',
						type: 'editorsChoice',
						accessibilityTitle: 'Editors’ Choice',
						content: {},
					},
				],
			},
			allProductReviews: {
				items: [{ review: { $kind: 'EditorsChoice', notes: 'A classic.' } }],
			},
		},
	}
	const html = `<script id="serialized-server-data">${JSON.stringify({ data: [{ data: page }] })}</script>`

	expect(parseAppStorePage(html).reviews).toEqual([
		{ title: 'Editors’ Choice', body: 'A classic.' },
	])
})
