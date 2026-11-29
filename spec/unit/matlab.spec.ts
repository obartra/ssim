import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import * as matlab from '../../dist/matlab/index.js'

const methods: Array<keyof typeof matlab> = [
  'conv2',
  'filter2',
  'fspecial',
  'imfilter',
  'normpdf',
  'ones',
  'padarray',
  'rgb2gray',
  'skip2d',
  'transpose',
  'zeros',
]

describe('matlab', () => {
  test('should expose matlab related methods', () => {
    assert.strictEqual(typeof matlab, 'object')

    methods.forEach((method) =>
      assert.strictEqual(typeof matlab[method], 'function')
    )
  })
})
