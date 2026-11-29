import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssim, getOptions } from '../../dist/index.js'

it('returns the mean score by default and provides a local map only on request', () => {
  const a = {
    width: 17,
    height: 19,
    data: new Uint8Array(17 * 19 * 4).fill(255),
  }
  const score = ssim(a, a),
    full = ssim(a, a, { map: true })
  assert.equal(getOptions().map, false)
  assert.equal(score.mssim, 1)
  assert.equal(Object.hasOwn(score, 'ssim_map'), false)
  assert.equal(typeof score.performance, 'number')
  assert.equal(full.ssim_map.width, 7)
  assert.equal(full.ssim_map.height, 9)
  assert.equal(full.ssim_map.data.length, 63)
})
it('preserves map-mode means exactly for every algorithm, window geometry and zero-constant path', () => {
  const a = {
      width: 25,
      height: 27,
      data: Uint8Array.from({ length: 25 * 27 * 4 }, (_, i) =>
        i % 4 === 3 ? 255 : (i * 37 + Math.floor(i / 7)) % 256
      ),
    },
    b = {
      ...a,
      data: Uint8Array.from(a.data, (v, i) =>
        i % 4 === 3 ? 255 : (v + 11) % 256
      ),
    }
  for (const mode of [
    'gaussian',
    'weber',
    'fast',
    'original',
    'bezkrovny',
  ] as const)
    for (const windowSize of [1, 2, 3, 11])
      for (const downsample of [false, 'wang'] as const)
        for (const [k1, k2] of [
          [0.01, 0.03],
          [0, 0],
          [0, 0.03],
          [0.01, 0],
        ]) {
          const opts = {
            ssim: mode,
            windowSize,
            downsample,
            maxSize: 11,
            k1,
            k2,
          }
          const full = ssim(a, b, { ...opts, map: true }),
            score = ssim(a, b, opts)
          assert(Object.is(score.mssim, full.mssim), JSON.stringify(opts))
          assert.equal(Object.hasOwn(score, 'ssim_map'), false)
        }
})
it('rejects nonboolean map flags', () => {
  const a = { width: 11, height: 11, data: new Uint8Array(484) }
  for (const map of [undefined, null, 0, 'true', {}, []])
    assert.throws(() => ssim(a, a, { map } as any), TypeError)
})
