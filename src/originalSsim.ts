import { gaussianSsim } from './gaussian'
import type { ImageMatrix, Options } from './types'

/** Reference two-dimensional Gaussian SSIM, including even-sized windows. */
export function originalSsim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  map = true
) {
  return gaussianSsim(pixels1, pixels2, options, false, false, map)
}
