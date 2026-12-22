import '@fontsource-variable/google-sans'
import type { PlayStoreListing } from '@/lib/store-listing'

import * as s from './playStore.css'
import Stars from './Stars'

const arrow = (
	<span className={s.arrow}>
		<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path
				d="M12 4l-1.4 1.4 5.6 5.6H4v2h12.2l-5.6 5.6L12 20l8-8z"
				fill="currentColor"
			/>
		</svg>
	</span>
)

const award = (
	<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
		<path
			d="M12 2a7 7 0 0 0-4 12.7V22l4-2 4 2v-7.3A7 7 0 0 0 12 2Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z"
			fill="currentColor"
		/>
	</svg>
)

const systemBars = (
	<>
		<div className={s.statusBar} aria-hidden="true">
			<span>9:30</span>
			<svg viewBox="0 0 54 16" width="54" height="16" fill="currentColor">
				<path d="M9 13.5 0 4.2a13 13 0 0 1 18 0L9 13.5Z" />
				<path d="M34 2v12H22L34 2Z" />
				<path d="M43 1.5h3V3h1.5c.6 0 1 .4 1 1v9.5c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V4c0-.6.4-1 1-1H43V1.5Z" />
			</svg>
		</div>
		<div className={s.appBar} aria-hidden="true">
			<span className={s.barButton}>
				<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
					<path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20v-2Z" />
				</svg>
			</span>
			<span className={s.barButton}>
				<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
					<circle cx="12" cy="5.5" r="1.9" />
					<circle cx="12" cy="12" r="1.9" />
					<circle cx="12" cy="18.5" r="1.9" />
				</svg>
			</span>
		</div>
	</>
)

const TAB_ICONS = {
	games: (
		<path d="M7 6h10c2 0 3.3 1.3 3.7 3.2l1.2 6.3c.4 2.2-2.2 3.5-3.7 2L15.5 15h-7l-2.7 2.5c-1.5 1.5-4.1.2-3.7-2l1.2-6.3C3.7 7.3 5 6 7 6Zm1 2.5V10H6.5v1.5H8V13h1.5v-1.5H11V10H9.5V8.5M16.5 9v.1M15 12v.1" />
	),
	apps: (
		<path d="M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z" />
	),
	search: <path d="M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm4.5 10.5L20 20" />,
	books: (
		<path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5V3Zm5 0v8l2.5-2 2.5 2V3" />
	),
	you: (
		<path d="M12 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM5 19c0-3 3-4.5 7-4.5s7 1.5 7 4.5H5Z" />
	),
}

export default function PlayStorePage({
	listing,
}: {
	listing: PlayStoreListing
}) {
	const { about, ratings } = listing
	const maxCount = Math.max(1, ...(ratings?.histogram ?? []))

	const tabs = [
		['games', listing.tabs.games],
		['apps', listing.tabs.apps],
		['search', listing.tabs.search],
		['books', listing.tabs.books],
		[
			'you',
			listing.language.startsWith('es')
				? 'Tú'
				: listing.language.startsWith('en')
					? 'You'
					: '',
		],
	] as const

	return (
		<div className={s.page}>
			{systemBars}

			<div className={s.scroll}>
				<header>
					<span className={s.developer}>{listing.developer}</span>
					<h2 className={s.title}>{listing.title}</h2>
				</header>

				<div className={s.badges}>
					{listing.icon && (
						<img
							referrerPolicy="no-referrer"
							className={s.icon}
							src={listing.icon}
							alt=""
						/>
					)}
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
									badge.value || award
								)}
								{index === 0 && ratings && <span className={s.star}>★</span>}
							</span>
							<span className={s.badgeCaption}>{badge.caption}</span>
						</div>
					))}
				</div>

				{listing.installLabel && (
					<span className={s.install}>{listing.installLabel}</span>
				)}
				{listing.notes.length > 0 && (
					<span className={s.notes}>{listing.notes.join(' · ')}</span>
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

				{listing.dataSafety && (
					<section className={s.section}>
						<h3 className={s.sectionTitle}>
							{listing.dataSafety.title}
							{arrow}
						</h3>
						<p className={s.body}>{listing.dataSafety.summary}</p>
						<div className={s.safety}>
							{listing.dataSafety.items.map((item) => (
								<div className={s.safetyItem} key={item.text}>
									<img
										referrerPolicy="no-referrer"
										className={s.safetyIcon}
										src={item.icon}
										alt=""
									/>
									<div>
										{item.text}
										{item.detail && (
											<span className={s.safetyDetail}>{item.detail}</span>
										)}
									</div>
								</div>
							))}
							<span className={s.safetyMore}>
								{listing.dataSafety.detailsLabel}
							</span>
						</div>
					</section>
				)}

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

						{listing.reviews.map((review, index) => (
							<div className={s.review} key={index}>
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
							</div>
						))}
					</section>
				)}
			</div>

			<div className={s.bottomNav} aria-hidden="true">
				{tabs.map(([key, label]) => (
					<span className={key === 'search' ? s.tabSelected : s.tab} key={key}>
						<span className={s.tabIcon}>
							<svg
								viewBox="0 0 24 24"
								width="22"
								height="22"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.9"
								strokeLinejoin="round"
								strokeLinecap="round"
							>
								{TAB_ICONS[key]}
							</svg>
						</span>
						{label}
					</span>
				))}
			</div>
		</div>
	)
}
