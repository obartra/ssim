import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { cpus, platform, arch } from 'node:os'
import { profiles, snapshot, median, sha } from './shared.mjs'
import { fixtures } from '../competitors/fixtures.mjs'
const { values } = parseArgs({
  options: {
    worker: { type: 'string' },
    round: { type: 'string' },
    quick: { type: 'boolean' },
  },
})
const rounds = values.quick ? 1 : 3,
  warmups = values.quick ? 3 : 8,
  samples = values.quick ? 5 : 12
if (values.worker) {
  const profile = (await profiles()).find((p) => p.id === values.worker)
  assert(profile)
  const results = []
  let sink = 0,
    seed = 1
  const observe = (r) => {
    assert(Number.isFinite(r.mssim))
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    sink +=
      r.mssim +
      (r.ssim_map?.data ? r.ssim_map.data[seed % r.ssim_map.data.length] : 0)
  }
  for (const fixture of await fixtures()) {
    const hash = () => sha(Buffer.concat([fixture.a.data, fixture.b.data])),
      before = hash(),
      start = performance.now(),
      run = await profile.make(fixture.a),
      setupMs = performance.now() - start,
      first = performance.now()
    observe(run(fixture.a, fixture.b))
    const firstCallMs = performance.now() - first
    for (let i = 0; i < warmups; i++) observe(run(fixture.a, fixture.b))
    global.gc?.()
    const pilot = performance.now()
    observe(run(fixture.a, fixture.b))
    const batch = Math.min(
        32,
        Math.max(1, Math.ceil(8 / Math.max(0.001, performance.now() - pilot)))
      ),
      times = []
    for (let s = 0; s < samples; s++) {
      const t = performance.now()
      for (let i = 0; i < batch; i++) observe(run(fixture.a, fixture.b))
      times.push((performance.now() - t) / batch)
    }
    assert.equal(hash(), before)
    results.push({
      fixture: fixture.id,
      width: fixture.a.width,
      height: fixture.a.height,
      sha256: before,
      setupMs,
      firstCallMs,
      initMs: run.initMs,
      cacheBytes: run.cacheBytes,
      batch,
      samplesMs: times,
      medianMs: median(times),
    })
  }
  assert(Number.isFinite(sink))
  console.log(
    JSON.stringify({
      id: profile.id,
      round: Number(values.round),
      contract: profile.contract,
      results,
      sink,
    })
  )
} else {
  const source = await snapshot('benchmark.mjs'),
    all = await profiles(),
    runs = []
  for (let r = 0; r < rounds; r++)
    for (let j = 0; j < all.length; j++) {
      const p = all[(j + r) % all.length]
      process.stderr.write(`Round ${r + 1}/${rounds}: ${p.id}\n`)
      const args = [
        '--expose-gc',
        fileURLToPath(import.meta.url),
        '--worker',
        p.id,
        '--round',
        String(r),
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
  assert.deepEqual(
    await snapshot('benchmark.mjs'),
    source,
    'Experiment source changed during measurement'
  )
  const summary = all.map((p) => ({
    id: p.id,
    contract: p.contract,
    results: runs
      .find((r) => r.id === p.id)
      .results.map((first) => {
        const measures = runs
          .filter((r) => r.id === p.id)
          .map((r) => r.results.find((v) => v.fixture === first.fixture))
        assert(measures.every((x) => x.sha256 === first.sha256))
        return {
          fixture: first.fixture,
          medianMs: median(measures.flatMap((m) => m.samplesMs)),
          setupMs: median(measures.map((m) => m.setupMs)),
          firstCallMs: median(measures.map((m) => m.firstCallMs)),
          cacheBytes: first.cacheBytes,
          roundMediansMs: measures.map((m) => m.medianMs),
        }
      }),
  }))
  await mkdir(new URL('./results/', import.meta.url), { recursive: true })
  await writeFile(
    new URL(
      values.quick ? './results/timing-quick.json' : './results/timing.json',
      import.meta.url
    ),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        environment: {
          node: process.version,
          cpu: cpus()[0].model,
          logicalCpus: cpus().length,
          platform: platform(),
          arch: arch(),
        },
        source,
        protocol: {
          rounds,
          warmups,
          samplesPerRound: samples,
          targetBatchMs: 8,
          maxBatch: 32,
          timing:
            'Warm decoded RGBA; fixed-profile input/options validation, preparation, kernel, pooling and owned output included. Resident inputs and fixed reference are explicitly different contracts. Compilation/setup/first call recorded separately.',
          workers:
            'Fresh Node process per profile per round; rotated order; GC outside timing',
        },
        summary,
        runs,
      },
      null,
      2
    ) + '\n'
  )
  console.log(
    'Recorded',
    all.length,
    'variants across',
    summary[0].results.length,
    'fixtures'
  )
}
