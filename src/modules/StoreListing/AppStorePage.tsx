import { useState } from 'react'

import type { AppStoreListing } from '@/lib/store-listing'

import * as s from './appStore.css'
import Clamped from './Clamped'
import Stars from './Stars'

function formatDate(value: string, language: string) {
	const date = new Date(value)
	return Number.isNaN(date.getTime())
		? ''
		: new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date)
}

function formatAge(value: string, language: string) {
	const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000)
	if (Number.isNaN(days)) return ''
	const format = new Intl.RelativeTimeFormat(language, { style: 'narrow' })
	if (days < 1) return format.format(0, 'day')
	if (days < 7) return format.format(-days, 'day')
	if (days < 30) return format.format(-Math.floor(days / 7), 'week')
	if (days < 365) return format.format(-Math.floor(days / 30), 'month')
	return format.format(-Math.floor(days / 365), 'year')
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

const chevron = (
	<svg className={s.chevron} viewBox="0 0 8 14" aria-hidden="true">
		<path
			d="m1 1 6 6-6 6"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
)

const laurel = (
	<svg viewBox="0 0 12 28" width="11" height="26" aria-hidden="true">
		<path
			d="M10.5 26C5 23 2.5 18.5 2.7 13.5 2.8 9 4.5 5 8 2"
			fill="none"
			stroke="currentColor"
		/>
		<path
			d="M8 2c2 0 3 1 3.5 3C9.5 5.3 8.2 4.3 8 2ZM5 6c2 0 3.2 1.2 3.5 3.2C6.5 9.3 5.2 8.2 5 6ZM3.2 11c2 .3 3 1.6 3 3.6-2-.2-3-1.5-3-3.6ZM3.3 16.5c2 .2 3.2 1.4 3.5 3.3-2 .1-3.2-1.1-3.5-3.3ZM5.5 21.3c2-.2 3.5.7 4.2 2.6-2 .4-3.5-.6-4.2-2.6ZM5.5 3.2C3.7 4 3 5.3 3.3 7 5 6.3 5.8 5 5.5 3.2ZM2.7 7.8C1 9 .6 10.5 1.3 12.2 2.9 11.2 3.4 9.7 2.7 7.8ZM1.7 13.7C.3 15.2.3 16.8 1.4 18.2 2.7 16.9 2.8 15.3 1.7 13.7ZM2.6 19c-.9 1.8-.4 3.3 1 4.3.8-1.6.5-3.1-1-4.3Z"
			fill="currentColor"
		/>
	</svg>
)

const statusBar = (
	<div className={s.statusBar} aria-hidden="true">
		<span>9:41</span>
		<svg viewBox="0 0 78 13" width="78" height="13" fill="currentColor">
			<rect y="8" width="3.2" height="4.5" rx="1" />
			<rect x="5" y="5.8" width="3.2" height="6.7" rx="1" />
			<rect x="10" y="3" width="3.2" height="9.5" rx="1" />
			<rect x="15" width="3.2" height="12.5" rx="1" />
			<path d="M34 2.6c2.3 0 4.5.9 6.1 2.5l1.2-1.2a10.3 10.3 0 0 0-14.6 0l1.2 1.2A8.7 8.7 0 0 1 34 2.6Zm0 3.9c1.3 0 2.5.5 3.4 1.3l1.2-1.2a6.7 6.7 0 0 0-9.2 0l1.2 1.2c.9-.8 2.1-1.3 3.4-1.3Zm2 2.8L34 11.5l-2-2.2a3 3 0 0 1 4 0Z" />
			<rect
				x="50.5"
				y=".5"
				width="24"
				height="12"
				rx="3.8"
				fill="none"
				stroke="currentColor"
				opacity=".35"
			/>
			<rect x="52" y="2" width="21" height="9" rx="2.5" />
			<path d="M76 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" opacity=".4" />
		</svg>
	</div>
)

const navButtons = (
	<div className={s.navBar} aria-hidden="true">
		<span className={s.glassButton}>
			<svg viewBox="0 0 24 24" width="24" height="24">
				<path
					d="M14.5 4.5 7 12l7.5 7.5"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		</span>
		<span className={s.glassButton}>
			<svg viewBox="0 0 24 24" width="25" height="25">
				<path
					d="M12 1.8v13M8 5.6l4-3.8 4 3.8M8.5 9H7a2.5 2.5 0 0 0-2.5 2.5v7A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 17 9h-1.5"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.7"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		</span>
	</div>
)

const TAB_ICONS = [
	<path
		key="today"
		fillRule="evenodd"
		d="M7 2h10a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm0 1.8A1.2 1.2 0 0 0 5.8 5v14A1.2 1.2 0 0 0 7 20.2h10a1.2 1.2 0 0 0 1.2-1.2V5A1.2 1.2 0 0 0 17 3.8H7Zm.5 2.2h9v1.4h-9V6Zm0 2.8h6v1.4h-6V8.8Zm.5 3h8a.8.8 0 0 1 .8.8v5a.8.8 0 0 1-.8.8H8a.8.8 0 0 1-.8-.8v-5a.8.8 0 0 1 .8-.8Z"
	/>,
	<path
		key="games"
		fillRule="evenodd"
		d="M22 2c-6 0-10 2.5-13 7-2.5 0-4.5 1-6 4l4 .5L10.5 17l.5 4c3-1.5 4-3.5 4-6 4.5-3 7-7 7-13Zm-6 4.3a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8ZM5.5 15.5C3.5 16.5 3 19 3 21.5c2.5 0 5-.5 6-2.5-1 .2-1.8 0-2.5-.8-.7-.7-1.1-1.6-1-2.7Z"
	/>,
	<path
		key="apps"
		d="M12 2 2.5 6.5c-.7.3-.7 1.2 0 1.5L12 12.5 21.5 8c.7-.3.7-1.2 0-1.5L12 2ZM4.2 10.7l-1.7.8c-.7.3-.7 1.2 0 1.5L12 17.5l9.5-4.5c.7-.3.7-1.2 0-1.5l-1.7-.8L12 14.4l-7.8-3.7Zm0 5-1.7.8c-.7.3-.7 1.2 0 1.5L12 22.5l9.5-4.5c.7-.3.7-1.2 0-1.5l-1.7-.8L12 19.4l-7.8-3.7Z"
	/>,
	<path
		key="arcade"
		fillRule="evenodd"
		d="M12 1.5a3 3 0 0 1 1 5.8v4.2l8.5 3.5c.7.3.7 1.2 0 1.5L12 20.5 2.5 16.5c-.7-.3-.7-1.2 0-1.5l8.5-3.5V7.3a3 3 0 0 1 1-5.8ZM7 14.2c-1.1 0-2 .4-2 1s.9 1 2 1 2-.4 2-1-.9-1-2-1ZM2 18l10 4.3L22 18v1.2L12 23.5 2 19.2V18Z"
	/>,
	<path
		key="search"
		d="M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Zm5.5 13 5 5"
		fill="none"
		stroke="currentColor"
		strokeWidth="2.2"
		strokeLinecap="round"
	/>,
]

export default function AppStorePage({
	listing,
}: {
	listing: AppStoreListing
}) {
	const [pastHeader, setPastHeader] = useState(false)
	const { ratings, whatsNew, privacy, information, developer } = listing
	const maxCount = Math.max(1, ...(ratings?.histogram ?? []))
	const overArt = listing.headerArt !== '' && !pastHeader

	return (
		<div className={s.page} data-over-art={overArt}>
			<div className={s.topFade} aria-hidden="true" />
			{statusBar}
			{navButtons}

			<div
				className={s.scroll}
				onScroll={(event) =>
					setPastHeader(event.currentTarget.scrollTop > s.HEADER_HEIGHT - 60)
				}
			>
				{listing.headerArt && (
					<img
						referrerPolicy="no-referrer"
						className={s.headerArt}
						src={listing.headerArt}
						alt=""
					/>
				)}
				<header className={listing.headerArt ? s.headerBelowArt : s.header}>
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
						{listing.subtitle && (
							<p className={s.subtitle}>{listing.subtitle}</p>
						)}
						<div className={s.offer}>
							<span className={s.getButton}>{listing.offer.label}</span>
							{listing.offer.subtitle && (
								<span className={s.offerSubtitle}>
									{listing.offer.subtitle}
								</span>
							)}
						</div>
					</div>
				</header>

				{listing.badges.length > 0 && (
					<div className={s.ribbon}>
						{listing.badges.map((badge) => (
							<div className={s.badge} key={badge.key}>
								<span className={s.badgeHeading}>{badge.heading}</span>
								<span className={s.badgeValue}>
									{badge.key === 'developer' ? (
										personIcon
									) : badge.key === 'editorsChoice' ? (
										<span className={s.award}>
											{laurel}
											<span className={s.awardText}>{badge.value}</span>
											<span className={s.mirrored}>{laurel}</span>
										</span>
									) : (
										badge.value
									)}
								</span>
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
						<Clamped text={listing.description} more={listing.moreLabel}>
							{developer && (
								<div className={s.developer}>
									<div>
										<span className={s.developerName}>{developer.name}</span>
										<span className={s.developerLabel}>{developer.label}</span>
									</div>
									{chevron}
								</div>
							)}
						</Clamped>
					</section>
				)}

				{ratings && (
					<section className={s.section}>
						<h3 className={s.sectionTitle}>
							{ratings.title}
							{chevron}
						</h3>
						<div className={s.ratingsSummary}>
							<div className={s.averageColumn}>
								<span className={s.ratingAverage}>
									{ratings.average.toLocaleString(listing.language, {
										minimumFractionDigits: 1,
										maximumFractionDigits: 1,
									})}
								</span>
								<span className={s.outOf}>{ratings.outOf}</span>
							</div>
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
								{listing.reviews.map((review, index) => (
									<div className={s.review} key={index}>
										<strong className={s.reviewTitle}>{review.title}</strong>
										{review.byline && (
											<div className={s.reviewMeta}>
												<Stars
													value={review.byline.rating}
													className={s.reviewStars}
												/>
												<span className={s.reviewAuthor}>
													{formatDate(review.byline.date, listing.language)} ·{' '}
													{review.byline.author}
												</span>
											</div>
										)}
										<p className={s.reviewBody}>{review.body}</p>
									</div>
								))}
							</div>
						)}
					</section>
				)}

				{whatsNew && (
					<section className={s.section}>
						<h3 className={s.sectionTitle}>
							{whatsNew.title}
							{chevron}
						</h3>
						<div className={s.versionRow}>
							<span>{whatsNew.version}</span>
							<span>{formatAge(whatsNew.date, listing.language)}</span>
						</div>
						<Clamped text={whatsNew.text} more={listing.moreLabel} />
					</section>
				)}

				{privacy && (
					<section className={s.section}>
						<h3 className={s.sectionTitle}>
							{privacy.title}
							{chevron}
						</h3>
						<p className={s.privacyText}>{privacy.text}</p>
						{privacy.types.map((type) => (
							<div className={s.privacyCard} key={type.title}>
								<strong>{type.title}</strong>
								<p className={s.privacyDetail}>{type.detail}</p>
								<ul className={s.privacyCategories}>
									{type.categories.map((category) => (
										<li key={category}>{category}</li>
									))}
								</ul>
							</div>
						))}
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
						{listing.links.map((link) => (
							<div className={s.link} key={link}>
								{link}
							</div>
						))}
					</section>
				)}

				{listing.related.map((shelf) => (
					<section className={s.section} key={shelf.title}>
						<h3 className={s.sectionTitle}>
							{shelf.title}
							{chevron}
						</h3>
						<div className={s.related}>
							{shelf.apps.map((app, index) => (
								<div className={s.relatedApp} key={index}>
									<img
										referrerPolicy="no-referrer"
										className={s.relatedIcon}
										src={app.icon}
										alt=""
										loading="lazy"
									/>
									<div className={s.relatedText}>
										<span className={s.relatedTitle}>{app.title}</span>
										<span className={s.relatedSubtitle}>{app.subtitle}</span>
									</div>
									<span className={s.relatedGet}>{listing.offer.label}</span>
								</div>
							))}
						</div>
					</section>
				))}
			</div>

			<div className={s.tabBar} aria-hidden="true">
				{listing.tabs.slice(0, TAB_ICONS.length).map((tab, index) => (
					<span className={index === 2 ? s.tabSelected : s.tab} key={tab}>
						<svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor">
							{TAB_ICONS[index]}
						</svg>
						{tab}
					</span>
				))}
			</div>
		</div>
	)
}
