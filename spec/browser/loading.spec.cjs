const { test, expect } = require('@playwright/test')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { createCanvas } = require('canvas')
test('browser loading entry preserves dimensions, excludes decode timing and cleans object URLs', async ({
  page,
}) => {
  const png = (value) => {
    const canvas = createCanvas(16, 24),
      ctx = canvas.getContext('2d')
    ctx.fillStyle = `rgb(${value},${value},${value})`
    ctx.fillRect(0, 0, 16, 24)
    return canvas.toBuffer('image/png')
  }
  await page.route('https://ssim.test/**', async (route) => {
    const name = new URL(route.request().url()).pathname
    if (name === '/browser.mjs')
      return route.fulfill({
        contentType: 'text/javascript',
        body: readFileSync(resolve('dist/browser.mjs')),
      })
    if (name === '/a.png' || name === '/b.png')
      return route.fulfill({
        contentType: 'image/png',
        body: png(name === '/a.png' ? 255 : 128),
      })
    return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Browser loading test</title>',
    })
  })
  await page.goto('https://ssim.test/')
  const result = await page.evaluate(async () => {
    const { loadImage, compareImages } = await import('/browser.mjs')
    let created = 0,
      revoked = 0
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (...args) => {
      created++
      return create(...args)
    }
    URL.revokeObjectURL = (url) => {
      revoked++
      return revoke(url)
    }
    const blob = await fetch('/a.png').then((r) => r.blob())
    const first = await loadImage(blob),
      second = await loadImage(new URL('/b.png', globalThis.location.href))
    const image = new globalThis.Image()
    image.src = '/a.png'
    const third = await loadImage(image)
    let rejected = false
    try {
      await loadImage(new Blob(['invalid'], { type: 'image/png' }))
    } catch {
      rejected = true
    }
    const result = await compareImages('/a.png', '/b.png')
    return {
      dims: [
        first.width,
        first.height,
        second.width,
        second.height,
        third.width,
        third.height,
      ],
      created,
      revoked,
      rejected,
      score: result.mssim,
      time: result.performance,
    }
  })
  const c1 = (0.01 * 255) ** 2,
    expected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
  expect(result.dims).toEqual([16, 24, 16, 24, 16, 24])
  expect(result.created).toBe(2)
  expect(result.revoked).toBe(2)
  expect(result.rejected).toBe(true)
  expect(Math.abs(result.score - expected)).toBeLessThan(1e-12)
  expect(result.time).toBeGreaterThanOrEqual(0)
})
