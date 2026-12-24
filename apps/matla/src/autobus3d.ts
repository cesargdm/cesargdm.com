import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import type { Veh } from './datos'

const ANCHO = 2.55,
	PISO = 0.34

function lienzo(
	w: number,
	h: number,
	f: (c: CanvasRenderingContext2D) => void,
) {
	const k = document.createElement('canvas')
	k.width = w
	k.height = h
	f(k.getContext('2d')!)
	const t = new THREE.CanvasTexture(k)
	t.colorSpace = THREE.SRGBColorSpace
	t.anisotropy = 8
	return t
}
/** red de rombos que se cierra hacia la parte trasera */
const librea = (color: string, L: number, alto: number, num: string) =>
	lienzo(2048, Math.round((2048 * alto) / L), (c) => {
		const { width: W, height: H } = c.canvas,
			s = H / 3
		c.fillStyle = color
		c.fillRect(0, 0, W, H)
		c.strokeStyle = '#fff'
		c.lineJoin = 'round'
		for (let x = 0; x < W + s; x += s)
			for (let y = -s; y < H + s; y += s)
				for (const d of [0, s / 2]) {
					const u = 1 - (x + d) / W
					if (u < 0.32) continue
					c.globalAlpha = Math.min(1, (u - 0.32) * 1.7)
					c.lineWidth = s * 0.1 * (0.4 + u)
					const cx = x + d,
						cy = y + d,
						r = s * 0.36
					c.beginPath()
					c.moveTo(cx, cy - r)
					c.lineTo(cx + r, cy)
					c.lineTo(cx, cy + r)
					c.lineTo(cx - r, cy)
					c.closePath()
					c.stroke()
				}
		c.globalAlpha = 1
		c.fillStyle = '#fff'
		c.textBaseline = 'middle'
		c.font = `800 ${H * 0.46}px "Inter Variable",Inter,Arial`
		c.textAlign = 'right'
		c.fillText(num, W * 0.93, H * 0.5)
	})

export function autobus(
	veh: Veh,
	color: string,
	code: string,
	destino: string,
) {
	const g = new THREE.Group()
	const laca = new THREE.MeshPhysicalMaterial({
		color,
		roughness: 0.32,
		metalness: 0.05,
		clearcoat: 1,
		clearcoatRoughness: 0.12,
	})
	const vidrio = new THREE.MeshPhysicalMaterial({
		color: '#0b1118',
		roughness: 0.06,
		metalness: 0.2,
		clearcoat: 1,
	})
	const negro = new THREE.MeshStandardMaterial({
		color: '#15181d',
		roughness: 0.8,
	})
	const gris = new THREE.MeshStandardMaterial({
		color: '#e9edf0',
		roughness: 0.45,
	})
	const goma = new THREE.MeshStandardMaterial({
		color: '#23262b',
		roughness: 0.95,
	})
	const metal = new THREE.MeshStandardMaterial({
		color: '#c9ced4',
		roughness: 0.3,
		metalness: 0.9,
	})
	const luz = new THREE.MeshBasicMaterial({ color: '#f3f8ff' }),
		roja = new THREE.MeshBasicMaterial({ color: '#ff2a3c' })
	const caja = (
		w: number,
		h: number,
		d: number,
		m: THREE.Material | THREE.Material[],
		x: number,
		y: number,
		z: number,
		p: THREE.Object3D,
	) => {
		const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
		o.position.set(x, y, z)
		p.add(o)
		return o
	}

	function modulo(
		L: number,
		frente: boolean,
		cola: boolean,
		ejes: number[],
		puertas: number[],
	) {
		const m = new THREE.Group(),
			H = 2.86,
			s = new THREE.Shape(),
			a = -L / 2,
			b = L / 2,
			rf = frente ? 0.5 : 0.06,
			rc = cola ? 0.28 : 0.06,
			inc = frente ? 0.22 : 0
		s.moveTo(a + 0.08, 0)
		s.lineTo(b - 0.12, 0)
		s.quadraticCurveTo(b, 0, b, 0.16)
		s.lineTo(b - inc * 0.2, 1.1)
		s.lineTo(b - inc, H - rf)
		s.quadraticCurveTo(b - inc - 0.05, H, b - inc - rf, H)
		s.lineTo(a + rc, H)
		s.quadraticCurveTo(a, H, a, H - rc)
		s.lineTo(a, 0.1)
		s.quadraticCurveTo(a, 0, a + 0.08, 0)
		const bz = 0.09,
			geo = new THREE.ExtrudeGeometry(s, {
				depth: ANCHO - bz * 2,
				bevelEnabled: true,
				bevelThickness: bz,
				bevelSize: 0.05,
				bevelSegments: 5,
				curveSegments: 12,
			})
		geo.translate(0, 0, -ANCHO / 2 + bz)
		const cuerpo = new THREE.Mesh(geo, laca)
		cuerpo.position.y = PISO
		m.add(cuerpo)
		const tex = librea(color, L - 0.3, 0.98, frente ? code : '')
		for (const lado of [1, -1]) {
			const z = (lado * ANCHO) / 2
			const banda = new THREE.Mesh(
				new THREE.PlaneGeometry(L - 0.34, 0.98),
				new THREE.MeshPhysicalMaterial({
					map: lado > 0 ? tex : espejo(tex, color, L - 0.3, frente ? code : ''),
					roughness: 0.32,
					clearcoat: 1,
					clearcoatRoughness: 0.12,
				}),
			)
			banda.position.set(-0.03, PISO + 0.62, z + lado * 0.006)
			if (lado < 0) banda.rotation.y = Math.PI
			m.add(banda)
			const v = new THREE.Shape(),
				x0 = a + (cola ? 0.45 : 0.14),
				x1 = b - (frente ? 0.34 : 0.14),
				y0 = 1.2,
				y1 = 2.38,
				r = 0.12
			v.moveTo(x0 + r, y0)
			v.lineTo(x1 - r, y0)
			v.quadraticCurveTo(x1, y0, x1, y0 + r)
			v.lineTo(x1 - (frente ? 0.16 : 0), y1 - r)
			v.quadraticCurveTo(
				x1 - (frente ? 0.18 : 0),
				y1,
				x1 - r - (frente ? 0.18 : 0),
				y1,
			)
			v.lineTo(x0 + r, y1)
			v.quadraticCurveTo(x0, y1, x0, y1 - r)
			v.lineTo(x0, y0 + r)
			v.quadraticCurveTo(x0, y0, x0 + r, y0)
			const w = new THREE.Mesh(
				new THREE.ExtrudeGeometry(v, { depth: 0.02, bevelEnabled: false }),
				vidrio,
			)
			w.position.set(0, PISO, z - 0.01 + (lado < 0 ? -0.01 : 0))
			m.add(w)
			const n = Math.round((x1 - x0) / 1.45)
			for (let i = 1; i < n; i++)
				caja(
					0.045,
					y1 - y0 - 0.08,
					0.012,
					negro,
					x0 + ((x1 - x0) * i) / n,
					PISO + (y0 + y1) / 2,
					z + lado * 0.016,
					m,
				)
			for (const e of ejes) {
				const arco = new THREE.Mesh(
					new THREE.CircleGeometry(0.62, 40, 0, Math.PI),
					negro,
				)
				arco.position.set(e, PISO + 0.12, z + lado * 0.012)
				if (lado < 0) arco.rotation.y = Math.PI
				m.add(arco)
				caja(1.24, 0.14, 0.01, negro, e, PISO + 0.06, z + lado * 0.01, m)
				const ll = new THREE.Mesh(
					new THREE.CylinderGeometry(0.49, 0.49, 0.32, 40),
					goma,
				)
				ll.rotation.x = Math.PI / 2
				ll.position.set(e, 0.49, z - lado * 0.13)
				m.add(ll)
				const rin = new THREE.Mesh(
					new THREE.CylinderGeometry(0.29, 0.25, 0.05, 28),
					metal,
				)
				rin.rotation.x = (lado * Math.PI) / 2
				rin.position.set(e, 0.49, z + lado * 0.045)
				m.add(rin)
				const cubo = new THREE.Mesh(
					new THREE.CylinderGeometry(0.09, 0.11, 0.05, 20),
					negro,
				)
				cubo.rotation.x = Math.PI / 2
				cubo.position.set(e, 0.49, z + lado * 0.08)
				m.add(cubo)
			}
		}
		for (const p of puertas)
			for (const lado of veh === 'A18' ? [1, -1] : [1]) {
				const z = (lado * ANCHO) / 2
				caja(1.32, 2.26, 0.03, negro, p, PISO + 1.22, z + lado * 0.012, m)
				for (const s2 of [-1, 1]) {
					caja(
						0.61,
						2.12,
						0.03,
						vidrio,
						p + s2 * 0.32,
						PISO + 1.22,
						z + lado * 0.028,
						m,
					)
					caja(
						0.035,
						1.1,
						0.035,
						new THREE.MeshStandardMaterial({
							color: '#ffc21a',
							roughness: 0.5,
						}),
						p + s2 * 0.1,
						PISO + 1.15,
						z + lado * 0.06,
						m,
					)
				}
			}
		const lt = L - 1.8
		const techo = new THREE.Mesh(
			new THREE.ExtrudeGeometry(
				(() => {
					const q = new THREE.Shape()
					q.moveTo(-lt / 2, 0)
					q.lineTo(lt / 2, 0)
					q.lineTo(lt / 2 - 0.35, 0.3)
					q.lineTo(-lt / 2 + 0.2, 0.3)
					q.closePath()
					return q
				})(),
				{
					depth: 1.7,
					bevelEnabled: true,
					bevelSize: 0.04,
					bevelThickness: 0.06,
					bevelSegments: 3,
				},
			),
			gris,
		)
		techo.position.set(-0.25, PISO + H + 0.02, -0.85)
		m.add(techo)
		if (frente) {
			const pf = new THREE.Shape()
			pf.moveTo(-1.08, 0)
			pf.lineTo(1.08, 0)
			pf.quadraticCurveTo(1.16, 0, 1.16, 0.1)
			pf.lineTo(1.1, 1.62)
			pf.quadraticCurveTo(1.08, 1.72, 0.96, 1.72)
			pf.lineTo(-0.96, 1.72)
			pf.quadraticCurveTo(-1.08, 1.72, -1.1, 1.62)
			pf.lineTo(-1.16, 0.1)
			pf.quadraticCurveTo(-1.16, 0, -1.08, 0)
			const par = new THREE.Mesh(
				new THREE.ExtrudeGeometry(pf, {
					depth: 0.04,
					bevelEnabled: true,
					bevelSize: 0.02,
					bevelThickness: 0.02,
					bevelSegments: 2,
				}),
				vidrio,
			)
			const giro = Math.atan2(inc * 0.8, H - rf - 1.1)
			par.rotation.set(-giro, Math.PI / 2, 0, 'YXZ')
			par.position.set(b - 0.005, PISO + 0.98, 0)
			m.add(par)
			const led = new THREE.Mesh(
				new THREE.PlaneGeometry(1.85, 0.27),
				new THREE.MeshBasicMaterial({
					map: lienzo(1110, 162, (c) => {
						c.fillStyle = '#07090c'
						c.fillRect(0, 0, 1110, 162)
						c.fillStyle = '#ffb52e'
						c.font = '700 104px "Inter Variable",Arial'
						c.textBaseline = 'middle'
						c.fillText(code, 26, 86)
						c.font = '600 78px "Inter Variable",Arial'
						c.fillText(destino, 220, 86, 860)
					}),
				}),
			)
			led.rotation.set(-giro, Math.PI / 2, 0, 'YXZ')
			led.position.set(
				b - 0.005 - Math.sin(giro) * 1.45 + 0.085,
				PISO + 0.98 + Math.cos(giro) * 1.5,
				0,
			)
			m.add(led)
			for (const z of [-0.92, 0.92]) {
				caja(0.05, 0.1, 0.46, luz, b + 0.04, PISO + 0.66, z, m)
				caja(
					0.05,
					0.04,
					0.46,
					new THREE.MeshBasicMaterial({ color: '#ffb52e' }),
					b + 0.04,
					PISO + 0.56,
					z,
					m,
				)
			}
			for (const z of [-1.5, 1.5]) {
				caja(0.1, 0.42, 0.22, negro, b + 0.12, PISO + 2.05, z, m)
				caja(0.3, 0.05, 0.05, negro, b - 0.02, PISO + 2.36, z * 0.93, m)
			}
			caja(0.04, 0.22, 1.5, negro, b + 0.035, PISO + 0.2, 0, m)
			const e = new THREE.Mesh(
				new THREE.PlaneGeometry(0.42, 0.42),
				new THREE.MeshBasicMaterial({
					transparent: true,
					map: lienzo(256, 256, (c) => {
						c.strokeStyle = '#fff'
						c.lineWidth = 24
						c.lineJoin = 'round'
						for (const [x, y] of [
							[128, 68],
							[188, 128],
							[128, 188],
							[68, 128],
						]) {
							c.beginPath()
							c.moveTo(x, y - 48)
							c.lineTo(x + 48, y)
							c.lineTo(x, y + 48)
							c.lineTo(x - 48, y)
							c.closePath()
							c.stroke()
						}
					}),
				}),
			)
			e.rotation.y = Math.PI / 2
			e.position.set(b + 0.055, PISO + 0.66, 0)
			m.add(e)
		}
		if (cola)
			for (const z of [-1.12, 1.12])
				caja(0.03, 0.6, 0.12, roja, a - 0.05, PISO + 1.1, z, m)
		return m
	}
	const espejo = (_: THREE.Texture, c: string, L: number, n: string) => {
		const base = librea(c, L, 0.98, '')
		const k = base.image as HTMLCanvasElement
		return lienzo(k.width, k.height, (x) => {
			x.translate(k.width, 0)
			x.scale(-1, 1)
			x.drawImage(k, 0, 0)
			x.setTransform(1, 0, 0, 1, 0, 0)
			if (n) {
				x.fillStyle = '#fff'
				x.font = `800 ${k.height * 0.46}px "Inter Variable",Arial`
				x.textBaseline = 'middle'
				x.fillText(n, k.width * 0.07, k.height * 0.5)
			}
		})
	}

	if (veh === 'A18') {
		const f = modulo(10.1, true, false, [2.35, -3.1], [3.98, -0.1]),
			t = modulo(6.6, false, true, [-1.3], [1.35])
		f.position.x = 3.95
		t.position.x = -5.7
		g.add(f, t)
		for (let i = 0; i < 7; i++) {
			const k = i % 2 ? 0.12 : 0
			caja(
				0.19,
				2.72 - k,
				ANCHO - 0.1 - k * 2,
				goma,
				-2.27 + i * 0.19,
				PISO + 1.4,
				0,
				g,
			)
		}
	} else if (veh === 'E12')
		g.add(modulo(12, true, true, [3.25, -2.75], [4.95, 0.35]))
	else g.add(modulo(10, true, true, [2.35, -2.35], [4.0, -0.5]))
	return g
}

export function visor(el: HTMLElement) {
	const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
	r.setPixelRatio(Math.min(2, devicePixelRatio))
	r.toneMapping = THREE.NeutralToneMapping
	r.toneMappingExposure = 0.95
	r.shadowMap.enabled = true
	r.shadowMap.type = THREE.PCFSoftShadowMap
	el.append(r.domElement)
	const s = new THREE.Scene(),
		cam = new THREE.PerspectiveCamera(26, 2, 0.1, 200),
		pm = new THREE.PMREMGenerator(r)
	s.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
	s.environmentIntensity = 0.42
	const sol = new THREE.DirectionalLight('#fff', 1.7)
	sol.position.set(9, 16, 12)
	sol.castShadow = true
	sol.shadow.mapSize.set(2048, 2048)
	Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9 })
	sol.shadow.radius = 6
	s.add(sol)
	const suelo = new THREE.Mesh(
		new THREE.PlaneGeometry(80, 80),
		new THREE.ShadowMaterial({ opacity: 0.3 }),
	)
	suelo.rotation.x = -Math.PI / 2
	suelo.receiveShadow = true
	s.add(suelo)
	const o = new OrbitControls(cam, r.domElement)
	Object.assign(o, {
		enableZoom: false,
		enablePan: false,
		enableDamping: true,
		minPolarAngle: 0.9,
		maxPolarAngle: 1.5,
		autoRotateSpeed: 0.7,
		autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches,
	})
	o.target.set(0, 1.45, 0)
	r.domElement.style.touchAction = 'pan-y'
	let bus: THREE.Group | null = null,
		largo = 18,
		visible = false
	const encuadra = () => {
		const w = el.clientWidth,
			h = el.clientHeight
		r.setSize(w, h)
		cam.aspect = w / h
		const d = Math.max(
			(largo * 0.7) / (Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
			15,
		)
		const dir = cam.position.clone().sub(o.target)
		if (dir.length() < 1 || !bus) dir.set(0.62, 0.25, 1)
		cam.position.copy(o.target).add(dir.normalize().multiplyScalar(d))
		cam.updateProjectionMatrix()
	}
	const pinta = () => {
		if (!visible) return
		o.update()
		r.render(s, cam)
		requestAnimationFrame(pinta)
	}
	new ResizeObserver(encuadra).observe(el)
	new IntersectionObserver(([e]) => {
		const v = e.isIntersecting
		if (v && !visible) {
			visible = true
			pinta()
		} else visible = v
	}).observe(el)
	return (
		veh: Veh,
		L: number,
		color: string,
		code: string,
		destino: string,
	) => {
		if (bus) {
			s.remove(bus)
			bus.traverse((x) => {
				if (x instanceof THREE.Mesh) {
					x.geometry.dispose()
					for (const m of [x.material].flat()) {
						m.map?.dispose()
						m.dispose()
					}
				}
			})
		}
		const nuevo = autobus(veh, color, code, destino)
		nuevo.traverse((x) => {
			if (x instanceof THREE.Mesh) x.castShadow = true
		})
		largo = L
		s.add(nuevo)
		encuadra()
		bus = nuevo
	}
}
