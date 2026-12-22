const STAR =
	'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'

/** Five stars filled to `value`, partially for fractions; colour from `currentColor`. */
export default function Stars({
	value,
	className,
}: {
	value: number
	className?: string
}) {
	return (
		<span className={className} aria-hidden="true">
			{[0, 1, 2, 3, 4].map((index) => {
				const fill = Math.min(1, Math.max(0, value - index))
				return (
					<svg key={index} viewBox="0 0 24 24" width="1em" height="1em">
						<path
							d={STAR}
							fill="none"
							stroke="currentColor"
							strokeWidth="1.5"
						/>
						<path
							d={STAR}
							fill="currentColor"
							style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
						/>
					</svg>
				)
			})}
		</span>
	)
}
