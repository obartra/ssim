import type { ImageMatrix, Matrix, Options } from './types'
import { gaussianSsim } from './gaussian'

/** Author-reference Gaussian profile. Odd windows use separable filtering;
 * explicit even sizes retain their requested geometry through direct filtering. */
export function referenceSsim(
  a: ImageMatrix,
  b: ImageMatrix,
  options: Options,
  map = true
): Matrix {
  const L = 2 ** options.bitDepth - 1
  const c1 = (options.k1 * L) ** 2,
    c2 = (options.k2 * L) ** 2
  if (c1 > 0 && c2 > 0)
    return gaussianSsim(a, b, options, options.windowSize % 2 === 1, true, map)

  // Cold path for zero/underflowed constants: preserve the author's piecewise
  // equation, including 1 for two zero-valued patches, without changing legacy modes.
  const size = options.windowSize,
    center = (size - 1) / 2
  const weights = Array.from({ length: size * size }, (_, i) => {
    const x = (i % size) - center,
      y = Math.floor(i / size) - center
    return Math.exp(-(x * x + y * y) / (2 * 1.5 ** 2))
  })
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  for (let i = 0; i < weights.length; i++) weights[i] /= total
  const width = a.width - size + 1,
    height = a.height - size + 1
  const data = map ? new Array<number>(width * height) : []
  let sum = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let sx = 0,
        sy = 0,
        xx = 0,
        yy = 0,
        xy = 0
      for (let row = 0; row < size; row++)
        for (let column = 0; column < size; column++) {
          const i = (y + row) * a.width + x + column
          const av = a.data[i],
            bv = b.data[i],
            weight = weights[row * size + column]
          sx += av * weight
          sy += bv * weight
          xx += av * av * weight
          yy += bv * bv * weight
          xy += av * bv * weight
        }
      const numerator1 = 2 * sx * sy + c1
      const numerator2 = 2 * (xy - sx * sy) + c2
      const denominator1 = sx * sx + sy * sy + c1
      const denominator2 = xx - sx * sx + (yy - sy * sy) + c2
      const value =
        denominator1 * denominator2 > 0
          ? (numerator1 * numerator2) / (denominator1 * denominator2)
          : denominator1 !== 0 && denominator2 === 0
            ? numerator1 / denominator1
            : 1
      if (map) data[y * width + x] = value
      else sum += value
    }
  return {
    data,
    width,
    height,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}
