import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { format, resolveConfig } from 'prettier'
import { hash } from '../benchmarks/applications/fixtures.mjs'
import {
  analyzeTask,
  analyzeCodec,
  median,
} from '../benchmarks/applications/analyze.mjs'
const root = new URL('../', import.meta.url)
const data = JSON.parse(
  await readFile(new URL('benchmarks/applications/results/study.json', root))
)
assert.equal(data.quick, false)
assert.equal(data.rows.length, 704)
assert.equal(data.rows.filter((r) => r.task === 'screenshots').length, 320)
assert.equal(data.rows.filter((r) => r.task === 'duplicates').length, 192)
assert.equal(data.rows.filter((r) => r.task === 'codec').length, 192)
for (const [path, expected] of Object.entries(data.source))
  assert.equal(
    hash(await readFile(new URL(path, root))),
    expected,
    path + ' changed'
  )
assert.deepEqual(
  data.protocol,
  JSON.parse(
    await readFile(new URL('benchmarks/applications/protocol.json', root))
  )
)
const ids = Object.keys(data.metrics)
for (const r of data.rows) {
  assert.deepEqual(Object.keys(r.scores).sort(), [...ids].sort())
  for (const value of Object.values(r.scores)) assert(Number.isFinite(value))
  for (const samples of Object.values(r.times))
    assert(
      samples.length === 3 && samples.every((x) => Number.isFinite(x) && x >= 0)
    )
}
const sets = {
  screenshots: data.rows.filter((r) => r.task === 'screenshots'),
  screenshotsLossless: data.rows.filter(
    (r) => r.task === 'screenshots' && r.kind !== 'jpeg-99'
  ),
  duplicates: data.rows.filter((r) => r.task === 'duplicates'),
}
// Independently verify the saved classifications and pairwise AUROCs from raw scores.
for (const [name, rows] of Object.entries(sets)) {
  const summary = data.analysis[name]
  assert.deepEqual(analyzeTask(rows, ids), summary)
  const calibration = rows.filter((r) => r.split === 'calibration'),
    evaluation = rows.filter((r) => r.split === 'evaluation')
  const fingerprints = (rs) => new Set(rs.map((r) => r.aHash))
  assert(
    [...fingerprints(calibration)].every(
      (h) => !fingerprints(evaluation).has(h)
    )
  )
  for (const [id, item] of Object.entries(summary.results)) {
    const components = item.components ?? [id]
    const thresholds = item.thresholds ?? [item.threshold]
    for (let i = 0; i < components.length; i++) {
      const expected =
        components[i] === 'looks-same'
          ? 0.5
          : calibration
              .filter((r) => !r.positive)
              .reduce((m, r) => Math.max(m, r.scores[components[i]]), -Infinity)
      assert.equal(thresholds[i], expected)
    }
    for (const [label, split] of [
      ['calibration', calibration],
      ['evaluation', evaluation],
    ]) {
      const counts = [0, 0, 0, 0] // TP, FP, TN, FN
      for (const row of split) {
        const flag = components.some((c, i) => row.scores[c] > thresholds[i])
        counts[row.positive ? (flag ? 0 : 3) : flag ? 1 : 2]++
      }
      assert.deepEqual(
        counts,
        ['tp', 'fp', 'tn', 'fn'].map((key) => item[label][key])
      )
      assert.equal(item[label].recall, counts[0] / (counts[0] + counts[3]))
      assert.equal(
        item[label].falsePositiveRate,
        counts[1] / (counts[1] + counts[2])
      )
    }
    if (!item.components) {
      const ordered = evaluation.toSorted((a, b) => a.scores[id] - b.scores[id])
      let negative = 0,
        wins = 0,
        positives = 0
      for (let start = 0; start < ordered.length;) {
        let end = start + 1
        while (
          end < ordered.length &&
          ordered[end].scores[id] === ordered[start].scores[id]
        )
          end++
        const group = ordered.slice(start, end),
          pos = group.filter((r) => r.positive).length,
          neg = group.length - pos
        wins += pos * (negative + neg / 2)
        positives += pos
        negative += neg
        start = end
      }
      assert.equal(item.evaluation.auc, wins / (positives * negative))
    }
  }
}
assert.deepEqual(
  analyzeCodec(data.rows.filter((r) => r.task === 'codec')),
  data.analysis.codec
)
const percent = (v) => (v * 100).toFixed(1) + '%'
const names = {
  'ssim-auto': '**SSIM.js default Gaussian**',
  'ssim-full': 'SSIM.js full-resolution mean',
  'ssim-region16': 'Regional SSIM, 16×16',
  'ssim-region32': 'Regional SSIM, 32×32',
  'ssim-min': 'Worst single SSIM window',
  weber: 'SSIM.js Weber',
  'blaze-js': 'BlazeDiff JS Gaussian',
  'blaze-rust': 'BlazeDiff Rust Gaussian',
  pixelmatch: 'pixelmatch',
  'rgb-rmse': 'Global RGB RMSE',
  'rgb-region16': 'Regional RGB RMSE',
  resemble: 'Resemble.js',
  'looks-same': 'looks-same (fixed default decision)',
  odiff: 'ODiff',
  'regional-plus-color': '**Regional SSIM + RGB guard**',
}
const table = (name) =>
  [
    '| Method | Evaluation AUROC | Detected / planted changes | False alarms / accepted pairs |',
    '| --- | ---: | ---: | ---: |',
    // The recorded study also holds an algorithm the library no longer ships and a library with
    // under 1,000 weekly npm downloads; rows without a name stay out.
    ...Object.entries(data.analysis[name].results)
      .filter(([id]) => names[id])
      .map(([id, r]) => {
        const x = r.evaluation
        return `| ${names[id]} | ${x.auc === undefined ? '— (two gates)' : x.auc.toFixed(3)} | ${x.tp}/${x.tp + x.fn} (${percent(x.recall)}) | ${x.fp}/${x.fp + x.tn} (${percent(x.falsePositiveRate)}) |`
      }),
  ].join('\n')
const selected = [
  'ssim-auto',
  'ssim-region16',
  'rgb-region16',
  'regional-plus-color',
  'pixelmatch',
  'odiff',
  'looks-same',
]
const kinds =
  data.analysis.screenshotsLossless.results['ssim-auto'].evaluation.byKind
const breakdown = [
  '| Planted change / nuisance | ' +
    selected.map((id) => names[id]).join(' | ') +
    ' |',
  '| --- | ' + selected.map(() => '---:').join(' | ') + ' |',
  ...Object.keys(kinds).map(
    (kind) =>
      `| ${kind} | ${selected
        .map((id) => {
          const x =
            data.analysis.screenshotsLossless.results[id].evaluation.byKind[
              kind
            ]
          return `${x.flagged}/${x.cases}`
        })
        .join(' | ')} |`
  ),
].join('\n')
const codec = [
  '| Canonical SSIM target | Photos with a passing setting | Median bytes saved vs JPEG .99 | Median chosen JPEG quality |',
  '| --- | ---: | ---: | ---: |',
  ...data.analysis.codec.map(
    (r) =>
      `| ${r.target} | ${r.found}/${r.total} | ${percent(r.medianSavingFraction)} | ${median(r.choices.filter((x) => x.found).map((x) => x.quality))} |`
  ),
].join('\n')
const strict = data.analysis.screenshotsLossless.results,
  tolerant = data.analysis.screenshots.results,
  duplicate = data.analysis.duplicates.results
const text = `# Measured applications beyond a single quality score

This is a local exploratory study run by the SSIM.js project: 704 image pairs, 16 measurements and a two-gate application rule, with three repeated calls per tool. It tests operational policies and planted changes, not new human labels. The canonical author-reference SSIM equation, score, defaults and consumer dependencies are unchanged.

Measured ${data.date}; Node ${data.environment.node}, ${data.environment.cpu}, Canvas ${data.environment.canvas}. New private comparators are ODiff ${data.versions['odiff-bin']}, Resemble.js ${data.versions.resemblejs} and looks-same ${data.versions['looks-same']}. Resemble's obsolete optional Canvas is overridden to the supported 3.2.3; the override is part of the recorded lock.

## What the measurements support

- **Regional screenshot diagnostics:** under the lossless-screenshot policy, the default mean detects ${strict['ssim-auto'].evaluation.tp}/112 planted changes; regional 16×16 SSIM detects ${strict['ssim-region16'].evaluation.tp}/112. Their evaluation false alarms are ${strict['ssim-auto'].evaluation.fp}/32 and ${strict['ssim-region16'].evaluation.fp}/32 respectively. These are conditional results on generated UIs, not a real-browser defect-detection claim.
- **A separate color guard:** regional SSIM plus regional RGB detects ${strict['regional-plus-color'].evaluation.tp}/112 with ${strict['regional-plus-color'].evaluation.fp}/32 false alarms. Equal-rounded-luminance changes demonstrate why luminance SSIM alone cannot enforce color fidelity.
- **Aligned thumbnail duplicate verification:** the default's evaluation AUROC is ${duplicate['ssim-auto'].evaluation.auc.toFixed(3)}. At its independently calibrated threshold it rejects ${duplicate['ssim-auto'].evaluation.tp}/24 unrelated-image pairs while falsely rejecting ${duplicate['ssim-auto'].evaluation.fp}/72 same-source transformations. This is not crop-invariant, semantic or large-index duplicate retrieval.
- **Compression selection:** actual JPEG bytes can be minimized subject to a caller-selected SSIM target. The measured savings below establish an engineering tradeoff, not human acceptability or superiority over another perceptual metric.

Dedicated pixel tools and the regional RGB guard also catch all 112 strict-policy defects with no evaluation false alarms. The hybrid adds no detection benefit over regional RGB alone in this pilot. These results justify useful diagnostics, not an SSIM superiority claim.

![Source-checked missing-icon, equal-luminance color and tiny-mark probes](assets/application-probes.png)

## Screenshot policy, grouping and calibration

Thirty-two independently generated source screenshots use text, panels, colored buttons and icons at 320×240 or 768×512. All ten variants of one source stay together: 16 sources calibrate thresholds and 16 different sources evaluate. They share a synthetic rendering family and fixed font stack; no real-site or cross-browser labels are implied.

For each continuous metric, calibrate the largest damage score among accepted calibration variants, then flag strictly larger scores. This ensures zero calibration false alarms, not zero evaluation false alarms. No evaluation labels tune the thresholds. looks-same's adapter returns only equality, so its existing boolean decision is evaluated directly rather than applying a meaningless learned threshold to a boolean. Its calibration errors remain in the raw results. The hybrid applies an OR to separately calibrated regional SSIM and regional RGB gates; it is not a newly defined SSIM score.

### Lossless screenshot policy

Accept exact copies and deterministic per-channel ±1 rounding noise. Reject all seven planted defect classes. JPEG is excluded from this policy. Evaluation has 112 defect pairs and 32 accepted pairs.

${table('screenshotsLossless')}

Per-class counts below show **flagged / total**. Flagging a planted change is a hit; flagging a nuisance is a false alarm. No method is credited merely for a high whole-frame similarity.

${breakdown}

### More tolerant screenshot policy

Also accept JPEG quality .99 as a nuisance in both calibration and evaluation. This deliberately asks the detector to tolerate codec artifacts while catching small edits; some applications would reject that policy. Evaluation has 112 defect and 48 accepted pairs. The default detects ${tolerant['ssim-auto'].evaluation.tp}/112 and the 16×16 regional rule detects ${tolerant['ssim-region16'].evaluation.tp}/112. Policy changes can reverse or weaken an apparent win.

${table('screenshots')}

## Aligned near-duplicate verification

Use the first 24 sorted existing LIVE reference photographs, resized to 320×240. Twelve sources calibrate and twelve different sources evaluate. Same-source variants are copies, JPEG .85/.55, 3×3 blur, a one-pixel translation and a 75% resize roundtrip. Negatives are two other photographs within the same partition. Both sides of a negative stay out of the opposite partition. Source provenance defines the task; these are deliberately limited negatives, not hard look-alike negatives from a production collection. Higher damage means "different source".

${table('duplicates')}

Most continuous metrics, including plain RGB error, also separate these easy unrelated-photo negatives perfectly. This pilot establishes feasibility but no SSIM-specific advantage. It supports evaluating SSIM as a final verifier after a cheap hash or embedding retrieval stage. It does not measure retrieval, candidate-index cost, rotated/cropped content, independent captures or semantic equivalence. One-pixel alignment and resampling behavior remain task-specific.

## JPEG size / structural-quality selection

Encode each of the 24 thumbnails at eight fixed quality settings, decode, and compare with the original using default author-reference SSIM. Choose the smallest actual encoded file among candidates meeting each target. Baseline bytes come from the same encoder at quality .99; decoding and encoding do not count as SSIM execution. Every candidate is inspected rather than assuming scores are monotonic with encoder quality.

${codec}

The target is a caller-selected numerical constraint, not a human pass/fail label. Results depend on content, encoder, chroma subsampling and image size; they do not establish that SSIM .99 means "visually lossless" or protect color-only changes. Video-frame quality checks can reuse this pattern for aligned frames, but temporal flicker and video codecs were not tested.

## How to use regional SSIM without changing the reference metric

Request \`ssim(a,b,{downsample:false,map:true})\`. Keep \`.mssim\` as canonical mean SSIM. Separately inspect a sliding square mean over \`.ssim_map\`; the study's [O(width × height) implementation](../benchmarks/applications/regions.mjs) finds the worst 16×16 or 32×32 region. Its output is a diagnostic aggregation with different pooling. It is not the authors' published mean SSIM.

For the full-resolution 11×11 configuration used here, a map region starting at \`(left,top)\` with size \`w×h\` covers input pixels \`(left,top,w+10,h+10)\`. This is the union of those local windows, not an exact segmentation of the defect. The region may include unchanged pixels. Downsampled maps need additional scale/origin mapping; this study avoids that ambiguity by disabling scaling for regional diagnostics.

Worst-region processing avoids diluting a small defect across the whole frame. It also makes nuisance sensitivity and region size matter. The RGB guard complements luminance SSIM and remains a separate application rule. Alpha is ignored by these probes; transparent inputs need a defined compositing policy. Arbitrary alignment, ignoring dynamic regions and color management are not automatic properties of SSIM.

## Quality-metric directions

The separate [fixed multi-scale and color-aware quality study](Quality-directions.md) recomputes predictions on all 964 existing human-rated distorted images. It tests different algorithms explicitly, while keeping this library's canonical SSIM contract intact.

## Measurement integrity and limits

All tools receive identical opaque RGBA pixels; encoded APIs receive PNG encodings of those pixels. Inputs and encoded buffers have hashes. Every result must be finite and identical across three repeated calls; inputs are hashed before and after. Source scripts, protocol, locks, current bundle and native binaries are fingerprinted before/after the study and rechecked by this report generator. The report independently reconstructs thresholds/confusion counts and AUROCs from raw pair scores and verifies stored aggregates. Seven research tests check rank ties, sliding windows against exhaustive rectangles, negative scores, color blindness, tie handling and calibration separation.

Timers have separate domains. The SSIM.js core, pixelmatch and other RGBA APIs receive decoded pixels. Resemble/looks-same decode PNGs; ODiff also performs local IPC and writes a temporary diff PNG because its server API requires output. PNG encoding is outside all comparison timers. Three interleaved repeats are diagnostic timings, not independent-process warm throughput runs or a fair performance ranking between these domains. Use [the controlled library benchmark](Comparison.md) and [changing-pair Rust measurements](Rust-changing-images.md) for those claims.

The study is exploratory and small. Synthetic defect labels do not measure human noticeability, severity, accessibility or functional importance. Thresholds are not universal defaults. These templates are not an untouched real-application benchmark. Existing LIVE/IVC human-rating results remain separate [evidence](Reference-fidelity.md), as does the [learned-quality exploration](../benchmarks/applications/README.md#next-evidence).

## Reproduce


\`\`\`sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm ci --prefix benchmarks/applications
node --test --experimental-test-isolation=none spec/research/applications.spec.mjs
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
node scripts/illustrate-applications.mjs
\`\`\`

ODiff needs its supported local platform binary. The pinned snapshot paths currently target Linux x64; other platforms need their actual binding paths recorded rather than pretending native results exist. \`--quick\` is a smoke run and cannot generate this report. [Raw pairs, thresholds, failures and timings](../benchmarks/applications/results/study.json), [frozen policy](../benchmarks/applications/protocol.json) and [fixture construction](../benchmarks/applications/fixtures.mjs) are committed. Nothing in this private study ships with the consumer library.
`
await writeFile(
  new URL('docs/Applications.md', root),
  await format(text, {
    ...(await resolveConfig(new URL('docs/Applications.md', root).pathname)),
    parser: 'markdown',
  })
)
console.log('Validated and wrote application report')
