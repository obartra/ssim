import { ssim } from '../../dist/index.js'
import type { ImageData, Options } from '../../dist/types.js'

/** Historical map assertions explicitly request maps; score-default checks are separate. */
export const ssimWithMap = (
  a: ImageData,
  b: ImageData,
  options?: Partial<Options>
) => ssim(a, b, { ...options, map: true })
