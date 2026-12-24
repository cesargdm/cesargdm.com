import { globalStyle, style } from '@vanilla-extract/css'

import { vars } from '@/styles/theme.css'

const NARROW = '(max-width: 640px)'
const SHORT = '(max-height: 500px)'
const LEFT = `max(${vars.space.large}, env(safe-area-inset-left))`
const RIGHT = `max(${vars.space.large}, env(safe-area-inset-right))`
const INK = '#fdf6e6'
const GLASS = 'rgba(24, 20, 15, 0.72)'

/* Full bleed, and short of the viewport so the page below stays reachable. */
export const frame = style({
	position: 'relative',
	overflow: 'hidden',
	width: '100vw',
	height: 'calc(100svh - 72px)',
	minHeight: 420,
	marginLeft: 'calc(50% - 50vw)',
	marginTop: `calc(-1 * (${vars.sizes.navBar} + ${vars.space.xxlarge}))`,
	marginBottom: vars.space.xxlarge,
	backgroundColor: '#8fb0c4',
	color: INK,
	'@media': {
		[SHORT]: { height: 'calc(100svh - 48px)', minHeight: 260 },
	},
})

const fill = style({
	position: 'absolute',
	inset: 0,
	display: 'block',
	width: '100%',
	height: '100%',
})

export const poster = style([fill, { objectFit: 'cover' }])

export const canvas = style([
	fill,
	{
		opacity: 0,
		transition: 'opacity 900ms ease',
		// The page scrolls past until the visitor asks to look round.
		pointerEvents: 'none',
		selectors: {
			'&[data-shown]': { opacity: 1 },
			'&[data-live]': { pointerEvents: 'auto' },
		},
		cursor: 'grab',
		':active': { cursor: 'grabbing' },
		':focus-visible': {
			outline: `2px solid ${vars.colors.primary}`,
			outlineOffset: '-2px',
		},
	},
])

export const title = style({
	position: 'absolute',
	inset: 0,
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'flex-end',
	alignItems: 'flex-start',
	gap: vars.space.medium,
	padding: `${vars.space.xxlarge} ${RIGHT} ${vars.space.xxlarge} ${LEFT}`,
	backgroundImage:
		'linear-gradient(to top, rgba(16, 12, 8, 0.78), rgba(16, 12, 8, 0.3) 38%, transparent 62%)',
	transition: 'opacity 400ms ease',
	selectors: {
		'&[data-away]': {
			opacity: 0,
			visibility: 'hidden',
			// Only on the way out: what is still hidden cannot take the focus back.
			transition: 'opacity 400ms ease, visibility 400ms',
		},
	},
})
globalStyle(`${title} h1`, {
	fontSize: 'clamp(2.75rem, 10vw, 7rem)',
	fontWeight: vars.fontWeight.bold,
	lineHeight: 1,
	letterSpacing: '-0.03em',
	color: INK,
})
globalStyle(`${title} p`, {
	maxWidth: '34ch',
	fontSize: vars.fontSize.medium,
	color: INK,
})

export const explore = style({
	minHeight: 48,
	marginTop: vars.space.small,
	padding: `0 ${vars.space.xlarge}`,
	borderRadius: vars.borderRadius.full,
	backgroundColor: INK,
	color: '#1c1813',
	fontWeight: vars.fontWeight.bold,
	cursor: 'pointer',
	// A click anywhere on the view will do.
	'::after': { content: '', position: 'absolute', inset: 0 },
	// The site's press-in would shrink that area to the button in mid-click.
	':active': { transform: 'none' },
	':focus-visible': { outline: `3px solid ${INK}`, outlineOffset: 3 },
})

export const play = style({
	// Above the click area that opens the view.
	position: 'relative',
	zIndex: 1,
	padding: `${vars.space.medium} 0`,
	color: INK,
	fontWeight: vars.fontWeight.bold,
	textDecoration: 'underline',
	textUnderlineOffset: '0.2em',
	':focus-visible': { outline: `3px solid ${INK}`, outlineOffset: 3 },
})

export const leave = style({
	position: 'absolute',
	top: `calc(${vars.sizes.navBar} + ${vars.space.large})`,
	left: LEFT,
	display: 'flex',
	alignItems: 'center',
	gap: vars.space.small,
	minHeight: 44,
	padding: `0 ${vars.space.large}`,
	borderRadius: vars.borderRadius.full,
	backgroundColor: GLASS,
	color: INK,
	fontSize: vars.fontSize.small,
	cursor: 'pointer',
})

export const labels = style({
	position: 'absolute',
	inset: 0,
	overflow: 'hidden',
	pointerEvents: 'none',
	selectors: { '&[hidden]': { display: 'none' } },
})

const SHADOW = '0 1px 2px rgba(0, 0, 0, 0.9), 0 0 10px rgba(0, 0, 0, 0.75)'

const tag = style({
	position: 'absolute',
	top: 0,
	left: 0,
	visibility: 'hidden',
	whiteSpace: 'nowrap',
	fontSize: vars.fontSize.xsmall,
	fontWeight: vars.fontWeight.medium,
	color: INK,
})

export const label = style([
	tag,
	{
		minHeight: 24,
		padding: '4px 10px',
		borderRadius: vars.borderRadius.full,
		fontWeight: vars.fontWeight.bold,
		textShadow: SHADOW,
		pointerEvents: 'auto',
		cursor: 'pointer',
		':hover': { backgroundColor: GLASS },
		':focus-visible': { outline: `2px solid ${INK}` },
	},
])

export const town = style([
	tag,
	{
		fontStyle: 'italic',
		textShadow: '0 0 4px rgba(0, 0, 0, 0.9), 0 0 10px rgba(0, 0, 0, 0.6)',
	},
])

export const controls = style({
	position: 'absolute',
	left: LEFT,
	bottom: `max(${vars.space.large}, env(safe-area-inset-bottom))`,
	display: 'flex',
	alignItems: 'center',
	flexWrap: 'wrap',
	gap: vars.space.large,
	maxWidth: `calc(100% - 2 * ${vars.space.large})`,
	padding: `${vars.space.medium} ${vars.space.large}`,
	borderRadius: vars.borderRadius.large,
	backgroundColor: GLASS,
	'@media': {
		[NARROW]: { right: vars.space.large, gap: vars.space.medium },
	},
})

export const select = style({
	maxWidth: 200,
	'@media': { [NARROW]: { maxWidth: '46%' } },
})

export const hour = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space.medium,
	width: 200,
	'@media': { [NARROW]: { flex: 1, width: 'auto' } },
})

export const clock = style({
	minWidth: '5ch',
	textAlign: 'right',
	fontSize: vars.fontSize.small,
	fontVariantNumeric: 'tabular-nums',
})

export const help = style({
	fontSize: vars.fontSize.xsmall,
	opacity: 0.85,
	'@media': {
		[NARROW]: { display: 'none' },
		'(pointer: coarse)': { display: 'none' },
	},
})

export const rain = style({
	display: 'flex',
	alignItems: 'center',
	gap: vars.space.small,
	minHeight: 24,
	fontSize: vars.fontSize.small,
	cursor: 'pointer',
})

export const touch = style({
	display: 'none',
	fontSize: vars.fontSize.xsmall,
	opacity: 0.85,
	'@media': { '(pointer: coarse)': { display: 'block' } },
})

export const panel = style({
	position: 'absolute',
	top: `calc(${vars.sizes.navBar} + ${vars.space.large})`,
	right: RIGHT,
	width: 320,
	maxHeight: `calc(100% - ${vars.sizes.navBar} - 120px)`,
	overflow: 'auto',
	padding: vars.space.large,
	borderRadius: vars.borderRadius.large,
	backgroundColor: 'rgba(24, 20, 15, 0.86)',
	outline: 'none',
	fontSize: vars.fontSize.small,
	lineHeight: 1.5,
	'@media': {
		[NARROW]: {
			top: 'auto',
			bottom: 88,
			left: vars.space.large,
			width: 'auto',
			maxHeight: '42%',
		},
		[SHORT]: { maxHeight: `calc(100% - ${vars.sizes.navBar} - 88px)` },
	},
})

globalStyle(`${panel} h2`, {
	fontSize: vars.fontSize.medium,
	paddingRight: vars.space.xxlarge,
	color: INK,
})
globalStyle(`${panel} p`, { marginTop: vars.space.small, color: INK })
globalStyle(`${panel} a`, { color: '#ffd166', textDecoration: 'underline' })

export const close = style({
	position: 'absolute',
	top: 6,
	right: 6,
	display: 'grid',
	placeItems: 'center',
	width: 36,
	height: 36,
	borderRadius: vars.borderRadius.full,
	color: INK,
	cursor: 'pointer',
	background: 'none',
})

export const drives = style({
	display: 'grid',
	gridTemplateColumns: '1fr 1fr',
	gap: `${vars.space.small} ${vars.space.medium}`,
	marginTop: vars.space.medium,
	fontSize: vars.fontSize.xsmall,
})
globalStyle(`${drives} dd`, { margin: 0 })
globalStyle(`${drives} meter`, { width: '100%' })

export const evidence = style({
	fontSize: vars.fontSize.xsmall,
	fontWeight: vars.fontWeight.medium,
	opacity: 0.85,
})

export const sources = style({
	marginTop: vars.space.medium,
	fontSize: vars.fontSize.xsmall,
	listStyle: 'none',
})

export const text = style({
	maxWidth: 860,
	margin: '0 auto',
	lineHeight: 1.6,
})
globalStyle(`${text} h2`, {
	marginTop: vars.space.xxlarge,
	fontSize: vars.fontSize.large,
})
globalStyle(`${text} h3`, {
	marginTop: vars.space.large,
	fontSize: vars.fontSize.medium,
})
globalStyle(`${text} p, ${text} li`, { color: vars.colors.text.secondary })
globalStyle(`${text} p`, { marginTop: vars.space.medium })
globalStyle(`${text} a`, { color: vars.colors.primary })

export const catalog = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
	gap: vars.space.xlarge,
	fontSize: vars.fontSize.small,
})

export const sourceList = style({
	marginTop: vars.space.medium,
	fontSize: vars.fontSize.small,
	listStyle: 'none',
})

export const shot = style({
	marginTop: vars.space.large,
	width: '100%',
	height: 'auto',
	borderRadius: vars.borderRadius.large,
})
