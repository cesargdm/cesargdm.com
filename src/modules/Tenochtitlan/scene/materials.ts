import {
	DataArrayTexture,
	LinearMipmapLinearFilter,
	MeshStandardMaterial,
	RepeatWrapping,
	SRGBColorSpace,
} from 'three'

import type { Surface } from './mesher'
import { SURFACES } from './mesher'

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
 * Layers of `surfaces.webp`, one above another: the mesher's surfaces, then
 * adobe brick and paving. Each has a mean of 0.35 so that it can multiply any
 * paint. Metres per repeat.
 */
const REPEAT = [4, 3, 2, 2.6, 5, 4, 1.8, 6]

export async function loadSurfaces(signal: AbortSignal) {
	const response = await fetch('/tenochtitlan/surfaces.webp', { signal })
	if (!response.ok) throw new Error(`Surfaces: ${response.status}`)
	const image = await createImageBitmap(await response.blob())
	const context = new OffscreenCanvas(image.width, image.height).getContext(
		'2d',
	)!
	context.drawImage(image, 0, 0)
	const { data } = context.getImageData(0, 0, image.width, image.height)
	const texture = new DataArrayTexture(
		new Uint8Array(data.buffer),
		SIZE,
		SIZE,
		REPEAT.length,
	)
	texture.colorSpace = SRGBColorSpace
	texture.wrapS = RepeatWrapping
	texture.wrapT = RepeatWrapping
	texture.minFilter = LinearMipmapLinearFilter
	texture.generateMipmaps = true
	texture.anisotropy = 8
	texture.needsUpdate = true
	return texture
}

/**
 * Vertex colour times a photographed surface, laid in world space so nothing
 * needs texture coordinates, and broken up by wide stains.
 */
export function createMatte(
	surfaces: DataArrayTexture,
	grain: number,
	/** For meshes without a `surface` attribute. */
	only?: Surface,
) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.95,
		metalness: 0,
	})
	material.onBeforeCompile = (shader) => {
		shader.uniforms['uSurfaces'] = { value: surfaces }
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				`#include <common>
				varying vec3 vWorld;
				varying vec3 vFace;
				flat varying int vSurface;
				${only ? '' : 'attribute float surface;'}`,
			)
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vec4 worldPoint = vec4(transformed, 1.0);
				vec3 worldFace = normal;
				#ifdef USE_INSTANCING
					worldPoint = instanceMatrix * worldPoint;
					worldFace = mat3(instanceMatrix) * worldFace;
				#endif
				vWorld = (modelMatrix * worldPoint).xyz;
				vFace = worldFace;
				vSurface = ${only ? SURFACES.indexOf(only) : 'int(surface + 0.5)'};`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>
				precision mediump sampler2DArray;
				varying vec3 vWorld;
				varying vec3 vFace;
				flat varying int vSurface;
				uniform sampler2DArray uSurfaces;
				const float REPEAT[${REPEAT.length}] = float[](${REPEAT.map((value) => value.toFixed(1)).join(',')});
				${NOISE}`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				vec3 face = normalize(vFace);
				int layer = vSurface;
				if (layer == 4 && abs(face.y) < 0.15) layer = 6;
				if (layer == 1 && face.y > 0.7) layer = 7;
				float lean = length(face.xz);
				vec2 lay = lean < 0.35
					? vWorld.xz
					: vec2(dot(vWorld.xz, vec2(face.z, -face.x) / lean), vWorld.y / lean);
				vec3 photo = texture(uSurfaces, vec3(lay / REPEAT[layer], layer)).rgb;
				vec2 flat2 = vWorld.xz + vWorld.y * vec2(0.71, 0.53);
				float wear = noise(flat2 * 0.11) * 0.7 + noise(flat2 * 0.9) * 0.3;
				diffuseColor.rgb *= photo / 0.35 * (1.0 + (wear - 0.5) * ${grain.toFixed(2)});`,
			)
			.replace(
				'#include <normal_fragment_maps>',
				`#include <normal_fragment_maps>
				{
					// Bumps from the photograph's own light and dark.
					float relief = dot(photo, vec3(0.33)) * 0.05
						* exp(-length(vWorld - cameraPosition) * 0.012);
					vec3 sx = dFdx(vViewPosition);
					vec3 sy = dFdy(vViewPosition);
					vec3 r1 = cross(sy, normal);
					vec3 r2 = cross(normal, sx);
					float det = dot(sx, r1);
					normal = normalize(abs(det) * normal
						+ sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2));
				}`,
			)
	}
	material.customProgramCacheKey = () => `matte-${grain}-${only}`
	return material
}
