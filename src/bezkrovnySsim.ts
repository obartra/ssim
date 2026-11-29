/**
 * Implements Bezkrovny's ssim-specific logic.
 *
 * Refactor of the TypeScript SSIM implementation by Bezkrovny, modified to match the api of ssim.js
 * and reduce duplication.
 *
 * The original work is available at: https://github.com/igor-bezkrovny/image-quantization which is
 * itself a port of the Java SSIM implementation available at https://github.com/rhys-e/structural-similarity
 * both under MIT license
 *
 * @namespace bezkrovnySsim
 */
import type { Options, ImageMatrix } from './types'

/** Non-overlapping SSIM windows, including partial windows at the image edges. */
export function bezkrovnySsim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  map = true
) {
  const { windowSize, bitDepth, k1, k2 } = options
  if (
    pixels1.data instanceof Uint8Array &&
    pixels2.data instanceof Uint8Array &&
    windowSize <= 64 &&
    k1 === 0.01 &&
    k2 === 0.03 &&
    bitDepth === 8
  ) {
    return byteBlocks(pixels1, pixels2, options, map)
  }
  const width = Math.ceil(pixels1.width / windowSize)
  const height = Math.ceil(pixels1.height / windowSize)
  const data = map ? new Array<number>(width * height) : []
  let sum = 0
  const L = 2 ** bitDepth - 1
  const c1 = (k1 * L) ** 2
  const c2 = (k2 * L) ** 2
  let counter = 0
  for (let y = 0; y < pixels1.height; y += windowSize) {
    for (let x = 0; x < pixels1.width; x += windowSize) {
      const endX = Math.min(pixels1.width, x + windowSize)
      const endY = Math.min(pixels1.height, y + windowSize)
      const count = (endX - x) * (endY - y)
      let sumX = 0,
        sumY = 0
      // Match the previous cropped-array mean's row-major accumulation order.
      for (let row = y; row < endY; row++) {
        for (let column = x; column < endX; column++) {
          const offset = row * pixels1.width + column
          sumX += pixels1.data[offset]
          sumY += pixels2.data[offset]
        }
      }
      const meanX = sumX / count,
        meanY = sumY / count
      let varianceX = 0,
        varianceY = 0,
        covariance = 0
      // All three moments use the previous reverse accumulation order. Fuse
      // their passes without allocating/copying two arrays for each window.
      for (let row = endY - 1; row >= y; row--) {
        for (let column = endX - 1; column >= x; column--) {
          const offset = row * pixels1.width + column
          const dx = pixels1.data[offset] - meanX
          const dy = pixels2.data[offset] - meanY
          varianceX += dx ** 2
          varianceY += dy ** 2
          covariance += dx * dy
        }
      }
      varianceX /= count
      varianceY /= count
      covariance /= count
      const numerator = (2 * meanX * meanY + c1) * (2 * covariance + c2)
      const denom1 = meanX ** 2 + meanY ** 2 + c1
      const denom2 = varianceX + varianceY + c2
      const value = numerator / (denom1 * denom2)
      if (map) data[counter] = value
      else sum += value
      counter++
    }
  }
  return {
    data,
    width,
    height,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}

/** Small byte-block sums/products are exact, including N*sumSquares-sum^2.
 * Scale C1/C2 by N^2 to evaluate SSIM without per-block moment divisions.
 * Fractional inputs, large blocks, and custom constants retain centered moments. */
function byteBlocks(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  map = true
) {
  const { windowSize, bitDepth, k1, k2 } = options
  const { width: sourceWidth, height: sourceHeight, data: a } = pixels1
  const b = pixels2.data
  const width = Math.ceil(sourceWidth / windowSize),
    height = Math.ceil(sourceHeight / windowSize)
  const data = map ? new Array<number>(width * height) : []
  let sum = 0
  const L = 2 ** bitDepth - 1,
    c1 = (k1 * L) ** 2,
    c2 = (k2 * L) ** 2
  let index = 0
  for (let y = 0; y < sourceHeight; y += windowSize) {
    for (let x = 0; x < sourceWidth; x += windowSize) {
      const endY = Math.min(sourceHeight, y + windowSize),
        endX = Math.min(sourceWidth, x + windowSize)
      const count = (endX - x) * (endY - y)
      let sx = 0,
        sy = 0,
        xx = 0,
        yy = 0,
        xy = 0
      for (let row = y; row < endY; row++)
        for (let column = x; column < endX; column++) {
          const offset = row * sourceWidth + column,
            av = a[offset],
            bv = b[offset]
          sx += av
          sy += bv
          xx += av * av
          yy += bv * bv
          xy += av * bv
        }
      const countSquared = count * count
      const c1n = c1 * countSquared,
        c2n = c2 * countSquared
      const meanProduct = sx * sy
      const meanSquares = sx * sx + sy * sy
      const covariance = count * xy - meanProduct
      const variances = count * (xx + yy) - meanSquares
      const value =
        ((2 * meanProduct + c1n) * (2 * covariance + c2n)) /
        ((meanSquares + c1n) * (variances + c2n))
      if (map) data[index] = value
      else sum += value
      index++
    }
  }
  return {
    width,
    height,
    data,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}
