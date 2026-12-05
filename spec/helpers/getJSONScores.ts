import type { DecodedImage } from './readpixels.ts'
import { resolve } from 'node:path'
import { readpixels } from './readpixels.ts'

export type LoadedData = {
  file: DecodedImage
  mssim: number
  reference: DecodedImage
}

/** Load the indexed corpus, including genuine zero scores. Extra unindexed files
 * do not silently become tests with invented metadata. */
export async function getJSONScores(
  scores: Record<string, number>,
  directory: string,
  extension: string
): Promise<Record<string, LoadedData>> {
  const results = await Promise.all(
    Object.entries(scores).map(async ([name, mssim]) => {
      if (!name.toLowerCase().endsWith(`.${extension}`))
        throw new Error(`Unexpected fixture extension: ${name}`)
      const stem = name.split('_')[0]
      const referenceName = stem.endsWith(`.${extension}`)
        ? stem
        : `${stem}.${extension}`
      return [
        name,
        {
          reference: await readpixels(resolve(directory, referenceName)),
          file: await readpixels(resolve(directory, name)),
          mssim,
        },
      ] as const
    })
  )
  return Object.fromEntries(results)
}
