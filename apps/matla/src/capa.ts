import type { CustomLayerInterface, Map as Mapa } from 'maplibre-gl'

import { type Corridas, METRO, type Trazo } from './datos'

const CUBO_VS = `#version 300 es
in vec3 p; in vec3 n; in vec2 ipos; in vec2 idir; in vec3 isize; in vec3 icol; in float iload;
uniform mat4 m; uniform float mz;
out vec3 vl; out vec3 vn; out vec3 vc; out float vload; out vec3 vs;
void main(){ vec3 q=p*isize; vec2 r=vec2(q.x*idir.x-q.y*idir.y, q.x*idir.y+q.y*idir.x);
 gl_Position=m*vec4(ipos+r*mz,q.z*mz,1.); vl=p; vs=isize; vn=vec3(n.x*idir.x-n.y*idir.y,n.x*idir.y+n.y*idir.x,n.z); vc=icol; vload=iload; }`
const CUBO_FS = `#version 300 es
precision highp float; in vec3 vl; in vec3 vn; in vec3 vc; in float vload; in vec3 vs; uniform float noche; uniform float lejos; out vec4 o;
void main(){ vec3 c=vc; float luz=.72+.28*max(0.,dot(normalize(vn),normalize(vec3(-.4,-.7,.8))));
 if(vn.z>.5){ c=mix(vc,vec3(1.),.10); float e=smoothstep(.30,.33,abs(vl.y)); c=mix(c,vc*.86,e); if(abs(vl.y)<.2&&abs(vl.x)<.32) c=mix(c,vec3(.93),.55);}
 else { if(vl.z>.42&&vl.z<.84){ float k=abs(fract(vl.x*vs.x/1.6)-.5); vec3 v=mix(vec3(.10,.15,.22),vec3(1.,.87,.6),noche*.9); c=mix(v,vc*.7,smoothstep(.45,.48,k)); } else if(vl.z<.12) c=vec3(.08); }
 c=mix(c,mix(vc*.78,mix(vc,vec3(1.),.25),noche),lejos); luz=mix(luz,1.,lejos*.75); luz=mix(luz,luz*.85+.12,noche); o=vec4(c*luz,1.); }`
const PTO_VS = `#version 300 es
in vec2 ipos; in vec4 icol; in float isz; uniform mat4 m; uniform float dpr; out vec4 c; out float s;
void main(){ gl_Position=m*vec4(ipos,0.,1.); gl_PointSize=abs(isz)*dpr; c=icol; s=isz; }`
const PTO_FS = `#version 300 es
precision highp float; in vec4 c; in float s; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; float w=fwidth(r); float a=1.-smoothstep(1.-w*1.5,1.,r); if(s<0.) a*=smoothstep(.74-w,.74,r); o=vec4(c.rgb,1.)*c.a*a; }`

const COLOR_PIE = { dia: [0.09, 0.14, 0.22], noche: [0.93, 0.96, 1] }
const ESPERA = [0.95, 0.52, 0.05]
const MAXB = 12000,
	MAXP = 40000
export type Conteo = {
	buses: number
	abordo: number
	caminan: number
	esperan: number
}

export class Capa implements CustomLayerInterface {
	id = 'matla'
	type = 'custom' as const
	renderingMode = '3d' as const
	t = 480
	noche = 0
	c: Corridas | null = null
	filtro: number | null = null
	sel = -1
	gente = true
	cuenta: Conteo = { buses: 0, abordo: 0, caminan: 0, esperan: 0 }
	/** posición mercator de cada corrida activa, para selección y seguimiento */
	activas: { r: number; x: number; y: number }[] = []
	private m!: Mapa
	private g!: WebGL2RenderingContext
	private pc!: WebGLProgram
	private pp!: WebGLProgram
	private va!: WebGLVertexArrayObject
	private vp!: WebGLVertexArrayObject
	private bi!: WebGLBuffer
	private bp!: WebGLBuffer
	private ib = new Float32Array(MAXB * 11)
	private pb = new Float32Array(MAXP * 7)
	constructor(public T: Trazo[]) {}

	onAdd(m: Mapa, gl: WebGLRenderingContext | WebGL2RenderingContext) {
		this.m = m
		const g = (this.g = gl as WebGL2RenderingContext)
		const prog = (v: string, f: string) => {
			const p = g.createProgram()!
			for (const [t, s] of [
				[g.VERTEX_SHADER, v],
				[g.FRAGMENT_SHADER, f],
			] as const) {
				const h = g.createShader(t)!
				g.shaderSource(h, s)
				g.compileShader(h)
				if (!g.getShaderParameter(h, g.COMPILE_STATUS))
					throw new Error(g.getShaderInfoLog(h) ?? 'shader')
				g.attachShader(p, h)
			}
			g.linkProgram(p)
			return p
		}
		this.pc = prog(CUBO_VS, CUBO_FS)
		this.pp = prog(PTO_VS, PTO_FS)
		const v: number[] = []
		for (let a = 0; a < 3; a++)
			for (const s of [-1, 1]) {
				if (a === 2 && s < 0) continue
				for (const [i, j] of [
					[-1, -1],
					[1, -1],
					[1, 1],
					[-1, -1],
					[1, 1],
					[-1, 1],
				]) {
					const q = [0, 0, 0]
					q[a] = s
					q[(a + 1) % 3] = i
					q[(a + 2) % 3] = j
					const n = [0, 0, 0]
					n[a] = s
					v.push(q[0] / 2, q[1] / 2, (q[2] + 1) / 2, ...n)
				}
			}
		const at = (
			p: WebGLProgram,
			n: string,
			s: number,
			st: number,
			o: number,
			inst: boolean,
		) => {
			const l = g.getAttribLocation(p, n)
			if (l < 0) return
			g.enableVertexAttribArray(l)
			g.vertexAttribPointer(l, s, g.FLOAT, false, st * 4, o * 4)
			g.vertexAttribDivisor(l, inst ? 1 : 0)
		}
		this.va = g.createVertexArray()!
		g.bindVertexArray(this.va)
		g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
		g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW)
		at(this.pc, 'p', 3, 6, 0, false)
		at(this.pc, 'n', 3, 6, 3, false)
		this.bi = g.createBuffer()!
		g.bindBuffer(g.ARRAY_BUFFER, this.bi)
		g.bufferData(g.ARRAY_BUFFER, this.ib.byteLength, g.DYNAMIC_DRAW)
		at(this.pc, 'ipos', 2, 11, 0, true)
		at(this.pc, 'idir', 2, 11, 2, true)
		at(this.pc, 'isize', 3, 11, 4, true)
		at(this.pc, 'icol', 3, 11, 7, true)
		at(this.pc, 'iload', 1, 11, 10, true)
		this.vp = g.createVertexArray()!
		g.bindVertexArray(this.vp)
		this.bp = g.createBuffer()!
		g.bindBuffer(g.ARRAY_BUFFER, this.bp)
		g.bufferData(g.ARRAY_BUFFER, this.pb.byteLength, g.DYNAMIC_DRAW)
		at(this.pp, 'ipos', 2, 7, 0, false)
		at(this.pp, 'icol', 4, 7, 2, false)
		at(this.pp, 'isz', 1, 7, 6, false)
		g.bindVertexArray(null)
	}

	/** índice de parada (última visitada) y fracción hacia la siguiente */
	tramo(r: number, t: number): [number, number] {
		const c = this.c!,
			o = c.off[r],
			n = c.off[r + 1] - o
		let k = 0
		while (k < n - 2 && c.arr[o + k + 1] <= t) k++
		const a = c.arr[o + k],
			b = c.arr[o + k + 1],
			g = b - a,
			pausa = Math.min(0.4, g * 0.3)
		const u = Math.min(
			1,
			Math.max(0, (t - a - pausa) / Math.max(1e-3, g - pausa)),
		)
		return [k, u * u * (3 - 2 * u) * 0.35 + u * 0.65]
	}
	private o = [0, 0, 1, 0]
	punto(T: Trazo, dist: number) {
		const d = T.d
		let a = 0,
			b = d.length - 1
		while (b - a > 1) {
			const m = (a + b) >> 1
			if (d[m] <= dist) a = m
			else b = m
		}
		const L = d[b] - d[a] || 1,
			u = Math.min(1, Math.max(0, (dist - d[a]) / L)),
			x = T.x[b] - T.x[a],
			y = T.y[b] - T.y[a],
			h = Math.hypot(x, y) || 1
		this.o[0] = T.x[a] + x * u
		this.o[1] = T.y[a] + y * u
		this.o[2] = x / h
		this.o[3] = y / h
		return this.o
	}
	distancia(r: number, t: number) {
		const [k, u] = this.tramo(r, t),
			T = this.T[this.c!.ld[r]],
			a = T.d[T.si[k]]
		return a + (T.d[T.si[k + 1]] - a) * u
	}

	render(
		_: unknown,
		args: { defaultProjectionData: { mainMatrix: ArrayLike<number> } },
	) {
		const c = this.c
		if (!c) return
		const g = this.g,
			t = this.t,
			z = this.m.getZoom(),
			ce = this.m.getCenter(),
			X0 = (ce.lng + 180) / 360,
			Y0 =
				0.5 -
				Math.log(Math.tan(Math.PI / 4 + (ce.lat * Math.PI) / 360)) /
					(2 * Math.PI)
		const mpp = (40075016.7 * 0.9438) / (512 * 2 ** z)
		const E = Math.max(
			1.6,
			((z < 11 ? 7 : 7 + Math.min(6, (z - 11) * 2.4)) * mpp) / 12,
		)
		const B = this.ib,
			P = this.pb
		let nb = 0,
			np = 0,
			abordo = 0,
			buses = 0
		this.activas.length = 0
		const pos = new Map<number, number>()
		for (let r = 0; r < c.nR; r++) {
			if (c.t0[r] > t) break
			if (c.tf[r] <= t) continue
			const l = c.ld[r],
				T = this.T[l],
				[k] = this.tramo(r, t),
				ds = this.distancia(r, t),
				q = c.carga[c.off[r] + k]
			const [x, y, ux, uy] = this.punto(T, ds)
			if (T.ln) {
				buses++
				abordo += q
			}
			pos.set(r, this.activas.length)
			this.activas.push({ r, x, y })
			const ver = this.filtro === null || this.filtro === l >> 1
			if (!ver && r !== this.sel) continue
			const s = r === this.sel ? E * 1.35 : E,
				art = T.largo > 12
			const caja = (
				px: number,
				py: number,
				dx: number,
				dy: number,
				L: number,
			) => {
				if (nb < MAXB)
					B.set(
						[
							px - X0,
							py - Y0,
							dx,
							dy,
							L * s,
							2.55 * s * (E > 3 ? 1.25 : 1),
							3.2 * s,
							...T.color,
							q / T.plazas,
						],
						nb++ * 11,
					)
			}
			if (T.ln && !art) caja(x, y, ux, uy, T.largo)
			else {
				const n = T.ln ? 2 : z > 12 ? 5 : 2,
					seg = T.ln ? 8.8 : z > 12 ? 20 : 14
				caja(x, y, ux, uy, seg)
				for (let i = 1; i < n; i++) {
					const [a, b, u, w] = this.punto(
						T,
						Math.max(0, ds - i * (seg + 0.5) * s),
					)
					caja(a, b, u, w, seg)
				}
			}
		}
		let caminan = 0,
			esperan = 0
		const pie = COLOR_PIE.dia.map(
				(v, i) => v + (COLOR_PIE.noche[i] - v) * this.noche,
			),
			tam = Math.min(9, Math.max(2.5, 2.6 + (z - 11) * 1.25)),
			T12 = t * 12,
			vel = METRO * 61
		const pto = (
			x: number,
			y: number,
			cr: number,
			cg: number,
			cb: number,
			al: number,
			sz: number,
		) => {
			if (np < MAXP) {
				const i = np++ * 7
				P[i] = x - X0
				P[i + 1] = y - Y0
				P[i + 2] = cr
				P[i + 3] = cg
				P[i + 4] = cb
				P[i + 5] = al
				P[i + 6] = sz
			}
		}
		for (let a = 0; a < c.nA; a++) {
			if (c.a0[a] > T12) break
			if (c.a1[a] <= T12) continue
			let px = c.ox[a],
				py = c.oy[a],
				tp = c.a0[a] / 12,
				listo = false
			const interesa = this.filtro === null
			for (let i = c.lp[a]; i < c.lp[a + 1]; i++) {
				const r = c.lr[i],
					l = c.ld[r],
					T = this.T[l],
					tb = c.arr[c.off[r] + c.lb[i]],
					ta = c.arr[c.off[r] + c.la[i]],
					vis = interesa || this.filtro === l >> 1
				const sb = T.si[c.lb[i]],
					sx = T.x[sb],
					sy = T.y[sb]
				if (t < tb) {
					const D = Math.hypot(sx - px, sy - py),
						w = Math.min(tb, tp + D / vel),
						u = w > tp ? Math.min(1, (t - tp) / (w - tp)) : 1
					if (u < 1) {
						caminan++
						if (this.gente && vis)
							pto(
								px + (sx - px) * u,
								py + (sy - py) * u,
								pie[0],
								pie[1],
								pie[2],
								0.8,
								tam,
							)
					} else {
						esperan++
						if (this.gente && vis) {
							const j = (a * 2654435761) >>> 0,
								g1 = (j & 255) / 255 - 0.5,
								g2 = ((j >> 8) & 255) / 255 - 0.5,
								f = (6 + E * 2) * METRO
							pto(
								sx + g1 * f,
								sy + g2 * f,
								ESPERA[0],
								ESPERA[1],
								ESPERA[2],
								0.95,
								tam,
							)
						}
					}
					listo = true
					break
				}
				if (t < ta) {
					if (this.gente && vis) {
						const k = pos.get(r)
						if (k !== undefined) {
							const b = this.activas[k],
								j = (a * 2654435761) >>> 0,
								f = E * METRO * (z > 15 ? 0.001 : 5.5)
							pto(
								b.x + ((j & 255) / 255 - 0.5) * f,
								b.y + (((j >> 8) & 255) / 255 - 0.5) * f,
								T.color[0],
								T.color[1],
								T.color[2],
								0.95,
								z > 15 ? 0.01 : tam * 0.9,
							)
						}
					}
					listo = true
					break
				}
				const sa = T.si[c.la[i]]
				px = T.x[sa]
				py = T.y[sa]
				tp = ta
			}
			if (!listo) {
				caminan++
				if (this.gente && interesa) {
					const u = Math.min(1, (t - tp) / Math.max(0.01, c.a1[a] / 12 - tp))
					pto(
						px + (c.dx[a] - px) * u,
						py + (c.dy[a] - py) * u,
						pie[0],
						pie[1],
						pie[2],
						0.8,
						tam,
					)
				}
			}
		}
		this.cuenta = {
			buses,
			abordo,
			caminan: caminan * 10,
			esperan: esperan * 10,
		}
		const kSel = pos.get(this.sel)
		if (kSel !== undefined) {
			const b = this.activas[kSel]
			pto(b.x, b.y, pie[0], pie[1], pie[2], 1, -Math.max(34, (22 * E) / mpp))
		}

		const M = args.defaultProjectionData.mainMatrix,
			R = new Float32Array(16)
		for (let i = 0; i < 16; i++) R[i] = M[i]
		for (let i = 0; i < 4; i++)
			R[12 + i] = M[i] * X0 + M[4 + i] * Y0 + M[12 + i]
		const u = (p: WebGLProgram, n: string) => g.getUniformLocation(p, n)
		g.disable(g.CULL_FACE)
		g.enable(g.BLEND)
		g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
		g.disable(g.DEPTH_TEST)
		g.useProgram(this.pp)
		g.uniformMatrix4fv(u(this.pp, 'm'), false, R)
		g.uniform1f(u(this.pp, 'dpr'), this.m.getPixelRatio())
		g.bindVertexArray(this.vp)
		g.bindBuffer(g.ARRAY_BUFFER, this.bp)
		g.bufferSubData(g.ARRAY_BUFFER, 0, P, 0, np * 7)
		g.drawArrays(g.POINTS, 0, np)
		g.enable(g.DEPTH_TEST)
		g.depthMask(true)
		g.depthFunc(g.LEQUAL)
		if (z < 14) g.clear(g.DEPTH_BUFFER_BIT)
		g.useProgram(this.pc)
		g.uniformMatrix4fv(u(this.pc, 'm'), false, R)
		g.uniform1f(u(this.pc, 'mz'), METRO)
		g.uniform1f(u(this.pc, 'noche'), this.noche)
		g.uniform1f(u(this.pc, 'lejos'), Math.min(1, Math.max(0, 14.5 - z)))
		g.bindVertexArray(this.va)
		g.bindBuffer(g.ARRAY_BUFFER, this.bi)
		g.bufferSubData(g.ARRAY_BUFFER, 0, B, 0, nb * 11)
		g.drawArraysInstanced(g.TRIANGLES, 0, 30, nb)
		g.bindVertexArray(null)
	}
}
