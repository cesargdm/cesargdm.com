import { style } from '@vanilla-extract/css'

// Mirrors the Google Play listing, so the values are Play's Material colours
// and metrics rather than this site's theme tokens.
const ON_SURFACE = '#1F1F1F'
const VARIANT = '#444746'
const OUTLINE = '#C4C7C5'
const GREEN = '#01875F'

export const page = style({
	fontFamily: '"Google Sans", Roboto, Arial, sans-serif',
	color: ON_SURFACE,
	fontSize: 14,
	lineHeight: 1.45,
	padding: '24px 24px 32px',
})

export const header = style({
	display: 'flex',
	alignItems: 'center',
	gap: 24,
})

export const icon = style({
	width: 72,
	height: 72,
	flexShrink: 0,
	borderRadius: 16,
	boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)',
})

export const headerText = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 2,
	minWidth: 0,
})

export const title = style({
	margin: 0,
	fontSize: 24,
	fontWeight: 500,
	lineHeight: 1.25,
})

export const developer = style({
	color: GREEN,
	fontWeight: 500,
})

export const notes = style({ color: VARIANT, fontSize: 12 })

export const badges = style({
	display: 'flex',
	margin: '24px -8px 0',
})

export const badge = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: 2,
	flex: 1,
	minWidth: 0,
	padding: '0 8px',
	textAlign: 'center',
	selectors: {
		'& + &': { borderLeft: `1px solid ${OUTLINE}` },
	},
})

export const badgeValue = style({
	display: 'flex',
	alignItems: 'center',
	gap: 2,
	height: 20,
	fontWeight: 500,
})

export const badgeImage = style({ height: 16 })

export const star = style({ fontSize: 12 })

export const badgeCaption = style({
	color: VARIANT,
	fontSize: 12,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	maxWidth: '100%',
	whiteSpace: 'nowrap',
})

export const install = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	height: 40,
	marginTop: 24,
	borderRadius: 999,
	backgroundColor: GREEN,
	color: '#FFFFFF',
	fontWeight: 500,
})

export const screenshots = style({
	display: 'flex',
	gap: 12,
	margin: '24px -24px 0',
	padding: '0 24px',
	overflowX: 'auto',
	scrollbarWidth: 'none',
})

export const screenshot = style({
	height: 204,
	width: 'auto',
	flexShrink: 0,
	borderRadius: 8,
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

export const arrow = style({ width: 24, height: 24, color: VARIANT })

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
	color: GREEN,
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
	backgroundColor: GREEN,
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
	color: GREEN,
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
