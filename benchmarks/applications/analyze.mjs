import assert from 'node:assert/strict'

export const median = (values) => {
  const a = [...values].sort((a, b) => a - b)
  assert(a.length)
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2
}
export function auc(rows, id) {
  const positives = rows.filter((r) => r.positive),
    negatives = rows.filter((r) => !r.positive)
  assert(positives.length && negatives.length)
  let wins = 0
  for (const a of positives)
    for (const b of negatives)
      wins +=
        a.scores[id] > b.scores[id]
          ? 1
          : a.scores[id] === b.scores[id]
            ? 0.5
            : 0
  return wins / (positives.length * negatives.length)
}
export function confusion(rows, predict) {
  let tp = 0,
    fp = 0,
    tn = 0,
    fn = 0
  const byKind = {}
  for (const row of rows) {
    const predicted = predict(row)
    if (row.positive) {
      if (predicted) tp++
      else fn++
    } else {
      if (predicted) fp++
      else tn++
    }
    const counts = (byKind[row.kind] ??= {
      cases: 0,
      flagged: 0,
      positive: row.positive,
    })
    counts.cases++
    counts.flagged += Number(predicted)
  }
  return {
    tp,
    fp,
    tn,
    fn,
    recall: tp / (tp + fn),
    falsePositiveRate: fp / (fp + tn),
    byKind,
  }
}
export function analyzeTask(rows, ids) {
  const cal = rows.filter((r) => r.split === 'calibration'),
    test = rows.filter((r) => r.split === 'evaluation')
  const calGroups = new Set(cal.map((r) => r.group)),
    testGroups = new Set(test.map((r) => r.group))
  assert([...calGroups].every((group) => !testGroups.has(group)))
  const thresholds = Object.fromEntries(
    ids.map((id) => [
      id,
      id === 'looks-same'
        ? 0.5
        : Math.max(...cal.filter((r) => !r.positive).map((r) => r.scores[id])),
    ])
  )
  const results = Object.fromEntries(
    ids.map((id) => [
      id,
      {
        threshold: thresholds[id],
        thresholdPolicy:
          id === 'looks-same'
            ? 'fixed boolean API decision, not calibrated'
            : 'maximum accepted calibration damage',
        calibration: confusion(cal, (r) => r.scores[id] > thresholds[id]),
        evaluation: {
          auc: auc(test, id),
          ...confusion(test, (r) => r.scores[id] > thresholds[id]),
        },
      },
    ])
  )
  results['regional-plus-color'] = {
    components: ['ssim-region16', 'rgb-region16'],
    thresholds: [thresholds['ssim-region16'], thresholds['rgb-region16']],
    calibration: confusion(
      cal,
      (r) =>
        r.scores['ssim-region16'] > thresholds['ssim-region16'] ||
        r.scores['rgb-region16'] > thresholds['rgb-region16']
    ),
    evaluation: confusion(
      test,
      (r) =>
        r.scores['ssim-region16'] > thresholds['ssim-region16'] ||
        r.scores['rgb-region16'] > thresholds['rgb-region16']
    ),
  }
  return {
    calibrationGroups: [...calGroups],
    evaluationGroups: [...testGroups],
    results,
  }
}
export function analyzeCodec(rows) {
  const groups = [...new Set(rows.map((r) => r.group))]
  return [0.95, 0.99].map((target) => {
    const choices = groups.map((group) => {
      const candidates = rows.filter((r) => r.group === group),
        baseline = candidates.find((r) => r.quality === 0.99)
      const eligible = candidates
        .filter((r) => 1 - r.scores['ssim-auto'] >= target)
        .sort((a, b) => a.encodedBytes - b.encodedBytes)
      const selected = eligible[0]
      return {
        group,
        found: Boolean(selected),
        ...(selected
          ? {
              quality: selected.quality,
              bytes: selected.encodedBytes,
              score: 1 - selected.scores['ssim-auto'],
              savingFraction: 1 - selected.encodedBytes / baseline.encodedBytes,
            }
          : {}),
        baselineBytes: baseline.encodedBytes,
      }
    })
    const successes = choices.filter((r) => r.found)
    return {
      target,
      choices,
      found: successes.length,
      total: choices.length,
      medianSavingFraction: successes.length
        ? median(successes.map((r) => r.savingFraction))
        : null,
    }
  })
}
