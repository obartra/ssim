/** One list of libraries for the speed comparison, shared by the recorded Node run and
 * the run in the visitor's browser. Every entry computes SSIM from decoded RGBA pixels
 * and returns the mean of its local scores over 11×11 windows; other options stay at
 * the library's defaults. Two earlier SSIM.js releases are
 * included so an upgrade can be weighed. Pixel-diff tools are left out: they
 * count changed pixels, which is a different job, so their times say nothing about SSIM.
 *
 * A library is included when npm recorded at least 1,000 downloads of it in a week.
 * `lib` supplies the imported functions. */
export const families = {
  gaussian: 'Gaussian SSIM',
  box: 'Box SSIM',
  block: 'Block SSIM',
  earlier: 'Earlier SSIM.js',
}
export function adapters(lib) {
  const list = [
    {
      id: 'ssimjs-gaussian',
      library: 'SSIM.js',
      mode: 'Gaussian',
      family: 'gaussian',
      ours: true,
      run: (a, b) => lib.ssim(a, b).mssim,
    },
    {
      id: 'ssimjs-weber',
      library: 'SSIM.js',
      mode: 'Weber',
      family: 'box',
      ours: true,
      run: (a, b) => lib.ssim(a, b, { ssim: 'weber' }).mssim,
    },
    {
      id: 'blazediff-gaussian',
      library: '@blazediff/ssim',
      mode: 'Gaussian',
      family: 'gaussian',
      run: (a, b) => lib.blazeGaussian(a, b).score,
    },
    {
      id: 'blazediff-hitchhiker',
      library: '@blazediff/ssim',
      mode: 'Hitchhiker’s, mean',
      family: 'block',
      // Its default pools by variation (1 - stddev/mean), which is a different statistic.
      // Mean pooling is its own option and puts it on the same footing as the rest.
      run: (a, b) =>
        lib.blazeBox(a, b, { hitchhikers: { covPooling: false } }).score,
    },
    {
      id: 'image-ssim',
      library: 'image-ssim',
      mode: 'blocks',
      family: 'block',
      // Named fields, not a spread: a browser ImageData keeps them on its prototype.
      run: (a, b) =>
        lib.imageSsim(
          { width: a.width, height: a.height, data: a.data, channels: 4 },
          { width: b.width, height: b.height, data: b.data, channels: 4 },
          11
        ).ssim,
    },
    // Earlier releases at their defaults. 3.5.0 computes what is now Weber, to the same
    // scores; 4.0.1 computes an earlier Gaussian.
    {
      id: 'ssimjs-3',
      library: 'ssim.js 3.5.0',
      mode: 'default, Weber',
      family: 'earlier',
      run: (a, b) => lib.ssimV3(a, b).mssim,
    },
    {
      id: 'ssimjs-4',
      library: 'ssim.js 4.0.1',
      mode: 'default, Gaussian',
      family: 'earlier',
      run: (a, b) => lib.ssimV4(a, b).mssim,
    },
  ]
  return list
}
/** Time one library on one image pair: warm up, then sample in batches of calls.
 * A library slower than the budget is called twice and both calls count. */
export function measure(run, a, b, { now, budgetMs = 400, samples = 7 }) {
  let start = now(),
    sink = run(a, b)
  const first = now() - start
  if (first > budgetMs) {
    start = now()
    sink += run(a, b)
    if (!Number.isFinite(sink)) throw new Error('Non-finite comparison result')
    return [first, now() - start]
  }
  // Two more warm calls when they are cheap.
  if (first < budgetMs / 4) sink += run(a, b) + run(a, b)
  start = now()
  sink += run(a, b)
  const pilot = Math.max(0.001, now() - start),
    batch = Math.max(1, Math.min(64, Math.floor(8 / pilot))),
    count = Math.max(
      2,
      Math.min(samples, Math.floor(budgetMs / (pilot * batch)))
    ),
    times = []
  for (let sample = 0; sample < count; sample++) {
    start = now()
    for (let i = 0; i < batch; i++) sink += run(a, b)
    times.push((now() - start) / batch)
  }
  if (!Number.isFinite(sink)) throw new Error('Non-finite comparison result')
  return times
}
export function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2
}
