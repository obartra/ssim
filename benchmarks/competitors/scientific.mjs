/** Same hashed RGBA fixtures in JS and an isolated, compiled scientific reference. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir, cpus, platform, arch } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { performance } from 'node:perf_hooks'
import { ssim as currentSsim } from '../../dist/index.mjs'
import { ssim as initialSsim } from 'ssim-v5-initial'
const ssim = (a, b, options) =>
  (['fast', 'original', 'bezkrovny'].includes(options?.ssim)
    ? initialSsim
    : currentSsim)(a, b, { ...options, map: true })
import { fixtures, fingerprint } from './fixtures.mjs'
const { values } = parseArgs({
  options: {
    python: { type: 'string' },
    output: { type: 'string' },
    worker: { type: 'string' },
    manifest: { type: 'string' },
    round: { type: 'string' },
    quick: { type: 'boolean' },
  },
})
const rounds = values.quick ? 1 : 3,
  warmups = values.quick ? 3 : 8,
  samples = values.quick ? 5 : 12
const median = (values) => {
  const s = [...values].sort((a, b) => a - b)
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2
}
const profiles = [
  {
    id: 'ssim-gaussian',
    implementation: 'node',
    options: { ssim: 'fast' },
    packageVersion: '5.0.0 (historical fixture)',
    sampling: 'Gaussian, automatic downsampling, valid windows',
    output: 'mean + numeric valid map',
  },
  {
    id: 'ssim-reference',
    implementation: 'node',
    options: { ssim: 'original' },
    packageVersion: '5.0.0 (historical fixture)',
    sampling: '2D Gaussian reference, automatic downsampling, valid windows',
    output: 'mean + numeric valid map',
  },
  {
    id: 'ssim-uniform',
    implementation: 'node',
    options: { ssim: 'weber', downsample: false },
    sampling: 'uniform stride 1, no downsampling, quantized moments',
    output: 'mean + numeric valid map',
  },
  {
    id: 'skimage-gaussian',
    implementation: 'python',
    sampling:
      'Gaussian, matched automatic downsampling, reflected boundary map, population moments',
    output: 'mean over valid windows + full float64 map',
  },
  {
    id: 'skimage-uniform',
    implementation: 'python',
    sampling:
      'uniform stride 1, no downsampling, unquantized population moments, reflected boundary map',
    output: 'mean over valid windows + full float64 map',
  },
]
if (values.worker) {
  const profile = profiles.find((p) => p.id === values.worker)
  assert(profile?.implementation === 'node')
  const manifest = JSON.parse(await readFile(values.manifest, 'utf8')),
    results = []
  let seed = 123456789,
    sink = 0
  for (const fixture of manifest) {
    const { width, height } = fixture,
      a = {
        width,
        height,
        data: new Uint8Array(await readFile(fixture.aFile)),
      },
      b = { width, height, data: new Uint8Array(await readFile(fixture.bFile)) }
    assert.equal(fingerprint({ a, b }), fixture.inputSha256)
    const run = () => {
      const r = ssim(a, b, profile.options)
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      sink += r.mssim + r.ssim_map.data[seed % r.ssim_map.data.length]
      return r.mssim
    }
    const value = run()
    assert(Number.isFinite(value))
    for (let i = 0; i < warmups; i++) run()
    if (global.gc) global.gc()
    let start = performance.now()
    run()
    const pilot = performance.now() - start,
      batch = Math.max(1, Math.min(32, Math.ceil(8 / Math.max(0.001, pilot))))
    const times = []
    for (let i = 0; i < samples; i++) {
      start = performance.now()
      for (let j = 0; j < batch; j++) run()
      times.push((performance.now() - start) / batch)
    }
    assert(Number.isFinite(sink))
    assert.equal(fingerprint({ a, b }), fixture.inputSha256)
    results.push({
      fixture: fixture.id,
      width,
      height,
      inputSha256: fixture.inputSha256,
      value,
      batch,
      samplesMs: times,
      medianMs: median(times),
    })
  }
  console.log(
    JSON.stringify({
      adapter: profile.id,
      round: Number(values.round),
      results,
    })
  )
} else {
  if (!values.python)
    throw Error(
      'Supply --python /path/to/isolated/python with python-requirements.txt installed'
    )
  const hash = async (path) =>
    createHash('sha256')
      .update(await readFile(new URL(path, import.meta.url)))
      .digest('hex')
  const snapshot = async () =>
    Object.fromEntries(
      await Promise.all(
        [
          '../../dist/index.mjs',
          'scientific.mjs',
          'scientific.py',
          'fixtures.mjs',
          'python-requirements.txt',
        ].map(async (path) => [path, await hash(path)])
      )
    )
  const source = await snapshot(),
    directory = await mkdtemp(join(tmpdir(), 'ssim-scientific-'))
  try {
    const manifest = []
    for (const fixture of await fixtures()) {
      const aFile = join(directory, fixture.id + '-a.rgba'),
        bFile = join(directory, fixture.id + '-b.rgba')
      await writeFile(aFile, fixture.a.data)
      await writeFile(bFile, fixture.b.data)
      manifest.push({
        id: fixture.id,
        width: fixture.a.width,
        height: fixture.a.height,
        inputSha256: fingerprint(fixture),
        aFile,
        bFile,
      })
    }
    const manifestFile = join(directory, 'manifest.json')
    await writeFile(manifestFile, JSON.stringify(manifest))
    const runs = []
    for (let round = 0; round < rounds; round++)
      for (let index = 0; index < profiles.length; index++) {
        const profile = profiles[(index + round) % profiles.length]
        process.stderr.write(
          `Scientific round ${round + 1}/${rounds}: ${profile.id}\n`
        )
        const common = [
          '--worker',
          profile.id,
          '--manifest',
          manifestFile,
          '--round',
          String(round),
          ...(values.quick ? ['--quick'] : []),
        ]
        const command =
          profile.implementation === 'python' ? values.python : process.execPath
        const args =
          profile.implementation === 'python'
            ? [
                fileURLToPath(new URL('scientific.py', import.meta.url)),
                ...common,
              ]
            : ['--expose-gc', fileURLToPath(import.meta.url), ...common]
        runs.push(
          JSON.parse(
            execFileSync(command, args, {
              encoding: 'utf8',
              maxBuffer: 8 * 1024 * 1024,
            })
          )
        )
      }
    const summary = profiles.map((p) => ({
      adapter: p.id,
      results: manifest.map((f) => {
        const rows = runs
          .filter((r) => r.adapter === p.id)
          .map((r) => r.results.find((x) => x.fixture === f.id))
        assert(rows.every((x) => x.inputSha256 === f.inputSha256))
        return {
          ...rows[0],
          roundMediansMs: rows.map((x) => x.medianMs),
          samplesMs: rows.flatMap((x) => x.samplesMs),
          medianMs: median(rows.flatMap((x) => x.samplesMs)),
        }
      }),
    }))
    const byId = Object.fromEntries(summary.map((x) => [x.adapter, x.results]))
    const gaussianMeanErrors = manifest.map((f, i) => {
      const error = Math.abs(
        byId['ssim-gaussian'][i].value - byId['skimage-gaussian'][i].value
      )
      assert(error < 1e-10, `${f.id}: scientific Gaussian drift ${error}`)
      return { fixture: f.id, absoluteMeanDifference: error }
    })
    assert.deepEqual(
      await snapshot(),
      source,
      'Scientific source changed during measurement'
    )
    const report = {
      date: new Date().toISOString(),
      environment: {
        node: process.version,
        platform: platform(),
        arch: arch(),
        cpu: cpus()[0].model,
        python: runs.find((r) => r.environment).environment,
      },
      protocol: {
        rounds,
        warmups,
        samplesPerRound: samples,
        metric:
          'warm decoded RGBA API; grayscale/retained downsampling/filtering/map allocation included; imports/decode/startup excluded; map position observed each call',
        inputs: 'identical hashed RGBA bytes',
        populationMoments: true,
        windowSize: 11,
        gaussianSigma: 1.5,
        gaussianMeanTolerance: 1e-10,
        note: 'SciPy/skimage return reflected full-image maps; the mean uses the valid crop. SSIM.js returns valid maps. Uniform SSIM.js moments retain legacy quantization.',
      },
      source,
      profiles,
      gaussianMeanErrors,
      summary,
      runs,
    }
    const json = JSON.stringify(report, null, 2) + '\n'
    if (values.output) await writeFile(values.output, json)
    else process.stdout.write(json)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
