/** Fixed optional metric probes on existing human ratings; never changes core SSIM. */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { ssim } from '../../dist/index.mjs'
import { decode, hash } from './fixtures.mjs'
const require = createRequire(
  new URL('../competitors/package.json', import.meta.url)
)
const native = require('@blazediff/ssim-native')
assert(native.hasNativeBinding())
const root = new URL('../../', import.meta.url)
const profiles = {
  author: {
    description: 'Current SSIM.js author-reference Gaussian mean',
    options: {},
  },
  'native-ms': {
    description: 'Pinned Rust MS-SSIM public defaults',
    options: { metric: 'ms-ssim' },
  },
  'native-lab': {
    description:
      'Pinned Rust perceptual MS-SSIM, Lab, chroma weight .25, mean pooling',
    options: {
      metric: 'perceptual-ssim',
      perceptual: { color: 'lab', chromaWeight: 0.25, pooling: 'mean' },
    },
  },
  'native-lab-mad': {
    description: 'Same Lab profile with MAD pooling, deviation weight 1',
    options: {
      metric: 'perceptual-ssim',
      perceptual: {
        color: 'lab',
        chromaWeight: 0.25,
        pooling: 'mad',
        deviationWeight: 1,
      },
    },
  },
}
const paths = [
  'benchmarks/applications/quality-variants.mjs',
  'benchmarks/applications/fixtures.mjs',
  'benchmarks/competitors/package-lock.json',
  'dist/index.mjs',
  'spec/samples/reference/author-scores.json',
  'benchmarks/competitors/node_modules/@blazediff/ssim-native/dist/index.js',
  'benchmarks/competitors/node_modules/@blazediff/ssim-native-linux-x64/blazediff_ssim.node',
]
const snapshot = async () =>
  Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [
        path,
        hash(await readFile(new URL(path, root))),
      ])
    )
  )
const source = await snapshot(),
  fixture = JSON.parse(
    await readFile(new URL('spec/samples/reference/author-scores.json', root))
  )
const nativeVersion = JSON.parse(
  await readFile(
    new URL(
      'benchmarks/competitors/node_modules/@blazediff/ssim-native/package.json',
      root
    )
  )
).version
const rows = [],
  encodedHashes = {},
  decodedHashes = {}
async function load(path) {
  const bytes = await readFile(new URL('spec/samples/' + path, root)),
    image = await decode(bytes)
  encodedHashes[path] = hash(bytes)
  decodedHashes[path] = hash(image.data)
  return image
}
let previous, a
for (const row of fixture.pairs.filter((r) => r.distorted)) {
  if (previous !== row.reference) {
    previous = row.reference
    a = await load(row.reference)
  }
  const b = await load(row.file),
    ah = hash(a.data),
    bh = hash(b.data),
    scores = {},
    times = {}
  for (const [id, profile] of Object.entries(profiles)) {
    const start = performance.now()
    const value =
      id === 'author'
        ? ssim(a, b).mssim
        : (id === 'native-ms' ? native.msSsim : native.perceptualSsim)(
            a.data,
            b.data,
            a.width,
            a.height,
            profile.options
          ).score
    times[id] = performance.now() - start
    scores[id] = Number.isFinite(value) ? value : null
  }
  assert.equal(hash(a.data), ah)
  assert.equal(hash(b.data), bh)
  assert(Math.abs(scores.author - row.score) < 1e-10)
  rows.push({ ...row, scores, times })
  if (rows.length % 50 === 0)
    process.stderr.write(`Quality variants: ${rows.length}/964\n`)
}
assert.equal(rows.length, 964)
assert.deepEqual(await snapshot(), source)
await writeFile(
  new URL('./results/quality-variants.json', import.meta.url),
  JSON.stringify(
    {
      date: new Date().toISOString(),
      source,
      nativeVersion,
      profiles,
      protocol:
        'Fixed exploratory settings declared before the run; no fitting, threshold tuning or profile selection from evaluation outcomes. Existing LIVE/IVC distorted records only. New outputs are different metrics, not canonical SSIM or author-fidelity improvements. Nonfinite results are retained as null and must be disclosed. Per-call timings are diagnostics only.',
      encodedHashes,
      decodedHashes,
      rows,
    },
    null,
    2
  ) + '\n'
)
console.log('Recorded all 964 distorted-image quality probes')
