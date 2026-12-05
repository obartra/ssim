import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { format, resolveConfig } from 'prettier'
import { hash } from '../benchmarks/applications/fixtures.mjs'
import { spearman } from '../benchmarks/applications/ranks.mjs'
const root = new URL('../', import.meta.url)
const bytes = await readFile(
    new URL('benchmarks/applications/results/quality-variants.json', root)
  ),
  raw = JSON.parse(bytes)
const analysis = JSON.parse(
  await readFile(
    new URL('benchmarks/applications/results/quality-analysis.json', root)
  )
)
assert.equal(analysis.inputSha256, hash(bytes))
assert.equal(
  analysis.analysisSha256,
  hash(await readFile(new URL('scripts/analyze-application-quality.py', root)))
)
for (const [path, expected] of Object.entries(raw.source))
  assert.equal(
    hash(await readFile(new URL(path, root))),
    expected,
    path + ' changed'
  )
const previous = JSON.parse(
  await readFile(new URL('docs/benchmarks/author-opinion.json', root))
)
for (const corpus of ['LIVE', 'IVC']) {
  const all = raw.rows.filter((r) => r.corpus.startsWith(corpus))
  assert.equal(all.length, corpus === 'LIVE' ? 779 : 185)
  const rows = all.filter((r) =>
      Object.values(r.scores).every((v) => v !== null)
    ),
    result = analysis.results[corpus]
  assert.equal(rows.length, result.commonFiniteRecords)
  for (const id of Object.keys(raw.profiles)) {
    const available = all.filter((r) => r.scores[id] !== null)
    assert.equal(result.availableSpearman[id].records, available.length)
    assert(
      Math.abs(
        spearman(
          available.map((r) => r.scores[id]),
          available.map((r) => (corpus === 'LIVE' ? -r.opinion : r.opinion))
        ) - result.availableSpearman[id].spearman
      ) < 1e-14
    )
    assert.equal(
      result.nonfiniteByProfile[id],
      all.filter((r) => r.scores[id] === null).length
    )
    assert(
      Math.abs(
        spearman(
          rows.map((r) => r.scores[id]),
          rows.map((r) => (corpus === 'LIVE' ? -r.opinion : r.opinion))
        ) - result.spearman[id]
      ) < 1e-14
    )
  }
  assert(
    Math.abs(
      spearman(
        all.map((r) => r.scores.author),
        all.map((r) => (corpus === 'LIVE' ? -r.opinion : r.opinion))
      ) - previous.opinionCorrelations[corpus].gaussian.spearman
    ) < 1e-14
  )
}
const labels = {
  author: 'SSIM.js canonical Gaussian',
  'native-ms': 'BlazeDiff Rust MS-SSIM',
  'native-lab': 'BlazeDiff Rust Lab / chroma .25',
  'native-lab-mad': 'Same Lab profile + MAD pooling',
}
const table = [
  '| Fixed metric | LIVE Spearman | IVC Spearman |',
  '| --- | ---: | ---: |',
  ...Object.keys(raw.profiles).map(
    (id) =>
      `| ${labels[id]} | ${analysis.results.LIVE.spearman[id].toFixed(6)} | ${analysis.results.IVC.spearman[id].toFixed(6)} |`
  ),
].join('\n')
const availableTable = [
  '| Fixed metric | LIVE Spearman (records) | IVC Spearman (records) |',
  '| --- | ---: | ---: |',
  ...Object.keys(raw.profiles).map(
    (id) =>
      `| ${labels[id]} | ${['LIVE', 'IVC']
        .map((c) => {
          const v = analysis.results[c].availableSpearman[id]
          return `${v.spearman.toFixed(6)} (${v.records})`
        })
        .join(' | ')} |`
  ),
].join('\n')
const intervals = [
  '| Delta from canonical SSIM | LIVE paired content interval | IVC paired content interval |',
  '| --- | ---: | ---: |',
  ...Object.keys(raw.profiles)
    .filter((id) => id !== 'author')
    .map(
      (id) =>
        `| ${labels[id]} | ${['LIVE', 'IVC'].map((c) => analysis.results[c].pairedContentBootstrapDelta95[id].map((x) => x.toFixed(4)).join(' to ')).join(' | ')} |`
    ),
].join('\n')
const coverage = [
  '| Dataset | All records | Common finite records | Content groups |',
  '| --- | ---: | ---: | ---: |',
  ...['LIVE', 'IVC'].map((c) => {
    const r = analysis.results[c]
    return `| ${c} | ${r.records} | ${r.commonFiniteRecords} | ${r.contentGroups} |`
  }),
].join('\n')
const failures = Object.entries(raw.profiles)
  .map(
    ([id]) =>
      `${labels[id]}: LIVE ${analysis.results.LIVE.nonfiniteByProfile[id]}, IVC ${analysis.results.IVC.nonfiniteByProfile[id]}`
  )
  .join('; ')
const text = `# Can a different structural metric rank quality better?

This study ran four fixed metric configurations locally on all 964 distorted LIVE/IVC image records already supplied with this repository. This explores whether multi-scale evaluation, explicit chroma and different pooling merit a separate optional quality metric. It does not modify SSIM.js's author-reference score or establish a new metric's mathematical conformance.

## Measured quality ranking

Higher Spearman means stronger ranking agreement with existing human ratings. LIVE DMOS is negated; IVC MOS is used directly. These are measured predictions and recalculated ranks, not correlations quoted from a package author.

Full available-sample correlations, with coverage stated per metric:

${availableTable}

The MAD profile fails on 21 LIVE records. For an identical-record comparison across all four profiles, the following table restricts LIVE to the 758 records where every profile is finite. **The canonical full-LIVE correlation remains 0.947904; the lower subset value is not a library regression.** Bootstrap intervals below refer to this common subset.

${table}

${coverage}

Nonfinite outputs by profile: ${failures}. Correlations use the same finite subset across all four profiles within each dataset. The canonical baseline is also checked independently on every original record against its published value, and its full-dataset correlations match the preceding reference report.

### Uncertainty from source content

Five hundred paired source-content bootstrap samples, seed 20261129, produce these descriptive 95% delta intervals:

${intervals}

These are conditional on the four fixed metric choices, not simultaneous intervals, new human judgments or confirmation on a new dataset. No metric was fitted and no chroma weight or pooling parameter was tuned after observing this run. Existing LIVE/IVC images have already informed earlier research, so they cannot serve as an untouched external confirmation. Content-group counts, finite exclusions and raw predictions remain visible.

## Exactly what changed between profiles

- **Canonical SSIM.js:** current author Gaussian default, unchanged, recomputed for every image and checked against published means within 1e-10.
- **Pinned Rust MS-SSIM:** public five-scale default from @blazediff/ssim-native ${raw.nativeVersion}, with its default product pooling/weights.
- **Lab/chroma:** the same package's perceptual pipeline, explicit Lab color, chroma weight .25 and mean pooling; other settings are public defaults.
- **Lab/MAD:** the same Lab/chroma profile with MAD pooling and deviation weight 1.

The external pipelines differ in preparation, precision, scale handling, channel combination and pooling. A correlation difference cannot be attributed to any one knob as a controlled causal effect. The chroma weight .25 is a fixed exploratory choice, not a recommended or universally calibrated value. These scores are different algorithms and cannot replace the authors' mean SSIM while claiming identical results.

## Implications for the library

Preserve canonical SSIM and its published-reference tests as a clear contract. Regional map diagnostics already offer a measurable improvement for the planted local-defect task in [the application study](Applications.md), without changing local SSIM calculations. They also perform worse than the mean on the constructed duplicate task, so different application policies should stay explicit.

Treat multi-scale/color-aware quality as a separate optional algorithm only if it earns its cost on independent data and has a validated mathematical reference. A credible adoption gate includes per-distortion results and source-group validation on KADID-10k or BAPPS; the learned model's earlier LIVE gain and IVC regression already demonstrate why optimizing one corpus is insufficient. Performance, initialization, bundle size and RGB/alpha/color-management behavior must be measured as complete public calls before shipping.

The user-facing core remains zero-dependency JavaScript. No Rust/native dependency, learned model, chroma weight, new pooling default or public API was added by this experiment. Per-call times in raw data include complete decoded-RGBA calls but are diagnostics, not an isolated throughput comparison. [Existing performance evidence](Rust-changing-images.md) remains separate.

## Reproduce and inspect

Use the existing root/private comparator installs and the pinned NumPy/SciPy analysis environment in [reference requirements](../generate/reference-requirements.txt).

\`\`\`sh
node benchmarks/applications/quality-variants.mjs
python scripts/analyze-application-quality.py
node scripts/report-application-quality.mjs
\`\`\`

[Raw predictions, encoded/decoded hashes and fixed options](../benchmarks/applications/results/quality-variants.json); [correlations and paired bootstrap](../benchmarks/applications/results/quality-analysis.json). Sources and the native binary are hashed before/after the run; report generation verifies them again and independently recalculates Spearman in JavaScript against SciPy's results. Dataset use does not add those images to consumer packages or alter their existing provenance.
`
await writeFile(
  new URL('docs/Quality-directions.md', root),
  await format(text, {
    ...(await resolveConfig(
      new URL('docs/Quality-directions.md', root).pathname
    )),
    parser: 'markdown',
  })
)
console.log('Verified and wrote fixed-quality-variant results')
