import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const require = createRequire(import.meta.url)
const { createCanvas, loadImage } = require('canvas')

function rgba(width, height, color) {
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4,
        value = color(x, y)
      data[p] = value[0]
      data[p + 1] = value[1]
      data[p + 2] = value[2]
      data[p + 3] = 255
    }
  return { width, height, data }
}
function ui(width, height) {
  const a = rgba(width, height, (x, y) => {
    if (y < Math.floor(height / 10)) return [35, 43, 61]
    if (x < Math.floor(width / 5)) return [228, 234, 241]
    if (y % 60 < 14 && x % Math.floor(width / 3) > 20) return [55, 65, 85]
    return [249, 250, 252]
  })
  const b = { ...a, data: new Uint8Array(a.data) }
  const left = Math.floor(width * 0.65),
    top = Math.floor(height * 0.32)
  for (let y = top; y < top + Math.max(6, Math.floor(height / 30)); y++)
    for (let x = left; x < left + Math.max(12, Math.floor(width / 8)); x++) {
      const p = (y * width + x) * 4
      b.data[p] = 44
      b.data[p + 1] = 122
      b.data[p + 2] = 222
    }
  return { a, b }
}
function noise(width, height) {
  const a = rgba(width, height, (x, y) => {
    const v = (Math.imul(y * width + x, 1664525) + 1013904223) >>> 0
    return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]
  })
  const b = {
    ...a,
    data: Uint8Array.from(a.data, (v, i) =>
      i % 4 === 3 ? 255 : (v + 11) % 256
    ),
  }
  return { a, b }
}
async function photo() {
  const records = JSON.parse(
    await readFile(
      new URL('../../spec/samples/LIVE.json', import.meta.url),
      'utf8'
    )
  )
  const entry = records.find(
    (row) =>
      row.type === 'jpeg' && Number(row.mssim) > 0.9 && Number(row.mssim) < 0.95
  )
  const paths = [`refimgs/${entry.reference}`, `jpeg/${entry.file}`]
  const images = await Promise.all(
    paths.map(async (path) => {
      const bytes = await readFile(
        new URL(`../../spec/samples/LIVE/${path}`, import.meta.url)
      )
      const img = await loadImage(bytes),
        canvas = createCanvas(img.width, img.height)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const decoded = ctx.getImageData(0, 0, img.width, img.height)
      return {
        pixels: {
          width: img.width,
          height: img.height,
          data: new Uint8Array(decoded.data),
        },
        file: `spec/samples/LIVE/${path}`,
        sha256: createHash('sha256').update(bytes).digest('hex'),
      }
    })
  )
  return {
    a: images[0].pixels,
    b: images[1].pixels,
    sourceFiles: images.map(({ file, sha256 }) => ({ file, sha256 })),
  }
}
export async function fixtures() {
  const identical = noise(1024, 768)
  identical.b = { ...identical.a, data: new Uint8Array(identical.a.data) }
  return [
    { id: 'tiny-ui', description: '64x64 UI, local edit', ...ui(64, 64) },
    {
      id: 'noise-256',
      description: '256x256 dense RGB changes',
      ...noise(256, 256),
    },
    {
      id: 'photo-jpeg',
      description: 'LIVE photographic reference/JPEG pair',
      ...(await photo()),
    },
    { id: 'ui-1024', description: '1024x768 UI, local edit', ...ui(1024, 768) },
    {
      id: 'noise-1024',
      description: '1024x768 dense RGB changes',
      ...noise(1024, 768),
    },
    {
      id: 'identical-1024',
      description: '1024x768 identical bytes in separate buffers',
      ...identical,
    },
    {
      id: 'ui-1080p',
      description: '1920x1080 UI, local edit',
      ...ui(1920, 1080),
    },
  ]
}
export function fingerprint({ a, b }) {
  return createHash('sha256').update(a.data).update(b.data).digest('hex')
}
