/** Times one library on one image pair, then reports back. The page starts a fresh worker
 * for every library, as the recorded run starts a fresh process. */
import { ssim } from './ssim/index.mjs'
import * as libraries from './comparators.mjs'
import { workloads } from './speed-fixtures.mjs'
import { adapters, measure, median } from './speed-adapters.mjs'

self.onmessage = ({ data: { workload, id } }) => {
  try {
    const { a, b } = workloads.find((item) => item.id === workload).make(),
      item = adapters({ ssim, ...libraries }).find((entry) => entry.id === id),
      samples = measure(item.run, a, b, {
        now: () => performance.now(),
        budgetMs: 250,
      })
    self.postMessage({ id, medianMs: median(samples), samples: samples.length })
  } catch (error) {
    self.postMessage({ id, error: error.message })
  }
}
