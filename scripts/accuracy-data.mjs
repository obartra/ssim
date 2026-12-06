/** Shape the recorded accuracy report for the home page's table: how far each library's
 * scores sit from the scores the SSIM authors published, and how well each tracks the
 * human ratings. `npm run benchmark:accuracy` records the report. */
import { readFile } from 'node:fs/promises'

export async function accuracyData() {
  const report = JSON.parse(
    await readFile(
      new URL('../docs/benchmarks/library-accuracy.json', import.meta.url),
      'utf8'
    )
  )
  return {
    recorded: report.date,
    node: report.environment.node.replace(/^v/, ''),
    pairs: report.pairs,
    families: report.families,
    images: {
      LIVE: report.authors.LIVE.images,
      IVC: report.authors.IVC.images,
    },
    authors: {
      LIVE: report.authors.LIVE.spearman,
      IVC: report.authors.IVC.spearman,
    },
    // The report also scores two earlier SSIM.js releases; the table shows current libraries.
    rows: report.libraries
      .filter((item) => item.family !== 'earlier')
      .map((item) => ({
        library: item.library,
        mode: item.mode,
        family: item.family,
        ...(item.ours && { ours: true }),
        mean: item.meanAbsoluteDifferenceFromPublished,
        max: item.maxAbsoluteDifferenceFromPublished,
        LIVE: item.humanRatings.LIVE.spearman,
        IVC: item.humanRatings.IVC.spearman,
      })),
  }
}
