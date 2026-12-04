import { useEffect, useId, useState } from 'react'
import type { SubmitEvent } from 'react'

import TextInput from '@/components/TextInput'
import { readJson } from '@/lib/json'
import type { OgData } from '@/lib/og-preview'
import type { OgPreviewCopy } from '@/lib/og-preview-copy'

import * as s from './styles.css'

const EMPTY: OgData = {
	url: '',
	title: '',
	description: '',
	image: '',
	siteName: '',
	themeColor: '',
	favicon: '',
}

const RECOMMENDED_RATIO = 1200 / 630
const RATIO_TOLERANCE = 0.05

function hostname(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, '')
	} catch {
		return 'example.com'
	}
}

export default function OgPreview({ copy }: { copy: OgPreviewCopy }) {
	const urlId = useId()
	const titleId = useId()
	const descriptionId = useId()

	const [link, setLink] = useState('')
	const [data, setData] = useState<OgData>(EMPTY)
	const [loading, setLoading] = useState(false)
	const [failed, setFailed] = useState(false)
	const [dragging, setDragging] = useState(false)
	const [size, setSize] = useState<{ width: number; height: number }>()

	useEffect(() => {
		const image = data.image

		return () => {
			if (image.startsWith('blob:')) URL.revokeObjectURL(image)
		}
	}, [data.image])

	useEffect(() => {
		setSize(undefined)
		if (!data.image) return

		const image = new Image()
		const controller = new AbortController()
		image.addEventListener(
			'load',
			() => setSize({ width: image.naturalWidth, height: image.naturalHeight }),
			{ signal: controller.signal },
		)
		image.src = data.image

		return () => controller.abort()
	}, [data.image])

	async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault()
		if (!link.trim()) return

		setLoading(true)
		setFailed(false)

		try {
			const response = await fetch(
				`/api/og-preview?url=${encodeURIComponent(link.trim())}`,
			)
			if (!response.ok) throw new Error(String(response.status))

			setData(await readJson<OgData>(response))
		} catch {
			setFailed(true)
		} finally {
			setLoading(false)
		}
	}

	function pickFile(file: File | null | undefined) {
		if (!file?.type.startsWith('image/')) return

		setData((current) => ({ ...current, image: URL.createObjectURL(file) }))
	}

	const domain = hostname(
		data.url ||
			(link.includes('.') ? `https://${link.replace(/^https?:\/\//, '')}` : ''),
	)
	const title = data.title || copy.titleLabel
	const siteName = data.siteName || domain
	const ratio = size ? size.width / size.height : 0
	const offRatio =
		size &&
		Math.abs(ratio - RECOMMENDED_RATIO) / RECOMMENDED_RATIO > RATIO_TOLERANCE

	const image = (className: string) =>
		data.image ? (
			<img
				className={className}
				src={data.image}
				alt=""
				referrerPolicy="no-referrer"
			/>
		) : (
			<div className={`${className} ${s.placeholder}`}>{copy.noImage}</div>
		)

	return (
		<div className={s.container}>
			<form className={s.row} onSubmit={handleSubmit}>
				<label className={s.field} htmlFor={urlId}>
					{copy.urlLabel}
					<TextInput
						id={urlId}
						type="text"
						inputMode="url"
						value={link}
						placeholder={copy.urlPlaceholder}
						onChange={(event) => setLink(event.target.value)}
					/>
				</label>
				<button className={s.button} type="submit" disabled={loading}>
					{loading ? copy.fetching : copy.fetch}
				</button>
			</form>

			{failed && (
				<p className={s.hint} role="alert">
					{copy.fetchError}
				</p>
			)}

			<label className={dragging ? `${s.drop} ${s.dropActive}` : s.drop}>
				{copy.drop}
				<input
					className={s.fileInput}
					type="file"
					accept="image/*"
					onDragEnter={() => setDragging(true)}
					onDragLeave={() => setDragging(false)}
					onDrop={() => setDragging(false)}
					onChange={(event) => pickFile(event.target.files?.item(0))}
				/>
			</label>

			<label className={s.field} htmlFor={titleId}>
				{copy.titleLabel}
				<TextInput
					id={titleId}
					value={data.title}
					onChange={(event) =>
						setData((current) => ({ ...current, title: event.target.value }))
					}
				/>
			</label>
			<label className={s.field} htmlFor={descriptionId}>
				{copy.descriptionLabel}
				<textarea
					id={descriptionId}
					rows={2}
					value={data.description}
					onChange={(event) =>
						setData((current) => ({
							...current,
							description: event.target.value,
						}))
					}
				/>
			</label>

			{size && (
				<p className={s.hint}>
					{copy.imageSize}: {size.width} × {size.height}px
					{offRatio ? ` · ${copy.imageAdvice}` : ''}
				</p>
			)}

			<div className={s.grid}>
				<section className={s.platform}>
					<h2 className={s.platformName}>X</h2>
					<div className={s.x}>
						<div className={s.xMedia}>
							{image(s.cover)}
							<span className={s.xTitle}>{title}</span>
						</div>
					</div>
					<p className={s.xFrom}>From {domain}</p>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>Facebook</h2>
					<div className={s.facebook}>
						{image(s.cover)}
						<div className={s.facebookBody}>
							<span className={s.facebookDomain}>{domain}</span>
							<strong className={s.clamp2}>{title}</strong>
							<span className={`${s.facebookDescription} ${s.clamp1}`}>
								{data.description}
							</span>
						</div>
					</div>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>LinkedIn</h2>
					<div className={s.linkedin}>
						{image(s.cover)}
						<div className={s.linkedinBody}>
							<strong className={s.clamp2}>{title}</strong>
							<span className={s.linkedinDomain}>{domain}</span>
						</div>
					</div>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>Slack</h2>
					<div className={s.slack}>
						<span className={s.slackSite}>
							{data.favicon && (
								<img
									className={s.favicon}
									src={data.favicon}
									alt=""
									referrerPolicy="no-referrer"
								/>
							)}
							{siteName}
						</span>
						<strong className={s.slackTitle}>{title}</strong>
						<span className={s.clamp3}>{data.description}</span>
						{image(s.slackImage)}
					</div>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>Discord</h2>
					<div
						className={s.discord}
						style={
							data.themeColor ? { borderLeftColor: data.themeColor } : undefined
						}
					>
						<span className={s.discordSite}>{siteName}</span>
						<strong className={s.discordTitle}>{title}</strong>
						<span className={s.clamp3}>{data.description}</span>
						{image(s.discordImage)}
					</div>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>WhatsApp</h2>
					<div className={s.whatsapp}>
						<div className={s.whatsappCard}>
							{image(s.cover)}
							<div className={s.whatsappBody}>
								<strong className={s.clamp2}>{title}</strong>
								<span className={`${s.whatsappMuted} ${s.clamp2}`}>
									{data.description}
								</span>
								<span className={s.whatsappMuted}>{domain}</span>
							</div>
						</div>
						<span className={s.whatsappLink}>
							{data.url || `https://${domain}`}
						</span>
					</div>
				</section>

				<section className={s.platform}>
					<h2 className={s.platformName}>iMessage</h2>
					<div className={s.imessage}>
						{image(s.cover)}
						<div className={s.imessageBody}>
							<strong className={s.clamp2}>{title}</strong>
							<span className={s.imessageDomain}>{domain}</span>
						</div>
					</div>
				</section>
			</div>
		</div>
	)
}
