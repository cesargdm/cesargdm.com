import {
	BackSide,
	Color,
	DirectionalLight,
	FogExp2,
	LinearFilter,
	MathUtils,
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
import { AIR, declination, FIRELIGHT, moonAge } from './weather'
import type { Weather } from './weather'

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

const NIGHT = new Color('#40547f')
const clamp = (x: number) => MathUtils.clamp(x, 0, 1)

/**
 * Where something `north` degrees off the equator stands at an hour of its
 * own: the sun's is local solar time, the moon's lags by its age.
 */
function aloft(hour: number, north: number) {
	const latitude = ORIGIN[0] * DEG
	const tilt = north * DEG
	const turn = (hour - 12) * 15 * DEG
	const up =
		Math.sin(latitude) * Math.sin(tilt) +
		Math.cos(latitude) * Math.cos(tilt) * Math.cos(turn)
	const east = -Math.cos(tilt) * Math.sin(turn)
	const ahead =
		Math.cos(latitude) * Math.sin(tilt) -
		Math.sin(latitude) * Math.cos(tilt) * Math.cos(turn)
	const cos = Math.cos(GRID_AZIMUTH)
	const sin = Math.sin(GRID_AZIMUTH)
	return new Vector3(east * cos - ahead * sin, up, -ahead * cos - east * sin)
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
			uMoon: { value: new Vector3() },
			/** Share of the night, of cloud, of the moon lit, and of an eclipse. */
			uNight: { value: 0 },
			uCloud: { value: 0 },
			uPhase: { value: 1 },
			uEclipse: { value: 0 },
			uFlash: { value: 0 },
			uTurn: { value: 0 },
		},
		vertexShader: /* glsl */ `
			varying vec3 vDir;
			void main() {
				vDir = position;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				gl_Position.z = gl_Position.w * 0.999999;
			}`,
		fragmentShader: /* glsl */ `
			uniform vec3 uSun, uMoon, uZenith, uHorizon, uGlow, uGround;
			uniform float uTime, uNight, uCloud, uPhase, uEclipse, uFlash, uTurn;
			uniform sampler2D uClouds;
			varying vec3 vDir;
			${NOISE}
			vec3 stars(vec3 d) {
				float c = cos(uTurn), s = sin(uTurn);
				// They wheel round the pole, 19 degrees up in the north.
				const vec3 POLE = vec3(-0.12, 0.33, -0.936);
				vec3 q = d * c + cross(POLE, d) * s + POLE * dot(POLE, d) * (1.0 - c);
				vec3 grid = q * 130.0;
				vec3 cell = floor(grid);
				float pick = hash(cell.xy + cell.z * 17.3);
				vec3 in3 = fract(grid) - 0.5
					- 0.5 * (vec3(hash(cell.yz + 3.1), hash(cell.zx + 5.7), hash(cell.xy + 9.2)) - 0.5);
				float bright = pow(hash(cell.yx + cell.z * 3.7), 7.0) * 3.2 + 0.25;
				float star = step(0.93, pick) * smoothstep(0.3, 0.02, length(in3)) * bright;
				vec3 tint = mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.83, 1.0), hash(cell.zy));
				float band = dot(q, normalize(vec3(0.62, 0.42, 0.66)));
				float dust = noise(q.xy * 7.0 + q.z * 5.0) * 0.6 + noise(q.yz * 19.0 + q.x * 11.0) * 0.4;
				float milk = exp(-band * band * 26.0) * smoothstep(0.2, 0.8, dust);
				return tint * star * 0.55 + vec3(0.6, 0.68, 0.9) * milk * 0.085;
			}
			void main() {
				vec3 d = normalize(vDir);
				float up = max(d.y, 0.0);
				vec3 color = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, 3.2));
				float s = max(dot(d, uSun), 0.0);
				color += uGlow * (pow(s, 8.0) * 0.22 + pow(s, 64.0) * 0.35) * (1.0 - 0.8 * uCloud);
				float m = dot(d, uMoon);
				if (uNight > 0.0 && d.y > -0.02) {
					color += stars(d) * uNight * smoothstep(0.0, 0.25, d.y) * (1.0 - 0.75 * uPhase * smoothstep(-0.4, 1.0, m));
				}
				if (m > 0.0 && uMoon.y > -0.1) {
					color += vec3(0.42, 0.5, 0.66) * (pow(m, 900.0) * 0.5 + pow(m, 40.0) * 0.07) * uPhase * uNight;
					vec3 across = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
					vec2 disc = vec2(dot(d, across), dot(d, cross(across, uMoon))) / 0.0085;
					float r2 = dot(disc, disc);
					if (r2 < 1.0) {
						// Lit by the sun as the ball it is.
						vec3 ball = across * disc.x + cross(across, uMoon) * disc.y - uMoon * sqrt(1.0 - r2);
						float lit = smoothstep(-0.05, 0.12, dot(ball, uSun));
						float seas = 0.62 + 0.38 * smoothstep(0.3, 0.62, noise(disc * 1.7 + 4.0) * 0.7 + noise(disc * 5.0) * 0.3);
						color = mix(color, vec3(2.3, 2.2, 2.0) * seas * lit, smoothstep(1.0, 0.86, r2) * (0.25 + 0.75 * uNight) * max(lit, uNight));
					}
				}
				if (d.y > 0.0) {
					vec2 at = vec2(atan(d.z, d.x) / 3.14159 + uTime * 0.00004, asin(d.y) / 0.95);
					float white = texture2D(uClouds, at).r * smoothstep(1.0, 0.8, at.y);
					float thick = smoothstep(0.02, 0.5, white) * mix(0.35, 1.0, smoothstep(0.0, 0.3, uCloud));
					if (uCloud > 0.3) {
						vec2 roof = d.xz / (d.y + 0.16);
						float bank = noise(roof * 1.1 + uTime * 0.012) * 0.5 + noise(roof * 2.7 - uTime * 0.017) * 0.3
							+ noise(roof * 6.3 + uTime * 0.02) * 0.2;
						float over = smoothstep(1.0 - uCloud, 1.25 - uCloud, bank + 0.12) * smoothstep(0.3, 0.55, uCloud);
						white = mix(white, 0.55 * bank * (1.6 - uCloud), over);
						thick = mix(thick, 1.0, over);
					}
					vec3 shaded = mix(uHorizon, uZenith, 0.35) * 0.75;
					vec3 bright = (uHorizon * 1.15 + uGlow * 0.55) * (1.0 - 0.45 * uCloud);
					shaded *= 1.0 - 0.35 * uCloud;
					vec3 cloud = mix(shaded, bright, white * white);
					// Thin edges glow when the sun is behind them.
					cloud += uGlow * pow(s, 6.0) * (1.0 - white) * 1.2;
					cloud += vec3(0.75, 0.8, 1.0) * uFlash * (0.2 + white);
					color = mix(color, cloud, thick * smoothstep(0.0, 0.09, d.y) * 0.92);
				}
				float face2 = dot(d, uSun);
				color += uGlow * smoothstep(0.99985, 0.99995, face2) * 12.0 * (1.0 - uCloud) * (1.0 - uEclipse);
				// The black sun and its crown.
				float gone = acos(clamp(face2, -1.0, 1.0)) / 0.0105;
				if (uEclipse > 0.0 && gone < 9.0)
					color = mix(color, vec3(0.9, 0.92, 1.0) * (gone < 1.0 ? 0.0 : 1.7 / (gone * gone)), uEclipse * smoothstep(9.0, 5.0, gone));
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
		/** Lights the city for an hour of a date; tells how dark it is. */
		setHour(hour: number, date: number, weather: Weather) {
			const north = declination(date)
			const { cloud, haze, eclipse } = weather
			direction.copy(aloft(hour, north))
			const height = direction.y
			const day = clamp(height / 0.45)
			const low = clamp((height + 0.04) / 0.16) * (1 - 0.9 * eclipse)
			// The sky goes on shining for a while after the sun has set.
			const dusk = clamp((height + 0.3) / 0.36) * (1 - 0.9 * eclipse)
			const age = moonAge(date) / 29.530589
			const moonAt = aloft(hour - age * 24, north * Math.cos(age * Math.PI * 2))
			const full = (1 - Math.cos(age * Math.PI * 2)) / 2
			const night = clamp((-height - 0.05) / 0.2)
			const uniforms = sky.uniforms as Record<string, { value: Color }>
			const numbers = sky.uniforms as Record<string, { value: number }>
			numbers['uNight']!.value = Math.max(night, eclipse * 0.7)
			numbers['uCloud']!.value = cloud
			numbers['uPhase']!.value = full
			numbers['uEclipse']!.value = eclipse
			numbers['uTurn']!.value = ((hour + date / 15.2) / 24) * Math.PI * 2
			sky.uniforms['uMoon']!.value.copy(moonAt)
			const grey = mix('#4a5058', '#8d979f', day)
			uniforms['uZenith']!.value.copy(mix('#2c3f66', '#2a63ad', day))
				.lerp(grey, 0.8 * cloud ** 2 * dusk)
				.lerp(new Color('#101a33'), night * 0.75)
				.multiplyScalar((0.35 + 0.65 * dusk) * (1 - 0.45 * cloud ** 2))
			uniforms['uHorizon']!.value.copy(mix('#d9b49a', '#bcd3e4', day))
				.lerp(new Color('#d8c3a0'), 0.45 * haze * day)
				.lerp(grey, 0.75 * cloud ** 2)
				.lerp(NIGHT, 1 - dusk)
				.multiplyScalar(
					(0.3 + 0.7 * dusk) * (1 - 0.35 * cloud ** 2) * (1 - 0.35 * night),
				)
			uniforms['uGlow']!.value.copy(
				mix('#ff8a45', '#fff0d0', day),
			).multiplyScalar(dusk * (1 - 0.75 * cloud ** 2))
			uniforms['uGround']!.value.copy(uniforms['uHorizon']!.value)
			sky.uniforms['uSun']!.value.copy(direction)

			const through = 1 - 0.93 * MathUtils.smoothstep(cloud, 0.45, 0.95)
			sun.color
				.copy(mix('#ff9a55', '#fff1dc', Math.min(1, day * 1.4)))
				.lerp(new Color('#ffdcae'), haze * 0.4)
			sun.intensity =
				7.5 * low * (0.55 + 0.45 * day) * through * (1 - 0.3 * haze)
			// The moon takes over once the sun is down. Without one the stars must
			// do, brighter than they are so that the city can still be played in.
			const moon = clamp((-height - 0.04) / 0.2)
			const shine = clamp((moonAt.y + 0.03) / 0.25) * full
			if (moon) {
				if (shine > 0.02) direction.copy(moonAt)
				else direction.set(0.3, 0.9, 0.3).normalize()
				direction.y = Math.max(direction.y, 0.12)
				direction.normalize()
				sun.color.set('#9fb8ea')
				sun.intensity = moon * (0.2 + 1.1 * shine) * (0.35 + 0.65 * through)
			}
			// Haze over the lake is greyer than the sky it meets.
			const fog = scene.fog as FogExp2
			fog.color
				.copy(uniforms['uHorizon']!.value)
				.lerp(mix('#6f7580', '#a9b4bf', day), 0.35 * dusk * (1 - haze * 0.6))
			fog.density = 2.6e-5 + 5.5e-5 * haze ** 2 + 3.2e-4 * weather.rain

			// The sky is lit in display space by the shader's tone mapping, which
			// three skips when rendering to the probe's float target.
			probe?.dispose()
			probe = pmrem.fromScene(probeScene, 0.02)
			scene.environment = probe.texture
			scene.environmentIntensity =
				0.55 + (1 - day) * (2.2 + moon * 5) + 0.8 * cloud * low
			return 1 - clamp((height + 0.06) / 0.3) * (1 - 0.8 * eclipse)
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

/** The last picture, with how far each pixel is, to find reflections in. */
export type Memory = {
	uLast: { value: Texture | null }
	uLastView: { value: Matrix4 }
}

export function createWater(time: { value: number }, memory: Memory) {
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
		Object.assign(shader.uniforms, reflected, AIR, memory, { uTime: time })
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
				uniform float uMirror, uWind;
				uniform sampler2D uImage, uLast;
				uniform mat4 uLastView;
				uniform float uRain;
				varying vec3 vWorld;
				varying vec4 vImage;
				${NOISE}
				${FIRELIGHT}
				// Walks the mirrored ray through the last picture.
				vec4 traced(vec3 from, vec3 ray) {
					float far = 0.0;
					float stride = 1.2 + length(from - cameraPosition) * 0.03;
					for (int i = 0; i < 14; i++) {
						vec4 clip = uLastView * vec4(from + ray * (far + stride), 1.0);
						vec2 at = clip.xy / clip.w * 0.5 + 0.5;
						if (clip.w <= 0.0 || at.x < 0.0 || at.x > 1.0 || at.y > 1.0) break;
						float gap = clip.w - texture2D(uLast, at).a;
						if (gap > 0.0 && gap < stride * 1.6) {
							float low = far, high = far + stride;
							for (int j = 0; j < 4; j++) {
								float mid = (low + high) * 0.5;
								clip = uLastView * vec4(from + ray * mid, 1.0);
								at = clip.xy / clip.w * 0.5 + 0.5;
								if (clip.w > texture2D(uLast, at).a) high = mid; else low = mid;
							}
							vec2 rim = min(at, 1.0 - at);
							return vec4(min(texture2D(uLast, at).rgb, 4.0), smoothstep(0.0, 0.08, min(rim.x, rim.y)));
						}
						far += stride;
						stride *= 1.42;
					}
					return vec4(0.0);
				}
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
				}
				${
					SMALL
						? `
				else if (away < 900.0) {
					vec3 up = normalize(vec3(-slope.x * 0.6, 1.0, -slope.y * 0.6));
					vec4 image = traced(vWorld, reflect(normalize(vWorld - cameraPosition), up));
					float graze = 0.03 + 0.97 * pow(1.0 - saturate(dot(normal, geometryViewDir)), 5.0);
					reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, image.rgb * graze,
						image.a * (1.0 - 0.4 * breeze) * smoothstep(900.0, 500.0, away));
				}`
						: ''
				}
				// Fires ashore glitter on it.
				{
					vec3 seen = normalize(cameraPosition - vWorld);
					vec3 fire = firelight(vWorld, vec3(-seen.x, 0.6, -seen.z));
					reflectedLight.directSpecular += fire * (0.05 + 0.3 * pow(1.0 - saturate(seen.y), 3.0));
				}`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`vec2 slope = ripples(vWorld.xz, away) * (0.55 + 0.75 * breeze) * (0.7 + 0.13 * uWind);
				if (uRain > 0.0 && away < 70.0) {
					// Rings where drops fall, each cell in its own time.
					vec2 grid = vWorld.xz * 1.7;
					vec2 cell = floor(grid);
					float beat = uTime * 1.3 + hash(cell) * 9.0;
					vec2 off = fract(grid) - 0.5
						- 0.4 * (vec2(hash(cell + floor(beat)), hash(cell.yx - floor(beat))) - 0.5);
					float ring = length(off), age = fract(beat);
					slope += off / max(ring, 0.01) * sin((ring - age * 0.45) * 60.0)
						* smoothstep(0.07, 0.0, abs(ring - age * 0.45)) * (1.0 - age)
						* 0.35 * uRain * smoothstep(70.0, 25.0, away);
				}
				normal = normalize((viewMatrix * vec4(-slope.x, 1.0, -slope.y, 0.0)).xyz);`,
			)
	}
	water.material = material
	water.position.set(center[0], 0, center[1])
	water.rotation.x = -Math.PI / 2
	water.receiveShadow = true
	return Object.assign(water, { reflect })
}
