import { it } from 'node:test'
import assert from 'node:assert/strict'
import { profiles } from '../../benchmarks/precision/shared.mjs'
import { ssim } from '../../dist/index.mjs'

const image = (offset) => ({
  width: 32,
  height: 34,
  data: Uint8Array.from({ length: 32 * 34 * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : (i * 37 + offset) % 256
  ),
})
for (const profile of (await profiles()).filter(
  (p) =>
    p.id === 'workspace' ||
    p.id === 'typed-map' ||
    p.id.includes('cached') ||
    p.id === 'wasm-simd64' ||
    p.id === 'wasm-indexed64' ||
    p.id === 'wasm-typed64'
)) {
  it(`${profile.id} owns returned maps and recomputes changed comparisons`, async () => {
    const a = image(0),
      original = { ...a, data: new Uint8Array(a.data) },
      b = image(11),
      run = await profile.make(a)
    const first = run(a, b),
      saved = Array.from(first.ssim_map.data || [])
    assert.equal(run(a, image(29)).mssim, ssim(a, image(29)).mssim)
    if (first.ssim_map.data)
      assert.deepEqual(Array.from(first.ssim_map.data), saved)
    if (profile.id.includes('cached')) {
      a.data.fill(0)
      assert.equal(
        run(a, b).mssim,
        ssim(original, b).mssim,
        'Reference snapshot must be independent of caller mutations'
      )
    }
  })
}
