import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'

import type { CvCopy } from '@/lib/cv-copy'

const PDF_JS_MODULE = 'https://mozilla.github.io/pdf.js/build/pdf.mjs'
const PDF_WORKER_SRC = 'https://mozilla.github.io/pdf.js/build/pdf.worker.mjs'

type PdfJsDocument = {
	numPages: number
	getPage: (pageNumber: number) => Promise<{
		getTextContent: () => Promise<TextContent>
	}>
}

type PdfJsModule = {
	getDocument: (src: { url: string }) => { promise: Promise<PdfJsDocument> }
	GlobalWorkerOptions: { workerSrc: string }
}

type TextContent = {
	items: {
		str: string
	}[]
}

export default function CvReview({ copy }: { copy: CvCopy }) {
	const pdfjsRef = useRef<PdfJsModule | null>(null)
	const [isPdfJsLoaded, setIsPdfJsLoaded] = useState(false)
	const [pdfTextResult, setPdfTextResult] = useState('')

	useEffect(() => {
		let cancelled = false
		import(/* @vite-ignore */ PDF_JS_MODULE)
			.then((pdfjs) => {
				if (cancelled) return
				pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC
				pdfjsRef.current = pdfjs
				setIsPdfJsLoaded(true)
			})
			.catch((error: unknown) => {
				// eslint-disable-next-line no-console
				console.error(error)
			})
		return () => {
			cancelled = true
		}
	}, [])

	async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault()

		const pdfjsLib = pdfjsRef.current
		if (!pdfjsLib) return

		if (
			!('file' in event.target) ||
			typeof event.target.file !== 'object' ||
			!event.target.file ||
			!('files' in event.target.file)
		) {
			return
		}

		// A FileList is array-like but not an Array, so the previous
		// Array.isArray check was always false and the handler returned here
		// every time — the form did nothing at all.
		const files = event.target.file.files as FileList | null
		const file = files?.item(0)

		if (!file) return

		const pdfUrl = URL.createObjectURL(file)

		const loadingTask = pdfjsLib.getDocument({ url: pdfUrl })

		try {
			const pdfDocumentProxy = await loadingTask.promise
			const maxPages = pdfDocumentProxy.numPages

			const countPromises = []
			for (let pageIndex = 1; pageIndex <= maxPages; pageIndex++) {
				countPromises.push(
					(async () => {
						const page = await pdfDocumentProxy.getPage(pageIndex)
						const text = await page.getTextContent()
						return text.items.map((item) => item.str).join(' ')
					})(),
				)
			}

			const pagesText = await Promise.all(countPromises)
			setPdfTextResult(pagesText.join('[NEXT PAGE]'))
		} catch (error) {
			// eslint-disable-next-line no-console
			console.error(error)
		} finally {
			// The object URL pins the file in memory until it is released.
			URL.revokeObjectURL(pdfUrl)
		}
	}

	return (
		<form onSubmit={handleSubmit}>
			<input type="file" name="file" />
			<button disabled={!isPdfJsLoaded} type="submit">
				{isPdfJsLoaded ? copy.submit : copy.loading}
			</button>
			<pre>
				<code>{pdfTextResult}</code>
			</pre>
		</form>
	)
}
