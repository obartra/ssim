import type { ImageMatrix, Matrix, Options } from './types'

/** Both Gaussian variants use the same five weighted local moments. Keep the
 * historical tap order and normalization, without MATLAB matrix intermediates. */
function weights(size: number, separable: boolean): number[] {
  const length = separable ? 2 * Math.floor(size / 2) + 1 : size
  const result = new Array<number>(separable ? length : length * length)
  const center = (length - 1) / 2
  let sum = 0
  for (let i = 0; i < result.length; i++) {
    const x = (separable ? i : i % length) - center
    const y = separable ? 0 : Math.floor(i / length) - center
    const z = Math.abs(x) / 1.5
    const value = separable
      ? Math.exp(-(z ** 2) / 2) / (1.5 * 2.5066282746310007)
      : Math.exp(-(x ** 2 + y ** 2) / (2 * 1.5 ** 2))
    result[i] = value
    sum += value
  }
  for (let i = 0; i < result.length; i++) result[i] /= sum
  // fspecial normalizes once; originalSsim historically normalizes again.
  if (!separable) {
    sum = 0
    for (let i = 0; i < result.length; i++) sum += result[i]
    for (let i = 0; i < result.length; i++) result[i] /= sum
  }
  return result
}

export function gaussianSsim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  separable: boolean
): Matrix {
  const kernel = weights(options.windowSize, separable)
  const size = separable ? kernel.length : options.windowSize
  const width = pixels1.width - size + 1
  const height = pixels1.height - size + 1
  const data = new Array<number>(width * height)
  const a = pixels1.data,
    b = pixels2.data
  const L = 2 ** options.bitDepth - 1
  // Preserve the legacy UQI behavior when either stability constant is zero.
  let c1 = (options.k1 * L) ** 2
  let c2 = (options.k2 * L) ** 2
  if (!(c1 > 0 && c2 > 0)) {
    c1 = 0
    c2 = 0
  }
  // Horizontal moments live in a ring, rather than five full images.
  const rows = new Float64Array(separable ? size * width * 5 : 0)
  const slots = new Float64Array(separable ? size : 0)
  let nextRow = 0
  for (let y = 0; y < height; y++) {
    if (separable) {
      for (; nextRow < y + size; nextRow++) {
        const rowOffset = (nextRow % size) * width * 5
        for (let x = 0; x < width; x++) {
          let sx = 0,
            sy = 0,
            xx = 0,
            yy = 0,
            xy = 0
          for (let tap = 0; tap < size; tap++) {
            const index = nextRow * pixels1.width + x + size - 1 - tap
            const av = a[index],
              bv = b[index],
              weight = kernel[tap]
            sx += av * weight
            sy += bv * weight
            xx += av * av * weight
            yy += bv * bv * weight
            xy += av * bv * weight
          }
          const offset = rowOffset + x * 5
          rows[offset] = sx
          rows[offset + 1] = sy
          rows[offset + 2] = xx
          rows[offset + 3] = yy
          rows[offset + 4] = xy
        }
      }
    }
    if (separable) {
      for (let tap = 0; tap < size; tap++)
        slots[tap] = ((y + size - 1 - tap) % size) * width * 5
    }
    for (let x = 0; x < width; x++) {
      let sx = 0,
        sy = 0,
        xx = 0,
        yy = 0,
        xy = 0
      if (separable) {
        for (let tap = 0; tap < size; tap++) {
          const offset = slots[tap] + x * 5
          const weight = kernel[tap]
          sx += rows[offset] * weight
          sy += rows[offset + 1] * weight
          xx += rows[offset + 2] * weight
          yy += rows[offset + 3] * weight
          xy += rows[offset + 4] * weight
        }
      } else if (size === 2) {
        // A 2x2 Gaussian is uniform. The old box-convolution shortcut summed
        // vertical columns before scaling, which matters for fractional inputs.
        for (let column = 0; column < size; column++) {
          let ax = 0,
            by = 0,
            axx = 0,
            byy = 0,
            axy = 0
          for (let row = 0; row < size; row++) {
            const index =
              (y + size - 1 - row) * pixels1.width + x + size - 1 - column
            const av = a[index],
              bv = b[index]
            ax += av
            by += bv
            axx += av * av
            byy += bv * bv
            axy += av * bv
          }
          sx += ax
          sy += by
          xx += axx
          yy += byy
          xy += axy
        }
        sx *= kernel[0]
        sy *= kernel[0]
        xx *= kernel[0]
        yy *= kernel[0]
        xy *= kernel[0]
      } else {
        for (let row = 0; row < size; row++) {
          for (let column = 0; column < size; column++) {
            const index =
              (y + size - 1 - row) * pixels1.width + x + size - 1 - column
            const av = a[index],
              bv = b[index]
            const weight = kernel[kernel.length - 1 - row * size - column]
            sx += av * weight
            sy += bv * weight
            xx += av * av * weight
            yy += bv * bv * weight
            xy += av * bv * weight
          }
        }
      }
      const mx2 = sx * sx,
        my2 = sy * sy,
        mxy = sx * sy
      const vx = xx - mx2,
        vy = yy - my2,
        cov = xy - mxy
      data[y * width + x] =
        ((2 * mxy + c1) * (2 * cov + c2)) / ((mx2 + my2 + c1) * (vx + vy + c2))
    }
  }
  return { data, width, height }
}
