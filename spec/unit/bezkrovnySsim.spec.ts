import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import type { Options } from '../../dist/types.js'
import { mean2d } from '../helpers/statistics.ts'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { bezkrovnySsim as ssim } from '../../dist/bezkrovnySsim.js'
import { roundTo } from '../helpers/round.ts'
import { samples, sampleCsv } from '../helpers/matrices.ts'

describe('bezkrovnySsim', () => {
  let options: Options
  let k0Options: Options

  beforeEach(() => {
    options = { ...defaults }
    k0Options = { ...defaults, k1: 0, k2: 0 }
  })
  test("should return same results than Bezkrovny's implementation", () => {
    const A = samples['24x18'].gray
    const B = samples['24x18-degraded'].gray
    const ssimMap = ssim(A, B, options)

    assert.strictEqual(roundTo(mean2d(ssimMap), 5), 0.86598)
  })

  test("should return same results than than Bezkrovny's implementation when k1 / k2 are 0", () => {
    const A = samples['24x18'].gray
    const B = samples['24x18-degraded'].gray
    const ssimMap = ssim(A, B, k0Options)

    assert.strictEqual(roundTo(mean2d(ssimMap), 5), 0.86284)
  })

  test("UQI should match Bezkrovny's implementation results", () => {
    const uqiMap = ssim(sampleCsv.lena, sampleCsv.lena02876, k0Options)
    assert.strictEqual(roundTo(mean2d(uqiMap), 5), 0.35528)
  })

  test('should calculate width and height properly according to window size', () => {
    const primeWindowSize = 13
    assert(sampleCsv.lena.width % primeWindowSize > 0)
    assert(sampleCsv.lena.height % primeWindowSize > 0)
    const properWidth = Math.ceil(sampleCsv.lena.width / primeWindowSize)
    const properHeight = Math.ceil(sampleCsv.lena.height / primeWindowSize)
    const uqiMap = ssim(sampleCsv.lena, sampleCsv.lena02876, {
      ...k0Options,
      windowSize: primeWindowSize,
    })
    assert.strictEqual(uqiMap.data.length, properWidth * properHeight)
  })
})
