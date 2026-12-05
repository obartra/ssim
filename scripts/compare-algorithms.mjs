/** Measure what choosing Weber over Gaussian costs and saves, on the published LIVE/IVC data.
 * For both algorithms at their defaults: distance from the authors' published scores,
 * rank agreement with human quality ratings, and time per score-only call. */
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { parseArgs } from 'node:util'
import { ssim } from '../dist/index.mjs'
const { loadImage, createCanvas } = createRequire(import.meta.url)('canvas')
const { values } = parseArgs({ options: { output: { type: 'string' } } })
const root = new URL('../', import.meta.url)
const fixture = JSON.parse(
  await readFile(new URL('spec/samples/reference/author-scores.json', root))
)
const algorithms = { gaussian: {}, weber: { ssim: 'weber' } }
async function load(path) {
  const image = await loadImage(
      await readFile(new URL('spec/samples/' + path, root))
    ),
    canvas = createCanvas(image.width, image.height),
    context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  const { data } = context.getImageData(0, 0, image.width, image.height)
  return {
    width: image.width,
    height: image.height,
    data: new Uint8Array(data.buffer, data.byteOffset, data.length),
  }
}
const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
/** Average ranks, so ties are handled the way scipy handles them. */
function ranks(list) {
  const order = list
      .map((value, index) => [value, index])
      .sort((a, b) => a[0] - b[0]),
    result = new Array(list.length)
  for (let i = 0; i < order.length;) {
    let j = i
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++
    for (let k = i; k <= j; k++) result[order[k][1]] = (i + j) / 2 + 1
    i = j + 1
  }
  return result
}
function pearson(x, y) {
  const mx = x.reduce((a, b) => a + b, 0) / x.length,
    my = y.reduce((a, b) => a + b, 0) / y.length
  let xy = 0,
    xx = 0,
    yy = 0
  for (let i = 0; i < x.length; i++) {
    xy += (x[i] - mx) * (y[i] - my)
    xx += (x[i] - mx) ** 2
    yy += (y[i] - my) ** 2
  }
  return xy / Math.sqrt(xx * yy)
}
const spearman = (x, y) => pearson(ranks(x), ranks(y))
function kendallTauB(x, y) {
  let concordant = 0,
    discordant = 0,
    tiesX = 0,
    tiesY = 0
  for (let i = 0; i < x.length; i++)
    for (let j = i + 1; j < x.length; j++) {
      const a = Math.sign(x[i] - x[j]),
        b = Math.sign(y[i] - y[j])
      if (a && b) {
        if (a === b) concordant++
        else discordant++
      } else if (a) tiesY++
      else if (b) tiesX++
    }
  return (
    (concordant - discordant) /
    Math.sqrt(
      (concordant + discordant + tiesX) * (concordant + discordant + tiesY)
    )
  )
}
const rows = []
let referencePath, reference
for (const [index, pair] of fixture.pairs.entries()) {
  if (referencePath !== pair.reference)
    reference = await load((referencePath = pair.reference))
  const image = await load(pair.file),
    row = { ...pair, scores: {}, ms: {} },
    samples = { gaussian: [], weber: [] }
  // Two warm-up calls each, then five timed calls, alternating which algorithm goes first.
  const order = index % 2 ? ['weber', 'gaussian'] : ['gaussian', 'weber']
  for (let round = -2; round < 5; round++)
    for (const id of order) {
      const start = performance.now(),
        { mssim } = ssim(reference, image, algorithms[id])
      if (round >= 0) samples[id].push(performance.now() - start)
      row.scores[id] = mssim
    }
  for (const id of order) row.ms[id] = median(samples[id])
  rows.push(row)
  if (rows.length % 200 === 0)
    console.error(`${rows.length}/${fixture.pairs.length} pairs`)
}
const summary = {}
for (const id of Object.keys(algorithms)) {
  const errors = rows.map((row) => Math.abs(row.scores[id] - row.score))
  summary[id] = {
    pairs: rows.length,
    meanAbsoluteDifferenceFromPublished:
      errors.reduce((a, b) => a + b, 0) / errors.length,
    maxAbsoluteDifferenceFromPublished: Math.max(...errors),
    medianMsPerCall: median(rows.map((row) => row.ms[id])),
    humanRatings: {},
  }
  // LIVE publishes difference scores (lower is better), IVC mean opinion scores.
  for (const [group, select, sign] of [
    ['LIVE', (row) => row.corpus.startsWith('LIVE'), -1],
    ['IVC', (row) => row.corpus.startsWith('IVC'), 1],
    ...['jp2k', 'jpeg', 'wn', 'gblur', 'fastfading'].map((name) => [
      'LIVE/' + name,
      (row) => row.corpus === 'LIVE/' + name,
      -1,
    ]),
  ]) {
    const chosen = rows.filter((row) => row.distorted && select(row)),
      scores = chosen.map((row) => row.scores[id]),
      opinions = chosen.map((row) => sign * row.opinion)
    summary[id].humanRatings[group] = {
      images: chosen.length,
      spearman: spearman(scores, opinions),
      kendallTauB: kendallTauB(scores, opinions),
    }
  }
}
const report = {
  date: new Date().toISOString(),
  environment: {
    node: process.version,
    platform: `${process.platform}/${process.arch}`,
    cpu: cpus()[0]?.model,
  },
  protocol: {
    data: '1,167 LIVE and IVC pairs with the authors’ published scores; correlations use the 964 distorted images',
    settings:
      'ssim(a, b) and ssim(a, b, { ssim: "weber" }) at their defaults, score only',
    timing:
      'decoded RGBA in, 2 warm-up calls then the median of 5, alternating order; medianMsPerCall is the median over pairs',
    ratings:
      'LIVE difference scores negated so higher is better; Spearman with average ranks, Kendall tau-b',
  },
  summary,
  weberTimeRelativeToGaussian: median(
    rows.map((row) => row.ms.weber / row.ms.gaussian)
  ),
  meanAbsoluteScoreGap:
    rows.reduce(
      (sum, row) => sum + Math.abs(row.scores.weber - row.scores.gaussian),
      0
    ) / rows.length,
}
if (values.output)
  await writeFile(values.output, JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 2))
