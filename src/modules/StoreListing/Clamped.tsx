import { useState } from 'react'
import type { ReactNode } from 'react'

import * as s from './appStore.css'

export default function Clamped({
	text,
	more,
	children,
}: {
	text: string
	more: string
	children?: ReactNode
}) {
	const [open, setOpen] = useState(false)
	const clamp =
		!open && more !== '' && (text.length > 130 || text.split('\n').length > 3)
	return (
		<>
			<div className={s.clamped}>
				<p className={clamp ? s.bodyClamped : s.body}>{text}</p>
				{clamp && (
					<button
						className={s.more}
						type="button"
						onClick={() => setOpen(true)}
					>
						{more}
					</button>
				)}
			</div>
			{children}
		</>
	)
}
