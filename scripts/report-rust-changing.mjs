import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { format, resolveConfig } from 'prettier'
const root = new URL('../', import.meta.url)
const data = JSON.parse(
  await readFile(
    new URL('benchmarks/precision/results/rust-changing.json', root),
    'utf8'
  )
)
const median = (v) => {
  const a = [...v].sort((a, b) => a - b)
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2
}
for (const [path, expected] of Object.entries(data.source))
  assert.equal(
    createHash('sha256')
      .update(await readFile(new URL(path, root)))
      .digest('hex'),
    expected,
    path + ' changed'
  )
assert.equal(data.protocol.rounds, 3)
assert.equal(data.protocol.samplesPerRound, 12)
assert.equal(data.summary.length, 20)
assert.equal(data.runs.length, 60)
const hashes = new Map()
for (const run of data.runs)
  for (const row of run.results) {
    assert.equal(row.samplesMs.length, 12)
    assert(row.samplesMs.every((v) => Number.isFinite(v) && v >= 0))
    assert(row.batch >= 1 && row.batch <= 32)
    assert.equal(row.medianMs, median(row.samplesMs))
    assert.equal(row.scores.length, row.expected.length)
    const key = run.mode + '/' + row.fixture
    if (hashes.has(key)) assert.deepEqual(row.poolHashes, hashes.get(key))
    else hashes.set(key, row.poolHashes)
    assert.equal(
      new Set(row.poolHashes).size,
      run.mode === 'rotating-buffer-control' ? 1 : row.pairs
    )
    if (run.mode === 'changing-pairs')
      assert.equal(new Set(row.referenceHashes).size, 8)
    if (run.mode === 'fixed-reference')
      assert.equal(new Set(row.referenceHashes).size, 1)
    const error = Math.max(
      ...row.scores.map((v, i) => Math.abs(v - row.expected[i]))
    )
    assert.equal(row.maxMeanDifference, error)
    if (run.id !== 'rust-gaussian')
      assert.equal(error, 0, run.id + ' changed scores')
  }
for (const p of data.summary) {
  const runs = data.runs.filter((r) => r.id === p.id && r.mode === p.mode)
  assert.deepEqual(runs.map((r) => r.round).sort(), [0, 1, 2])
  for (const row of p.results) {
    const raw = runs.map((r) =>
      r.results.find((x) => x.fixture === row.fixture)
    )
    assert.equal(row.medianMs, median(raw.flatMap((r) => r.samplesMs)))
    assert.equal(
      row.maxMeanDifference,
      Math.max(...raw.map((r) => r.maxMeanDifference))
    )
  }
}
const by = Object.fromEntries(
  data.summary.map((p) => [p.mode + '/' + p.id, p.results])
)
const ids = [
  'js-current',
  'js-cached',
  'wasm-score64',
  'wasm-cached-score64',
  'rust-gaussian',
]
const ms = (v) => v.toFixed(2) + ' ms'
const table = (mode) =>
  [
    '| Workload | Current JS | JS reference context | Exact SIMD | Exact SIMD reference context | Rust Gaussian |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...by[mode + '/js-current'].map(
      (r, i) =>
        `| ${r.fixture} | ${ids.map((id) => ms(by[mode + '/' + id][i].medianMs)).join(' | ')} |`
    ),
  ].join('\n')
const count = (mode, id) =>
  by[mode + '/' + id].filter(
    (r, i) => r.medianMs < by[mode + '/rust-gaussian'][i].medianMs
  ).length
const comparison = (mode, id) => {
  const ratios = by[mode + '/' + id].map(
    (r, i) => r.medianMs / by[mode + '/rust-gaussian'][i].medianMs
  )
  return `${Math.min(...ratios).toFixed(2)}–${Math.max(...ratios).toFixed(2)}× Rust's latency`
}
const ref = JSON.parse(
  await readFile(
    new URL('docs/benchmarks/author-reference-node24.json', root),
    'utf8'
  )
)
assert.equal(ref.bundleSha256, data.source['dist/index.mjs'])
const text = `# Rust comparison with changing images

Measured ${data.date} on ${data.environment.cpu}, ${data.environment.node}, ${data.environment.platform}/${data.environment.arch}. These are the project’s own API measurements of ${data.rustVersion} and the current SSIM.js JavaScript/exact research implementations, not numbers copied from library authors. The pinned Rust native binding is required; its binary hash is recorded.

## Primary case: both images change

Every call rotates to another of eight independently allocated, predecoded pairs. Within each pair, the same color shift is applied to both original inputs, retaining their original local-edit/compression differences. Each pair's contents differ from the next pair. The 1080p pool occupies about 126 MiB. This is a finite rotating working set, not an infinite unique-image stream or a guarantee of cold hardware caches.

Reference-context variants rebuild reference preparation and two Gaussian moment fields **inside the timed call** whenever the reference changes. No saved score or old reference statistics can be used for the new pair.

${table('changing-pairs')}

Exact uncached SIMD wins ${count('changing-pairs', 'wasm-score64')}/7 fixtures against Rust (${comparison('changing-pairs', 'wasm-score64')}). The reference-context version with its rebuild cost wins ${count('changing-pairs', 'wasm-cached-score64')}/7 (${comparison('changing-pairs', 'wasm-cached-score64')}). A cached-reference gain from another workload is not a universal speedup for arbitrary new pairs.

## Separate workflow: stable reference, changing comparison

The original reference remains fixed; each comparison image has a different small local edit. Cached implementations own prepared reference samples and two filtered fields. They still prepare the new comparison and recompute its three changing fields on every call. One-time reference construction is excluded from warm timing and recorded in the raw setup samples. The Rust public API used here does not expose a corresponding prepared-reference context, so its normal API is called every time.

${table('fixed-reference')}

Exact cached SIMD wins ${count('fixed-reference', 'wasm-cached-score64')}/7 fixtures against Rust (${comparison('fixed-reference', 'wasm-cached-score64')}). This is a conditional workflow benefit requiring a stable reference, not the primary default-API claim.

## Controls and interpretation

The same-pair control repeatedly supplies the original pair and the same buffers:

${table('same-pair-control')}

The rotating-buffer control copies the same original pixel contents into eight independent pairs of buffers. It helps distinguish data-address/locality effects from changed image contents. Reference contexts rebuild inside every call in this control too:

${table('rotating-buffer-control')}

Changing the pixels changes both locality and numerical workloads. Differences between modes must not be attributed solely to cache hits. The input pool generation, unique byte hashes and reference hashes are retained. An earlier exploratory pass shifted the two images independently; this final protocol preserves their local-edit relation and adds the identical-pixels/different-buffers control.

## What “warm” means

All implementations perform the comparison again on every timed call. Warm means code/instance/workspace setup has completed; it does not mean comparison results are memoized. Only the explicitly named reference contexts retain image-specific prepared data, and only the stable-reference mode benefits from retaining it across calls. Current public \`ssim(a,b)\` does not cache image results or reference statistics.

Three rounds use a fresh Node process per implementation/mode (60 processes, each running seven fixtures) and rotate process order. Each fixture has eight warmups, twelve samples per round, 8-ms target batches capped at 32, and GC outside the timer. Medians use all 36 samples. All rows are score-only, with the same original decoded RGBA bytes, nominal 11×11 Gaussian windows and default constants. Validation, preparation, ordinary input copies, filtering, pooling, allocations and required cache rebuilds are timed. Imports, decoding, pool generation and one-time setup are excluded. Recorded first-measured calls occur after correctness prechecks and are not cold-start measurements. Threading defaults are unchanged; these are wall times, not normalized CPU costs.

## Precision and independent checks

Every non-Rust implementation is checked against the current author-reference JavaScript score for every pair in the changing pools; the scores match bit for bit. Inputs are hashed before and after measurement. Raw sample medians and score-error aggregates are recomputed when producing this report. Source/binding hashes are checked before and after the run and again during report generation.

The pinned Rust public Gaussian pipeline differs in preprocessing/numerics and is not claimed to return identical SSIM scores. In the separate full 1,167-record published-score run, its maximum author-score error is ${ref.groups.all['native-gaussian'].maxAbsoluteError.toPrecision(4)}, versus ${ref.groups.all.gaussian.maxAbsoluteError.toExponential(2)} for the SSIM.js author profile. That is a reference-fidelity measurement, not a claim about the Rust language or universal perceptual quality. Independent centered-moment, negative-score and analytic constant-image tests complement the published-value checks.

## Why 11×11 is specialized

The authors' MATLAB default is \`fspecial('gaussian',11,1.5)\`; see [the preserved reference](../assets/ssim/ssim.m#L98). Other window sizes remain valid parameters and are supported by the production JavaScript. Matching their published default results specifically requires the default configuration.

The research WASM kernels use fixed 11-tap loops/ring sizes to let the compiler specialize that common case without changing any weight or window location. The production JavaScript kernel is generic; the experimental JavaScript 11-tap unrolling was not promoted because it did not consistently improve performance. A shipped compiled fast path must retain a generic implementation/fallback for custom windows, constants and preprocessing. Reducing the window size to gain speed changes the comparison configuration rather than being a fidelity-neutral implementation optimization.

## Reproduce and inspect

\`\`\`sh
node benchmarks/precision/rust-changing.mjs
node scripts/report-rust-changing.mjs
\`\`\`

Use the existing repository/private comparison dependencies and built core. [Raw runs, byte hashes, scores and setup samples](../benchmarks/precision/results/rust-changing.json) contain all four modes and the exact source snapshot. \`--quick\` is a smoke check and cannot generate this report. The research implementations remain isolated; this work makes no runtime/API change and performs no remote writes.
`
await writeFile(
  new URL('docs/Rust-changing-images.md', root),
  await format(text, {
    ...(await resolveConfig(
      new URL('docs/Rust-changing-images.md', root).pathname
    )),
    parser: 'markdown',
  })
)
console.log('Wrote independently validated changing-image Rust comparison')
