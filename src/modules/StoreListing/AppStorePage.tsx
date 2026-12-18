import type { AppStoreListing } from '@/lib/store-listing'

import * as s from './appStore.css'
import Stars from './Stars'

function formatDate(value: string, language: string) {
	const date = new Date(value)
	return Number.isNaN(date.getTime())
		? ''
		: new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date)
}

const personIcon = (
	<svg className={s.badgeIcon} viewBox="0 0 24 24" aria-hidden="true">
		<rect
			x="2.5"
			y="2.5"
			width="19"
			height="19"
			rx="4.5"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
		/>
		<circle cx="12" cy="10" r="3.4" fill="currentColor" />
		<path
			d="M5.6 20.4c1.1-3 3.6-4.6 6.4-4.6s5.3 1.6 6.4 4.6"
			fill="currentColor"
		/>
	</svg>
)

export default function AppStorePage({
	listing,
}: {
	listing: AppStoreListing
}) {
	const { ratings, whatsNew, information } = listing
	const maxCount = Math.max(1, ...(ratings?.histogram ?? []))

	return (
		<div className={s.page}>
			<header className={s.header}>
				{listing.icon && (
					<img
						referrerPolicy="no-referrer"
						className={s.icon}
						src={listing.icon}
						alt=""
					/>
				)}
				<div className={s.headerText}>
					<h2 className={s.title}>{listing.title}</h2>
					{listing.subtitle && <p className={s.subtitle}>{listing.subtitle}</p>}
					<div className={s.offerRow}>
						<div className={s.offer}>
							<span className={s.getButton}>{listing.offer.label}</span>
							{listing.offer.subtitle && (
								<span className={s.offerSubtitle}>
									{listing.offer.subtitle}
								</span>
							)}
						</div>
						<svg className={s.share} viewBox="0 0 24 24" aria-hidden="true">
							<path
								d="M12 3v12M7.5 7.5 12 3l4.5 4.5M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.8"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
					</div>
				</div>
			</header>

			{listing.badges.length > 0 && (
				<div className={s.ribbon}>
					{listing.badges.map((badge) => (
						<div className={s.badge} key={badge.key}>
							<span className={s.badgeHeading}>{badge.heading}</span>
							{badge.key === 'developer' ? (
								personIcon
							) : (
								<span className={s.badgeValue}>{badge.value}</span>
							)}
							{badge.stars === undefined ? (
								<span className={s.badgeCaption}>{badge.caption}</span>
							) : (
								<Stars value={badge.stars} className={s.badgeStars} />
							)}
						</div>
					))}
				</div>
			)}

			{listing.screenshots.length > 0 && (
				<div className={s.screenshots}>
					{listing.screenshots.map((shot) => (
						<img
							referrerPolicy="no-referrer"
							key={shot.url}
							className={s.screenshot}
							src={shot.url}
							width={shot.width}
							height={shot.height}
							style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
							alt=""
							loading="lazy"
						/>
					))}
				</div>
			)}

			{listing.description && (
				<section className={s.section}>
					<p className={s.body}>{listing.description}</p>
				</section>
			)}

			{whatsNew && (
				<section className={s.section}>
					<h3 className={s.sectionTitle}>{whatsNew.title}</h3>
					<div className={s.versionRow}>
						<span>{whatsNew.version}</span>
						<span>{formatDate(whatsNew.date, listing.language)}</span>
					</div>
					<p className={s.body}>{whatsNew.text}</p>
				</section>
			)}

			{ratings && (
				<section className={s.section}>
					<h3 className={s.sectionTitle}>{ratings.title}</h3>
					<div className={s.ratingsSummary}>
						<span className={s.ratingAverage}>
							{ratings.average.toLocaleString(listing.language, {
								minimumFractionDigits: 1,
								maximumFractionDigits: 1,
							})}
						</span>
						<div className={s.histogram}>
							{ratings.histogram.map((count, index) => (
								<div className={s.histogramRow} key={5 - index}>
									<span className={s.histogramStars}>
										{'★'.repeat(5 - index)}
									</span>
									<span className={s.histogramTrack}>
										<span
											className={s.histogramFill}
											style={{ width: `${(count / maxCount) * 100}%` }}
										/>
									</span>
								</div>
							))}
							<span className={s.ratingCount}>{ratings.count}</span>
						</div>
					</div>
					{listing.reviews.length > 0 && (
						<div className={s.reviews}>
							{listing.reviews.map((review) => (
								<article
									className={s.review}
									key={`${review.author}${review.date}`}
								>
									<strong className={s.reviewTitle}>{review.title}</strong>
									<div className={s.reviewMeta}>
										<Stars value={review.rating} className={s.reviewStars} />
										<span>
											{formatDate(review.date, listing.language)} ·{' '}
											{review.author}
										</span>
									</div>
									<p className={s.reviewBody}>{review.body}</p>
								</article>
							))}
						</div>
					)}
				</section>
			)}

			{information && (
				<section className={s.section}>
					<h3 className={s.sectionTitle}>{information.title}</h3>
					<dl className={s.information}>
						{information.items.map((item) => (
							<div className={s.informationRow} key={item.label}>
								<dt>{item.label}</dt>
								<dd>{item.value}</dd>
							</div>
						))}
					</dl>
				</section>
			)}
		</div>
	)
}
