import type { ImageData } from '../../dist/types.js'
import { readFile } from 'node:fs/promises'
import Canvas from 'canvas'

export type DecodedImage = ImageData & { readonly data: Uint8ClampedArray }

/** Decode checked-in files at their original dimensions. Tests never fetch
 * URLs or silently resize the source images. */
export async function readpixels(path: string): Promise<DecodedImage> {
  const image = await Canvas.loadImage(await readFile(path))
  const canvas = Canvas.createCanvas(image.width, image.height)
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, image.width, image.height)
}
