import type { PlayStoreListing } from '@/lib/store-listing'

import * as s from './playStore.css'
import Stars from './Stars'

const arrow = (
	<svg className={s.arrow} viewBox="0 0 24 24" aria-hidden="true">
		<path
			d="M12 4l-1.4 1.4 5.6 5.6H4v2h12.2l-5.6 5.6L12 20l8-8z"
			fill="currentColor"
		/>
	</svg>
)

export default function PlayStorePage({
	listing,
}: {
	listing: PlayStoreListing
}) {
	const { about, ratings } = listing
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
					<span className={s.developer}>{listing.developer}</span>
					{listing.notes.length > 0 && (
						<span className={s.notes}>{listing.notes.join(' · ')}</span>
					)}
				</div>
			</header>

			{listing.badges.length > 0 && (
				<div className={s.badges}>
					{listing.badges.map((badge, index) => (
						<div className={s.badge} key={index}>
							<span className={s.badgeValue}>
								{badge.image ? (
									<img
										referrerPolicy="no-referrer"
										className={s.badgeImage}
										src={badge.image}
										alt=""
									/>
								) : (
									badge.value
								)}
								{index === 0 && ratings && <span className={s.star}>★</span>}
							</span>
							<span className={s.badgeCaption}>{badge.caption}</span>
						</div>
					))}
				</div>
			)}

			{listing.installLabel && (
				<span className={s.install}>{listing.installLabel}</span>
			)}

			{listing.screenshots.length > 0 && (
				<div className={s.screenshots}>
					{listing.screenshots.map((shot) => (
						<img
							referrerPolicy="no-referrer"
							key={shot.url}
							className={s.screenshot}
							src={shot.url}
							style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
							alt=""
							loading="lazy"
						/>
					))}
				</div>
			)}

			<section className={s.section}>
				<h3 className={s.sectionTitle}>
					{about.title}
					{arrow}
				</h3>
				<p className={s.body}>{about.summary || about.description}</p>
				{about.updated && (
					<div className={s.updated}>
						<span className={s.updatedLabel}>{about.updatedLabel}</span>
						<span>{about.updated}</span>
					</div>
				)}
				{about.tags.length > 0 && (
					<div className={s.tags}>
						{about.tags.map((tag) => (
							<span className={s.tag} key={tag}>
								{tag}
							</span>
						))}
					</div>
				)}
			</section>

			{ratings && (
				<section className={s.section}>
					<h3 className={s.sectionTitle}>
						{ratings.title}
						{arrow}
					</h3>
					<div className={s.ratingsSummary}>
						<div className={s.scoreColumn}>
							<span className={s.score}>{ratings.score}</span>
							<Stars value={ratings.average} className={s.scoreStars} />
							<span className={s.ratingCount}>{ratings.count}</span>
						</div>
						<div className={s.histogram}>
							{ratings.histogram.map((count, index) => (
								<div className={s.histogramRow} key={5 - index}>
									<span>{5 - index}</span>
									<span className={s.histogramTrack}>
										<span
											className={s.histogramFill}
											style={{ width: `${(count / maxCount) * 100}%` }}
										/>
									</span>
								</div>
							))}
						</div>
					</div>

					{listing.reviews.map((review) => (
						<article
							className={s.review}
							key={`${review.author}${review.date}`}
						>
							<div className={s.reviewAuthor}>
								{review.avatar && (
									<img
										referrerPolicy="no-referrer"
										className={s.avatar}
										src={review.avatar}
										alt=""
									/>
								)}
								{review.author}
							</div>
							<div className={s.reviewMeta}>
								<Stars value={review.rating} className={s.reviewStars} />
								<span>{review.date}</span>
							</div>
							<p className={s.reviewBody}>{review.body}</p>
							{review.helpful && (
								<span className={s.helpful}>{review.helpful}</span>
							)}
						</article>
					))}
				</section>
			)}
		</div>
	)
}
