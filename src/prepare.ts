import { rgb2gray, rgb2grayInteger } from './matlab/rgb2gray'
import { downsample } from './downsample'
import { getOptions } from './options'
import type { ImageData, Matrix, Options } from './types'

export type PreparedComparison = {
  pixels1: Matrix
  pixels2: Matrix
  options: Options
}

function validateImage(image: ImageData, name: string) {
  if (image === null || typeof image !== 'object') {
    throw new TypeError(`${name} must be a decoded RGBA image`)
  }
  if (
    !Number.isSafeInteger(image.width) ||
    image.width <= 0 ||
    !Number.isSafeInteger(image.height) ||
    image.height <= 0 ||
    !Number.isSafeInteger(image.width * image.height * 4)
  ) {
    throw new RangeError(
      `${name} dimensions must be positive safe integers with a safe RGBA length`
    )
  }
  const tag = Object.prototype.toString.call(image.data)
  if (
    !ArrayBuffer.isView(image.data) ||
    !['[object Uint8Array]', '[object Uint8ClampedArray]'].includes(tag)
  ) {
    throw new TypeError(
      `${name}.data must be a Uint8Array or Uint8ClampedArray`
    )
  }
  if (image.data.length !== image.width * image.height * 4) {
    throw new RangeError(
      `${name}.data must contain exactly width * height * 4 RGBA bytes`
    )
  }
}

function validateDimensions(image1: ImageData, image2: ImageData) {
  validateImage(image1, 'image1')
  validateImage(image2, 'image2')
  if (image1.width !== image2.width || image1.height !== image2.height) {
    throw new RangeError('Image dimensions do not match')
  }
}

export function prepareComparison(
  image1: ImageData,
  image2: ImageData,
  userOptions?: Partial<Options>
): PreparedComparison {
  const options = getOptions(userOptions)
  validateDimensions(image1, image2)
  const grayscale =
    options.rgb2grayVersion === 'original' ? rgb2gray : rgb2grayInteger
  const [pixels1, pixels2] = downsample(
    [grayscale(image1), grayscale(image2)],
    options
  )
  // The legacy fast kernel rounds even window sizes up to the next odd size.
  const effectiveWindow =
    options.ssim === 'fast'
      ? 2 * Math.floor(options.windowSize / 2) + 1
      : options.windowSize
  if (
    options.ssim !== 'bezkrovny' &&
    (pixels1.width < effectiveWindow || pixels1.height < effectiveWindow)
  ) {
    throw new RangeError(
      'windowSize exceeds image dimensions after downsampling'
    )
  }
  return { pixels1, pixels2, options }
}
