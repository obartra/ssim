import { defaults, legacyDefaults } from './defaults'
import type { Options } from './types'

function validateOptions(options: Options) {
  if (typeof options.map !== 'boolean')
    throw new TypeError('map must be a boolean')
  for (const option of Object.keys(options)) {
    if (!Object.hasOwn(defaults, option)) {
      throw new TypeError(`"${option}" is not a valid option`)
    }
  }
  for (const option of ['k1', 'k2'] as const) {
    const value = options[option]
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${option} must be a finite nonnegative number`)
    }
  }
  for (const option of ['windowSize', 'bitDepth'] as const) {
    if (!Number.isSafeInteger(options[option]) || options[option] <= 0) {
      throw new RangeError(`${option} must be a positive safe integer`)
    }
  }
  if (options.bitDepth > 32) {
    throw new RangeError('bitDepth must be between 1 and 32')
  }
  if (
    options.maxSize !== undefined &&
    (!Number.isSafeInteger(options.maxSize) || options.maxSize <= 0)
  ) {
    throw new RangeError('maxSize must be a positive safe integer')
  }
  for (const option of ['k1', 'k2'] as const) {
    if (
      !Number.isFinite((options[option] * (2 ** options.bitDepth - 1)) ** 2)
    ) {
      throw new RangeError(
        `${option} produces an overflowing stability constant`
      )
    }
  }
  if (
    !['gaussian', 'fast', 'original', 'bezkrovny', 'weber'].includes(
      options.ssim
    )
  ) {
    throw new TypeError(
      'ssim must be gaussian, weber, original, fast, or bezkrovny'
    )
  }
  if (![false, 'wang', 'original', 'fast'].includes(options.downsample)) {
    throw new TypeError('downsample must be false, wang, original, or fast')
  }
  if (!['original', 'integer', 'matlab'].includes(options.rgb2grayVersion)) {
    throw new TypeError('rgb2grayVersion must be original, integer, or matlab')
  }
}

export function getOptions(userOptions?: Partial<Options>): Options {
  if (
    userOptions !== undefined &&
    (userOptions === null ||
      typeof userOptions !== 'object' ||
      Array.isArray(userOptions))
  ) {
    throw new TypeError('options must be an object')
  }
  const profile =
    userOptions?.ssim && userOptions.ssim !== 'gaussian'
      ? legacyDefaults
      : defaults
  const options = { ...profile, ...userOptions }
  validateOptions(options)
  return options
}
