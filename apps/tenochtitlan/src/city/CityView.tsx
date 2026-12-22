import { useAssets } from 'expo-asset'
import type { Ref } from 'react'
import { useEffect, useImperativeHandle, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { WebView } from 'react-native-webview'

import type { Order, Report } from './protocol'

export type Send = (order: Order) => void

/**
 * The city, drawn by a page so that it has WebGL on the graphics chip and
 * compiled JavaScript, which React Native's own engine lacks.
 */
export default function CityView({
	ref,
	onReport,
}: {
	ref: Ref<Send>
	/** `loaded` comes again when the system has taken the page's memory back. */
	onReport: (report: Report) => void
}) {
	const [files, trouble] = useAssets([require('../../assets/city.html')])
	const page = useRef<WebView<object>>(null)
	useImperativeHandle(ref, () => (order) => {
		page.current?.postMessage(JSON.stringify(order))
	})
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
				onReport(JSON.parse(nativeEvent.data) as Report)
			}}
			onContentProcessDidTerminate={() => {
				page.current?.reload()
			}}
			style={[StyleSheet.absoluteFill, s.page]}
			scrollEnabled={false}
			bounces={false}
			contentInsetAdjustmentBehavior="never"
			webviewDebuggingEnabled={__DEV__}
		/>
	)
}

const s = StyleSheet.create({ page: { backgroundColor: '#1c1813' } })
