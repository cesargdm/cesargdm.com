import { describe, expect, test } from 'bun:test'

import { parseOgTags } from '@/lib/og-preview'

describe('parseOgTags', () => {
	test('reads Open Graph tags and resolves relative URLs', () => {
		const html = `<head>
			<title>Fallback</title>
			<meta property="og:title" content="Tom &amp; Jerry&#39;s">
			<meta content='Desc' name='description'>
			<meta property="og:image" content="/og.png" />
			<meta name="theme-color" content="#123456">
			<link rel="shortcut icon" href="/icon.svg">
		</head>`

		expect(parseOgTags(html, 'https://example.com/a/b')).toEqual({
			url: 'https://example.com/a/b',
			title: "Tom & Jerry's",
			description: 'Desc',
			image: 'https://example.com/og.png',
			siteName: '',
			themeColor: '#123456',
			favicon: 'https://example.com/icon.svg',
		})
	})

	test('falls back to twitter tags, <title> and /favicon.ico', () => {
		const html = `<title>Page &mdash; title</title>
			<meta name="twitter:image" content="https://cdn.example.com/x.jpg">`

		const data = parseOgTags(html, 'https://example.com/')

		expect(data.title).toBe('Page — title')
		expect(data.image).toBe('https://cdn.example.com/x.jpg')
		expect(data.favicon).toBe('https://example.com/favicon.ico')
	})

	test('keeps ">" inside quoted attributes and decodes named references', () => {
		const html = `<meta property="og:title" content="Compare A > B">
			<meta property="og:description" content="Caf&eacute; &bull; Espa&ntilde;a &Aacute;">`

		const data = parseOgTags(html, 'https://example.com/')

		expect(data.title).toBe('Compare A > B')
		expect(data.description).toBe('Café • España Á')
	})

	test('the first occurrence of a tag wins', () => {
		const html = `<meta property="og:title" content="First">
			<meta property="og:title" content="Second">`

		expect(parseOgTags(html, 'https://example.com/').title).toBe('First')
	})
})
