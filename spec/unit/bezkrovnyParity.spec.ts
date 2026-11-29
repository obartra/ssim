import { legacyOptions } from '../helpers/legacyOptions.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { bezkrovnySsim } from '../../dist/bezkrovnySsim.js'
import { bezkrovnySsim as legacy } from 'ssim-legacy/dist/bezkrovnySsim.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'

it('preserves every Bezkrovny map value across fractional inputs and partial windows', () => {
  for (const [width, height] of [
    [1, 1],
    [2, 17],
    [17, 2],
    [13, 19],
    [32, 24],
    [129, 127],
  ]) {
    const a = {
      width,
      height,
      data: Array.from(
        { length: width * height },
        (_, i) => ((i * 31 + Math.floor(i / 17)) % 256) + (i % 7) / 8
      ),
    }
    const b = {
      ...a,
      data: a.data.map((value, i) => (value + 11 + (i % 5)) % 256),
    }
    for (const windowSize of [1, 2, 3, 11, 13, 256]) {
      for (const [k1, k2] of [
        [0.01, 0.03],
        [0, 0],
        [0.2, 0.4],
      ]) {
        const options = { ...defaults, windowSize, k1, k2 }
        assert.deepEqual(
          bezkrovnySsim(a, b, options),
          legacy(a, b, legacyOptions(options)),
          `${width}x${height} window ${windowSize}`
        )
      }
    }
  }
})
