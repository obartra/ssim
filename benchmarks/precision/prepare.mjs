/** MATLAB luminance before Wang box averaging. Research-only default profile. */
const coefficients = [0.298936021293775, 0.587043074451121, 0.114020904255103]
const lut = coefficients.map((c) =>
  Float64Array.from({ length: 256 }, (_, v) => c * v)
)
export function gray(r, g, b) {
  return (lut[0][r] + lut[1][g] + lut[2][b] + 0.5) | 0
}
export function exactGray(r, g, b) {
  return Math.round(
    coefficients[0] * r + coefficients[1] * g + coefficients[2] * b
  )
}
export function prepare(image, { float32 = false, target } = {}) {
  const { width: sw, height: sh, data: rgba } = image
  const f = Math.max(1, Math.round(Math.min(sw, sh) / 256)),
    width = Math.ceil(sw / f),
    height = Math.ceil(sh / f)
  const Type = float32 ? Float32Array : Float64Array
  const data =
    target?.length === width * height && target instanceof Type
      ? target
      : new Type(width * height)
  if (f === 1) {
    for (let p = 0, i = 0; p < data.length; p++, i += 4)
      data[p] = gray(rgba[i], rgba[i + 1], rgba[i + 2])
  } else {
    const padding = Math.floor((f - 1) / 2),
      scale = 1 / (f * f),
      columns = new Int32Array(width * f)
    for (let x = 0; x < columns.length; x++) {
      const s = x - padding
      columns[x] = 4 * (s < 0 ? -s - 1 : s >= sw ? 2 * sw - s - 1 : s)
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let total = 0
        for (let row = 0; row < f; row++) {
          const s = y * f - padding + row,
            source = s < 0 ? -s - 1 : s >= sh ? 2 * sh - s - 1 : s,
            base = source * sw * 4
          for (let col = 0; col < f; col++) {
            const i = base + columns[x * f + col]
            total += gray(rgba[i], rgba[i + 1], rgba[i + 2])
          }
        }
        data[y * width + x] = total * scale
      }
    }
  }
  return { width, height, data }
}
