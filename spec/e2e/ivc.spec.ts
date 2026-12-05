import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import weberIntegerScores from '../samples/IVC_color-weber-integer.json' with { type: 'json' }
import bezkrovnyIntegerScores from '../samples/IVC_color-bezkrovny-integer.json' with { type: 'json' }
import { ssim as legacySsim } from 'ssim-legacy'
import { resolve } from 'path'
import scores from '../samples/IVC_color.json' with { type: 'json' }
import weberScores from '../samples/IVC_color-weber.json' with { type: 'json' }
import bezkrovnyScores from '../samples/IVC_color-bezkrovny.json' with { type: 'json' }
import { ssim } from '../../dist/index.js'
import { roundTo } from '../helpers/round.ts'
import { getJSONScores } from '../helpers/getJSONScores.ts'

const path = resolve(import.meta.dirname, '../samples/IVC_SubQualityDB/color')

type MSSIMValues = { [key: string]: number }

describe('IVC', () => {
  it(
    'should match stored mssims (ssim fast)',
    { timeout: 500000 },
    async () => {
      const expected = await getJSONScores(scores, path, 'bmp')
      const results = Object.entries(expected)
        .map(([key, { file, reference }]): [string, number] => {
          const { mssim } = ssim(reference, file, {
            ssim: 'fast',
            rgb2grayVersion: 'original',
          })

          return [key, roundTo(mssim, 3)]
        })
        .reduce(
          (acc, [key, result]) => ({
            ...acc,
            [key]: result,
          }),
          {} as MSSIMValues
        )

      assert.deepStrictEqual(scores as MSSIMValues, results)
    }
  )

  it('should match stored mssims (weber)', { timeout: 70000 }, async () => {
    const expected = await getJSONScores(weberScores, path, 'bmp')
    const results = Object.entries(expected)
      .map(([key, { file, reference }]): [string, number] => {
        const { mssim } = ssim(reference, file, {
          ssim: 'weber',
          rgb2grayVersion: 'original',
        })
        return [key, roundTo(mssim, 3)]
      })
      .reduce(
        (acc, [key, result]) => ({
          ...acc,
          [key]: result,
        }),
        {} as MSSIMValues
      )

    const referenceScores = scores as MSSIMValues
    const newV: any = {}
    let newMean = 0
    let newS = 0
    for (const score in referenceScores) {
      const refVal = referenceScores[score]
      const weberNewVal = results[score]
      const distWeberNew = Math.abs(refVal - weberNewVal)
      newV[score] = {
        mssim: weberNewVal,
        distance: distWeberNew,
        ref: refVal,
      }
      const newMeanR =
        newMean + (distWeberNew - newMean) / Object.keys(newV).length
      newS = newS + (distWeberNew - newMean) * (distWeberNew - newMeanR)
      newMean = newMeanR
    }

    const newVar = newS / (Object.keys(newV).length - 1)

    assert.strictEqual(roundTo(newMean, 4), 0.0243)
    assert.strictEqual(roundTo(newVar, 6), 0.000291)
    assert.deepStrictEqual(results, weberScores as MSSIMValues)
  })

  it('should match stored mssims (bezkrovny)', { timeout: 70000 }, async () => {
    const expected = await getJSONScores(weberScores, path, 'bmp')
    const results = Object.entries(expected)
      .map(([key, { file, reference }]): [string, number] => {
        const { mssim } = ssim(reference, file, {
          ssim: 'bezkrovny',
          rgb2grayVersion: 'original',
        })
        return [key, roundTo(mssim, 3)]
      })
      .reduce(
        (acc, [key, result]) => ({
          ...acc,
          [key]: result,
        }),
        {} as MSSIMValues
      )

    const referenceScores = scores as MSSIMValues
    const newV: any = {}
    let newMean = 0
    let newS = 0
    for (const score in referenceScores) {
      const refVal = referenceScores[score]
      const newVal = results[score]
      const distNew = Math.abs(refVal - newVal)
      newV[score] = {
        mssim: newVal,
        distance: distNew,
        ref: refVal,
      }
      const meanR = newMean + (distNew - newMean) / Object.keys(newV).length
      newS = newS + (distNew - newMean) * (distNew - meanR)
      newMean = meanR
    }
    const newVar = newS / (Object.keys(newV).length - 1)
    assert.strictEqual(roundTo(newMean, 4), 0.0186)
    assert.strictEqual(roundTo(newVar, 6), 0.000175)
    assert.deepStrictEqual(results, bezkrovnyScores as MSSIMValues)
  })

  it(
    'should match stored mssims (ssim fast) - rgb int',
    { timeout: 500000 },
    async () => {
      const expected = await getJSONScores(scores, path, 'bmp')
      const results = Object.entries(expected)
        .map(([key, { file, reference }]): [string, number] => {
          const { mssim } = ssim(reference, file, { ssim: 'fast' })

          return [key, roundTo(mssim, 3)]
        })
        .reduce(
          (acc, [key, result]) => ({
            ...acc,
            [key]: result,
          }),
          {} as MSSIMValues
        )

      // Compare computed output, rather than snapshotting the input fixture itself.
      const legacyResults = Object.fromEntries(
        Object.entries(expected).map(([key, { file, reference }]) => [
          key,
          roundTo(legacySsim(reference, file, { ssim: 'fast' }).mssim, 3),
        ])
      )
      assert.deepStrictEqual(results, legacyResults)
    }
  )

  it(
    'should match stored mssims (weber) - rgb int',
    { timeout: 70000 },
    async () => {
      const expected = await getJSONScores(weberScores, path, 'bmp')
      const results = Object.entries(expected)
        .map(([key, { file, reference }]): [string, number] => {
          const { mssim } = ssim(reference, file, { ssim: 'weber' })
          return [key, roundTo(mssim, 3)]
        })
        .reduce(
          (acc, [key, result]) => ({
            ...acc,
            [key]: result,
          }),
          {} as MSSIMValues
        )

      const referenceScores = scores as MSSIMValues
      const newV: any = {}
      let newMean = 0
      let newS = 0
      for (const score in referenceScores) {
        const refVal = referenceScores[score]
        const weberNewVal = results[score]
        const distWeberNew = Math.abs(refVal - weberNewVal)
        newV[score] = {
          mssim: weberNewVal,
          distance: distWeberNew,
          ref: refVal,
        }
        const newMeanR =
          newMean + (distWeberNew - newMean) / Object.keys(newV).length
        newS = newS + (distWeberNew - newMean) * (distWeberNew - newMeanR)
        newMean = newMeanR
      }

      const newVar = newS / (Object.keys(newV).length - 1)

      assert.strictEqual(roundTo(newMean, 4), 0.0243)
      assert.strictEqual(roundTo(newVar, 6), 0.000292)
      assert.deepStrictEqual(results, weberIntegerScores)
    }
  )

  it(
    'should match stored mssims (bezkrovny) - rgb int',
    { timeout: 70000 },
    async () => {
      const expected = await getJSONScores(weberScores, path, 'bmp')
      const results = Object.entries(expected)
        .map(([key, { file, reference }]): [string, number] => {
          const { mssim } = ssim(reference, file, { ssim: 'bezkrovny' })
          return [key, roundTo(mssim, 3)]
        })
        .reduce(
          (acc, [key, result]) => ({
            ...acc,
            [key]: result,
          }),
          {} as MSSIMValues
        )

      const referenceScores = scores as MSSIMValues
      const newV: any = {}
      let newMean = 0
      let newS = 0
      for (const score in referenceScores) {
        const refVal = referenceScores[score]
        const newVal = results[score]
        const distNew = Math.abs(refVal - newVal)
        newV[score] = {
          mssim: newVal,
          distance: distNew,
          ref: refVal,
        }
        const meanR = newMean + (distNew - newMean) / Object.keys(newV).length
        newS = newS + (distNew - newMean) * (distNew - meanR)
        newMean = meanR
      }
      const newVar = newS / (Object.keys(newV).length - 1)
      assert.strictEqual(roundTo(newMean, 4), 0.0186)
      assert.strictEqual(roundTo(newVar, 6), 0.000175)
      assert.deepStrictEqual(results, bezkrovnyIntegerScores)
    }
  )
})
