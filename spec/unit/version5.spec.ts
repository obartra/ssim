import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssim } from '../../dist/index.js'
import { ssim as initial } from 'ssim-v5-initial'

it('retains the exact 5.0.0 Gaussian and Weber scores and every map value', () => {
  const a = {
    width: 65,
    height: 57,
    data: Uint8Array.from(
      { length: 65 * 57 * 4 },
      (_, i) => (i * 37 + Math.floor(i / 11)) % 256
    ),
  }
  const b = {
    ...a,
    data: Uint8Array.from(a.data, (v, i) =>
      i % 4 === 3 ? 255 : (v + (i % 17)) % 256
    ),
  }
  for (const algorithm of ['gaussian', 'weber'] as const)
    for (const windowSize of [1, 2, 11])
      for (const rgb2grayVersion of ['matlab', 'integer', 'original'] as const)
        for (const downsample of [false, 'wang', 'original'] as const)
          for (const map of [false, true]) {
            const options = {
              ssim: algorithm,
              windowSize,
              rgb2grayVersion,
              downsample,
              map,
              maxSize: 24,
            }
            const actual = ssim(a, b, options),
              expected = initial(a, b, options)
            assert.equal(actual.mssim, expected.mssim, JSON.stringify(options))
            assert.deepEqual(
              actual.ssim_map,
              expected.ssim_map,
              JSON.stringify(options)
            )
          }
})
