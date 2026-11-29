import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  validateTimings,
  validateReferenceScores,
} from '../../benchmarks/competitors/evidence.mjs'
const load = (name: string) =>
  JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const timing = load('../../docs/benchmarks/comparison-node24.json')
const reference = load('../../docs/benchmarks/author-reference-node24.json')
const fixture = load('../samples/reference/author-scores.json')

it('verifies raw timing medians and published-score aggregates before generating claims', () => {
  validateTimings(timing)
  validateReferenceScores(reference, fixture)
})
it('rejects incomplete, duplicated or misreported timing evidence', () => {
  const changes = [
    (r: typeof timing) => r.runs.pop(),
    (r: typeof timing) => {
      r.runs[0].round = 1
    },
    (r: typeof timing) => r.runs[0].results[0].samplesMs.pop(),
    (r: typeof timing) => {
      r.runs[0].results[0].inputSha256 = '0'.repeat(64)
    },
    (r: typeof timing) => {
      r.runs[0].results[0].medianMs = 0
    },
    (r: typeof timing) => {
      r.summary[0].results[0].medianMs = 0
    },
    (r: typeof timing) => {
      r.runs[0].results[0].samplesMs[0] = NaN
    },
  ]
  for (const change of changes) {
    const invalid = structuredClone(timing)
    change(invalid)
    assert.throws(() => validateTimings(invalid), assert.AssertionError)
  }
})
it('rejects changed goldens, subjective ratings, weakened tolerances and forged accuracy summaries', () => {
  const changes = [
    (r: typeof reference) => {
      r.results[0].score += 0.01
    },
    (r: typeof reference) => {
      r.results[0].opinion += 1
    },
    (r: typeof reference) => {
      r.protocol.authorTolerance = 0.1
    },
    (r: typeof reference) => {
      r.groups.all.gaussian.maxAbsoluteError = 0
    },
    (r: typeof reference) => {
      r.groups.IVC.gaussian.meanAbsoluteError = 0
    },
    (r: typeof reference) => {
      r.results[0].scores.gaussian = NaN
    },
    (r: typeof reference) => r.results.pop(),
  ]
  for (const change of changes) {
    const invalid = structuredClone(reference)
    change(invalid)
    assert.throws(
      () => validateReferenceScores(invalid, fixture),
      assert.AssertionError
    )
  }
})
