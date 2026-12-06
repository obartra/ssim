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
      .locator('input[name="profile"]')
      .evaluateAll((inputs) => inputs.map((input) => input.value)),
    ['gaussian', 'weber']
  )
  await page.check('input[name="preset"][value="Q1.gif"]')
  await page.waitForFunction(
    () =>
      document.getElementById('score').textContent === '1.000000' &&
      !document.getElementById('results').hidden
  )
  await page.check('input[name="preset"][value="Q0662.gif"]')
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
  // Two SSIM.js algorithms and three rows from other SSIM libraries.
  assert.equal(await page.locator('#timings tr').count(), 5)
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
  // Explorer: every altered version reaches the chosen pixel error, and the scores fan out.
  const explorerLevel = (level) =>
    page.waitForFunction(
      (expected) =>
        document.getElementById('explorer').dataset.level === expected,
      String(level),
      { timeout: 60000 }
    )
  const explorerTiles = async () =>
    Object.fromEntries(
      await page.locator('#explorer .tile').evaluateAll((tiles) =>
        tiles.map((tile) => [
          tile.dataset.kind,
          {
            score: Number(tile.querySelector('.tile-score').textContent),
            error: Number(tile.querySelector('.tile-error').textContent),
            amount: tile.querySelector('.tile-amount').textContent,
          },
        ])
      )
    )
  await page.locator('#explorer').scrollIntoViewIfNeeded()
  await explorerLevel(144)
  let explorer = await explorerTiles()
  for (const kind of ['brightness', 'contrast', 'noise', 'blur', 'jpeg'])
    assert(
      Math.abs(explorer[kind].error - 144) <= 2,
      `${kind} reached ${explorer[kind].error}, not 144`
    )
  assert.equal(explorer.identical.score, 1)
  assert(
    explorer.brightness.score > explorer.contrast.score &&
      explorer.contrast.score > explorer.blur.score
  )
  // Each tile names its distortion's own amount: a 12-level shift has a squared error of 144.
  assert.equal(explorer.brightness.amount, '+12.0 levels')
  assert.match(explorer.blur.amount, /^sigma \d\.\d\d px$/)
  assert.match(explorer.jpeg.amount, /^quality \d+(\.\d)?$/)
  await page.locator('#explorer-level').fill('0')
  await explorerLevel(0)
  explorer = await explorerTiles()
  assert(Object.values(explorer).every((tile) => tile.score === 1))
  assert(Object.values(explorer).every((tile) => tile.amount === 'no change'))
  // Accuracy: one row per library; only SSIM.js Gaussian matches the published scores
  // and sits on the authors' line in both rating columns.
  await page.locator('#accuracy').scrollIntoViewIfNeeded()
  await page.waitForSelector('#accuracy.shown')
  const accuracyRows = await page
    .locator('#accuracy-rows tr:not(.acc-group)')
    .evaluateAll((rows) =>
      rows.map((row) => row.innerText.replace(/\s+/g, ' ').trim())
    )
  assert.equal(accuracyRows.length, 5)
  assert.match(
    accuracyRows[0],
    /^SSIM\.js Gaussian matches within .* 0\.948 0\.902$/
  )
  assert.equal(accuracyRows.filter((row) => row.includes('matches')).length, 1)
  // Speed: recorded figures draw for every library, then one image pair is timed here.
  await page.locator('#speed').scrollIntoViewIfNeeded()
  await page.waitForSelector('#speed.racing .lane')
  const lanes = () =>
    page
      .locator('#speed .lane')
      .evaluateAll((items) =>
        items.map((item) => item.querySelector('b').textContent)
      )
  const recordedLanes = await lanes()
  assert.equal(recordedLanes.length, 7)
  assert.equal(recordedLanes.filter((name) => name === 'SSIM.js').length, 2)
  for (const figure of await page.locator('.speed-figure').allTextContents())
    assert(Number(figure) > 1, `Speed figure ${figure} is not above 1`)
  assert.match(
    await page.locator('#speed-status').textContent(),
    /^\s*Recorded \d{4}-\d\d-\d\d in Node/
  )
  // An image pair where another library is ahead is named, never folded into a range.
  assert.doesNotMatch(
    await page.locator('#speed-summary').textContent(),
    /\b0\.\d+ (to|times)/
  )
  await page.check('input[name="speed-workload"][value="thumbnail-256"]', {
    force: true,
  })
  await page.click('#speed-run')
  await page.waitForFunction(
    () =>
      document
        .getElementById('speed-status')
        .textContent.includes('Measured in this browser'),
    null,
    { timeout: 120000 }
  )
  assert.equal((await lanes()).length, 7)
  assert.equal(await page.locator('#speed-recorded').isHidden(), false)
  await page.click('#speed-recorded')
  assert.equal(await page.locator('#speed-recorded').isHidden(), true)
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
    `Site passed: ${pages.length} pages and local anchors; comparison, presets, upload, benchmark/export, explorer, accuracy, speed comparison, mobile layouts`
  )
} finally {
  await browser?.close()
  server.kill()
}
