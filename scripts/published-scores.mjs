/** The image pairs the SSIM authors published scores and human ratings for, and the
 * statistics used to compare a library with them. Shared by the reports that score those
 * images. */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const { loadImage, createCanvas } = createRequire(import.meta.url)('canvas')
const root = new URL('../', import.meta.url)

/** Every pair, with the authors' published score and, for distorted images, the rating. */
export const fixture = JSON.parse(
  await readFile(new URL('spec/samples/reference/author-scores.json', root))
)
/** Decode one image under spec/samples to RGBA pixels. */
export async function load(path) {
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
export const median = (list) => {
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
export const spearman = (x, y) => pearson(ranks(x), ranks(y))
export function kendallTauB(x, y) {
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
/** Rank agreement between scores and ratings on the distorted images of one image set.
 * LIVE publishes difference scores, where lower is better, so its sign is flipped. */
export function ratingAgreement(rows, set, score) {
  const chosen = rows.filter(
      (row) => row.distorted && row.corpus.startsWith(set)
    ),
    sign = set.startsWith('LIVE') ? -1 : 1,
    scores = chosen.map(score),
    opinions = chosen.map((row) => sign * row.opinion)
  return {
    images: chosen.length,
    spearman: spearman(scores, opinions),
    kendallTauB: kendallTauB(scores, opinions),
  }
}
