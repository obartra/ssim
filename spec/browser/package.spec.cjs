const { test, expect } = require('@playwright/test')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const baseline = require('ssim-legacy')
const candidate = require('../../dist/index.js')

for (const format of ['esm', 'script']) {
  test(`${format} matches reference scores and maps`, async ({ page }) => {
    const width = 32
    const height = 24
    const image = (offset) => ({
      width,
      height,
      data: Array.from({ length: width * height * 4 }, (_, i) =>
        i % 4 === 3 ? 255 : (i * 31 + Math.floor(i / 17) + offset) % 256
      ),
    })
    const a = image(0)
    const b = image(11)
    const expected = ['weber', 'original', 'fast', 'bezkrovny'].map((ssim) => {
      const options = { ssim, downsample: false }
      const result = baseline.ssim(
        { ...a, data: new Uint8ClampedArray(a.data) },
        { ...b, data: new Uint8ClampedArray(b.data) },
        options
      )
      return {
        options: { ...options, map: true },
        mssim: result.mssim,
        ssim_map: result.ssim_map,
      }
    })
    const referenceOptions = { ssim: 'gaussian', maxSize: 12, map: true }
    const referenceResult = candidate.ssim(
      { ...a, data: new Uint8Array(a.data) },
      { ...b, data: new Uint8Array(b.data) },
      referenceOptions
    )
    expected.push({
      options: referenceOptions,
      mssim: referenceResult.mssim,
      ssim_map: referenceResult.ssim_map,
    })
    await page.route('https://ssim.test/**', async (route) => {
      const name = new URL(route.request().url()).pathname.slice(1)
      await route.fulfill(
        name
          ? {
              contentType: 'text/javascript',
              body: readFileSync(resolve('dist', name)),
            }
          : {
              contentType: 'text/html',
              body: '<!doctype html><title>SSIM package test</title>',
            }
      )
    })
    await page.goto('https://ssim.test/')
    if (format === 'script') await page.addScriptTag({ url: '/ssim.web.js' })
    const actual = await page.evaluate(
      async ({ a, b, expected, format }) => {
        const api =
          format === 'esm' ? await import('/index.mjs') : globalThis.ssim
        a.data = new Uint8ClampedArray(a.data)
        b.data = new Uint8ClampedArray(b.data)
        return expected.map(({ options }) => api.ssim(a, b, options))
      },
      { a, b, expected, format }
    )
    const defaultResult = await page.evaluate(
      async ({ format, a }) => {
        const api =
          format === 'esm' ? await import('/index.mjs') : globalThis.ssim
        a.data = new Uint8ClampedArray(a.data)
        const result = api.ssim(a, a)
        return { mean: result.mssim, hasMap: Object.hasOwn(result, 'ssim_map') }
      },
      { format, a }
    )
    expect(defaultResult).toEqual({ mean: 1, hasMap: false })
    const largeWindowScore = await page.evaluate(async (format) => {
      const api =
        format === 'esm' ? await import('/index.mjs') : globalThis.ssim
      const a = {
        width: 182,
        height: 182,
        data: new Uint8Array(182 * 182 * 4).fill(255),
      }
      const b = { ...a, data: new Uint8Array(182 * 182 * 4).fill(128) }
      return api.ssim(a, b, {
        ssim: 'weber',
        windowSize: 182,
        downsample: false,
      }).mssim
    }, format)
    const c1 = (0.01 * 255) ** 2
    expect(largeWindowScore).toBeCloseTo(
      (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1),
      12
    )
    for (let index = 0; index < expected.length; index++) {
      expect(Number.isFinite(actual[index].mssim)).toBe(true)
      expect(actual[index].mssim).toBeCloseTo(expected[index].mssim, 12)
      expect(actual[index].ssim_map.width).toBe(expected[index].ssim_map.width)
      expect(actual[index].ssim_map.height).toBe(
        expected[index].ssim_map.height
      )
      expect(actual[index].ssim_map.data.length).toBe(
        expected[index].ssim_map.data.length
      )
      actual[index].ssim_map.data.forEach((value, pixel) => {
        expect(Number.isFinite(value)).toBe(true)
        expect(value).toBeCloseTo(expected[index].ssim_map.data[pixel], 12)
      })
    }
  })
}
