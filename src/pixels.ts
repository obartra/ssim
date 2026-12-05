import type { ImageData, ImageMatrix, Options } from './types'

const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1

// First row of the inverse NTSC YIQ transform used by MATLAB rgb2gray.
function grayMatlab(
  rgba: ImageData['data'],
  start: number,
  output: Uint8Array
) {
  for (let p = 0, i = start * 4; p < output.length; p++, i += 4)
    output[p] = Math.round(
      0.298936021293775 * rgba[i] +
        0.587043074451121 * rgba[i + 1] +
        0.114020904255103 * rgba[i + 2]
    )
}

function grayPacked(words: Uint32Array, start: number, output: Uint8Array) {
  for (let p = 0; p < output.length; p++) {
    const pixel = words[start + p]
    // R/B occupy separate 16-bit lanes. Their weighted sum fits in a lane.
    output[p] =
      ((Math.imul(pixel & 0xff00ff, 0x4d001d) >>> 16) +
        150 * ((pixel >>> 8) & 255) +
        128) >>
      8
  }
}
function grayInteger(
  rgba: ImageData['data'],
  start: number,
  output: Uint8Array
) {
  for (let p = 0, i = start * 4; p < output.length; p++, i += 4) {
    output[p] = (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2] + 128) >> 8
  }
}
function grayOriginal(
  rgba: ImageData['data'],
  start: number,
  output: Uint8Array
) {
  for (let p = 0, i = start * 4; p < output.length; p++, i += 4) {
    output[p] =
      (0.29894 * rgba[i] +
        0.58704 * rgba[i + 1] +
        0.11402 * rgba[i + 2] +
        0.5) |
      0
  }
}
function grayDoubles(
  rgba: ImageData['data'],
  words: Uint32Array | undefined,
  integer: boolean
) {
  const output = new Float64Array(rgba.length / 4)
  if (words) {
    for (let p = 0; p < output.length; p++) {
      const pixel = words[p]
      output[p] =
        ((Math.imul(pixel & 0xff00ff, 0x4d001d) >>> 16) +
          150 * ((pixel >>> 8) & 255) +
          128) >>
        8
    }
  } else if (integer) {
    for (let p = 0, i = 0; p < output.length; p++, i += 4)
      output[p] =
        (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2] + 128) >> 8
  } else {
    for (let p = 0, i = 0; p < output.length; p++, i += 4)
      output[p] =
        (0.29894 * rgba[i] +
          0.58704 * rgba[i + 1] +
          0.11402 * rgba[i + 2] +
          0.5) |
        0
  }
  return output
}
function storeRounded(
  sums: Float64Array,
  output: Uint8Array,
  offset: number,
  coefficient: number
) {
  for (let x = 0; x < sums.length; x++)
    output[offset + x] = (sums[x] * coefficient + 0.5) | 0
}
function storeFractional(
  sums: Float64Array,
  output: Float64Array,
  offset: number,
  coefficient: number
) {
  for (let x = 0; x < sums.length; x++)
    output[offset + x] = sums[x] * coefficient
}

/** Convert bytes before averaging, preserving the reference luminance rounding.
 * Stream contiguous grayscale rows through the box sums; no full gray image is
 * needed for downsampling, and the hot conversion loops have one representation. */
export function preparePixels(image: ImageData, options: Options): ImageMatrix {
  const { width: sourceWidth, height: sourceHeight, data: rgba } = image
  const factor =
    options.downsample === 'original' || options.downsample === 'wang'
      ? Math.round(
          Math.min(sourceWidth, sourceHeight) / (options.maxSize ?? 256)
        )
      : 1
  const integer = options.rgb2grayVersion === 'integer'
  const packed =
    integer && littleEndian && rgba.byteOffset % 4 === 0
      ? new Uint32Array(
          rgba.buffer,
          rgba.byteOffset,
          sourceWidth * sourceHeight
        )
      : undefined
  if (factor <= 1) {
    if (options.rgb2grayVersion === 'matlab') {
      const data = new Uint8Array(sourceWidth * sourceHeight)
      grayMatlab(rgba, 0, data)
      return { data, width: sourceWidth, height: sourceHeight }
    }
    if (options.ssim === 'original') {
      return {
        data: grayDoubles(rgba, packed, integer),
        width: sourceWidth,
        height: sourceHeight,
      }
    }
    const data = new Uint8Array(sourceWidth * sourceHeight)
    if (packed) grayPacked(packed, 0, data)
    else if (integer) grayInteger(rgba, 0, data)
    else grayOriginal(rgba, 0, data)
    return { data, width: sourceWidth, height: sourceHeight }
  }
  const convert =
    options.rgb2grayVersion === 'matlab'
      ? (start: number, output: Uint8Array) => grayMatlab(rgba, start, output)
      : packed
        ? (start: number, output: Uint8Array) =>
            grayPacked(packed, start, output)
        : integer
          ? (start: number, output: Uint8Array) =>
              grayInteger(rgba, start, output)
          : (start: number, output: Uint8Array) =>
              grayOriginal(rgba, start, output)
  const width = Math.ceil(sourceWidth / factor),
    height = Math.ceil(sourceHeight / factor)
  const data =
    options.ssim === 'weber'
      ? new Uint8Array(width * height)
      : new Float64Array(width * height)
  const padding =
      options.downsample === 'wang'
        ? Math.floor((factor - 1) / 2)
        : Math.floor(factor / 2),
    coefficient = 1 / (factor * factor)
  const columns = new Int32Array(width * factor)
  for (let x = 0; x < columns.length; x++) {
    const source = x - padding
    columns[x] =
      source < 0
        ? -source - 1
        : source >= sourceWidth
          ? 2 * sourceWidth - source - 1
          : source
  }
  const grayRow = new Uint8Array(sourceWidth),
    sums = new Float64Array(width)
  for (let y = 0; y < height; y++) {
    sums.fill(0)
    for (let row = 0; row < factor; row++) {
      const source = y * factor - padding + row
      const reflected =
        source < 0
          ? -source - 1
          : source >= sourceHeight
            ? 2 * sourceHeight - source - 1
            : source
      convert(reflected * sourceWidth, grayRow)
      for (let x = 0, p = 0; x < width; x++) {
        let sum = 0
        for (let column = 0; column < factor; column++)
          sum += grayRow[columns[p++]]
        sums[x] += sum
      }
    }
    if (data instanceof Uint8Array)
      storeRounded(sums, data, y * width, coefficient)
    else storeFractional(sums, data, y * width, coefficient)
  }
  return { data, width, height }
}
