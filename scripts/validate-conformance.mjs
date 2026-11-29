/** Small analytical probes distinguish mean SSIM from alternative pooling APIs. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { createRequire } from 'node:module'
import { adapters } from '../benchmarks/competitors/adapters.mjs'
const { values } = parseArgs({ options: { output: { type: 'string' } } })
const root = new URL('../', import.meta.url)
const privateRequire = createRequire(
  new URL('../benchmarks/competitors/package.json', import.meta.url)
)
const { hitchhikersSSIM } = privateRequire('@blazediff/ssim/hitchhikers-ssim')
const compared = adapters.filter((a) => a.metric === 'SSIM' && !a.unavailable)
compared.push({
  id: 'blaze-sparse-mean-control',
  sampling:
    'same public sparse API with covPooling:false; default non-overlapping stride',
  output: 'score only',
  prepare: (a, b) => () =>
    hitchhikersSSIM(a, b, { hitchhikers: { covPooling: false } }).score,
})
const hash = async (path) =>
  createHash('sha256')
    .update(await readFile(new URL(path, root)))
    .digest('hex')
const sourceSnapshot = async () => ({
  bundleSha256: await hash('dist/index.mjs'),
  adapterSha256: await hash('benchmarks/competitors/adapters.mjs'),
  lockSha256: await hash('benchmarks/competitors/package-lock.json'),
  harnessSha256: await hash('scripts/validate-conformance.mjs'),
})
const source = await sourceSnapshot()
const width = 64,
  height = 64
const constant = (value) => ({
  width,
  height,
  data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : value
  ),
})
const checkerboard = (reversed) => ({
  width,
  height,
  data: Uint8Array.from({ length: width * height * 4 }, (_, i) => {
    if (i % 4 === 3) return 255
    const p = Math.floor(i / 4),
      white = ((p % width) + Math.floor(p / width)) % 2 === 0
    return white !== reversed ? 255 : 0
  }),
})
const c1 = (0.01 * 255) ** 2
const expectedConstant = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1)
const cases = [
  {
    id: 'identity',
    a: checkerboard(false),
    b: checkerboard(false),
    expected: 1,
  },
  {
    id: 'constant-luminance-change',
    a: constant(255),
    b: constant(128),
    expected: expectedConstant,
  },
  {
    id: 'contrast-reversal',
    a: checkerboard(false),
    b: checkerboard(true),
    expected: 'negative for mean-pooled local SSIM',
  },
]
const results = cases.map((test) => ({
  case: test.id,
  expected: test.expected,
  profiles: compared.map((adapter) => {
    const score = adapter.prepare(test.a, test.b)()
    assert(Number.isFinite(score), adapter.id)
    const row = {
      profile: adapter.id,
      score,
      sampling: adapter.sampling,
      output: adapter.output,
    }
    if (typeof test.expected === 'number')
      row.absoluteError = Math.abs(score - test.expected)
    else row.negative = score < 0
    if (adapter.id === 'ssim-author')
      assert(
        typeof test.expected === 'number'
          ? row.absoluteError < 1e-10
          : row.negative,
        'Canonical SSIM failed an analytical invariant'
      )
    return row
  }),
}))
const report = {
  date: new Date().toISOString(),
  source,
  protocol: {
    width,
    height,
    inputs:
      'opaque RGBA; replicated grayscale RGB avoids color/alpha confounds',
    note: 'Analytical invariants for mean SSIM, not timing. Float32 implementations can have rounding differences. Alternative CoV pooling measures dispersion of local scores and is not asserted equivalent to their arithmetic mean.',
  },
  results,
}
assert.deepEqual(
  await sourceSnapshot(),
  source,
  'Conformance harness changed during validation'
)
if (values.output)
  await writeFile(values.output, JSON.stringify(report, null, 2) + '\n')
console.log(
  JSON.stringify(
    results.map((r) => ({
      case: r.case,
      author: r.profiles.find((p) => p.profile === 'ssim-author'),
      covPooling: r.profiles.find((p) => p.profile === 'blaze-sparse'),
      meanControl: r.profiles.find(
        (p) => p.profile === 'blaze-sparse-mean-control'
      ),
    })),
    null,
    2
  )
)
