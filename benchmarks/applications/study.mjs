/** Controlled application probes; labels describe operational policies, not human MOS. */
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { parseArgs } from 'node:util'
import { screenshotPairs, photoPairs, png, hash, clone } from './fixtures.mjs'
import { metricGroups, descriptions } from './metrics.mjs'
import { analyzeTask, analyzeCodec } from './analyze.mjs'
const require = createRequire(import.meta.url)
const root = new URL('../../', import.meta.url)
const { values } = parseArgs({ options: { quick: { type: 'boolean' } } })
const quick = Boolean(values.quick)
async function snapshot() {
  const files = [
    'dist/index.mjs',
    'package-lock.json',
    'benchmarks/competitors/package-lock.json',
    ...[
      'package.json',
      'package-lock.json',
      'fixtures.mjs',
      'regions.mjs',
      'metrics.mjs',
      'analyze.mjs',
      'study.mjs',
      'protocol.json',
    ].map((p) => 'benchmarks/applications/' + p),
    'benchmarks/competitors/node_modules/@blazediff/ssim-native-linux-x64/blazediff_ssim.node',
    'benchmarks/applications/node_modules/@odiff/linux-x64/odiff',
    'benchmarks/applications/node_modules/odiff-bin/server.js',
    'benchmarks/applications/node_modules/resemblejs/resemble.js',
    'benchmarks/applications/node_modules/looks-same/index.js',
  ]
  return Object.fromEntries(
    await Promise.all(
      files.map(async (path) => [
        path,
        hash(await readFile(new URL(path, root))),
      ])
    )
  )
}
const source = await snapshot(),
  protocol = JSON.parse(
    await readFile(new URL('./protocol.json', import.meta.url))
  )
const { groups, stop } = metricGroups(),
  rows = []
const cache = new WeakMap()
function encoded(image) {
  if (!cache.has(image.data)) cache.set(image.data, png(image))
  return cache.get(image.data)
}
try {
  // Real API smoke tests are required: unavailable external tools never become fake scores.
  const first = (await screenshotPairs(true).next()).value
  const context = {
    a: first.a,
    b: clone(first.a),
    encodedA: encoded(first.a),
    encodedB: encoded(first.a),
  }
  for (const group of groups) {
    const result = await group.run(context)
    for (const [id, score] of Object.entries(result))
      if (id !== 'regions') assert(Math.abs(score) < 1e-10, id + ' identity')
  }
  for (const generator of [screenshotPairs(quick), photoPairs(quick)])
    for await (const pair of generator) {
      const { a, b, ...meta } = pair
      const aHash = hash(a.data),
        bHash = hash(b.data)
      const encodedA = encoded(a),
        encodedB = encoded(b),
        scores = {},
        times = {}
      let regions
      const repeats = quick ? 1 : 3
      for (let round = 0; round < repeats; round++)
        for (let index = 0; index < groups.length; index++) {
          const group = groups[(index + round + rows.length) % groups.length]
          const start = performance.now(),
            result = await group.run({ a, b, encodedA, encodedB }),
            elapsed = performance.now() - start
          ;(times[group.id] ??= []).push(elapsed)
          if (result.regions) regions = result.regions
          for (const [id, score] of Object.entries(result)) {
            if (id === 'regions') continue
            assert(Number.isFinite(score), id + ' nonfinite')
            if (id in scores)
              assert.equal(score, scores[id], id + ' nondeterministic')
            else scores[id] = score
          }
        }
      assert.equal(hash(a.data), aHash, 'Reference modified')
      assert.equal(hash(b.data), bHash, 'Comparison modified')
      assert.deepEqual(
        Object.keys(scores).sort(),
        Object.keys(descriptions).sort()
      )
      rows.push({
        ...meta,
        width: a.width,
        height: a.height,
        aHash,
        bHash,
        pngAHash: hash(encodedA),
        pngBHash: hash(encodedB),
        scores,
        times,
        regions,
      })
      if (rows.length % 10 === 0)
        process.stderr.write(
          `Measured ${rows.length}: ${pair.task}/${pair.group}/${pair.kind}\n`
        )
    }
} finally {
  stop()
}
assert.deepEqual(await snapshot(), source, 'Sources changed during the study')
const analysis = {
  screenshots: analyzeTask(
    rows.filter((r) => r.task === 'screenshots'),
    Object.keys(descriptions)
  ),
  screenshotsLossless: analyzeTask(
    rows.filter((r) => r.task === 'screenshots' && r.kind !== 'jpeg-99'),
    Object.keys(descriptions)
  ),
  duplicates: analyzeTask(
    rows.filter((r) => r.task === 'duplicates'),
    Object.keys(descriptions)
  ),
  codec: analyzeCodec(rows.filter((r) => r.task === 'codec')),
}
await mkdir(new URL('./results/', import.meta.url), { recursive: true })
await writeFile(
  new URL(
    quick ? './results/quick.json' : './results/study.json',
    import.meta.url
  ),
  JSON.stringify(
    {
      date: new Date().toISOString(),
      quick,
      source,
      protocol,
      environment: {
        node: process.version,
        cpu: cpus()[0].model,
        logicalCpus: cpus().length,
        platform: process.platform,
        arch: process.arch,
        canvas: require('canvas/package.json').version,
      },
      versions: {
        ...(await import('./package.json', { with: { type: 'json' } })).default
          .dependencies,
        canvasOverride: '3.2.3',
        ...(
          await import('../competitors/package.json', {
            with: { type: 'json' },
          })
        ).default.dependencies,
      },
      metrics: descriptions,
      timingDomains: Object.fromEntries(groups.map((g) => [g.id, g.domain])),
      analysis,
      rows,
    },
    null,
    2
  ) + '\n'
)
console.log(`Recorded ${rows.length} application probes`)
