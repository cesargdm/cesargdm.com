import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	PMREMGenerator,
	Scene,
	ShaderMaterial,
	SphereGeometry,
	Vector3,
} from 'three'
import type { WebGLRenderer } from 'three'

import { GRID_AZIMUTH, ORIGIN } from '@/lib/tenochtitlan/geo'
import { TERRAIN } from '@/lib/tenochtitlan/terrain'

import { NOISE } from './materials'

const DEG = Math.PI / 180

/**
 * The sun on 8 November 1519 (18 November in today's calendar), when its
 * declination was about -19.2°. `hour` is local solar time.
 */
export function sunDirection(hour: number) {
	const latitude = ORIGIN[0] * DEG
	const declination = -19.2 * DEG
	const turn = (hour - 12) * 15 * DEG
	const up =
		Math.sin(latitude) * Math.sin(declination) +
		Math.cos(latitude) * Math.cos(declination) * Math.cos(turn)
	const east = -Math.cos(declination) * Math.sin(turn)
	const north =
		Math.cos(latitude) * Math.sin(declination) -
		Math.sin(latitude) * Math.cos(declination) * Math.cos(turn)
	const cos = Math.cos(GRID_AZIMUTH)
	const sin = Math.sin(GRID_AZIMUTH)
	return new Vector3(east * cos - north * sin, up, -north * cos - east * sin)
}

const mix = (a: string, b: string, t: number) =>
	new Color(a).lerp(new Color(b), t)

export function createEnvironment(renderer: WebGLRenderer, scene: Scene) {
	const sky = new ShaderMaterial({
		side: BackSide,
		depthWrite: false,
		fog: false,
		uniforms: {
			uSun: { value: new Vector3() },
			uZenith: { value: new Color() },
			uHorizon: { value: new Color() },
			uGlow: { value: new Color() },
			uGround: { value: new Color() },
			uTime: { value: 0 },
		},
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = position;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				gl_Position.z = gl_Position.w * 0.999999;
			}`,
		fragmentShader: /* glsl */ `
			uniform vec3 uSun, uZenith, uHorizon, uGlow, uGround;
			uniform float uTime;
			varying vec3 vDir;
			${NOISE}
			void main() {
				vec3 d = normalize(vDir);
				float up = max(d.y, 0.0);
				vec3 color = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, 3.2));
				float s = max(dot(d, uSun), 0.0);
				color += uGlow * (pow(s, 8.0) * 0.22 + pow(s, 64.0) * 0.35);
				if (d.y > 0.02) {
					vec2 p = d.xz / (d.y + 0.12) * 1.6 + uTime * 0.0015;
					float n = noise(p) * 0.5 + noise(p * 2.1 + 7.0) * 0.27
						+ noise(p * 4.3 + 3.0) * 0.15 + noise(p * 9.1) * 0.08;
					float cloud = smoothstep(0.52, 0.8, n) * smoothstep(0.02, 0.22, d.y);
					color = mix(color, uHorizon * 1.12 + uGlow * 0.12, cloud * 0.75);
				}
				color += uGlow * smoothstep(0.99985, 0.99995, dot(d, uSun)) * 12.0;
				color = mix(uGround, color, smoothstep(-0.03, 0.0, d.y));
				gl_FragColor = vec4(color, 1.0);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}`,
	})
	const domeGeometry = new SphereGeometry(1, 48, 24)
	const dome = new Mesh(domeGeometry, sky)
	dome.scale.setScalar(1000)
	dome.frustumCulled = false
	dome.renderOrder = -1
	scene.add(dome)

	const probeScene = new Scene()
	probeScene.add(new Mesh(domeGeometry, sky))
	const pmrem = new PMREMGenerator(renderer)

	const sun = new DirectionalLight()
	sun.castShadow = true
	sun.shadow.mapSize.setScalar(
		renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048,
	)
	scene.add(sun, sun.target)
	scene.fog = new FogExp2('white', 1.15e-5)

	const direction = new Vector3()
	let probe: ReturnType<PMREMGenerator['fromScene']> | undefined

	return {
		sky,
		dome,
		sun,
		setHour(hour: number) {
			direction.copy(sunDirection(hour))
			const height = direction.y
			const day = Math.min(1, Math.max(0, height / 0.45))
			const low = Math.min(1, Math.max(0, (height + 0.08) / 0.2))
			const uniforms = sky.uniforms as Record<string, { value: Color }>
			uniforms['uZenith']!.value.copy(
				mix('#2c3f66', '#2a63ad', day),
			).multiplyScalar(0.35 + 0.65 * low)
			uniforms['uHorizon']!.value.copy(
				mix('#d9b49a', '#bcd3e4', day),
			).multiplyScalar(0.3 + 0.7 * low)
			uniforms['uGlow']!.value.copy(
				mix('#ff8a45', '#fff0d0', day),
			).multiplyScalar(low)
			uniforms['uGround']!.value.copy(uniforms['uHorizon']!.value)
			sky.uniforms['uSun']!.value.copy(direction)

			sun.color.copy(mix('#ff9a55', '#fff1dc', Math.min(1, day * 1.4)))
			sun.intensity = 4.2 * low * (0.55 + 0.45 * day)
			;(scene.fog as FogExp2).color.copy(uniforms['uHorizon']!.value)

			// The sky is lit in display space by the shader's tone mapping, which
			// three skips when rendering to the probe's float target.
			probe?.dispose()
			probe = pmrem.fromScene(probeScene, 0.02)
			scene.environment = probe.texture
			scene.environmentIntensity = 0.75 + (1 - day) * 1.1
		},
		/** Fits the shadow map to what the camera is looking at. */
		aimSun(target: Vector3, reach: number) {
			const camera = sun.shadow.camera
			const texel = (reach * 2) / sun.shadow.mapSize.x
			const snap = texel * 16
			sun.target.position.set(
				Math.round(target.x / snap) * snap,
				Math.round(target.y / 4) * 4,
				Math.round(target.z / snap) * snap,
			)
			sun.position
				.copy(sun.target.position)
				.addScaledVector(direction, reach * 3)
			sun.target.updateMatrixWorld()
			if (camera.right !== reach) {
				camera.left = -reach
				camera.right = reach
				camera.top = reach
				camera.bottom = -reach
				camera.near = reach
				camera.far = reach * 5
				camera.updateProjectionMatrix()
				sun.shadow.normalBias = texel * 1.4
				sun.shadow.bias = -0.0002
			}
		},
		dispose() {
			probe?.dispose()
			pmrem.dispose()
			domeGeometry.dispose()
			sky.dispose()
			sun.dispose()
		},
	}
}

export function createWater(time: { value: number }) {
	const material = new MeshStandardMaterial({
		color: '#2b5a5c',
		roughness: 0.16,
		metalness: 0,
		envMapIntensity: 1.3,
	})
	material.onBeforeCompile = (shader) => {
		shader.uniforms['uTime'] = time
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
			.replace(
				'#include <project_vertex>',
				'#include <project_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				uniform float uTime;
				varying vec3 vWorld;
				${NOISE}
				float swell(vec2 p) {
					return noise(p * 0.35 + uTime * vec2(0.22, 0.13)) * 0.55
						+ noise(p * 0.9 - uTime * vec2(0.18, 0.31)) * 0.3
						+ noise(p * 2.3 + uTime * vec2(0.4, -0.3)) * 0.12;
				}`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				float away = length(vWorld - cameraPosition);
				float patches = noise(vWorld.xz * 0.0016) * 0.6 + noise(vWorld.xz * 0.006) * 0.4;
				diffuseColor.rgb *= 0.72 + 0.6 * patches;
				// The eastern lake was brackish and shallower.
				diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.25, 0.22),
					smoothstep(3500.0, 7000.0, vWorld.x) * 0.5);`,
			)
			.replace(
				'#include <roughnessmap_fragment>',
				// Distant ripples blur into a wide glitter instead of a mirror.
				'float roughnessFactor = roughness + 0.3 * (1.0 - exp(-away * 0.0004));',
			)
			.replace(
				'#include <lights_fragment_end>',
				`#include <lights_fragment_end>
				reflectedLight.directSpecular *= 0.1 + 0.9 * exp(-away * 0.0006);`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`float calm = 1.0 / (1.0 + away * 0.004);
				vec2 q = vWorld.xz;
				float e = 0.25 + away * 0.0015;
				float here = swell(q);
				vec3 ripple = normalize(vec3(
					(here - swell(q + vec2(e, 0.0))) / e * 0.42 * calm, 1.0,
					(here - swell(q + vec2(0.0, e))) / e * 0.42 * calm));
				normal = normalize((viewMatrix * vec4(ripple, 0.0)).xyz);`,
			)
	}
	const { half, center } = TERRAIN.far
	const water = new Mesh(new PlaneGeometry(half * 2, half * 2), material)
	water.position.set(center[0], 0, center[1])
	water.rotation.x = -Math.PI / 2
	water.receiveShadow = true
	return water
}
