import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssim } from '../../dist/index.js'
import { defaults } from '../../dist/defaults.js'
import {
  partialSumMatrix1,
  partialSumMatrix2,
  windowVariance,
  windowSums,
  windowCovariance,
  weberSsim,
} from '../../dist/weberSsim.js'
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
    const result = ssim(a, b, { windowSize, downsample: false })
    assert.strictEqual(result.ssim_map.width, 2)
    assert.strictEqual(result.ssim_map.height, 1)
    assert.strictEqual(result.ssim_map.data.length, 2)
    result.ssim_map.data.forEach((value) =>
      assert(Math.abs(value - expected) < 0.5 * 10 ** -12)
    )
    assert(Math.abs(result.mssim - expected) < 0.5 * 10 ** -12)
    assert.strictEqual(ssim(a, a, { windowSize, downsample: false }).mssim, 1)
  })
)
it('retains exact squared sums and cross-products beyond signed 32-bit range', () => {
  const matrix = {
    width: 256,
    height: 256,
    data: new Uint8Array(256 * 256).fill(255),
  }
  const expected = 256 * 256 * 255 * 255
  assert(expected > 2 ** 31)
  assert.strictEqual(
    partialSumMatrix1(matrix, (value) => value * value).data[0],
    expected
  )
  assert.strictEqual(
    partialSumMatrix2(matrix, matrix, (a, b) => a * b).data[0],
    expected
  )
  const sums = windowSums(matrix, 256)
  assert.strictEqual(windowVariance(matrix, sums, 256).data[0], 0)
  assert.strictEqual(
    windowCovariance(matrix, matrix, sums, sums, 256).data[0],
    0
  )
})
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
  const sumsA = windowSums(a, 182)
  const sumsB = windowSums(b, 182)
  const expectedVariance = 255 ** 2 / 4
  for (const value of windowVariance(a, sumsA, 182).data)
    assert.strictEqual(value / 1024, expectedVariance)
  for (const value of windowCovariance(a, b, sumsA, sumsB, 182).data)
    assert.strictEqual(value / 1024, -expectedVariance)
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
  assert.deepStrictEqual(
    weberSsim(a, b, defaults),
    legacyWeberSsim(a, b, defaults)
  )
})
