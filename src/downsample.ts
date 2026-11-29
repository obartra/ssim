/** Reference symmetric box filtering, evaluated only at the retained sample locations. */
import type { Matrix, Options } from './types'

function reflect(index: number, length: number): number {
  return index < 0
    ? -index - 1
    : index >= length
      ? 2 * length - index - 1
      : index
}

function imageDownsample(pixels: Matrix, factor: number): Matrix {
  const width = Math.ceil(pixels.width / factor)
  const height = Math.ceil(pixels.height / factor)
  const data = new Array<number>(width * height)
  const padding = Math.floor(factor / 2)
  const coefficient = 1 / (factor * factor)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      // Keep the separable reference convolution's accumulation order:
      // columns right-to-left, each vertical column bottom-to-top.
      for (let column = factor - 1; column >= 0; column--) {
        const sourceX = reflect(x * factor - padding + column, pixels.width)
        let vertical = 0
        for (let row = factor - 1; row >= 0; row--) {
          const sourceY = reflect(y * factor - padding + row, pixels.height)
          vertical += pixels.data[sourceY * pixels.width + sourceX]
        }
        sum += vertical
      }
      data[y * width + x] = sum * coefficient
    }
  }
  return { data, width, height }
}

export function downsample(
  pixels: [Matrix, Matrix],
  options: Options
): [Matrix, Matrix] {
  if (options.downsample === 'original') {
    const factor = Math.round(
      Math.min(pixels[0].width, pixels[1].height) /
        (options.maxSize === undefined ? 256 : options.maxSize)
    )
    if (factor > 1)
      return [
        imageDownsample(pixels[0], factor),
        imageDownsample(pixels[1], factor),
      ]
  }
  // The legacy fast setting performs no resizing now that image loading is separate.
  return pixels
}
