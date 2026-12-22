import { globalStyle, style } from '@vanilla-extract/css'

// Mirrors the iOS App Store product page, so the values are Apple's system
// colours and SF metrics rather than this site's theme tokens.
const LABEL = '#000000'
const SECONDARY = '#8A8A8E'
const SEPARATOR = 'rgba(60, 60, 67, 0.2)'
const TINT = '#007AFF'
const FILL = '#F2F2F7'
const CARD_SHADOW = '0 4px 18px rgba(0, 0, 0, 0.1)'
const GLASS_EDGE =
	'inset 0 0 0 0.5px rgba(255, 255, 255, 0.8), 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 4px 16px rgba(0, 0, 0, 0.1)'

export const HEADER_HEIGHT = 260

const horizontalScroll = {
	display: 'flex',
	overflowX: 'auto',
	scrollSnapType: 'x mandatory',
	scrollbarWidth: 'none',
} as const

export const page = style({
	height: '100%',
	fontFamily:
		'-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
	color: LABEL,
	fontSize: 15,
	lineHeight: 1.33,
	letterSpacing: '-0.01em',
	WebkitFontSmoothing: 'antialiased',
})

export const scroll = style({
	height: '100%',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
	scrollbarWidth: 'none',
	paddingBottom: 100,
})

export const topFade = style({
	position: 'absolute',
	inset: '0 0 auto',
	zIndex: 1,
	height: 116,
	pointerEvents: 'none',
	background:
		'linear-gradient(rgba(255, 255, 255, 0.95) 45%, rgba(255, 255, 255, 0))',
	selectors: { '[data-over-art="true"] > &': { opacity: 0 } },
})

export const statusBar = style({
	position: 'absolute',
	inset: '0 0 auto',
	zIndex: 2,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	height: 62,
	padding: '4px 34px 0 52px',
	fontSize: 17,
	fontWeight: 600,
	pointerEvents: 'none',
	selectors: { '[data-over-art="true"] > &': { color: '#FFFFFF' } },
})

export const navBar = style({
	position: 'absolute',
	inset: '62px 16px auto',
	zIndex: 2,
	display: 'flex',
	justifyContent: 'space-between',
	pointerEvents: 'none',
})

const glass = {
	backgroundColor: 'rgba(255, 255, 255, 0.72)',
	backdropFilter: 'blur(14px) saturate(1.8)',
	boxShadow: GLASS_EDGE,
}

export const glassButton = style({
	...glass,
	display: 'grid',
	placeItems: 'center',
	width: 44,
	height: 44,
	borderRadius: '50%',
})

export const headerArt = style({
	display: 'block',
	width: '100%',
	height: HEADER_HEIGHT,
	objectFit: 'cover',
})

const headerBase = { display: 'flex', gap: 16 } as const

export const header = style({ ...headerBase, padding: '126px 20px 20px' })

export const headerBelowArt = style({ ...headerBase, padding: '20px' })

export const icon = style({
	width: 118,
	height: 118,
	flexShrink: 0,
	borderRadius: 27,
	border: '0.5px solid rgba(0, 0, 0, 0.1)',
})

export const headerText = style({
	display: 'flex',
	flexDirection: 'column',
	minWidth: 0,
	flex: 1,
	paddingTop: 1,
})

export const title = style({
	margin: 0,
	fontSize: 22,
	fontWeight: 600,
	lineHeight: 1.2,
	letterSpacing: '-0.012em',
	display: '-webkit-box',
	WebkitLineClamp: 2,
	WebkitBoxOrient: 'vertical',
	overflow: 'hidden',
})

export const subtitle = style({
	margin: '2px 0 0',
	color: SECONDARY,
	fontSize: 15,
	lineHeight: 1.25,
	display: '-webkit-box',
	WebkitLineClamp: 2,
	WebkitBoxOrient: 'vertical',
	overflow: 'hidden',
})

export const offer = style({
	display: 'flex',
	alignItems: 'center',
	gap: 8,
	marginTop: 'auto',
})

export const getButton = style({
	display: 'grid',
	placeItems: 'center',
	minWidth: 74,
	height: 32,
	padding: '0 16px',
	borderRadius: 999,
	backgroundColor: TINT,
	color: '#FFFFFF',
	fontSize: 15,
	fontWeight: 700,
	whiteSpace: 'nowrap',
})

export const offerSubtitle = style({
	maxWidth: 72,
	color: SECONDARY,
	fontSize: 10,
	lineHeight: 1.1,
})

export const ribbon = style({
	...horizontalScroll,
	margin: '0 0 0 20px',
	padding: '13px 0 26px',
	borderTop: `0.5px solid ${SEPARATOR}`,
})

export const badge = style({
	position: 'relative',
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	flex: '0 0 auto',
	minWidth: 105,
	padding: '0 8px',
	color: SECONDARY,
	textAlign: 'center',
	selectors: {
		'& + &::before': {
			content: '',
			position: 'absolute',
			left: 0,
			top: 14,
			bottom: 12,
			borderLeft: `0.5px solid ${SEPARATOR}`,
		},
	},
})

export const badgeHeading = style({
	fontSize: 11,
	fontWeight: 600,
	lineHeight: '14px',
	textTransform: 'uppercase',
	letterSpacing: 0,
	whiteSpace: 'nowrap',
	opacity: 0.8,
})

export const badgeValue = style({
	display: 'flex',
	alignItems: 'center',
	height: 26,
	marginTop: 9,
	fontSize: 21,
	fontWeight: 700,
	lineHeight: 1,
	whiteSpace: 'nowrap',
	color: SECONDARY,
})

export const award = style({ display: 'flex', alignItems: 'center', gap: 3 })

export const awardText = style({
	maxWidth: 58,
	fontSize: 11,
	fontWeight: 600,
	lineHeight: 1.1,
	whiteSpace: 'normal',
})

export const mirrored = style({ display: 'flex', transform: 'scaleX(-1)' })

export const badgeIcon = style({ width: 26, height: 26 })

export const badgeCaption = style({
	marginTop: 4,
	fontSize: 13,
	lineHeight: '16px',
	whiteSpace: 'nowrap',
})

export const badgeStars = style({
	display: 'flex',
	alignItems: 'center',
	height: 16,
	marginTop: 4,
	gap: 1,
	fontSize: 13,
})

export const screenshots = style({
	...horizontalScroll,
	gap: 10,
	padding: '0 20px',
	scrollPaddingLeft: 20,
})

export const screenshot = style({
	width: 235,
	height: 'auto',
	flexShrink: 0,
	scrollSnapAlign: 'start',
	borderRadius: 21,
	border: '0.5px solid rgba(0, 0, 0, 0.1)',
	objectFit: 'cover',
})

export const section = style({
	margin: '0 20px',
	padding: '20px 0',
	selectors: {
		'& + &': { borderTop: `0.5px solid ${SEPARATOR}` },
	},
})

export const sectionTitle = style({
	display: 'flex',
	alignItems: 'center',
	gap: 6,
	margin: '0 0 10px',
	fontSize: 20,
	fontWeight: 700,
	lineHeight: 1.25,
	letterSpacing: '-0.015em',
})

export const chevron = style({
	width: 7,
	height: 12,
	flexShrink: 0,
	color: '#A6A6AB',
})

export const clamped = style({ position: 'relative' })

export const body = style({
	margin: 0,
	whiteSpace: 'pre-line',
	overflowWrap: 'anywhere',
})

export const bodyClamped = style([
	body,
	{
		display: '-webkit-box',
		WebkitLineClamp: 3,
		WebkitBoxOrient: 'vertical',
		overflow: 'hidden',
	},
])

export const more = style({
	position: 'absolute',
	right: 0,
	bottom: 0,
	minHeight: 0,
	padding: '0 0 0 28px',
	border: 'none',
	background: 'linear-gradient(90deg, rgba(255, 255, 255, 0), #FFFFFF 24px)',
	color: TINT,
	font: 'inherit',
	lineHeight: '20px',
	textTransform: 'lowercase',
	cursor: 'pointer',
})

export const developer = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	paddingTop: 18,
})

export const developerName = style({ display: 'block', color: TINT })

export const developerLabel = style({
	display: 'block',
	color: SECONDARY,
	fontSize: 13,
})

export const versionRow = style({
	display: 'flex',
	justifyContent: 'space-between',
	marginBottom: 8,
	color: SECONDARY,
})

export const ratingsSummary = style({
	display: 'flex',
	alignItems: 'flex-start',
	gap: 20,
})

export const averageColumn = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: 6,
})

export const outOf = style({ color: SECONDARY, fontSize: 15, fontWeight: 600 })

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
	margin: '4px -20px -20px',
	padding: '14px 20px 28px',
	scrollPaddingLeft: 20,
})

export const review = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 4,
	flex: '0 0 100%',
	height: 222,
	padding: 20,
	borderRadius: 20,
	backgroundColor: '#FFFFFF',
	boxShadow: CARD_SHADOW,
	scrollSnapAlign: 'start',
	overflow: 'hidden',
})

export const reviewTitle = style({
	fontSize: 17,
	fontWeight: 600,
	flexShrink: 0,
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
})

export const reviewMeta = style({
	display: 'flex',
	alignItems: 'center',
	gap: 8,
	marginTop: 4,
	color: SECONDARY,
	whiteSpace: 'nowrap',
})

export const reviewAuthor = style({
	overflow: 'hidden',
	textOverflow: 'ellipsis',
})

export const reviewStars = style({
	display: 'flex',
	gap: 1,
	color: LABEL,
	fontSize: 15,
})

export const reviewBody = style({
	margin: 0,
	color: SECONDARY,
	display: '-webkit-box',
	WebkitLineClamp: 6,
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

export const link = style({
	padding: '10px 0',
	borderTop: `0.5px solid ${SEPARATOR}`,
	color: TINT,
})

export const privacyText = style({ margin: '0 0 16px', color: SECONDARY })

export const privacyCard = style({
	marginTop: 12,
	padding: 20,
	borderRadius: 20,
	backgroundColor: FILL,
	textAlign: 'center',
})

export const privacyDetail = style({
	margin: '4px 0 12px',
	color: SECONDARY,
	fontSize: 13,
})

export const privacyCategories = style({
	display: 'grid',
	gridTemplateColumns: '1fr 1fr',
	gap: '8px 16px',
	margin: 0,
	padding: 0,
	listStyle: 'none',
	fontSize: 13,
	textAlign: 'left',
})

export const related = style({
	...horizontalScroll,
	display: 'grid',
	gridTemplateRows: 'repeat(3, auto)',
	gridAutoFlow: 'column',
	gridAutoColumns: 'calc(100% - 20px)',
	gap: '14px 12px',
	margin: '0 -20px',
	padding: '0 20px',
	scrollPaddingLeft: 20,
})

export const relatedApp = style({
	display: 'flex',
	alignItems: 'center',
	gap: 12,
	minWidth: 0,
	scrollSnapAlign: 'start',
})

export const relatedIcon = style({
	width: 64,
	height: 64,
	flexShrink: 0,
	borderRadius: 14.5,
	border: '0.5px solid rgba(0, 0, 0, 0.1)',
})

export const relatedText = style({
	display: 'flex',
	flexDirection: 'column',
	flex: 1,
	minWidth: 0,
})

const ellipsis = {
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
} as const

export const relatedTitle = style(ellipsis)

export const relatedSubtitle = style({
	...ellipsis,
	color: SECONDARY,
	fontSize: 13,
})

export const relatedGet = style({
	display: 'grid',
	placeItems: 'center',
	minWidth: 70,
	height: 30,
	padding: '0 14px',
	borderRadius: 999,
	backgroundColor: '#EEEEF0',
	color: TINT,
	fontWeight: 700,
	whiteSpace: 'nowrap',
})

export const tabBar = style({
	...glass,
	position: 'absolute',
	inset: 'auto 21px 21px 20px',
	zIndex: 2,
	display: 'flex',
	height: 61,
	padding: 4,
	borderRadius: 999,
	pointerEvents: 'none',
})

export const tab = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	justifyContent: 'center',
	gap: 1,
	flex: '1 1 0',
	minWidth: 0,
	borderRadius: 999,
	fontSize: 10,
	fontWeight: 600,
	lineHeight: '12px',
	letterSpacing: 0,
	whiteSpace: 'nowrap',
})

export const tabSelected = style([
	tab,
	{ backgroundColor: 'rgba(0, 0, 0, 0.08)', color: TINT },
])
