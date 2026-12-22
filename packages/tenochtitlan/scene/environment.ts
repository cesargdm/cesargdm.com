import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	LinearFilter,
	Mesh,
	MirroredRepeatWrapping,
	MeshStandardMaterial,
	PlaneGeometry,
	PMREMGenerator,
	Scene,
	ShaderChunk,
	ShaderMaterial,
	SphereGeometry,
	Texture,
	Vector3,
} from 'three'
import type {
	Material,
	Matrix4,
	Object3D,
	PerspectiveCamera,
	WebGLRenderer,
} from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

import { GRID_AZIMUTH, ORIGIN } from '../geo'
import { TERRAIN } from '../terrain'

import { SMALL } from './device'
import { NOISE } from './materials'

const DEG = Math.PI / 180

/**
 * Three's fog, plus light scattered forward from the sun and a mist that lies
 * on the lake while the sun is low. The sun is the scene's only lamp, so its
 * own uniforms say where it stands.
 */
ShaderChunk.fog_pars_vertex = /* glsl */ `
	#ifdef USE_FOG
		varying vec3 vFogView;
	#endif`
ShaderChunk.fog_vertex = /* glsl */ `
	#ifdef USE_FOG
		vFogView = mvPosition.xyz;
	#endif`
ShaderChunk.fog_pars_fragment = /* glsl */ `
	#ifdef USE_FOG
		uniform vec3 fogColor;
		uniform float fogDensity;
		varying vec3 vFogView;
	#endif`
ShaderChunk.fog_fragment = /* glsl */ `
	#ifdef USE_FOG
		float fogDepth = length(vFogView);
		// Air thins out above the valley, so the far volcanoes stay in sight.
		float fogFactor = 0.85 * (1.0 - exp(-fogDensity * fogDepth));
		vec3 fogLight = fogColor;
		// Materials without light have no sun to read.
		#if NUM_DIR_LIGHTS > 0 && defined(RE_Direct)
			vec3 fogRay = vFogView / fogDepth;
			vec3 fogUp = viewMatrix[1].xyz;
			vec3 fogSun = directionalLights[0].direction;
			float lowSun = 1.0 - smoothstep(0.1, 0.5, dot(fogSun, fogUp));
			// Mist thins by e every 9 m up; its depth along the ray is exact.
			// Each end is worked out alone: from high up, a product of the two
			// powers is zero times infinity, and one such pixel blacks out the view.
			float eye = max(cameraPosition.y, 0.0) / 9.0;
			float rise = dot(fogRay, fogUp) * fogDepth / 9.0;
			float mist = 0.0009 * lowSun * fogDepth * (abs(rise) < 0.001
				? exp(-eye)
				: (exp(-eye) - exp(-max(eye + rise, -2.0))) / rise);
			fogFactor = 1.0 - (1.0 - fogFactor) * exp(-mist);
			float toSun = max(dot(fogRay, fogSun), 0.0);
			fogLight += directionalLights[0].color * (0.05 * toSun * toSun + 0.12 * pow(toSun, 12.0));
		#endif
		gl_FragColor.rgb = mix(gl_FragColor.rgb, fogLight, fogFactor);
	#endif`

/**
 * The sun on 8 November 1519 (18 November in today's calendar), when its
 * declination was about -19.2°. `hour` is local solar time.
 */
const NIGHT = new Color('#40547f')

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

export function createEnvironment(
	renderer: WebGLRenderer,
	scene: Scene,
	clouds: ImageBitmap,
) {
	const cover = new Texture(clouds)
	cover.flipY = false
	cover.wrapS = MirroredRepeatWrapping
	cover.minFilter = LinearFilter
	cover.generateMipmaps = false
	cover.needsUpdate = true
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
			uClouds: { value: cover },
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
			uniform sampler2D uClouds;
			varying vec3 vDir;
			void main() {
				vec3 d = normalize(vDir);
				float up = max(d.y, 0.0);
				vec3 color = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, 3.2));
				float s = max(dot(d, uSun), 0.0);
				color += uGlow * (pow(s, 8.0) * 0.22 + pow(s, 64.0) * 0.35);
				if (d.y > 0.0) {
					vec2 at = vec2(atan(d.z, d.x) / 3.14159 + uTime * 0.00004, asin(d.y) / 0.95);
					float white = texture2D(uClouds, at).r * smoothstep(1.0, 0.8, at.y);
					float thick = smoothstep(0.02, 0.5, white);
					vec3 shaded = mix(uHorizon, uZenith, 0.35) * 0.75;
					vec3 bright = uHorizon * 1.15 + uGlow * 0.55;
					vec3 cloud = mix(shaded, bright, white * white);
					// Thin edges glow when the sun is behind them.
					cloud += uGlow * pow(s, 6.0) * (1.0 - white) * 1.2;
					color = mix(color, cloud, thick * smoothstep(0.0, 0.09, d.y) * 0.92);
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
	// Last of the solid things, so only the sky that shows is worked out.
	dome.renderOrder = 1
	scene.add(dome)

	const probeScene = new Scene()
	probeScene.add(new Mesh(domeGeometry, sky))
	const pmrem = new PMREMGenerator(renderer)

	const sun = new DirectionalLight()
	sun.castShadow = true
	sun.shadow.mapSize.setScalar(SMALL ? 1536 : 4096)
	scene.add(sun, sun.target)
	scene.fog = new FogExp2('white', 4.5e-5)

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
			uniforms['uHorizon']!.value.copy(mix('#d9b49a', '#bcd3e4', day))
				.lerp(NIGHT, 1 - low)
				.multiplyScalar(0.3 + 0.7 * low)
			uniforms['uGlow']!.value.copy(
				mix('#ff8a45', '#fff0d0', day),
			).multiplyScalar(low)
			uniforms['uGround']!.value.copy(uniforms['uHorizon']!.value)
			sky.uniforms['uSun']!.value.copy(direction)

			sun.color.copy(mix('#ff9a55', '#fff1dc', Math.min(1, day * 1.4)))
			sun.intensity = 7.5 * low * (0.55 + 0.45 * day)
			// A full moon stands opposite the sun and takes over once it is down.
			const moon = Math.min(1, Math.max(0, (-height - 0.1) / 0.2))
			if (moon) {
				direction.negate()
				sun.color.set('#9fb8ea')
				sun.intensity = 0.9 * moon
			}
			// Haze over the lake is greyer than the sky it meets.
			;(scene.fog as FogExp2).color
				.copy(uniforms['uHorizon']!.value)
				.lerp(mix('#6f7580', '#a9b4bf', day), 0.35 * low)

			// The sky is lit in display space by the shader's tone mapping, which
			// three skips when rendering to the probe's float target.
			probe?.dispose()
			probe = pmrem.fromScene(probeScene, 0.02)
			scene.environment = probe.texture
			scene.environmentIntensity = 0.55 + (1 - day) * (0.3 + 1.9 * moon)
		},
		/** Fits the shadow map to what the camera is looking at; returns its view. */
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
			sun.updateMatrixWorld()
			sun.shadow.updateMatrices(sun)
			return sun.shadow.getFrustum()
		},
		dispose() {
			probe?.dispose()
			pmrem.dispose()
			domeGeometry.dispose()
			sky.dispose()
			cover.dispose()
			sun.dispose()
		},
	}
}

/** Metres above the lake at which its mirror has faded out. */
const MIRROR_TOP = 140

export function createWater(time: { value: number }) {
	const { half, center } = TERRAIN.far
	const water = new Reflector(new PlaneGeometry(half * 2, half * 2), {
		textureWidth: 512,
		textureHeight: 288,
		multisample: 0,
	})
	const reflected = {
		uMirror: { value: 0 },
		uImage: { value: water.getRenderTarget().texture },
		uImageAt: (water.material as ShaderMaterial).uniforms['textureMatrix'] as {
			value: Matrix4
		},
	}
	;(water.material as ShaderMaterial).dispose()
	const drawMirror = water.onBeforeRender.bind(water)
	let frame = 0
	// oxlint-disable-next-line no-empty-function -- the mirror is drawn by hand, before the picture
	water.onBeforeRender = () => {}
	/**
	 * Draws what the lake mirrors, before the picture is begun. Every other
	 * frame: the image keeps the matrix it was drawn with, so the ripples hide
	 * the lag. `unseen` is too fine to show in it.
	 */
	const reflect = (
		renderer: WebGLRenderer,
		scene: Scene,
		camera: PerspectiveCamera,
		unseen: Object3D[],
	) => {
		const strength = SMALL
			? 0
			: Math.min(1, Math.max(0, 1.6 * (1 - camera.position.y / MIRROR_TOP)))
		reflected.uMirror.value = strength
		if (!strength || frame++ % 2) return
		const shown = unseen.filter((object) => object.visible)
		for (const object of shown) object.visible = false
		drawMirror(
			renderer,
			scene,
			camera,
			water.geometry,
			water.material as Material,
			null as never,
		)
		for (const object of shown) object.visible = true
	}
	const material = new MeshStandardMaterial({
		color: '#42524a',
		roughness: 0.1,
		metalness: 0,
	})
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, reflected, { uTime: time })
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nvarying vec3 vWorld;\nvarying vec4 vImage;\nuniform mat4 uImageAt;',
			)
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
				vImage = uImageAt * vec4(transformed, 1.0);`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				uniform float uTime;
				uniform float uMirror;
				uniform sampler2D uImage;
				varying vec3 vWorld;
				varying vec4 vImage;
				${NOISE}
				// Each octave is turned against the last so no grid shows, and
				// fades out before it is finer than a pixel.
				vec2 ripples(vec2 p, float away) {
					const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);
					vec2 slope = vec2(0.0);
					mat2 basis = mat2(1.0);
					float scale = 0.11;
					for (int i = 0; i < 4; i++) {
						basis = TURN * basis;
						float fade = 1.0 / (1.0 + away * scale * 0.012);
						vec2 q = basis * p * scale + uTime * vec2(0.23, 0.17) * (1.0 + float(i) * 0.4);
						float here = noise(q);
						vec2 d = vec2(noise(q + vec2(0.12, 0.0)) - here, noise(q + vec2(0.0, 0.12)) - here) / 0.12;
						slope += d * basis * fade * (i == 0 ? 0.035 : 0.05);
						scale *= 2.7;
					}
					return slope;
				}`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				float away = length(vWorld - cameraPosition);
				vec2 drift = mat2(0.8, 0.6, -0.6, 0.8) * vWorld.xz;
				float patches = noise(drift * 0.0016) * 0.6 + noise(vWorld.xz * 0.0071) * 0.4;
				diffuseColor.rgb *= 0.75 + 0.5 * patches;
				// The eastern lake was brackish and shallower.
				diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.15, 0.12),
					smoothstep(2500.0, 7000.0, vWorld.x + (patches - 0.5) * 2500.0) * 0.7);
				// Slicks and breeze-ruffled reaches.
				float breeze = smoothstep(0.3, 0.7, noise(drift * vec2(0.004, 0.013) + uTime * 0.01));
				breeze = mix(breeze, 0.5, 1.0 - exp(-away * 0.0004));`,
			)
			.replace(
				'#include <roughnessmap_fragment>',
				// Distant ripples blur into a wide glitter instead of a mirror.
				'float roughnessFactor = roughness + 0.08 * breeze + 0.24 * (1.0 - exp(-away * 0.0005));',
			)
			.replace(
				'#include <lights_fragment_end>',
				`#include <lights_fragment_end>
				reflectedLight.directSpecular *= 0.15 + 0.85 * exp(-away * 0.0004);
				// Silty water greys the sky it mirrors.
				reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular,
					vec3(dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1))), 0.3);
				if (uMirror > 0.0) {
					vec2 at = vImage.xy / vImage.w - slope * vec2(0.35, 0.9);
					vec3 image = texture2D(uImage, clamp(at, 0.002, 0.998)).rgb;
					float graze = 0.03 + 0.97 * pow(1.0 - saturate(dot(normal, geometryViewDir)), 5.0);
					reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular,
						image * graze, uMirror * (1.0 - 0.5 * breeze));
				}`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`vec2 slope = ripples(vWorld.xz, away) * (0.55 + 0.75 * breeze);
				normal = normalize((viewMatrix * vec4(-slope.x, 1.0, -slope.y, 0.0)).xyz);`,
			)
	}
	water.material = material
	water.position.set(center[0], 0, center[1])
	water.rotation.x = -Math.PI / 2
	water.receiveShadow = true
	return Object.assign(water, { reflect })
}
