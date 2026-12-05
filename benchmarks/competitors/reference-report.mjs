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
// Rows the page shows. The raw report also holds removed algorithms and libraries with
// under 1,000 weekly npm downloads; those stay out.
const labels = {
  gaussian: 'SSIM.js Gaussian',
  'weber-legacy': 'SSIM.js Weber',
  'blaze-gaussian': 'BlazeDiff JS Gaussian',
  'native-gaussian': 'BlazeDiff Rust Gaussian',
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
  `All **1,167 published-score comparisons** pass. The Gaussian profile has`,
  `maximum absolute mean-score error **${accuracy.maxAbsoluteError.toExponential(2)}**, and mean absolute error **${accuracy.meanAbsoluteError.toExponential(2)}**.`,
  `This is numerical reproduction to floating-point precision, not bitwise equality.`,
  '',
  '| Public profile | Mean absolute error | Maximum absolute error |',
  '| --- | ---: | ---: |',
]
for (const [name, row] of Object.entries(ref.groups.all))
  if (labels[name])
    lines.push(
      `| ${labels[name]} | ${row.meanAbsoluteError.toPrecision(3)} | ${row.maxAbsoluteError.toPrecision(3)} |`
    )
lines.push(
  '',
  '![Score error against the published author reference](assets/reference-fidelity.svg)'
)
replace('REFERENCE_RESULTS', lines)
const ranks = [
  'The Gaussian profile reproduces both published rank-correlation results,',
  'including the underlying full-precision coefficients:',
  '',
  '| Profile | LIVE Spearman | LIVE Kendall tau-b | IVC Spearman | IVC Kendall tau-b |',
  '| --- | ---: | ---: | ---: | ---: |',
]
for (const name of ['author', 'gaussian', 'weber-legacy']) {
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
await writeFile(new URL('docs/Reference-fidelity.md', root), doc)
const readmePath = new URL('README.md', root)
let readme = await readFile(readmePath, 'utf8')
const [mantissa, exponent] = accuracy.maxAbsoluteError
  .toExponential(2)
  .split('e')
const summary = `**The authors’ numbers.** The default Gaussian algorithm matches all 1,167 scores the SSIM authors published, to within ${mantissa} × 10<sup>−${Math.abs(exponent)}</sup>, and reproduces their agreement with human ratings. [Read the research](https://obartra.github.io/ssim/research.html).`
readme = readme.replace(
  /<!-- REFERENCE_SUMMARY:START -->[\s\S]*?<!-- REFERENCE_SUMMARY:END -->/,
  `<!-- REFERENCE_SUMMARY:START -->\n\n${summary}\n\n<!-- REFERENCE_SUMMARY:END -->`
)
await writeFile(readmePath, readme)
console.log(
  'Refreshed author fidelity, opinion and speed claims from matching full reports'
)
