/** Summarize isolated experiments without overwriting released benchmark claims. */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
const root = new URL('../', import.meta.url),
  base = new URL('benchmarks/precision/', root)
const read = async (path) =>
  JSON.parse(await readFile(new URL(path, base), 'utf8'))
const accuracy = await read('results/accuracy.json'),
  timing = await read('results/timing.json'),
  build = await read('generated/build.json')
let browser
try {
  browser = await read('results/browser.json')
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
for (const report of [accuracy, timing, ...(browser ? [browser] : [])])
  for (const [path, hash] of Object.entries(report.source))
    assert.equal(
      createHash('sha256')
        .update(await readFile(new URL(path, root)))
        .digest('hex'),
      hash,
      `Stale source: ${path}`
    )
assert.equal(timing.protocol.rounds, 3)
assert.equal(timing.protocol.samplesPerRound, 12)
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
const published = JSON.parse(
  await readFile(
    new URL('spec/samples/reference/author-scores.json', root),
    'utf8'
  )
).pairs
const publishedRecords = accuracy.records.filter((r) => r.group === 'published')
assert.equal(publishedRecords.length, published.length)
published.forEach((row, i) => {
  assert.equal(publishedRecords[i].id, row.file)
  assert.equal(publishedRecords[i].authorScore, row.score)
})
for (const [id, stats] of Object.entries(accuracy.stats)) {
  const errors = accuracy.records.map((r) =>
    Math.abs(r.scores[id] - r.baseline)
  )
  assert.equal(stats.maxMeanError, Math.max(...errors), id + ' mean aggregate')
  assert.equal(
    stats.meanAbsoluteError,
    errors.reduce((a, b) => a + b, 0) / errors.length,
    id + ' mean error'
  )
  assert.equal(
    stats.maxAuthorError,
    Math.max(
      ...publishedRecords.map((r) => Math.abs(r.scores[id] - r.authorScore))
    ),
    id + ' author aggregate'
  )
}
const original = JSON.parse(
  await readFile(
    new URL('docs/benchmarks/comparison-node24.json', root),
    'utf8'
  )
)
assert.equal(
  createHash('sha256')
    .update(
      await readFile(new URL('benchmarks/competitors/fixtures.mjs', root))
    )
    .digest('hex'),
  original.source.harnessSha256['fixtures.mjs']
)
const inputHashes = new Map(
  original.summary[0].results.map((r) => [r.fixture, r.inputSha256])
)
assert.equal(timing.runs.length, timing.summary.length * 3)
for (const profile of timing.summary) {
  const runs = timing.runs.filter((r) => r.id === profile.id)
  assert.deepEqual(runs.map((r) => r.round).sort(), [0, 1, 2])
  for (const result of profile.results) {
    const raw = runs.map((r) =>
      r.results.find((v) => v.fixture === result.fixture)
    )
    for (const row of raw) {
      assert.equal(row.sha256, inputHashes.get(result.fixture))
      assert.equal(row.samplesMs.length, 12)
      assert(row.samplesMs.every((v) => Number.isFinite(v) && v >= 0))
      assert(row.batch >= 1 && row.batch <= 32)
      assert.equal(row.medianMs, median(row.samplesMs))
    }
    assert.equal(
      result.medianMs,
      median(raw.flatMap((r) => r.samplesMs)),
      profile.id + ' median'
    )
  }
}
const by = Object.fromEntries(timing.summary.map((p) => [p.id, p])),
  baseline = by.baseline.results
const f = (n) => (n === 0 ? '0' : n.toExponential(2)),
  ms = (n) => n.toFixed(2),
  ratio = (p) => p.results.map((r, i) => baseline[i].medianMs / r.medianMs),
  range = (p) =>
    `${Math.min(...ratio(p)).toFixed(2)}–${Math.max(...ratio(p)).toFixed(2)}×`
const table = [
  '| Experiment | Warm speed vs current default | Largest mean drift | Largest local-map drift | Output / workload |',
  '| --- | ---: | ---: | ---: | --- |',
  ...timing.summary.map((p) => {
    const a = accuracy.stats[p.id]
    return `| ${p.id} | ${range(p)} | ${f(a.maxMeanError)} | ${p.contract.includes('score only') ? '—' : f(a.maxMapError)} | ${p.contract} |`
  }),
].join('\n')
const geometricSpeed = (p) =>
  Math.exp(
    ratio(p).reduce((sum, value) => sum + Math.log(value), 0) / p.results.length
  )
const ordinary = timing.summary
  .filter(
    (p) =>
      p.contract === 'fresh numeric map' &&
      accuracy.stats[p.id].maxMeanError === 0 &&
      accuracy.stats[p.id].maxMapError === 0
  )
  .sort((a, b) => geometricSpeed(b) - geometricSpeed(a))[0]
const headline = `The strongest measured exact ordinary-number-map configuration on this host is **${ordinary.id}** (${range(ordinary)} across the seven fixtures). This ranking uses the geometric mean of per-fixture speedups, not a universal performance guarantee. Owned typed maps, score-only output and fixed references are separate contracts below. All exact variants retain the current published-author precision; approximations are unnecessary to obtain the demonstrated exact-result gains.`
const scoreTable = [
  '| Score-only configuration | 256×256 noise | 1080p UI | Largest mean drift |',
  '| --- | ---: | ---: | ---: |',
  ...[
    'score-only',
    'cached-score',
    'wasm-score64',
    'wasm-cached-score64',
    'wasm-score32',
  ].map(
    (id) =>
      `| ${id} | ${ms(by[id].results[1].medianMs)} ms | ${ms(by[id].results[6].medianMs)} ms | ${f(accuracy.stats[id].maxMeanError)} |`
  ),
].join('\n')
const combinationDiagram = [
  '```mermaid',
  'flowchart TD',
  '  A[Author-reference Gaussian] --> B[Fused preparation and reusable workspace]',
  '  B --> C[Float64 SIMD]',
  '  C --> D[Indexed number-array map]',
  '  C --> E[Owned Float64 map]',
  '  C --> F[Score only]',
  '  C --> G[Cache reference pixels and two moments]',
  '  G --> H[Indexed number-array map]',
  '  G --> I[Owned Float64 map]',
  '  G --> J[Score only]',
  '```',
].join('\n')
const detailed = [
  '| Experiment | 256×256 noise | 1024×768 UI | 1080p UI |',
  '| --- | ---: | ---: | ---: |',
  ...timing.summary.map(
    (p) =>
      `| ${p.id} | ${[1, 3, 6].map((i) => ms(p.results[i].medianMs) + ' ms').join(' | ')} |`
  ),
].join('\n')
const exact = Object.entries(accuracy.stats)
  .filter(([, s]) => s.maxMeanError === 0 && s.maxMapError === 0)
  .map(([id]) => id)
const author = Math.max(
  ...Object.values(accuracy.stats)
    .filter((s) => s.maxMeanError === 0 && s.maxMapError === 0)
    .map((s) => s.maxAuthorError)
)
const chosen = [
  'workspace',
  'typed-map',
  'cached-reference',
  'wasm-simd64',
  'wasm-indexed64',
  'wasm-typed64',
  'wasm-score64',
  'wasm-cached-typed64',
  'wasm-cached-indexed64',
  'wasm-cached-score64',
]
const browserLines = browser
  ? [
      '| Engine | Experiment | Speed range vs engine baseline | Largest synthetic map drift |',
      '| --- | --- | ---: | ---: |',
      ...browser.results.flatMap((engine) =>
        chosen.map((id) => {
          const rows = engine.rows.filter((r) => r.width >= 256),
            speed = rows.map(
              (r) =>
                r.profiles.find((p) => p.id === 'baseline').medianMs /
                r.profiles.find((p) => p.id === id).medianMs
            ),
            error = Math.max(
              ...rows.map(
                (r) => r.profiles.find((p) => p.id === id).maxMapError
              )
            )
          return `| ${engine.engine} ${engine.version} | ${id} | ${Math.min(...speed).toFixed(2)}–${Math.max(...speed).toFixed(2)}× | ${f(error)} |`
        })
      ),
    ].join('\n')
  : 'Browser measurements were not completed.'
const initRows = await Promise.all(
  ['wasm-scalar64', 'wasm-simd64', 'wasm-simd32', 'wasm-cached64'].map(
    async (id) => {
      const p = by[id],
        b = build.builds.find(
          (b) =>
            b.id ===
            {
              'wasm-scalar64': 'scalar64',
              'wasm-simd64': 'simd64',
              'wasm-simd32': 'simd32',
              'wasm-cached64': 'cached64',
            }[id]
        )
      const compressed = gzipSync(
        await readFile(new URL(`generated/${b.id}.wasm`, base))
      ).length
      return `| ${id} | ${b.bytes} | ${compressed} | ${ms(p.results[0].setupMs)} ms | ${ms(p.results[0].firstCallMs)} ms |`
    }
  )
)
const init = [
  '| WASM configuration | Raw bytes | Gzip bytes | First-fixture setup median | First call median |',
  '| --- | ---: | ---: | ---: | ---: |',
  ...initRows,
].join('\n')
const text = `# Precision and performance exploration

Recorded ${timing.date}. Research-only implementations; the public library and its default are unchanged.

${headline}

## What was tested

${timing.summary.length} configurations on seven existing comparison fixtures, using ${timing.protocol.rounds} isolated Node processes per configuration and rotating process order. Each process performs eight warmups and twelve batched samples per fixture; medians combine all 36 samples. Input hashes, raw samples, setup/first-call times and source fingerprints are retained in [timing data](../benchmarks/precision/results/timing.json). Fixed-profile input/options checks, preparation, filtering, pooling and owned output are included. Imports, input decoding and file reads are excluded. Cached-reference and resident-input rows do less per-call work by explicit API design; they are not drop-in one-off comparisons.

Accuracy uses all ${accuracy.publishedPairs} author-published LIVE/IVC records plus ${accuracy.adversarialPairs} synthetic flat, near-flat, impulse and contrast-reversal pairs and ${accuracy.benchmarkPairs} benchmark pairs, including factor-3 scaling, checking complete maps and input mutation. The frozen current JavaScript default is the map oracle; independent published values are the mean-score oracle. The 16,777,216 byte RGB combinations were also checked separately for exact LUT/rounding agreement. See [accuracy data](../benchmarks/precision/results/accuracy.json) and the recorded build flags.

These are fixed-default prototypes: 11-pixel Gaussian, sigma 1.5, default constants, MATLAB gray and Wang scaling. They do not implement the complete public options/error contract. Any public integration needs fallback/custom-option handling and further compatibility checks.

## Impact and precision

Speed above 1× is faster. Bounds below are observed maxima on the evaluated data, not universal error guarantees.

${table}

All exact configurations (${exact.join(', ')}) produced bit-identical mean scores and all available map values on the evaluated pairs. Their maximum published-author error is ${f(author)}, inherited from the current implementation. Score-only rows cannot establish map equality because they do not return a map.

The data separates several numerical choices: mixed-inputs stores fractional downsampled samples as Float32; mixed-rows rounds horizontal moment rows; mixed-both does both. SIMD32 uses Float32 prepared samples, weights, moments and local arithmetic with Float64 mean accumulation. Truncated9 renormalizes nine taps, keeping the original 11-window centers/output geometry, so its differences reflect support changes rather than extra output locations.

## Absolute warm timings

${detailed}

![Measured exact-result alternatives with different ownership and reuse contracts](assets/precision-speed.svg)

The baseline is remeasured in this experiment; do not divide timings from earlier studies to claim before/after speedups. Shared-host load, GC and JIT behavior affect results.

## How the changes combine

${combinationDiagram}

- **combined** = fused MATLAB/box preparation + statically unrolled 11-tap filtering + mean accumulation during map creation.
- **workspace** adds reusable prepared-image and moment buffers, while returning a fresh number array. **typed-map** adds a fresh owned Float64Array; **score-only** omits the returned map. Buffer reuse never permits overwriting a previously returned result.
- **cached-reference** additionally stores immutable prepared reference samples and their two filtered moments. Every comparison still prepares the new image and recomputes its three changing moments. **cached-score** combines that with score-only output. Reference setup and cache storage are reported separately.
- **wasm-simd64** combines a persistent instance, reusable linear memory, fused preparation and explicit two-lane Float64 SIMD. Both RGBA copies and conversion to an owned JavaScript number array are timed. **wasm-typed64** instead copies to an owned Float64Array; **wasm-score64** returns the scalar only.
- **wasm-indexed64** retains the ordinary number-array output but uses indexed readback instead of iterator-based Array.from conversion. **wasm-cached-indexed64** adds reference caching. This adapter change preserves the mathematical calculation and the output type.
- **wasm-cached64**, **wasm-cached-typed64** and **wasm-cached-score64** add prepared-reference/two-moment caching to the actual Float64 SIMD implementation. Their combined gains are measured directly; individual speedup factors must not be multiplied.
- **wasm-resident64** removes repeated RGBA copies for already-resident, unchanged input buffers. This is a diagnostic for a different input contract, not the ordinary caller-buffer API.

Cached JS uses approximately one prepared Float64 reference plane plus two Float64 filtered planes, in addition to transient workspace. WASM memory holds input copies, prepared samples, scratch, optional caches and output, grows by pages, and persists at its high-water mark. This exchanges allocation/GC pressure for retained memory. Async concurrency and changing references require independent contexts or explicit invalidation.

## When only the final score matters

The user's preferred direction is to prioritize the mean score and make ancillary output optional. The exact score-only paths evaluate all the same local windows and pool in the same order; they do not sample fewer windows or approximate SSIM. Omitting the map avoids allocating/writing/copying its output. The prototype still needs moment scratch buffers to calculate the score.

${scoreTable}

Keeping the familiar result object with \`mssim\` while making \`ssim_map\` opt-in can preserve score consumers. Changing the scalar result's wrapper or removing a tiny timing field is unlikely to deliver the gains associated with removing a large map. Map generation should remain available for diagnostics and internal full-map validation. The JavaScript score-only prototype also combines a different preparer/filter and regresses on some fixtures; its numbers do not isolate the cost of dropping a map alone. The matched SIMD full-map versus score-only rows show the actual combined implementation tradeoff. No public API/default is changed by this research.

## Initialization and payload

${init}

WASM compile/instantiate and cache setup are outside warm timings and separately recorded. First call includes initial scratch/memory growth. Input file fetching and network transfer are not measured. A few tiny one-off comparisons may not amortize these costs. The compiler is Clang 19.1.7, with no fast-math and floating-point contraction disabled; scalar vectorization is disabled for the scalar control. The optional WASM prototypes are absent from the npm consumer package.

## Browser checks and timing

${browserLines}

Browser measurements use three rotated rounds, eight warmups and twelve batched samples per round (8-ms target, at most 32 calls/sample), with a fresh page per implementation per round on synthetic 64/256/513-sized images. Very small timer-resolution-sensitive cases are retained in raw data and excluded from the speed-range table. Node accuracy covers the full author corpus; browser checks cover the stated synthetic fixtures, not the full corpus or actual Safari. They are library-kernel tests, not a visual demo review.

## Recommendation

Prioritize measured exact variants for the ordinary API. Reusable contexts, fixed-reference caching, typed maps and score-only calls are distinct ergonomic/API decisions with different ownership and setup costs. Float64 SIMD can be evaluated as an opt-in asset with a synchronous JavaScript fallback. Approximate variants need explicit tolerances for both mean and map error and application-level threshold review; average accuracy or speed alone is insufficient. Keep the author-faithful default free of silent support/precision changes.

## Reproduce

From the source checkout, with the built baseline and existing development dependencies:

\`\`\`sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
\`\`\`

The WebKit wrapper variables are only for this host; ordinary environments use installed Playwright engines. Regenerating kernels or rebuilding WASM changes source fingerprints and requires new validation/measurements. Use \`generate.mjs\` and \`build-wasm.mjs\`, with \`SSIM_CLANG\` and \`SSIM_WASM_LD\` pointing to a Clang/wasm-ld toolchain; no system install or production dependency is required. All work is local; nothing was pushed or published.
`
await writeFile(new URL('docs/Precision-performance.md', root), text)
console.log('Wrote docs/Precision-performance.md from matching evidence')
