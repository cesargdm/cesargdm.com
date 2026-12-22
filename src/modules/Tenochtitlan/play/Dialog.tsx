import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

import * as s from './styles.css'

export default function Dialog({
	label,
	onClose,
	children,
}: {
	label: string
	onClose: () => void
	children: ReactNode
}) {
	const dialog = useRef<HTMLDialogElement>(null)
	useEffect(() => {
		dialog.current?.showModal()
	}, [])
	return (
		<dialog
			ref={dialog}
			className={s.dialog}
			aria-label={label}
			onClose={onClose}
		>
			{children}
		</dialog>
	)
}
