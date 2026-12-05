import type { Matrix } from '../../dist/types.js'

export function flatMxToData(matrix: number[][]): Matrix {
  return {
    data: matrix.flat(),
    width: matrix[0].length,
    height: matrix.length,
  }
}
