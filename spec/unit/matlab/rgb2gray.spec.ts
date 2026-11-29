import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { rgb2gray, rgb2grayInteger } from '../../../dist/matlab/rgb2gray.js'

describe('rgb2gray', () => {
  test('should calculate luminance for RGB', () => {
    const luma = rgb2gray({ data: [100, 200, 50], width: 3, height: 1 }).data[0]

    assert.strictEqual(luma, 153)
  })

  test('should return the same value if all pixels are the same', () => {
    const luma = rgb2gray({ data: [200, 200, 200], width: 3, height: 1 })
      .data[0]

    assert.strictEqual(luma, 200)
  })

  test('should weight each color based on the ITU spec', () => {
    const rLuma = rgb2gray({ data: [100, 0, 0], width: 3, height: 1 }).data[0]
    const gLuma = rgb2gray({ data: [0, 100, 0], width: 3, height: 1 }).data[0]
    const bLuma = rgb2gray({ data: [0, 0, 100], width: 3, height: 1 }).data[0]

    assert.strictEqual(rLuma, 30)
    assert.strictEqual(gLuma, 59)
    assert.strictEqual(bLuma, 11)
  })

  test('should calculate luminance for RGB (int)', () => {
    const luma = rgb2grayInteger({ data: [100, 200, 50], width: 3, height: 1 })
      .data[0]

    assert.strictEqual(luma, 153)
  })

  test('should return the same value if all pixels are the same (int)', () => {
    const luma = rgb2grayInteger({ data: [200, 200, 200], width: 3, height: 1 })
      .data[0]

    assert.strictEqual(luma, 200)
  })

  test('should weight each color based on the ITU spec (int)', () => {
    const rLuma = rgb2grayInteger({ data: [100, 0, 0], width: 3, height: 1 })
      .data[0]
    const gLuma = rgb2grayInteger({ data: [0, 100, 0], width: 3, height: 1 })
      .data[0]
    const bLuma = rgb2grayInteger({ data: [0, 0, 100], width: 3, height: 1 })
      .data[0]

    assert.strictEqual(rLuma, 30)
    assert.strictEqual(gLuma, 59)
    assert.strictEqual(bLuma, 11)
  })
})
