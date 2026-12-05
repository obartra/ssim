import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { performance } from 'node:perf_hooks'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { ssim } from '../dist/index.mjs'
const require = createRequire(import.meta.url)
const legacy = require('ssim-legacy').ssim
const { values } = parseArgs({
  options: {
    baseline: { type: 'string' },
    algorithm: { type: 'string', default: 'weber' },
    compact: { type: 'boolean' },
    grayscale: { type: 'string', default: 'integer' },
  },
})
if (!['gaussian', 'weber'].includes(values.algorithm))
  throw new Error('Unknown algorithm')

if (!['integer', 'original'].includes(values.grayscale))
  throw new Error('Unknown grayscale conversion')

const implementations = {
  legacy:
    values.algorithm === 'gaussian' ? require('ssim-v5-initial').ssim : legacy,
  javascript: ssim,
}
let baselineSha256
if (values.baseline) {
  const baselinePath = resolve(values.baseline)
  implementations.baseline = (
    await import(pathToFileURL(baselinePath).href)
  ).ssim
  baselineSha256 = createHash('sha256')
    .update(await readFile(baselinePath))
    .digest('hex')
}
const warmup = 8
const iterations = 16
const results = []
let seed = 123456789,
  sink = 0
function run(compare, a, b, options) {
  const result = compare(a, b, options)
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  sink +=
    result.mssim + result.ssim_map.data[seed % result.ssim_map.data.length]
}
const cases = values.compact
  ? [
      [256, 256, false],
      [1024, 768, 'original'],
    ]
  : [
      [256, 256, false],
      [1024, 768, false],
      [1024, 768, 'original'],
      [1920, 1080, false],
    ]
for (const [width, height, downsample] of cases) {
  const image = (offset) => ({
    width,
    height,
    data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
      i % 4 === 3 ? 255 : (i * 31 + Math.floor(i / 17) + offset) % 256
    ),
  })
  const a = image(0),
    b = image(11),
    options = {
      downsample,
      ssim: values.algorithm,
      map: true,
      rgb2grayVersion: values.grayscale,
    }
  const samples = Object.fromEntries(
    Object.keys(implementations).map((name) => [name, []])
  )
  for (let count = 0; count < warmup; count++)
    for (const compare of Object.values(implementations))
      run(compare, a, b, options)
  for (let iteration = 0; iteration < iterations; iteration++) {
    const names = Object.keys(implementations)
    for (let index = 0; index < names.length; index++) {
      const name = names[(index + iteration) % names.length]
      const start = performance.now()
      run(implementations[name], a, b, options)
      samples[name].push(performance.now() - start)
    }
  }
  const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b)
    return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
  }
  const milliseconds = Object.fromEntries(
    Object.entries(samples).map(([name, times]) => [name, median(times)])
  )
  const actual = ssim(a, b, options),
    map = actual.ssim_map
  for (const compare of Object.values(implementations)) {
    const expected = compare(a, b, options)
    assert(Math.abs(actual.mssim - expected.mssim) < 1e-12)
    assert.equal(map.data.length, expected.ssim_map.data.length)
    for (let i = 0; i < map.data.length; i++)
      assert(Math.abs(map.data[i] - expected.ssim_map.data[i]) < 1e-12)
  }
  const factor =
    downsample === 'original'
      ? Math.max(1, Math.round(Math.min(width, height) / 256))
      : 1
  const effectiveWidth = Math.ceil(width / factor),
    effectiveHeight = Math.ceil(height / factor)
  const pixels = effectiveWidth * effectiveHeight,
    entries = (effectiveWidth + 1) * (effectiveHeight + 1),
    windows = map.width * map.height
  results.push({
    width,
    height,
    downsample,
    effectiveWidth,
    effectiveHeight,
    medianMs: milliseconds,
    typedBufferEstimates:
      values.algorithm === 'weber'
        ? {
            unfusedWideJsAllocationBytes:
              8 * pixels + 40 * entries + 40 * windows,
            prefixJsAllocationBytes: 40 * entries,
            rollingJsAllocationBytes: 40 * effectiveWidth,
          }
        : undefined,
  })
}
assert(Number.isFinite(sink))
console.log(
  JSON.stringify(
    {
      node: process.version,
      algorithm: values.algorithm,
      grayscale: values.grayscale,
      windowSize: 11,
      warmup,
      iterations,
      baselineSha256,
      legacyVersion: values.algorithm === 'gaussian' ? '5.0.0' : '3.5.0',
      bundleSha256: createHash('sha256')
        .update(await readFile(new URL('../dist/index.mjs', import.meta.url)))
        .digest('hex'),
      results,
    },
    null,
    2
  )
)
