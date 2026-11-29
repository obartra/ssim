import { it } from 'node:test'
import assert from 'node:assert/strict'
import { ssim, getOptions } from '../../dist/index.js'
import { preparePixels } from '../../dist/pixels.js'
import { referenceSsim } from '../../dist/referenceSsim.js'
import { readpixels } from '../helpers/readpixels.ts'
import authors from '../samples/reference/author-scores.json' with { type: 'json' }
import { resolve } from 'node:path'

it('selects the author Gaussian profile without changing existing defaults or explicit overrides', () => {
  assert.equal(getOptions().ssim, 'weber')
  assert.equal(getOptions({ ssim: 'fast' }).rgb2grayVersion, 'integer')
  assert.equal(getOptions({ ssim: 'gaussian' }).downsample, 'wang')
  assert.equal(getOptions({ ssim: 'gaussian' }).rgb2grayVersion, 'matlab')
  assert.equal(
    getOptions({
      ssim: 'gaussian',
      downsample: false,
      rgb2grayVersion: 'integer',
    }).downsample,
    false
  )
})

it('uses the MATLAB imfilter origin for even averaging windows and exact luminance coefficients', () => {
  for (const factor of [1, 2, 3, 4]) {
    const width = 24,
      height = 24
    const data = Uint8Array.from(
      { length: width * height * 4 },
      (_, i) => (i * 43 + Math.floor(i / 7)) % 256
    )
    const options = getOptions({
      ssim: 'gaussian',
      maxSize: 24 / factor,
      windowSize: 1,
    })
    const actual = preparePixels({ width, height, data }, options)
    const reflect = (x: number, n: number) =>
      x < 0 ? -x - 1 : x >= n ? 2 * n - x - 1 : x
    const padding = Math.floor((factor - 1) / 2)
    for (let y = 0; y < actual.height; y++)
      for (let x = 0; x < actual.width; x++) {
        let expected = 0
        for (let row = 0; row < factor; row++)
          for (let col = 0; col < factor; col++) {
            const i =
              4 *
              (reflect(y * factor + row - padding, height) * width +
                reflect(x * factor + col - padding, width))
            expected += Math.round(
              0.298936021293775 * data[i] +
                0.587043074451121 * data[i + 1] +
                0.114020904255103 * data[i + 2]
            )
          }
        assert.equal(
          actual.data[y * actual.width + x],
          expected * (1 / (factor * factor))
        )
      }
  }
})

it('matches the author piecewise equation for zero and underflowed constants', () => {
  // One-pixel weights give exact zero variances, covering all piecewise cases.
  for (const [k1, k2] of [
    [0, 0],
    [0, 0.03],
    [0.01, 0],
    [Number.MIN_VALUE, 0.03],
    [0.01, Number.MIN_VALUE],
  ]) {
    for (const [av, bv] of [
      [0, 0],
      [0, 20],
      [10, 20],
    ]) {
      const a = { width: 1, height: 1, data: [av] },
        b = { width: 1, height: 1, data: [bv] }
      const options = getOptions({ ssim: 'gaussian', windowSize: 1, k1, k2 })
      const c1 = (k1 * 255) ** 2,
        c2 = (k2 * 255) ** 2
      const n1 = 2 * av * bv + c1,
        d1 = av * av + bv * bv + c1
      const expected =
        d1 * c2 > 0 ? (n1 * c2) / (d1 * c2) : d1 !== 0 && c2 === 0 ? n1 / d1 : 1
      assert.equal(referenceSsim(a, b, options).data[0], expected)
    }
  }
  const a = { width: 3, height: 3, data: [1, 2, 3, 4, 5, 6, 7, 8, 9] }
  const result = referenceSsim(
    a,
    a,
    getOptions({ ssim: 'gaussian', windowSize: 3, k1: 0, k2: 0.03 })
  )
  assert.equal(result.data[0], 1)
})

it('retains explicitly requested even Gaussian geometry ', () => {
  const width = 4,
    height = 4,
    data = new Uint8Array(width * height * 4).fill(255)
  for (const windowSize of [1, 2, 3, 4]) {
    const result = ssim(
      { width, height, data },
      { width, height, data },
      { ssim: 'gaussian', windowSize, downsample: false }
    )
    assert.equal(result.mssim, 1)
    assert.equal(result.ssim_map.width, width - windowSize + 1)
  }
})

it('matches independent author-published LIVE and IVC scores, including the old phase regression', async () => {
  const paths = [
    'LIVE/jpeg/img218.bmp',
    'LIVE/jp2k/img2.bmp',
    'LIVE/wn/img2.bmp',
    'LIVE/gblur/img2.bmp',
    'LIVE/fastfading/img2.bmp',
    'IVC_SubQualityDB/color/avion_j2000_r1.bmp',
  ]
  for (const path of paths) {
    const row = authors.pairs.find((r) => r.file === path)!
    assert(row)
    const a = await readpixels(
      resolve(import.meta.dirname, '../samples', row.reference)
    )
    const b = await readpixels(
      resolve(import.meta.dirname, '../samples', row.file)
    )
    const actual = ssim(a, b, { ssim: 'gaussian' }).mssim
    assert(
      Math.abs(actual - row.score) < 1e-10,
      `${path}: ${actual} != ${row.score}`
    )
  }
})

it('matches independently centered Gaussian moments at every valid map position', () => {
  for (const size of [2, 3, 4, 11]) {
    const width = 17,
      height = 19
    const a = {
      width,
      height,
      data: Array.from(
        { length: width * height },
        (_, i) => ((i * 37) % 251) + (i % 7) / 13
      ),
    }
    const b = { ...a, data: a.data.map((v, i) => v + (i % 11) - 5) }
    const options = getOptions({ ssim: 'gaussian', windowSize: size })
    const actual = referenceSsim(a, b, options)
    const center = (size - 1) / 2
    const weights = Array.from({ length: size * size }, (_, i) =>
      Math.exp(
        -(((i % size) - center) ** 2 + (Math.floor(i / size) - center) ** 2) /
          4.5
      )
    )
    const total = weights.reduce((a, b) => a + b, 0)
    for (let y = 0; y < actual.height; y++)
      for (let x = 0; x < actual.width; x++) {
        const av: number[] = [],
          bv: number[] = []
        for (let r = 0; r < size; r++)
          for (let c = 0; c < size; c++) {
            av.push(a.data[(y + r) * width + x + c])
            bv.push(b.data[(y + r) * width + x + c])
          }
        const ma = av.reduce((s, v, i) => s + (v * weights[i]) / total, 0),
          mb = bv.reduce((s, v, i) => s + (v * weights[i]) / total, 0)
        let va = 0,
          vb = 0,
          cov = 0
        for (let i = 0; i < av.length; i++) {
          const da = av[i] - ma,
            db = bv[i] - mb,
            w = weights[i] / total
          va += w * da * da
          vb += w * db * db
          cov += w * da * db
        }
        const c1 = (0.01 * 255) ** 2,
          c2 = (0.03 * 255) ** 2
        const expected =
          ((2 * ma * mb + c1) * (2 * cov + c2)) /
          ((ma * ma + mb * mb + c1) * (va + vb + c2))
        assert(Math.abs(actual.data[y * actual.width + x] - expected) < 1e-12)
      }
  }
})
