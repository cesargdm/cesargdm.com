/**
 * CSP verification screenshots: home, Giscus blog post, Cretia project, CvReview PDF.
 *
 * Usage: bun run build && bun run preview (background) && bun scripts/capture-csp-screenshots.mjs
 */
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir =
	process.env.SCREENSHOT_DIR ??
	join(root, 'cloud-agent-artifacts/csp-screenshots')
mkdirSync(outDir, { recursive: true })

const { CONTENT_SECURITY_POLICY } = await import(
	pathToFileURL(join(root, 'src/lib/content-security-policy.ts')).href
)

const baseUrl = process.env.BASE_URL ?? 'http://localhost:4321'
const siteOrigin = new URL(baseUrl).origin
const cvReviewFixture = join(root, 'scripts/fixtures/cv-review-minimal.pdf')

function ensureChromium() {
	try {
		if (existsSync(chromium.executablePath())) return
	} catch {
		// Playwright throws when the browser binary is missing.
	}
	process.stdout.write('Installing Playwright Chromium…\n')
	execSync('bunx playwright install chromium', { stdio: 'inherit', cwd: root })
}

function shouldInjectCspHeader(request) {
	if (request.resourceType() !== 'document') return false
	if (request.frame().parentFrame() !== null) return false
	try {
		return new URL(request.url()).origin === siteOrigin
	} catch {
		return false
	}
}

const ROUTES = [
	{ path: '/en', file: 'csp-en-home.png' },
	{ path: '/en/blog/modern-moderation', file: 'csp-en-blog-giscus.png' },
	{ path: '/en/projects/cretia', file: 'csp-en-projects-cretia.png' },
]

ensureChromium()
const browser = await chromium.launch()
const context = await browser.newContext()
await context.route('**/*', async (route) => {
	if (!shouldInjectCspHeader(route.request())) {
		await route.continue()
		return
	}
	const response = await route.fetch()
	const headers = {
		...response.headers(),
		'content-security-policy': CONTENT_SECURITY_POLICY,
	}
	await route.fulfill({ response, headers })
})

const page = await context.newPage()
await page.setViewportSize({ width: 1280, height: 900 })

for (const { path, file } of ROUTES) {
	await page.goto(`${baseUrl}${path}`, {
		waitUntil: 'networkidle',
		timeout: 120_000,
	})
	const screenshotPath = join(outDir, file)
	await page.screenshot({ path: screenshotPath, fullPage: true })
	process.stdout.write(`Wrote ${screenshotPath}\n`)
}

await page.goto(`${baseUrl}/en/projects/cv-review`, {
	waitUntil: 'networkidle',
	timeout: 120_000,
})
const submit = page.locator('form button[type="submit"]')
for (let attempt = 0; attempt < 120; attempt++) {
	if (await submit.isEnabled()) break
	await page.waitForTimeout(500)
}
await page
	.locator('input[type="file"][name="file"]')
	.setInputFiles(cvReviewFixture)
await submit.click()
await page
	.locator('pre code')
	.filter({ hasText: /CSP verify/ })
	.waitFor({ state: 'visible', timeout: 60_000 })
await page.waitForTimeout(500)
const cvShot = join(outDir, 'csp-en-cv-review-pdf-upload.png')
await page.screenshot({ path: cvShot, fullPage: true })
process.stdout.write(`Wrote ${cvShot}\n`)

await browser.close()
process.stdout.write(`Screenshots in ${outDir}\n`)
