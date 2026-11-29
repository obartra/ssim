/** Regenerate scoped fidelity claims only from matching full reference/timing evidence. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { validateTimings, validateReferenceScores } from './evidence.mjs'
import { getOptions } from '../../dist/index.mjs'
const root = new URL('../../', import.meta.url)
const read = (path) => readFile(new URL(path, root))
const hash = (b) => createHash('sha256').update(b).digest('hex')
const fixture = JSON.parse(
  await read('spec/samples/reference/author-scores.json')
)
const refBytes = await read('docs/benchmarks/author-reference-node24.json')
const ref = JSON.parse(refBytes),
  opinion = JSON.parse(await read('docs/benchmarks/author-opinion.json'))
const timing = JSON.parse(await read('docs/benchmarks/comparison-node24.json'))
const conformance = JSON.parse(
  await read('docs/benchmarks/analytical-conformance-node24.json')
)
const bundleHash = hash(await read('dist/index.mjs'))
assert.equal(ref.bundleSha256, bundleHash, 'reference data is stale')
assert.equal(timing.source.bundleSha256, bundleHash, 'timing data is stale')
assert.equal(
  ref.fixtureSha256,
  hash(await read('spec/samples/reference/author-scores.json'))
)
assert.equal(
  ref.harnessSha256,
  hash(await read('scripts/validate-reference.mjs'))
)
assert.equal(
  ref.competitorLockSha256,
  hash(await read('benchmarks/competitors/package-lock.json'))
)
assert.equal(opinion.sourceSha256, hash(refBytes), 'opinion analysis is stale')
assert.equal(ref.results.length, 1167)
assert.equal(ref.protocol.competitors, true)
validateReferenceScores(ref, fixture)
validateTimings(timing)
assert.deepEqual(
  ref.protocol.profile,
  getOptions({ ssim: 'gaussian' }),
  'Canonical profile differs'
)
assert.deepEqual(
  ref.profileSettings.gaussian,
  ref.protocol.profile,
  'Canonical settings differ'
)
for (const [path, expected] of Object.entries(ref.sourceHashes))
  assert.equal(hash(await read(path)), expected, path)
for (const path of [
  'scripts/validate-reference.mjs',
  'spec/samples/reference/author-scores.json',
  'benchmarks/competitors/adapters.mjs',
  'benchmarks/competitors/package-lock.json',
])
  assert(ref.sourceHashes[path], `Missing reference fingerprint: ${path}`)
assert.equal(
  opinion.analysisScriptSha256,
  hash(await read('scripts/analyze-reference.py')),
  'Opinion analysis script changed'
)
assert.equal(
  opinion.requirementsSha256,
  hash(await read('generate/reference-requirements.txt')),
  'Opinion analysis requirements changed'
)
for (const [corpus, count] of [
  ['LIVE', 779],
  ['IVC', 185],
]) {
  const rows = opinion.opinionCorrelations[corpus]
  assert.equal(rows.author.pairs, count)
  for (const name of ['author', ...ref.profiles]) {
    const row = rows[name]
    assert.equal(row.pairs, count)
    for (const field of ['spearman', 'kendallTauB'])
      assert(
        Number.isFinite(row[field]) && Math.abs(row[field]) <= 1,
        'Invalid opinion correlation'
      )
  }
}
for (const [path, expected] of Object.entries(ref.sourceFiles))
  assert.equal(hash(await read(path)), expected, path)
for (const [index, row] of ref.results.entries()) {
  const expected = fixture.pairs[index]
  assert.equal(row.file, expected.file)
  assert.equal(row.reference, expected.reference)
  assert.equal(row.score, expected.score)
  assert(
    Math.abs(row.scores.gaussian - row.score) < ref.protocol.authorTolerance
  )
}
assert.equal(conformance.source.bundleSha256, bundleHash)
assert.equal(
  conformance.source.adapterSha256,
  hash(await read('benchmarks/competitors/adapters.mjs'))
)
assert.equal(
  conformance.source.lockSha256,
  hash(await read('benchmarks/competitors/package-lock.json'))
)
assert.equal(
  conformance.source.harnessSha256,
  hash(await read('scripts/validate-conformance.mjs'))
)
assert.deepEqual(
  conformance.results.map((r) => r.case),
  ['identity', 'constant-luminance-change', 'contrast-reversal']
)
for (const test of conformance.results) {
  assert(test.profiles.every((p) => Number.isFinite(p.score)))
  const actual = test.profiles.find((p) => p.profile === 'ssim-author')
  assert(
    typeof test.expected === 'number'
      ? Math.abs(actual.score - test.expected) < 1e-10
      : actual.score < 0
  )
}
for (const corpus of ['LIVE', 'IVC'])
  for (const field of ['spearman', 'kendallTauB'])
    assert(
      Math.abs(
        opinion.opinionCorrelations[corpus].gaussian[field] -
          opinion.opinionCorrelations[corpus].author[field]
      ) < 1e-12,
      'Canonical opinion correlation no longer reproduces the published baseline'
    )
const labels = {
  gaussian: 'SSIM.js author Gaussian',
  'fast-legacy': 'SSIM.js legacy fast',
  'original-legacy': 'SSIM.js historical original',
  'weber-legacy': 'SSIM.js Weber',
  'bezkrovny-legacy': 'SSIM.js Bezkrovny',
  'blaze-gaussian': 'BlazeDiff JS Gaussian',
  'native-gaussian': 'BlazeDiff Rust Gaussian',
  'ssim-grey': 'ssim-grey',
  fourbit: '4bitlabs',
  'image-ssim': 'image-ssim',
  'blaze-sparse': 'BlazeDiff default CoV',
}
let doc = await readFile(new URL('docs/Reference-fidelity.md', root), 'utf8')
function replace(marker, lines) {
  const pattern = new RegExp(
    `<!-- ${marker}:START -->[\\s\\S]*?<!-- ${marker}:END -->`
  )
  assert(pattern.test(doc))
  doc = doc.replace(
    pattern,
    `<!-- ${marker}:START -->\n\n${lines.join('\n')}\n\n<!-- ${marker}:END -->`
  )
}
const accuracy = ref.groups.all.gaussian
const lines = [
  `All **1,167 published-score comparisons** pass. The author Gaussian profile has`,
  `maximum absolute mean-score error **${accuracy.maxAbsoluteError.toExponential(2)}**, and mean absolute error **${accuracy.meanAbsoluteError.toExponential(2)}**.`,
  `This is numerical reproduction to floating-point precision, not bitwise equality.`,
  '',
  '| Public profile | Mean absolute error | Maximum absolute error |',
  '| --- | ---: | ---: |',
]
for (const [name, row] of Object.entries(ref.groups.all))
  lines.push(
    `| ${labels[name]} | ${row.meanAbsoluteError.toPrecision(3)} | ${row.maxAbsoluteError.toPrecision(3)} |`
  )
lines.push(
  '',
  '![Score error against the published author reference](assets/reference-fidelity.svg)'
)
replace('REFERENCE_RESULTS', lines)
const ranks = [
  'The new Gaussian profile reproduces both published rank-correlation results,',
  'including the underlying full-precision coefficients:',
  '',
  '| Profile | LIVE Spearman | LIVE Kendall tau-b | IVC Spearman | IVC Kendall tau-b |',
  '| --- | ---: | ---: | ---: | ---: |',
]
for (const name of [
  'author',
  'gaussian',
  'fast-legacy',
  'weber-legacy',
  'bezkrovny-legacy',
]) {
  const l = opinion.opinionCorrelations.LIVE[name],
    i = opinion.opinionCorrelations.IVC[name]
  ranks.push(
    `| ${name === 'author' ? 'Published authors' : labels[name]} | ${l.spearman.toFixed(6)} | ${l.kendallTauB.toFixed(6)} | ${i.spearman.toFixed(6)} | ${i.kendallTauB.toFixed(6)} |`
  )
}
ranks.push(
  '',
  '[Complete analysis, including competitor correlations](benchmarks/author-opinion.json).'
)
replace('REFERENCE_OPINION', ranks)
const probes = [
  '| Analytical case | Author Gaussian | BlazeDiff default CoV | Same sparse API, mean pooling |',
  '| --- | ---: | ---: | ---: |',
]
for (const row of conformance.results) {
  const score = (id) =>
    row.profiles.find((p) => p.profile === id).score.toFixed(6)
  probes.push(
    `| ${row.case} | ${score('ssim-author')} | ${score('blaze-sparse')} | ${score('blaze-sparse-mean-control')} |`
  )
}
replace('REFERENCE_CONFORMANCE', probes)
const profiles = new Map(timing.summary.map((p) => [p.adapter, p.results]))
const candidate = profiles.get('ssim-author'),
  js = profiles.get('blaze-gaussian'),
  native = profiles.get('native-gaussian')
assert.equal(candidate.length, 7)
const ratios = candidate.map((r, i) => {
  assert.equal(r.inputSha256, js[i].inputSha256)
  assert.equal(r.inputSha256, native[i].inputSha256)
  return js[i].medianMs / r.medianMs
})
const wins = ratios.filter((r) => r > 1).length
const speed = [
  `The author Gaussian profile has lower median latency than the tested BlazeDiff`,
  `JavaScript Gaussian path on **${wins}/7 fixtures** (${Math.min(...ratios).toFixed(2)}–${Math.max(...ratios).toFixed(2)}× speedup).`,
  `These are three isolated rounds of full calls including preparation and map output.`,
  `Native Rust Gaussian is faster on **${candidate.filter((r, i) => native[i].medianMs < r.medianMs).length}/7**; preprocessing and output contracts differ.`,
  '',
  '| Gaussian profile | 256×256 noise | 1024×768 UI | 1080p UI |',
  '| --- | ---: | ---: | ---: |',
]
for (const [id, label] of [
  ['ssim-author', 'SSIM.js author Gaussian'],
  ['blaze-gaussian', 'BlazeDiff JS Gaussian'],
  ['native-gaussian', 'BlazeDiff Rust Gaussian'],
]) {
  const rows = profiles.get(id)
  speed.push(
    `| ${label} | ${[1, 3, 6].map((i) => rows[i].medianMs.toFixed(2) + ' ms').join(' | ')} |`
  )
}
speed.push(
  '',
  'Accuracy is measured on LIVE/IVC above; timing uses the seven separately described',
  '[benchmark fixtures](Comparison.md). The fastest uniform/block/pixel-count path',
  'is not a same-reference Gaussian replacement.'
)
replace('REFERENCE_SPEED', speed)
await writeFile(new URL('docs/Reference-fidelity.md', root), doc)
const resultsPath = new URL('docs/Results-Validation.md', root)
let resultsPage = await readFile(resultsPath, 'utf8')
const resultsPattern =
  /<!-- RESULTS_REFERENCE:START -->[\s\S]*?<!-- RESULTS_REFERENCE:END -->/
assert(
  resultsPattern.test(resultsPage),
  'Missing results-page reference marker'
)
const resultsSummary = [
  `A full run checks **982 LIVE records and 185 IVC distorted images**, with maximum`,
  `absolute mean-score error **${accuracy.maxAbsoluteError.toExponential(2)}**. Published MAT scores are exported unchanged;`,
  'encoded/decoded input hashes and settings are recorded. This is separate from',
  'compatibility with the old JavaScript implementation.',
  '',
  '```js',
  "const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })",
  '```',
  '',
  'This profile is new in the **unpublished 4.x candidate**. The default remains Weber.',
  'The current npm 3.5.0 release does not provide this profile.',
  '',
  '| Subjective dataset | Rated distorted images | Reproduced Spearman | Reproduced Kendall tau-b |',
  '| --- | ---: | ---: | ---: |',
  ...[
    ['LIVE', 'LIVE Release 2', 779],
    ['IVC', 'IVC', 185],
  ].map(([id, label, count]) => {
    const row = opinion.opinionCorrelations[id].gaussian
    return `| ${label} | ${count} | ${row.spearman.toFixed(6)} | ${row.kendallTauB.toFixed(6)} |`
  }),
  '',
].join('\n')
resultsPage = resultsPage.replace(
  resultsPattern,
  `<!-- RESULTS_REFERENCE:START -->\n\n${resultsSummary}\n<!-- RESULTS_REFERENCE:END -->`
)
await writeFile(resultsPath, resultsPage)
const readmePath = new URL('README.md', root)
let readme = await readFile(readmePath, 'utf8')
const summary = `The author Gaussian profile matches all **1,167 published LIVE/IVC scores** with\nmaximum mean-score error **${accuracy.maxAbsoluteError.toExponential(2)}**, and reproduces the authors' human-rating\nrank correlations. It was **${Math.min(...ratios).toFixed(2)}–${Math.max(...ratios).toFixed(2)}× faster** than the tested BlazeDiff JavaScript\nGaussian path on **${wins}/7 benchmark fixtures**. See the study for configurations and limits.`
readme = readme.replace(
  /<!-- REFERENCE_SUMMARY:START -->[\s\S]*?<!-- REFERENCE_SUMMARY:END -->/,
  `<!-- REFERENCE_SUMMARY:START -->\n\n${summary}\n\n<!-- REFERENCE_SUMMARY:END -->`
)
await writeFile(readmePath, readme)
console.log(
  'Refreshed author fidelity, opinion and speed claims from matching full reports'
)
