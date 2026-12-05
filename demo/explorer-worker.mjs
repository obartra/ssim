/** Distortion explorer: alter one image five ways so that every version has the same pixel
 * error (MSE), then score each with SSIM. All distortions are plain arithmetic, so every
 * browser produces the same pixels and the same scores. */
import { ssim } from './ssim/index.mjs'
import { colorize } from './ramp.mjs'

let width, height, reference, referenceRgba, mean, order, salt, dither, palette
let targets = [],
  warming
const solved = new Map()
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

/** Each kind maps an integer strength (0 = unchanged) to pixels. Error grows with strength.
 * `amount` names that strength in the distortion's own unit. */
const kinds = {
  identical: {
    steps: 0,
    make: (_, out) => out.set(reference),
    amount: () => 'no change',
  },
  // Mean shift: add a constant to every pixel. Pixels are whole numbers, so a fractional
  // shift rounds up on a fixed share of them; that is what lets it reach any error level.
  brightness: {
    steps: 2400,
    amount: (strength) => `+${(strength * 0.05).toFixed(1)} levels`,
    make(strength, out) {
      const shift = strength * 0.05,
        whole = Math.floor(shift),
        share = shift - whole
      for (let i = 0; i < out.length; i++)
        out[i] = clampByte(reference[i] + whole + (dither[i] < share ? 1 : 0))
    },
  },
  // Contrast stretch: scale every pixel's distance from the mean.
  contrast: {
    steps: 2000,
    amount: (strength) => `×${(1 + strength * 0.002).toFixed(2)}`,
    make(strength, out) {
      const gain = 1 + strength * 0.002
      for (let i = 0; i < out.length; i++)
        out[i] = clampByte(mean + (reference[i] - mean) * gain)
    },
  },
  // Impulse noise: set pixels to black or white, in a fixed pseudo-random order.
  noise: {
    steps: 0, // Set once the image is known: up to half of its pixels.
    amount: (strength) =>
      `${((100 * strength) / reference.length).toFixed(2)}% of pixels`,
    make(strength, out) {
      out.set(reference)
      for (let i = 0; i < strength; i++) out[order[i]] = salt[i]
    },
  },
  // Gaussian blur, separable, edges repeated.
  blur: {
    steps: 800,
    amount: (strength) => `sigma ${(strength * 0.01).toFixed(2)} px`,
    make(strength, out) {
      const sigma = strength * 0.01
      if (sigma < 0.05) return out.set(reference)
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
              reference[y * width + Math.min(width - 1, Math.max(0, x + k))]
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
  // continuously, where a quality setting moves in 100 steps, and capped at 255 as in baseline JPEG.
  jpeg: {
    steps: 2500,
    // The table scale, expressed as the quality setting libjpeg maps to that scale.
    amount(strength) {
      const scale = strength * 0.02,
        quality = scale > 1 ? 50 / scale : 100 - 50 * scale
      return `quality ${quality.toFixed(quality < 20 ? 1 : 0)}`
    },
    make(strength, out) {
      const scale = strength * 0.02,
        table = LUMINANCE.map((q) =>
          Math.min(255, Math.max(1, Math.round(q * scale)))
        ),
        block = new Float64Array(64),
        temp = new Float64Array(64)
      out.set(reference)
      for (let by = 0; by + 8 <= height; by += 8)
        for (let bx = 0; bx + 8 <= width; bx += 8) {
          // Forward DCT: rows, then columns.
          for (let y = 0; y < 8; y++)
            for (let u = 0; u < 8; u++) {
              let sum = 0
              for (let x = 0; x < 8; x++)
                sum +=
                  COSINES[u * 8 + x] *
                  (reference[(by + y) * width + bx + x] - 128)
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

function error(pixels) {
  let sum = 0
  for (let i = 0; i < pixels.length; i++) sum += (pixels[i] - reference[i]) ** 2
  return sum / pixels.length
}
/** The strength whose pixel error lands closest to the target. Error rises with strength,
 * so a binary search finds it; a kind that cannot reach the target returns its maximum. */
function solve(name, target) {
  const key = name + ':' + target
  if (solved.has(key)) return solved.get(key)
  const { steps, make } = kinds[name],
    scratch = new Uint8ClampedArray(reference.length),
    measure = (strength) => (make(strength, scratch), error(scratch))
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
  solved.set(key, high)
  return high
}
function level(target) {
  const tiles = [],
    transfer = []
  for (const [name, { make, amount }] of Object.entries(kinds)) {
    const gray = new Uint8ClampedArray(reference.length),
      rgba = new Uint8ClampedArray(reference.length * 4).fill(255),
      strength = target ? solve(name, target) : 0
    if (strength) make(strength, gray)
    else gray.set(reference)
    for (let i = 0; i < gray.length; i++)
      rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = gray[i]
    const { mssim, ssim_map } = ssim(
        referenceRgba,
        { width, height, data: rgba },
        { map: true }
      ),
      map = colorize(ssim_map.data, palette)
    tiles.push({
      name,
      score: mssim,
      error: error(gray),
      amount: strength ? amount(strength) : 'no change',
      image: rgba,
      map,
      mapWidth: ssim_map.width,
      mapHeight: ssim_map.height,
    })
    transfer.push(rgba.buffer, map.buffer)
  }
  return [{ type: 'level', target, width, height, tiles }, transfer]
}

/** Between requests, solve the remaining slider positions one at a time, so dragging
 * later meets answers that are already worked out. */
function warm() {
  warming = undefined
  for (const target of targets)
    for (const name of Object.keys(kinds))
      if (!solved.has(name + ':' + target)) {
        solve(name, target)
        warming = setTimeout(warm)
        return
      }
}

self.onmessage = ({ data }) => {
  try {
    if (data.type === 'init') {
      ;({ width, height } = data.image)
      palette = data.palette
      referenceRgba = {
        width,
        height,
        data: new Uint8ClampedArray(data.image.data),
      }
      reference = new Uint8ClampedArray(width * height)
      let total = 0
      for (let i = 0; i < reference.length; i++) {
        const p = i * 4,
          d = referenceRgba.data
        total += reference[i] = Math.round(
          0.298936021293775 * d[p] +
            0.587043074451121 * d[p + 1] +
            0.114020904255103 * d[p + 2]
        )
      }
      mean = total / reference.length
      // Use the same luminance everywhere, so a zero-strength tile scores exactly 1.
      for (let i = 0; i < reference.length; i++)
        referenceRgba.data.set(
          [reference[i], reference[i], reference[i], 255],
          i * 4
        )
      // Mulberry32: a small seeded generator, so the noise is the same on every visit.
      let seed = 0x5551
      const random = () => {
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
      dither = Float32Array.from(reference, random)
      order = Uint32Array.from(reference, (_, i) => i)
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[order[i], order[j]] = [order[j], order[i]]
      }
      salt = Uint8Array.from(reference, () => (random() < 0.5 ? 0 : 255))
      kinds.noise.steps = reference.length >> 1
      targets = data.targets
      self.postMessage({ type: 'ready' })
    } else if (data.type === 'level') {
      self.postMessage(...level(data.target))
      warming ??= setTimeout(warm)
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message })
  }
}
