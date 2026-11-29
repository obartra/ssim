import type { Options } from '../../dist/types.js'
import type { Options as LegacyOptions } from 'ssim-legacy/dist/types.js'

/** The frozen 3.5.0 oracle cannot accept the new author-profile settings. */
export function legacyOptions(options: Options): LegacyOptions {
  if (
    options.ssim === 'gaussian' ||
    options.rgb2grayVersion === 'matlab' ||
    options.downsample === 'wang'
  )
    throw new Error(
      'Author-reference settings require the published reference oracle'
    )
  const legacy = { ...options }
  delete (legacy as Partial<Options>).map
  return legacy as LegacyOptions
}
