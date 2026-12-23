import {
	Color,
	CustomBlending,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	OneFactor,
	OneMinusSrcAlphaFactor,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	SrcAlphaFactor,
	ZeroFactor,
} from 'three'
import type { DepthTexture } from 'three'

import { SMALL } from './device'
import { AIR } from './weather'

const DROPS = SMALL ? 2000 : 5000

/** Streaks that fall through a box carried along with the eye. */
export function createRain(
	time: { value: number },
	/** Of the picture it falls in front of. */
	depth: DepthTexture,
) {
	const plane = new PlaneGeometry(1, 1)
	const geometry = new InstancedBufferGeometry()
	geometry.index = plane.index
	geometry.setAttribute('position', plane.getAttribute('position'))
	geometry.setAttribute('uv', plane.getAttribute('uv'))
	geometry.setAttribute(
		'seed',
		new InstancedBufferAttribute(
			Float32Array.from({ length: DROPS * 3 }, () => Math.random()),
			3,
		),
	)
	const light = { value: new Color() }
	const material = new ShaderMaterial({
		uniforms: {
			uTime: time,
			uLit: light,
			uWind: AIR.uWind,
			uRain: AIR.uRain,
			uDepth: { value: depth },
		},
		transparent: true,
		depthTest: false,
		depthWrite: false,
		// Leaves alone the distances kept in alpha.
		blending: CustomBlending,
		blendSrc: SrcAlphaFactor,
		blendDst: OneMinusSrcAlphaFactor,
		blendSrcAlpha: ZeroFactor,
		blendDstAlpha: OneFactor,
		side: 2,
		vertexShader: /* glsl */ `
			attribute vec3 seed;
			uniform float uTime, uWind, uRain;
			varying vec2 vUv;
			varying float vFade;
			void main() {
				const vec3 BOX = vec3(18.0, 12.0, 18.0);
				vec3 fall = vec3(-uWind * 0.55, -9.5 - seed.y * 2.0, uWind * 0.25);
				vec3 off = mod(seed * BOX + fall * uTime - cameraPosition, BOX) - BOX * 0.5;
				vec3 at = cameraPosition + off;
				vec3 along = normalize(fall);
				float away = length(off);
				vec3 side = normalize(cross(along, off));
				at += along * position.y * 0.75 + side * position.x * (0.008 + away * 0.0011);
				vUv = uv;
				vFade = smoothstep(0.8, 2.5, away) * (1.0 - smoothstep(5.5, 8.8, away));
				gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
				if (seed.x > uRain) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
			}`,
		fragmentShader: /* glsl */ `
			uniform vec3 uLit;
			uniform sampler2D uDepth;
			varying vec2 vUv;
			varying float vFade;
			void main() {
				if (texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r < gl_FragCoord.z) discard;
				float body = (1.0 - abs(vUv.x * 2.0 - 1.0)) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
				gl_FragColor = vec4(uLit * 1.7 + 0.08, body * vFade * 0.45);
			}`,
	})
	const mesh = new Mesh(geometry, material)
	mesh.frustumCulled = false
	const scene = new Scene()
	scene.add(mesh)
	return {
		scene,
		light: light.value,
		dispose() {
			geometry.dispose()
			material.dispose()
		},
	}
}
