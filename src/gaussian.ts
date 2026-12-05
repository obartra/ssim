import type { ImageMatrix, Matrix, Options } from './types'
import { symmetricKernel } from './gaussianSymmetric'

/** Both Gaussian variants use the same five weighted local moments. Keep the
 * historical tap order and normalization, without MATLAB matrix intermediates. */
function weights(size: number, separable: boolean): number[] {
  const length = separable ? 2 * Math.floor(size / 2) + 1 : size
  const result = new Array<number>(separable ? length : length * length)
  const center = (length - 1) / 2
  let sum = 0
  for (let i = 0; i < result.length; i++) {
    const x = (separable ? i : i % length) - center
    const y = separable ? 0 : Math.floor(i / length) - center
    const z = Math.abs(x) / 1.5
    const value = separable
      ? Math.exp(-(z ** 2) / 2) / (1.5 * 2.5066282746310007)
      : Math.exp(-(x ** 2 + y ** 2) / (2 * 1.5 ** 2))
    result[i] = value
    sum += value
  }
  for (let i = 0; i < result.length; i++) result[i] /= sum
  // fspecial normalizes once; originalSsim historically normalizes again.
  if (!separable) {
    sum = 0
    for (let i = 0; i < result.length; i++) sum += result[i]
    for (let i = 0; i < result.length; i++) result[i] /= sum
  }
  return result
}

function score(
  sx: number,
  sy: number,
  xx: number,
  yy: number,
  xy: number,
  c1: number,
  c2: number
) {
  const mx2 = sx * sx,
    my2 = sy * sy,
    mxy = sx * sy
  const vx = xx - mx2,
    vy = yy - my2,
    cov = xy - mxy
  return ((2 * mxy + c1) * (2 * cov + c2)) / ((mx2 + my2 + c1) * (vx + vy + c2))
}

function separableKernel(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  kernel: number[],
  c1: number,
  c2: number,
  map: boolean
): Matrix {
  const size = kernel.length,
    width = pixels1.width - size + 1,
    height = pixels1.height - size + 1
  const data = map ? new Array<number>(width * height) : [],
    a = pixels1.data,
    b = pixels2.data
  const rows = new Float64Array(size * width * 5),
    slots = new Float64Array(size)
  let nextRow = 0,
    sum = 0
  for (let y = 0; y < height; y++) {
    for (; nextRow < y + size; nextRow++) {
      const rowOffset = (nextRow % size) * width * 5
      for (let x = 0; x < width; x++) {
        let sx = 0,
          sy = 0,
          xx = 0,
          yy = 0,
          xy = 0
        for (let tap = 0; tap < size; tap++) {
          const index = nextRow * pixels1.width + x + size - 1 - tap
          const av = a[index],
            bv = b[index],
            weight = kernel[tap]
          sx += av * weight
          sy += bv * weight
          xx += av * av * weight
          yy += bv * bv * weight
          xy += av * bv * weight
        }
        const offset = rowOffset + x * 5
        rows[offset] = sx
        rows[offset + 1] = sy
        rows[offset + 2] = xx
        rows[offset + 3] = yy
        rows[offset + 4] = xy
      }
    }
    for (let tap = 0; tap < size; tap++)
      slots[tap] = ((y + size - 1 - tap) % size) * width * 5
    for (let x = 0; x < width; x++) {
      let sx = 0,
        sy = 0,
        xx = 0,
        yy = 0,
        xy = 0
      for (let tap = 0; tap < size; tap++) {
        const offset = slots[tap] + x * 5,
          weight = kernel[tap]
        sx += rows[offset] * weight
        sy += rows[offset + 1] * weight
        xx += rows[offset + 2] * weight
        yy += rows[offset + 3] * weight
        xy += rows[offset + 4] * weight
      }
      const value = score(sx, sy, xx, yy, xy, c1, c2)
      if (map) data[y * width + x] = value
      else sum += value
    }
  }
  return {
    data,
    width,
    height,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}
function directKernel(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  kernel: number[],
  size: number,
  c1: number,
  c2: number,
  map: boolean
): Matrix {
  const width = pixels1.width - size + 1,
    height = pixels1.height - size + 1
  const data = map ? new Array<number>(width * height) : []
  const a =
    pixels1.data instanceof Float64Array
      ? pixels1.data
      : Float64Array.from(pixels1.data)
  const b =
    pixels2.data instanceof Float64Array
      ? pixels2.data
      : Float64Array.from(pixels2.data)
  let sum = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let sx = 0,
        sy = 0,
        xx = 0,
        yy = 0,
        xy = 0
      if (size === 2) {
        for (let column = 0; column < size; column++) {
          let ax = 0,
            by = 0,
            axx = 0,
            byy = 0,
            axy = 0
          for (let row = 0; row < size; row++) {
            const index =
              (y + size - 1 - row) * pixels1.width + x + size - 1 - column
            const av = a[index],
              bv = b[index]
            ax += av
            by += bv
            axx += av * av
            byy += bv * bv
            axy += av * bv
          }
          sx += ax
          sy += by
          xx += axx
          yy += byy
          xy += axy
        }
        sx *= kernel[0]
        sy *= kernel[0]
        xx *= kernel[0]
        yy *= kernel[0]
        xy *= kernel[0]
      } else {
        for (let row = 0; row < size; row++)
          for (let column = 0; column < size; column++) {
            const index =
              (y + size - 1 - row) * pixels1.width + x + size - 1 - column
            const av = a[index],
              bv = b[index],
              weight = kernel[kernel.length - 1 - row * size - column]
            sx += av * weight
            sy += bv * weight
            xx += av * av * weight
            yy += bv * bv * weight
            xy += av * bv * weight
          }
      }
      const value = score(sx, sy, xx, yy, xy, c1, c2)
      if (map) data[y * width + x] = value
      else sum += value
    }
  return {
    data,
    width,
    height,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}
export function gaussianSsim(
  pixels1: ImageMatrix,
  pixels2: ImageMatrix,
  options: Options,
  separable: boolean,
  paired = false,
  map = true
): Matrix {
  const kernel = weights(options.windowSize, separable)
  const L = 2 ** options.bitDepth - 1
  let c1 = (options.k1 * L) ** 2,
    c2 = (options.k2 * L) ** 2
  if (!(c1 > 0 && c2 > 0)) {
    c1 = 0
    c2 = 0
  }
  if (separable && paired)
    return symmetricKernel(pixels1, pixels2, kernel, c1, c2, map)
  return separable
    ? separableKernel(pixels1, pixels2, kernel, c1, c2, map)
    : directKernel(pixels1, pixels2, kernel, options.windowSize, c1, c2, map)
}
