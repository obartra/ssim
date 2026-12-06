/** Score the image pairs the SSIM authors published results for with every library in the
 * comparison, then report how far each sits from the published scores and how well each
 * tracks the human ratings. The home page's accuracy table draws this report.
 *
 *   npm run build
 *   npm ci --prefix benchmarks/libraries
 *   npm run benchmark:accuracy
 */
import { readFile, writeFile } from 'node:fs/promises'
import { cpus } from 'node:os'
import { parseArgs } from 'node:util'
import { ssim } from '../dist/index.mjs'
import * as libraries from '../benchmarks/libraries/browser.mjs'
import { adapters, families } from '../demo/speed-adapters.mjs'
import { fixture, load, ratingAgreement } from './published-scores.mjs'

const { values } = parseArgs({ options: { output: { type: 'string' } } })
const root = new URL('../', import.meta.url)
const list = adapters({ ssim, ...libraries })
// A setting the comparison leaves out, recorded so the pages can say what it would show.
const others = [
  {
    id: 'blazediff-hitchhiker-default',
    library: '@blazediff/ssim',
    mode: 'Hitchhiker’s, default pooling',
    note: 'returns 1 - stddev/mean of the local scores, which is not a mean SSIM, so the comparison runs this mode with covPooling: false',
    run: (a, b) => libraries.blazeBox(a, b).score,
  },
]

const rows = []
let referencePath, reference
for (const pair of fixture.pairs) {
  if (referencePath !== pair.reference)
    reference = await load((referencePath = pair.reference))
  const image = await load(pair.file),
    row = { ...pair, scores: {} }
  for (const item of [...list, ...others])
    row.scores[item.id] = item.run(reference, image)
  rows.push(row)
  if (rows.length % 100 === 0)
    console.error(`${rows.length}/${fixture.pairs.length} pairs`)
}

const sets = ['LIVE', 'IVC']
const summary = {}
for (const { id } of [...list, ...others]) {
  const gaps = rows.map((row) => Math.abs(row.scores[id] - row.score))
  summary[id] = {
    meanAbsoluteDifferenceFromPublished:
      gaps.reduce((a, b) => a + b, 0) / gaps.length,
    maxAbsoluteDifferenceFromPublished: Math.max(...gaps),
    humanRatings: Object.fromEntries(
      sets.map((set) => [
        set,
        ratingAgreement(rows, set, (row) => row.scores[id]),
      ])
    ),
  }
}
const installed = async (name) =>
  JSON.parse(
    await readFile(
      new URL(`benchmarks/libraries/node_modules/${name}/package.json`, root),
      'utf8'
    )
  ).version
const report = {
  date: new Date().toISOString().slice(0, 10),
  environment: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0].model.trim(),
  },
  protocol: {
    data: `${rows.length} LIVE and IVC image pairs with the authors’ published scores; ratings use the distorted images of each set`,
    settings:
      'every library returns its mean SSIM over 11×11 windows; other options stay at each library’s defaults',
    ratings:
      'LIVE difference scores negated so higher is better; Spearman with average ranks, Kendall tau-b',
  },
  versions: {
    'ssim.js': JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
      .version,
    '@blazediff/ssim': await installed('@blazediff/ssim'),
    'image-ssim': await installed('image-ssim'),
    'ssim.js, earlier releases': `${await installed('ssim-v3')} and ${await installed('ssim-v4')}`,
  },
  pairs: rows.length,
  families,
  // The published scores themselves, against the same ratings: the line every library is drawn beside.
  authors: Object.fromEntries(
    sets.map((set) => [set, ratingAgreement(rows, set, (row) => row.score)])
  ),
  libraries: list.map(({ id, library, mode, family, ours }) => ({
    id,
    library,
    mode,
    family,
    ...(ours && { ours }),
    ...summary[id],
  })),
  otherSettings: others.map(({ id, library, mode, note }) => ({
    id,
    library,
    mode,
    note,
    ...summary[id],
  })),
}
const text = JSON.stringify(report, null, 2) + '\n'
if (values.output) await writeFile(values.output, text)
for (const item of [...report.libraries, ...report.otherSettings])
  console.log(
    `${(item.library + ' ' + item.mode).padEnd(40)} mean ${item.meanAbsoluteDifferenceFromPublished.toPrecision(3).padStart(9)} max ${item.maxAbsoluteDifferenceFromPublished.toPrecision(3).padStart(9)}  LIVE ${item.humanRatings.LIVE.spearman.toFixed(3)}  IVC ${item.humanRatings.IVC.spearman.toFixed(3)}`
  )
