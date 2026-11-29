/** Refresh measured README/report sections from one recorded run. */
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { validateTimings } from './evidence.mjs'
const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const report = JSON.parse(
  await read('../../docs/benchmarks/comparison-node24.json')
)
const hash = createHash('sha256')
  .update(await readFile(new URL('../../dist/index.mjs', import.meta.url)))
  .digest('hex')
if (hash !== report.source.bundleSha256)
  throw new Error(
    'Benchmark bundle differs from dist: rebuild/re-run comparisons before publishing numbers'
  )
if (
  report.protocol.rounds < 3 ||
  report.protocol.samplesPerRound < 12 ||
  report.protocol.warmups < 8
)
  throw new Error(
    'Run the full benchmark before publishing numbers; quick checks are insufficient'
  )
const lockHash = createHash('sha256')
  .update(await readFile(new URL('package-lock.json', import.meta.url)))
  .digest('hex')
if (lockHash !== report.source.benchmarkLockSha256)
  throw new Error(
    'Comparison dependency lock changed: re-run benchmarks before publishing numbers'
  )
for (const path of ['compare.mjs', 'adapters.mjs', 'fixtures.mjs']) {
  const current = createHash('sha256')
    .update(await readFile(new URL(path, import.meta.url)))
    .digest('hex')
  if (current !== report.source.harnessSha256?.[path])
    throw new Error(`Benchmark harness changed: re-run comparisons (${path})`)
}
validateTimings(report)
const byId = Object.fromEntries(
  report.summary.map((row) => [
    row.adapter,
    Object.fromEntries(row.results.map((r) => [r.fixture, r])),
  ])
)
const cases = report.summary[0].results
const ms = (value) => `${value.toFixed(2)} ms`
const denseWins = cases.filter(
  (c) =>
    byId['ssim-dense'][c.fixture].medianMs <
    byId['blaze-dense'][c.fixture].medianMs
)
const deltas = denseWins.map(
  (c) =>
    100 *
    (1 -
      byId['ssim-dense'][c.fixture].medianMs /
        byId['blaze-dense'][c.fixture].medianMs)
)
const exceptions = cases
  .filter((c) => !denseWins.includes(c))
  .map(
    (c) =>
      `${c.width}×${c.height}: ${ms(byId['ssim-dense'][c.fixture].medianMs)} vs ${ms(byId['blaze-dense'][c.fixture].medianMs)}`
  )
const ratios = cases.map(
  (c) =>
    byId['ssim-legacy'][c.fixture].medianMs /
    byId['ssim-weber'][c.fixture].medianMs
)
const denseClaim = `SSIM.js had lower median latency than the tested BlazeDiff JS dense-box path on **${denseWins.length}/${cases.length} fixtures** ${deltas.length ? `(${Math.min(...deltas).toFixed(0)}–${Math.max(...deltas).toFixed(0)}% less time on those wins).` : `.`}`
const legacyClaim = `With explicit Weber settings and mean scores within 1e-12, SSIM.js was **${Math.min(...ratios).toFixed(1)}–${Math.max(...ratios).toFixed(1)}× faster than ssim.js 3.5.0** across these ${cases.length} fixtures.`
const nativeWins = byId['native-dense']
  ? cases.filter(
      (c) =>
        byId['native-dense'][c.fixture].medianMs <
        byId['ssim-dense'][c.fixture].medianMs
    ).length
  : undefined
const nativeClaim =
  nativeWins === undefined
    ? 'The native binding was unavailable in this run.'
    : `Native Rust was faster than SSIM.js on **${nativeWins}/${cases.length} dense comparisons**.`
const labels = [
  ['ssim-dense', 'SSIM.js Weber · numeric map'],
  ['blaze-dense', 'BlazeDiff JS · score only'],
  ['native-dense', 'BlazeDiff native Rust · Float32 map'],
].filter(([id]) => byId[id])
const fixtures = ['noise-256', 'ui-1024', 'ui-1080p']
const lines = [
  'Full-resolution, dense 11×11 box windows (stride 1, mean pooling):',
  '',
  '| Implementation | 256×256 dense changes | 1024×768 local edit | 1920×1080 local edit |',
  '| --- | ---: | ---: | ---: |',
]
for (const [id, label] of labels)
  lines.push(
    `| ${label} | ${fixtures.map((f) => ms(byId[id][f].medianMs)).join(' | ')} |`
  )
lines.push(
  '',
  '![Dense SSIM timings for SSIM.js, BlazeDiff JS and native Rust](docs/assets/comparison.svg)',
  '',
  denseClaim
)
if (exceptions.length)
  lines.push(
    `Exceptions (candidate vs BlazeDiff JS): ${exceptions.join('; ')}.`
  )
lines.push(
  nativeClaim,
  'These paths differ in numerical details and returned output; this measures throughput, not equal scores or perceptual quality.',
  '',
  legacyClaim,
  `Decoded RGBA on one shared ${report.environment.platform}/${report.environment.arch} host with Node ${report.environment.node}; imports and decoding are excluded.`
)
function section(text, id, body) {
  const start = `<!-- ${id}:START -->`,
    end = `<!-- ${id}:END -->`
  const a = text.indexOf(start),
    b = text.indexOf(end, a)
  if (a < 0 || b < 0) throw new Error(`Missing ${id} markers`)
  return text.slice(0, a) + start + '\n\n' + body + '\n\n' + text.slice(b)
}
let readme = await read('../../README.md')
readme = section(readme, 'COMPARISON', lines.join('\n'))
const authorLines = [
  'Default Gaussian SSIM, including normal preparation and numeric map output:',
  '',
  '| Implementation | 256×256 noise | 1024×768 local edit | 1920×1080 local edit |',
  '| --- | ---: | ---: | ---: |',
  ...[
    ['ssim-default', 'SSIM.js default · numeric map'],
    ['blaze-gaussian', 'BlazeDiff JS · score only'],
    ['native-gaussian', 'BlazeDiff Rust · score only'],
  ]
    .filter(([id]) => byId[id])
    .map(
      ([id, label]) =>
        `| ${label} | ${fixtures.map((f) => ms(byId[id][f].medianMs)).join(' | ')} |`
    ),
  '',
  'Same decoded RGBA inputs; preprocessing, numerical precision and returned output differ.',
  'Accuracy is validated independently against published scores, not inferred from speed.',
]
readme = section(readme, 'AUTHOR_PERFORMANCE', authorLines.join('\n'))
await writeFile(new URL('../../README.md', import.meta.url), readme)
let details = await read('../../docs/Comparison.md')
const metadata = Object.fromEntries(report.adapters.map((a) => [a.id, a]))
const table = [
  '| API / mode | ' + cases.map((c) => c.fixture).join(' | ') + ' |',
  '| --- | ' + cases.map(() => '---:').join(' | ') + ' |',
  ...report.summary.map(
    (row) =>
      '| ' +
      metadata[row.adapter].label +
      ' | ' +
      row.results.map((c) => c.medianMs.toFixed(3)).join(' | ') +
      ' |'
  ),
].join('\n')
details = section(details, 'COMPARISON_TABLE', table)
details = section(
  details,
  'COMPARISON_SUMMARY',
  denseClaim +
    '\n\n' +
    (exceptions.length ? `Exceptions: ${exceptions.join('; ')}.\n\n` : '') +
    nativeClaim +
    '\n\n' +
    legacyClaim
)
const env = [
  '| Property | Value |',
  '| --- | --- |',
  ...['node', 'platform', 'arch', 'cpu', 'logicalCpus'].map(
    (k) => `| ${k} | ${report.environment[k]} |`
  ),
].join('\n')
details = section(details, 'COMPARISON_ENV', env)
const packages = [
  '@blazediff/ssim',
  '@blazediff/ssim-native',
  '@4bitlabs/ssim',
  'image-ssim',
  'pixelmatch',
  '@blazediff/core',
  'ssim-grey',
  '@dannadori/image-score-js',
]
details = section(
  details,
  'COMPARISON_VERSIONS',
  [
    '| Package | Pinned version |',
    '| --- | --- |',
    ...packages.map((name) => `| \`${name}\` | ${report.versions[name]} |`),
  ].join('\n')
)
await writeFile(new URL('../../docs/Comparison.md', import.meta.url), details)
console.log(
  'Refreshed README and comparison tables from the matching benchmark bundle'
)
