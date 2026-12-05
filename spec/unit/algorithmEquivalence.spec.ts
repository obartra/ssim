import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssimWithMap as ssim } from '../helpers/ssimWithMap.ts'

it('both algorithms reduce to the independent luminance formula for one-pixel windows', () => {
  const width = 17,
    height = 13
  const a = {
    width,
    height,
    data: Uint8Array.from(
      { length: width * height * 4 },
      (_, i) => (i * 37 + 11) % 256
    ),
  }
  const b = {
    ...a,
    data: Uint8Array.from(a.data, (value) => (value + 31) % 256),
  }
  const c1 = (0.01 * 255) ** 2
  for (const rgb2grayVersion of ['integer', 'original'] as const) {
    const gray = (data: Uint8Array, i: number) =>
      rgb2grayVersion === 'integer'
        ? (77 * data[i] + 150 * data[i + 1] + 29 * data[i + 2] + 128) >> 8
        : Math.floor(
            0.29894 * data[i] +
              0.58704 * data[i + 1] +
              0.11402 * data[i + 2] +
              0.5
          )
    const expected = Array.from({ length: width * height }, (_, p) => {
      const x = gray(a.data, p * 4),
        y = gray(b.data, p * 4)
      return (2 * x * y + c1) / (x * x + y * y + c1)
    })
    const mean =
      expected.reduce((sum, value) => sum + value, 0) / expected.length
    for (const algorithm of ['weber', 'gaussian'] as const) {
      const result = ssim(a, b, {
        ssim: algorithm,
        windowSize: 1,
        downsample: false,
        rgb2grayVersion,
      })
      assert.equal(result.ssim_map.width, width)
      assert.equal(result.ssim_map.height, height)
      result.ssim_map.data.forEach((value, p) =>
        assert(Math.abs(value - expected[p]) < 1e-12)
      )
      assert(Math.abs(result.mssim - mean) < 1e-12)
    }
  }
})
