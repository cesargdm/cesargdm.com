import { style } from '@vanilla-extract/css'

import { press } from '@/styles/press.css'
import { vars } from '@/styles/theme.css'

export const container = style({
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	gap: vars.space.large,
	margin: `${vars.space.xlarge} 0`,
})

export const form = style({
	display: 'grid',
	gridTemplateColumns: '1fr 1fr auto',
	gap: vars.space.medium,
	alignItems: 'end',
	width: '100%',
	'@media': {
		'(max-width: 560px)': { gridTemplateColumns: '1fr 1fr' },
	},
})

export const field = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space.medium,
	minWidth: 0,
})

export const appField = style({ gridColumn: '1 / -1' })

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
		'@media': {
			'(max-width: 560px)': { gridColumn: '1 / -1' },
		},
	},
])

export const hint = style({
	alignSelf: 'flex-start',
	margin: 0,
	color: vars.colors.text.tertiary,
	fontSize: vars.fontSize.small,
})

// A phone-sized viewport with no device frame: iPhone 17 (402 × 874 pt) or
// Pixel 10 (411 × 923 dp).
export const screen = style({
	position: 'relative',
	width: '100%',
	maxWidth: 402,
	height: 874,
	maxHeight: '85vh',
	overflow: 'hidden',
	borderRadius: 24,
	border: `1px solid ${vars.colors.border}`,
	backgroundColor: '#FFFFFF',
	selectors: {
		'&[aria-busy="true"]': { opacity: 0.5 },
		'&[data-store="google"]': { maxWidth: 411, height: 923 },
	},
})
