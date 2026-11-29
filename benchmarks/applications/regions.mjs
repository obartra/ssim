import assert from 'node:assert/strict'

/** Worst contiguous square of local SSIM scores, in O(width * height) work.
 * This is a diagnostic aggregation, not a replacement for mean SSIM. */
export function worstRegion(map, size = 16) {
  assert(Number.isInteger(size) && size > 0)
  assert(map.data.length === map.width * map.height)
  const side = Math.min(size, map.width, map.height)
  assert(side > 0)
  const columns = new Float64Array(map.width)
  let minimum = Infinity,
    left = 0,
    top = 0
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const value = map.data[y * map.width + x]
      assert(Number.isFinite(value))
      columns[x] += value
      if (y >= side) columns[x] -= map.data[(y - side) * map.width + x]
    }
    if (y < side - 1) continue
    let sum = 0
    for (let x = 0; x < map.width; x++) {
      sum += columns[x]
      if (x >= side) sum -= columns[x - side]
      if (x >= side - 1 && sum < minimum) {
        minimum = sum
        left = x - side + 1
        top = y - side + 1
      }
    }
  }
  return { mean: minimum / (side * side), left, top, width: side, height: side }
}

export function colorErrors(a, b) {
  const values = new Float64Array(a.width * a.height)
  let sum = 0
  for (let p = 0; p < values.length; p++) {
    let error = 0
    for (let c = 0; c < 3; c++) {
      const delta = (a.data[p * 4 + c] - b.data[p * 4 + c]) / 255
      error += (delta * delta) / 3
    }
    values[p] = -error
    sum += error
  }
  return {
    'rgb-rmse': Math.sqrt(sum / values.length),
    'rgb-region16': Math.sqrt(
      Math.max(0, -worstRegion({ ...a, data: values }, 16).mean)
    ),
  }
}
