import { legacyOptions } from '../helpers/legacyOptions.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { preparePixels } from '../../dist/pixels.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { rgb2gray, rgb2grayInteger } from 'ssim-legacy/dist/matlab/rgb2gray.js'
import { downsample } from 'ssim-legacy/dist/downsample.js'

it('fused RGBA preparation preserves grayscale rounding, reflection, and retained samples', () => {
  for (const [width, height] of [
    [1, 1],
    [2, 3],
    [7, 8],
    [17, 19],
    [33, 24],
    [513, 259],
  ]) {
    for (const maxSize of [1, 2, 3, 5, 11, 256]) {
      for (const rgb2grayVersion of ['integer', 'original'] as const) {
        for (const mode of [false, 'fast', 'original'] as const) {
          const image = {
            width,
            height,
            data: Uint8ClampedArray.from(
              { length: width * height * 4 },
              (_, i) => (i * 137 + Math.floor(i / 9)) % 256
            ),
          }
          const options = {
            ...defaults,
            ssim: 'gaussian' as const,
            maxSize,
            rgb2grayVersion,
            downsample: mode,
          }
          const gray =
            rgb2grayVersion === 'integer'
              ? rgb2grayInteger(image)
              : rgb2gray(image)
          const [expected] = downsample(
            [gray, gray],
            legacyOptions({ ...options, ssim: 'weber' })
          )
          const actual = preparePixels(image, options)
          assert.deepStrictEqual(
            { ...actual, data: Array.from(actual.data) },
            expected
          )
        }
      }
    }
  }
})
it('packed integer grayscale matches the scalar formula for all 16,777,216 RGB colors', () => {
  const data = new Uint8Array(256 * 256 * 4)
  for (let red = 0; red < 256; red++) {
    for (let green = 0; green < 256; green++) {
      for (let blue = 0; blue < 256; blue++) {
        const i = (green * 256 + blue) * 4
        data[i] = red
        data[i + 1] = green
        data[i + 2] = blue
        data[i + 3] = (red + green + blue) & 255
      }
    }
    const actual = preparePixels(
      { width: 256, height: 256, data },
      { ...defaults, downsample: false }
    )
    for (let green = 0; green < 256; green++) {
      for (let blue = 0; blue < 256; blue++) {
        assert.equal(
          actual.data[green * 256 + blue],
          (77 * red + 150 * green + 29 * blue + 128) >> 8
        )
      }
    }
  }
})
it('accepts unaligned byte views and chooses the correct representation for every algorithm', () => {
  for (const offset of [0, 1, 2, 3]) {
    const data = new Uint8Array(
      new ArrayBuffer(3 * 3 * 4 + 3),
      offset,
      3 * 3 * 4
    )
    for (let i = 0; i < data.length; i++) data[i] = (i * 31 + 13) % 256
    for (const maxSize of [2, 256]) {
      for (const ssim of ['weber', 'gaussian'] as const) {
        const options = { ...defaults, maxSize, ssim }
        const gray = rgb2grayInteger({
          width: 3,
          height: 3,
          data: new Uint8ClampedArray(data),
        })
        const [expected] = downsample(
          [gray, gray],
          legacyOptions({ ...options, ssim: 'weber' })
        )
        const actual = preparePixels({ width: 3, height: 3, data }, options)
        assert.deepEqual(
          Array.from(actual.data),
          ssim === 'weber'
            ? expected.data.map((v) => (v + 0.5) | 0)
            : expected.data
        )
      }
    }
  }
})
it('matches independent symmetric box edges on a 3x3 grayscale ramp', () => {
  const data = Uint8Array.from({ length: 36 }, (_, i) =>
    i % 4 === 3 ? 255 : Math.floor(i / 4) + 1
  )
  const result = preparePixels(
    { width: 3, height: 3, data },
    { ...defaults, ssim: 'gaussian', maxSize: 2 }
  )
  assert.deepEqual(Array.from(result.data), [1, 2.5, 5.5, 7])
})
