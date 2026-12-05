import { gaussianSsim } from './gaussian'
import type { ImageMatrix, Options } from './types'

/** Separable Gaussian SSIM, preserving the legacy odd-window convention. */
export function ssim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  map = true
) {
  return gaussianSsim(pixels1, pixels2, options, true, false, map)
}
