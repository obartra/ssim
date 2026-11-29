import type { ImageData, ImageMatrix, Options } from './types'

const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1

/** Prepare only the luminance samples the kernel will read. Byte conversion
 * precedes averaging, as in the reference; averaging RGB first changes SSIM. */
export function preparePixels(image: ImageData, options: Options): ImageMatrix {
  const { width: sourceWidth, height: sourceHeight, data: rgba } = image
  const factor =
    options.downsample === 'original'
      ? Math.round(
          Math.min(sourceWidth, sourceHeight) / (options.maxSize ?? 256)
        )
      : 1
  const integer = options.rgb2grayVersion === 'integer'
  if (factor <= 1) {
    const data = new Uint8Array(sourceWidth * sourceHeight)
    if (integer && littleEndian && rgba.byteOffset % 4 === 0) {
      const packed = new Uint32Array(rgba.buffer, rgba.byteOffset, data.length)
      for (let p = 0; p < data.length; p++) {
        const pixel = packed[p]
        // R and B occupy separate 16-bit lanes. Their weighted sum fits in
        // 16 bits; imul discards the unused high lane without precision loss.
        data[p] =
          ((Math.imul(pixel & 0xff00ff, 0x4d001d) >>> 16) +
            150 * ((pixel >>> 8) & 255) +
            128) >>
          8
      }
    } else if (integer) {
      for (let i = 0, p = 0; p < data.length; i += 4, p++) {
        data[p] =
          (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2] + 128) >> 8
      }
    } else {
      for (let i = 0, p = 0; p < data.length; i += 4, p++) {
        data[p] =
          0.29894 * rgba[i] +
          0.58704 * rgba[i + 1] +
          0.11402 * rgba[i + 2] +
          0.5
      }
    }
    return { data, width: sourceWidth, height: sourceHeight }
  }
  const width = Math.ceil(sourceWidth / factor)
  const height = Math.ceil(sourceHeight / factor)
  const rounded = options.ssim === 'weber'
  const data = rounded
    ? new Uint8Array(width * height)
    : new Float64Array(width * height)
  const padding = Math.floor(factor / 2)
  const coefficient = 1 / (factor * factor)
  const packed =
    integer && littleEndian && rgba.byteOffset % 4 === 0
      ? new Uint32Array(
          rgba.buffer,
          rgba.byteOffset,
          sourceWidth * sourceHeight
        )
      : undefined
  const columns = new Int32Array(width * factor)
  const rows = new Float64Array(height * factor)
  for (let x = 0; x < columns.length; x++) {
    const source = x - padding
    columns[x] =
      source < 0
        ? -source - 1
        : source >= sourceWidth
          ? 2 * sourceWidth - source - 1
          : source
  }
  for (let y = 0; y < rows.length; y++) {
    const source = y - padding
    const reflected =
      source < 0
        ? -source - 1
        : source >= sourceHeight
          ? 2 * sourceHeight - source - 1
          : source
    rows[y] = reflected * sourceWidth
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      for (let row = 0; row < factor; row++) {
        const start = rows[y * factor + row]
        for (let column = 0; column < factor; column++) {
          const offset = start + columns[x * factor + column]
          if (packed) {
            const pixel = packed[offset]
            sum +=
              ((Math.imul(pixel & 0xff00ff, 0x4d001d) >>> 16) +
                150 * ((pixel >>> 8) & 255) +
                128) >>
              8
          } else {
            const i = offset * 4
            sum += integer
              ? (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2] + 128) >> 8
              : (0.29894 * rgba[i] +
                  0.58704 * rgba[i + 1] +
                  0.11402 * rgba[i + 2] +
                  0.5) |
                0
          }
        }
      }
      const value = sum * coefficient
      data[y * width + x] = rounded ? (value + 0.5) | 0 : value
    }
  }
  return { data, width, height }
}
