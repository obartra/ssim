import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  worstRegion,
  colorErrors,
} from '../../benchmarks/applications/regions.mjs'
import { auc, analyzeTask } from '../../benchmarks/applications/analyze.mjs'
import { screenshotPairs } from '../../benchmarks/applications/fixtures.mjs'
import { spearman } from '../../benchmarks/applications/ranks.mjs'

test('Spearman independently handles ties, inverse ordering and constant inputs', () => {
  assert.equal(spearman([1, 2, 3], [3, 2, 1]), -1)
  assert.equal(spearman([1, 1, 2], [2, 2, 3]), 1)
  assert(Math.abs(spearman([1, 1, 2], [1, 2, 3]) - Math.sqrt(0.75)) < 1e-15)
  assert(Number.isNaN(spearman([1, 1], [1, 2])))
  assert.throws(() => spearman([1], [1, 2]))
})

test('rolling regional aggregation agrees with exhaustive rectangles, including edges', () => {
  for (const [width, height] of [
    [3, 5],
    [11, 7],
    [31, 22],
  ])
    for (const size of [1, 2, 4, 16, 32]) {
      const data = Array.from(
        { length: width * height },
        (_, i) => Math.sin(i * 17) * 0.7
      )
      const side = Math.min(size, width, height)
      let minimum = Infinity
      for (let y = 0; y <= height - side; y++)
        for (let x = 0; x <= width - side; x++) {
          let sum = 0
          for (let dy = 0; dy < side; dy++)
            for (let dx = 0; dx < side; dx++)
              sum += data[(y + dy) * width + x + dx]
          minimum = Math.min(minimum, sum / (side * side))
        }
      const result = worstRegion({ data, width, height }, size)
      assert(Math.abs(result.mean - minimum) < 2e-14)
      assert(
        result.left >= 0 &&
          result.top >= 0 &&
          result.left + side <= width &&
          result.top + side <= height
      )
    }
})
test('region aggregation retains negative SSIM and leaves input values untouched', () => {
  const map = { width: 3, height: 3, data: [1, 1, 1, 1, -1, -1, 1, -1, -1] },
    before = [...map.data]
  assert.deepEqual(worstRegion(map, 2), {
    mean: -1,
    left: 1,
    top: 1,
    width: 2,
    height: 2,
  })
  assert.deepEqual(map.data, before)
  assert.throws(() => worstRegion(map, 0))
})
test('RGB guard responds to equal-luminance changes and ignores alpha by explicit contract', () => {
  const a = { width: 1, height: 1, data: [200, 80, 80, 0] },
    b = { ...a, data: [80, 140, 86, 255] }
  const gray = (v) =>
    Math.round(
      0.298936021293775 * v[0] +
        0.587043074451121 * v[1] +
        0.114020904255103 * v[2]
    )
  assert.equal(gray(a.data), gray(b.data))
  assert(colorErrors(a, b)['rgb-region16'] > 0.3)
  assert.equal(
    colorErrors(a, { ...a, data: [200, 80, 80, 255] })['rgb-rmse'],
    0
  )
})
test('AUROC credits ties and distinguishes inverted ordering', () => {
  const rows = [
    { positive: false, scores: { x: 1 } },
    { positive: true, scores: { x: 1 } },
  ]
  assert.equal(auc(rows, 'x'), 0.5)
  rows[1].scores.x = 2
  assert.equal(auc(rows, 'x'), 1)
  rows[1].scores.x = 0
  assert.equal(auc(rows, 'x'), 0)
})
test('thresholds use only accepted calibration samples; evaluation errors remain visible', () => {
  const row = (group, split, positive, value) => ({
    group,
    split,
    kind: positive ? 'defect' : 'nuisance',
    positive,
    scores: {
      x: value,
      'ssim-region16': value,
      'rgb-region16': value,
      'looks-same': Number(value > 0),
    },
  })
  const rows = [
    row('a', 'calibration', false, 0.1),
    row('a', 'calibration', true, 0.8),
    row('b', 'evaluation', false, 0.2),
    row('b', 'evaluation', true, 0.09),
  ]
  const result = analyzeTask(rows, [
    'x',
    'ssim-region16',
    'rgb-region16',
    'looks-same',
  ])
  assert.equal(result.results.x.threshold, 0.1)
  assert.equal(result.results.x.evaluation.fp, 1)
  assert.equal(result.results.x.evaluation.fn, 1)
  assert.equal(result.results['looks-same'].threshold, 0.5)
  assert.equal(result.results['regional-plus-color'].evaluation.fp, 1)
  rows[2].group = 'a'
  assert.throws(() => analyzeTask(rows, ['x']))
})
test('screenshot mutations have explicit provenance and the color-only case preserves luminance', async () => {
  const gray = (data, i) =>
    Math.round(
      0.298936021293775 * data[i] +
        0.587043074451121 * data[i + 1] +
        0.114020904255103 * data[i + 2]
    )
  for await (const pair of screenshotPairs(true)) {
    assert.notEqual(pair.a.data, pair.b.data)
    if (pair.kind === 'color-only') {
      assert.notDeepEqual(pair.a.data, pair.b.data)
      for (let i = 0; i < pair.a.data.length; i += 4)
        assert.equal(gray(pair.a.data, i), gray(pair.b.data, i))
    }
    if (pair.group === 'ui-0' && pair.kind === 'blur') break
  }
})
