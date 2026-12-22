import { globalStyle, style } from '@vanilla-extract/css'

// Mirrors the Google Play listing, so the values are Play's Material colours
// and metrics rather than this site's theme tokens.
const ON_SURFACE = '#1F1F1F'
const VARIANT = '#444746'
const OUTLINE = '#C4C7C5'
const BLUE = '#0B57D0'

export const page = style({
	height: '100%',
	fontFamily:
		'"Google Sans Variable", "Google Sans", Roboto, Arial, sans-serif',
	color: ON_SURFACE,
	fontSize: 14,
	lineHeight: 1.43,
})

export const scroll = style({
	height: '100%',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
	scrollbarWidth: 'none',
	padding: '106px 16px 120px',
})

export const statusBar = style({
	position: 'absolute',
	inset: '0 0 auto',
	zIndex: 2,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	height: 38,
	padding: '0 24px',
	backgroundColor: '#FFFFFF',
	fontWeight: 500,
})

export const appBar = style({
	position: 'absolute',
	inset: '38px 0 auto',
	zIndex: 2,
	display: 'flex',
	justifyContent: 'space-between',
	padding: '12px 11px',
	backgroundColor: '#FFFFFF',
	pointerEvents: 'none',
})

export const barButton = style({
	display: 'grid',
	placeItems: 'center',
	width: 32,
	height: 32,
	borderRadius: '50%',
	backgroundColor: '#F8FAFD',
	color: VARIANT,
})

export const developer = style({
	display: 'block',
	color: BLUE,
	fontSize: 16,
	fontWeight: 500,
	lineHeight: '24px',
})

export const title = style({
	margin: 0,
	fontSize: 36,
	fontWeight: 400,
	lineHeight: '44px',
	overflowWrap: 'anywhere',
})

export const badges = style({
	display: 'flex',
	alignItems: 'center',
	gap: 24,
	margin: '12px -16px 0',
	padding: '0 16px 2px',
	overflowX: 'auto',
	scrollbarWidth: 'none',
})

export const icon = style({
	width: 47,
	height: 47,
	flexShrink: 0,
	marginRight: -12,
	borderRadius: 10,
	boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
})

export const badge = style({
	display: 'flex',
	flexDirection: 'column',
	flexShrink: 0,
})

export const badgeValue = style({
	display: 'flex',
	alignItems: 'center',
	gap: 3,
	height: 20,
	fontWeight: 500,
})

export const badgeImage = style({ height: 18 })

export const star = style({ color: BLUE, fontSize: 12 })

export const badgeCaption = style({
	fontSize: 13,
	lineHeight: '20px',
	whiteSpace: 'nowrap',
})

export const notes = style({
	display: 'block',
	marginTop: 4,
	color: VARIANT,
	fontSize: 12,
})

export const install = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	height: 40,
	marginTop: 14,
	borderRadius: 999,
	backgroundColor: BLUE,
	color: '#FFFFFF',
	fontWeight: 500,
})

export const screenshots = style({
	display: 'flex',
	gap: 12,
	margin: '24px -16px 0',
	padding: '0 16px',
	overflowX: 'auto',
	scrollbarWidth: 'none',
})

export const screenshot = style({
	height: 220,
	width: 'auto',
	flexShrink: 0,
	borderRadius: 12,
	border: `1px solid ${OUTLINE}`,
})

export const section = style({ marginTop: 28 })

export const sectionTitle = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	margin: '0 0 16px',
	fontSize: 18,
	fontWeight: 500,
})

export const arrow = style({
	display: 'grid',
	placeItems: 'center',
	width: 28,
	height: 32,
	flexShrink: 0,
	borderRadius: 999,
	backgroundColor: '#E9EEF6',
	color: VARIANT,
})

export const body = style({
	margin: 0,
	color: VARIANT,
	whiteSpace: 'pre-line',
	overflowWrap: 'anywhere',
})

export const updated = style({
	display: 'flex',
	flexDirection: 'column',
	marginTop: 20,
	color: VARIANT,
})

export const updatedLabel = style({ color: ON_SURFACE, fontWeight: 500 })

export const tags = style({
	display: 'flex',
	flexWrap: 'wrap',
	gap: 8,
	marginTop: 20,
})

export const tag = style({
	padding: '6px 16px',
	borderRadius: 8,
	border: `1px solid ${OUTLINE}`,
	color: VARIANT,
	fontWeight: 500,
})

export const ratingsSummary = style({
	display: 'flex',
	alignItems: 'center',
	gap: 24,
})

export const scoreColumn = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
})

export const score = style({
	fontSize: 56,
	lineHeight: 1,
})

export const scoreStars = style({
	display: 'flex',
	gap: 1,
	marginTop: 4,
	color: BLUE,
	fontSize: 14,
})

export const ratingCount = style({
	marginTop: 4,
	color: VARIANT,
	fontSize: 12,
	whiteSpace: 'nowrap',
})

export const histogram = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 4,
	flex: 1,
})

export const histogramRow = style({
	display: 'flex',
	alignItems: 'center',
	gap: 12,
	color: VARIANT,
	fontSize: 12,
})

export const histogramTrack = style({
	flex: 1,
	height: 10,
	borderRadius: 5,
	backgroundColor: '#E3E3E3',
	overflow: 'hidden',
})

export const histogramFill = style({
	display: 'block',
	height: '100%',
	borderRadius: 5,
	backgroundColor: BLUE,
})

export const review = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 8,
	marginTop: 28,
})

export const reviewAuthor = style({
	display: 'flex',
	alignItems: 'center',
	gap: 16,
})

export const avatar = style({
	width: 32,
	height: 32,
	borderRadius: '50%',
})

export const reviewMeta = style({
	display: 'flex',
	alignItems: 'center',
	gap: 8,
	color: VARIANT,
	fontSize: 12,
})

export const reviewStars = style({
	display: 'flex',
	gap: 1,
	color: BLUE,
	fontSize: 12,
})

export const reviewBody = style({
	margin: 0,
	color: VARIANT,
	display: '-webkit-box',
	WebkitLineClamp: 4,
	WebkitBoxOrient: 'vertical',
	overflow: 'hidden',
})

export const helpful = style({ color: VARIANT, fontSize: 12 })

export const safety = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 16,
	marginTop: 16,
	padding: 20,
	borderRadius: 12,
	border: `1px solid ${OUTLINE}`,
	color: VARIANT,
})

export const safetyItem = style({ display: 'flex', gap: 16 })

export const safetyIcon = style({ width: 20, height: 20, flexShrink: 0 })

export const safetyDetail = style({ display: 'block', fontSize: 12 })

export const safetyMore = style({ color: BLUE, fontWeight: 500 })

export const bottomNav = style({
	position: 'absolute',
	inset: 'auto 0 0',
	zIndex: 2,
	display: 'flex',
	height: 96,
	paddingTop: 6,
	backgroundColor: '#F0F4F9',
	pointerEvents: 'none',
	'::after': {
		content: '',
		position: 'absolute',
		bottom: 9,
		left: 'calc(50% - 53px)',
		width: 106,
		height: 4,
		borderRadius: 2,
		backgroundColor: '#5F6368',
	},
})

export const tab = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: 4,
	flex: '1 1 0',
	color: VARIANT,
	fontSize: 12,
	fontWeight: 500,
})

export const tabIcon = style({
	display: 'grid',
	placeItems: 'center',
	width: 55,
	height: 31,
	borderRadius: 999,
})

export const tabSelected = style([tab, { color: '#004A77' }])

globalStyle(`${tabSelected} ${tabIcon}`, { backgroundColor: '#C2E7FF' })
