const { test, expect } = require('@playwright/test')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { createCanvas } = require('canvas')
const guide = readFileSync(resolve('docs/Node-and-Browsers.md'), 'utf8')
function snippet(name) {
  const blocks = [...guide.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1])
  const block = blocks.find((text) =>
    text.startsWith(`// wiki-example: ${name}\n`)
  )
  if (!block) throw new Error(`Missing runnable wiki example: ${name}`)
  return block
}
function png(value) {
  const canvas = createCanvas(16, 24),
    ctx = canvas.getContext('2d')
  ctx.fillStyle = `rgb(${value},${value},${value})`
  ctx.fillRect(0, 0, 16, 24)
  return canvas.toBuffer('image/png')
}

test('prepared guide native-module and worker examples execute without detaching inputs', async ({
  page,
}) => {
  const image = (value) => ({
    width: 16,
    height: 24,
    data: Array.from({ length: 1536 }, (_, i) => (i % 4 === 3 ? 255 : value)),
  })
  const a = image(255),
    b = image(128)
  const workerClient = `const first=${JSON.stringify(a)},second=${JSON.stringify(b)};first.data=new Uint8ClampedArray(first.data);second.data=new Uint8ClampedArray(second.data);\n${snippet('worker-client')}\nglobalThis.__retained=[first.data.byteLength,second.data.byteLength]`
  const resources = {
    '/': {
      contentType: 'text/html',
      body: '<!doctype html><title>SSIM wiki examples</title>',
    },
    '/first.png': { contentType: 'image/png', body: png(255) },
    '/second.png': { contentType: 'image/png', body: png(128) },
    '/vendor/ssim/index.mjs': {
      contentType: 'text/javascript',
      body: readFileSync(resolve('dist/index.mjs')),
    },
    '/example.mjs': {
      contentType: 'text/javascript',
      body:
        snippet('browser-module') +
        '\nglobalThis.__moduleDims=[first.width,first.height,second.width,second.height]',
    },
    '/compare-worker.mjs': {
      contentType: 'text/javascript',
      body: snippet('worker'),
    },
    '/worker-client.mjs': {
      contentType: 'text/javascript',
      body: workerClient,
    },
  }
  await page.context().route('https://ssim.test/**', async (route) => {
    const resource = resources[new URL(route.request().url()).pathname]
    await route.fulfill(resource || { status: 404, body: 'Not found' })
  })
  await page.goto('https://ssim.test/')
  await page.evaluate(() => {
    globalThis.__results = []
    console.log = (value) => globalThis.__results.push(value)
  })
  await page.addScriptTag({ type: 'module', url: '/example.mjs' })
  await page.waitForFunction(() => globalThis.__results.length === 1)
  await page.addScriptTag({ type: 'module', url: '/worker-client.mjs' })
  await page.waitForFunction(
    () => globalThis.__results.length === 2 && globalThis.__retained
  )
  const results = await page.evaluate(() => ({
    scores: globalThis.__results,
    retained: globalThis.__retained,
    moduleDims: globalThis.__moduleDims,
  }))
  const c1 = (0.01 * 255) ** 2,
    expected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
  for (const score of results.scores)
    expect(Math.abs(score - expected)).toBeLessThan(1e-10)
  expect(results.retained).toEqual([1536, 1536])
  expect(results.moduleDims).toEqual([16, 24, 16, 24])
})
