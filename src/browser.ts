import { ssim } from './index'
import type { ImageData, Options, SsimResult, SsimMapResult } from './types'

export type ImageSource = string | URL | Blob | HTMLImageElement

/** Decode at natural dimensions. No resizing, grayscale conversion or SSIM timing. */
export async function loadImage(source: ImageSource): Promise<ImageData> {
  let objectURL: string | undefined
  try {
    const image = source instanceof HTMLImageElement ? source : new Image()
    if (!(source instanceof HTMLImageElement)) {
      image.crossOrigin = 'anonymous'
      image.src =
        source instanceof Blob
          ? (objectURL = URL.createObjectURL(source))
          : String(source)
    }
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D is unavailable')
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, canvas.width, canvas.height)
  } finally {
    if (objectURL) URL.revokeObjectURL(objectURL)
  }
}

/** Convenient async browser entry; result.performance still excludes decoding. */
export function compareImages(
  first: ImageSource,
  second: ImageSource,
  options: Partial<Options> & { map: true }
): Promise<SsimMapResult>
export function compareImages(
  first: ImageSource,
  second: ImageSource,
  options?: Partial<Options>
): Promise<SsimResult>
export async function compareImages(
  first: ImageSource,
  second: ImageSource,
  options?: Partial<Options>
): Promise<SsimResult> {
  const [a, b] = await Promise.all([loadImage(first), loadImage(second)])
  return ssim(a, b, options)
}
