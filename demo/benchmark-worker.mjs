import { ssim } from './ssim/index.mjs'
import * as libraries from './comparators.mjs'
import { adapters, families } from './speed-adapters.mjs'
const settings = (id) => ({
  ssim: id,
  downsample: id === 'gaussian' ? 'wang' : false,
})
const median = (values) => {
  const a = [...values].sort((a, b) => a - b)
  return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2
}
async function fingerprint(image) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', image.data)),
    (b) => b.toString(16).padStart(2, '0')
  ).join('')
}
self.onmessage = async ({ data: { a, b, profile, build, mode } }) => {
  try {
    if (mode === 'compare') {
      self.postMessage({
        result: ssim(a, b, { ...settings(profile), map: true }),
      })
      return
    }
    const hashes = await Promise.all([fingerprint(a), fingerprint(b)])
    const implementations = ['gaussian', 'weber'].map((id) => ({
      id,
      label: `SSIM.js · ${id}`,
      contract:
        id === 'weber'
          ? 'Full-resolution boxes + map'
          : 'Automatic-scale Gaussian + map',
      run: () => {
        const r = ssim(a, b, { ...settings(id), map: true })
        return { score: r.mssim, map: r.ssim_map }
      },
    }))
    // The other JavaScript SSIM libraries in wide use, each at its defaults and returning one score.
    for (const item of adapters({ ssim, ...libraries }))
      if (!item.ours && item.family !== 'earlier')
        implementations.push({
          id: item.id,
          label: `${item.library} · ${item.mode}`,
          contract: `${families[item.family]} · one number`,
          run: () => ({ score: item.run(a, b) }),
        })
    const samples = Object.fromEntries(implementations.map((i) => [i.id, []])),
      scores = {},
      batches = Object.fromEntries(implementations.map((i) => [i.id, []]))
    let sink = 0,
      seed = 1
    const observe = (result) => {
      if (!Number.isFinite(result.score))
        throw new Error('Non-finite comparison result')
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      sink +=
        result.score +
        (result.map ? result.map.data[seed % result.map.data.length] : 0)
    }
    for (let round = 0; round < 3; round++)
      for (let offset = 0; offset < implementations.length; offset++) {
        const item = implementations[(offset + round) % implementations.length]
        self.postMessage({ progress: `Round ${round + 1}/3 · ${item.label}` })
        for (let i = 0; i < 3; i++) observe(item.run())
        let start = performance.now()
        observe(item.run())
        const pilot = performance.now() - start
        const batch = Math.min(
          16,
          Math.max(1, Math.ceil(8 / Math.max(0.001, pilot)))
        )
        batches[item.id].push(batch)
        for (let sample = 0; sample < 9; sample++) {
          start = performance.now()
          for (let i = 0; i < batch; i++) observe(item.run())
          samples[item.id].push((performance.now() - start) / batch)
        }
        scores[item.id] = item.run().score
      }
    if (!Number.isFinite(sink)) throw new Error('Non-finite result sink')
    const after = await Promise.all([fingerprint(a), fingerprint(b)])
    if (hashes.some((hash, i) => hash !== after[i]))
      throw new Error('A comparator changed its input')
    const result = ssim(a, b, { ...settings(profile), map: true })
    self.postMessage({
      result,
      report: {
        date: new Date().toISOString(),
        userAgent: navigator.userAgent,
        build,
        input: { width: a.width, height: a.height, sha256: hashes },
        protocol: {
          rounds: 3,
          warmupsPerRound: 3,
          samplesPerRound: 9,
          maxBatch: 16,
          targetBatchMs: 8,
          sampling:
            'SSIM.js rows use the selected scale and return a map; every other library runs at its defaults',
          windowSize: 11,
          timing:
            'decoded RGBA API calls only; preparation, comparison and returned output included; imports/decoding/worker startup/rendering excluded',
          pooling: 'each library at its defaults',
        },
        rows: implementations.map((item) => ({
          id: item.id,
          label: item.label,
          contract: item.contract,
          score: scores[item.id],
          medianMs: median(samples[item.id]),
          samplesMs: samples[item.id],
          callsPerSampleByRound: batches[item.id],
        })),
      },
    })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
