import {
	DepthTexture,
	FloatType,
	HalfFloatType,
	LinearFilter,
	MathUtils,
	Matrix4,
	NearestFilter,
	RGFormat,
	ShaderMaterial,
	UnsignedByteType,
	Vector2,
	Vector3,
	WebGLRenderTarget,
} from 'three'
import type {
	IUniform,
	PerspectiveCamera,
	Scene,
	Texture,
	WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

import { SMALL } from './device'

const LEVELS = SMALL ? 3 : 5
const CORNERS = SMALL ? 6 : 10
/** Steps toward the sun, looking for what stands in its way. */
const CONTACT = SMALL ? 5 : 9
/** Where in the pixel each of eight frames looks. */
const JITTER = [
	[0.5, 0.333],
	[0.25, 0.667],
	[0.75, 0.111],
	[0.125, 0.444],
	[0.625, 0.778],
	[0.375, 0.222],
	[0.875, 0.556],
	[0.0625, 0.889],
] as const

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
		// On phones the frames that follow smooth the edges on their own.
		samples: SMALL ? 0 : 4,
		depthTexture: new DepthTexture(1, 1, FloatType),
	})
	const shade = [0, 1].map(
		() =>
			new WebGLRenderTarget(1, 1, {
				format: RGFormat,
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
	const kept = [soft(), soft()] as [WebGLRenderTarget, WebGLRenderTarget]
	const shafts = soft()
	const beams = soft()

	const range = { value: new Vector2() }
	const depth = { value: picture.depthTexture }
	const texel = { value: new Vector2() }
	const lens = { value: new Vector2() }
	const source: IUniform = { value: null }
	const sunAt = { value: new Vector3() }
	const wide = { value: 1 }
	const turn = { value: 0 }
	const toSun = { value: new Vector3() }
	const memory = {
		uLast: { value: kept[0].texture as Texture | null },
		uLastView: { value: new Matrix4() },
	}
	const back = { value: new Matrix4() }
	const trust = { value: 0 }

	const occlude = pass(
		/* glsl */ `
		${DEPTH}
		uniform vec2 uLens, uTexel;
		uniform vec3 uToSun;
		uniform float uTurn;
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
			turn = fract(turn + uTurn);
			float dark = 0.0;
			for (int i = 0; i < ${CORNERS}; i++) {
				float part = (float(i) + 0.3 + turn * 0.7) / ${CORNERS}.0;
				float angle = (float(i) * 2.4) + turn * 6.283;
				vec3 to = spot(mid + vec2(cos(angle), sin(angle)) * span * part) - here;
				float gap = length(to) + 1e-4;
				float rise = dot(normal, to) / gap;
				dark += max(0.0, rise - 0.08) * smoothstep(1.0, 0.35, gap / reach * 0.6);
			}
			// What the shadow map is too coarse for: feet, jars, the lips of steps.
			float hidden = 0.0;
			if (far < 400.0 && dot(normal, uToSun) > 0.05) {
				float reachSun = 0.25 + far * 0.012;
				vec3 from = here + normal * far * 0.0015;
				for (int i = 0; i < ${CONTACT}; i++) {
					vec3 to = from + uToSun * reachSun * (float(i) + turn) / ${CONTACT}.0;
					vec2 at = to.xy / -to.z / uLens * 0.5 + 0.5;
					float gap = -to.z - away(middle(at));
					if (gap > far * 0.001 && gap < reachSun * 0.7) {
						hidden = 1.0 - float(i) / ${CONTACT}.0 * 0.5;
						break;
					}
				}
				hidden *= 1.0 - smoothstep(200.0, 400.0, far);
			}
			gl_FragColor = vec4(1.0 - clamp(dark / ${CORNERS}.0 * 1.9, 0.0, 0.85), 1.0 - hidden, 0.0, 1.0);
		}`,
		{
			uDepth: depth,
			uRange: range,
			uLens: lens,
			uTexel: texel,
			uTurn: turn,
			uToSun: toSun,
		},
	)
	const smooth = pass(
		/* glsl */ `
		${DEPTH}
		uniform sampler2D uSource;
		uniform vec2 uTexel;
		void main() {
			float here = away(middle(vAt + uTexel * 0.25));
			vec2 sum = vec2(0.0);
			float all = 0.0;
			for (int x = -2; x < 2; x++)
				for (int y = -2; y < 2; y++) {
					vec2 at = vAt + vec2(x, y) * uTexel;
					float near = exp(-abs(away(middle(at + 0.25 * uTexel)) - here) / here * 90.0) + 1e-4;
					sum += texture2D(uSource, at).rg * near;
					all += near;
				}
			gl_FragColor = vec4(sum / all, 0.0, 1.0);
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
	// Corners and small shadows, then the average of the frames gone by.
	const settle = pass(
		/* glsl */ `
		${DEPTH}
		uniform sampler2D uPicture, uShade, uLast;
		uniform vec2 uTexel, uLens;
		uniform mat4 uBack;
		uniform float uTrust;
		vec3 even(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b))); }
		vec3 uneven(vec3 c) { return c / max(1e-3, 1.0 - max(c.r, max(c.g, c.b))); }
		// Five taps of a Catmull-Rom filter (Jimenez), or what is kept goes soft.
		vec3 past(vec2 at) {
			vec2 size = vec2(textureSize(uLast, 0));
			vec2 spot = at * size;
			vec2 mid = floor(spot - 0.5) + 0.5;
			vec2 f = spot - mid;
			vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
			vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
			vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
			vec2 w3 = f * f * (-0.5 + 0.5 * f);
			vec2 w12 = w1 + w2;
			vec2 a = (mid - 1.0) / size, b = (mid + w2 / w12) / size, c = (mid + 2.0) / size;
			vec4 sum = vec4(texture2D(uLast, vec2(b.x, a.y)).rgb, 1.0) * w12.x * w0.y
				+ vec4(texture2D(uLast, vec2(a.x, b.y)).rgb, 1.0) * w0.x * w12.y
				+ vec4(texture2D(uLast, b).rgb, 1.0) * w12.x * w12.y
				+ vec4(texture2D(uLast, vec2(c.x, b.y)).rgb, 1.0) * w3.x * w12.y
				+ vec4(texture2D(uLast, vec2(b.x, c.y)).rgb, 1.0) * w12.x * w3.y;
			return max(sum.rgb / sum.a, 0.0);
		}
		void main() {
			vec3 color = texture2D(uPicture, vAt).rgb;
			float here = away(vAt);
			vec2 shade = vec2(0.0);
			float all = 0.0;
			for (int i = 0; i < 4; i++) {
				vec2 at = vAt + (vec2(i & 1, i >> 1) - 0.5) * uTexel;
				float near = exp(-abs(away(at) - here) / here * 60.0) + 1e-4;
				shade += texture2D(uShade, at).rg * near;
				all += near;
			}
			shade = mix(vec2(1.0), shade / all, exp(-here * 0.00035));
			// Sunlight reaches where the sky does not.
			float lit = smoothstep(0.25, 1.4, dot(color, vec3(0.3, 0.6, 0.1)));
			vec3 dim = mix(pow(vec3(shade.r), vec3(1.25, 1.35, 1.5)), vec3(1.0), lit * 0.55)
				* mix(vec3(1.0), vec3(0.5, 0.55, 0.64), (1.0 - shade.g) * smoothstep(0.08, 0.5, lit));
			color = even(color * dim);

			vec2 px = 1.0 / vec2(textureSize(uPicture, 0));
			vec3 sum = color, square = color * color;
			vec2 nearest = vAt;
			float least = here;
			for (int i = 0; i < 4; i++) {
				vec2 off = (i < 2 ? vec2(float(i) * 2.0 - 1.0, 0.0) : vec2(0.0, float(i) * 2.0 - 5.0)) * px;
				vec3 c = even(texture2D(uPicture, vAt + off).rgb * dim);
				sum += c;
				square += c * c;
				float far = away(vAt + off);
				if (far < least) { least = far; nearest = vAt + off; }
			}
			sum /= 5.0;
			vec3 spread2 = sqrt(max(square / 5.0 - sum * sum, 0.0)) * 1.35 + 0.004;
			vec4 clip = uBack * vec4(vec3((nearest * 2.0 - 1.0) * uLens, -1.0) * least, 1.0);
			vec2 was = clip.xy / clip.w * 0.5 + 0.5 + vAt - nearest;
			bool seen = clip.w > 0.0 && was == clamp(was, 0.0, 1.0);
			vec3 old = clamp(even(past(was)), sum - spread2, sum + spread2);
			float moved = length((was - vAt) / px);
			color = mix(color, old, seen ? uTrust * mix(0.92, 0.8, min(1.0, moved * 0.1)) : 0.0);
			gl_FragColor = vec4(uneven(color), here);
		}`,
		{
			uPicture: { value: picture.texture },
			uDepth: depth,
			uRange: range,
			uLens: lens,
			uShade: { value: shade[1].texture },
			uLast: memory.uLast,
			uBack: back,
			uTrust: trust,
			uTexel: texel,
		},
	)
	const develop = pass(
		/* glsl */ `
		uniform sampler2D uSource, uGlow, uShafts;
		uniform float uSunny;
		void main() {
			vec3 color = texture2D(uSource, vAt).rgb;
			vec2 px = 1.0 / vec2(textureSize(uSource, 0));
			vec3 round2 = texture2D(uSource, vAt + vec2(px.x, 0.0)).rgb + texture2D(uSource, vAt - vec2(px.x, 0.0)).rgb
				+ texture2D(uSource, vAt + vec2(0.0, px.y)).rgb + texture2D(uSource, vAt - vec2(0.0, px.y)).rgb;
			color = clamp(color + (color - round2 * 0.25) * 0.3, color * 0.75, color * 1.25);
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
			uSource: source,
			uGlow: { value: glow[0]!.texture },
			uShafts: { value: shafts.texture },
			uSunny: { value: 0 },
		},
	)
	const materials = [
		occlude,
		smooth,
		shrink,
		spread,
		streak,
		soften,
		settle,
		develop,
	]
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

	let frame = 0
	const now = new Matrix4()

	return {
		picture,
		memory,
		/** `swift` moves too fast to be averaged over frames. */
		render(
			scene: Scene,
			camera: PerspectiveCamera,
			sun: Vector3,
			swift: Scene,
		) {
			renderer.getDrawingBufferSize(size)
			if (picture.width !== size.x || picture.height !== size.y) {
				picture.setSize(size.x, size.y)
				for (const target of kept) target.setSize(size.x, size.y)
				trust.value = 0
				const part = (share: number) =>
					[Math.ceil(size.x / share), Math.ceil(size.y / share)] as const
				for (const target of shade) target.setSize(...part(2))
				for (const [i, target] of glow.entries())
					target.setSize(...part(4 * 2 ** i))
				shafts.setSize(...part(4))
				beams.setSize(...part(4))
			}
			frame += 1
			const [old, fresh] = frame % 2 ? kept : [kept[1], kept[0]]
			memory.uLast.value = old!.texture
			// Every frame looks from another spot inside the pixel.
			const lensMatrix = camera.projectionMatrix.elements
			const [x, y] = [lensMatrix[8]!, lensMatrix[9]!]
			const [jx, jy] = JITTER[frame % JITTER.length]!
			lensMatrix[8] = x + ((jx - 0.5) * 2) / size.x
			lensMatrix[9] = y + ((jy - 0.5) * 2) / size.y
			renderer.setRenderTarget(picture)
			renderer.render(scene, camera)
			lensMatrix[8] = x
			lensMatrix[9] = y
			turn.value = (frame * 0.618) % 1
			toSun.value.copy(sun).transformDirection(camera.matrixWorldInverse)
			back.value.multiplyMatrices(memory.uLastView.value, camera.matrixWorld)

			const cleared = renderer.autoClear
			range.value.set(camera.near, camera.far)
			const tall = Math.tan(MathUtils.degToRad(camera.fov / 2))
			lens.value.set(tall * camera.aspect, tall)
			wide.value = camera.aspect
			run(occlude, shade[0], undefined, picture)
			run(smooth, shade[1], shade[0])
			run(settle, fresh!, undefined, shade[1])
			trust.value = 1
			if (swift.visible) {
				const clears = renderer.autoClear
				renderer.autoClear = false
				renderer.render(swift, camera)
				renderer.autoClear = clears
			}
			memory.uLastView.value.copy(
				now.multiplyMatrices(
					camera.projectionMatrix,
					camera.matrixWorldInverse,
				),
			)
			for (const [i, target] of glow.entries()) {
				shrink.uniforms['uKnee']!.value = i ? 0 : 1
				run(shrink, target, i ? glow[i - 1] : fresh)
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
			run(develop, null, fresh)
		},
		dispose() {
			for (const target of [picture, ...shade, ...kept, ...glow, shafts, beams])
				target.dispose()
			for (const material of materials) material.dispose()
			quad.dispose()
		},
	}
}
