/** All tools live in this isolated private package; none ship with SSIM.js. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { cpus, arch, platform, release, totalmem } from 'node:os'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { adapters, consumption } from './adapters.mjs'
import { fixtures, fingerprint } from './fixtures.mjs'
const { values } = parseArgs({
  options: {
    worker: { type: 'string' },
    round: { type: 'string' },
    quick: { type: 'boolean' },
    output: { type: 'string' },
  },
})
const rounds = values.quick ? 1 : 3,
  warmups = values.quick ? 3 : 8,
  samples = values.quick ? 5 : 12
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
if (values.worker) {
  const adapter = adapters.find((a) => a.id === values.worker)
  assert(
    adapter && !adapter.unavailable,
    'Unknown/unavailable benchmark adapter'
  )
  const results = []
  for (const fixture of await fixtures()) {
    const before = fingerprint(fixture),
      run = adapter.prepare(fixture.a, fixture.b)
    let value = run()
    assert(
      Number.isFinite(value),
      `${adapter.id} ${fixture.id}: non-finite result`
    )
    for (let i = 0; i < warmups; i++) run()
    if (global.gc) global.gc()
    const start = performance.now()
    run()
    const pilot = performance.now() - start
    const batch = Math.max(
      1,
      Math.min(32, Math.ceil(8 / Math.max(0.001, pilot)))
    )
    const times = []
    let sink = 0
    for (let i = 0; i < samples; i++) {
      const start = performance.now()
      for (let j = 0; j < batch; j++) sink += run()
      times.push((performance.now() - start) / batch)
    }
    assert(Number.isFinite(sink))
    assert.equal(fingerprint(fixture), before, 'Comparison modified its input')
    results.push({
      fixture: fixture.id,
      width: fixture.a.width,
      height: fixture.a.height,
      inputSha256: before,
      sourceFiles: fixture.sourceFiles,
      value,
      batch,
      samplesMs: times,
      medianMs: median(times),
    })
  }
  assert(Number.isFinite(consumption.mapSink), 'Non-finite returned map sample')
  console.log(
    JSON.stringify({
      adapter: adapter.id,
      round: Number(values.round),
      results,
    })
  )
} else {
  const hash = async (path) =>
    createHash('sha256')
      .update(await readFile(new URL(path, import.meta.url)))
      .digest('hex')
  const sourceSnapshot = async () => ({
    bundleSha256: await hash('../../dist/index.mjs'),
    benchmarkLockSha256: await hash('package-lock.json'),
    harnessSha256: Object.fromEntries(
      await Promise.all(
        ['compare.mjs', 'adapters.mjs', 'fixtures.mjs'].map(async (path) => [
          path,
          await hash(path),
        ])
      )
    ),
  })
  const source = await sourceSnapshot()
  const runs = []
  const available = adapters.filter((a) => !a.unavailable)
  for (let round = 0; round < rounds; round++)
    for (let index = 0; index < available.length; index++) {
      const adapter = available[(index + round) % available.length]
      process.stderr.write(`Round ${round + 1}/${rounds}: ${adapter.id}\n`)
      const args = [
        '--expose-gc',
        fileURLToPath(import.meta.url),
        '--worker',
        adapter.id,
        '--round',
        String(round),
      ]
      if (values.quick) args.push('--quick')
      runs.push(
        JSON.parse(
          execFileSync(process.execPath, args, {
            encoding: 'utf8',
            maxBuffer: 8 * 1024 * 1024,
          })
        )
      )
    }
  const summary = available.map((adapter) => ({
    adapter: adapter.id,
    results: runs
      .find((run) => run.adapter === adapter.id)
      .results.map((first) => {
        const measurements = runs
          .filter((run) => run.adapter === adapter.id)
          .map((run) =>
            run.results.find((result) => result.fixture === first.fixture)
          )
        assert(
          measurements.every(
            (result) => result.inputSha256 === first.inputSha256
          )
        )
        return {
          ...first,
          samplesMs: undefined,
          batch: undefined,
          roundMediansMs: measurements.map((result) => result.medianMs),
          medianMs: median(measurements.flatMap((result) => result.samplesMs)),
        }
      }),
  }))
  const byId = Object.fromEntries(
    summary.map((result) => [result.adapter, result.results])
  )
  for (const result of summary)
    for (let i = 0; i < result.results.length; i++) {
      assert.equal(
        result.results[i].inputSha256,
        byId['ssim-default'][i].inputSha256,
        'Libraries received different pixels'
      )
    }
  for (let i = 0; i < byId['ssim-default'].length; i++) {
    assert(
      Math.abs(byId['ssim-weber'][i].value - byId['ssim-legacy'][i].value) <
        1e-12,
      'Explicit Weber score drift from 3.5.0'
    )
    assert(
      Math.abs(byId['ssim-default'][i].value - byId['ssim-author'][i].value) <
        1e-12,
      'Default differs from author profile'
    )
    assert.equal(
      byId.pixelmatch[i].value,
      byId['blaze-pixels'][i].value,
      'Pixel counter adapters differ'
    )
    assert(
      Math.abs(byId.fourbit[i].value - byId['image-ssim'][i].value) < 1e-6,
      'Block SSIM adapters disagree'
    )
  }
  const lock = JSON.parse(
    await readFile(new URL('package-lock.json', import.meta.url), 'utf8')
  )
  const report = {
    date: new Date().toISOString(),
    environment: {
      node: process.version,
      platform: platform(),
      release: release(),
      arch: arch(),
      cpu: cpus()[0].model,
      logicalCpus: cpus().length,
      memoryBytes: totalmem(),
    },
    source,
    versions: Object.fromEntries(
      Object.entries(lock.packages)
        .filter(
          ([path]) =>
            path.startsWith('node_modules/') &&
            !path.slice(13).includes('/node_modules/')
        )
        .map(([path, pkg]) => [path.slice(13), pkg.version])
    ),
    protocol: {
      rounds,
      warmups,
      samplesPerRound: samples,
      targetBatchMs: 8,
      maxBatch: 32,
      timing:
        'decoded RGBA warm API calls; preparation, comparison, returned-map allocation included; decode/import/startup excluded',
      workers:
        'fresh Node process per library per round; rotate library order between rounds; GC after warmup, outside timing',
    },
    adapters: adapters.map(({ prepare: _prepare, ...metadata }) => metadata),
    summary,
    runs,
  }
  assert.deepEqual(
    await sourceSnapshot(),
    source,
    'Benchmark source changed during measurement'
  )
  const json = JSON.stringify(report, null, 2) + '\n'
  if (values.output) await writeFile(values.output, json)
  else process.stdout.write(json)
}
