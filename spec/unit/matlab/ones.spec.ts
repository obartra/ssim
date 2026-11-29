import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { ones } from '../../../dist/matlab/ones.js'
import { flatDataToMx } from '../../helpers/util.ts'

describe('ones', () => {
  test('should create a matrix of the specified size with all ones', () => {
    assert.deepStrictEqual(flatDataToMx(ones(4)), [
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
    ])
  })

  test('should create a matrix with different width and height when multiple params are set', () => {
    assert.deepStrictEqual(flatDataToMx(ones(1, 4)), [[1, 1, 1, 1]])
  })
})
