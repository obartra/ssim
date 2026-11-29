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
const { values } = parseArgs({ options: { baseline: { type: 'string' } } })
const implementations = { legacy, javascript: ssim }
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
for (const [width, height, downsample] of [
  [256, 256, false],
  [1024, 768, false],
  [1024, 768, 'original'],
  [1920, 1080, false],
]) {
  const image = (offset) => ({
    width,
    height,
    data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
      i % 4 === 3 ? 255 : (i * 31 + Math.floor(i / 17) + offset) % 256
    ),
  })
  const a = image(0),
    b = image(11),
    options = { downsample }
  const samples = Object.fromEntries(
    Object.keys(implementations).map((name) => [name, []])
  )
  for (let count = 0; count < warmup; count++)
    for (const compare of Object.values(implementations)) compare(a, b, options)
  for (let iteration = 0; iteration < iterations; iteration++) {
    const names = Object.keys(implementations)
    for (let index = 0; index < names.length; index++) {
      const name = names[(index + iteration) % names.length]
      const start = performance.now()
      implementations[name](a, b, options)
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
  const map = ssim(a, b, options).ssim_map
  const effectiveWidth = map.width + 10,
    effectiveHeight = map.height + 10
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
    typedBufferEstimates: {
      unfusedWideJsAllocationBytes: 8 * pixels + 40 * entries + 40 * windows,
      prefixJsAllocationBytes: 40 * entries,
      rollingJsAllocationBytes: 40 * effectiveWidth,
    },
  })
}
console.log(
  JSON.stringify(
    {
      node: process.version,
      algorithm: 'weber',
      windowSize: 11,
      warmup,
      iterations,
      baselineSha256,
      results,
    },
    null,
    2
  )
)
