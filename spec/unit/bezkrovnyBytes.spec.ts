import { legacyOptions } from '../helpers/legacyOptions.ts'
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { bezkrovnySsim } from '../../dist/bezkrovnySsim.js'
import { bezkrovnySsim as legacyKernel } from 'ssim-legacy/dist/bezkrovnySsim.js'
import { legacyDefaults as defaults } from '../../dist/defaults.js'

import type { ImageMatrix, Options } from '../../dist/types.js'
function legacy(a: ImageMatrix, b: ImageMatrix, options: Options) {
  return legacyKernel(
    { ...a, data: Array.from(a.data) },
    { ...b, data: Array.from(b.data) },
    legacyOptions(options)
  )
}
it('byte-block integer moments preserve population SSIM across partial, flat, and low-contrast windows', () => {
  for (const [width, height] of [
    [1, 1],
    [2, 17],
    [17, 2],
    [33, 25],
    [129, 127],
  ]) {
    for (const windowSize of [1, 2, 3, 11, 16, 64, 65, 256]) {
      for (const pattern of [
        'noise',
        'constant',
        'near-constant',
        'checkerboard',
      ]) {
        const a = {
          width,
          height,
          data: Uint8Array.from({ length: width * height }, (_, i) =>
            pattern === 'constant'
              ? 255
              : pattern === 'near-constant'
                ? 254 + (i % 97 === 0 ? 1 : 0)
                : pattern === 'checkerboard'
                  ? i % 2
                    ? 255
                    : 0
                  : (i * 37 + Math.floor(i / width) * 11) % 256
          ),
        }
        const b = {
          ...a,
          data: Uint8Array.from(a.data, (v, i) =>
            pattern === 'constant'
              ? 128
              : pattern === 'near-constant'
                ? 254 + (i % 89 === 0 ? 1 : 0)
                : (v + 11) % 256
          ),
        }
        const options = { ...defaults, windowSize }
        const actual = bezkrovnySsim(a, b, options),
          expected = legacy(a, b, options)
        assert.equal(actual.width, expected.width)
        assert.equal(actual.height, expected.height)
        for (let i = 0; i < actual.data.length; i++)
          assert(
            Math.abs(actual.data[i] - expected.data[i]) < 1e-12,
            `${pattern} window ${windowSize} map ${i}`
          )
      }
    }
  }
})
it('custom constants and bit depths retain the centered path including undefined UQI cases', () => {
  const a = {
    width: 17,
    height: 19,
    data: Uint8Array.from({ length: 17 * 19 }, (_, i) => (i % 7 ? 255 : 254)),
  }
  const zero = { ...a, data: new Uint8Array(a.data.length) }
  for (const [k1, k2, bitDepth] of [
    [0, 0, 8],
    [0.01, 0, 8],
    [0, 0.03, 8],
    [0.01, 0.03, 16],
    [Number.MIN_VALUE, 0.03, 8],
    [0.02, 0.05, 8],
  ]) {
    const options = { ...defaults, k1, k2, bitDepth }
    for (const b of [a, zero])
      assert.deepEqual(bezkrovnySsim(a, b, options), legacy(a, b, options))
  }
})

it('mixed byte/fractional matrices preserve the centered calculation', () => {
  const a = {
    width: 17,
    height: 19,
    data: Uint8Array.from({ length: 17 * 19 }, (_, i) => (i * 37) % 256),
  }
  const b = {
    ...a,
    data: Float64Array.from(a.data, (v, i) => v + (i % 7) / 10),
  }
  assert.deepEqual(bezkrovnySsim(a, b, defaults), legacy(a, b, defaults))
})
