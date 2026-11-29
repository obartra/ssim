import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Matrix } from '../../../dist/index.js'
import { sub } from '../../../dist/matlab/sub.js'

const obj: Matrix = {
  data: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
  width: 4,
  height: 4,
}

describe('sub', () => {
  test('should retrieve a subwindow from a matrix', () => {
    const { width, height, data } = sub(obj, 0, 1, 0, 1)

    assert.strictEqual(height, 1)
    assert.strictEqual(width, 1)
    assert.deepStrictEqual(data, [11])
  })

  test('should retrieve a subwindow of any size with any offset', () => {
    const { width, height, data } = sub(obj, 0, 2, 2, 1)

    assert.strictEqual(height, 2)
    assert.strictEqual(width, 1)
    assert.deepStrictEqual(data, [19, 23])
  })
})
