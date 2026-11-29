import { legacyOptions } from '../helpers/legacyOptions.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssim } from '../../dist/ssim.js'
import { originalSsim } from '../../dist/originalSsim.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'
import { ssim as oldFast } from 'ssim-legacy/dist/ssim.js'
import { originalSsim as oldOriginal } from 'ssim-legacy/dist/originalSsim.js'

it('preserves every Gaussian map value for odd/even windows, fractions, and UQI', () => {
  for (const windowSize of [1, 2, 3, 6, 11, 16]) {
    for (const fractional of [false, true]) {
      for (const [k1, k2] of [
        [0.01, 0.03],
        [0, 0],
        [0, 0.03],
        [0.01, 0],
        [Number.MIN_VALUE, 0.03],
        [0.01, Number.MIN_VALUE],
      ]) {
        for (const constant of [false, true]) {
          const a = {
            width: 19,
            height: 21,
            data: Array.from({ length: 19 * 21 }, (_, i) =>
              constant ? 0 : ((i * 37) % 256) + (fractional ? (i % 13) / 17 : 0)
            ),
          }
          const b = {
            ...a,
            data: a.data.map((v, i) => (constant ? 0 : v + (i % 7))),
          }
          const options = { ...defaults, windowSize, k1, k2 }
          for (const [actual, reference] of [
            [ssim, oldFast],
            [originalSsim, oldOriginal],
          ]) {
            assert.deepStrictEqual(
              actual(a, b, legacyOptions(options)),
              reference(a, b, legacyOptions(options)),
              JSON.stringify({ windowSize, fractional, k1, k2, constant })
            )
          }
        }
      }
    }
  }
})
