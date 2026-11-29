/** Library kernels, isolated page per implementation/round; no site/UI preview. */
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from '@playwright/test'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { snapshot, sha, median } from './shared.mjs'
const source = await snapshot('browser.mjs'),
  bytes = Object.fromEntries(
    await Promise.all(
      ['scalar64', 'simd64', 'simd32', 'cached64'].map(async (id) => [
        id,
        [
          ...(await readFile(
            new URL(`./generated/${id}.wasm`, import.meta.url)
          )),
        ],
      ])
    )
  )
const bundle = await build({
  stdin: {
    contents: "export {catalog} from './benchmarks/precision/catalog.mjs'",
    resolveDir: process.cwd(),
  },
  format: 'esm',
  platform: 'browser',
  bundle: true,
  write: false,
  target: 'es2022',
})
const moduleUrl =
    'data:text/javascript;base64,' +
    Buffer.from(bundle.outputFiles[0].contents).toString('base64'),
  results = []
const ids = [
  'baseline',
  'workspace',
  'score-only',
  'typed-map',
  'cached-reference',
  'cached-score',
  'wasm-simd64',
  'wasm-indexed64',
  'wasm-typed64',
  'wasm-score64',
  'wasm-cached64',
  'wasm-cached-indexed64',
  'wasm-cached-typed64',
  'wasm-cached-score64',
  'mixed-rows',
  'wasm-simd32',
]
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch({
      headless: true,
      ...(name === 'webkit' && process.env.SSIM_WEBKIT_EXECUTABLE
        ? { executablePath: process.env.SSIM_WEBKIT_EXECUTABLE }
        : {}),
    }),
    runs = []
  try {
    for (let round = 0; round < 3; round++)
      for (let index = 0; index < ids.length; index++) {
        const id = ids[(index + round) % ids.length],
          page = await browser.newPage()
        try {
          const rows = await page.evaluate(
            async ({ moduleUrl, bytes, id }) => {
              const { catalog } = await import(moduleUrl),
                ps = catalog(
                  Object.fromEntries(
                    Object.entries(bytes).map(([k, v]) => [
                      k,
                      new Uint8Array(v),
                    ])
                  )
                ),
                p = ps.find((p) => p.id === id),
                base = ps.find((p) => p.id === 'baseline'),
                results = []
              let seed = 1,
                sink = 0
              const observe = (r) => {
                if (!Number.isFinite(r.mssim)) throw Error('Non-finite score')
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
                sink +=
                  r.mssim +
                  (r.ssim_map.data
                    ? r.ssim_map.data[seed % r.ssim_map.data.length]
                    : 0)
              }
              for (const [width, height] of [
                [64, 64],
                [256, 256],
                [513, 515],
              ]) {
                const a = {
                    width,
                    height,
                    data: Uint8Array.from(
                      { length: width * height * 4 },
                      (_, i) =>
                        i % 4 === 3 ? 255 : (i * 37 + Math.floor(i / 17)) % 256
                    ),
                  },
                  b = {
                    ...a,
                    data: Uint8Array.from(a.data, (v, i) =>
                      i % 4 === 3 ? 255 : (v + 11) % 256
                    ),
                  },
                  expected = (await base.make(a))(a, b),
                  start = performance.now(),
                  run = await p.make(a),
                  setupMs = performance.now() - start,
                  r = run(a, b)
                let mapError = 0
                if (r.ssim_map.data)
                  for (let i = 0; i < r.ssim_map.data.length; i++)
                    mapError = Math.max(
                      mapError,
                      Math.abs(r.ssim_map.data[i] - expected.ssim_map.data[i])
                    )
                for (let i = 0; i < 8; i++) observe(run(a, b))
                const pilot = performance.now()
                observe(run(a, b))
                const batch = Math.min(
                    32,
                    Math.max(
                      1,
                      Math.ceil(8 / Math.max(0.001, performance.now() - pilot))
                    )
                  ),
                  samples = []
                for (let i = 0; i < 12; i++) {
                  const start = performance.now()
                  for (let call = 0; call < batch; call++) observe(run(a, b))
                  samples.push((performance.now() - start) / batch)
                }
                results.push({
                  width,
                  height,
                  id: p.id,
                  contract: p.contract,
                  setupMs,
                  batch,
                  samplesMs: samples,
                  meanError: Math.abs(r.mssim - expected.mssim),
                  maxMapError: mapError,
                })
              }
              if (!Number.isFinite(sink)) throw Error('Non-finite sink')
              return results
            },
            { moduleUrl, bytes, id }
          )
          for (const r of rows)
            if (!['mixed-rows', 'wasm-simd32'].includes(id)) {
              assert(r.meanError < 1e-12, `${name}/${id} mean`)
              assert(r.maxMapError < 1e-12, `${name}/${id} map`)
            }
          runs.push({ id, round, rows })
        } finally {
          await page.close()
        }
      }
    const rows = [64, 256, 513].map((width) => ({
      width,
      height: width === 513 ? 515 : width,
      profiles: ids.map((id) => {
        const samples = runs
          .filter((r) => r.id === id)
          .map((r) => r.rows.find((row) => row.width === width))
        return {
          id,
          contract: samples[0].contract,
          medianMs: median(samples.flatMap((r) => r.samplesMs)),
          samplesMs: samples.flatMap((r) => r.samplesMs),
          batches: samples.map((r) => r.batch),
          setupMs: median(samples.map((r) => r.setupMs)),
          meanError: Math.max(...samples.map((r) => r.meanError)),
          maxMapError: Math.max(...samples.map((r) => r.maxMapError)),
        }
      }),
    }))
    results.push({ engine: name, version: browser.version(), rows, runs })
    console.log('Checked', name)
  } finally {
    await browser.close()
  }
}
assert.deepEqual(await snapshot('browser.mjs'), source)
await mkdir(new URL('./results/', import.meta.url), { recursive: true })
await writeFile(
  new URL('./results/browser.json', import.meta.url),
  JSON.stringify(
    {
      date: new Date().toISOString(),
      source,
      browserBundleSha256: sha(bundle.outputFiles[0].contents),
      protocol: {
        rounds: 3,
        warmups: 8,
        samplesPerRound: 12,
        targetBatchMs: 8,
        maxBatch: 32,
        isolation: 'fresh page per implementation per round; rotated order',
        cases:
          'synthetic noise, 64/256/513; API timing includes preparation/output; startup excluded; no site UI',
      },
      results,
    },
    null,
    2
  ) + '\n'
)
