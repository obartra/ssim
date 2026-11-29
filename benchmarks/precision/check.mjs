import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { fixtures } from '../competitors/fixtures.mjs'
import { jsProfiles } from './profiles.mjs'
import { gray, exactGray } from './prepare.mjs'
import { createWasm } from './wasm.mjs'
import { ssim } from '../../dist/index.mjs'
let mismatches = 0
for (let r = 0; r < 256; r++)
  for (let g = 0; g < 256; g++)
    for (let b = 0; b < 256; b++)
      if (gray(r, g, b) !== exactGray(r, g, b)) mismatches++
assert.equal(mismatches, 0, 'LUT/+0.5 grayscale differs on byte RGB')
const cases = await fixtures(),
  results = []
for (const profile of jsProfiles()) {
  let maxMean = 0,
    maxMap = 0
  const run = profile.make()
  for (const pair of cases) {
    const expected = ssim(pair.a, pair.b),
      actual = run(pair.a, pair.b)
    maxMean = Math.max(maxMean, Math.abs(actual.mssim - expected.mssim))
    if (actual.ssim_map?.data)
      for (let i = 0; i < expected.ssim_map.data.length; i++)
        maxMap = Math.max(
          maxMap,
          Math.abs(actual.ssim_map.data[i] - expected.ssim_map.data[i])
        )
  }
  results.push({ id: profile.id, maxMean, maxMap })
  if (!profile.id.startsWith('mixed') && profile.id !== 'truncated9')
    assert.equal(maxMap, 0, profile.id)
}
for (const id of ['scalar64', 'simd64', 'simd32']) {
  const wasm = await createWasm(
    await readFile(new URL(`./generated/${id}.wasm`, import.meta.url)),
    { precision: id === 'simd32' ? 32 : 64 }
  )
  let maxMean = 0,
    maxMap = 0
  for (const pair of cases) {
    const expected = ssim(pair.a, pair.b),
      actual = wasm.run(pair.a, pair.b)
    maxMean = Math.max(maxMean, Math.abs(actual.mssim - expected.mssim))
    for (let i = 0; i < expected.ssim_map.data.length; i++)
      maxMap = Math.max(
        maxMap,
        Math.abs(actual.ssim_map.data[i] - expected.ssim_map.data[i])
      )
  }
  results.push({ id, maxMean, maxMap })
  if (id !== 'simd32') assert(maxMap < 1e-12, id)
}
await writeFile(
  new URL('./generated/check.json', import.meta.url),
  JSON.stringify(
    { exhaustiveRgb: { values: 256 ** 3, mismatches }, results },
    null,
    2
  ) + '\n'
)
console.log(results)
