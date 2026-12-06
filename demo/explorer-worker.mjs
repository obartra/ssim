/** Distortion explorer: alter one image five ways so that every version has the same pixel
 * error (MSE), then score each with SSIM. The distortions are plain arithmetic, so every
 * browser produces the same pixels and the same scores. */
import { ssim } from './ssim/index.mjs'
import { colorize } from './ramp.mjs'
import {
  kinds,
  luminance,
  prepare,
  distort,
  solve,
  error,
  rgba,
} from './distortions.mjs'

let image, referenceRgba, palette
let targets = [],
  warming

function level(target) {
  const tiles = [],
    transfer = []
  for (const name of Object.keys(kinds)) {
    const strength = target ? solve(image, name, target) : 0,
      planes = distort(image, name, strength),
      altered = rgba(image, planes)
    const { mssim, ssim_map } = ssim(referenceRgba, altered, { map: true }),
      map = colorize(ssim_map.data, palette)
    tiles.push({
      name,
      score: mssim,
      error: error(image, planes),
      amount: strength
        ? kinds[name].amount(strength, image)
        : { text: 'no change' },
      image: altered.data,
      map,
      mapWidth: ssim_map.width,
      mapHeight: ssim_map.height,
    })
    transfer.push(altered.data.buffer, map.buffer)
  }
  return [
    { type: 'level', target, width: image.width, height: image.height, tiles },
    transfer,
  ]
}

/** Between requests, solve the remaining slider positions one at a time, so dragging
 * later meets answers that are already worked out. */
function warm() {
  warming = undefined
  for (const target of targets)
    for (const name of Object.keys(kinds))
      if (!image.solved.has(name + ':' + target)) {
        solve(image, name, target)
        warming = setTimeout(warm)
        return
      }
}

self.onmessage = ({ data }) => {
  try {
    if (data.type === 'init') {
      const { width, height } = data.image
      palette = data.palette
      // One luminance plane everywhere, so a zero-strength tile scores exactly 1.
      image = prepare({ width, height, planes: [luminance(data.image)] })
      referenceRgba = rgba(image, image.planes)
      targets = data.targets
      self.postMessage({ type: 'ready' })
    } else if (data.type === 'level') {
      self.postMessage(...level(data.target))
      warming ??= setTimeout(warm)
    }
  } catch (problem) {
    self.postMessage({ type: 'error', message: problem.message })
  }
}
