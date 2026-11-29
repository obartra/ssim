import { it } from 'node:test'
import assert from 'node:assert/strict'
import { downsample } from '../../dist/downsample.js'
import { defaults } from '../../dist/defaults.js'
import { downsample as reference } from 'ssim-legacy/dist/downsample.js'

it('matches every reference value for odd/even strides, rectangular edges, and fractional matrices', () => {
  for (const [width, height] of [
    [2, 2],
    [3, 5],
    [8, 7],
    [17, 19],
    [32, 24],
  ]) {
    for (const maxSize of [1, 2, 3, 5, 256]) {
      for (const fractional of [false, true]) {
        const a = {
          width,
          height,
          data: Array.from(
            { length: width * height },
            (_, i) => ((i * 31) % 256) + (fractional ? (i % 7) / 10 : 0)
          ),
        }
        const b = { ...a, data: a.data.map((v) => v + 1) }
        const options = {
          ...defaults,
          maxSize,
          downsample: 'original' as const,
        }
        const expected = reference([a, b], options)
        const actual = downsample([a, b], options)
        assert.deepStrictEqual(actual, expected)
      }
    }
  }
})
it('matches the independent symmetric-edge result for a 2x2 box', () => {
  const image = { width: 3, height: 3, data: [1, 2, 3, 4, 5, 6, 7, 8, 9] }
  const [result] = downsample([image, image], { ...defaults, maxSize: 2 })
  assert.deepStrictEqual(result, {
    width: 2,
    height: 2,
    data: [1, 2.5, 5.5, 7],
  })
})
