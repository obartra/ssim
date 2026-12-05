/** Exercise the exact built demo worker without a preview service or DOM. */
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { mkdtemp, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createCanvas, loadImage } from 'canvas'
import { ssim } from '../dist/index.mjs'
const directory = await mkdtemp(join(tmpdir(), 'ssim-demo-'))
let worker
try {
  const entry = join(directory, 'worker.mjs')
  await writeFile(
    entry,
    `import {parentPort} from 'node:worker_threads'; globalThis.self={postMessage:value=>parentPort.postMessage(value)}; await import(${JSON.stringify(pathToFileURL(resolve('demo/dist/benchmark-worker.mjs')).href)}); parentPort.on('message',data=>self.onmessage({data})); parentPort.postMessage({ready:true});`
  )
  const images = await Promise.all(
    ['Q1.gif', 'Q0662.gif'].map(async (name) => {
      const image = await loadImage('spec/samples/einstein/' + name),
        canvas = createCanvas(image.width, image.height),
        context = canvas.getContext('2d')
      context.drawImage(image, 0, 0)
      return {
        width: image.width,
        height: image.height,
        data: context.getImageData(0, 0, image.width, image.height).data,
      }
    })
  )
  const build = JSON.parse(await readFile('demo/dist/build.json', 'utf8'))
  const answer = await new Promise((resolve, reject) => {
    worker = new Worker(entry)
    worker.on('error', reject)
    worker.on('message', (message) => {
      if (message.ready)
        worker.postMessage({
          a: images[0],
          b: images[1],
          profile: 'gaussian',
          build,
        })
      else if (message.error) reject(new Error(message.error))
      else if (message.report) resolve(message)
    })
  })
  // Two SSIM.js algorithms and three rows from other SSIM libraries.
  assert.equal(answer.report.rows.length, 5)
  assert(
    answer.report.rows.every(
      (row) =>
        row.samplesMs.length === 27 &&
        row.samplesMs.every((value) => Number.isFinite(value) && value >= 0) &&
        Number.isFinite(row.score)
    )
  )
  assert.equal(
    answer.result.mssim,
    ssim(...images, { downsample: false }).mssim
  )
  assert.equal(answer.report.input.sha256.length, 2)
  assert.equal(
    answer.report.build.hashes['ssim/index.mjs'],
    JSON.parse(await readFile('docs/bundle-size.json', 'utf8')).bundleSha256
  )
  console.log(
    `Built demo worker passed: Einstein ${images[0].width}x${images[0].height}, two SSIM.js algorithms beside three rows from other SSIM libraries, 27 samples each; mean ${answer.result.mssim}`
  )
} finally {
  await worker?.terminate()
  await rm(directory, { recursive: true, force: true })
}
