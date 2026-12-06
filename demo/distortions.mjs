/** Five distortions as plain arithmetic, so every browser produces the same pixels. Each
 * kind maps an integer strength (0 = unchanged) to pixels, and pixel error (MSE) grows
 * with strength, so a binary search finds the strength for a chosen error. Works on one
 * plane (gray) or three (red, green, blue). */

const clampByte = (value) =>
  value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value)

// Standard JPEG luminance quantization table (ITU-T T.81, Annex K).
const LUMINANCE = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16,
  24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109,
  103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
]
const COSINES = new Float64Array(64)
for (let u = 0; u < 8; u++)
  for (let x = 0; x < 8; x++)
    COSINES[u * 8 + x] =
      Math.sqrt(u ? 0.25 : 0.125) * Math.cos(((2 * x + 1) * u * Math.PI) / 16)

/** Luminance with the weights SSIM.js uses, rounded to bytes. */
export function luminance({ width, height, data }) {
  const gray = new Uint8ClampedArray(width * height)
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4
    gray[i] = Math.round(
      0.298936021293775 * data[p] +
        0.587043074451121 * data[p + 1] +
        0.114020904255103 * data[p + 2]
    )
  }
  return gray
}

/** The red, green and blue planes of an RGBA image. */
export function channels({ width, height, data }) {
  const planes = [0, 1, 2].map(() => new Uint8ClampedArray(width * height))
  for (let i = 0; i < width * height; i++)
    for (let c = 0; c < 3; c++) planes[c][i] = data[i * 4 + c]
  return planes
}

/** Everything the distortions need about one image: its planes, their means and the
 * fixed random choices, seeded so the noise is the same on every visit. */
export function prepare({ width, height, planes }) {
  const pixels = width * height
  // Mulberry32: a small seeded generator.
  let seed = 0x5551
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const dither = new Float32Array(pixels)
  for (let i = 0; i < pixels; i++) dither[i] = random()
  const order = new Uint32Array(pixels)
  for (let i = 0; i < pixels; i++) order[i] = i
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const salt = new Uint8Array(pixels)
  for (let i = 0; i < pixels; i++) salt[i] = random() < 0.5 ? 0 : 255
  const means = planes.map((plane) => {
    let total = 0
    for (let i = 0; i < pixels; i++) total += plane[i]
    return total / pixels
  })
  return {
    width,
    height,
    pixels,
    planes,
    means,
    dither,
    order,
    salt,
    solved: new Map(),
  }
}

/** `amount` names a strength in the distortion's own unit, as an English template and a
 * number the page formats for its language. */
export const kinds = {
  identical: {
    steps: () => 0,
    amount: () => ({ text: 'no change' }),
    make: (image, _, plane, out) => out.set(plane),
  },
  // Mean shift: add a constant to every pixel. Pixels are whole numbers, so a fractional
  // shift rounds up on a fixed share of them; that is what lets it reach any error level.
  brightness: {
    steps: () => 2400,
    amount: (strength) => ({
      text: '+{value} levels',
      value: strength * 0.05,
      digits: 1,
    }),
    make({ dither }, strength, plane, out) {
      const shift = strength * 0.05,
        whole = Math.floor(shift),
        share = shift - whole
      for (let i = 0; i < out.length; i++)
        out[i] = clampByte(plane[i] + whole + (dither[i] < share ? 1 : 0))
    },
  },
  // Contrast stretch: scale every pixel's distance from the plane's mean.
  contrast: {
    steps: () => 2000,
    amount: (strength) => ({
      text: '×{value}',
      value: 1 + strength * 0.002,
      digits: 2,
    }),
    make(image, strength, plane, out, index) {
      const gain = 1 + strength * 0.002,
        mean = image.means[index]
      for (let i = 0; i < out.length; i++)
        out[i] = clampByte(mean + (plane[i] - mean) * gain)
    },
  },
  // Impulse noise: set pixels to black or white, in a fixed pseudo-random order. A pixel
  // turns black or white in every plane at once.
  noise: {
    steps: (image) => image.pixels >> 1,
    amount: (strength, image) => ({
      text: '{value}% of pixels',
      value: (100 * strength) / image.pixels,
      digits: 2,
    }),
    make({ order, salt }, strength, plane, out) {
      out.set(plane)
      for (let i = 0; i < strength; i++) out[order[i]] = salt[i]
    },
  },
  // Gaussian blur, separable, edges repeated.
  blur: {
    steps: () => 800,
    amount: (strength) => ({
      text: 'sigma {value} px',
      value: strength * 0.01,
      digits: 2,
    }),
    make({ width, height }, strength, plane, out) {
      const sigma = strength * 0.01
      if (sigma < 0.05) return out.set(plane)
      const radius = Math.ceil(3 * sigma),
        kernel = new Float64Array(2 * radius + 1)
      let total = 0
      for (let i = -radius; i <= radius; i++)
        total += kernel[i + radius] = Math.exp(-(i * i) / (2 * sigma * sigma))
      for (let i = 0; i < kernel.length; i++) kernel[i] /= total
      const rows = new Float64Array(out.length)
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          let sum = 0
          for (let k = -radius; k <= radius; k++)
            sum +=
              kernel[k + radius] *
              plane[y * width + Math.min(width - 1, Math.max(0, x + k))]
          rows[y * width + x] = sum
        }
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          let sum = 0
          for (let k = -radius; k <= radius; k++)
            sum +=
              kernel[k + radius] *
              rows[Math.min(height - 1, Math.max(0, y + k)) * width + x]
          out[y * width + x] = clampByte(sum)
        }
    },
  },
  // JPEG's lossy step: quantize each 8×8 block's DCT coefficients. The table is scaled
  // continuously, where a quality setting moves in 100 steps, and capped at 255 as in
  // baseline JPEG. Each plane is quantized with the luminance table.
  jpeg: {
    steps: () => 2500,
    // The table scale, expressed as the quality setting libjpeg maps to that scale.
    amount(strength) {
      const scale = strength * 0.02,
        quality = scale > 1 ? 50 / scale : 100 - 50 * scale
      return {
        text: 'quality {value}',
        value: quality,
        digits: quality < 20 ? 1 : 0,
      }
    },
    make({ width, height }, strength, plane, out) {
      const scale = strength * 0.02,
        table = LUMINANCE.map((q) =>
          Math.min(255, Math.max(1, Math.round(q * scale)))
        ),
        block = new Float64Array(64),
        temp = new Float64Array(64)
      out.set(plane)
      for (let by = 0; by + 8 <= height; by += 8)
        for (let bx = 0; bx + 8 <= width; bx += 8) {
          // Forward DCT: rows, then columns.
          for (let y = 0; y < 8; y++)
            for (let u = 0; u < 8; u++) {
              let sum = 0
              for (let x = 0; x < 8; x++)
                sum +=
                  COSINES[u * 8 + x] * (plane[(by + y) * width + bx + x] - 128)
              temp[y * 8 + u] = sum
            }
          for (let u = 0; u < 8; u++)
            for (let v = 0; v < 8; v++) {
              let sum = 0
              for (let y = 0; y < 8; y++)
                sum += COSINES[v * 8 + y] * temp[y * 8 + u]
              const q = table[v * 8 + u]
              block[v * 8 + u] = Math.round(sum / q) * q
            }
          // Inverse DCT: columns, then rows.
          for (let u = 0; u < 8; u++)
            for (let y = 0; y < 8; y++) {
              let sum = 0
              for (let v = 0; v < 8; v++)
                sum += COSINES[v * 8 + y] * block[v * 8 + u]
              temp[y * 8 + u] = sum
            }
          for (let y = 0; y < 8; y++)
            for (let x = 0; x < 8; x++) {
              let sum = 0
              for (let u = 0; u < 8; u++)
                sum += COSINES[u * 8 + x] * temp[y * 8 + u]
              out[(by + y) * width + bx + x] = clampByte(sum + 128)
            }
        }
    },
  },
}

/** Apply one distortion at one strength. Returns new planes. */
export function distort(image, name, strength) {
  return image.planes.map((plane, index) => {
    const out = new Uint8ClampedArray(plane.length)
    if (strength) kinds[name].make(image, strength, plane, out, index)
    else out.set(plane)
    return out
  })
}

/** Mean squared error against the original planes. */
export function error(image, planes) {
  let sum = 0
  planes.forEach((plane, index) => {
    const original = image.planes[index]
    for (let i = 0; i < plane.length; i++) sum += (plane[i] - original[i]) ** 2
  })
  return sum / (image.pixels * planes.length)
}

/** The strength whose pixel error lands closest to the target. A kind that cannot reach
 * the target returns its maximum. */
export function solve(image, name, target) {
  const key = name + ':' + target
  if (image.solved.has(key)) return image.solved.get(key)
  const steps = kinds[name].steps(image),
    measure = (strength) => error(image, distort(image, name, strength))
  let low = 0,
    high = steps
  if (target > 0 && steps) {
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (measure(middle) < target) low = middle
      else high = middle
    }
    if (Math.abs(measure(low) - target) < Math.abs(measure(high) - target))
      high = low
  } else high = 0
  image.solved.set(key, high)
  return high
}

/** Planes back to RGBA: one plane is gray, three are red, green and blue. */
export function rgba({ width, height }, planes) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = planes[0][i]
    data[i * 4 + 1] = planes[planes.length > 1 ? 1 : 0][i]
    data[i * 4 + 2] = planes[planes.length > 1 ? 2 : 0][i]
    data[i * 4 + 3] = 255
  }
  return { width, height, data }
}
