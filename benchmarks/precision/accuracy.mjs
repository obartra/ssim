import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { profiles, snapshot, probes, sha, root } from './shared.mjs'
import { ssim } from '../../dist/index.mjs'
import { fixtures } from '../competitors/fixtures.mjs'
const require = createRequire(import.meta.url),
  { createCanvas, loadImage } = require('canvas')
const source = await snapshot('accuracy.mjs'),
  all = await profiles(),
  fixture = JSON.parse(
    await readFile(new URL('spec/samples/reference/author-scores.json', root))
  )
for (const [file, hash] of Object.entries(fixture.sourceFiles))
  assert.equal(sha(await readFile(new URL(file, root))), hash, file)
const stats = Object.fromEntries(
  all.map((p) => [
    p.id,
    {
      contract: p.contract,
      pairs: 0,
      maxMeanError: 0,
      maxMapError: 0,
      sumMeanError: 0,
      maxAuthorError: 0,
      worstMean: null,
      worstMap: null,
      nonFinite: 0,
      mapValues: 0,
      exactMeanPairs: 0,
      exactMapPairs: 0,
    },
  ])
)
const runs = new Map(),
  records = [],
  inputs = []
async function evaluate(pair, authorScore, group) {
  const expected = ssim(pair.a, pair.b),
    before = sha(Buffer.concat([pair.a.data, pair.b.data])),
    scores = {}
  for (const p of all) {
    let run = runs.get(p.id)
    if (!run) {
      run = await p.make(pair.a)
      runs.set(p.id, run)
    } else run.reset?.(pair.a, pair.b)
    const actual = p.id === 'baseline' ? expected : run(pair.a, pair.b),
      s = stats[p.id],
      meanError = Math.abs(actual.mssim - expected.mssim)
    assert.equal(actual.ssim_map.width, expected.ssim_map.width, p.id)
    assert.equal(actual.ssim_map.height, expected.ssim_map.height, p.id)
    s.pairs++
    s.nonFinite += Number.isFinite(actual.mssim) ? 0 : 1
    s.sumMeanError += meanError
    s.exactMeanPairs += meanError === 0 ? 1 : 0
    if (meanError > s.maxMeanError) {
      s.maxMeanError = meanError
      s.worstMean = pair.id
    }
    if (authorScore !== undefined)
      s.maxAuthorError = Math.max(
        s.maxAuthorError,
        Math.abs(actual.mssim - authorScore)
      )
    if (actual.ssim_map.data) {
      assert.equal(actual.ssim_map.data.length, expected.ssim_map.data.length)
      let error = 0
      for (let i = 0; i < actual.ssim_map.data.length; i++) {
        const v = actual.ssim_map.data[i]
        if (!Number.isFinite(v)) s.nonFinite++
        error = Math.max(error, Math.abs(v - expected.ssim_map.data[i]))
      }
      s.mapValues += actual.ssim_map.data.length
      s.exactMapPairs += error === 0 ? 1 : 0
      if (error > s.maxMapError) {
        s.maxMapError = error
        s.worstMap = pair.id
      }
    }
    scores[p.id] = actual.mssim
  }
  assert.equal(
    sha(Buffer.concat([pair.a.data, pair.b.data])),
    before,
    'Input mutation'
  )
  inputs.push({
    id: pair.id,
    group,
    width: pair.a.width,
    height: pair.a.height,
    sha256: before,
  })
  records.push({
    id: pair.id,
    group,
    authorScore,
    baseline: expected.mssim,
    scores,
  })
}
for (const pair of probes()) await evaluate(pair, undefined, 'adversarial')
const benchmarkPairs = await fixtures()
for (const pair of benchmarkPairs) await evaluate(pair, undefined, 'benchmark')
for (let index = 0; index < fixture.pairs.length; index++) {
  const row = fixture.pairs[index],
    files = [row.reference, row.file],
    images = []
  for (const file of files) {
    const bytes = await readFile(new URL('spec/samples/' + file, root)),
      image = await loadImage(bytes),
      canvas = createCanvas(image.width, image.height),
      context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    images.push({
      width: image.width,
      height: image.height,
      data: new Uint8Array(
        context.getImageData(0, 0, image.width, image.height).data
      ),
    })
  }
  await evaluate(
    { id: row.file, a: images[0], b: images[1] },
    row.score,
    'published'
  )
  if ((index + 1) % 100 === 0)
    process.stderr.write(
      `${index + 1}/${fixture.pairs.length} published pairs; ${all.length} variants\n`
    )
}
for (const p of all) {
  const s = stats[p.id]
  s.meanAbsoluteError = s.sumMeanError / s.pairs
  delete s.sumMeanError
  assert.equal(s.nonFinite, 0, p.id)
  if (
    ![
      'mixed-rows',
      'mixed-inputs',
      'mixed-both',
      'truncated9',
      'wasm-simd32',
      'wasm-score32',
    ].includes(p.id)
  ) {
    assert.equal(s.maxMapError, 0, p.id)
    assert.equal(s.maxMeanError, 0, p.id)
  }
}
assert.deepEqual(
  await snapshot('accuracy.mjs'),
  source,
  'Experiment sources changed during accuracy run'
)
await mkdir(new URL('./results/', import.meta.url), { recursive: true })
await writeFile(
  new URL('./results/accuracy.json', import.meta.url),
  JSON.stringify(
    {
      date: new Date().toISOString(),
      node: process.version,
      source,
      publishedPairs: fixture.pairs.length,
      adversarialPairs: probes().length,
      benchmarkPairs: benchmarkPairs.length,
      stats,
      inputs,
      records,
    },
    null,
    2
  ) + '\n'
)
console.log(
  Object.fromEntries(
    Object.entries(stats).map(([id, s]) => [
      id,
      { mean: s.maxMeanError, map: s.maxMapError, author: s.maxAuthorError },
    ])
  )
)
