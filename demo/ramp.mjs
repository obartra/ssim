/** The similarity colors as a 256-entry RGBA lookup table: index 0 is a score of 0, 255 a score of 1.
 * The stops live in CSS (--ramp) so the legends and the maps cannot drift apart. */
export function rampPalette() {
  let stops = getComputedStyle(document.documentElement)
    .getPropertyValue('--ramp')
    .split(',')
    .map((hex) =>
      [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16))
    )
  if (stops.length < 2 || stops.flat().some(Number.isNaN))
    stops = [
      [0, 0, 0],
      [255, 255, 255],
    ]
  const colors = new Uint8ClampedArray(256 * 4).fill(255)
  for (let i = 0; i < 256; i++) {
    const t = (i / 255) * (stops.length - 1),
      k = Math.min(stops.length - 2, Math.floor(t))
    for (let c = 0; c < 3; c++)
      colors[i * 4 + c] =
        stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (t - k)
  }
  return colors
}
/** Paint local scores into RGBA pixels, clamped to the 0–1 range of the ramp. */
export function colorize(scores, palette) {
  const pixels = new Uint8ClampedArray(scores.length * 4)
  for (let i = 0; i < scores.length; i++) {
    const index = Math.round(Math.max(0, Math.min(1, scores[i])) * 255) * 4
    pixels[i * 4] = palette[index]
    pixels[i * 4 + 1] = palette[index + 1]
    pixels[i * 4 + 2] = palette[index + 2]
    pixels[i * 4 + 3] = 255
  }
  return pixels
}
