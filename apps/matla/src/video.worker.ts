/** Los assets de Workers ignoran Range y Safari no reproduce video sin respuestas 206. */
export default {
	async fetch(
		req: Request,
		env: { ASSETS: { fetch(r: Request | string): Promise<Response> } },
	): Promise<Response> {
		const res = await env.ASSETS.fetch(req.url),
			m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '')
		const h = new Headers(res.headers)
		h.set('accept-ranges', 'bytes')
		if (res.status !== 200 || req.method !== 'GET' || !m || !(m[1] || m[2]))
			return new Response(req.method === 'HEAD' ? null : res.body, {
				status: res.status,
				headers: h,
			})
		// ponytail: lee el archivo completo (<25 MiB) por petición; pasar a R2 si el tráfico de video crece.
		const b = await res.arrayBuffer(),
			n = b.byteLength
		const a = m[1] ? Number(m[1]) : Math.max(0, n - Number(m[2])),
			z = m[1] && m[2] ? Math.min(Number(m[2]), n - 1) : n - 1
		if (a > z)
			return new Response(null, {
				status: 416,
				headers: { 'content-range': `bytes */${n}` },
			})
		h.set('content-range', `bytes ${a}-${z}/${n}`)
		h.set('content-length', String(z - a + 1))
		return new Response(b.slice(a, z + 1), { status: 206, headers: h })
	},
}
