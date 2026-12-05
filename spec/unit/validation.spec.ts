import { it } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { getOptions, ssim } from '../../dist/index.js'
import type { ImageData, Options } from '../../dist/index.js'

function image(width = 16, height = 16): ImageData {
  return {
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4).fill(255),
  }
}
const compare = (input: unknown, options?: unknown) =>
  ssim(input as ImageData, image(), options as Partial<Options>)

;[undefined, null, 'image.png', 1].forEach((value, index) =>
  it(`rejects undecoded input [${index}]`, () => {
    assert.throws(() => compare(value), TypeError)
    assert.throws(() => ssim(image(), value as unknown as ImageData), TypeError)
  })
)
;[
  { width: 0 },
  { width: -1 },
  { width: 1.5 },
  { width: NaN },
  { width: Infinity },
  { width: '16' },
  { height: 0 },
  { height: 1.5 },
  { height: NaN },
  { height: Infinity },
  { width: Number.MAX_SAFE_INTEGER, height: 2 },
].forEach((dimensions, index) =>
  it(`rejects malformed dimensions input [${index}]`, () => {
    assert.throws(() => compare({ ...image(), ...dimensions }), RangeError)
  })
)
;[
  undefined,
  [],
  new Int8Array(1024),
  new Uint16Array(1024),
  new DataView(new ArrayBuffer(1024)),
  { length: 1024 },
].forEach((data, index) =>
  it(`rejects non-RGBA byte storage input [${index}]`, () => {
    assert.throws(() => compare({ ...image(), data }), TypeError)
  })
)
;[1023, 1025].forEach((length, index) =>
  it(`rejects a buffer of value bytes for 16x16 RGBA [${index}]`, () => {
    assert.throws(
      () => compare({ ...image(), data: new Uint8Array(length) }),
      /exactly/
    )
  })
)
it('accepts decoder bytes, Buffer views, and cross-realm browser image data', () => {
  const expected = ssim(image(), image())
  const storage = Buffer.alloc(1026, 255)
  const foreign = runInNewContext(
    '({ width: 16, height: 16, data: new Uint8ClampedArray(1024).fill(255) })'
  )
  for (const data of [
    new Uint8Array(1024).fill(255),
    storage.subarray(1, 1025),
    foreign.data,
  ]) {
    const actual = ssim({ ...image(), data }, foreign)
    assert.strictEqual(actual.mssim, expected.mssim)
    assert.deepStrictEqual(actual.ssim_map, expected.ssim_map)
  }
})
;[null, false, 0, 'options', []].forEach((value, index) =>
  it(`rejects an options value of input [${index}]`, () => {
    assert.throws(() => compare(image(), value), TypeError)
  })
)
;['constructor', 'toString', '__proto__'].forEach((name, index) =>
  it(`rejects inherited algorithm value [${index}]`, () => {
    assert.throws(() => compare(image(), { ssim: name }), TypeError)
    assert.throws(() => getOptions(JSON.parse(`{"${name}":1}`)), TypeError)
  })
)
;['k1', 'k2'].forEach((name, index) =>
  it(`validates finite nonnegative value [${index}]`, () => {
    for (const value of [-1, NaN, Infinity, -Infinity, '0.01', undefined]) {
      assert.throws(() => compare(image(), { [name]: value }), RangeError)
    }
    assert.throws(
      () => compare(image(), { [name]: Number.MAX_VALUE }),
      /overflowing/
    )
    assert.strictEqual(getOptions({ [name]: 0 })[name as 'k1' | 'k2'], 0)
  })
)
;['windowSize', 'bitDepth', 'maxSize'].forEach((name, index) =>
  it(`validates integer value [${index}]`, () => {
    for (const value of [
      0,
      -1,
      1.5,
      NaN,
      Infinity,
      '11',
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      assert.throws(() => compare(image(), { [name]: value }), RangeError)
    }
  })
)
it('bounds bitDepth and preserves the optional maxSize fallback', () => {
  assert.throws(() => compare(image(), { bitDepth: 33 }), /between 1 and 32/)
  assert.strictEqual(getOptions({ bitDepth: 32 }).bitDepth, 32)
  assert.strictEqual(ssim(image(), image(), { maxSize: undefined }).mssim, 1)
})
;[
  { downsample: true },
  { downsample: null },
  { rgb2grayVersion: 'invalid' },
].forEach((options, index) =>
  it(`rejects invalid enumerated options input [${index}]`, () => {
    assert.throws(() => compare(image(), options), TypeError)
  })
)
;(['weber', 'fast', 'original'] as const).forEach((algorithm, index) =>
  it(`value rejects a sliding window larger than either effective dimension [${index}]`, () => {
    for (const [width, height] of [
      [10, 11],
      [11, 10],
    ]) {
      const pixels = image(width, height)
      assert.throws(
        () => ssim(pixels, pixels, { ssim: algorithm }),
        /windowSize/
      )
    }
    const pixels = image(22, 22)
    assert.throws(
      () => ssim(pixels, pixels, { ssim: algorithm, maxSize: 5 }),
      /after downsampling/
    )
    assert(
      Math.abs(
        ssim(pixels, pixels, { ssim: algorithm, downsample: false }).mssim - 1
      ) <
        0.5 * 10 ** -2
    )
    assert(
      Math.abs(
        ssim(image(11, 11), image(11, 11), { ssim: algorithm }).mssim - 1
      ) <
        0.5 * 10 ** -2
    )
  })
)
it('retains Bezkrovny partial windows and 1x1 images', () => {
  assert.strictEqual(
    ssim(image(1, 1), image(1, 1), { ssim: 'bezkrovny' }).mssim,
    1
  )
})
it('does not mutate caller pixels or settings', () => {
  const pixels = image()
  const before = pixels.data.slice()
  const options = Object.freeze({ windowSize: 3 })
  ssim(pixels, pixels, options)
  assert.deepStrictEqual(pixels.data, before)
  const copy = getOptions()
  copy.windowSize = 3
  assert.strictEqual(getOptions().windowSize, 11)
})

it('checks the actual odd kernel used for even fast windows', () => {
  assert.throws(
    () => ssim(image(2, 2), image(2, 2), { ssim: 'fast', windowSize: 2 }),
    /windowSize/
  )
  assert(
    Math.abs(
      ssim(image(3, 3), image(3, 3), { ssim: 'fast', windowSize: 2 }).mssim - 1
    ) <
      0.5 * 10 ** -2
  )
  assert(
    Math.abs(
      ssim(image(2, 2), image(2, 2), { ssim: 'original', windowSize: 2 })
        .mssim - 1
    ) <
      0.5 * 10 ** -2
  )
})
