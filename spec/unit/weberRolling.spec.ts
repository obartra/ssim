import { it } from 'node:test'
import assert from 'node:assert/strict'
import { weberSsim } from '../../dist/weberSsim.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'

it('matches direct window moments across rolling rows, columns, rounding, and wide windows', () => {
  for (const [width, height, windows] of [
    [1, 1, [1]],
    [17, 19, [1, 2, 3, 11, 17]],
    [19, 17, [1, 4, 16, 17]],
    [184, 183, [181, 182, 183]],
  ] as const) {
    const a = {
      width,
      height,
      data: Array.from(
        { length: width * height },
        (_, i) => ((i * 37 + Math.floor(i / width) * 17) % 256) + (i % 3) / 4
      ),
    }
    const b = { ...a, data: a.data.map((v, i) => (255 - v + (i % 5)) % 256) }
    for (const windowSize of windows) {
      const expected: number[] = []
      const size = windowSize ** 2
      const c1 = (defaults.k1 * 255) ** 2
      const c2 = (defaults.k2 * 255) ** 2
      let mean = 0
      for (let y = 0; y <= height - windowSize; y++) {
        for (let x = 0; x <= width - windowSize; x++) {
          let sx = 0,
            sy = 0,
            xx = 0,
            yy = 0,
            xy = 0
          for (let row = y; row < y + windowSize; row++) {
            for (let column = x; column < x + windowSize; column++) {
              const p = Math.floor(a.data[row * width + column] + 0.5)
              const q = Math.floor(b.data[row * width + column] + 0.5)
              sx += p
              sy += q
              xx += p * p
              yy += q * q
              xy += p * q
            }
          }
          const mx = sx / size,
            my = sy / size
          const vx = Math.trunc(1024 * (xx / size - mx * mx)) / 1024
          const vy = Math.trunc(1024 * (yy / size - my * my)) / 1024
          const cov = Math.trunc(1024 * (xy / size - mx * my)) / 1024
          const score =
            ((2 * mx * my + c1) * (2 * cov + c2)) /
            ((mx * mx + my * my + c1) * (vx + vy + c2))
          expected.push(score)
          mean =
            expected.length === 1
              ? score
              : mean + (score - mean) / expected.length
        }
      }
      const actual = weberSsim(a, b, { ...defaults, windowSize })
      assert(Math.abs(actual.mssim - mean) < 1e-12)
      assert.deepEqual(
        actual,
        {
          width: width - windowSize + 1,
          height: height - windowSize + 1,
          data: expected,
          mssim: actual.mssim,
        },
        `${width}x${height}, window ${windowSize}`
      )
    }
  }
})
