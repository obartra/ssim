import assert from 'node:assert/strict'
export function spearman(x, y) {
  assert(x.length === y.length && x.length > 1)
  function ranks(values) {
    assert(values.every(Number.isFinite))
    const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v),
      result = []
    for (let start = 0; start < order.length;) {
      let end = start + 1
      while (end < order.length && order[end].v === order[start].v) end++
      for (let i = start; i < end; i++)
        result[order[i].i] = (start + end - 1) / 2
      start = end
    }
    return result
  }
  const a = ranks(x),
    b = ranks(y),
    mean = (x.length - 1) / 2
  let xx = 0,
    yy = 0,
    xy = 0
  for (let i = 0; i < x.length; i++) {
    const u = a[i] - mean,
      v = b[i] - mean
    xx += u * u
    yy += v * v
    xy += u * v
  }
  return xy / Math.sqrt(xx * yy)
}
