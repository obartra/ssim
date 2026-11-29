import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { defaults } from '../../dist/defaults.js'
import { downsample } from '../../dist/downsample.js'
import { samples } from '../helpers/matrices.ts'
import type { Options } from '../../dist/types.js'

describe('downsample', () => {
  let options: Options

  beforeEach(() => {
    options = { ...defaults }
  })
  test('should not honor max size parameter if it is more than half the size', () => {
    const A = { data: samples['24x18'].gray, width: 24, height: 18 }
    const B = { data: samples['24x18-degraded'].gray, width: 24, height: 18 }
    const limMaxSize: Options = {
      ...options,
      downsample: 'original',
      maxSize: 13,
    }

    const resized = downsample([A, B], limMaxSize)

    assert.partialDeepStrictEqual(resized[0], {
      width: 24,
      height: 18,
    })
    assert.partialDeepStrictEqual(resized[1], {
      width: 24,
      height: 18,
    })
    assert.strictEqual(resized.length, 2)
  })

  test('should honor max size parameter if it is at least half the size', () => {
    const A = { data: samples['24x18'].gray, width: 24, height: 18 }
    const B = { data: samples['24x18-degraded'].gray, width: 24, height: 18 }
    const limMaxSize: Options = {
      ...options,
      downsample: 'original',
      maxSize: 12,
    }

    const resized = downsample([A, B], limMaxSize)

    assert.partialDeepStrictEqual(resized[0], {
      width: 12,
      height: 9,
    })
    assert.partialDeepStrictEqual(resized[1], {
      width: 12,
      height: 9,
    })
    assert.strictEqual(resized.length, 2)
  })

  test('should default max size parameter to 256', () => {
    const A = { data: samples['24x18'].gray, width: 24, height: 18 }
    const B = { data: samples['24x18-degraded'].gray, width: 24, height: 18 }
    const limMaxSize: Options = {
      ...options,
      downsample: 'original',
      maxSize: undefined,
    }
    const resized = downsample([A, B], limMaxSize)

    assert.partialDeepStrictEqual(resized[0], {
      width: 24,
      height: 18,
    })
    assert.partialDeepStrictEqual(resized[1], {
      width: 24,
      height: 18,
    })
    assert.strictEqual(resized.length, 2)
  })
})
