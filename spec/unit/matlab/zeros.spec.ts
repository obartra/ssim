import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { zeros } from '../../../dist/matlab/zeros.js'
import { flatDataToMx } from '../../helpers/util.ts'

describe('zeros', () => {
  test('should create a matrix of the specified size with all zeros', () => {
    assert.deepStrictEqual(flatDataToMx(zeros(4)), [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])
  })

  test('should create a matrix with different width and height when multiple params are set', () => {
    assert.deepStrictEqual(flatDataToMx(zeros(1, 4)), [[0, 0, 0, 0]])
  })
})
