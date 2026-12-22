import { useLayoutEffect, useRef, useState } from 'react'

import * as s from './appStore.css'

export default function Clamped({
	text,
	more,
}: {
	text: string
	more: string
}) {
	const paragraph = useRef<HTMLParagraphElement>(null)
	const [open, setOpen] = useState(more === '')
	const [overflows, setOverflows] = useState(false)

	useLayoutEffect(() => {
		const element = paragraph.current
		if (element) setOverflows(element.scrollHeight > element.clientHeight)
	}, [text])

	return (
		<div className={s.clamped}>
			<p className={open ? s.body : s.bodyClamped} ref={paragraph}>
				{text}
			</p>
			{!open && overflows && (
				<button className={s.more} type="button" onClick={() => setOpen(true)}>
					{more}
				</button>
			)}
		</div>
	)
}
