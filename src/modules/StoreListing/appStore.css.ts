import { globalStyle, style } from '@vanilla-extract/css'

// Mirrors the iOS App Store product page, so the values are Apple's system
// colours and SF metrics rather than this site's theme tokens.
const LABEL = '#000000'
const SECONDARY = '#8A8A8E'
const SEPARATOR = 'rgba(60, 60, 67, 0.29)'
const TINT = '#007AFF'
const FILL = '#F2F2F7'

const horizontalScroll = {
	display: 'flex',
	overflowX: 'auto',
	scrollSnapType: 'x mandatory',
	scrollbarWidth: 'none',
} as const

export const page = style({
	fontFamily:
		'-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
	color: LABEL,
	fontSize: 15,
	lineHeight: 1.35,
	letterSpacing: '-0.01em',
	paddingBottom: 32,
	WebkitFontSmoothing: 'antialiased',
})

export const header = style({
	display: 'flex',
	gap: 16,
	padding: '20px 20px 18px',
})

export const icon = style({
	width: 118,
	height: 118,
	flexShrink: 0,
	borderRadius: 26,
	border: '0.5px solid rgba(0, 0, 0, 0.1)',
})

export const headerText = style({
	display: 'flex',
	flexDirection: 'column',
	minWidth: 0,
	flex: 1,
})

export const title = style({
	margin: 0,
	fontSize: 22,
	fontWeight: 600,
	lineHeight: 1.2,
	letterSpacing: '0.01em',
})

export const subtitle = style({
	margin: '2px 0 0',
	color: SECONDARY,
	fontSize: 15,
})

export const offerRow = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	marginTop: 'auto',
})

export const offer = style({
	display: 'flex',
	alignItems: 'center',
	gap: 8,
})

export const getButton = style({
	padding: '5px 20px',
	borderRadius: 999,
	backgroundColor: TINT,
	color: '#FFFFFF',
	fontSize: 15,
	fontWeight: 700,
	letterSpacing: '0.02em',
})

export const offerSubtitle = style({
	maxWidth: 72,
	color: SECONDARY,
	fontSize: 10,
	lineHeight: 1.1,
})

export const share = style({ width: 22, height: 22, color: TINT })

export const ribbon = style({
	...horizontalScroll,
	margin: '0 20px',
	padding: '10px 0',
	borderTop: `0.5px solid ${SEPARATOR}`,
	borderBottom: `0.5px solid ${SEPARATOR}`,
})

export const badge = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: 4,
	flex: '0 0 auto',
	minWidth: 104,
	padding: '0 12px',
	color: SECONDARY,
	textAlign: 'center',
	selectors: {
		'& + &': { borderLeft: `0.5px solid ${SEPARATOR}` },
	},
})

export const badgeHeading = style({
	fontSize: 11,
	fontWeight: 600,
	textTransform: 'uppercase',
	letterSpacing: '0.03em',
	whiteSpace: 'nowrap',
})

export const badgeValue = style({
	fontSize: 20,
	fontWeight: 700,
	lineHeight: 1.1,
	color: '#6C6C70',
})

export const badgeIcon = style({ width: 24, height: 24, color: '#6C6C70' })

export const badgeCaption = style({ fontSize: 12, whiteSpace: 'nowrap' })

export const badgeStars = style({
	display: 'flex',
	gap: 1,
	fontSize: 11,
	color: '#6C6C70',
})

export const screenshots = style({
	...horizontalScroll,
	gap: 10,
	padding: '20px 20px 0',
	scrollPaddingLeft: 20,
})

export const screenshot = style({
	width: 230,
	height: 'auto',
	flexShrink: 0,
	scrollSnapAlign: 'start',
	borderRadius: 20,
	border: '0.5px solid rgba(0, 0, 0, 0.1)',
	objectFit: 'cover',
})

export const section = style({
	margin: '0 20px',
	padding: '20px 0',
	borderBottom: `0.5px solid ${SEPARATOR}`,
	selectors: {
		'&:last-child': { borderBottom: 'none' },
	},
})

export const sectionTitle = style({
	margin: '0 0 10px',
	fontSize: 22,
	fontWeight: 700,
	letterSpacing: '0.01em',
})

export const body = style({
	margin: 0,
	whiteSpace: 'pre-line',
	overflowWrap: 'anywhere',
})

export const versionRow = style({
	display: 'flex',
	justifyContent: 'space-between',
	marginBottom: 8,
	color: SECONDARY,
})

export const ratingsSummary = style({
	display: 'flex',
	alignItems: 'flex-end',
	gap: 20,
})

export const ratingAverage = style({
	fontSize: 60,
	fontWeight: 700,
	lineHeight: 0.9,
	color: '#4A4A4E',
	letterSpacing: '-0.03em',
})

export const histogram = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 2,
	flex: 1,
})

export const histogramRow = style({
	display: 'flex',
	alignItems: 'center',
	gap: 6,
})

export const histogramStars = style({
	width: 48,
	color: SECONDARY,
	fontSize: 8,
	letterSpacing: 1,
	textAlign: 'right',
})

export const histogramTrack = style({
	flex: 1,
	height: 3,
	borderRadius: 2,
	backgroundColor: '#E5E5EA',
	overflow: 'hidden',
})

export const histogramFill = style({
	display: 'block',
	height: '100%',
	backgroundColor: '#8E8E93',
})

export const ratingCount = style({
	marginTop: 4,
	color: SECONDARY,
	fontSize: 15,
	textAlign: 'right',
})

export const reviews = style({
	...horizontalScroll,
	gap: 10,
	margin: '18px -20px 0',
	padding: '0 20px',
	scrollPaddingLeft: 20,
})

export const review = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 4,
	flex: '0 0 calc(100% - 20px)',
	height: 186,
	padding: 16,
	borderRadius: 12,
	backgroundColor: FILL,
	scrollSnapAlign: 'start',
	overflow: 'hidden',
})

export const reviewTitle = style({
	fontWeight: 600,
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
})

export const reviewMeta = style({
	display: 'flex',
	justifyContent: 'space-between',
	gap: 8,
	color: SECONDARY,
	fontSize: 13,
	whiteSpace: 'nowrap',
})

export const reviewStars = style({
	display: 'flex',
	gap: 1,
	color: '#FF9500',
	fontSize: 12,
})

export const reviewBody = style({
	margin: 0,
	display: '-webkit-box',
	WebkitLineClamp: 5,
	WebkitBoxOrient: 'vertical',
	overflow: 'hidden',
})

export const information = style({ margin: 0 })

export const informationRow = style({
	display: 'flex',
	justifyContent: 'space-between',
	gap: 16,
	padding: '10px 0',
	borderBottom: `0.5px solid ${SEPARATOR}`,
	selectors: {
		'&:last-child': { borderBottom: 'none' },
	},
	':first-child': { paddingTop: 0 },
})

globalStyle(`${informationRow} dt`, { color: SECONDARY, flexShrink: 0 })
globalStyle(`${informationRow} dd`, { margin: 0, textAlign: 'right' })
