import { prepare } from './prepare.mjs'
import { weights } from './profiles.mjs'
const w = weights(),
  c1 = (0.01 * 255) ** 2,
  c2 = (0.03 * 255) ** 2
/** Prepared samples own their storage; caller mutations cannot change the cache. */
export function cacheReference(image) {
  const a = prepare(image),
    width = a.width - 10,
    height = a.height - 10,
    av = a.data
  const mean = new Float64Array(width * height),
    second = new Float64Array(width * height),
    rows = new Float64Array(11 * width * 2),
    slots = new Int32Array(11)
  let next = 0
  for (let y = 0; y < height; y++) {
    for (; next < y + 11; next++) {
      const offset = (next % 11) * width * 2,
        base = next * a.width
      for (let x = 0; x < width; x++) {
        const ac = av[base + x + 5]
        let sx = ac * w[5],
          xx = ac * ac * w[5]
        for (let t = 0; t < 5; t++) {
          const al = av[base + x + t],
            ar = av[base + x + 10 - t]
          sx += (al + ar) * w[t]
          xx += (al * al + ar * ar) * w[t]
        }
        rows[offset + x * 2] = sx
        rows[offset + x * 2 + 1] = xx
      }
    }
    for (let t = 0; t < 11; t++) slots[t] = ((y + t) % 11) * width * 2
    for (let x = 0; x < width; x++) {
      let sx = rows[slots[5] + x * 2] * w[5],
        xx = rows[slots[5] + x * 2 + 1] * w[5]
      for (let t = 0; t < 5; t++) {
        sx += (rows[slots[t] + x * 2] + rows[slots[10 - t] + x * 2]) * w[t]
        xx +=
          (rows[slots[t] + x * 2 + 1] + rows[slots[10 - t] + x * 2 + 1]) * w[t]
      }
      mean[y * width + x] = sx
      second[y * width + x] = xx
    }
  }
  return { a, width, height, mean, second }
}
export function cachedComparator(
  reference,
  filter,
  { scoreOnly = false } = {}
) {
  let cache = cacheReference(reference)
  const workspace = {}
  let prepared
  const compare = (_a, b) => {
    prepared = prepare(b, { target: prepared?.data })
    if (prepared.width !== cache.a.width || prepared.height !== cache.a.height)
      throw new Error('Reference dimensions differ')
    const map = filter(cache, prepared, w, workspace, scoreOnly, c1, c2)
    return { mssim: map.mssim, ssim_map: map }
  }
  compare.cacheBytes =
    cache.a.data.byteLength + cache.mean.byteLength + cache.second.byteLength
  compare.reset = (reference) => {
    cache = cacheReference(reference)
    prepared = undefined
  }
  return compare
}
