/** Refresh the broader study only when every optional track matches the bundle. */
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const hash = async (path) =>
  createHash('sha256')
    .update(await readFile(new URL(path, import.meta.url)))
    .digest('hex')
const bundle = await hash('../../dist/index.mjs'),
  lock = await hash('package-lock.json')
const modes = ['weber', 'fast', 'original', 'bezkrovny']
const timing = {}
let baseline
for (const gray of ['integer', 'original']) {
  timing[gray] = {}
  for (const mode of modes) {
    const file = `../../docs/benchmarks/all-modes-${mode}${gray === 'original' ? '-original-gray' : ''}-node24.json`
    const report = JSON.parse(await read(file))
    assert.equal(report.bundleSha256, bundle, `Stale mode timing: ${file}`)
    assert.equal(report.algorithm, mode)
    assert.equal(report.grayscale ?? 'integer', gray)
    assert(
      report.warmup >= 8 && report.iterations >= 16,
      'Insufficient mode measurements'
    )
    baseline ??= report.baselineSha256
    assert.equal(report.baselineSha256, baseline)
    assert.equal(report.results.length, 2)
    for (const [i, width] of [256, 1024].entries())
      assert.equal(report.results[i].width, width)
    timing[gray][mode] = report.results
  }
}
const scientific = JSON.parse(
  await read('../../docs/benchmarks/scientific-node24.json')
)
for (const path of [
  '../../dist/index.mjs',
  'scientific.mjs',
  'scientific.py',
  'fixtures.mjs',
  'python-requirements.txt',
])
  assert.equal(
    scientific.source[path],
    await hash(path),
    `Stale scientific source: ${path}`
  )
const browser = JSON.parse(
  await read('../../docs/benchmarks/browser-all-algorithms.json')
)
assert.equal(browser.bundleSha256, bundle)
assert.equal(browser.beforeSha256, baseline)
const canvas = JSON.parse(await read('../../docs/benchmarks/canvas-wasm.json'))
assert.equal(canvas.source.bundleSha256, bundle)
assert.equal(canvas.source.beforeSha256, baseline)
assert.equal(canvas.source.benchmarkLockSha256, lock)
assert.equal(canvas.source.harnessSha256, await hash('browser-wasm.mjs'))
for (const report of [scientific, browser, canvas])
  assert(
    report.protocol.rounds >= 3 &&
      report.protocol.samplesPerRound >= 12 &&
      report.protocol.warmups >= 8,
    'Insufficient optional-track measurements'
  )
const comparison = JSON.parse(
  await read('../../docs/benchmarks/comparison-node24.json')
)
assert.equal(comparison.source.bundleSha256, bundle)
assert.equal(comparison.source.benchmarkLockSha256, lock)
const ms = (x) => Number(x).toFixed(2),
  pair = (x) => `${ms(x.before)} → ${ms(x.after)} ms`
const table = (gray) =>
  [
    '| Mode | 256×256, no downsampling: before → after | 1024×768, automatic: before → after |',
    '| --- | ---: | ---: |',
    ...modes.map(
      (mode) =>
        `| ${mode} | ${timing[gray][mode].map((r) => pair({ before: r.medianMs.baseline, after: r.medianMs.javascript })).join(' | ')} |`
    ),
  ].join('\n')
const byId = Object.fromEntries(
  scientific.summary.map((r) => [
    r.adapter,
    Object.fromEntries(r.results.map((x) => [x.fixture, x])),
  ])
)
const scientificTable = [
  '| Profile | 256×256 noise | 1024×768 local edit | 1080p local edit |',
  '| --- | ---: | ---: | ---: |',
  ...scientific.summary.map(
    (r) =>
      `| ${r.adapter} | ${['noise-256', 'ui-1024', 'ui-1080p'].map((f) => ms(byId[r.adapter][f].medianMs) + ' ms').join(' | ')} |`
  ),
  '',
  `Maximum Gaussian mean difference from scikit-image: ${Math.max(...scientific.gaussianMeanErrors.map((x) => x.absoluteMeanDifference)).toExponential(2)}.`,
].join('\n')
const browserTable = [
  '| Engine | Mode | 1024×768 automatic: before → after |',
  '| --- | --- | ---: |',
  ...browser.results.flatMap((engine) =>
    modes.map((mode) => {
      const row = engine.results.find(
        (x) =>
          x.algorithm === mode &&
          x.width === 1024 &&
          x.downsample === 'original'
      )
      assert(row)
      return `| ${engine.engine} | ${mode} | ${pair(row.medianMs)} |`
    })
  ),
].join('\n')
const canvasTable = [
  '| Engine, 512×384 Canvas | Gaussian fast: before → after | Gaussian original: before → after | External scalar WASM | External SIMD WASM |',
  '| --- | ---: | ---: | ---: | ---: |',
  ...canvas.results.map((engine) => {
    const r = engine.results.find((x) => x.width === 512).medianMs
    return `| ${engine.engine} | ${pair({ before: r['before-fast'], after: r['after-fast'] })} | ${pair({ before: r['before-original'], after: r['after-original'] })} | ${ms(r['wasm-scalar'])} ms | ${ms(r['wasm-simd'])} ms |`
  }),
  '',
  `The external constant-image mean RGB error is ${Math.max(...canvas.results.map((x) => x.constantDiagnostic.simd.absoluteMeanRgbError)).toExponential(2)} versus the luminance closed form; this is not a same-output ranking.`,
].join('\n')
const main = Object.fromEntries(
  comparison.summary.map((x) => [x.adapter, x.results])
)
const fastWins = main['ssim-gaussian'].filter(
  (x, i) => x.medianMs < main['ssim-reference'][i].medianMs
).length
let browserWins = 0,
  browserCases = 0
for (const engine of browser.results)
  for (const row of engine.results.filter((x) => x.algorithm === 'fast')) {
    const original = engine.results.find(
      (x) =>
        x.algorithm === 'original' &&
        x.width === row.width &&
        x.height === row.height &&
        x.downsample === row.downsample
    )
    if (original) {
      browserCases++
      if (row.medianMs.after < original.medianMs.after) browserWins++
    }
  }
const decision = `Historical result: \`fast\` beat \`original\` on **${fastWins}/${main['ssim-gaussian'].length} Node fixtures** and **${browserWins}/${browserCases} matched browser cases** in these runs. This comparison predates the two-algorithm API: 5.0.1 removes both historical selections and keeps the optimized author-reference Gaussian profile plus Weber. Comparisons used matching odd windows; even-window geometry differed.`
let text = await read('../../docs/history/All-mode-optimization.md')
function section(id, body) {
  const start = `<!-- ${id}:START -->`,
    end = `<!-- ${id}:END -->`
  const a = text.indexOf(start),
    b = text.indexOf(end, a)
  assert(a >= 0 && b >= 0, `Missing ${id} markers`)
  text = text.slice(0, a) + start + '\n\n' + body + '\n\n' + text.slice(b)
}
section('ALL_MODE_INTEGER', table('integer'))
section('ALL_MODE_ORIGINAL', table('original'))
section('ALL_MODE_SCIENTIFIC', scientificTable)
section('ALL_MODE_BROWSER', browserTable)
section('ALL_MODE_CANVAS', canvasTable)
section('ALL_MODE_DECISION', decision)
await writeFile(
  new URL('../../docs/history/All-mode-optimization.md', import.meta.url),
  text
)
console.log('Refreshed all-mode study from matching full measurement tracks')
