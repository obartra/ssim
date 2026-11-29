import assert from 'node:assert/strict'
import type { Matrix } from '../../dist/types.js'

export function mean2d(matrix: Matrix): number {
  let sum = 0
  for (const value of matrix.data) sum += value
  return sum / matrix.data.length
}

/** Numerical equivalence is distinct from equality of JS evaluation orders. */
export function assertMapsClose(
  actual: Matrix,
  expected: Matrix,
  tolerance = 1e-12
) {
  assert.equal(actual.width, expected.width)
  assert.equal(actual.height, expected.height)
  assert.equal(actual.data.length, expected.data.length)
  for (let i = 0; i < actual.data.length; i++) {
    if (!(
      Object.is(actual.data[i], expected.data[i]) ||
      Math.abs(actual.data[i] - expected.data[i]) <= tolerance
    )) {
      assert.fail(`map[${i}]: ${actual.data[i]} vs ${expected.data[i]}`)
    }
  }
}
