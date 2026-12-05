/** Check decoded inputs against the SSIM authors' published LIVE/IVC scores.
 * Optional private competitors are measured for accuracy, never treated as goldens. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { createRequire } from 'node:module'
import { ssim, getOptions } from '../dist/index.mjs'
import {
  ssim as initialSsim,
  getOptions as initialOptions,
} from 'ssim-v5-initial'
const require = createRequire(import.meta.url)
const { loadImage, createCanvas } = require('canvas')
const { values } = parseArgs({
  options: {
    output: { type: 'string' },
    limit: { type: 'string' },
    competitors: { type: 'boolean' },
  },
})
const root = new URL('../', import.meta.url)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const bytes = await readFile(
  new URL('spec/samples/reference/author-scores.json', root)
)
const fixture = JSON.parse(bytes)
for (const [path, expected] of Object.entries(fixture.sourceFiles))
  assert.equal(hash(await readFile(new URL(path, root))), expected, path)
const bundleHash = hash(await readFile(new URL('dist/index.mjs', root)))
const snapshotPaths = [
  'scripts/validate-reference.mjs',
  'spec/samples/reference/author-scores.json',
]
if (values.competitors)
  snapshotPaths.push(
    'benchmarks/competitors/adapters.mjs',
    'benchmarks/competitors/package-lock.json'
  )
const sourceSnapshot = async () =>
  Object.fromEntries(
    await Promise.all(
      snapshotPaths.map(async (path) => [
        path,
        hash(await readFile(new URL(path, root))),
      ])
    )
  )
const sourceHashes = await sourceSnapshot()
const profiles = [
  {
    id: 'gaussian',
    options: getOptions({ ssim: 'gaussian' }),
    score: (a, b) => ssim(a, b, { ssim: 'gaussian' }).mssim,
  },
  ...['fast', 'original', 'weber', 'bezkrovny'].map((id) => ({
    id: id + '-legacy',
    implementation:
      id === 'weber' ? 'current' : 'ssim.js@5.0.0 historical fixture',
    options: (id === 'weber' ? getOptions : initialOptions)({
      ssim: id,
      rgb2grayVersion: 'original',
    }),
    score: (a, b) =>
      (id === 'weber' ? ssim : initialSsim)(a, b, {
        ssim: id,
        rgb2grayVersion: 'original',
      }).mssim,
  })),
]
if (values.competitors) {
  const { adapters } = await import('../benchmarks/competitors/adapters.mjs')
  for (const id of [
    'blaze-gaussian',
    'native-gaussian',
    'ssim-grey',
    'fourbit',
    'image-ssim',
    'blaze-sparse',
  ]) {
    const adapter = adapters.find((a) => a.id === id)
    assert(adapter && !adapter.unavailable, `${id} unavailable`)
    profiles.push({
      id,
      options: {
        metric: adapter.metric,
        sampling: adapter.sampling,
        output: adapter.output,
      },
      score: (a, b) => adapter.prepare(a, b)(),
    })
  }
}
const inputHashes = {},
  decodedHashes = {}
async function load(path) {
  const encoded = await readFile(new URL('spec/samples/' + path, root))
  inputHashes[path] = hash(encoded)
  const image = await loadImage(encoded),
    canvas = createCanvas(image.width, image.height),
    ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, image.width, image.height).data
  decodedHashes[path] = hash(data)
  return {
    width: image.width,
    height: image.height,
    data: new Uint8Array(data.buffer, data.byteOffset, data.length),
  }
}
let lastPath, lastImage
const results = []
const limit =
  values.limit === undefined ? fixture.pairs.length : Number(values.limit)
assert(
  Number.isSafeInteger(limit) && limit > 0,
  'limit must be a positive safe integer'
)
for (const row of fixture.pairs.slice(0, limit)) {
  if (lastPath !== row.reference) {
    lastPath = row.reference
    lastImage = await load(lastPath)
  }
  const b = await load(row.file),
    scores = {}
  for (const profile of profiles) {
    scores[profile.id] = profile.score(lastImage, b)
    assert(Number.isFinite(scores[profile.id]), profile.id)
  }
  const error = Math.abs(scores.gaussian - row.score)
  assert(error < 1e-10, `${row.file}: author score mismatch ${error}`)
  results.push({ ...row, scores })
  if (results.length % 100 === 0)
    console.error(
      `${results.length}/${Math.min(limit, fixture.pairs.length)} author pairs`
    )
}
const groups = {}
for (const [name, predicate] of [
  ['all', () => true],
  ['LIVE', (r) => r.corpus.startsWith('LIVE/')],
  ['IVC', (r) => r.corpus === 'IVC'],
]) {
  const selected = results.filter(predicate)
  if (!selected.length) continue
  groups[name] = Object.fromEntries(
    profiles.map((p) => {
      const errors = selected.map((r) => Math.abs(r.scores[p.id] - r.score))
      return [
        p.id,
        {
          pairs: selected.length,
          meanAbsoluteError: errors.reduce((a, b) => a + b, 0) / errors.length,
          maxAbsoluteError: Math.max(...errors),
        },
      ]
    })
  )
}
assert.equal(
  hash(await readFile(new URL('dist/index.mjs', root))),
  bundleHash,
  'bundle changed during validation'
)
assert.deepEqual(
  await sourceSnapshot(),
  sourceHashes,
  'Reference harness or inputs changed during validation'
)
const report = {
  date: new Date().toISOString(),
  node: process.version,
  bundleSha256: bundleHash,
  fixtureSha256: hash(bytes),
  harnessSha256: sourceHashes['scripts/validate-reference.mjs'],
  sourceHashes,
  profileImplementations: Object.fromEntries(
    profiles.map((p) => [p.id, p.implementation || 'current'])
  ),
  profileSettings: Object.fromEntries(profiles.map((p) => [p.id, p.options])),
  competitorLockSha256: values.competitors
    ? hash(
        await readFile(
          new URL('benchmarks/competitors/package-lock.json', root)
        )
      )
    : undefined,
  sourceFiles: fixture.sourceFiles,
  protocol: {
    profile: getOptions({ ssim: 'gaussian' }),
    authorTolerance: 1e-10,
    decoder: 'canvas@3.2.3; unchanged local encoded files',
    competitors: !!values.competitors,
    note: 'Competitor public/default pipelines differ in grayscale, scaling, sampling or pooling; deviations measure reference fidelity, not proof of implementation bugs. Human-opinion analysis is separate.',
  },
  profiles: profiles.map((p) => p.id),
  groups,
  inputHashes,
  decodedHashes,
  results,
}
if (values.output)
  await writeFile(values.output, JSON.stringify(report, null, 2) + '\n')
console.log(
  JSON.stringify(
    { pairs: results.length, bundleSha256: bundleHash, groups },
    null,
    2
  )
)
