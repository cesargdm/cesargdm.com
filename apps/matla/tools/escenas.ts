/** Escenas a escala (metros) que sirven de base a los renders de /diseno/. Las cotas de la página salen de `puntos`. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import { autobus } from '../src/autobus3d'

const W = 1920,
	H = 1080,
	S = new THREE.Scene(),
	r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
r.setSize(W, H)
r.toneMapping = THREE.NeutralToneMapping
r.shadowMap.enabled = true
document.body.append(r.domElement)
S.background = new THREE.Color('#BFD9EE')
S.environment = new THREE.PMREMGenerator(r).fromScene(
	new RoomEnvironment(),
	0.03,
).texture
S.environmentIntensity = 0.55
const sol = new THREE.DirectionalLight('#FFF3DF', 2.4)
sol.position.set(22, 40, 26)
sol.castShadow = true
sol.shadow.mapSize.set(4096, 4096)
Object.assign(sol.shadow.camera, {
	left: -45,
	right: 45,
	top: 60,
	bottom: -60,
	far: 160,
})
S.add(sol)
const mat = (c: string, rough = 0.85) =>
	new THREE.MeshStandardMaterial({ color: c, roughness: rough })
const caja = (
	w: number,
	h: number,
	d: number,
	c: string,
	x: number,
	y: number,
	z: number,
	p: THREE.Object3D = S,
) => {
	const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c))
	m.position.set(x, y, z)
	p.add(m)
	return m
}
const grupo = (x: number, z: number, giro = 0, y = 0) => {
	const g = new THREE.Group()
	g.position.set(x, y, z)
	g.rotation.y = giro
	S.add(g)
	return g
}
const persona = (x: number, z: number, y = 0, c = '#33465F', h = 1.7) => {
	const g = grupo(x, z, 0, y),
		t = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, h * 0.5, 6, 14), mat(c)),
		k = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), mat('#8A5F45'))
	t.position.y = h * 0.57
	k.position.y = h - 0.13
	for (const s of [-0.1, 0.1])
		caja(0.13, h * 0.46, 0.16, '#1D2636', s, h * 0.23, 0, g)
	g.add(t, k)
}
const arbol = (x: number, z: number, e = 1) => {
	const g = grupo(x, z)
	const t = new THREE.Mesh(
		new THREE.CylinderGeometry(0.11, 0.16, 2.6 * e, 10),
		mat('#6B5140'),
	)
	t.position.y = 1.3 * e
	g.add(t)
	for (const [a, b, c, q] of [
		[0, 3.6, 0, 1.2],
		[0.6, 3.2, 0.3, 0.8],
		[-0.6, 3.3, -0.3, 0.85],
		[0.1, 4.3, 0.2, 0.8],
	]) {
		const f = new THREE.Mesh(
			new THREE.IcosahedronGeometry(q * e, 2),
			mat('#4F8A46'),
		)
		f.position.set(a * e, b * e, c * e)
		g.add(f)
	}
}
const auto = (x: number, z: number, giro: number, c: string) => {
	const g = grupo(x, z, giro)
	caja(4.3, 0.62, 1.78, c, 0, 0.62, 0, g)
	caja(2.3, 0.56, 1.56, '#16202C', -0.15, 1.18, 0, g)
	caja(1.9, 0.05, 1.5, c, -0.15, 1.48, 0, g)
	for (const a of [-1.35, 1.35])
		for (const b of [-0.82, 0.82]) {
			const q = new THREE.Mesh(
				new THREE.CylinderGeometry(0.33, 0.33, 0.22, 24),
				mat('#15181C'),
			)
			q.rotation.x = Math.PI / 2
			q.position.set(a, 0.33, b)
			g.add(q)
		}
}
const bus = (
	x: number,
	z: number,
	giro: number,
	v: 'A18' | 'E12',
	c: string,
	n: string,
	d: string,
) => {
	const g = autobus(v, c, n, d)
	g.position.set(x, 0, z)
	g.rotation.y = giro
	S.add(g)
}
/** Techo sobre postes con banca. Largo en x. */
const techo = (
	x: number,
	z: number,
	L: number,
	D: number,
	y: number,
	giro = 0,
	solar = false,
) => {
	const g = grupo(x, z, giro, y)
	caja(L, 0.14, D, '#14233A', 0, 2.75, 0, g)
	if (solar)
		for (let i = 0; i < Math.floor(L / 1.8); i++)
			caja(1.65, 0.04, D - 0.4, '#1E3C70', -L / 2 + 1.05 + i * 1.8, 2.86, 0, g)
	for (
		let a = -L / 2 + 0.5;
		a <= L / 2 - 0.4;
		a += Math.max(3, (L - 1) / Math.round(L / 4))
	)
		caja(0.12, 2.7, 0.12, '#14233A', a, 1.35, solar ? 0 : -D / 2 + 0.12, g)
	for (let a = -L / 2 + 1.8; a < L / 2 - 1; a += 5)
		caja(1.9, 0.08, 0.45, '#B98A5A', a, 0.45, solar ? 0 : -D / 2 + 0.45, g)
	return g
}
const totem = (x: number, z: number, y = 0, giro = 0) => {
	const g = grupo(x, z, giro, y)
	caja(0.55, 2.7, 0.14, '#14233A', 0, 1.35, 0, g)
	;['#1769E0', '#DB1F7F', '#F2A100', '#00A878'].forEach((c, i) => {
		const m = caja(
			0.11,
			0.11,
			0.02,
			c,
			[0, 0.09, 0, -0.09][i],
			2.35 + [0.09, 0, -0.09, 0][i],
			0.08,
			g,
		)
		m.rotation.z = Math.PI / 4
	})
}
const cebra = (x: number, z0: number, z1: number, an: number) => {
	for (let z = z0 + 0.3; z < z1; z += 0.9)
		caja(an, 0.012, 0.45, '#F4F4F0', x, 0.008, z)
}
const COL = [
	'#E8C9A0',
	'#D98E73',
	'#F0E3CB',
	'#9DB8B5',
	'#E3B85C',
	'#C9785D',
	'#EDE6DC',
]
const casas = (x: number, lado: number, n: number, z0: number) => {
	let z = z0
	for (let i = 0; i < n; i++) {
		const w = 7 + ((i * 37) % 4),
			h = 5.5 + ((i * 53) % 3) * 1.6
		caja(
			8,
			h,
			w - 0.1,
			COL[(i * 3 + (lado > 0 ? 2 : 0)) % 7],
			x + lado * 4,
			h / 2,
			z - w / 2,
		)
		for (let k = 0; k < 2; k++) {
			caja(0.08, 1.5, 1.1, '#2C3B4C', x, h - 1.8, z - w * (0.3 + k * 0.4))
			caja(
				0.08,
				2.3,
				1.6,
				k ? '#5C4433' : '#2C3B4C',
				x,
				1.15,
				z - w * (0.3 + k * 0.4),
			)
		}
		z -= w
	}
}
const HACIA = -Math.PI / 2,
	LEJOS = Math.PI / 2

const cam = new THREE.PerspectiveCamera(1, W / H, 0.1, 900)
/** Corte en perspectiva: el plano z=0 mide exactamente `ancho` de lado a lado de la imagen. */
const corte = (ancho: number, alto: number, dist: number) => {
	cam.fov = (Math.atan(ancho / 2 / dist / cam.aspect) * 360) / Math.PI
	cam.position.set(ancho / 2, alto, dist)
	cam.lookAt(ancho / 2, alto, 0)
	const h = ancho / cam.aspect
	cam.updateProjectionMatrix()
	cam.projectionMatrix.elements[9] = (2 * (h * 0.5 - 0.2 * h - alto)) / h
	cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
}
const franjas = (f: [number, string, number][], largo = 130) => {
	let x = 0
	return f.map(([w, c, y]) => {
		caja(w, 0.12 + y, largo, c, x + w / 2, y / 2 - 0.06, -largo / 2)
		caja(w, 0.5, largo, '#8B8B88', x + w / 2, -0.37, -largo / 2 - 0.02)
		caja(w, 6, largo, '#7A5A40', x + w / 2, -3.62, -largo / 2 - 0.04)
		x += w
		return x - w / 2
	})
}
const raya = (x: number, disc = true) => {
	for (let z = -1; z > -110; z -= disc ? 5 : 6)
		caja(0.12, 0.012, disc ? 2.4 : 6, '#F4F4F0', x, 0.01, z - 1.2)
}
const sierra = () => {
	const m = new THREE.Mesh(new THREE.ConeGeometry(150, 46, 7), mat('#7C90A8'))
	m.position.set(-40, 10, -420)
	S.add(m)
}

const BAN = '#CFCBC2',
	ASF = '#4B5058',
	VER = '#3F8F74',
	PAS = '#6FA05A',
	BICI = '#3E78C2'
const escenas: Record<string, () => Record<string, [number, number, number]>> =
	{
		avenida() {
			const c = franjas([
				[3.5, BAN, 0.15],
				[1.2, PAS, 0.15],
				[3.2, ASF, 0],
				[3.2, ASF, 0],
				[3.5, VER, 0],
				[4, '#DAD6CC', 0.34],
				[3.5, VER, 0],
				[3.2, ASF, 0],
				[3.2, ASF, 0],
				[1.2, PAS, 0.15],
				[3.5, BAN, 0.15],
			])
			raya(7.9)
			raya(25.3)
			for (const x of [11.1, 22.1])
				for (let z = -1; z > -110; z -= 1.6)
					caja(0.22, 0.13, 1.1, '#E9B949', x, 0.06, z)
			for (const x of [14.85, 18.35])
				caja(0.4, 0.02, 40, '#F2B01E', x, 0.35, -21)
			techo(16.6, -14, 22, 3.2, 0.34, Math.PI / 2, true)
			totem(16.6, -1.4, 0.34)
			for (const x of [15.7, 16.6, 17.5])
				caja(0.2, 1.05, 1.4, '#1769E0', x, 0.86, -2.6)
			bus(12.85, -14, HACIA, 'A18', '#DB1F7F', 'M2', 'Metepec')
			bus(20.35, -17, LEJOS, 'A18', '#DB1F7F', 'M2', 'San Pablo')
			auto(6.3, -6, HACIA, '#B9C0C8')
			auto(9.5, -15, HACIA, '#8E2F2B')
			auto(23.7, -9, LEJOS, '#F0F0EE')
			auto(26.9, -5, LEJOS, '#3B5B86')
			auto(26.9, -21, LEJOS, '#C9CDD1')
			auto(6.3, -25, HACIA, '#33383F')
			for (let z = -5; z > -100; z -= 9) {
				arbol(4.1, z)
				arbol(29.1, z)
			}
			persona(1.4, -2.5, 0.15)
			persona(2.3, -2.9, 0.15, '#7A3F6E', 1.6)
			persona(31.2, -4, 0.15, '#5B7A3A')
			persona(32, -9, 0.15, '#7A3F6E')
			persona(15.4, -5.5, 0.34, '#1769E0')
			persona(17.8, -7, 0.34, '#C98A12')
			persona(15.6, -11, 0.34, '#8C3B3B')
			persona(17.6, -12.5, 0.34)
			casas(-0.05, -1, 13, 0)
			casas(33.25, 1, 13, 0)
			sierra()
			corte(33.2, 5.2, 24)
			return {}
		},
		angosta() {
			franjas([
				[2.6, BAN, 0.15],
				[1.8, BICI, 0.02],
				[3.3, ASF, 0],
				[3.3, ASF, 0],
				[2.6, BAN, 0.3],
			])
			raya(7.7)
			caja(0.4, 0.02, 14, '#F2B01E', 11.35, 0.31, -9)
			caja(0.18, 0.14, 100, '#D9D9D4', 4.4, 0.07, -50)
			bus(9.35, -9.6, LEJOS, 'E12', '#0E8F92', 'N1', 'Terminal')
			auto(6.05, -6.5, HACIA, '#B9C0C8')
			auto(6.05, -17, HACIA, '#8E2F2B')
			const g = grupo(3.5, -4.2, 0)
			for (const z of [-0.52, 0.52]) {
				const a = new THREE.Mesh(
					new THREE.TorusGeometry(0.33, 0.03, 8, 30),
					mat('#15181C'),
				)
				a.rotation.y = Math.PI / 2
				a.position.set(0, 0.35, z)
				g.add(a)
			}
			caja(0.05, 0.05, 0.9, '#D23B2F', 0, 0.75, 0, g)
			caja(0.55, 0.04, 0.04, '#15181C', 0, 1.02, 0.42, g)
			persona(3.5, -4.35, 0.35, '#1769E0', 1.55)
			techo(12.85, -9, 7, 1.3, 0.3, -Math.PI / 2)
			totem(12.9, -3.6, 0.3)
			persona(12.4, -7, 0.3, '#B4532A')
			persona(12.5, -10, 0.3, '#5B7A3A')
			persona(1.2, -3, 0.15)
			persona(1.9, -3.2, 0.15, '#C98A12', 1.2)
			casas(-0.05, -1, 13, 0)
			casas(13.65, 1, 13, 0)
			sierra()
			corte(13.6, 2.7, 13)
			return {}
		},
		// Banqueta en z>0, arroyo en z<0; se ve desde la banqueta. El autobús avanza hacia +x y dejó el cruce atrás, en -x.
		local() {
			caja(70, 0.3, 14, BAN, 0, 0, 7)
			caja(70, 0.1, 9.9, ASF, 0, -0.05, -4.95)
			caja(70, 0.3, 14, BAN, 0, 0, -16.9)
			for (let x = -34; x < 34; x += 4)
				(caja(2, 0.012, 0.12, '#F4F4F0', x, 0.01, -3.3),
					caja(2, 0.012, 0.12, '#F4F4F0', x + 1, 0.01, -6.6))
			caja(12, 0.02, 3.4, '#E4E0D6', 0, 0.155, 1.7)
			caja(12, 0.02, 0.4, '#F2B01E', 0, 0.17, 0.35)
			cebra(-9.5, -9.9, 0, 3)
			caja(3, 0.012, 1.2, '#C4BFB4', -9.5, 0.16, 0.6)
			techo(0.6, 2.75, 7, 1.4, 0.15, Math.PI)
			totem(4.9, 2.6, 0.15)
			bus(0, -1.55, 0, 'E12', '#0E8F92', 'N1', 'Terminal')
			auto(13, -5, 0, '#B9C0C8')
			auto(-15, -8.2, Math.PI, '#8E2F2B')
			auto(5, -8.2, Math.PI, '#E9E9E6')
			persona(-1.5, 1.2, 0.15, '#B4532A')
			persona(1.2, 1.35, 0.15)
			persona(2.6, 2.4, 0.15, '#5B7A3A')
			persona(-9.3, -2.5, 0, '#7A3F6E')
			persona(-9.8, -4.2, 0, '#1769E0')
			persona(-6.5, 5, 0.15, '#C98A12')
			caja(70, 0.45, 12, PAS, 0, 0.08, 11.2)
			for (const x of [-12, -4, 7]) arbol(x, 13.5)
			arbol(-13.5, 2)
			arbol(9.5, 2.2)
			arbol(15, 2.2)
			for (const x of [-16, -6, 5, 15]) arbol(x, -12)
			cam.fov = 26
			cam.position.set(-4, 21, 25)
			cam.lookAt(-1.3, 0, 0.2)
			cam.updateProjectionMatrix()
			return {
				a0: [-6, 0.17, 3.45],
				a1: [6, 0.17, 3.45],
				t0: [-2.9, 2.97, 3.45],
				t1: [4.1, 2.97, 3.45],
				l0: [-4.4, 0.17, 0.55],
				l1: [-4.4, 0.17, 2.05],
				c0: [-8, 0.17, 0.35],
				c1: [-6, 0.17, 0.35],
				guia: [-5.4, 0.17, 0.35],
				poste: [4.9, 2.85, 2.6],
				cruce: [-9.5, 0, -6],
			}
		},
		// Tránsito por la derecha: el carril cercano (+z) avanza hacia +x.
		troncal() {
			caja(110, 0.1, 40, ASF, 0, -0.06, 0)
			for (const s of [1, -1]) {
				caja(110, 0.012, 3.5, VER, 0, 0, s * 3.75)
				caja(110, 0.13, 0.25, '#E9B949', 0, 0.06, s * 5.6)
				for (let x = -54; x < 54; x += 5)
					caja(2.4, 0.012, 0.12, '#F4F4F0', x, 0.01, s * 8.8)
				caja(110, 0.3, 9, BAN, 0, 0, s * 16.6)
			}
			caja(40, 0.34, 4, '#E4E0D6', 0, 0.17, 0)
			for (const s of [1, -1]) {
				caja(40, 0.02, 0.4, '#F2B01E', 0, 0.35, s * 1.75)
				const q = new THREE.Shape()
				q.moveTo(0, 0)
				q.lineTo(4.4, 0)
				q.lineTo(0, 0.34)
				const m = new THREE.Mesh(
					new THREE.ExtrudeGeometry(q, { depth: 2.6, bevelEnabled: false }),
					mat('#D3CFC5'),
				)
				m.position.set(s * 20, 0, s > 0 ? -1.3 : 1.3)
				if (s < 0) m.rotation.y = Math.PI
				S.add(m)
				cebra(s * 26.6, -12, 12, 3.6)
			}
			techo(2, 0, 22, 3, 0.34, 0, true)
			totem(-19, 0, 0.34, Math.PI / 2)
			for (const z of [-1, 0, 1])
				caja(1.4, 1.05, 0.2, '#1769E0', -16.2, 0.86, z)
			caja(3.4, 0.12, 3, '#14233A', -16.2, 3.05, 0)
			for (const z of [-1.4, 1.4]) caja(0.1, 2.7, 0.1, '#14233A', -16.2, 1.7, z)
			bus(9.6, 3.5, 0, 'A18', '#DB1F7F', 'M2', 'Metepec')
			bus(-8.6, -3.5, Math.PI, 'A18', '#DB1F7F', 'M2', 'San Pablo')
			auto(-12, 7.2, 0, '#B9C0C8')
			auto(3, 10.4, 0, '#8E2F2B')
			auto(18, 7.2, 0, '#E9E9E6')
			auto(-3, -7.2, Math.PI, '#33383F')
			auto(14, -10.4, Math.PI, '#3B5B86')
			auto(-20, -10.4, Math.PI, '#C9CDD1')
			persona(-13, 0.6, 0.34)
			persona(-10.5, -0.6, 0.34, '#B4532A')
			persona(-6, 1.1, 0.34, '#5B7A3A')
			persona(15, -0.8, 0.34, '#1769E0')
			persona(17, 0.7, 0.34, '#C98A12')
			persona(-26, 3, 0, '#7A3F6E')
			persona(-27, 7, 0)
			persona(26.4, -8, 0, '#33465F')
			caja(110, 0.45, 22, PAS, 0, 0.08, 31)
			caja(110, 0.3, 22, BAN, 0, 0, -31)
			for (let x = -36; x <= 36; x += 9) {
				arbol(x, 13.6)
				arbol(x, -13.6)
			}
			cam.fov = 25
			cam.position.set(-13, 45, 56)
			cam.lookAt(-1, 0, 0.5)
			cam.updateProjectionMatrix()
			return {
				a0: [-20, 0.36, 2],
				a1: [20, 0.36, 2],
				b0: [20, 0.36, -2],
				b1: [20, 0.36, 2],
				techo: [2, 3.3, 0],
				acceso: [-16.2, 3.2, 0],
				rampa: [-22, 0.1, 0],
				carril: [-14, 0, 3.75],
				autos: [-22, 0, 9],
			}
		},
	}
await document.fonts.ready
const cual = new URLSearchParams(location.search).get('e')
const pts = Object.entries(escenas).find(([k]) => k === cual)![1]()
S.traverse((o) => {
	if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true
})
r.render(S, cam)
document.body.dataset.puntos = JSON.stringify(
	Object.fromEntries(
		Object.entries(pts).map(([k, v]) => {
			const p = new THREE.Vector3(...v).project(cam)
			return [
				k,
				[Math.round(((p.x + 1) / 2) * 1600), Math.round(((1 - p.y) / 2) * 900)],
			]
		}),
	),
)
