import type { ImageMatrix, Matrix } from './types'

/** Exact symmetric Gaussian weights, Float64 moments, no omitted taps or rounding. */
export function symmetricKernel(
  a: ImageMatrix,
  b: ImageMatrix,
  weights: number[],
  c1: number,
  c2: number,
  map = true
): Matrix {
  const size = weights.length,
    half = size >> 1,
    width = a.width - size + 1,
    height = a.height - size + 1
  const rows = new Float64Array(size * width * 5),
    slots = new Int32Array(size)
  const data = map ? new Array<number>(width * height) : [],
    av = a.data,
    bv = b.data
  let nextRow = 0,
    sum = 0
  for (let y = 0; y < height; y++) {
    for (; nextRow < y + size; nextRow++) {
      const rowOffset = (nextRow % size) * width * 5,
        inputOffset = nextRow * a.width
      for (let x = 0; x < width; x++) {
        const center = inputOffset + x + half,
          ac = av[center],
          bc = bv[center],
          wc = weights[half]
        let sx = ac * wc,
          sy = bc * wc,
          xx = ac * ac * wc,
          yy = bc * bc * wc,
          xy = ac * bc * wc
        for (let tap = 0; tap < half; tap++) {
          const left = inputOffset + x + tap,
            right = inputOffset + x + size - 1 - tap,
            w = weights[tap]
          const al = av[left],
            ar = av[right],
            bl = bv[left],
            br = bv[right]
          sx += (al + ar) * w
          sy += (bl + br) * w
          xx += (al * al + ar * ar) * w
          yy += (bl * bl + br * br) * w
          xy += (al * bl + ar * br) * w
        }
        const i = rowOffset + x * 5
        rows[i] = sx
        rows[i + 1] = sy
        rows[i + 2] = xx
        rows[i + 3] = yy
        rows[i + 4] = xy
      }
    }
    for (let tap = 0; tap < size; tap++)
      slots[tap] = ((y + tap) % size) * width * 5
    for (let x = 0; x < width; x++) {
      const center = slots[half] + x * 5,
        wc = weights[half]
      let sx = rows[center] * wc,
        sy = rows[center + 1] * wc,
        xx = rows[center + 2] * wc,
        yy = rows[center + 3] * wc,
        xy = rows[center + 4] * wc
      for (let tap = 0; tap < half; tap++) {
        const left = slots[tap] + x * 5,
          right = slots[size - 1 - tap] + x * 5,
          w = weights[tap]
        sx += (rows[left] + rows[right]) * w
        sy += (rows[left + 1] + rows[right + 1]) * w
        xx += (rows[left + 2] + rows[right + 2]) * w
        yy += (rows[left + 3] + rows[right + 3]) * w
        xy += (rows[left + 4] + rows[right + 4]) * w
      }
      const mx2 = sx * sx,
        my2 = sy * sy,
        mxy = sx * sy
      const value =
        ((2 * mxy + c1) * (2 * (xy - mxy) + c2)) /
        ((mx2 + my2 + c1) * (xx - mx2 + (yy - my2) + c2))
      if (map) data[y * width + x] = value
      else sum += value
    }
  }
  return {
    width,
    height,
    data,
    ...(map ? {} : { mssim: sum / (width * height) }),
  }
}
