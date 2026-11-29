/**
 * Implements Dan Weber's ssim-specific logic.
 *
 * @namespace weberSsim
 */
import { ImageMatrix, MSSIMMatrix, Options } from './types'

function edgeHandler(
  w: number,
  h: number,
  sumArray: ArrayLike<number>,
  matrixWidth: number
) {
  const rightEdge = sumArray[h * matrixWidth + w + 1]
  const bottomEdge = sumArray[(h + 1) * matrixWidth + w]
  const bottomRightEdge = sumArray[(h + 1) * matrixWidth + w + 1]
  return { rightEdge, bottomEdge, bottomRightEdge }
}

export function partialSumMatrix1(
  pixels: ImageMatrix,
  f: (v: number, x: number, y: number) => number
) {
  const { width, height, data } = pixels
  const matrixWidth = width + 1
  const matrixHeight = height + 1
  // Squared 8-bit pixel sums overflow Int32 above 33,025 bright pixels.
  const sumArray = new Float64Array(matrixWidth * matrixHeight)
  for (let h = height - 1; h >= 0; --h) {
    for (let w = width - 1; w >= 0; --w) {
      const { rightEdge, bottomEdge, bottomRightEdge } = edgeHandler(
        w,
        h,
        sumArray,
        matrixWidth
      )

      sumArray[h * matrixWidth + w] =
        f(data[h * width + w], w, h) + rightEdge + bottomEdge - bottomRightEdge
    }
  }
  return { data: sumArray, height: matrixHeight, width: matrixWidth }
}

export function partialSumMatrix2(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  f: (a: number, b: number, x: number, y: number) => number
) {
  const { width, height, data: data1 } = pixels1
  const { data: data2 } = pixels2
  const matrixWidth = width + 1
  const matrixHeight = height + 1
  // Squared 8-bit pixel sums overflow Int32 above 33,025 bright pixels.
  const sumArray = new Float64Array(matrixWidth * matrixHeight)
  for (let h = height - 1; h >= 0; --h) {
    for (let w = width - 1; w >= 0; --w) {
      const { rightEdge, bottomEdge, bottomRightEdge } = edgeHandler(
        w,
        h,
        sumArray,
        matrixWidth
      )
      const offset = h * width + w
      sumArray[h * matrixWidth + w] =
        f(data1[offset], data2[offset], w, h) +
        rightEdge +
        bottomEdge -
        bottomRightEdge
    }
  }
  return { data: sumArray, height: matrixHeight, width: matrixWidth }
}

export function windowMatrix(
  sumMatrix: ImageMatrix,
  windowSize: number,
  divisor: number
) {
  const { width: matrixWidth, height: matrixHeight, data: sumArray } = sumMatrix
  const imageWidth = matrixWidth - 1
  const imageHeight = matrixHeight - 1
  const windowWidth = imageWidth - windowSize + 1
  const windowHeight = imageHeight - windowSize + 1
  const windows = new Float64Array(windowWidth * windowHeight)
  for (let h = 0; h < imageHeight; ++h) {
    for (let w = 0; w < imageWidth; ++w) {
      if (w < windowWidth && h < windowHeight) {
        const sum =
          // value at (w,h)
          sumArray[matrixWidth * h + w] -
          // value at (w+windowSize,h) == right side
          sumArray[matrixWidth * h + w + windowSize] -
          // value at (w,h+windowSize) == bottom side
          sumArray[matrixWidth * (h + windowSize) + w] +
          // value at (w+windowSize, h+windowSize) == bottomRight corner
          sumArray[matrixWidth * (h + windowSize) + w + windowSize]

        windows[h * windowWidth + w] = Math.trunc(sum / divisor)
      }
    }
  }
  return { height: windowHeight, width: windowWidth, data: windows }
}

export function windowSums(pixels: ImageMatrix, windowSize: number) {
  return windowMatrix(
    partialSumMatrix1(pixels, (a) => a),
    windowSize,
    1
  )
}

export function windowVariance(
  pixels: ImageMatrix,
  sums: ImageMatrix,
  windowSize: number
) {
  const varianceCalculation = (v: number) => v * v
  const windowSquared = windowSize * windowSize
  const varX = windowMatrix(
    partialSumMatrix1(pixels, varianceCalculation),
    windowSize,
    1
  )
  for (let i = 0; i < sums.data.length; ++i) {
    const mean = sums.data[i] / windowSquared
    const sumSquares = varX.data[i] / windowSquared

    const squareMeans = mean * mean
    // Retain legacy fixed-point quantization without 32-bit wrapping.
    varX.data[i] = Math.trunc(1024 * (sumSquares - squareMeans))
  }
  return varX
}

export function windowCovariance(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  sums1: ImageMatrix,
  sums2: ImageMatrix,
  windowSize: number
) {
  const covarianceCalculation = (a: number, b: number) => a * b
  const windowSquared = windowSize * windowSize
  const covXY = windowMatrix(
    partialSumMatrix2(pixels1, pixels2, covarianceCalculation),
    windowSize,
    1
  )
  for (let i = 0; i < sums1.data.length; ++i) {
    covXY.data[i] = Math.trunc(
      1024 *
        (covXY.data[i] / windowSquared -
          (sums1.data[i] / windowSquared) * (sums2.data[i] / windowSquared))
    )
  }
  return covXY
}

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
  options: Options
): MSSIMMatrix {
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
      const a = (pixels1.data[input] + 0.5) | 0
      const b = (pixels2.data[input] + 0.5) | 0
      sumX[x] += a
      sumY[x] += b
      squareX[x] += a * a
      squareY[x] += b * b
      product[x] += a * b
    }
  }
  const width = pixels1.width - windowSize + 1
  const height = pixels1.height - windowSize + 1
  const ssims = new Array<number>(width * height)
  let mssim = 0
  let index = 0
  for (let y = 0; y < height; y++) {
    if (y > 0) {
      for (let x = 0; x < pixels1.width; x++) {
        const top = (y - 1) * pixels1.width + x
        const bottom = top + windowSize * pixels1.width
        const a = (pixels1.data[top] + 0.5) | 0
        const b = (pixels2.data[top] + 0.5) | 0
        const c = (pixels1.data[bottom] + 0.5) | 0
        const d = (pixels2.data[bottom] + 0.5) | 0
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
      const score = (na * nb) / da / db
      ssims[index] = score
      mssim = index === 0 ? score : mssim + (score - mssim) / (index + 1)
      // Slide horizontally through those same moments. Preserve score and
      // mean accumulation order, including the reference 1/1024 truncation.
      const next = x + windowSize
      if (next < pixels1.width) {
        sx += sumX[next] - sumX[x]
        sy += sumY[next] - sumY[x]
        xx += squareX[next] - squareX[x]
        yy += squareY[next] - squareY[x]
        xy += product[next] - product[x]
      }
    }
  }
  return { data: ssims, width, height, mssim }
}
