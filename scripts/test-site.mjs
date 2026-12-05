/* global document, innerWidth */
/** Check published-path links and the real interactive site, including small screens. */
import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
const root = resolve('demo/dist')
async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory()
          ? htmlFiles(directory + '/' + e.name)
          : e.name.endsWith('.html')
            ? [directory + '/' + e.name]
            : []
      )
    )
  ).flat()
}
const pages = await htmlFiles(root)
for (const file of pages) {
  const html = await readFile(file, 'utf8')
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:|data:)/.test(href)) continue
    const [path, fragment] = href.split('#')
    let target = path ? resolve(dirname(file), decodeURIComponent(path)) : file
    if ((await stat(target)).isDirectory()) target += '/index.html'
    assert(target.startsWith(root + '/'), `Path escaped site: ${href}`)
    if (fragment && target.endsWith('.html')) {
      const destination = await readFile(target, 'utf8')
      assert(
        destination.includes(`id="${decodeURIComponent(fragment)}"`),
        `Missing anchor ${href} in ${file}`
      )
    }
  }
}
const server = spawn(
  process.execPath,
  ['scripts/serve-demo.mjs', '--host', '127.0.0.1', '--port', '4179'],
  { stdio: ['ignore', 'pipe', 'inherit'] }
)
let browser
try {
  await new Promise((ok, fail) => {
    server.stdout.once('data', ok)
    server.once('error', fail)
    server.once('exit', (code) => fail(new Error(`Server exited: ${code}`)))
  })
  browser = await chromium.launch()
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:4179/')
  await page.waitForFunction(() =>
    document
      .getElementById('status')
      .textContent.includes('Comparison complete')
  )
  assert(Number(await page.locator('#score').textContent()) < 1)
  assert.deepEqual(
    await page
      .locator('#profile option')
      .evaluateAll((options) => options.map((option) => option.value)),
    ['gaussian', 'weber']
  )
  await page.selectOption('#preset', 'Q1.gif')
  await page.waitForFunction(
    () =>
      document.getElementById('score').textContent === '1.000000' &&
      !document.getElementById('results').hidden
  )
  await page.selectOption('#preset', 'Q0662.gif')
  await page.waitForFunction(() =>
    document
      .getElementById('status')
      .textContent.includes('Comparison complete')
  )
  await page.screenshot({ path: '/tmp/ssim-site-desktop.png', fullPage: true })
  await page.click('#benchmark')
  await page.waitForFunction(
    () =>
      document
        .getElementById('status')
        .textContent.includes('Benchmark complete'),
    null,
    { timeout: 120000 }
  )
  assert.equal(await page.locator('#timings tr').count(), 4)
  const download = page.waitForEvent('download')
  await page.click('#download')
  assert.equal(
    (await download).suggestedFilename(),
    'ssim-browser-benchmark.json'
  )
  await page.setInputFiles('#second-file', 'spec/samples/einstein/Q1.gif')
  await page.waitForFunction(() =>
    document
      .getElementById('status')
      .textContent.includes('Comparison complete')
  )
  assert.equal(await page.locator('#score').textContent(), '1.000000')
  for (const path of [
    '/',
    '/guide.html',
    '/research.html',
    '/docs/Usage.html',
    '/docs/Migration.html',
    '/changelog.html',
  ]) {
    await page.goto('http://127.0.0.1:4179' + path)
    await page.setViewportSize({ width: 390, height: 844 })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      ),
      `Horizontal overflow: ${path}`
    )
    assert(await page.locator('h1').isVisible())
    if (path === '/') {
      await page.waitForFunction(() =>
        document
          .getElementById('status')
          .textContent.includes('Comparison complete')
      )
      await page.screenshot({
        path: '/tmp/ssim-site-mobile.png',
        fullPage: true,
      })
    }
    if (path === '/research.html')
      await page.screenshot({
        path: '/tmp/ssim-site-research.png',
        fullPage: true,
      })
  }
  await page.goto('http://127.0.0.1:4179/guide.html')
  await page
    .locator('article')
    .getByRole('link', { name: 'upgrade guide', exact: true })
    .click()
  assert.equal(await page.locator('h1').textContent(), 'Upgrade SSIM.js')
  await page
    .getByRole('link', { name: 'Changes in this release', exact: true })
    .first()
    .click()
  assert(page.url().includes('/changelog.html#'))
  assert.deepEqual(errors, [])
  console.log(
    `Site passed: ${pages.length} pages and local anchors; comparison, presets, upload, benchmark/export, mobile layouts`
  )
} finally {
  await browser?.close()
  server.kill()
}
