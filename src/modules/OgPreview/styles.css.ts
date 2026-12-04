import { style } from '@vanilla-extract/css'

import { press } from '@/styles/press.css'
import { vars } from '@/styles/theme.css'

// The cards mimic each platform's own chrome, so their colours are the
// platforms' rather than this site's theme tokens.
const SYSTEM_FONT =
	'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

export const container = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space.large,
	margin: `${vars.space.xlarge} 0`,
})

export const row = style({
	display: 'flex',
	gap: vars.space.medium,
	alignItems: 'end',
})

export const field = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space.medium,
	flex: 1,
})

export const button = style([
	press,
	{
		minHeight: vars.sizes.button,
		padding: `0 ${vars.space.xlarge}`,
		borderRadius: vars.borderRadius.full,
		border: `1px solid ${vars.colors.border}`,
		backgroundColor: vars.colors.background.content,
		color: vars.colors.text.regular,
		fontWeight: vars.fontWeight.medium,
		cursor: 'pointer',
	},
])

export const drop = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	position: 'relative',
	minHeight: 96,
	padding: vars.space.large,
	border: `2px dashed ${vars.colors.border}`,
	borderRadius: vars.borderRadius.medium,
	color: vars.colors.text.tertiary,
	textAlign: 'center',
	cursor: 'pointer',
	':focus-within': { borderColor: vars.colors.primary },
})

export const dropActive = style({
	borderColor: vars.colors.primary,
	backgroundColor: vars.colors.background.gray,
})

export const fileInput = style({
	position: 'absolute',
	inset: 0,
	opacity: 0,
	cursor: 'pointer',
})

export const hint = style({
	margin: 0,
	color: vars.colors.text.tertiary,
	fontSize: vars.fontSize.small,
})

export const grid = style({
	display: 'grid',
	gap: vars.space.xxlarge,
	gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
	alignItems: 'start',
	marginTop: vars.space.large,
})

export const platform = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space.medium,
	minWidth: 0,
})

export const platformName = style({
	margin: 0,
	fontSize: vars.fontSize.small,
	fontWeight: vars.fontWeight.medium,
	color: vars.colors.text.tertiary,
	textTransform: 'uppercase',
	letterSpacing: '0.05em',
})

export const cover = style({
	display: 'block',
	width: '100%',
	aspectRatio: '1.91 / 1',
	objectFit: 'cover',
})

export const placeholder = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	backgroundColor: '#D9DDE3',
	color: '#6B7280',
	fontSize: 13,
})

export const favicon = style({ width: 16, height: 16, borderRadius: 3 })

const clamp = (lines: number) =>
	style({
		display: '-webkit-box',
		WebkitLineClamp: lines,
		WebkitBoxOrient: 'vertical',
		overflow: 'hidden',
		overflowWrap: 'anywhere',
	})

export const clamp1 = clamp(1)
export const clamp2 = clamp(2)
export const clamp3 = clamp(3)

const card = {
	fontFamily: SYSTEM_FONT,
	overflow: 'hidden',
	minWidth: 0,
} as const

export const x = style({
	...card,
	border: '1px solid #CFD9DE',
	borderRadius: 16,
})

export const xMedia = style({ position: 'relative' })

export const xTitle = style({
	position: 'absolute',
	left: 12,
	bottom: 12,
	maxWidth: 'calc(100% - 24px)',
	padding: '2px 6px',
	borderRadius: 4,
	backgroundColor: 'rgba(0, 0, 0, 0.77)',
	color: '#FFFFFF',
	fontSize: 13,
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
})

export const xFrom = style({
	margin: 0,
	fontFamily: SYSTEM_FONT,
	fontSize: 13,
	color: '#536471',
})

export const facebook = style({ ...card, border: '1px solid #DADDE1' })

export const facebookBody = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 3,
	padding: '10px 12px',
	backgroundColor: '#F0F2F5',
	color: '#050505',
	fontSize: 16,
})

export const facebookDomain = style({
	color: '#65676B',
	fontSize: 12,
	textTransform: 'uppercase',
})

export const facebookDescription = style({ color: '#65676B', fontSize: 14 })

export const linkedin = style({
	...card,
	borderRadius: 8,
	boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.15)',
	backgroundColor: '#FFFFFF',
})

export const linkedinBody = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 4,
	padding: '8px 12px',
	color: 'rgba(0, 0, 0, 0.9)',
	fontSize: 14,
})

export const linkedinDomain = style({
	color: 'rgba(0, 0, 0, 0.6)',
	fontSize: 12,
})

export const slack = style({
	...card,
	display: 'flex',
	flexDirection: 'column',
	gap: 4,
	paddingLeft: 12,
	borderLeft: '4px solid #DDDDDD',
	backgroundColor: '#FFFFFF',
	color: '#1D1C1D',
	fontSize: 15,
	lineHeight: 1.45,
})

export const slackSite = style({
	display: 'flex',
	alignItems: 'center',
	gap: 6,
	fontWeight: 700,
})

export const slackTitle = style({ color: '#1264A3' })

export const slackImage = style({
	display: 'block',
	maxWidth: 360,
	width: '100%',
	aspectRatio: '1.91 / 1',
	objectFit: 'cover',
	marginTop: 6,
	borderRadius: 8,
})

export const discord = style({
	...card,
	display: 'flex',
	flexDirection: 'column',
	gap: 8,
	padding: '8px 16px 16px 12px',
	borderLeft: '4px solid #1E1F22',
	borderRadius: 4,
	backgroundColor: '#2B2D31',
	color: '#DBDEE1',
	fontSize: 14,
})

export const discordSite = style({ fontSize: 12, color: '#B5BAC1' })

export const discordTitle = style({ color: '#00A8FC', fontSize: 16 })

export const discordImage = style({
	display: 'block',
	width: '100%',
	aspectRatio: '1.91 / 1',
	objectFit: 'cover',
	borderRadius: 4,
})

export const whatsapp = style({
	...card,
	display: 'flex',
	flexDirection: 'column',
	gap: 6,
	padding: 4,
	borderRadius: 8,
	backgroundColor: '#D9FDD3',
	color: '#111B21',
	fontSize: 14,
})

export const whatsappCard = style({
	overflow: 'hidden',
	borderRadius: 6,
	backgroundColor: '#D1F4CC',
})

export const whatsappBody = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 2,
	padding: '6px 10px',
})

export const whatsappMuted = style({ color: '#667781', fontSize: 12 })

export const whatsappLink = style({
	padding: '0 6px 4px',
	color: '#027EB5',
	overflowWrap: 'anywhere',
})

export const imessage = style({
	...card,
	maxWidth: 300,
	borderRadius: 18,
	backgroundColor: '#E9E9EB',
})

export const imessageBody = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 2,
	padding: '8px 12px',
	color: '#000000',
	fontSize: 14,
})

export const imessageDomain = style({ color: '#8E8E93', fontSize: 13 })
