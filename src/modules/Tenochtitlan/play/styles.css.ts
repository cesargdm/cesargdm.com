import { globalStyle, style } from '@vanilla-extract/css'

import { vars } from '@/styles/theme.css'

const NARROW = '(max-width: 760px)'
/* A phone on its side. */
const SHORT = '(max-height: 500px)'
const LEFT = `max(${vars.space.medium}, env(safe-area-inset-left))`
const RIGHT = `max(${vars.space.medium}, env(safe-area-inset-right))`
const COARSE = '(pointer: coarse)'
const INK = '#fdf6e6'
const GOLD = '#ffd166'
const GLASS = 'rgba(24, 20, 15, 0.78)'
const SOLID = 'rgba(24, 20, 15, 0.93)'
const LINE = '1px solid rgba(253, 246, 230, 0.16)'

export const game = style({
	position: 'fixed',
	inset: 0,
	// Above the site's own navigation.
	zIndex: 2000,
	overflow: 'hidden',
	backgroundColor: '#8fb0c4',
	color: INK,
	fontSize: vars.fontSize.small,
	lineHeight: 1.35,
})
globalStyle(
	`${game} button, ${game} h2, ${game} h3, ${game} p, ${game} strong, ${game} legend`,
	{ color: 'inherit' },
)
globalStyle(`${game} button`, { font: 'inherit', cursor: 'pointer' })
globalStyle(`${game} button:disabled`, { cursor: 'default' })
globalStyle(`${game} :focus-visible`, {
	outline: `2px solid ${GOLD}`,
	outlineOffset: -2,
})
globalStyle(`${game} ul`, { listStyle: 'none', margin: 0, padding: 0 })
globalStyle(`${game} dl, ${game} dd`, { margin: 0 })

export const canvas = style({
	display: 'block',
	width: '100%',
	height: '100%',
	touchAction: 'none',
	selectors: { '&[data-tool]': { cursor: 'crosshair' } },
})

export const loading = style({
	position: 'absolute',
	inset: 0,
	display: 'grid',
	placeContent: 'center',
	justifyItems: 'center',
	gap: 12,
	color: '#1c1813',
})

export const tags = style({
	position: 'absolute',
	inset: 0,
	overflow: 'hidden',
	pointerEvents: 'none',
})
export const tag = style({
	position: 'absolute',
	top: 0,
	left: 0,
	visibility: 'hidden',
	display: 'grid',
	gap: 2,
	padding: '3px 8px',
	border: '2px solid transparent',
	borderRadius: vars.borderRadius.medium,
	backgroundColor: GLASS,
	fontSize: vars.fontSize.xsmall,
	whiteSpace: 'nowrap',
	pointerEvents: 'auto',
	selectors: {
		'&[data-side=enemy]': { backgroundColor: 'rgba(130, 28, 20, 0.88)' },
		'&[aria-pressed=true]': { borderColor: GOLD },
	},
})

export const top = style({
	position: 'absolute',
	top: 0,
	left: 0,
	right: 0,
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: `4px ${vars.space.large}`,
	padding: `max(6px, env(safe-area-inset-top)) ${RIGHT} 6px ${LEFT}`,
	backgroundColor: GLASS,
	fontVariantNumeric: 'tabular-nums',
})
export const stocks = style({
	display: 'flex',
	flex: '1 1 100%',
	gap: vars.space.large,
	overflowX: 'auto',
	scrollbarWidth: 'none',
})
globalStyle(`${stocks} li`, {
	display: 'flex',
	alignItems: 'center',
	gap: 4,
	flex: 'none',
})
globalStyle(`${stocks} button`, {
	display: 'flex',
	alignItems: 'center',
	gap: 4,
	padding: '2px 0',
	border: 0,
	background: 'none',
})
globalStyle(`${stocks} button[aria-pressed=true]`, {
	boxShadow: `0 2px 0 ${GOLD}`,
})
globalStyle(`${stocks} li[data-low] button`, { color: '#ff9c85' })
globalStyle(`${stocks} small`, { opacity: 0.75, fontSize: 11 })

export const vitals = style({
	display: 'flex',
	flexWrap: 'wrap',
	flex: 1,
	gap: `0 ${vars.space.large}`,
	'@media': {
		[NARROW]: {
			flex: '1 1 100%',
			flexWrap: 'nowrap',
			overflowX: 'auto',
			scrollbarWidth: 'none',
			whiteSpace: 'nowrap',
		},
		[SHORT]: {
			flex: '1 1 0',
			flexWrap: 'nowrap',
			alignItems: 'flex-end',
			columnGap: vars.space.medium,
			overflowX: 'auto',
			scrollbarWidth: 'none',
			whiteSpace: 'nowrap',
		},
	},
})
globalStyle(`${vitals} dt`, { fontSize: 11, opacity: 0.8 })
globalStyle(`${vitals} dd`, { fontWeight: vars.fontWeight.medium })
export const date = style({ marginLeft: 'auto', textAlign: 'right' })
globalStyle(`${date} dt`, { '@media': { [SHORT]: { display: 'none' } } })
export const pace = style({ display: 'flex', gap: 4 })
export const roomy = style({
	'@media': { '(max-width: 700px)': { display: 'none' } },
})

export const round = style({
	display: 'grid',
	placeItems: 'center',
	flex: 'none',
	width: 34,
	height: 34,
	padding: 0,
	border: LINE,
	borderRadius: vars.borderRadius.full,
	background: 'none',
	':hover': { backgroundColor: 'rgba(253, 246, 230, 0.14)' },
	selectors: {
		'&[aria-pressed=true]': { backgroundColor: GOLD, color: '#1c1813' },
	},
	'@media': { [COARSE]: { width: 40, height: 40 } },
})
globalStyle(`${game} ${round}[aria-pressed=true]`, { color: '#1c1813' })

export const side = style({
	position: 'absolute',
	top: 100,
	right: RIGHT,
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space.small,
	width: 270,
	maxHeight: 'calc(100% - 190px)',
	overflowY: 'auto',
	scrollbarWidth: 'thin',
	pointerEvents: 'none',
	'@media': {
		[NARROW]: { top: 126, width: 200, maxHeight: '46%' },
		[SHORT]: { top: 88, width: 230, maxHeight: 'calc(100% - 156px)' },
	},
})
globalStyle(`${side} > *`, { pointerEvents: 'auto', flex: 'none' })

export const box = style({
	position: 'relative',
	padding: vars.space.medium,
	borderRadius: vars.borderRadius.medium,
	backgroundColor: GLASS,
})
globalStyle(`${box} summary`, {
	fontWeight: vars.fontWeight.medium,
	cursor: 'pointer',
})
globalStyle(`${box} h2`, {
	margin: 0,
	paddingRight: 30,
	fontSize: vars.fontSize.medium,
})
globalStyle(`${box} p`, { margin: '6px 0' })
export const goals = style({ marginTop: 6 })
globalStyle(`${goals} + ${goals}`, { borderTop: LINE, paddingTop: 6 })
globalStyle(`${goals} li`, {
	display: 'flex',
	justifyContent: 'space-between',
	gap: vars.space.medium,
})
globalStyle(`${goals} li[data-met]`, { color: '#a5dd9b' })
export const step = style({ marginTop: 6, borderTop: LINE, paddingTop: 6 })

export const alerts = style({
	display: 'grid',
	gap: 3,
	selectors: { '&[hidden]': { display: 'none' } },
})
globalStyle(`${alerts} button`, {
	width: '100%',
	padding: '5px 10px',
	border: 0,
	borderLeft: '3px solid #ff8d6b',
	borderRadius: vars.borderRadius.medium,
	backgroundColor: GLASS,
	textAlign: 'left',
})

/** Matters that wait for the ruler. */
export const calls = style({ display: 'grid', gap: 3 })
globalStyle(`${game} ${calls} button`, {
	display: 'flex',
	justifyContent: 'space-between',
	alignItems: 'baseline',
	gap: vars.space.medium,
	width: '100%',
	padding: '8px 10px',
	border: 0,
	borderRadius: vars.borderRadius.medium,
	backgroundColor: GOLD,
	color: '#1c1813',
	fontWeight: vars.fontWeight.medium,
	textAlign: 'left',
})
globalStyle(`${calls} small`, { flex: 'none', fontWeight: 400 })
export const moods = style({
	display: 'flex',
	flexWrap: 'wrap',
	gap: 4,
	marginTop: 6,
})
globalStyle(`${moods} li`, {
	padding: '1px 8px',
	border: '1px solid #a5dd9b',
	borderRadius: vars.borderRadius.full,
	fontSize: vars.fontSize.xsmall,
})
globalStyle(`${moods} li[data-bad]`, { borderColor: '#ff8d6b' })

export const toasts = style({
	position: 'absolute',
	top: 104,
	left: LEFT,
	display: 'grid',
	justifyItems: 'start',
	gap: 4,
	maxWidth: 300,
	'@media': {
		[NARROW]: { top: 126, maxWidth: 160 },
		[SHORT]: { top: 88, maxWidth: 240 },
	},
})
globalStyle(`${toasts} button`, {
	padding: '6px 12px',
	border: 0,
	borderRadius: vars.borderRadius.medium,
	backgroundColor: SOLID,
	textAlign: 'left',
})

export const bottom = style({
	position: 'absolute',
	left: '50%',
	bottom: `max(${vars.space.medium}, env(safe-area-inset-bottom))`,
	transform: 'translateX(-50%)',
	display: 'grid',
	justifyItems: 'center',
	gap: vars.space.small,
	width: `min(940px, calc(100% - 2 * max(${LEFT}, ${RIGHT})))`,
	pointerEvents: 'none',
})
globalStyle(`${bottom} > *`, { pointerEvents: 'auto', maxWidth: '100%' })

export const dock = style({
	display: 'flex',
	overflowX: 'auto',
	scrollbarWidth: 'none',
	padding: 4,
	borderRadius: vars.borderRadius.large,
	backgroundColor: GLASS,
})
globalStyle(`${dock} button`, {
	display: 'grid',
	placeItems: 'center',
	flex: 'none',
	width: 44,
	height: 44,
	padding: 0,
	border: 0,
	borderRadius: vars.borderRadius.medium,
	background: 'none',
})
globalStyle(`${dock} button:hover`, {
	backgroundColor: 'rgba(253, 246, 230, 0.14)',
})
globalStyle(`${game} ${dock} button[aria-pressed=true]`, {
	backgroundColor: GOLD,
	color: '#1c1813',
})

export const bar = style({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	justifyContent: 'center',
	gap: vars.space.medium,
	padding: `6px ${vars.space.large}`,
	borderRadius: vars.borderRadius.large,
	backgroundColor: SOLID,
})
export const mouse = style({ '@media': { [COARSE]: { display: 'none' } } })
export const touch = style({
	display: 'none',
	'@media': { [COARSE]: { display: 'inline' } },
})
export const beside = style({
	opacity: 0.75,
	selectors: { '&[data-met]': { opacity: 1, color: '#a5dd9b' } },
})
export const refusal = style({
	padding: '6px 14px',
	borderRadius: vars.borderRadius.medium,
	backgroundColor: 'rgba(130, 28, 20, 0.92)',
})

export const menu = style({
	position: 'relative',
	width: '100%',
	maxHeight: 'min(46vh, 400px)',
	overflowY: 'auto',
	scrollbarWidth: 'thin',
	padding: vars.space.large,
	'@media': { [SHORT]: { maxHeight: 'calc(100dvh - 160px)' } },
	borderRadius: vars.borderRadius.large,
	backgroundColor: SOLID,
})
globalStyle(`${game}:has(${menu}, ${bar}) ${side}`, {
	'@media': { [SHORT]: { visibility: 'hidden' } },
})
globalStyle(`${menu} h2`, {
	margin: `0 0 ${vars.space.medium}`,
	fontSize: vars.fontSize.medium,
})
globalStyle(`${menu} h3`, {
	margin: `${vars.space.large} 0 ${vars.space.small}`,
	fontSize: vars.fontSize.small,
})
globalStyle(`${menu} p`, { margin: `${vars.space.small} 0` })

export const close = style({
	position: 'absolute',
	top: 4,
	right: 4,
	display: 'grid',
	placeItems: 'center',
	width: 36,
	height: 36,
	padding: 0,
	border: 0,
	background: 'none',
})

export const cards = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
	gap: vars.space.small,
	'@media': {
		[NARROW]: { gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' },
	},
})
export const chip = style({
	display: 'flex',
	alignItems: 'center',
	gap: 8,
	padding: '4px 8px',
	border: LINE,
	borderRadius: vars.borderRadius.medium,
	fontSize: vars.fontSize.xsmall,
})
export const card = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
	gap: 5,
	width: '100%',
	height: '100%',
	padding: vars.space.medium,
	border: LINE,
	borderRadius: vars.borderRadius.medium,
	background: 'rgba(253, 246, 230, 0.05)',
	fontSize: vars.fontSize.xsmall,
	textAlign: 'left',
	selectors: {
		'button&:hover:enabled': { borderColor: GOLD },
		'&:disabled': { opacity: 0.55 },
	},
})
globalStyle(`${card} strong`, { fontSize: vars.fontSize.small })

export const preview = style({
	alignSelf: 'stretch',
	aspectRatio: '2',
	margin: '-4px -4px 0',
	borderRadius: vars.borderRadius.medium,
	backgroundImage: 'url(/tenochtitlan/buildings.webp)',
})
export const answers = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
	gap: vars.space.small,
	margin: `${vars.space.medium} 0`,
})

export const empire = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)',
	gap: vars.space.large,
	'@media': { [NARROW]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
})
globalStyle(`${empire} ${card}`, { height: 'auto' })
export const map = style({
	position: 'relative',
	aspectRatio: '1.45',
	border: LINE,
	borderRadius: vars.borderRadius.medium,
	backgroundColor: '#4d4a30',
	overflow: 'hidden',
})
globalStyle(`${map} svg`, {
	position: 'absolute',
	inset: 0,
	width: '100%',
	height: '100%',
})
globalStyle(`${map} polygon`, { fill: '#3d6d7a' })
globalStyle(`${map} rect`, {
	fill: 'none',
	stroke: 'rgba(253, 246, 230, 0.5)',
	strokeWidth: 0.4,
})
export const home = style({
	position: 'absolute',
	width: 9,
	height: 9,
	margin: -5,
	backgroundColor: GOLD,
	transform: 'rotate(45deg)',
})
export const town = style({
	position: 'absolute',
	display: 'flex',
	alignItems: 'center',
	gap: 4,
	padding: '4px 0',
	border: 0,
	background: 'none',
	fontSize: vars.fontSize.xsmall,
	lineHeight: 1,
	whiteSpace: 'nowrap',
	textShadow: '0 1px 2px #000',
	transform: 'translate(-6px, -50%)',
	'::before': {
		content: '',
		flex: 'none',
		width: 12,
		height: 12,
		border: '1.5px solid #1c1813',
		borderRadius: '50%',
		backgroundColor: '#e9dfc8',
	},
	selectors: {
		'&[data-left]': {
			flexDirection: 'row-reverse',
			transform: 'translate(calc(6px - 100%), -50%)',
		},
		'&[data-status=held]::before': { backgroundColor: '#5fbf72' },
		'&[data-status=ally]::before': { backgroundColor: GOLD },
		'&[data-status=rebel]::before': { backgroundColor: '#e2503a' },
		'&[data-status=flower]::before': { backgroundColor: '#e58cb2' },
		'&[data-status=closed]': { opacity: 0.6 },
		'&[aria-pressed=true]': {
			textDecoration: `underline 2px ${GOLD}`,
			textUnderlineOffset: 3,
		},
		'&[aria-pressed=true]::before': { outline: `2px solid ${GOLD}` },
	},
})

export const cost = style({
	display: 'flex',
	flexWrap: 'wrap',
	gap: '2px 10px',
})
globalStyle(`${cost} > span`, {
	display: 'inline-flex',
	alignItems: 'center',
	gap: 3,
})
globalStyle(`${cost} > span[data-short]`, { color: '#ff9c85' })
export const stockIcon = style({
	display: 'inline-block',
	flex: 'none',
	color: '#e8cf9a',
	verticalAlign: '-3px',
})

export const facts = style({ width: '100%', fontSize: vars.fontSize.xsmall })
globalStyle(`${facts} > div`, {
	display: 'flex',
	justifyContent: 'space-between',
	gap: vars.space.medium,
})
globalStyle(`${facts} dt`, { opacity: 0.75 })
globalStyle(`${facts} dd`, { textAlign: 'right' })

export const gauges = style({ marginBottom: 6 })
globalStyle(`${gauges} > div`, {
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: vars.space.medium,
})

export const action = style({
	display: 'inline-flex',
	alignItems: 'center',
	gap: 6,
	minHeight: 32,
	padding: '4px 12px',
	border: '1px solid rgba(253, 246, 230, 0.4)',
	borderRadius: vars.borderRadius.full,
	background: 'none',
	':hover': { backgroundColor: 'rgba(253, 246, 230, 0.14)' },
	':disabled': { opacity: 0.5 },
})
export const primary = style([
	action,
	{
		minHeight: 38,
		borderColor: GOLD,
		backgroundColor: GOLD,
		fontWeight: vars.fontWeight.medium,
		':hover': { backgroundColor: '#ffe09a' },
	},
])
export const toggle = style([
	action,
	{
		selectors: {
			'&[aria-pressed=true]': { backgroundColor: GOLD, borderColor: GOLD },
		},
	},
])
export const link = style({
	padding: 0,
	border: 0,
	background: 'none',
	textAlign: 'left',
	textDecoration: 'underline',
	textUnderlineOffset: 3,
})
export const row = style({
	display: 'flex',
	flexWrap: 'wrap',
	alignItems: 'center',
	gap: vars.space.small,
	margin: `${vars.space.small} 0`,
	padding: 0,
	border: 0,
})
export const field = style({
	display: 'flex',
	alignItems: 'center',
	flexWrap: 'wrap',
	gap: vars.space.medium,
})
export const check = style({ display: 'flex', alignItems: 'center', gap: 6 })
export const note = style({ fontSize: vars.fontSize.xsmall, opacity: 0.85 })
export const warn = style({ color: '#ffb199' })

export const table = style({
	width: '100%',
	marginTop: vars.space.medium,
	borderCollapse: 'collapse',
	fontVariantNumeric: 'tabular-nums',
})
globalStyle(`${table} th, ${table} td`, {
	padding: '3px 6px',
	borderBottom: LINE,
	textAlign: 'right',
	fontWeight: 'inherit',
})
globalStyle(`${table} th:first-child`, { textAlign: 'left' })
globalStyle(`${table} thead`, { fontSize: vars.fontSize.xsmall, opacity: 0.8 })
export const log = style({ display: 'grid', gap: 4 })
globalStyle(`${log} time`, { opacity: 0.7 })

export const dialog = style({
	width: 'min(560px, calc(100vw - 32px))',
	maxHeight: 'calc(100dvh - 32px)',
	margin: 'auto',
	padding: vars.space.xlarge,
	border: LINE,
	borderRadius: vars.borderRadius.large,
	backgroundColor: '#211b14',
	color: INK,
	lineHeight: 1.5,
	'@media': {
		[SHORT]: { width: 'min(760px, calc(100vw - 120px))', padding: 16 },
	},
	'::backdrop': { backgroundColor: 'rgba(0, 0, 0, 0.5)' },
})
globalStyle(
	`${dialog} h2, ${dialog} p, ${dialog} legend, ${dialog} button, ${dialog} strong, ${dialog} small`,
	{ color: 'inherit' },
)
globalStyle(`${dialog} button`, { font: 'inherit', cursor: 'pointer' })
globalStyle(`${dialog} h2`, { margin: 0, fontSize: vars.fontSize.large })
globalStyle(`${dialog} p`, { margin: `${vars.space.medium} 0` })
globalStyle(`${dialog} legend`, { fontWeight: vars.fontWeight.medium })
globalStyle(`${dialog} > ${row}:last-child`, {
	'@media': {
		[SHORT]: {
			position: 'sticky',
			bottom: -16,
			margin: '0 0 -16px',
			padding: '8px 0',
			backgroundColor: '#211b14',
		},
	},
})
export const saved = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	flexWrap: 'wrap',
	marginBottom: vars.space.large,
	borderBottom: LINE,
})
export const choices = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
	gap: 6,
	margin: `${vars.space.medium} 0`,
	padding: 0,
	border: 0,
})
export const choice = style({
	display: 'flex',
	gap: 8,
	padding: 8,
	border: LINE,
	borderRadius: vars.borderRadius.medium,
	cursor: 'pointer',
	selectors: { '&:has(:checked)': { borderColor: GOLD } },
})
globalStyle(`${choice} span`, { display: 'grid' })

export const meter = style({ width: 90, height: 10 })

/* Dark ink on gold, over the lighter ink both frames hand down. */
for (const frame of [game, `dialog${dialog}`])
	globalStyle(`${frame} ${primary}, ${frame} ${toggle}[aria-pressed=true]`, {
		color: '#1c1813',
	})
globalStyle(`${choice} input, ${check} input`, {
	flex: 'none',
	width: 16,
	height: 16,
	minHeight: 0,
	margin: '3px 0 0',
	padding: 0,
	accentColor: GOLD,
	appearance: 'auto',
})
