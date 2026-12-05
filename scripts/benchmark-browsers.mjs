/** Before/after public API measurements in actual browser engines. */
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
const { values } = parseArgs({
  options: { baseline: { type: 'string' }, output: { type: 'string' } },
})
if (!values.baseline)
  throw new Error('Supply --baseline /path/to/previous/index.mjs')
const before = await readFile(values.baseline),
  after = await readFile(new URL('../dist/index.mjs', import.meta.url))
const moduleUrl = (bytes) =>
  `data:text/javascript;base64,${bytes.toString('base64')}`
const results = []
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch({
    headless: true,
    ...(name === 'webkit' && process.env.SSIM_WEBKIT_EXECUTABLE
      ? { executablePath: process.env.SSIM_WEBKIT_EXECUTABLE }
      : {}),
  })
  try {
    const page = await browser.newPage()
    const rows = await page.evaluate(
      async ({ before, after }) => {
        const implementations = {
          before: (await import(before)).ssim,
          after: (await import(after)).ssim,
        }
        const median = (samples) =>
          [...samples].sort((a, b) => a - b)[samples.length >> 1]
        let seed = 123456789,
          sink = 0
        const rows = []
        for (const algorithm of ['weber', 'fast', 'original', 'bezkrovny']) {
          const cases =
            algorithm === 'weber'
              ? [
                  [256, 256, false],
                  [1024, 768, false],
                  [1024, 768, 'original'],
                  [1920, 1080, 'original'],
                ]
              : [
                  [256, 256, false],
                  [1024, 768, 'original'],
                ]
          for (const [width, height, downsample] of cases) {
            const a = {
              width,
              height,
              data: Uint8Array.from({ length: width * height * 4 }, (_, i) =>
                i % 4 === 3 ? 255 : (i * 31 + Math.floor(i / 17)) % 256
              ),
            }
            const b = {
              ...a,
              data: Uint8Array.from(a.data, (v, i) =>
                i % 4 === 3 ? 255 : (v + 11) % 256
              ),
            }
            const options = { downsample, ssim: algorithm },
              output = Object.fromEntries(
                Object.entries(implementations).map(([key, fn]) => [
                  key,
                  fn(a, b, options),
                ])
              )
            if (Math.abs(output.before.mssim - output.after.mssim) >= 1e-12)
              throw new Error('Mean drift')
            if (
              output.before.ssim_map.data.length !==
              output.after.ssim_map.data.length
            )
              throw new Error('Map size drift')
            let maxMapError = 0
            for (let i = 0; i < output.before.ssim_map.data.length; i++)
              maxMapError = Math.max(
                maxMapError,
                Math.abs(
                  output.before.ssim_map.data[i] - output.after.ssim_map.data[i]
                )
              )
            if (!(maxMapError < 1e-12)) throw new Error('Map drift')
            const run = (fn) => {
              const result = fn(a, b, options)
              seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
              sink +=
                result.mssim +
                result.ssim_map.data[seed % result.ssim_map.data.length]
            }
            const samples = { before: [], after: [] }
            for (let warm = 0; warm < 8; warm++)
              for (const fn of Object.values(implementations)) run(fn)
            for (let round = 0; round < 3; round++) {
              for (let sample = 0; sample < 12; sample++) {
                for (const key of (round + sample) % 2
                  ? ['after', 'before']
                  : ['before', 'after']) {
                  const start = performance.now()
                  run(implementations[key])
                  samples[key].push(performance.now() - start)
                }
              }
            }
            rows.push({
              algorithm,
              width,
              height,
              downsample,
              maxMapError,
              meanError: Math.abs(output.before.mssim - output.after.mssim),
              medianMs: {
                before: median(samples.before),
                after: median(samples.after),
              },
              samplesMs: samples,
            })
          }
        }
        if (!Number.isFinite(sink)) throw new Error('Nonfinite consumption')
        return rows
      },
      { before: moduleUrl(before), after: moduleUrl(after) }
    )
    results.push({ engine: name, version: browser.version(), results: rows })
    process.stderr.write(
      `${name}: ${JSON.stringify(rows.map((row) => row.medianMs))}\n`
    )
  } finally {
    await browser.close()
  }
}
assert.equal(results.length, 3)
const report = {
  date: new Date().toISOString(),
  node: process.version,
  protocol: {
    rounds: 3,
    samplesPerRound: 12,
    warmups: 8,
    order: 'alternating implementations, one page per engine',
    metric:
      'complete synchronous API including returned-map observation, excluding import/decode/startup',
    note: 'shared page/engine; separate from the isolated Node competitor protocol',
  },
  beforeSha256: createHash('sha256').update(before).digest('hex'),
  bundleSha256: createHash('sha256').update(after).digest('hex'),
  results,
}
const serialized = JSON.stringify(report, null, 2) + '\n'
if (values.output) await writeFile(values.output, serialized)
else process.stdout.write(serialized)
