/** Compare current score APIs and exact prototypes with explicit image reuse modes. */
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { cpus, platform, arch } from 'node:os'
import { createHash } from 'node:crypto'
import { ssim } from '../../dist/index.mjs'
import { catalog } from './catalog.mjs'
import { fixtures } from '../competitors/fixtures.mjs'
const require = createRequire(
  new URL('../competitors/package.json', import.meta.url)
)
const ids = [
  'js-current',
  'js-cached',
  'wasm-score64',
  'wasm-cached-score64',
  'rust-gaussian',
]
const modes = [
  'changing-pairs',
  'fixed-reference',
  'same-pair-control',
  'rotating-buffer-control',
]
const median = (values) => {
  const a = [...values].sort((a, b) => a - b)
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const { values } = parseArgs({
  options: {
    worker: { type: 'string' },
    round: { type: 'string' },
    quick: { type: 'boolean' },
  },
})
const rounds = values.quick ? 1 : 3,
  warmups = values.quick ? 3 : 8,
  sampleCount = values.quick ? 5 : 12
const root = new URL('../../', import.meta.url)
async function snapshot() {
  const paths = [
    'dist/index.mjs',
    'dist/referenceSsim.js',
    'dist/pixels.js',
    'dist/options.js',
    'dist/defaults.js',
    'benchmarks/competitors/fixtures.mjs',
    'benchmarks/competitors/package-lock.json',
    ...[
      'rust-changing.mjs',
      'catalog.mjs',
      'profiles.mjs',
      'cache.mjs',
      'prepare.mjs',
      'wasm.mjs',
      'generated/kernels.mjs',
      'generated/cached.mjs',
      'generated/simd64.wasm',
      'generated/cached64.wasm',
    ].map((p) => 'benchmarks/precision/' + p),
    ...[
      '@blazediff/ssim-native/package.json',
      '@blazediff/ssim-native/dist/index.js',
      '@blazediff/ssim-native-linux-x64/blazediff_ssim.node',
    ].map((p) => 'benchmarks/competitors/node_modules/' + p),
  ]
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [
        path,
        hash(await readFile(new URL(path, root))),
      ])
    )
  )
}
function variant(image, seed) {
  const data = new Uint8Array(image.data)
  const shifts = [
    ((seed * 13) % 17) - 8,
    ((seed * 7) % 17) - 8,
    ((seed * 11) % 17) - 8,
  ]
  for (let i = 0; i < data.length; i += 4)
    for (let c = 0; c < 3; c++)
      data[i + c] = Math.max(0, Math.min(255, data[i + c] + shifts[c]))
  return { ...image, data }
}
function localVariant(image, seed) {
  const data = new Uint8Array(image.data),
    size = Math.max(2, Math.floor(Math.min(image.width, image.height) / 40)),
    left = (seed * 97) % (image.width - size),
    top = (seed * 53) % (image.height - size)
  for (let y = top; y < top + size; y++)
    for (let x = left; x < left + size; x++)
      for (let c = 0; c < 3; c++) {
        const p = (y * image.width + x) * 4 + c
        data[p] = (data[p] + 17 + seed * 3 + c * 7) % 256
      }
  return { ...image, data }
}
function pairs(fixture, mode) {
  if (mode === 'same-pair-control') return [{ a: fixture.a, b: fixture.b }]
  if (mode === 'rotating-buffer-control')
    return Array.from({ length: 8 }, () => ({
      a: { ...fixture.a, data: new Uint8Array(fixture.a.data) },
      b: { ...fixture.b, data: new Uint8Array(fixture.b.data) },
    }))
  return Array.from({ length: 8 }, (_, i) => ({
    a: mode === 'fixed-reference' ? fixture.a : variant(fixture.a, i + 1),
    b:
      mode === 'fixed-reference'
        ? localVariant(fixture.b, i + 1)
        : variant(fixture.b, i + 1),
  }))
}
async function implementation(id) {
  if (id === 'js-current')
    return { make: () => ({ run: (a, b) => ssim(a, b).mssim }) }
  if (id === 'rust-gaussian') {
    const native = require('@blazediff/ssim-native')
    assert(native.hasNativeBinding())
    return {
      make: () => ({
        run: (a, b) =>
          native.ssim(a.data, b.data, a.width, a.height, {
            windowSize: 11,
            k1: 0.01,
            k2: 0.03,
            bitDepth: 8,
            returnMap: false,
          }).score,
      }),
    }
  }
  const bytes = Object.fromEntries(
    await Promise.all(
      ['scalar64', 'simd64', 'simd32', 'cached64'].map(async (name) => [
        name,
        await readFile(new URL(`./generated/${name}.wasm`, import.meta.url)),
      ])
    )
  )
  const p = catalog(bytes).find(
    (p) => p.id === (id === 'js-cached' ? 'cached-score' : id)
  )
  assert(p)
  return {
    make: async (reference) => {
      const run = await p.make(reference)
      return {
        run: (a, b) => run(a, b).mssim,
        reset: run.reset,
        cached: id === 'js-cached' || id === 'wasm-cached-score64',
      }
    },
  }
}
if (values.worker) {
  const [id, mode] = values.worker.split(':'),
    impl = await implementation(id),
    results = []
  let sink = 0
  for (const fixture of await fixtures()) {
    const pool = pairs(fixture, mode),
      poolHashes = pool.map((p) => hash(Buffer.concat([p.a.data, p.b.data]))),
      referenceHashes = pool.map((p) => hash(p.a.data)),
      expected = pool.map((p) => ssim(p.a, p.b).mssim)
    if (mode === 'changing-pairs')
      assert.equal(
        new Set(referenceHashes).size,
        8,
        'Changing-pair references must differ'
      )
    if (mode === 'fixed-reference')
      assert.equal(new Set(referenceHashes).size, 1)
    assert.equal(
      new Set(poolHashes).size,
      mode === 'rotating-buffer-control' ? 1 : pool.length,
      'Pair diversity/control mismatch'
    )
    const start = performance.now(),
      context = await impl.make(pool[0].a),
      setupMs = performance.now() - start
    const evaluate = (pair) => {
      if (
        context.cached &&
        ['changing-pairs', 'rotating-buffer-control'].includes(mode)
      )
        context.reset(pair.a, pair.b)
      const value = context.run(pair.a, pair.b)
      assert(Number.isFinite(value))
      return value
    }
    const scores = pool.map((pair) => evaluate(pair))
    if (id !== 'rust-gaussian')
      scores.forEach((score, i) =>
        assert.equal(score, expected[i], id + ' exact mean')
      )
    let counter = 0
    const call = () => {
      const pair = pool[(counter++ * 5) % pool.length],
        value = evaluate(pair)
      sink += value
    }
    const first = performance.now()
    call()
    const firstCallMs = performance.now() - first
    for (let i = 0; i < warmups; i++) call()
    global.gc?.()
    const pilot = performance.now()
    call()
    const batch = Math.min(
        32,
        Math.max(1, Math.ceil(8 / Math.max(0.001, performance.now() - pilot)))
      ),
      samples = []
    for (let i = 0; i < sampleCount; i++) {
      const t = performance.now()
      for (let j = 0; j < batch; j++) call()
      samples.push((performance.now() - t) / batch)
    }
    pool.forEach((p, i) =>
      assert.equal(
        hash(Buffer.concat([p.a.data, p.b.data])),
        poolHashes[i],
        'Input mutation'
      )
    )
    results.push({
      fixture: fixture.id,
      width: fixture.a.width,
      height: fixture.a.height,
      pairs: pool.length,
      workingSetBytes: [
        ...new Set(pool.flatMap((p) => [p.a.data, p.b.data])),
      ].reduce((sum, b) => sum + b.byteLength, 0),
      poolHashes,
      referenceHashes,
      expected,
      scores,
      maxMeanDifference: Math.max(
        ...scores.map((s, i) => Math.abs(s - expected[i]))
      ),
      setupMs,
      firstMeasuredCallMs: firstCallMs,
      batch,
      samplesMs: samples,
      medianMs: median(samples),
    })
  }
  assert(Number.isFinite(sink))
  console.log(
    JSON.stringify({ id, mode, round: Number(values.round), results, sink })
  )
} else {
  const source = await snapshot(),
    runs = []
  const jobs = modes.flatMap((mode) => ids.map((id) => ({ id, mode })))
  for (let round = 0; round < rounds; round++)
    for (let index = 0; index < jobs.length; index++) {
      const job = jobs[(index + round) % jobs.length]
      process.stderr.write(
        `Round ${round + 1}/${rounds}: ${job.mode} / ${job.id}\n`
      )
      const args = [
        '--expose-gc',
        fileURLToPath(import.meta.url),
        '--worker',
        `${job.id}:${job.mode}`,
        '--round',
        String(round),
      ]
      if (values.quick) args.push('--quick')
      runs.push(
        JSON.parse(
          execFileSync(process.execPath, args, {
            encoding: 'utf8',
            maxBuffer: 16 * 1024 * 1024,
          })
        )
      )
    }
  const summary = jobs.map((job) => {
    const selected = runs.filter((r) => r.id === job.id && r.mode === job.mode)
    return {
      ...job,
      results: selected[0].results.map((first) => {
        const measurements = selected.map((r) =>
          r.results.find((v) => v.fixture === first.fixture)
        )
        assert(
          measurements.every(
            (r) =>
              JSON.stringify(r.poolHashes) === JSON.stringify(first.poolHashes)
          )
        )
        return {
          fixture: first.fixture,
          width: first.width,
          height: first.height,
          pairs: first.pairs,
          workingSetBytes: first.workingSetBytes,
          medianMs: median(measurements.flatMap((m) => m.samplesMs)),
          roundMediansMs: measurements.map((m) => m.medianMs),
          setupMs: median(measurements.map((m) => m.setupMs)),
          maxMeanDifference: Math.max(
            ...measurements.map((m) => m.maxMeanDifference)
          ),
        }
      }),
    }
  })
  assert.deepEqual(
    await snapshot(),
    source,
    'Sources changed during measurement'
  )
  await mkdir(new URL('./results/', import.meta.url), { recursive: true })
  await writeFile(
    new URL(
      values.quick
        ? './results/rust-changing-quick.json'
        : './results/rust-changing.json',
      import.meta.url
    ),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        source,
        environment: {
          node: process.version,
          platform: platform(),
          arch: arch(),
          cpu: cpus()[0].model,
          logicalCpus: cpus().length,
        },
        rustVersion: '@blazediff/ssim-native@6.2.1',
        protocol: {
          rounds,
          warmups,
          samplesPerRound: sampleCount,
          poolSize: 8,
          targetBatchMs: 8,
          maxBatch: 32,
          scoreOnly: true,
          cacheResetIncludedForChangingPairs: true,
          timing:
            'Complete warm decoded-RGBA score calls, validation/preparation/input copies included. Module load, decoding, pool generation, initialization and one-time fixed-reference setup excluded. No comparison-result memoization.',
          locality:
            'Changing-pair mode applies the same per-pair color variation to both inputs, retaining local-edit/compression differences; eight independently allocated predecoded pairs, not an infinite stream. Fixed-reference mode varies only localized edits in the comparison. Rotating-buffer control copies identical pixels into eight independent buffer pairs. 1080p changing-pair working set is approximately 126 MiB. Same-pair repetition is control only.',
          threading:
            'Public library defaults; wall time, not normalized CPU cost.',
        },
        summary,
        runs,
      },
      null,
      2
    ) + '\n'
  )
  console.log('Saved changing-image / fixed-reference / same-pair comparison')
}
