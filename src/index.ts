/** Synchronous JavaScript SSIM API; image decoding stays in the application. */
import { ssim as fastSsim } from './ssim'
import { originalSsim } from './originalSsim'
import { bezkrovnySsim } from './bezkrovnySsim'
import { weberSsim } from './weberSsim'
import { referenceSsim } from './referenceSsim'
import { prepareComparison } from './prepare'
import { finishComparison } from './result'
import type { ImageData, Options, SsimResult, SsimMapResult } from './types'

export { getOptions } from './options'
export type {
  Options,
  Matrix,
  ImageData,
  SsimResult,
  SsimMapResult,
} from './types'

const kernels = {
  gaussian: referenceSsim,
  fast: fastSsim,
  original: originalSsim,
  bezkrovny: bezkrovnySsim,
  weber: weberSsim,
}

/** Compare decoded RGBA images. The default implementation never initializes WASM. */
export function ssim(
  image1: ImageData,
  image2: ImageData,
  userOptions: Partial<Options> & { map: true }
): SsimMapResult
export function ssim(
  image1: ImageData,
  image2: ImageData,
  userOptions?: Partial<Options>
): SsimResult
export function ssim(
  image1: ImageData,
  image2: ImageData,
  userOptions?: Partial<Options>
): SsimResult {
  const start = Date.now()
  const { pixels1, pixels2, options } = prepareComparison(
    image1,
    image2,
    userOptions
  )
  return finishComparison(
    kernels[options.ssim](pixels1, pixels2, options, options.map),
    start,
    options.map
  )
}
export default ssim
