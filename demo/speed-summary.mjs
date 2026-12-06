/** How the SSIM.js rows of a speed report stand against the other rows. Shared by the
 * speed section and by the script that writes the recorded figures into the pages, so
 * both state the same thing. */

const english = (text, values = {}) =>
  text.replace(/\{(\w+)\}/g, (_, key) => values[key])

// Figures keep English digits in every language, as the recorded reports do.
const times = (value) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: value >= 10 ? 0 : 1,
    maximumFractionDigits: value >= 10 ? 0 : 1,
  })
const milliseconds = (value) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: value >= 100 ? 0 : value >= 10 ? 1 : 2,
    maximumFractionDigits: value >= 100 ? 0 : value >= 10 ? 1 : 2,
  }) + ' ms'

/** One SSIM.js row against a named row, or against the fastest row from another current
 * library: of the same kind, or of any kind. A ratio below 1 means the other row is ahead. */
export function lead(libraries, rows, { ours, against, scope }) {
  const mine = rows.find((row) => row.id === ours),
    family = libraries.get(ours).family,
    other = against
      ? rows.find((row) => row.id === against)
      : rows
          .filter((row) => {
            const entry = libraries.get(row.id)
            return (
              !entry.ours &&
              entry.family !== 'earlier' &&
              (scope === 'any' || entry.family === family)
            )
          })
          .sort((a, b) => a.medianMs - b.medianMs)[0]
  return {
    ratio: other.medianMs / mine.medianMs,
    other: libraries.get(other.id),
    mineMs: mine.medianMs,
    otherMs: other.medianMs,
  }
}

/** True when two rows returned the same score on every image pair. */
export const sameScores = (report, first, second) =>
  report.workloads.every((workload) => {
    const result = (id) => workload.rows.find((row) => row.id === id).result
    return Math.abs(result(first) - result(second)) < 1e-9
  })

/** The recorded comparison in sentences. An image pair where another library is ahead is
 * named with both times and left out of the range. `t` translates a sentence template and
 * `locale` formats lists; both default to English. */
export function summary(report, { t = english, locale = 'en-US' } = {}) {
  const libraries = new Map(report.libraries.map((entry) => [entry.id, entry]))
  const list = (items) =>
    new Intl.ListFormat(locale, { type: 'conjunction' }).format(items)
  const sentence = (subject, claim, card) => {
    const pairs = report.workloads.map((workload) => ({
        label: t(workload.label),
        ...lead(libraries, workload.rows, card),
      })),
      ahead = pairs.filter((pair) => pair.ratio >= 1),
      behind = pairs.filter((pair) => pair.ratio < 1),
      low = times(Math.min(...ahead.map((pair) => pair.ratio))),
      high = times(Math.max(...ahead.map((pair) => pair.ratio))),
      span =
        low === high
          ? t('{value} times', { value: low })
          : t('{low} to {high} times', { low, high }),
      trailing = behind
        .map((pair) =>
          t('on the {pair}, {library} is ahead at {theirs} against {ours}', {
            pair: pair.label,
            library: pair.other.library,
            theirs: milliseconds(pair.otherMs),
            ours: milliseconds(pair.mineMs),
          })
        )
        .join(t('; '))
    if (!behind.length) return t('{claim}.', { claim: claim(span) })
    if (!ahead.length)
      return t('{subject}: {exceptions}.', { subject, exceptions: trailing })
    return t('{claim} on {pairs}; {exceptions}.', {
      claim: claim(span),
      pairs: list(ahead.map((pair) => t('the {pair}', { pair: pair.label }))),
      exceptions: trailing,
    })
  }
  const same = sameScores(report, 'ssimjs-weber', 'ssimjs-3')
  return [
    sentence(
      'Gaussian',
      (span) =>
        t(
          'Gaussian runs {span} as fast as the next-fastest JavaScript Gaussian SSIM in wide use',
          { span }
        ),
      { ours: 'ssimjs-gaussian' }
    ),
    sentence(
      'Weber',
      (span) =>
        t('Weber runs {span} as fast as the next-fastest of any kind', {
          span,
        }),
      { ours: 'ssimjs-weber', scope: 'any' }
    ),
    sentence(
      'Weber',
      (span) =>
        same
          ? t(
              'Weber runs {span} as fast as ssim.js 3.5.0 and returns the same scores',
              { span }
            )
          : t('Weber runs {span} as fast as ssim.js 3.5.0', { span }),
      { ours: 'ssimjs-weber', against: 'ssimjs-3' }
    ),
  ].join(t(' '))
}
