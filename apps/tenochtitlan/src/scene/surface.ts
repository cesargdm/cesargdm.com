import type { ExpoWebGLRenderingContext } from 'expo-gl'
import type { NativeTouchEvent } from 'react-native'

type Listener = (event: Record<string, unknown>) => void

/**
 * Stands in for the canvas element that three.js and its camera controls
 * expect, and turns touches into the pointer events they listen for.
 */
export function createSurface(
	gl: ExpoWebGLRenderingContext,
	width: number,
	height: number,
) {
	const listeners = new Map<string, Set<Listener>>()
	const canvas = {
		width: gl.drawingBufferWidth,
		height: gl.drawingBufferHeight,
		clientWidth: width,
		clientHeight: height,
		style: {},
		getContext: () => gl,
		getBoundingClientRect: () => ({
			left: 0,
			top: 0,
			right: width,
			bottom: height,
			width,
			height,
		}),
		getRootNode: () => canvas,
		get ownerDocument() {
			return canvas
		},
		setAttribute() {},
		setPointerCapture() {},
		releasePointerCapture() {},
		hasPointerCapture: () => false,
		addEventListener(type: string, listener: Listener) {
			const set = listeners.get(type) ?? new Set()
			listeners.set(type, set.add(listener))
		},
		removeEventListener(type: string, listener: Listener) {
			listeners.get(type)?.delete(listener)
		},
	}
	let first: number | undefined
	return {
		canvas: canvas as unknown as HTMLCanvasElement,
		touch(
			type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
			touches: readonly NativeTouchEvent[],
		) {
			for (const touch of touches) {
				if (type === 'pointerdown') first ??= touch.identifier
				const event = {
					type,
					pointerId: touch.identifier,
					pointerType: 'touch',
					isPrimary: touch.identifier === first,
					button: 0,
					clientX: touch.locationX,
					clientY: touch.locationY,
					pageX: touch.locationX,
					pageY: touch.locationY,
					preventDefault() {},
				}
				for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
				if (
					type !== 'pointerdown' &&
					type !== 'pointermove' &&
					touch.identifier === first
				)
					first = undefined
			}
		},
	}
}
