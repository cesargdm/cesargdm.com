/** Phones and tablets, whose graphics do the same work with less of everything. */
export const SMALL =
	typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
