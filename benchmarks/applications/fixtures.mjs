import { createRequire } from 'node:module'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const require = createRequire(import.meta.url)
const { createCanvas, loadImage, ImageData } = require('canvas')
export const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const clone = (a) => ({ ...a, data: new Uint8Array(a.data) })
export function canvasOf(a) {
  const canvas = createCanvas(a.width, a.height)
  canvas
    .getContext('2d')
    .putImageData(
      new ImageData(new Uint8ClampedArray(a.data), a.width, a.height),
      0,
      0
    )
  return canvas
}
export const png = (a) => canvasOf(a).toBuffer('image/png')
function pixels(canvas) {
  const { width, height } = canvas
  return {
    width,
    height,
    data: new Uint8Array(
      canvas.getContext('2d').getImageData(0, 0, width, height).data
    ),
  }
}
export async function decode(bytes) {
  const image = await loadImage(bytes),
    canvas = createCanvas(image.width, image.height)
  canvas.getContext('2d').drawImage(image, 0, 0)
  return pixels(canvas)
}
export async function jpeg(a, quality) {
  const bytes = canvasOf(a).toBuffer('image/jpeg', {
    quality,
    chromaSubsampling: true,
  })
  return { image: await decode(bytes), bytes }
}
function rect(image, box, color) {
  for (let y = box.top; y < box.top + box.height; y++)
    for (let x = box.left; x < box.left + box.width; x++)
      for (let c = 0; c < 3; c++)
        image.data[(y * image.width + x) * 4 + c] = color[c]
}
function noise(a, seed) {
  const b = clone(a)
  let state = seed + 17
  for (let i = 0; i < b.data.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    if (i % 4 !== 3)
      b.data[i] = Math.max(0, Math.min(255, b.data[i] + (state % 3) - 1))
  }
  return b
}
function blur(a) {
  const b = clone(a)
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++)
      for (let c = 0; c < 3; c++) {
        let sum = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            sum +=
              a.data[
                (Math.max(0, Math.min(a.height - 1, y + dy)) * a.width +
                  Math.max(0, Math.min(a.width - 1, x + dx))) *
                  4 +
                  c
              ]
        b.data[(y * a.width + x) * 4 + c] = Math.round(sum / 9)
      }
  return b
}
function shift(a) {
  const b = clone(a)
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++)
      for (let c = 0; c < 4; c++)
        b.data[(y * a.width + x) * 4 + c] =
          a.data[(y * a.width + Math.max(0, x - 1)) * 4 + c]
  return b
}
function resizeRoundtrip(a) {
  const small = createCanvas(
      Math.round(a.width * 0.75),
      Math.round(a.height * 0.75)
    ),
    full = createCanvas(a.width, a.height)
  small.getContext('2d').drawImage(canvasOf(a), 0, 0, small.width, small.height)
  full.getContext('2d').drawImage(small, 0, 0, full.width, full.height)
  return pixels(full)
}
function ui(seed) {
  const width = seed % 2 ? 768 : 320,
    height = seed % 2 ? 512 : 240
  const canvas = createCanvas(width, height),
    c = canvas.getContext('2d')
  c.fillStyle = '#f8fafc'
  c.fillRect(0, 0, width, height)
  c.fillStyle = ['#19283a', '#263b32', '#33243e', '#433022'][
    Math.floor(seed / 4) % 4
  ]
  c.fillRect(0, 0, width, 32)
  c.fillStyle = '#dbe4ee'
  c.fillRect(0, 32, Math.floor(width / 5), height - 32)
  c.font = '14px monospace'
  c.fillStyle = '#fff'
  c.fillText(`Workspace ${seed * 31 + 7}`, 12, 21)
  c.fillStyle = '#27374b'
  for (let row = 0; row < 5; row++)
    c.fillText(
      `Item ${seed * 13 + row * 7}: ${'abcxyz'.slice(row % 3)}`,
      Math.floor(width / 4),
      82 + row * 28
    )
  const icon = { left: width - 25, top: 10, width: 10, height: 10 }
  c.fillStyle = '#fff'
  c.fillRect(icon.left, icon.top, icon.width, icon.height)
  const text = { left: Math.floor(width / 4), top: 70, width: 65, height: 15 }
  const button = {
    left: Math.floor(width * 0.65),
    top: Math.floor(height * 0.62),
    width: 44 + (seed % 5),
    height: 22,
  }
  c.fillStyle = '#c85050'
  c.fillRect(button.left, button.top, button.width, button.height)
  return { a: pixels(canvas), icon, text, button }
}
export async function* screenshotPairs(quick = false) {
  for (let seed = 0; seed < (quick ? 4 : 32); seed++) {
    const { a, icon, text, button } = ui(seed)
    const split = seed % 4 < 2 ? 'calibration' : 'evaluation'
    const base = { task: 'screenshots', group: `ui-${seed}`, split, a, seed }
    yield { ...base, kind: 'identical', positive: false, b: clone(a) }
    yield {
      ...base,
      kind: 'rounding-noise',
      positive: false,
      b: noise(a, seed),
    }
    yield {
      ...base,
      kind: 'jpeg-99',
      positive: false,
      b: (await jpeg(a, 0.99)).image,
    }
    for (const kind of [
      'missing-icon',
      'missing-text',
      'moved-button',
      'color-only',
      'border-line',
      'tiny-mark',
      'blur',
    ]) {
      let b = clone(a),
        region
      if (kind === 'missing-icon') {
        region = icon
        const p = (icon.top * a.width + icon.left - 1) * 4
        rect(b, icon, Array.from(a.data.slice(p, p + 3)))
      } else if (kind === 'missing-text') {
        region = text
        rect(b, text, [248, 250, 252])
      } else if (kind === 'moved-button') {
        region = { ...button, width: button.width + 4 }
        rect(b, button, [248, 250, 252])
        rect(b, { ...button, left: button.left + 4 }, [200, 80, 80])
      } else if (kind === 'color-only') {
        region = button
        rect(b, button, [80, 140, 86])
      } else if (kind === 'border-line') {
        region = { left: 0, top: a.height - 2, width: a.width, height: 2 }
        rect(b, region, [10, 10, 10])
      } else if (kind === 'tiny-mark') {
        region = { left: a.width - 45, top: a.height - 30, width: 2, height: 2 }
        rect(b, region, [0, 0, 0])
      } else {
        region = { left: 0, top: 0, width: a.width, height: a.height }
        b = blur(a)
      }
      yield { ...base, kind, positive: true, b, region }
    }
  }
}
export async function* photoPairs(quick = false) {
  const dir = new URL('../../spec/samples/LIVE/refimgs/', import.meta.url)
  const names = (await readdir(dir))
    .filter((p) => p.endsWith('.bmp'))
    .sort()
    .slice(0, quick ? 4 : 24)
  const images = await Promise.all(
    names.map(async (name) => {
      const bytes = await readFile(new URL(name, dir)),
        original = await decode(bytes)
      const canvas = createCanvas(320, 240)
      canvas.getContext('2d').drawImage(canvasOf(original), 0, 0, 320, 240)
      return {
        image: pixels(canvas),
        source: `spec/samples/LIVE/refimgs/${name}`,
        sourceSha256: hash(bytes),
      }
    })
  )
  for (let i = 0; i < images.length; i++) {
    const { image: a, ...source } = images[i]
    const common = {
      task: 'duplicates',
      group: names[i],
      split: i % 4 < 2 ? 'calibration' : 'evaluation',
      a,
      ...source,
    }
    const samePartition = images
      .map((_, index) => index)
      .filter((index) => index % 4 < 2 === i % 4 < 2)
    const position = samePartition.indexOf(i)
    const variants = [
      ['identical', clone(a)],
      ['jpeg-85', (await jpeg(a, 0.85)).image],
      ['jpeg-55', (await jpeg(a, 0.55)).image],
      ['blur', blur(a)],
      ['one-pixel-shift', shift(a)],
      ['resize-roundtrip', resizeRoundtrip(a)],
      [
        'different-photo-next',
        images[samePartition[(position + 1) % samePartition.length]].image,
      ],
      [
        'different-photo-offset',
        images[
          samePartition[
            (position + Math.max(1, Math.floor(samePartition.length / 2))) %
              samePartition.length
          ]
        ].image,
      ],
    ]
    for (const [kind, b] of variants)
      yield { ...common, kind, positive: kind.startsWith('different-photo'), b }
    for (const quality of [0.35, 0.5, 0.65, 0.75, 0.85, 0.9, 0.95, 0.99]) {
      const { image: b, bytes } = await jpeg(a, quality)
      yield {
        ...common,
        task: 'codec',
        kind: `jpeg-${quality}`,
        quality,
        encodedBytes: bytes.length,
        encodedSha256: hash(bytes),
        b,
      }
    }
  }
}
