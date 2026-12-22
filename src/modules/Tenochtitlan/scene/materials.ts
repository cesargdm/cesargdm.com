import { MeshStandardMaterial } from 'three'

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

/** Painted, sun-worn surfaces: vertex colour broken up by world-space noise. */
export function createMatte(grain: number) {
	const material = new MeshStandardMaterial({
		vertexColors: true,
		roughness: 0.95,
		metalness: 0,
	})
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;')
			.replace(
				'#include <project_vertex>',
				`#include <project_vertex>
				vec4 worldPoint = vec4(transformed, 1.0);
				#ifdef USE_INSTANCING
					worldPoint = instanceMatrix * worldPoint;
				#endif
				vWorld = (modelMatrix * worldPoint).xyz;`,
			)
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'#include <common>',
				`#include <common>\nvarying vec3 vWorld;\n${NOISE}`,
			)
			.replace(
				'#include <color_fragment>',
				`#include <color_fragment>
				vec2 flat2 = vWorld.xz + vWorld.y * vec2(0.71, 0.53);
				float near = exp(-length(vWorld - cameraPosition) * 0.004);
				float wear = noise(flat2 * 0.11) * 0.6
					+ mix(0.2, noise(flat2 * vec2(1.3, 1.1) + vWorld.y) * 0.4, near);
				diffuseColor.rgb *= 1.0 + (wear - 0.5) * ${grain.toFixed(2)};`,
			)
	}
	material.customProgramCacheKey = () => `matte-${grain}`
	return material
}
