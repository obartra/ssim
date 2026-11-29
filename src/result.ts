import { mean2d } from './math'
import type { Matrix, MSSIMMatrix, SsimResult } from './types'

export function finishComparison(map: Matrix, start: number): SsimResult {
  const mssim =
    (map as MSSIMMatrix).mssim !== undefined
      ? (map as MSSIMMatrix).mssim
      : mean2d(map)
  return { mssim, ssim_map: map, performance: Date.now() - start }
}
