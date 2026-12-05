import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ssim } from '../../dist/index.mjs'
import { ssim as initialSsim } from 'ssim-v5-initial'
import { worstRegion, colorErrors } from './regions.mjs'
const ownRequire = createRequire(import.meta.url)
const competitors = createRequire(
  new URL('../competitors/package.json', import.meta.url)
)
const pixelmatch = (
  await import('../competitors/node_modules/pixelmatch/index.js')
).default
const blaze = competitors('@blazediff/ssim')
const native = competitors('@blazediff/ssim-native')
const fourbit =
  await import('../competitors/node_modules/@4bitlabs/ssim/dist/index.js')
const resemble = ownRequire('resemblejs/compareImages')
const looksSame = ownRequire('looks-same')
const { ODiffServer } = ownRequire('odiff-bin')
assert(
  native.hasNativeBinding(),
  'The study requires the actual native binding'
)
export const descriptions = {
  'ssim-auto': '1 − default author-reference Gaussian mean, automatic scaling',
  'ssim-full': '1 − author-reference mean with downsample:false',
  'ssim-region16':
    '1 − minimum sliding 16×16 mean of the full-resolution SSIM map',
  'ssim-region32':
    '1 − minimum sliding 32×32 mean of the full-resolution SSIM map',
  'ssim-min': '1 − minimum single local full-resolution SSIM value',
  weber: '1 − Weber mean, default scaling',
  bezkrovny: '1 − non-overlapping block SSIM mean, default scaling',
  'blaze-js': '1 − BlazeDiff Gaussian score, public defaults',
  'blaze-rust': '1 − native BlazeDiff Gaussian score, public defaults',
  '4bitlabs': '1 − 4bitlabs block SSIM, windowSize:11',
  pixelmatch: 'Changed-pixel fraction, threshold:.1, anti-alias exclusion',
  'rgb-rmse': 'Root mean square normalized RGB error, ignoring alpha',
  'rgb-region16': 'Largest sliding 16×16 normalized RGB RMS error',
  resemble:
    'rawMisMatchPercentage / 100, antialiasing ignored, no early threshold',
  'looks-same':
    'Boolean difference, default tolerance/AA/caret policy, stopOnFirstFail:false',
  odiff:
    'Changed-pixel fraction, persistent encoded-PNG server, threshold:.1, antialiasing:true',
}
export function metricGroups() {
  const server = new ODiffServer()
  const directory = mkdtempSync(join(tmpdir(), 'ssim-odiff-'))
  const groups = [
    {
      id: 'ssim-auto',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({ 'ssim-auto': 1 - ssim(a, b).mssim }),
    },
    {
      id: 'ssim-map-regions',
      domain: 'decoded RGBA; full map and all diagnostics',
      run: ({ a, b }) => {
        const r = ssim(a, b, { downsample: false, map: true })
        const region16 = worstRegion(r.ssim_map, 16),
          region32 = worstRegion(r.ssim_map, 32)
        let minimum = Infinity
        for (const value of r.ssim_map.data) minimum = Math.min(minimum, value)
        return {
          'ssim-full': 1 - r.mssim,
          'ssim-region16': 1 - region16.mean,
          'ssim-region32': 1 - region32.mean,
          'ssim-min': 1 - minimum,
          regions: { region16, region32 },
        }
      },
    },
    {
      id: 'weber',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({ weber: 1 - ssim(a, b, { ssim: 'weber' }).mssim }),
    },
    {
      id: 'bezkrovny',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({
        bezkrovny: 1 - initialSsim(a, b, { ssim: 'bezkrovny' }).mssim,
      }),
    },
    {
      id: 'blaze-js',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({ 'blaze-js': 1 - blaze.default(a, b).score }),
    },
    {
      id: 'blaze-rust',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({
        'blaze-rust': 1 - native.ssim(a.data, b.data, a.width, a.height).score,
      }),
    },
    {
      id: '4bitlabs',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({
        '4bitlabs': 1 - fourbit.compare(a, b, { windowSize: 11 }).ssim,
      }),
    },
    {
      id: 'pixelmatch',
      domain: 'decoded RGBA',
      run: ({ a, b }) => ({
        pixelmatch:
          pixelmatch(a.data, b.data, null, a.width, a.height, {
            threshold: 0.1,
            includeAA: false,
          }) /
          (a.width * a.height),
      }),
    },
    {
      id: 'rgb-errors',
      domain: 'decoded RGBA; global and regional diagnostics',
      run: ({ a, b }) => colorErrors(a, b),
    },
    {
      id: 'resemble',
      domain: 'encoded PNG; decode and compare',
      run: async ({ encodedA, encodedB }) => {
        const r = await resemble(encodedA, encodedB, {
          ignore: 'antialiasing',
          scaleToSameSize: false,
          output: { outputDiff: false, largeImageThreshold: 0 },
        })
        assert(r.isSameDimensions)
        return { resemble: r.rawMisMatchPercentage / 100 }
      },
    },
    {
      id: 'looks-same',
      domain: 'encoded PNG; decode and compare',
      run: async ({ encodedA, encodedB }) => ({
        'looks-same': (
          await looksSame(encodedA, encodedB, { stopOnFirstFail: false })
        ).equal
          ? 0
          : 1,
      }),
    },
    {
      id: 'odiff',
      domain:
        'encoded PNG; IPC, decode, compare and diff PNG output; server startup excluded after first pair',
      run: async ({ a, encodedA, encodedB }) => {
        const r = await server.compareBuffers(
          encodedA,
          'png',
          encodedB,
          'png',
          join(directory, 'diff.png'),
          { threshold: 0.1, antialiasing: true, timeout: 30000 }
        )
        assert(
          r.match || r.reason === 'pixel-diff',
          'Unexpected ODiff result: ' + JSON.stringify(r)
        )
        return { odiff: r.match ? 0 : r.diffCount / (a.width * a.height) }
      },
    },
  ]
  return {
    groups,
    stop: () => {
      server.stop()
      rmSync(directory, { recursive: true, force: true })
    },
  }
}
