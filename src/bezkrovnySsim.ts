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
  options: Options
) {
  const { windowSize, bitDepth, k1, k2 } = options
  const width = Math.ceil(pixels1.width / windowSize)
  const height = Math.ceil(pixels1.height / windowSize)
  const data = new Array<number>(width * height)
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
      data[counter++] = numerator / (denom1 * denom2)
    }
  }
  return { data, width, height }
}
