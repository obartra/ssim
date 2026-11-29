import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { imfilter } from '../../../dist/matlab/imfilter.js'

describe('imfilter', () => {
  test('should match Matlab symmetric, same imfilter', () => {
    const A = {
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6],
      width: 4,
      height: 4,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }
    const C = {
      data: [2, 3, 5, 7, 6, 7, 9, 11, 14, 15, 7, 9, 12, 3, 5, 7],
      width: 4,
      height: 4,
    }

    assert.deepStrictEqual(imfilter(A, f), C)
  })

  test('should return a matrix of the same dimensions when resSize is "same"', () => {
    const A = {
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6],
      width: 4,
      height: 4,
    }
    const B = {
      data: [1, 2, 3, 5, 6, 7, 9, 0, 1, 3, 4, 5],
      width: 3,
      height: 4,
    }
    const C = {
      data: [1, 2, 3, 5, 6, 7, 9, 0, 1],
      width: 3,
      height: 3,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }

    const imfilter1 = imfilter(A, f)
    const imfilter2 = imfilter(B, f)
    const imfilter3 = imfilter(C, f)

    assert.deepStrictEqual(imfilter1.height, A.height)
    assert.deepStrictEqual(imfilter1.width, A.width)
    assert.deepStrictEqual(imfilter2.height, B.height)
    assert.deepStrictEqual(imfilter2.width, B.width)
    assert.deepStrictEqual(imfilter3.height, C.height)
    assert.deepStrictEqual(imfilter3.width, C.width)
  })

  test('should produce the same output when resSize is "same", "valid" and omitted', () => {
    const mx = {
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6],
      width: 4,
      height: 4,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }
    const C = {
      data: [2, 3, 5, 7, 6, 7, 9, 11, 14, 15, 7, 9, 12, 3, 5, 7],
      width: 4,
      height: 4,
    }

    assert.deepStrictEqual(imfilter(mx, f), C)
    assert.deepStrictEqual(imfilter(mx, f, 'symmetric'), C)
    assert.deepStrictEqual(imfilter(mx, f, 'symmetric', 'same'), C)
    assert.deepStrictEqual(imfilter(mx, f, 'symmetric', 'valid'), C)
  })

  test('should produce different resSize is "same" from when it is "full"', () => {
    const A = {
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6],
      width: 4,
      height: 4,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }
    const C = {
      data: [2, 3, 5, 7, 6, 7, 9, 11, 14, 15, 7, 9, 12, 3, 5, 7],
      width: 4,
      height: 4,
    }

    assert.deepStrictEqual(imfilter(A, f, 'symmetric', 'same'), C)
    assert.notDeepStrictEqual(
      imfilter(A, f, 'symmetric', 'full'),
      imfilter(A, f, 'symmetric', 'same')
    )
  })

  test('should not remove the last row when the number of rows is odd', () => {
    const A = {
      data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2],
      width: 4,
      height: 3,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }

    assert.deepStrictEqual(imfilter(A, f).height, 3)
  })

  test('should not remove the last column when the number of columns is odd', () => {
    const A = {
      data: [1, 2, 3, 5, 6, 7, 9, 0, 1, 12, 3, 5],
      width: 3,
      height: 4,
    }
    const f = {
      data: [0, 1, 1, 0],
      width: 2,
      height: 2,
    }

    assert.deepStrictEqual(imfilter(A, f).width, 3)
  })
})

test('an odd-sized identity filter preserves boundary pixels and dimensions', () => {
  const image = { width: 2, height: 2, data: [10, 20, 30, 40] }
  const identity = { width: 3, height: 3, data: [0, 0, 0, 0, 1, 0, 0, 0, 0] }
  assert.deepStrictEqual(imfilter(image, identity), image)
})
