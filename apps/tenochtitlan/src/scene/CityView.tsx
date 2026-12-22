import type { City } from '@city/city'
import { createScene } from '@city/scene'
import type { Pick, TenochtitlanScene, View as CameraView } from '@city/scene'
import type { ExpoWebGLRenderingContext } from 'expo-gl'
import { GLView } from 'expo-gl'
import { useEffect, useRef } from 'react'
import { PixelRatio, StyleSheet, useWindowDimensions, View } from 'react-native'

import { loadAssets } from './assets'
import { createSurface } from './surface'

/** Most rows of pixels to draw: the graphics chip fills them all each frame. */
const ROWS = 900

globalThis.ResizeObserver ??= class {
	observe() {}
	unobserve() {}
	disconnect() {}
}

export default function CityView({
	city,
	view,
	hour,
	onReady,
	onPick,
	onFrame,
	onError,
}: {
	city: City
	view: CameraView
	hour: number
	onReady?: (scene: TenochtitlanScene) => void
	onPick?: (pick: Pick) => void
	onFrame?: (seconds: number) => void
	onError: (error: unknown) => void
}) {
	const { width, height } = useWindowDimensions()
	const surface = useRef<ReturnType<typeof createSurface>>(undefined)
	const latest = useRef({ onReady, onPick, onFrame, onError })
	useEffect(() => {
		latest.current = { onReady, onPick, onFrame, onError }
	})
	const mounted = useRef(new AbortController())
	useEffect(() => {
		mounted.current = new AbortController()
		return () => {
			mounted.current.abort()
		}
	}, [])

	// expo-gl always draws at the screen's density, so a smaller view is scaled up.
	const scale = Math.min(1, ROWS / (height * PixelRatio.get()))
	const open = async (gl: ExpoWebGLRenderingContext) => {
		const { signal } = mounted.current
		try {
			const assets = await loadAssets()
			if (signal.aborted) return
			const made = createSurface(gl, width, height)
			surface.current = made
			const scene = await createScene(made.canvas, city, {
				hour,
				view,
				still: false,
				labels: [],
				pixelRatio: gl.drawingBufferWidth / width,
				onPick: (pick) => latest.current.onPick?.(pick),
				onFrame: (seconds) => latest.current.onFrame?.(seconds),
				onDrawn() {
					gl.endFrameEXP()
				},
				debug: __DEV__,
				assets,
			})
			if (signal.aborted) {
				scene.dispose()
				return
			}
			signal.addEventListener('abort', () => {
				scene.dispose()
			})
			latest.current.onReady?.(scene)
		} catch (error) {
			if (!signal.aborted) latest.current.onError(error)
		}
	}

	return (
		<View
			style={StyleSheet.absoluteFill}
			onTouchStart={({ nativeEvent }) => {
				surface.current?.touch('pointerdown', nativeEvent.changedTouches)
			}}
			onTouchMove={({ nativeEvent }) => {
				surface.current?.touch('pointermove', nativeEvent.changedTouches)
			}}
			onTouchEnd={({ nativeEvent }) => {
				surface.current?.touch('pointerup', nativeEvent.changedTouches)
			}}
			onTouchCancel={({ nativeEvent }) => {
				surface.current?.touch('pointercancel', nativeEvent.changedTouches)
			}}
		>
			<GLView
				pointerEvents="none"
				style={{
					position: 'absolute',
					width: width * scale,
					height: height * scale,
					transformOrigin: 'top left',
					transform: [{ scale: 1 / scale }],
				}}
				onContextCreate={(gl) => {
					void open(gl)
				}}
			/>
		</View>
	)
}
