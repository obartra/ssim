import { legacyOptions } from '../helpers/legacyOptions.ts'
import { assertMapsClose } from '../helpers/statistics.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssimWithMap as ssim } from '../helpers/ssimWithMap.ts'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { weberSsim } from '../../dist/weberSsim.js'
import { weberSsim as legacyWeberSsim } from 'ssim-legacy/dist/weberSsim.js'

function constant(width: number, height: number, value: number) {
  return { width, height, data: new Uint8Array(width * height * 4).fill(value) }
}

;[181, 182, 256].forEach((windowSize, index) =>
  it(`matches the closed-form constant-image SSIM with a value-pixel window [${index}]`, () => {
    const a = constant(windowSize + 1, windowSize, 255)
    const b = constant(windowSize + 1, windowSize, 128)
    const c1 = (0.01 * 255) ** 2
    // With zero variance/covariance, SSIM reduces to its luminance term.
    const expected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
    const result = ssim(a, b, { ssim: 'weber', windowSize, downsample: false })
    assert.strictEqual(result.ssim_map.width, 2)
    assert.strictEqual(result.ssim_map.height, 1)
    assert.strictEqual(result.ssim_map.data.length, 2)
    result.ssim_map.data.forEach((value) =>
      assert(Math.abs(value - expected) < 0.5 * 10 ** -12)
    )
    assert(Math.abs(result.mssim - expected) < 0.5 * 10 ** -12)
    assert.strictEqual(
      ssim(a, a, { ssim: 'weber', windowSize, downsample: false }).mssim,
      1
    )
  })
)
it('matches population variance and covariance for a large balanced checkerboard', () => {
  const width = 182
  const height = 184
  const a = {
    width,
    height,
    data: Uint8Array.from({ length: width * height }, (_, i) =>
      i % 2 ? 255 : 0
    ),
  }
  const b = { ...a, data: Uint8Array.from(a.data, (v) => 255 - v) }
  const variance = 255 ** 2 / 4
  const c1 = (defaults.k1 * 255) ** 2
  const c2 = (defaults.k2 * 255) ** 2
  const mean = 255 / 2
  const expected =
    ((2 * mean * mean + c1) * (-2 * variance + c2)) /
    (mean * mean + mean * mean + c1) /
    (2 * variance + c2)
  const result = weberSsim(a, b, { ...defaults, windowSize: 182 })
  for (const value of result.data) assert(Math.abs(value - expected) < 1e-12)
  assert(Math.abs(result.mssim - expected) < 1e-12)
})
it('preserves the default-window scores and full maps on a large image', () => {
  const width = 384
  const height = 256
  const a = {
    width,
    height,
    data: Uint8Array.from(
      { length: width * height },
      (_, i) => (i * 31 + Math.floor(i / width) * 7) % 256
    ),
  }
  const b = { ...a, data: Uint8Array.from(a.data, (v) => (v + 11) % 256) }
  const actual = weberSsim(a, b, defaults)
  const expected = legacyWeberSsim(a, b, legacyOptions(defaults))
  assertMapsClose(actual, expected)
  assert(Math.abs(actual.mssim - expected.mssim) < 1e-12)
})
