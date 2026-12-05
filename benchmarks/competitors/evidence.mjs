/** Check the actual measurements behind generated claims, not just their metadata. */
import assert from 'node:assert/strict'
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
const unique = (values, label) =>
  assert.equal(new Set(values).size, values.length, `Duplicate ${label}`)

export function validateTimings(report) {
  const { rounds, warmups, samplesPerRound, maxBatch } = report.protocol
  assert(
    Number.isInteger(rounds) && rounds >= 3,
    'Full benchmark rounds required'
  )
  assert(
    Number.isInteger(warmups) && warmups >= 8,
    'Full benchmark warmups required'
  )
  assert(
    Number.isInteger(samplesPerRound) && samplesPerRound >= 12,
    'Full benchmark samples required'
  )
  assert(Number.isInteger(maxBatch) && maxBatch >= 1, 'Invalid batch limit')
  const ids = report.summary.map((row) => row.adapter)
  unique(ids, 'summary adapter')
  assert(ids.length > 0, 'No benchmark profiles')
  assert.equal(
    report.runs.length,
    ids.length * rounds,
    'Incomplete benchmark runs'
  )
  const fixtures = report.summary[0].results.map((r) => r.fixture)
  unique(fixtures, 'summary fixture')
  assert.equal(fixtures.length, 7, 'Full seven-fixture benchmark required')
  const inputs = new Map(report.summary[0].results.map((r) => [r.fixture, r]))
  for (const input of inputs.values()) {
    assert(
      Number.isSafeInteger(input.width) &&
        input.width > 0 &&
        Number.isSafeInteger(input.height) &&
        input.height > 0,
      'Invalid input dimensions'
    )
    assert(/^[0-9a-f]{64}$/.test(input.inputSha256), 'Invalid input hash')
  }
  for (const run of report.runs)
    assert(ids.includes(run.adapter), 'Unexpected benchmark profile')
  for (const summary of report.summary) {
    assert.equal(summary.results.length, fixtures.length, 'Incomplete summary')
    assert.deepEqual(
      summary.results.map((r) => r.fixture),
      fixtures,
      'Summary fixtures differ'
    )
    const runs = report.runs.filter((run) => run.adapter === summary.adapter)
    assert.equal(runs.length, rounds, 'Incomplete profile rounds')
    assert.deepEqual(
      runs.map((r) => r.round).sort((a, b) => a - b),
      Array.from({ length: rounds }, (_, i) => i),
      'Duplicate/missing rounds'
    )
    for (const run of runs) {
      assert.deepEqual(
        run.results.map((r) => r.fixture),
        fixtures,
        'Worker fixtures differ'
      )
      for (const result of run.results) {
        const input = inputs.get(result.fixture)
        assert.equal(
          result.inputSha256,
          input.inputSha256,
          'Input hashes differ'
        )
        assert.equal(result.width, input.width, 'Input dimensions differ')
        assert.equal(result.height, input.height, 'Input dimensions differ')
        assert(Number.isFinite(result.value), 'Non-finite result')
        assert(
          Number.isInteger(result.batch) &&
            result.batch >= 1 &&
            result.batch <= maxBatch,
          'Invalid batch'
        )
        assert.equal(
          result.samplesMs.length,
          samplesPerRound,
          'Incomplete timing samples'
        )
        assert(
          result.samplesMs.every((x) => Number.isFinite(x) && x >= 0),
          'Invalid timing sample'
        )
        assert.equal(
          result.medianMs,
          median(result.samplesMs),
          'Worker median differs from samples'
        )
      }
    }
    for (const result of summary.results) {
      const measurements = runs.map((run) =>
        run.results.find((r) => r.fixture === result.fixture)
      )
      assert.equal(
        result.inputSha256,
        measurements[0].inputSha256,
        'Summary input hash differs'
      )
      assert.equal(result.value, measurements[0].value, 'Summary score differs')
      assert.deepEqual(
        result.roundMediansMs,
        measurements.map((r) => r.medianMs),
        'Round medians differ'
      )
      assert.equal(
        result.medianMs,
        median(measurements.flatMap((r) => r.samplesMs)),
        'Summary median differs from samples'
      )
    }
  }
}

export function validateReferenceScores(report, fixture) {
  assert.equal(report.results.length, 1167, 'Full published reference required')
  assert.equal(report.results.length, fixture.pairs.length)
  assert.equal(
    report.protocol.authorTolerance,
    1e-10,
    'Unexpected author tolerance'
  )
  unique(report.profiles, 'reference profile')
  assert.equal(typeof report.protocol.competitors, 'boolean')
  assert.deepEqual(
    report.profiles,
    [
      'gaussian',
      'fast-legacy',
      'original-legacy',
      'weber-legacy',
      'bezkrovny-legacy',
      ...(report.protocol.competitors
        ? [
            'blaze-gaussian',
            'native-gaussian',
            'ssim-grey',
            'fourbit',
            'image-ssim',
            'blaze-sparse',
          ]
        : []),
    ],
    'Reference profile set differs'
  )
  assert.deepEqual(
    Object.keys(report.groups).sort(),
    ['IVC', 'LIVE', 'all'],
    'Reference groups differ'
  )
  assert(
    report.profiles.includes('gaussian'),
    'Missing canonical Gaussian profile'
  )
  for (const [i, row] of report.results.entries()) {
    const expected = fixture.pairs[i]
    for (const field of [
      'file',
      'reference',
      'corpus',
      'score',
      'opinion',
      'distorted',
    ])
      assert.equal(row[field], expected[field], `Reference ${field} differs`)
    assert.deepEqual(
      Object.keys(row.scores).sort(),
      [...report.profiles].sort(),
      'Score profiles differ'
    )
    assert(
      Object.values(row.scores).every(Number.isFinite),
      'Non-finite reference score'
    )
    assert(
      Math.abs(row.scores.gaussian - row.score) < 1e-10,
      'Author score outside tolerance'
    )
  }
  const groups = {
    all: report.results,
    LIVE: report.results.filter((r) => r.corpus.startsWith('LIVE/')),
    IVC: report.results.filter((r) => r.corpus === 'IVC'),
  }
  for (const [group, rows] of Object.entries(groups)) {
    assert.equal(
      rows.length,
      group === 'all' ? 1167 : group === 'LIVE' ? 982 : 185,
      'Reference group incomplete'
    )
    assert.deepEqual(
      Object.keys(report.groups[group]).sort(),
      [...report.profiles].sort(),
      'Summary profiles differ'
    )
    for (const profile of report.profiles) {
      const errors = rows.map((r) => Math.abs(r.scores[profile] - r.score)),
        summary = report.groups[group][profile]
      assert.equal(summary.pairs, rows.length, 'Reference count differs')
      assert.equal(
        summary.maxAbsoluteError,
        Math.max(...errors),
        'Reference maximum error differs'
      )
      assert.equal(
        summary.meanAbsoluteError,
        errors.reduce((a, b) => a + b, 0) / errors.length,
        'Reference mean error differs'
      )
    }
  }
}
