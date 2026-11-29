import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { fspecial } from '../../../dist/matlab/fspecial.js'
import { round } from '../../helpers/round.ts'

describe('fspecial', () => {
  test('should create a gaussian low pass filter of different dimensions', () => {
    const fspecial3 = fspecial('gaussian', 3)
    const fspecial11 = fspecial('gaussian', 11)

    assert.strictEqual(fspecial3.height, 3)
    assert.strictEqual(fspecial3.width, 3)
    assert.strictEqual(round(fspecial3.data[0]), 0.095)
    assert.strictEqual(round(fspecial3.data[1 * fspecial3.width + 1]), 0.148)

    assert.strictEqual(fspecial11.height, 11)
    assert.strictEqual(fspecial11.width, 11)
    assert.strictEqual(round(fspecial11.data[0]), 0)
    assert.strictEqual(round(fspecial11.data[0 * fspecial11.width + 1]), 0)
    assert.strictEqual(round(fspecial11.data[5 * fspecial11.width + 5]), 0.071)
  })

  test('should default to "gaussian" with length 3 and sigma of 1.5', () => {
    const fspecialDefault = fspecial()
    const fspecialGaussian = fspecial('gaussian', 3, 1.5)

    assert.deepStrictEqual(fspecialDefault, fspecialGaussian)
  })
})
