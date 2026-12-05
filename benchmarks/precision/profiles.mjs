import { ssim, getOptions } from '../../dist/index.mjs'
import { referenceSsim } from '../../dist/referenceSsim.js'
import { preparePixels } from '../../dist/pixels.js'
import { prepare } from './prepare.mjs'
import { kernel11, kernel9 } from './generated/kernels.mjs'
export const options = getOptions()
export function weights(size = 11) {
  const half = size >> 1,
    w = Array.from(
      { length: size },
      (_, i) =>
        Math.exp(-((Math.abs(i - half) / 1.5) ** 2) / 2) /
        (1.5 * 2.5066282746310007)
    ),
    sum = w.reduce((a, b) => a + b, 0)
  return w.map((x) => x / sum)
}
const w11 = weights(),
  w9 = weights(9)
function finish(map) {
  return {
    mssim: map.mssim ?? map.data.reduce((a, b) => a + b, 0) / map.data.length,
    ssim_map: map,
  }
}
export function jsProfiles() {
  return [
    {
      id: 'baseline',
      contract: 'fresh numeric map',
      make: () => (a, b) => ssim(a, b),
    },
    {
      id: 'fused-prepare',
      contract: 'fresh numeric map',
      make: () => (a, b) =>
        finish(referenceSsim(prepare(a), prepare(b), options)),
    },
    {
      id: 'unrolled11',
      contract: 'fresh numeric map',
      make: () => (a, b) => {
        return finish(
          kernel11(preparePixels(a, options), preparePixels(b, options), w11)
        )
      },
    },
    ...[
      ['combined', {}],
      ['workspace', { reuse: true }],
      ['score-only', { reuse: true, scoreOnly: true }],
      ['typed-map', { reuse: true, typedMap: true }],
      ['mixed-rows', { reuse: true, float32: true }],
      ['mixed-inputs', { reuse: true, input32: true }],
      ['mixed-both', { reuse: true, input32: true, float32: true }],
      ['truncated9', { reuse: true, approx: true }],
    ].map(([id, config]) => ({
      id,
      contract: config.scoreOnly
        ? 'score only'
        : config.typedMap
          ? 'fresh Float64 map'
          : 'fresh numeric map',
      make: () => {
        const workspace = {}
        let pa, pb
        return (a, b) => {
          pa = prepare(a, {
            float32: config.input32,
            target: config.reuse ? pa?.data : undefined,
          })
          pb = prepare(b, {
            float32: config.input32,
            target: config.reuse ? pb?.data : undefined,
          })
          return finish(
            (config.approx ? kernel9 : kernel11)(
              pa,
              pb,
              config.approx ? w9 : w11,
              {
                workspace: config.reuse ? workspace : undefined,
                float32: config.float32,
                scoreOnly: config.scoreOnly,
                typedMap: config.typedMap,
              }
            )
          )
        }
      },
    })),
  ]
}
export function preparedPair(a, b) {
  return { a: preparePixels(a, options), b: preparePixels(b, options) }
}
