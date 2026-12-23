import {
	AdditiveBlending,
	Color,
	CustomBlending,
	Group,
	HalfFloatType,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	OneFactor,
	OneMinusSrcAlphaFactor,
	OrthographicCamera,
	PlaneGeometry,
	RGBAFormat,
	Scene,
	ShaderMaterial,
	Vector2,
	WebGLRenderTarget,
} from 'three'
import type { Vector3, WebGLRenderer } from 'three'

import { NOISE } from './materials'
import type { Point } from './mesher'
import { AIR } from './weather'

/**
 * Temple fires never went out; people cook at dawn, noon and dusk; ovens and
 * workshops burn by day; torches from dusk to dawn.
 */
export const FIRE_KINDS = ['altar', 'hearth', 'oven', 'torch'] as const
export type FireKind = (typeof FIRE_KINDS)[number]
/** `size` is about how many metres the flames stand. */
export type Fire = { at: Point; size: number; kind: FireKind }

const MAP = 256
const SEGMENTS = 7

const BURNING = /* glsl */ `
	attribute vec4 aAt;
	attribute vec2 aKind;
	uniform float uHour, uFires, uTime;
	float during(float from, float to, float hour) {
		return smoothstep(from - 0.4, from + 0.4, hour) * (1.0 - smoothstep(to - 0.4, to + 0.4, hour));
	}
	float burning() {
		float hour = mod(uHour + (aKind.y - 0.5) * 1.8, 24.0);
		float lit = 1.0;
		if (aKind.x == 1.0)
			lit = 0.1 + 0.9 * max(during(4.8, 8.0, hour), max(
				during(16.6, 20.6, hour), during(11.0, 13.0, hour) * step(aKind.y, 0.5)));
		else if (aKind.x == 2.0) lit = 0.08 + 0.92 * during(6.5, 18.0, hour);
		else if (aKind.x == 3.0) lit = 1.0 - during(5.8, 18.0, hour);
		return lit * uFires;
	}
	float flicker() {
		float t = uTime * 7.0 + aKind.y * 90.0;
		return 0.86 + 0.09 * sin(t) + 0.05 * sin(t * 2.7 + 1.0);
	}`

export function createFires(time: { value: number }) {
	const uniforms = {
		uTime: time,
		uHour: { value: 12 },
		uFires: { value: 1 },
		uWind: AIR.uWind,
		uArea: AIR.uFireArea,
		/** Light that falls on smoke, and how thick the air is. */
		uLit: { value: new Color() },
		uFog: { value: 4.5e-5 },
		uView: { value: new Vector2(1, 1) },
	}
	const over = (plane: PlaneGeometry) => {
		const geometry = new InstancedBufferGeometry()
		geometry.index = plane.index
		geometry.setAttribute('position', plane.getAttribute('position'))
		geometry.instanceCount = 0
		return geometry
	}
	const card = over(new PlaneGeometry(2, 2))
	const ribbon = over(new PlaneGeometry(2, 1, 1, SEGMENTS))

	const flame = new ShaderMaterial({
		uniforms,
		transparent: true,
		depthWrite: false,
		blending: AdditiveBlending,
		vertexShader: /* glsl */ `
			${BURNING}
			uniform vec2 uView;
			uniform float uFog;
			varying vec2 vUv;
			varying vec2 vLife;
			void main() {
				vUv = position.xy;
				float lit = burning();
				vec4 eye = viewMatrix * vec4(aAt.xyz, 1.0);
				float away = max(-eye.z, 0.1);
				float tall = aAt.w * (0.25 + 0.75 * lit) * flicker();
				// Never finer than a pixel or two: dimmer instead.
				float least = away * uView.x * 1.3;
				float size = max(tall, least);
				vLife = vec2(aKind.y * 50.0, lit * min(1.0, tall * tall / (size * size) * 3.0)
					* exp(-away * uFog));
				eye.xy += vec2(position.x * 0.42 * size, (position.y * 0.62 + 0.45) * size);
				eye.z += 0.25 * aAt.w;
				gl_Position = projectionMatrix * eye;
				if (lit < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform float uTime;
			varying vec2 vUv;
			varying vec2 vLife;
			${NOISE}
			void main() {
				float up = vUv.y * 0.5 + 0.5;
				float lick = noise(vec2(vUv.x * 2.2 + vLife.x, up * 2.6 - uTime * 2.4 + vLife.x));
				float fine = noise(vec2(vUv.x * 5.0 - vLife.x, up * 5.0 - uTime * 4.1));
				float across = vUv.x + (lick - 0.5) * up * 0.9;
				float body = 1.0 - abs(across) / (0.62 * sqrt(max(0.0, 1.0 - up)) + 0.02);
				float heat = clamp(body * 1.5 - (fine * 0.7 + 0.15) * up, 0.0, 1.0) * smoothstep(0.0, 0.12, up);
				vec3 color = mix(vec3(1.0, 0.14, 0.015), vec3(1.0, 0.62, 0.2), heat);
				gl_FragColor = vec4(color * heat * (2.0 + 5.0 * heat) * vLife.y, 1.0);
			}`,
	})

	const smoke = new ShaderMaterial({
		uniforms,
		transparent: true,
		depthWrite: false,
		blending: CustomBlending,
		blendSrc: OneFactor,
		blendDst: OneMinusSrcAlphaFactor,
		side: 2,
		vertexShader: /* glsl */ `
			${BURNING}
			uniform float uWind, uFog;
			varying vec2 vUv;
			varying vec3 vLife;
			varying float vGlow;
			void main() {
				float lit = burning();
				float t = position.y + 0.5;
				vUv = vec2(position.x, t);
				bool oven = aKind.x == 2.0;
				float tall = (oven ? 16.0 : 7.0) + 13.0 * aAt.w;
				float blown = tall * min(0.9, 0.1 + 0.13 * uWind);
				float turn = 0.5 + 0.5 * sin(uTime * 0.05 + aKind.y * 2.0);
				vec2 lee = normalize(vec2(-1.0, 0.35 + 0.4 * turn));
				float sway = sin(t * 5.0 - uTime * 0.7 + aKind.y * 40.0) * t * tall * 0.035;
				float bend = pow(t, 1.6) * blown + sway;
				vec3 at = aAt.xyz + vec3(lee.x * bend, 0.3 * aAt.w + tall * t * (1.0 - 0.25 * t), lee.y * bend);
				float lean = 1.6 * pow(max(t, 0.001), 0.6) * blown;
				vec3 along = normalize(vec3(lee.x * lean, tall * (1.0 - 0.5 * t), lee.y * lean));
				vec3 toEye = cameraPosition - at;
				float away = length(toEye);
				vec3 side = normalize(cross(along, toEye / away) + vec3(1e-4));
				at += side * position.x * (0.12 + 0.3 * aAt.w + tall * 0.2 * t);
				gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
				float thick = aKind.x == 0.0 ? 0.75 : oven ? 1.5 : aKind.x == 1.0 ? 1.1 : 0.15;
				// Up close a column would hide the street it stands in.
				vLife = vec3(aKind.y * 60.0, tall,
					thick * lit * exp(-away * (uFog + 0.0003)) * smoothstep(2.0, 14.0, away));
				vGlow = lit * exp(-t * tall / (0.6 + aAt.w * 1.6));
				if (vLife.z < 0.01 || away > 4000.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform float uTime;
			uniform vec3 uLit;
			varying vec2 vUv;
			varying vec3 vLife;
			varying float vGlow;
			${NOISE}
			void main() {
				float t = vUv.y;
				float rise = t * vLife.y * 0.32 - uTime * 0.34;
				float wide = vUv.x * (0.6 + 1.5 * t);
				float puff = noise(vec2(wide * 1.7 + vLife.x, rise)) * 0.65
					+ noise(vec2(wide * 4.1 - vLife.x, rise * 2.3 + 7.0)) * 0.35;
				float edge = 1.0 - smoothstep(0.25, 1.0, abs(vUv.x) + (puff - 0.5) * 0.7);
				float body = edge * smoothstep(0.12 + 0.4 * t, 0.85, puff + 0.25)
					* smoothstep(0.0, 0.04, t) * pow(1.0 - t, 1.3);
				float alpha = clamp(body * vLife.z, 0.0, 0.9);
				vec3 color = uLit * (0.7 + 0.5 * puff) + vec3(1.0, 0.36, 0.09) * vGlow * 0.5;
				gl_FragColor = vec4(color * alpha, alpha);
			}`,
	})

	const splat = new ShaderMaterial({
		uniforms,
		depthTest: false,
		depthWrite: false,
		blending: CustomBlending,
		blendSrc: OneFactor,
		blendDst: OneFactor,
		vertexShader: /* glsl */ `
			${BURNING}
			uniform vec4 uArea;
			varying vec2 vOff;
			varying vec3 vFire;
			void main() {
				float reach = 5.0 + 22.0 * aAt.w;
				vOff = position.xy * reach;
				vFire = vec3(burning() * flicker() * 12.0 * pow(aAt.w, 1.6), reach, aAt.y + aAt.w * 0.6);
				gl_Position = vec4((aAt.xz + vOff - uArea.xy) / uArea.z * 2.0 - 1.0, 0.0, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			varying vec2 vOff;
			varying vec3 vFire;
			void main() {
				float far2 = dot(vOff, vOff);
				float edge = max(0.0, 1.0 - far2 / (vFire.y * vFire.y));
				float strength = vFire.x * edge * edge / (far2 + 0.6);
				gl_FragColor = strength * vec4(1.0, -vOff, vFire.z);
			}`,
	})

	const root = new Group()
	for (const [geometry, material, order] of [
		[ribbon, smoke, 5],
		[card, flame, 6],
	] as const) {
		const mesh = new Mesh(geometry, material)
		mesh.frustumCulled = false
		mesh.renderOrder = order
		root.add(mesh)
	}
	const map = new WebGLRenderTarget(MAP, MAP, {
		type: HalfFloatType,
		format: RGBAFormat,
		depthBuffer: false,
	})
	AIR.uFireMap.value = map.texture
	const above = new Scene()
	const splats = new Mesh(card, splat)
	splats.frustumCulled = false
	above.add(splats)
	const flat = new OrthographicCamera()

	const places = new Map<string | number, Fire[]>()
	let stale = false

	return {
		root,
		uniforms,
		/** Replaces the fires of a place. */
		set(place: string | number, fires: Fire[]) {
			if (!fires.length && !places.has(place)) return
			places.set(place, fires)
			stale = true
		},
		/** Takes in what changed, then draws the light they cast. */
		update(
			renderer: WebGLRenderer,
			target: Vector3,
			distance: number,
			dark: number,
		) {
			if (stale) {
				stale = false
				const all = [...places.values()].flat()
				const spots = new Float32Array(Math.max(1, all.length) * 4)
				const kinds = new Float32Array(Math.max(1, all.length) * 2)
				for (const [i, { at: spot, size, kind: name }] of all.entries()) {
					spots.set([...spot, size], i * 4)
					const seed = Math.sin(spot[0] * 12.99 + spot[2] * 78.23) * 43758.5
					kinds.set([FIRE_KINDS.indexOf(name), seed - Math.floor(seed)], i * 2)
				}
				for (const geometry of [card, ribbon]) {
					geometry.dispose()
					geometry.setAttribute('aAt', new InstancedBufferAttribute(spots, 4))
					geometry.setAttribute('aKind', new InstancedBufferAttribute(kinds, 2))
					geometry.instanceCount = all.length
				}
			}
			const wide = Math.min(1400, Math.max(110, distance * 2.6))
			const step = wide / MAP
			AIR.uFireArea.value.set(
				Math.round((target.x - wide / 2) / step) * step,
				Math.round((target.z - wide / 2) / step) * step,
				wide,
				dark * 2,
			)
			if (dark <= 0) return
			const before = renderer.getRenderTarget()
			renderer.setRenderTarget(map)
			renderer.setClearColor(0, 0)
			renderer.clear()
			renderer.render(above, flat)
			renderer.setRenderTarget(before)
		},
		dispose() {
			map.dispose()
			for (const item of [flame, smoke, splat, card, ribbon]) item.dispose()
		},
	}
}
