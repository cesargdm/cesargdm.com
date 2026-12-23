/* oxlint-disable no-bitwise -- textures wrap by masking a power of two */
import {
	DataArrayTexture,
	DoubleSide,
	LinearFilter,
	LinearMipmapLinearFilter,
	MeshStandardMaterial,
	RepeatWrapping,
	SRGBColorSpace,
	Texture,
} from 'three'

import { SMALL } from './device'
import type { Surface } from './mesher'
import { SURFACES } from './mesher'
import { AIR, FIRELIGHT } from './weather'

export const NOISE = /* glsl */ `
	float hash(vec2 p) {
		vec3 q = fract(vec3(p.xyx) * 0.1031);
		q += dot(q, q.yzx + 33.33);
		return fract((q.x + q.y) * q.z);
	}
	float noise(vec2 p) {
		vec2 i = floor(p);
		vec2 f = fract(p);
		vec2 u = f * f * (3.0 - 2.0 * f);
		return mix(
			mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
			mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
			u.y);
	}`

const SIZE = 512
/**
 * Layers of `surfaces.webp`, one above another, in the order of `SURFACES`.
 * Each has a mean of 0.35 so that it can multiply any paint.
 */
const LAYERS = {
	/** Metres to a repeat. */
	REPEAT: [4, 3, 2, 2.6, 5, 4, 1.8, 6, 2.5, 3.6, 0.8],
	ROUGH: [0.62, 0.9, 0.82, 0.95, 0.97, 0.9, 0.95, 0.72, 0.8, 0.93, 0.7],
	RELIEF: [0.9, 2.4, 1.9, 2.2, 1.1, 1.5, 2.2, 0.8, 0.9, 0.9, 1.6],
	/** How much of the picture's own colour and contrast to keep. */
	HUE: [1, 0.6, 1, 0.8, 1, 0.5, 0.8, 0.8, 0.8, 1, 0.8],
	DEPTH: [0.55, 0.8, 1, 0.9, 1, 0.8, 0.9, 0.55, 1, 1, 1],
}
const { REPEAT } = LAYERS

/**
 * Slopes, then height, of the same layers, taking what is light in a
 * photograph for high.
 */
function slopesOf(pixels: Uint8Array) {
	const slopes = new Uint8Array(pixels.length)
	const area = SIZE * SIZE
	const height = new Float32Array(area)
	for (let layer = 0; layer < REPEAT.length; layer++) {
		let sum = 0
		let squares = 0
		for (let i = 0; i < area; i++) {
			const at = (layer * area + i) * 4
			const h = (pixels[at]! + pixels[at + 1]! + pixels[at + 2]!) / 765
			height[i] = h
			sum += h
			squares += h * h
		}
		const mean = sum / area
		const spread = Math.sqrt(squares / area - mean * mean) || 1
		const h = (x: number, y: number) =>
			height[(y & (SIZE - 1)) * SIZE + (x & (SIZE - 1))]! / spread
		for (let y = 0; y < SIZE; y++)
			for (let x = 0; x < SIZE; x++) {
				const at = (layer * area + y * SIZE + x) * 4
				const put = (channel: number, value: number) => {
					slopes[at + channel] = Math.max(0, Math.min(255, 128 + value))
				}
				put(0, (h(x + 1, y) - h(x - 1, y)) * 30)
				put(1, (h(x, y + 1) - h(x, y - 1)) * 30)
				put(2, (h(x, y) - mean / spread) * 40)
				slopes[at + 3] = 255
			}
	}
	return slopes
}

export function createLeaves(image: ImageBitmap) {
	const texture = new Texture(image)
	texture.flipY = false
	texture.colorSpace = SRGBColorSpace
	texture.anisotropy = 4
	texture.needsUpdate = true
	return texture
}

export type Surfaces = ReturnType<typeof createSurfaces>

export function createSurfaces(pixels: Uint8Array) {
	const layers = (data: Uint8Array<ArrayBuffer>) => {
		const texture = new DataArrayTexture(data, SIZE, SIZE, REPEAT.length)
		texture.wrapS = RepeatWrapping
		texture.wrapT = RepeatWrapping
		texture.magFilter = LinearFilter
		texture.minFilter = LinearMipmapLinearFilter
		texture.generateMipmaps = true
		texture.anisotropy = SMALL ? 2 : 8
		texture.needsUpdate = true
		return texture
	}
	const photo = layers(new Uint8Array(pixels))
	photo.colorSpace = SRGBColorSpace
	const slopes = layers(slopesOf(pixels))
	slopes.anisotropy = SMALL ? 1 : 4
	return {
		photo,
		slopes,
		dispose() {
			photo.dispose()
			slopes.dispose()
		},
	}
}

/**
 * Vertex colour times a photographed surface, laid in world space so nothing
 * needs texture coordinates, and broken up by wide stains.
 */
export function createMatte(
	surfaces: Surfaces,
	grain: number,
	/** For meshes without a `surface` attribute. */
	only?: Surface,
	/** For plants, whose leaves are cut out of a picture and stir in the wind. */
	plants?: { leaves: Texture; time: { value: number } },
) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.95,
		metalness: 0,
		// Few solids have an underside, and light would pass through the rest.
		shadowSide: DoubleSide,
		...(plants && {
			map: plants.leaves,
			alphaTest: 0.4,
			alphaToCoverage: true,
			side: DoubleSide,
		}),
	})
	material.onBeforeCompile = (shader) => {
		shader.uniforms['uSurfaces'] = { value: surfaces.photo }
		shader.uniforms['uSlopes'] = { value: surfaces.slopes }
		Object.assign(shader.uniforms, AIR)
		if (plants) shader.uniforms['uTime'] = plants.time
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec3 vWorld;
				varying vec3 vFace;
				varying vec4 vEdge;
				varying float vPaint;
				flat varying int vSurface;
				${plants ? 'uniform float uTime, uWind;' : ''}
				${only ? '' : 'attribute vec2 surface;\nattribute vec4 edge;'}`,
			)
			.replace(
				'#include <project_vertex>',
				`${
					plants
						? `
				if (uv.x + uv.y > 0.0 && surface.x > 4.5) {
					vec2 rooted = instanceMatrix[3].xz;
					transformed.xz += (sin(uTime * 1.1 + rooted.yx * 0.13) * 0.012
						+ sin(uTime * vec2(3.1, 2.7) + position.zx * 1.7 + rooted) * 0.008)
						* (0.4 + uWind * 0.3) * position.y;
				}`
						: ''
				}
				${
					only
						? ''
						: `
				#ifdef USE_INSTANCING
					// Small things grow out of the ground as the eye nears them.
					if (surface.y > 0.0) {
						float reach = surface.y * 2.0;
						transformed.y *= 1.0 - smoothstep(reach * 0.7, reach,
							distance(instanceMatrix[3].xyz, cameraPosition));
					}
				#endif`
				}
				#include <project_vertex>
				vec4 worldPoint = vec4(transformed, 1.0);
				vec3 worldFace = normal;
				#ifdef USE_INSTANCING
					worldPoint = instanceMatrix * worldPoint;
					worldFace = mat3(instanceMatrix) * worldFace;
				#endif
				vWorld = (modelMatrix * worldPoint).xyz;
				vFace = worldFace;
				vSurface = ${only ? SURFACES.indexOf(only) : 'int(surface.x + 0.5)'};
				vEdge = ${only ? 'vec4(0.5, 0.5, 1.0, 1.0)' : 'edge'};
				float most = max(color.r, max(color.g, color.b));
				float least = min(color.r, min(color.g, color.b));
				vPaint = vSurface == 0 ? smoothstep(0.6, 0.8, (most - least) / max(most, 0.001)) : 0.0;`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				${SMALL ? '' : '#define FINE'}
				precision mediump sampler2DArray;
				varying vec3 vWorld;
				varying vec3 vFace;
				varying vec4 vEdge;
				varying float vPaint;
				flat varying int vSurface;
				uniform sampler2DArray uSurfaces, uSlopes;
				uniform float uWet, uGreen, uFrost;
				${FIRELIGHT}
				${Object.entries(LAYERS)
					.map(
						([name, values]) =>
							`const float ${name}[${values.length}] = float[](${values.map((value) => value.toFixed(2)).join(',')});`,
					)
					.join('\n')}
				${NOISE}`,
			)
			.replace(
				'#include <map_fragment>',
				`#ifdef USE_MAP
					vec4 leaf = texture2D(map, vMapUv);
					// Smaller copies of the picture lose its thin leaves; this gives them back.
					vec2 grid = vMapUv * 1024.0;
					float small = max(0.0, 0.5 * log2(max(dot(dFdx(grid), dFdx(grid)), dot(dFdy(grid), dFdy(grid)))));
					leaf.a *= 1.0 + small * 0.3;
					leaf.rgb = mix(vec3(dot(leaf.rgb, vec3(0.333))), leaf.rgb, 0.8);
					diffuseColor.rgb *= leaf.rgb / 0.35 * (0.8 + 0.4 * noise(vWorld.xz * 0.3));
					diffuseColor.a = leaf.a;
				#endif`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				bool leafy = ${plants ? 'vSurface == 5' : 'false'};
				bool fired = vSurface == 11;
				vec3 face = normalize(vFace);
				bool top = face.y > 0.7;
				float away = length(vViewPosition);
				float lean = length(face.xz);
				vec2 lay = lean < 0.35
					? vWorld.xz
					: vec2(dot(vWorld.xz, vec2(face.z, -face.x) / lean), vWorld.y / lean);
				// Each side of a building wears in its own way.
				vec2 flat2 = lay;
				float wear = noise(flat2 * 0.11) * 0.7 + noise(flat2 * 0.9) * 0.3;
				float blot = noise(flat2 * 0.45 + 31.0) * 0.6 + noise(flat2 * 2.3) * 0.4;

				// Metres to the edges of this face.
				vec2 size = vEdge.zw * vEdge.zw * 104.0;
				float low = vEdge.y * size.y;
				float high = (1.0 - vEdge.y) * size.y;
				float side = min(vEdge.x, 1.0 - vEdge.x) * size.x;
				float rim = top ? min(side, min(low, high)) : min(side, high);
				float chip = 1.0 - smoothstep(0.0, max(0.07, away * 0.0008), rim + (blot - 0.45) * 0.14);
				float foot = !top && size.y > 1.2
					? 1.0 - smoothstep(0.05, 0.75, low + (blot - 0.5) * 0.6) : 0.0;

				int layer = fired ? 8 : vSurface;
				if (fired) lay *= 4.0;
				if (layer == 10) lay = vWorld.xz;
				if (layer == 1 && top) layer = 7;
				if (layer == 6 && top) layer = 4;
				bool bare = layer == 0 && !top && min(size.x, size.y) > 1.2
					&& blot + foot * 0.12 + chip * 0.1 > 0.84;
				if (bare) layer = 1;
				// Mud render, washed off the bricks at the foot and the corners.
				if (layer == 6 && blot - foot * 0.3 - chip * 0.2 < 0.6) layer = 9;

				vec2 at = lay / REPEAT[layer];
				vec2 atX = dFdx(lay) / REPEAT[layer], atY = dFdy(lay) / REPEAT[layer];
				vec3 photo, relief;
				#ifdef FINE
					bool broken = layer == 0 || (top && !leafy && layer != 2 && layer != 3 && layer != 7 && layer != 10);
				#else
					const bool broken = false;
				#endif
				if (broken) {
					// Two shifted copies, chosen by a slow noise (Quilez, texture repetition).
					float k = noise(lay * 0.17) * 8.0;
					vec2 here = at + sin(vec2(3.0, 7.0) * floor(k));
					vec2 next = at + sin(vec2(3.0, 7.0) * (floor(k) + 1.0));
					vec3 a = textureGrad(uSurfaces, vec3(here, layer), atX, atY).rgb;
					vec3 b = textureGrad(uSurfaces, vec3(next, layer), atX, atY).rgb;
					float t = smoothstep(0.2, 0.8, fract(k) - 0.1 * dot(a - b, vec3(1.0)));
					photo = mix(a, b, t);
					relief = mix(
						textureGrad(uSlopes, vec3(here, layer), atX, atY).rgb,
						textureGrad(uSlopes, vec3(next, layer), atX, atY).rgb, t);
				} else {
					photo = textureGrad(uSurfaces, vec3(at, layer), atX, atY).rgb;
					relief = textureGrad(uSlopes, vec3(at, layer), atX, atY).rgb;
				}
				photo = mix(vec3(dot(photo, vec3(0.2126, 0.7152, 0.0722))), photo, HUE[layer]);
				photo = mix(vec3(0.35), photo, DEPTH[layer]);
				float pit = 1.0 - smoothstep(0.15, 0.5, relief.z);

				diffuseColor.rgb *= (leafy ? vec3(1.0) : photo / 0.35) * (1.0 + (wear - 0.5) * ${grain.toFixed(2)});
				// Slip rubbed with a pebble until it shines.
				float rough = leafy ? 0.8 : fired ? 0.5 : ROUGH[layer];
				if (fired) {
					// Smoke clouds left by an open firing.
					vec2 belly = vWorld.xz + vWorld.y * vec2(0.71, 0.53);
					float cloud = noise(belly * 3.1 + 4.0) * 0.6 + noise(belly * 9.0) * 0.4;
					diffuseColor.rgb *= mix(vec3(1.08, 1.03, 1.0), vec3(0.5, 0.44, 0.42), smoothstep(0.56, 0.86, cloud));
				} else if (!leafy) {
					// Paint lets go of the lime first in the pits and along the edges.
					float scuff = noise(flat2 * vec2(3.1, 2.3)) * 0.55 + noise(flat2 * 9.0) * 0.45;
					float flake = vPaint * smoothstep(0.76, 0.86, scuff + pit * 0.12 + chip * 0.25 + foot * 0.15);
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.53, 0.43) * photo / 0.35, flake * 0.8);
					if (bare) diffuseColor.rgb *= vec3(0.5, 0.44, 0.4);
					diffuseColor.rgb *= 1.0 - pit * (layer == 0 ? 0.08 : 0.22);
					diffuseColor.rgb *= mix(vec3(1.0), vec3(0.58, 0.48, 0.37), foot * 0.6);
					// Worn stone shows pale, worn lime shows dirt.
					diffuseColor.rgb *= mix(vec3(1.0),
						layer == 0 ? vec3(0.7, 0.62, 0.52) : vec3(1.22, 1.18, 1.12), chip * (layer == 0 ? 0.25 : 0.55));
					if (lean > 0.8) {
						// Rain runs down the walls and leaves them streaked.
						float run = noise(vec2(lay.x * 1.7, lay.y * 0.16));
						float streak = smoothstep(0.52, 0.95, run * 0.75 + noise(lay * vec2(5.0, 0.5)) * 0.35);
						diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.6, 0.52), streak * (layer == 0 ? 0.35 : 0.7));
					}
					if (top && (layer == 0 || layer == 7)) {
						float dust = smoothstep(0.35, 0.75, blot) * 0.35 + (1.0 - smoothstep(0.0, 0.6, rim)) * 0.25;
						diffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.72, 0.54), dust);
						rough += dust * 0.4;
					}
					if (top) {
						float region = noise(vWorld.xz * 0.021 + 5.0) * 0.6 + noise(vWorld.xz * 0.0063) * 0.4;
						diffuseColor.rgb *= mix(vec3(0.84, 0.81, 0.77), vec3(1.1, 1.08, 1.04), smoothstep(0.25, 0.75, region));
					}
					// The lake's tide line: dark, green and shiny.
					float wet = 1.0 - smoothstep(0.05, 0.45, vWorld.y + (blot - 0.5) * 0.25);
					diffuseColor.rgb *= mix(vec3(1.0), vec3(0.4, 0.45, 0.36), wet);
					rough = mix(rough + (blot - 0.5) * 0.2 + chip * 0.15 + pit * 0.1, 0.35, wet * 0.8);
				}
				// What the rains turn green, the dry months turn to straw.
				if (vSurface == 5) {
					float straw = (1.0 - uGreen) * ${only ? '0.75' : 'mix(0.12, 0.4, noise(vWorld.xz * 0.05))'};
					float grey = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
					diffuseColor.rgb = mix(diffuseColor.rgb, grey * vec3(1.42, 1.1, 0.62), straw);
				}
				// Rain soaks in and darkens; where the floor dips it stands.
				float pool = 0.0;
				if (uWet > 0.0) {
					float soaked = uWet * (top ? 1.0 : 0.55);
					bool open2 = layer == 1 || layer == 7 || layer == 0 || layer == 4;
					pool = top && !leafy && open2 ? smoothstep(0.46, 0.54, wear * 0.7 + pit * 0.1 + blot * 0.3) * smoothstep(0.35, 0.9, uWet) : 0.0;
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), soaked * 0.35);
					diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.58, 0.56), soaked);
					diffuseColor.rgb *= 1.0 - 0.35 * pool;
					rough = mix(rough, max(0.28, rough * 0.5), soaked);
					rough = mix(rough, 0.05, pool);
				}
				if (uFrost > 0.0 && face.y > 0.3)
					diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.82, 0.88),
						uFrost * smoothstep(0.35, 0.65, blot) * (face.y - 0.3));`,
			)
			.replace(
				'#include <roughnessmap_fragment>',
				`#include <roughnessmap_fragment>
				roughnessFactor = clamp(rough, mix(0.2, 0.05, pool), 1.0);`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`#include <normal_fragment_maps>
				if (leafy) normal = normalize(vNormal);
				else {
					vec2 slope = (relief.xy - 0.502) * RELIEF[layer] * (1.0 - 0.95 * pool);
					#ifdef FINE
						float near = 1.0 - smoothstep(12.0, 45.0, away);
						slope += (texture(uSlopes, vec3(lay / 0.7, 4.0)).xy - 0.502) * near * 0.6 * (1.0 - pool);
					#endif
					vec3 along = lean < 0.35 ? vec3(1.0, 0.0, 0.0) : vec3(face.z, 0.0, -face.x) / lean;
					vec3 upward = lean < 0.35 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
					normal = normalize(normal
						- (viewMatrix * vec4(along * slope.x + upward * slope.y, 0.0)).xyz);
				}`,
			)
			.replace(
				'#include <lights_fragment_end>',
				`#include <lights_fragment_end>
				if (!leafy) {
					reflectedLight.indirectDiffuse *= 1.0 - pit * 0.45;
					if (top) reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse,
						vec3(dot(reflectedLight.indirectDiffuse, vec3(0.2126, 0.7152, 0.0722))) * vec3(1.04, 1.0, 0.93), 0.3);
				}
				reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI
					* firelight(vWorld, inverseTransformDirection(normal, viewMatrix));
				#if NUM_DIR_LIGHTS > 0
					// The sun shines through leaves.
					if (leafy) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.2, 0.23, 0.07)
						* directionalLights[0].color * RECIPROCAL_PI
						* saturate(0.3 - dot(normal, directionalLights[0].direction));
				#endif`,
			)
	}
	material.customProgramCacheKey = () =>
		`matte-${grain}-${only}-${Boolean(plants)}`
	return material
}
