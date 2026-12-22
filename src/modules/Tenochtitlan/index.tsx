import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import type { Locale } from '@/lib/i18n'
import type { State } from '@/lib/tenochtitlan/game/sim'

import Preview from './Preview'

const Start = lazy(async () => import('./play/Start'))
const Play = lazy(async () => import('./play'))

/** The city of 1519 to look round, or a game of building it. */
export default function Tenochtitlan({ locale }: { locale: Locale }) {
	const root = useRef<HTMLDivElement>(null)
	const [choosing, setChoosing] = useState(false)
	const [game, setGame] = useState<State>()

	// Phones without the full screen API still get the whole window.
	const enter = () => {
		void root.current?.requestFullscreen?.().catch(() => undefined)
	}
	const playing = Boolean(game)
	useEffect(() => {
		if (!playing) return
		document.documentElement.style.overflow = 'hidden'
		return () => {
			document.documentElement.style.overflow = ''
		}
	}, [playing])

	return (
		<div ref={root}>
			<Suspense>
				{game ? (
					<Play
						locale={locale}
						state={game}
						onFullscreen={() => {
							if (document.fullscreenElement) void document.exitFullscreen()
							else enter()
						}}
						onLeave={() => {
							if (document.fullscreenElement) void document.exitFullscreen()
							setGame(undefined)
						}}
					/>
				) : (
					<Preview
						locale={locale}
						onPlay={() => {
							setChoosing(true)
						}}
					/>
				)}
			</Suspense>
			<Suspense>
				{choosing ? (
					<Start
						locale={locale}
						onStart={(state) => {
							enter()
							setChoosing(false)
							setGame(state)
						}}
						onClose={() => {
							setChoosing(false)
						}}
					/>
				) : null}
			</Suspense>
		</div>
	)
}
