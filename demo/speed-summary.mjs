/** How the SSIM.js rows of a speed report stand against the other rows. Shared by the
 * speed section and by the script that writes the recorded figures into the pages, so
 * both state the same thing. */

const times = (value) => value.toFixed(value >= 10 ? 0 : 1)
const milliseconds = (value) =>
  (value >= 100
    ? Math.round(value).toLocaleString('en-US')
    : value.toFixed(value >= 10 ? 1 : 2)) + ' ms'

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

const list = (items) =>
  items.length < 3
    ? items.join(' and ')
    : items.slice(0, -1).join(', ') + ' and ' + items.at(-1)

/** The recorded comparison in sentences. An image pair where another library is ahead is
 * named with both times and left out of the range. */
export function summary(report) {
  const libraries = new Map(report.libraries.map((entry) => [entry.id, entry]))
  const sentence = (subject, target, card, suffix = '') => {
    const pairs = report.workloads.map((workload) => ({
        label: workload.label,
        ...lead(libraries, workload.rows, card),
      })),
      ahead = pairs.filter((pair) => pair.ratio >= 1),
      behind = pairs.filter((pair) => pair.ratio < 1),
      low = times(Math.min(...ahead.map((pair) => pair.ratio))),
      high = times(Math.max(...ahead.map((pair) => pair.ratio))),
      span = low === high ? `${low} times` : `${low} to ${high} times`,
      where = (group) => list(group.map((pair) => `the ${pair.label}`)),
      trailing = behind
        .map(
          (pair) =>
            `on the ${pair.label}, ${pair.other.library} is ahead at ${milliseconds(pair.otherMs)} against ${milliseconds(pair.mineMs)}`
        )
        .join('; ')
    if (!behind.length)
      return `${subject} runs ${span} as fast as ${target}${suffix}.`
    if (!ahead.length) return `${subject} against ${target}: ${trailing}.`
    return `${subject} runs ${span} as fast as ${target} on ${where(ahead)}${suffix}; ${trailing}.`
  }
  return [
    sentence(
      'Gaussian',
      'the next-fastest JavaScript Gaussian SSIM in wide use',
      { ours: 'ssimjs-gaussian' }
    ),
    sentence('Weber', 'the next-fastest of any kind', {
      ours: 'ssimjs-weber',
      scope: 'any',
    }),
    sentence(
      'Weber',
      'ssim.js 3.5.0',
      { ours: 'ssimjs-weber', against: 'ssimjs-3' },
      sameScores(report, 'ssimjs-weber', 'ssimjs-3')
        ? ' and returns the same scores'
        : ''
    ),
  ].join(' ')
}
