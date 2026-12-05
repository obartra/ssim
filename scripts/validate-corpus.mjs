/** Reproduce compatibility and algorithm comparisons from checked-in image data.
 * No golden files are regenerated. --all-live checks the complete LIVE index. */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { ssim } from '../dist/index.mjs'
const require = createRequire(import.meta.url)
const legacy = require('ssim-legacy').ssim
const { createCanvas, loadImage } = require('canvas')
const { values } = parseArgs({
  options: { output: { type: 'string' }, 'all-live': { type: 'boolean' } },
})
const bundlePath = new URL('../dist/index.mjs', import.meta.url)
const bundleHash = createHash('sha256')
  .update(await readFile(bundlePath))
  .digest('hex')
const root = new URL('../spec/samples/', import.meta.url)
const json = async (path) =>
  JSON.parse(await readFile(new URL(path, root), 'utf8'))
const pairs = []
for (const name of Object.keys(await json('IVC_color.json'))) {
  pairs.push({
    corpus: 'IVC',
    reference: `IVC_SubQualityDB/color/${name.split('_')[0].replace(/\.bmp$/, '')}.bmp`,
    file: `IVC_SubQualityDB/color/${name}`,
  })
}
for (const [corpus, extension] of [
  ['lena', 'gif'],
  ['aspectratio', 'jpg'],
]) {
  for (const file of Object.keys(await json(`${corpus}.json`)))
    pairs.push({
      corpus,
      reference: `${corpus}/${file.includes('_') ? file.split('_')[0] + '.' + extension : file}`,
      file: `${corpus}/${file}`,
    })
}
const live = await json('LIVE.json')
for (const type of [...new Set(live.map((row) => row.type))].sort()) {
  const group = live.filter((row) => row.type === type)
  const selected = values['all-live']
    ? group
    : Array.from(
        { length: 10 },
        (_, i) => group[Math.round((i * (group.length - 1)) / 9)]
      )
  for (const row of selected)
    pairs.push({
      corpus: `LIVE/${type}`,
      reference: `LIVE/refimgs/${row.reference}`,
      file: `LIVE/${type}/${row.file}`,
    })
}
const summaries = Object.fromEntries(
  ['weber', 'fast', 'original', 'bezkrovny'].map((name) => [
    name,
    { comparisons: 0, mapValues: 0, maxMapError: 0, maxMeanError: 0 },
  ])
)
const differences = Object.fromEntries(
  ['Gaussian fast/original', 'Weber/Gaussian', 'Bezkrovny/Gaussian'].map(
    (name) => [
      name,
      { count: 0, maxMeanDifference: 0, totalAbsoluteMeanDifference: 0 },
    ]
  )
)
const references = new Map(),
  inputHashes = new Map(),
  decodedHashes = new Map(),
  results = []
async function decode(path, cache = false) {
  if (references.has(path)) return references.get(path)
  const bytes = await readFile(new URL(path, root))
  inputHashes.set(path, createHash('sha256').update(bytes).digest('hex'))
  const image = await loadImage(bytes),
    canvas = createCanvas(image.width, image.height)
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  const result = context.getImageData(0, 0, image.width, image.height)
  decodedHashes.set(
    path,
    createHash('sha256').update(result.data).digest('hex')
  )
  if (cache) references.set(path, result)
  return result
}
for (let index = 0; index < pairs.length; index++) {
  const pair = pairs[index],
    a = await decode(pair.reference, true),
    b = await decode(pair.file)
  assert.equal(a.width, b.width)
  assert.equal(a.height, b.height)
  const row = { ...pair, scores: {} }
  for (const rgb2grayVersion of ['integer', 'original']) {
    const outputs = {}
    for (const algorithm of Object.keys(summaries)) {
      const options = { ssim: algorithm, rgb2grayVersion }
      const current = ssim(a, b, { ...options, map: true }),
        previous = legacy(a, b, options)
      const summary = summaries[algorithm]
      summary.comparisons++
      assert(Number.isFinite(current.mssim))
      assert(Number.isFinite(previous.mssim))
      const meanError = Math.abs(current.mssim - previous.mssim)
      summary.maxMeanError = Math.max(summary.maxMeanError, meanError)
      assert(
        meanError < 1e-12,
        `${pair.file} ${algorithm}: mean drift ${meanError}`
      )
      assert.equal(current.ssim_map.width, previous.ssim_map.width)
      assert.equal(current.ssim_map.height, previous.ssim_map.height)
      assert.equal(current.ssim_map.data.length, previous.ssim_map.data.length)
      for (let i = 0; i < current.ssim_map.data.length; i++) {
        const error = Math.abs(
          current.ssim_map.data[i] - previous.ssim_map.data[i]
        )
        if (!(Number.isFinite(error) && error < 1e-12)) {
          assert.fail(`${pair.file} ${algorithm}: map drift ${error}`)
        }
        summary.maxMapError = Math.max(summary.maxMapError, error)
      }
      summary.mapValues += current.ssim_map.data.length
      outputs[algorithm] = current
      row.scores[`${algorithm}/${rgb2grayVersion}`] = current.mssim
    }
    for (const [name, other] of [
      ['Gaussian fast/original', 'original'],
      ['Weber/Gaussian', 'weber'],
      ['Bezkrovny/Gaussian', 'bezkrovny'],
    ]) {
      const delta = Math.abs(outputs.fast.mssim - outputs[other].mssim)
      const summary = differences[name]
      summary.count++
      summary.maxMeanDifference = Math.max(summary.maxMeanDifference, delta)
      summary.totalAbsoluteMeanDifference += delta
      if (other === 'original') {
        assert(
          delta < 1e-12,
          `Gaussian variants disagree: ${pair.file} ${delta}`
        )
        let maxMapDifference = 0
        for (let i = 0; i < outputs.fast.ssim_map.data.length; i++) {
          const error = Math.abs(
            outputs.fast.ssim_map.data[i] - outputs.original.ssim_map.data[i]
          )
          if (!(Number.isFinite(error) && error < 1e-10))
            assert.fail(`Gaussian map disagreement: ${pair.file} ${error}`)
          maxMapDifference = Math.max(maxMapDifference, error)
        }
        summary.maxMapDifference = Math.max(
          summary.maxMapDifference ?? 0,
          maxMapDifference
        )
      }
    }
  }
  results.push(row)
  if ((index + 1) % 20 === 0)
    process.stderr.write(`${index + 1}/${pairs.length} image pairs checked\n`)
}
for (const summary of Object.values(differences)) {
  summary.meanAbsoluteDifference =
    summary.totalAbsoluteMeanDifference / summary.count
  delete summary.totalAbsoluteMeanDifference
}
const report = {
  date: new Date().toISOString(),
  node: process.version,
  bundleSha256: bundleHash,
  protocol: {
    baseline: 'ssim.js@3.5.0',
    windowSize: 11,
    downsample: 'original',
    maxSize: 256,
    grayscale: ['integer', 'original'],
    liveSelection: values['all-live']
      ? 'all'
      : '10 evenly spaced records per distortion type, in checked-in index order',
    compatibilityTolerance: 1e-12,
    gaussianSiblingMapTolerance: 1e-10,
    gaussianSiblingMeanTolerance: 1e-12,
    pixels: 'canvas@3.2.3 decoding, no decoder resize',
  },
  pairs: pairs.length,
  summaries,
  differences,
  inputHashes: Object.fromEntries([...inputHashes].sort()),
  decodedRgbaHashes: Object.fromEntries([...decodedHashes].sort()),
  results,
}
assert.equal(
  createHash('sha256')
    .update(await readFile(bundlePath))
    .digest('hex'),
  bundleHash,
  'Build changed during corpus validation'
)
const serialized = JSON.stringify(report, null, 2) + '\n'
if (values.output) await writeFile(values.output, serialized)
else process.stdout.write(serialized)
process.stderr.write(
  JSON.stringify({ pairs: report.pairs, summaries, differences }, null, 2) +
    '\n'
)
