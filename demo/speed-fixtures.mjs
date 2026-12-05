/** Image pairs for the speed comparison. Built from arithmetic alone, so Node and every
 * browser time the same pixels. */
function rgba(width, height, color) {
  const data = new Uint8ClampedArray(width * height * 4)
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
/** A flat interface: header, sidebar, rows of text-like bars. One button changes color. */
function screenshot(width, height) {
  const a = rgba(width, height, (x, y) => {
    if (y < Math.floor(height / 10)) return [35, 43, 61]
    if (x < Math.floor(width / 5)) return [228, 234, 241]
    if (y % 60 < 14 && x % Math.floor(width / 3) > 20) return [55, 65, 85]
    return [249, 250, 252]
  })
  const b = { width, height, data: new Uint8ClampedArray(a.data) }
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
/** Smooth color fields with fine grain, and a copy in which every channel is quantized
 * to 12 levels: a dense change of the kind lossy compression makes. */
function photo(width, height) {
  const a = rgba(width, height, (x, y) => {
    const grain = ((Math.imul(y * width + x, 1664525) + 1013904223) >>> 24) / 16
    const wave = (fx, fy, phase) =>
      127 + 96 * Math.sin(x / fx + phase) * Math.cos(y / fy - phase)
    return [
      wave(37, 53, 0) + grain,
      wave(61, 29, 1.3) + grain,
      wave(23, 71, 2.1) + grain,
    ]
  })
  const b = {
    width,
    height,
    data: Uint8ClampedArray.from(a.data, (value, i) =>
      i % 4 === 3 ? 255 : Math.round(value / 23) * 23
    ),
  }
  return { a, b }
}
export const workloads = [
  {
    id: 'screenshot-1080p',
    label: '1920×1080 screenshot',
    change: 'one control changed',
    make: () => screenshot(1920, 1080),
  },
  {
    id: 'photo-1024',
    label: '1024×768 photo',
    change: 'every pixel changed',
    make: () => photo(1024, 768),
  },
  {
    id: 'thumbnail-256',
    label: '256×256 thumbnail',
    change: 'every pixel changed',
    make: () => photo(256, 256),
  },
]
