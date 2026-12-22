import type { Locale } from '@city/locale'
import { useAssets } from 'expo-asset'
import type { Ref } from 'react'
import { useEffect, useImperativeHandle, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'

import type { State } from '../game/sim'
import type { Order, Report } from './protocol'

export type CityHandle = { send: (order: Order) => void }

/**
 * The city, drawn by a page so that it has WebGL on the graphics chip and
 * compiled JavaScript, which React Native's own engine lacks.
 */
export default function CityView({
	ref,
	locale,
	state,
	onReport,
}: {
	ref: Ref<CityHandle>
	locale: Locale
	/** The game whose city to raise; the city of 1519 without one. */
	state: State | undefined
	/** `failed` also comes when the system takes the page's memory back. */
	onReport: (report: Report) => void
}) {
	const [files, trouble] = useAssets([require('../../assets/city.html')])
	const page = useRef<WebView<object>>(null)
	const loaded = useRef(false)
	const send = (order: Order) => {
		if (loaded.current) page.current?.postMessage(JSON.stringify(order))
	}
	useImperativeHandle(ref, () => ({ send }))
	useEffect(() => {
		send({ type: 'show', locale, ...(state && { state }) })
	}, [locale, state])
	useEffect(() => {
		if (trouble) onReport({ type: 'failed', message: trouble.message })
	}, [trouble])

	const uri = files?.[0]?.localUri
	if (!uri) return null
	return (
		<WebView<object>
			ref={page}
			source={{ uri }}
			originWhitelist={['file://*']}
			allowingReadAccessToURL={uri}
			onShouldStartLoadWithRequest={({ url }) => url.startsWith('file:')}
			onMessage={({ nativeEvent }) => {
				const report = JSON.parse(nativeEvent.data) as Report
				if (report.type === 'loaded') {
					loaded.current = true
					send({ type: 'show', locale, ...(state && { state }) })
				} else onReport(report)
			}}
			onContentProcessDidTerminate={() => {
				loaded.current = false
				onReport({ type: 'failed', message: 'terminated' })
				page.current?.reload()
			}}
			style={[StyleSheet.absoluteFill, { backgroundColor: '#1c1813' }]}
			scrollEnabled={false}
			bounces={false}
			contentInsetAdjustmentBehavior="never"
			webviewDebuggingEnabled={__DEV__}
		/>
	)
}
