import {
	DepthTexture,
	FloatType,
	HalfFloatType,
	LinearFilter,
	MathUtils,
	Matrix4,
	NearestFilter,
	RedFormat,
	ShaderMaterial,
	UnsignedByteType,
	Vector2,
	Vector3,
	WebGLRenderTarget,
} from 'three'
import type { IUniform, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

import { SMALL } from './device'

const LEVELS = SMALL ? 3 : 5
const CORNERS = SMALL ? 6 : 10

const DEPTH = /* glsl */ `
	uniform sampler2D uDepth;
	uniform vec2 uRange;
	vec2 middle(vec2 at) {
		vec2 size = vec2(textureSize(uDepth, 0));
		return (floor(at * size) + 0.5) / size;
	}
	float away(vec2 at) {
		float depth = texture2D(uDepth, at).r;
		return uRange.x * uRange.y / (uRange.y - depth * (uRange.y - uRange.x));
	}`

function pass(fragmentShader: string, uniforms: Record<string, IUniform>) {
	return new ShaderMaterial({
		uniforms,
		depthTest: false,
		depthWrite: false,
		vertexShader: /* glsl */ `
			varying vec2 vAt;
			void main() {
				vAt = uv;
				gl_Position = vec4(position.xy, 0.0, 1.0);
			}`,
		fragmentShader: `varying vec2 vAt;\n${fragmentShader}`,
	})
}

/**
 * Develops the picture as a camera would: corners the sky cannot reach go
 * dark, bright things glow, the low sun throws shafts, and film grades it all.
 */
export function createFilm(renderer: WebGLRenderer) {
	const picture = new WebGLRenderTarget(1, 1, {
		type: HalfFloatType,
		samples: SMALL ? 2 : 4,
		depthTexture: new DepthTexture(1, 1, FloatType),
	})
	const shade = [0, 1].map(
		() =>
			new WebGLRenderTarget(1, 1, {
				format: RedFormat,
				type: UnsignedByteType,
				minFilter: NearestFilter,
				magFilter: NearestFilter,
				depthBuffer: false,
			}),
	) as [WebGLRenderTarget, WebGLRenderTarget]
	const soft = () =>
		new WebGLRenderTarget(1, 1, {
			type: HalfFloatType,
			minFilter: LinearFilter,
			magFilter: LinearFilter,
			depthBuffer: false,
		})
	const glow = Array.from({ length: LEVELS }, soft)
	const shafts = soft()
	const beams = soft()

	const range = { value: new Vector2() }
	const depth = { value: picture.depthTexture }
	const texel = { value: new Vector2() }
	const lens = { value: new Vector2() }
	const source: IUniform = { value: null }
	const sunAt = { value: new Vector3() }
	const wide = { value: 1 }

	const occlude = pass(
		/* glsl */ `
		${DEPTH}
		uniform vec2 uLens, uTexel;
		vec3 spot(vec2 place) {
			vec2 at = middle(place);
			return vec3((at * 2.0 - 1.0) * uLens, -1.0) * away(at);
		}
		vec3 slope(vec3 a, vec3 here, vec3 b) {
			return abs(a.z - here.z) < abs(b.z - here.z) ? here - a : b - here;
		}
		void main() {
			// The middle of a half-size pixel falls between texels, where either could be read.
			vec2 mid = middle(vAt + uTexel * 0.25);
			vec3 here = spot(mid);
			float far = -here.z;
			if (far > 6000.0) { gl_FragColor = vec4(1.0); return; }
			vec2 px = uTexel;
			vec3 normal = normalize(cross(
				slope(spot(mid - vec2(px.x, 0.0)), here, spot(mid + vec2(px.x, 0.0))),
				slope(spot(mid - vec2(0.0, px.y)), here, spot(mid + vec2(0.0, px.y)))));
			// Wider from afar, where it is the lanes between houses that go dark.
			float reach = max(1.6, far * 0.02);
			vec2 span = reach / far / uLens * 0.5;
			ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
			float turn = float((cell.x * 5 + cell.y * 9 + cell.x * cell.y * 3) & 15) / 16.0;
			float dark = 0.0;
			for (int i = 0; i < ${CORNERS}; i++) {
				float part = (float(i) + 0.3 + turn * 0.7) / ${CORNERS}.0;
				float angle = (float(i) * 2.4) + turn * 6.283;
				vec3 to = spot(mid + vec2(cos(angle), sin(angle)) * span * part) - here;
				float gap = length(to) + 1e-4;
				float rise = dot(normal, to) / gap;
				dark += max(0.0, rise - 0.08) * smoothstep(1.0, 0.35, gap / reach * 0.6);
			}
			gl_FragColor = vec4(1.0 - clamp(dark / ${CORNERS}.0 * 1.9, 0.0, 0.85));
		}`,
		{ uDepth: depth, uRange: range, uLens: lens, uTexel: texel },
	)
	const smooth = pass(
		/* glsl */ `
		${DEPTH}
		uniform sampler2D uSource;
		uniform vec2 uTexel;
		void main() {
			float here = away(middle(vAt + uTexel * 0.25));
			float sum = 0.0;
			float all = 0.0;
			for (int x = -2; x < 2; x++)
				for (int y = -2; y < 2; y++) {
					vec2 at = vAt + vec2(x, y) * uTexel;
					float near = exp(-abs(away(middle(at + 0.25 * uTexel)) - here) / here * 90.0) + 1e-4;
					sum += texture2D(uSource, at).r * near;
					all += near;
				}
			gl_FragColor = vec4(sum / all);
		}`,
		{ uDepth: depth, uRange: range, uSource: source, uTexel: texel },
	)
	const shrink = pass(
		/* glsl */ `
		uniform sampler2D uSource;
		uniform vec2 uTexel;
		uniform float uKnee;
		void main() {
			vec3 sum = vec3(0.0);
			for (int i = 0; i < 4; i++) {
				vec2 at = vAt + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * uTexel;
				sum += min(texture2D(uSource, at).rgb, vec3(12.0));
			}
			sum *= 0.25;
			float bright = max(sum.r, max(sum.g, sum.b));
			gl_FragColor = vec4(sum * mix(1.0, smoothstep(0.35, 1.6, bright), uKnee), 1.0);
		}`,
		{ uSource: source, uTexel: texel, uKnee: { value: 0 } },
	)
	const spread = pass(
		/* glsl */ `
		uniform sampler2D uSource;
		uniform vec2 uTexel;
		void main() {
			vec3 sum = vec3(0.0);
			for (int i = 0; i < 4; i++) {
				vec2 side = vec2(i & 1, i >> 1) * 2.0 - 1.0;
				sum += texture2D(uSource, vAt + side * uTexel).rgb * 2.0;
				sum += texture2D(uSource, vAt + vec2(side.x * float(i >> 1), side.x * float(1 - (i >> 1))) * 2.0 * uTexel).rgb;
			}
			gl_FragColor = vec4(sum / 12.0, 0.6);
		}`,
		{ uSource: source, uTexel: texel },
	)
	spread.transparent = true
	const streak = pass(
		/* glsl */ `
		${DEPTH}
		uniform sampler2D uSource;
		uniform vec3 uSunAt;
		uniform float uWide;
		void main() {
			vec2 stride = (uSunAt.xy - vAt) / 24.0;
			ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
			vec2 at = vAt + stride * float((cell.x * 5 + cell.y * 9 + cell.x * cell.y * 3) & 15) / 16.0;
			vec3 sum = vec3(0.0);
			for (int i = 0; i < 24; i++) {
				if (at.x > 0.0 && at.y > 0.0 && at.x < 1.0 && at.y < 1.0)
					sum += texture2D(uSource, at).rgb * (away(at) > uRange.y * 0.5 ? 1.0 : 0.0)
						* smoothstep(0.3, 0.05, length((at - uSunAt.xy) * vec2(uWide, 1.0)));
				at += stride;
			}
			gl_FragColor = vec4(sum / 24.0 * uSunAt.z, 1.0);
		}`,
		{
			uDepth: depth,
			uRange: range,
			uSource: source,
			uSunAt: sunAt,
			uWide: wide,
		},
	)
	const soften = pass(
		/* glsl */ `
		uniform sampler2D uSource;
		uniform vec2 uTexel;
		void main() {
			vec3 sum = vec3(0.0);
			for (int i = 0; i < 4; i++)
				sum += texture2D(uSource, vAt + (vec2(i & 1, i >> 1) * 2.0 - 0.5) * uTexel).rgb;
			gl_FragColor = vec4(sum / 4.0, 1.0);
		}`,
		{ uSource: source, uTexel: texel },
	)
	const develop = pass(
		/* glsl */ `
		${DEPTH}
		uniform sampler2D uPicture, uShade, uGlow, uShafts;
		uniform vec2 uTexel;
		uniform float uSunny;
		void main() {
			vec3 color = texture2D(uPicture, vAt).rgb;
			float here = away(vAt);
			float shade = 0.0;
			float all = 0.0;
			for (int i = 0; i < 4; i++) {
				vec2 at = vAt + (vec2(i & 1, i >> 1) - 0.5) * uTexel;
				float near = exp(-abs(away(at) - here) / here * 60.0) + 1e-4;
				shade += texture2D(uShade, at).r * near;
				all += near;
			}
			shade = mix(1.0, shade / all, exp(-here * 0.00035));
			// Sunlight reaches where the sky does not.
			float lit = smoothstep(0.25, 1.4, dot(color, vec3(0.3, 0.6, 0.1)));
			color *= mix(pow(vec3(shade), vec3(1.25, 1.35, 1.5)), vec3(1.0), lit * 0.55);
			color += texture2D(uGlow, vAt).rgb * 0.16;
			color += texture2D(uShafts, vAt).rgb * uSunny;
			vec2 off = vAt - 0.5;
			color *= 1.0 - dot(off, off) * 0.42;
			gl_FragColor = vec4(color, 1.0);
			#include <tonemapping_fragment>
			vec3 film = saturate(gl_FragColor.rgb);
			float grey = dot(film, vec3(0.2126, 0.7152, 0.0722));
			// AgX leaves a flat negative; this is the print.
			film = pow(max(mix(vec3(grey), film, 1.25), 0.0), vec3(1.18)) * 1.12;
			film *= mix(vec3(0.985, 1.0, 1.02), vec3(1.02, 1.0, 0.975), smoothstep(0.03, 0.5, grey));
			gl_FragColor.rgb = max(film - 0.006, 0.0) / 0.994;
			#include <colorspace_fragment>
			gl_FragColor.rgb += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.0058)))) - 0.5) / 200.0;
		}`,
		{
			uPicture: { value: picture.texture },
			uDepth: depth,
			uRange: range,
			uShade: { value: shade[1].texture },
			uGlow: { value: glow[0]!.texture },
			uShafts: { value: shafts.texture },
			uSunny: { value: 0 },
			uTexel: texel,
		},
	)
	const materials = [occlude, smooth, shrink, spread, streak, soften, develop]
	const quad = new FullScreenQuad()
	const size = new Vector2()
	const sight = new Matrix4()

	const run = (
		material: ShaderMaterial,
		target: WebGLRenderTarget | null,
		from?: WebGLRenderTarget,
		step = from,
	) => {
		if (from) source.value = from.texture
		if (step) texel.value.set(1 / step.width, 1 / step.height)
		quad.material = material
		renderer.setRenderTarget(target)
		quad.render(renderer)
	}

	return {
		picture,
		render(scene: Scene, camera: PerspectiveCamera, sun: Vector3) {
			renderer.getDrawingBufferSize(size)
			if (picture.width !== size.x || picture.height !== size.y) {
				picture.setSize(size.x, size.y)
				const part = (share: number) =>
					[Math.ceil(size.x / share), Math.ceil(size.y / share)] as const
				for (const target of shade) target.setSize(...part(2))
				for (const [i, target] of glow.entries())
					target.setSize(...part(4 * 2 ** i))
				shafts.setSize(...part(4))
				beams.setSize(...part(4))
			}
			renderer.setRenderTarget(picture)
			renderer.render(scene, camera)

			const cleared = renderer.autoClear
			range.value.set(camera.near, camera.far)
			const tall = Math.tan(MathUtils.degToRad(camera.fov / 2))
			lens.value.set(tall * camera.aspect, tall)
			wide.value = camera.aspect
			run(occlude, shade[0], undefined, picture)
			run(smooth, shade[1], shade[0])
			for (const [i, target] of glow.entries()) {
				shrink.uniforms['uKnee']!.value = i ? 0 : 1
				run(shrink, target, i ? glow[i - 1] : picture)
			}
			sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
			const at = sunAt.value
			at.copy(sun)
				.multiplyScalar(camera.far / 2)
				.add(camera.position)
			const ahead = camera.getWorldDirection(new Vector3()).dot(sun)
			at.applyMatrix4(sight).multiplyScalar(0.5).addScalar(0.5)
			const edge = Math.max(Math.abs(at.x - 0.5), Math.abs(at.y - 0.5))
			at.z = ahead > 0 && !SMALL ? 1 - MathUtils.smoothstep(edge, 0.5, 1.1) : 0
			develop.uniforms['uSunny']!.value = at.z ? 0.14 : 0
			if (at.z) {
				run(streak, beams, glow[0])
				run(soften, shafts, beams)
			}
			renderer.autoClear = false
			for (let i = LEVELS - 1; i > 0; i--) run(spread, glow[i - 1]!, glow[i])
			renderer.autoClear = cleared
			run(develop, null, undefined, shade[1])
		},
		dispose() {
			for (const target of [picture, ...shade, ...glow, shafts, beams])
				target.dispose()
			for (const material of materials) material.dispose()
			quad.dispose()
		},
	}
}
