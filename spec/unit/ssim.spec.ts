import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { mean2d } from '../helpers/statistics.ts'
import { originalSsim } from '../../dist/originalSsim.js'
import { bezkrovnySsim } from '../../dist/bezkrovnySsim.js'
import { roundTo } from '../helpers/round.ts'
import { ssim as fastSsim } from '../../dist/ssim.js'
import type { Options } from '../../dist/types.js'
import { samples, sampleCsv } from '../helpers/matrices.ts'

;[
  { ssim: fastSsim, name: 'fast' },
  { ssim: originalSsim, name: 'original' },
  { ssim: bezkrovnySsim, name: 'bezkrovny' },
].forEach(({ ssim, name }) =>
  describe(name, () => {
    let k0Options: Options

    beforeEach(() => {
      k0Options = { ...defaults, k1: 0, k2: 0 }
    })

    test('should return 1 for equal data', () => {
      const A = samples['24x18'].gray
      const ssimMap = ssim(A, A, defaults)

      assert.strictEqual(
        ssimMap.data.every((datum: number) => datum === 1),
        true
      )
    })

    test('should return 1 when k1 and k2 are 0', () => {
      const A = samples['24x18'].gray
      const ssimMap = ssim(A, A, k0Options)

      assert.strictEqual(
        ssimMap.data.every((datum: number) => datum === 1),
        true
      )
    })
  })
)

;[
  { ssim: fastSsim, name: 'fast' },
  { ssim: originalSsim, name: 'original' },
].forEach(({ ssim, name }) =>
  describe(name, () => {
    let k0Options: Options

    beforeEach(() => {
      k0Options = { ...defaults, k1: 0, k2: 0 }
    })

    test('should return same results than original script', () => {
      const A = samples['24x18'].gray
      const B = samples['24x18-degraded'].gray
      const ssimMap = ssim(A, B, defaults)

      assert.strictEqual(roundTo(mean2d(ssimMap), 5), 0.46275)
    })

    test('should return same results than original when k1 and k2 are 0', () => {
      const A = samples['24x18'].gray
      const B = samples['24x18-degraded'].gray
      const ssimMap = ssim(A, B, k0Options)

      assert.strictEqual(roundTo(mean2d(ssimMap), 5), 0.45166)
    })

    test('UQI should match script results', () => {
      const uqiMap = ssim(sampleCsv.lena, sampleCsv.lena02876, k0Options)
      const uqiOut = roundTo(mean2d(uqiMap), 5)

      assert.strictEqual(uqiOut, 0.2392)
    })
  })
)
