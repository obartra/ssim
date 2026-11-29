import { assertMapsClose } from '../helpers/statistics.ts'
import { ssim as legacySsim } from 'ssim-legacy'
import { describe, test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import type { ImageData } from '../../dist/types.js'
import arScores from '../samples/aspectratio.json' with { type: 'json' }
import { getJSONScores } from '../helpers/getJSONScores.ts'
import * as api from '../../dist/index.js'
import { ssimWithMap } from '../helpers/ssimWithMap.ts'
const lib = { ...api, ssim: ssimWithMap }
import lenaScores from '../samples/lena.json' with { type: 'json' }
import { join, resolve } from 'path'
import { roundTo } from '../helpers/round.ts'
import { readpixels } from '../helpers/readpixels.ts'
import type { Options } from '../../dist/types.js'

const promiseSamples = Object.entries({
  '3x3': join(import.meta.dirname, '../samples/3x3.jpg'),
  lena: join(import.meta.dirname, '../samples/lena/Q.gif'),
  avion: join(
    import.meta.dirname,
    '../samples/IVC_SubQualityDB/color/avion.bmp'
  ),
  avion_j2000_r1: join(
    import.meta.dirname,
    '../samples/IVC_SubQualityDB/color/avion_j2000_r1.bmp'
  ),
}).map(async ([key, skey]): Promise<[string, ImageData]> => [
  key,
  await readpixels(skey),
])

describe('ssim', () => {
  let samples: { [key: string]: ImageData }

  beforeEach(async () => {
    samples = (await Promise.all(promiseSamples)).reduce(
      (acc, [key, image]: [string, ImageData]) => ({
        ...acc,
        [key]: image,
      }),
      {} as { [key: string]: ImageData }
    )
  })

  test('should be a function', () => {
    assert.strictEqual(typeof lib.ssim, 'function')
  })

  test('should expose additional ssim methods', () => {
    assert.strictEqual(typeof lib.ssim, 'function')
  })

  test('Missing image parameters', () => {
    assert.throws(() => (lib as any).ssim())

    assert.throws(() => (lib as any).ssim('path1'))
    assert.throws(() => (lib as any).ssim(undefined, 'path2'))
  })

  test('Invalid options', () => {
    assert.throws(() => {
      ;(lib as any).ssim(samples.avion, samples.avion_j2000_r1, { apples: 3 })
    })
    assert.throws(() =>
      lib.ssim(samples.avion, samples.avion_j2000_r1, { k1: -4 })
    )
    assert.throws(() =>
      lib.ssim(samples.avion, samples.avion_j2000_r1, { k2: -0.4 })
    )
  })

  test('Different dimensions', () => {
    assert.throws(() => lib.ssim(samples['3x3'], samples.lena))
  })

  test('should produce a SSIM of 1 when compared with itself (3x3)', () => {
    const { mssim } = lib.ssim(samples['3x3'], samples['3x3'], {
      windowSize: 3,
    })
    assert.strictEqual(mssim, 1)
  })

  test('should be able to destructure params from function', () => {
    assert.strictEqual(typeof lib.ssim, 'function')
  })

  test('should produce a comparable SSIM for bmp images as well (avion) between "original" and "weber"', () => {
    const { mssim: mssimFast } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      {
        ssim: 'fast',
      }
    )
    const { mssim: mssimWeber } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      { ssim: 'weber' }
    )

    assert.strictEqual(Math.abs(mssimFast - mssimWeber) < 0.05, true)
  })

  test('downsizing should produce comparable results between "fast" and "original"', () => {
    const { mssim: mssimFast } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      {
        downsample: 'fast',
      }
    )
    const { mssim: mssimOriginal } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      {
        downsample: 'original',
      }
    )

    assert.strictEqual(Math.abs(mssimFast - mssimOriginal) < 0.05, true)
  })

  test('ssim should produce the same output than originalSsim', () => {
    const { mssim: fast } = lib.ssim(samples.avion, samples.avion_j2000_r1, {
      ssim: 'fast',
    })
    const { mssim: original } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      {
        ssim: 'original',
      }
    )

    assert.deepStrictEqual(roundTo(fast, 5), roundTo(original, 5))
  })

  test('ssim should produce the same output than originalSsim using floating point rgb', () => {
    const { mssim: fast } = lib.ssim(samples.avion, samples.avion_j2000_r1, {
      ssim: 'fast',
      rgb2grayVersion: 'original',
    })
    const { mssim: original } = lib.ssim(
      samples.avion,
      samples.avion_j2000_r1,
      {
        ssim: 'original',
        rgb2grayVersion: 'original',
      }
    )

    assert.deepStrictEqual(roundTo(fast, 5), roundTo(original, 5))
  })

  test('should fail if an invalid ssim value is specified', () => {
    assert.throws(() => {
      lib.ssim(samples.avion, samples.avion_j2000_r1, {
        ssim: 'invalid',
      } as unknown as Options)
    })
  })

  test('actually compares all decoded Lena/aspect-ratio fixtures with the published implementation', async () => {
    const groups = [
      {
        scores: lenaScores,
        path: resolve(import.meta.dirname, '../samples/lena'),
        extension: 'gif',
      },
      {
        scores: arScores,
        path: resolve(import.meta.dirname, '../samples/aspectratio'),
        extension: 'jpg',
      },
    ]
    let compared = 0
    for (const group of groups) {
      const decoded = await getJSONScores(
        group.scores,
        group.path,
        group.extension
      )
      for (const name of Object.keys(group.scores)) {
        const entry = decoded[name]
        assert(entry, `Missing decoded fixture ${name}`)
        const actual = lib.ssim(entry.reference, entry.file, { ssim: 'weber' })
        const expected = legacySsim(entry.reference, entry.file)
        assertMapsClose(actual.ssim_map, expected.ssim_map)
        assert.equal(actual.ssim_map.width, expected.ssim_map.width)
        assert.equal(actual.ssim_map.height, expected.ssim_map.height)
        assert(Math.abs(actual.mssim - expected.mssim) < 1e-12, name)
        compared++
      }
    }
    assert.strictEqual(
      compared,
      Object.keys(lenaScores).length + Object.keys(arScores).length
    )
  })

  test('should downsample images and produce somewhat similar results', () => {
    const ssimResults = lib.ssim(samples.avion, samples.avion_j2000_r1)
    const fullSsimResults = lib.ssim(samples.avion, samples.avion_j2000_r1, {
      downsample: false,
    })

    const difference = Math.abs(ssimResults.mssim - fullSsimResults.mssim)

    assert(difference < 0.1)
  })
})
