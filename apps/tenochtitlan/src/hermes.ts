/** What the shared city uses and Hermes lacks. */
Object.defineProperties(Array.prototype, {
	toSorted: {
		configurable: true,
		value(this: unknown[], order?: (a: unknown, b: unknown) => number) {
			return this.slice().sort(order)
		},
	},
	toReversed: {
		configurable: true,
		value(this: unknown[]) {
			return this.slice().reverse()
		},
	},
})
