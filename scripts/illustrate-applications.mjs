import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import {
  screenshotPairs,
  canvasOf,
  hash,
} from '../benchmarks/applications/fixtures.mjs'
import { ssim } from '../dist/index.mjs'
const require = createRequire(
  new URL('../benchmarks/applications/package.json', import.meta.url)
)
const { createCanvas, ImageData } = require('canvas')
const raw = JSON.parse(
  await readFile(
    new URL('../benchmarks/applications/results/study.json', import.meta.url)
  )
)
const kinds = ['missing-icon', 'color-only', 'tiny-mark'],
  selected = []
for await (const pair of screenshotPairs(true))
  if (pair.group === 'ui-2' && kinds.includes(pair.kind)) selected.push(pair)
const width = 320,
  height = 240,
  margin = 18,
  rowHeight = height + 65
const canvas = createCanvas(
    width * 3 + margin * 4,
    rowHeight * selected.length + 45
  ),
  c = canvas.getContext('2d')
c.fillStyle = '#f1f5f9'
c.fillRect(0, 0, canvas.width, canvas.height)
c.fillStyle = '#0f172a'
c.font = 'bold 16px sans-serif'
c.fillText(
  'Controlled probes: yellow boxes show planted changes; red shows SSIM damage',
  margin,
  27
)
for (const [i, pair] of selected.entries()) {
  const row = raw.rows.find(
    (r) =>
      r.task === 'screenshots' && r.group === pair.group && r.kind === pair.kind
  )
  assert.equal(hash(pair.a.data), row.aHash)
  assert.equal(hash(pair.b.data), row.bHash)
  const result = ssim(pair.a, pair.b, { downsample: false, map: true }),
    map = result.ssim_map
  assert.equal(1 - result.mssim, row.scores['ssim-full'])
  const y = i * rowHeight + 48
  c.fillStyle = '#0f172a'
  c.font = 'bold 14px sans-serif'
  c.fillText(
    `${pair.kind}: mean ${result.mssim.toFixed(8)}; worst-region mean ${(1 - row.scores['ssim-region16']).toFixed(5)}`,
    margin,
    y + 16
  )
  c.font = '12px sans-serif'
  for (const [col, label] of [
    'Reference',
    'Comparison (planted region outlined)',
    'Full-resolution SSIM damage (scale 0–1)',
  ].entries())
    c.fillText(label, margin + col * (width + margin), y + 35)
  const top = y + 45
  c.drawImage(canvasOf(pair.a), margin, top)
  c.drawImage(canvasOf(pair.b), margin * 2 + width, top)
  c.strokeStyle = '#facc15'
  c.lineWidth = 2
  const box = pair.region
  c.strokeRect(
    margin * 2 + width + box.left - 2,
    top + box.top - 2,
    box.width + 4,
    box.height + 4
  )
  const image = c.createImageData(width, height)
  for (let p = 0; p < width * height; p++) {
    const x = p % width,
      yy = Math.floor(p / width),
      mx = x - 5,
      my = yy - 5
    const damage =
      mx >= 0 && mx < map.width && my >= 0 && my < map.height
        ? Math.max(0, Math.min(1, 1 - map.data[my * map.width + mx]))
        : 0
    const background = 0.15 * pair.a.data[p * 4] + 210
    image.data[p * 4] = background * (1 - damage) + 225 * damage
    image.data[p * 4 + 1] = background * (1 - damage) + 20 * damage
    image.data[p * 4 + 2] = background * (1 - damage) + 35 * damage
    image.data[p * 4 + 3] = 255
  }
  const heat = createCanvas(width, height)
  heat
    .getContext('2d')
    .putImageData(new ImageData(image.data, width, height), 0, 0)
  c.drawImage(heat, margin * 3 + width * 2, top)
}
await writeFile(
  new URL('../docs/assets/application-probes.png', import.meta.url),
  canvas.toBuffer('image/png')
)
console.log('Rendered source-checked application probes')
