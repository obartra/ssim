import type { ImageMatrix, MSSIMMatrix, Options } from './types'

/**
 * Generates a SSIM map based on two input image matrices.
 * Weber SSIM operates in linear time with sliding sums, squared sums, and
 * cross-products. Five vertical column moments serve every window in a row;
 * only O(image width) temporary moment storage is needed.
 *
 * Images must be a 2-Dimensional grayscale image.
 *
 * @method weberSsim
 * @param {ImageMatrix} pixels1 - The reference matrix
 * @param {ImageMatrix} pixels2 - The second matrix to compare against
 * @param {Options} options - The input options parameter
 * @returns {ImageMatrix} ssim_map - A matrix containing the map of computed
 * SSIMs
 * @public
 * @memberOf weberSsim
 */
export function weberSsim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  map = true
): MSSIMMatrix {
  const data1 =
    pixels1.data instanceof Uint8Array
      ? pixels1.data
      : Int32Array.from(pixels1.data, (value) => (value + 0.5) | 0)
  const data2 =
    pixels2.data instanceof Uint8Array
      ? pixels2.data
      : Int32Array.from(pixels2.data, (value) => (value + 0.5) | 0)
  const { bitDepth, k1, k2, windowSize } = options
  const L = 2 ** bitDepth - 1
  const c1 = k1 * L * (k1 * L)
  const c2 = k2 * L * (k2 * L)
  const windowSquared = windowSize * windowSize
  // Five vertical column moments, updated by removing the outgoing row and
  // adding the incoming row. Storage depends on width, not image area.
  // Rounded byte moments are exact integers; sliding does not accumulate drift.
  const columns = new Float64Array(pixels1.width * 5)
  const sumX = columns.subarray(0, pixels1.width)
  const sumY = columns.subarray(pixels1.width, pixels1.width * 2)
  const squareX = columns.subarray(pixels1.width * 2, pixels1.width * 3)
  const squareY = columns.subarray(pixels1.width * 3, pixels1.width * 4)
  const product = columns.subarray(pixels1.width * 4)
  for (let y = 0; y < windowSize; y++) {
    for (let x = 0; x < pixels1.width; x++) {
      const input = y * pixels1.width + x
      const a = data1[input]
      const b = data2[input]
      sumX[x] += a
      sumY[x] += b
      squareX[x] += a * a
      squareY[x] += b * b
      product[x] += a * b
    }
  }
  const width = pixels1.width - windowSize + 1
  const height = pixels1.height - windowSize + 1
  const ssims = map ? new Array<number>(width * height) : []
  let total = 0
  let correction = 0
  let index = 0
  for (let y = 0; y < height; y++) {
    let rowSum = 0
    if (y > 0) {
      for (let x = 0; x < pixels1.width; x++) {
        const top = (y - 1) * pixels1.width + x
        const bottom = top + windowSize * pixels1.width
        const a = data1[top]
        const b = data2[top]
        const c = data1[bottom]
        const d = data2[bottom]
        sumX[x] += c - a
        sumY[x] += d - b
        squareX[x] += c * c - a * a
        squareY[x] += d * d - b * b
        product[x] += c * d - a * b
      }
    }
    let sx = 0,
      sy = 0,
      xx = 0,
      yy = 0,
      xy = 0
    for (let x = 0; x < windowSize; x++) {
      sx += sumX[x]
      sy += sumY[x]
      xx += squareX[x]
      yy += squareY[x]
      xy += product[x]
    }
    for (let x = 0; x < width; x++, index++) {
      const meanx = sx / windowSquared
      const meany = sy / windowSquared
      // Preserve the reference fixed-point truncation and arithmetic order.
      const varx =
        Math.trunc(1024 * (xx / windowSquared - meanx * meanx)) / 1024
      const vary =
        Math.trunc(1024 * (yy / windowSquared - meany * meany)) / 1024
      const cov =
        Math.trunc(
          1024 *
            (xy / windowSquared - (sx / windowSquared) * (sy / windowSquared))
        ) / 1024
      const na = 2 * meanx * meany + c1
      const nb = 2 * cov + c2
      const da = meanx * meanx + meany * meany + c1
      const db = varx + vary + c2
      const score = (na * nb) / (da * db)
      if (map) ssims[index] = score
      rowSum += score
      // Slide horizontally through exact integer moments. The legacy
      // 1/1024 truncation remains; pooling uses compensated row sums.
      const next = x + windowSize
      if (next < pixels1.width) {
        sx += sumX[next] - sumX[x]
        sy += sumY[next] - sumY[x]
        xx += squareX[next] - squareX[x]
        yy += squareY[next] - squareY[x]
        xy += product[next] - product[x]
      }
    }
    const corrected = rowSum - correction
    const nextTotal = total + corrected
    correction = nextTotal - total - corrected
    total = nextTotal
  }
  return { data: ssims, width, height, mssim: total / (width * height) }
}
