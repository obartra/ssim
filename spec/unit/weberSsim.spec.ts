import { legacyOptions } from '../helpers/legacyOptions.ts'
import { assertMapsClose } from '../helpers/statistics.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { weberSsim } from '../../dist/weberSsim.js'
import { weberSsim as legacy } from 'ssim-legacy/dist/weberSsim.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { sampleCsv, samples } from '../helpers/matrices.ts'
import { ssimWithMap as ssim } from '../helpers/ssimWithMap.ts'

it('preserves the published small-image and Lena CSV maps with mean tolerance 1e-12', () => {
  for (const [a, b] of [
    [samples['24x18'].gray, samples['24x18-degraded'].gray],
    [sampleCsv.lena, sampleCsv.lena02876],
  ]) {
    const actual = weberSsim(a, b, defaults),
      expected = legacy(a, b, legacyOptions(defaults))
    assertMapsClose(actual, expected)
    assert.equal(actual.width, expected.width)
    assert.equal(actual.height, expected.height)
    assert(Math.abs(actual.mssim - expected.mssim) < 1e-12)
  }
})
it('preserves the undefined zero-constant Weber score for zero-variance images', () => {
  const pixels = {
    width: 11,
    height: 11,
    data: new Uint8ClampedArray(11 * 11 * 4),
  }
  const result = ssim(pixels, pixels, { ssim: 'weber', k1: 0, k2: 0 })
  assert(Number.isNaN(result.mssim))
  assert(result.ssim_map.data.every(Number.isNaN))
})
