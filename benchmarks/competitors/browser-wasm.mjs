/** Public Canvas APIs, including pixel reads/copies. Not a raw-buffer timing. */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { chromium, firefox, webkit } from '@playwright/test'
const require = createRequire(import.meta.url)
const { values } = parseArgs({
  options: {
    baseline: { type: 'string' },
    output: { type: 'string' },
    quick: { type: 'boolean' },
  },
})
if (!values.baseline)
  throw Error('Supply --baseline /path/to/previous/index.mjs')
const before = await readFile(values.baseline),
  after = await readFile(
    new URL(
      '../../node_modules/ssim-v5-initial/dist/index.mjs',
      import.meta.url
    )
  )
const library = await build({
  stdin: {
    contents:
      "import {ImageScoreWasm} from '@dannadori/image-score-js/dist/image-score-wasm';import {ImageScoreWasmSimd} from '@dannadori/image-score-js/dist/image-score-wasm-simd';globalThis.wasmScorers={scalar:ImageScoreWasm,simd:ImageScoreWasmSimd}",
    resolveDir: new URL('.', import.meta.url).pathname,
  },
  bundle: true,
  platform: 'browser',
  format: 'iife',
  write: false,
})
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
    // The published browser package references Buffer only to decode its embedded
    // wasm at initialization. Keep that adapter explicit; don't modify the package.
    await page.addScriptTag({
      content:
        "globalThis.Buffer={from:(data,encoding)=>{if(encoding!=='base64')throw Error('Unexpected Buffer encoding');return Uint8Array.from(atob(data),x=>x.charCodeAt(0))}}",
    })
    await page.addScriptTag({ content: library.outputFiles[0].text })
    const result = await page.evaluate(
      async ({ before, after, quick }) => {
        const { document } = globalThis
        const old = (await import(before)).ssim,
          current = (await import(after)).ssim,
          instances = {},
          initializationMs = {}
        for (const [id, Factory] of Object.entries(globalThis.wasmScorers)) {
          const start = performance.now(),
            api = new Factory()
          await api.init()
          instances[id] = api
          initializationMs[id] = performance.now() - start
        }
        const median = (values) => {
          const s = [...values].sort((a, b) => a - b)
          return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2
        }
        const rows = [],
          rounds = quick ? 1 : 3,
          warmups = quick ? 3 : 8,
          count = quick ? 5 : 12
        let seed = 123456789,
          sink = 0
        function canvases(width, height, constant = false) {
          return [0, 11].map((offset) => {
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const context = canvas.getContext('2d', {
                willReadFrequently: true,
              }),
              image = context.createImageData(width, height)
            for (let p = 0; p < width * height; p++) {
              const value = constant
                ? offset
                  ? 128
                  : 255
                : (p * 37 + Math.floor(p / width) * 17 + offset) % 256
              image.data[p * 4] = value
              image.data[p * 4 + 1] = value
              image.data[p * 4 + 2] = value
              image.data[p * 4 + 3] = 255
            }
            context.putImageData(image, 0, 0)
            return { canvas, context }
          })
        }
        const constant = canvases(64, 64, true),
          c1 = (0.01 * 255) ** 2,
          expected = (2 * 255 * 128 + c1) / (255 ** 2 + 128 ** 2 + c1),
          constantDiagnostic = { expected }
        for (const [id, api] of Object.entries(instances)) {
          api.setImage(constant[0].canvas, constant[1].canvas, {
            useSimd: id === 'simd',
          })
          const r = api.mssim({ useSimd: id === 'simd' })
          constantDiagnostic[id] = {
            ...r,
            absoluteMeanRgbError: Math.abs(
              (r.mssimR + r.mssimG + r.mssimB) / 3 - expected
            ),
          }
        }
        for (const [width, height] of [
          [128, 96],
          [512, 384],
        ]) {
          const [a, b] = canvases(width, height)
          const read = ({ canvas, context }) =>
            context.getImageData(0, 0, canvas.width, canvas.height)
          const profiles = {
            'before-fast': () =>
              old(read(a), read(b), { ssim: 'fast', downsample: false }),
            'after-fast': () =>
              current(read(a), read(b), { ssim: 'fast', downsample: false }),
            'before-original': () =>
              old(read(a), read(b), { ssim: 'original', downsample: false }),
            'after-original': () =>
              current(read(a), read(b), {
                ssim: 'original',
                downsample: false,
              }),
          }
          for (const [id, api] of Object.entries(instances))
            profiles[`wasm-${id}`] = () => {
              api.setImage(a.canvas, b.canvas, { useSimd: id === 'simd' })
              const r = api.mssim({ useSimd: id === 'simd' })
              return {
                mssim: (r.mssimR + r.mssimG + r.mssimB) / 3,
                channels: r,
              }
            }
          const samples = Object.fromEntries(
              Object.keys(profiles).map((id) => [id, []])
            ),
            scores = {}
          const run = (id) => {
            const r = profiles[id]()
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
            sink +=
              r.mssim +
              (r.ssim_map
                ? r.ssim_map.data[seed % r.ssim_map.data.length]
                : r.channels.mssimA)
            return r.mssim
          }
          for (const id of Object.keys(profiles)) {
            scores[id] = run(id)
            if (!Number.isFinite(scores[id]))
              throw Error('Nonfinite Canvas score')
            for (let n = 0; n < warmups; n++) run(id)
          }
          for (const mode of ['fast', 'original'])
            if (
              Math.abs(scores[`before-${mode}`] - scores[`after-${mode}`]) >
              1e-12
            )
              throw Error('Candidate mean drift')
          const ids = Object.keys(profiles)
          for (let round = 0; round < rounds; round++)
            for (let n = 0; n < count; n++) {
              for (let p = 0; p < ids.length; p++) {
                const id = ids[(p + round + n) % ids.length],
                  start = performance.now()
                run(id)
                samples[id].push(performance.now() - start)
              }
            }
          rows.push({
            width,
            height,
            scores,
            medianMs: Object.fromEntries(
              Object.entries(samples).map(([id, s]) => [id, median(s)])
            ),
            samplesMs: samples,
          })
        }
        if (!Number.isFinite(sink)) throw Error('Nonfinite Canvas sink')
        return { initializationMs, constantDiagnostic, results: rows }
      },
      {
        before: `data:text/javascript;base64,${before.toString('base64')}`,
        after: `data:text/javascript;base64,${after.toString('base64')}`,
        quick: values.quick,
      }
    )
    results.push({ engine: name, version: browser.version(), ...result })
    process.stderr.write(`${name}: Canvas/WASM comparisons passed\n`)
  } finally {
    await browser.close()
  }
}
assert.equal(results.length, 3)
const lock = await readFile(new URL('package-lock.json', import.meta.url))
const report = {
  date: new Date().toISOString(),
  node: process.version,
  library: {
    name: '@dannadori/image-score-js',
    version: require('@dannadori/image-score-js/package.json').version,
  },
  protocol: {
    rounds: values.quick ? 1 : 3,
    samplesPerRound: values.quick ? 5 : 12,
    warmups: values.quick ? 3 : 8,
    timing:
      'public Canvas APIs; getImageData/copies/grayscale/filtering/results included, source drawing/import/init excluded',
    inputs: 'opaque replicated-gray RGB canvases',
    outputs:
      'SSIM.js valid numeric maps; WASM per-channel full-image scores, mean RGB reported, alpha excluded from mean',
    wasmAdapter:
      'initialization-only base64 Buffer.from shim; dedicated scalar/SIMD entry points, no user-agent override',
    precision:
      'WASM uses float32/per-channel reflected-border processing; scores are not asserted equal to SSIM.js',
    note: 'Shared page, rotating profiles, observed results; separate from the isolated Node protocol',
  },
  source: {
    beforeSha256: createHash('sha256').update(before).digest('hex'),
    packageVersion: '5.0.0 (historical fixture)',
    bundleSha256: createHash('sha256').update(after).digest('hex'),
    benchmarkLockSha256: createHash('sha256').update(lock).digest('hex'),
    harnessSha256: createHash('sha256')
      .update(await readFile(new URL(import.meta.url)))
      .digest('hex'),
  },
  bundleBytes: {
    wasmComparator: library.outputFiles[0].contents.length,
    candidate: after.length,
  },
  results,
}
const json = JSON.stringify(report, null, 2) + '\n'
if (values.output) await writeFile(values.output, json)
else process.stdout.write(json)
