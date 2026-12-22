let since = 0

/** Awaited inside long work, lets the page draw and answer input in between. */
export async function breathe() {
	if (performance.now() - since < 10) return
	const { scheduler } = globalThis as {
		scheduler?: { yield?: () => Promise<void> }
	}
	await (scheduler?.yield
		? scheduler.yield()
		: new Promise((resolve) => {
				setTimeout(resolve, 0)
			}))
	since = performance.now()
}
