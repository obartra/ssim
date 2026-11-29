import type { Matrix, MSSIMMatrix, SsimResult } from './types'

function mean2d(map: Matrix): number {
  let sum = 0
  for (let i = 0; i < map.data.length; i++) sum += map.data[i]
  return sum / map.data.length
}

export function finishComparison(
  map: Matrix,
  start: number,
  includeMap = true
): SsimResult {
  const mssim =
    (map as MSSIMMatrix).mssim !== undefined
      ? (map as MSSIMMatrix).mssim
      : mean2d(map)
  return {
    mssim,
    ...(includeMap ? { ssim_map: map } : {}),
    performance: Date.now() - start,
  }
}
