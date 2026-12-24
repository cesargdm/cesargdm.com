/** Red de rombos: matlatl, "red" en náhuatl. */
export const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke-width="3.4" stroke-linejoin="round"><path d="M16 2.5 22.7 9.2 16 16 9.3 9.2Z" stroke="#1769E0"/><path d="M22.8 9.3 29.5 16 22.8 22.7 16 16Z" stroke="#DB1F7F"/><path d="M16 16 22.7 22.8 16 29.5 9.3 22.8Z" stroke="#F2A100"/><path d="M9.2 9.3 16 16 9.2 22.7 2.5 16Z" stroke="#00A878"/></g></svg>`
export const marca = (href = '/') =>
	`<a class="marca" href="${href}">${LOGO}Matla</a>`
export const cod = (l: { code: string; color: string }) =>
	`<span class="cod${l.color === '#F2A100' ? ' ambar' : ''}" style="--c:${l.color}">${l.code}</span>`
