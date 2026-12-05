import { createRequire } from 'node:module'
import { ssim } from '../../dist/index.mjs'
import { ssim as initialSsim } from 'ssim-v5-initial'
import { ssimGrey } from 'ssim-grey'
import { compare as fourbit } from '@4bitlabs/ssim'
import blazeGaussian from '@blazediff/ssim'
import blazeBox from '@blazediff/ssim/hitchhikers-ssim'
import pixelmatch from 'pixelmatch'
import blazePixels from '@blazediff/core/pixelmatch'
const require = createRequire(import.meta.url)
const legacy = require('ssim-legacy').ssim
const imageSsim = require('image-ssim').compare
let native, nativeError
try {
  native = await import('@blazediff/ssim-native')
  if (!native.hasNativeBinding()) throw new Error('No native binding')
} catch (error) {
  nativeError = String(error)
}
// Observe a changing map position on every call so returned maps are part of
// the benchmark's observable work, even when the primary result is the mean.
export const consumption = { seed: 123456789, mapSink: 0 }
function mapped(score, data) {
  consumption.seed = (Math.imul(consumption.seed, 1664525) + 1013904223) >>> 0
  consumption.mapSink += data[consumption.seed % data.length]
  return score
}
function current(a, b, options) {
  const compare = ['fast', 'original', 'bezkrovny'].includes(options.ssim)
    ? initialSsim
    : ssim
  const result = compare(a, b, { ...options, map: true })
  return mapped(result.mssim, result.ssim_map.data)
}
function previous(a, b) {
  const result = legacy(a, b)
  return mapped(result.mssim, result.ssim_map.data)
}
const ssimAdapter = (id, label, comparison, prepare) => ({
  id,
  label,
  metric: 'SSIM',
  ...comparison,
  prepare,
})
function grayscale(image) {
  const data = new Uint8Array(image.width * image.height),
    rgba = image.data
  for (let p = 0, i = 0; p < data.length; p++, i += 4)
    data[p] = (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2] + 128) >> 8
  return data
}
export const adapters = [
  ssimAdapter(
    'ssim-default',
    'SSIM.js · default author Gaussian score',
    {
      group: 'automatic',
      sampling:
        'author-reference Gaussian, MATLAB luminance and aligned scale selection',
      output: 'score only',
    },
    (a, b) => () => ssim(a, b).mssim
  ),
  ssimAdapter(
    'ssim-author',
    'SSIM.js · author Gaussian',
    {
      group: 'automatic',
      sampling:
        'author-reference Gaussian, MATLAB luminance and aligned scale selection',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'gaussian' })
  ),
  ssimAdapter(
    'ssim-weber',
    'SSIM.js · Weber (3.x-compatible)',
    {
      group: 'automatic',
      sampling: 'dense box, automatic downsampling',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'weber' })
  ),
  ssimAdapter(
    'ssim-dense',
    'SSIM.js · full resolution',
    {
      group: 'dense',
      sampling: 'dense box, stride 1, no downsampling',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'weber', downsample: false })
  ),
  ssimAdapter(
    'ssim-blocks',
    'SSIM.js 5.0.0 historical · Bezkrovny',
    {
      group: 'blocks',
      sampling: 'non-overlapping 11x11 boxes + partial edges, no downsampling',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'bezkrovny', downsample: false })
  ),
  ssimAdapter(
    'ssim-gaussian',
    'SSIM.js 5.0.0 historical · Gaussian fast',
    {
      group: 'automatic',
      sampling: 'dense Gaussian, automatic downsampling, sigma 1.5',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'fast' })
  ),
  ssimAdapter(
    'ssim-reference',
    'SSIM.js 5.0.0 historical · Gaussian original',
    {
      group: 'automatic',
      sampling: 'direct 2D Gaussian, automatic downsampling, sigma 1.5',
      output: 'mean + numeric map',
    },
    (a, b) => () => current(a, b, { ssim: 'original' })
  ),
  ssimAdapter(
    'ssim-grey',
    'ssim-grey · RGBA adapter',
    {
      group: 'dense',
      sampling:
        'dense boxes, stride 1, no downsampling, unquantized moments; scalar RGBA-to-gray adapter included',
      output: 'score only',
    },
    (a, b) => () => ssimGrey(grayscale(a), grayscale(b), a.width, a.height)
  ),
  ssimAdapter(
    'ssim-legacy',
    'ssim.js 3.5.0 · default',
    {
      group: 'automatic',
      sampling: 'dense box, automatic downsampling',
      output: 'mean + numeric map',
    },
    (a, b) => () => previous(a, b)
  ),
  ssimAdapter(
    'blaze-gaussian',
    '@blazediff/ssim · Gaussian',
    {
      group: 'automatic',
      sampling: 'dense Gaussian, automatic downsampling',
      output: 'score only',
    },
    (a, b) => () => blazeGaussian(a, b).score
  ),
  ssimAdapter(
    'blaze-dense',
    '@blazediff/ssim · dense boxes',
    {
      group: 'dense',
      sampling: 'dense box, stride 1, mean pooling, no downsampling',
      output: 'score only',
    },
    (a, b) => () =>
      blazeBox(a, b, { hitchhikers: { windowStride: 1, covPooling: false } })
        .score
  ),
  ssimAdapter(
    'blaze-sparse',
    '@blazediff/ssim · Hitchhiker default',
    {
      group: 'blocks',
      sampling: 'non-overlapping boxes, CoV pooling, no downsampling',
      output: 'score only',
    },
    (a, b) => () => blazeBox(a, b).score
  ),
  ssimAdapter(
    'native-gaussian',
    '@blazediff/ssim-native · Gaussian',
    {
      group: 'native',
      sampling: 'dense Gaussian, automatic downsampling',
      output: 'score only',
      unavailable: nativeError,
    },
    (a, b) => () => native.ssim(a.data, b.data, a.width, a.height).score
  ),
  ssimAdapter(
    'native-dense',
    '@blazediff/ssim-native · dense boxes',
    {
      group: 'native',
      sampling: 'dense box, stride 1, mean pooling, no downsampling',
      output: 'mean + Float32 map',
      unavailable: nativeError,
    },
    (a, b) => () => {
      const result = native.hitchhikersSsim(a.data, b.data, a.width, a.height, {
        returnMap: true,
        hitchhikers: { windowStride: 1, covPooling: false },
      })
      return mapped(result.score, result.map)
    }
  ),
  ssimAdapter(
    'fourbit',
    '@4bitlabs/ssim',
    {
      group: 'blocks',
      sampling:
        'non-overlapping 11x11 boxes + partial edges, f32, Rec.709/alpha',
      output: 'mean + contrast score',
    },
    (a, b) => () => fourbit(a, b, { windowSize: 11 }).ssim
  ),
  ssimAdapter(
    'image-ssim',
    'image-ssim',
    {
      group: 'blocks',
      sampling:
        'non-overlapping 11x11 boxes + partial edges, f32, Rec.709/alpha',
      output: 'mean + contrast score',
    },
    (a, b) => {
      const x = { ...a, channels: 4 },
        y = { ...b, channels: 4 }
      return () => imageSsim(x, y, 11).ssim
    }
  ),
  {
    id: 'pixelmatch',
    label: 'pixelmatch · OKLab',
    metric: 'pixel count',
    group: 'pixels',
    sampling: 'every pixel, threshold .1, anti-alias filtering',
    output: 'count only',
    prepare: (a, b) => () =>
      pixelmatch(a.data, b.data, null, a.width, a.height),
  },
  {
    id: 'blaze-pixels',
    label: '@blazediff/core · pixelmatch adapter',
    metric: 'pixel count',
    group: 'pixels',
    sampling: 'every pixel, threshold .1, anti-alias filtering, OKLab',
    output: 'count only',
    prepare: (a, b) => () =>
      blazePixels(a.data, b.data, null, a.width, a.height),
  },
]
