import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { transpose } from '../../../dist/matlab/transpose.js'
import { ones } from '../../../dist/matlab/ones.js'

describe('transpose', () => {
  test('should transpose a vector', () => {
    assert.deepStrictEqual(transpose(ones(1, 4)), {
      data: [1, 1, 1, 1],
      width: 1,
      height: 4,
    })
  })

  test('should transpose a vertical vector into a matrix', () => {
    assert.deepStrictEqual(transpose(ones(4, 1)), {
      data: [1, 1, 1, 1],
      width: 4,
      height: 1,
    })
  })

  test('should transpose a matrix', () => {
    assert.deepStrictEqual(
      transpose({
        data: [1, 2, 3, 4, 5, 6],
        width: 3,
        height: 2,
      }),
      {
        data: [1, 4, 2, 5, 3, 6],
        width: 2,
        height: 3,
      }
    )
  })
})
