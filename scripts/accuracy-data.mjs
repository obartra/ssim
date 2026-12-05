/** Gather the accuracy figures the home page draws: how far each library's scores sit
 * from the scores the SSIM authors published, and how well each tracks human ratings.
 * SSIM.js rows come from the report recorded on the current build; other libraries come
 * from the recorded reference and ratings reports. */
import { readFile } from 'node:fs/promises'

const read = async (path) =>
  JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'))

export async function accuracyData() {
  const choice = await read('docs/benchmarks/algorithm-choice.json'),
    reference = await read('docs/benchmarks/author-reference-node24.json'),
    ratings = (await read('docs/benchmarks/author-opinion.json'))
      .opinionCorrelations
  const ours = (id) => {
    const summary = choice.summary[id]
    return {
      mean: summary.meanAbsoluteDifferenceFromPublished,
      max: summary.maxAbsoluteDifferenceFromPublished,
      LIVE: summary.humanRatings.LIVE.spearman,
      IVC: summary.humanRatings.IVC.spearman,
    }
  }
  const theirs = (id) => ({
    mean: reference.groups.all[id].meanAbsoluteError,
    max: reference.groups.all[id].maxAbsoluteError,
    LIVE: ratings.LIVE[id].spearman,
    IVC: ratings.IVC[id].spearman,
  })
  return {
    recorded: reference.date.slice(0, 10),
    pairs: choice.summary.gaussian.pairs,
    images: { LIVE: ratings.LIVE.author.pairs, IVC: ratings.IVC.author.pairs },
    authors: {
      LIVE: ratings.LIVE.author.spearman,
      IVC: ratings.IVC.author.spearman,
    },
    rows: [
      {
        library: 'SSIM.js',
        mode: 'Gaussian',
        family: 'gaussian',
        ours: true,
        ...ours('gaussian'),
      },
      {
        library: '@blazediff/ssim',
        mode: 'Gaussian',
        family: 'gaussian',
        ...theirs('blaze-gaussian'),
      },
      {
        library: 'SSIM.js',
        mode: 'Weber',
        family: 'box',
        ours: true,
        ...ours('weber'),
      },
      {
        library: '@blazediff/ssim',
        mode: 'Hitchhiker’s',
        family: 'block',
        ...theirs('blaze-sparse'),
      },
      {
        library: 'image-ssim',
        mode: 'blocks',
        family: 'block',
        ...theirs('image-ssim'),
      },
    ],
  }
}
