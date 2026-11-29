# SSIM.js

Compare the structure of two images in JavaScript. Runs in Node.js and browsers,
with TypeScript declarations and no runtime dependencies.

This branch prepares **4.0.0**: Node.js 22.14+ and evergreen browsers, using ES2022.
The published npm package remains 3.5.0 until a release is made.

```sh
npm install ssim.js
```

SSIM measures local luminance, contrast, and structure. A score of `1` means maximum
similarity under the selected settings; lower scores indicate less similarity.
Scores can be negative. SSIM is not a percentage, a probability, or a universal
pass/fail threshold. Choose thresholds using examples from your application.

## Quick start

Pass two **decoded RGBA images**, each with `width`, `height`, and `data` containing
four channel values per pixel in row-major order (`Uint8ClampedArray`, `Uint8Array`,
or a Node `Buffer`). File paths, URLs, and encoded
PNG/JPEG buffers must be decoded first. Images must have matching positive integer dimensions and exactly
`width * height * 4` bytes.

```js
const { ssim } = require('ssim.js')

const data = new Uint8ClampedArray(16 * 16 * 4).fill(255)
const image = { width: 16, height: 16, data }
const { mssim, ssim_map, performance } = ssim(image, image)
console.log(mssim) // 1
console.log(ssim_map.width, ssim_map.height)
console.log(performance) // computation time in milliseconds
```

Named imports also work in Node ESM and bundlers:

```js
import { ssim } from 'ssim.js'
```

Native ESM uses `dist/index.mjs`; CommonJS uses `dist/index.js`. Both preserve the
named function and default export. A plain script build at `dist/ssim.web.js`
exposes `ssim.ssim` and `ssim.default`. AMD and UMD module loading are retired;
use ESM imports or the script global. Pin the package version on a CDN.

Support targets are maintained Node LTS releases from 22.14 onward and the current
and previous stable Chrome, Edge, Firefox, and Safari releases. No ES5 output,
legacy-browser polyfills, or Babel compatibility transforms are shipped.
See the [migration guide](docs/Migration.md).

See [Node and browser examples](docs/Node-and-Browsers.md) for complete loaders.

## API and options

```js
const result = ssim(image1, image2, { ssim: 'weber', downsample: 'original' })
```

The call is synchronous. `result.mssim` is the mean score, `result.ssim_map` contains
the local scores, and `result.performance` measures computation time in milliseconds.
The map dimensions depend on the algorithm, window size, and downsampling.

| Option            | Default      | Purpose                                                          |
| ----------------- | ------------ | ---------------------------------------------------------------- |
| `ssim`            | `'weber'`    | `'weber'`, `'bezkrovny'`, `'fast'`, or `'original'`              |
| `windowSize`      | `11`         | Local comparison window size                                     |
| `k1`              | `0.01`       | First stability constant                                         |
| `k2`              | `0.03`       | Second stability constant                                        |
| `bitDepth`        | `8`          | Dynamic range used in stability constants                        |
| `downsample`      | `'original'` | Original prefilter/downsampling, `false`, or legacy `'fast'`     |
| `maxSize`         | `256`        | Scale parameter for original downsampling, not a strict size cap |
| `rgb2grayVersion` | `'integer'`  | Integer or `'original'` grayscale conversion                     |

`'fast'` downsampling is retained for compatibility but does not resize decoded
pixels. Resize explicitly before comparison, or use `'original'`. Alpha is ignored
by grayscale conversion; composite transparent images onto the same background
before comparison if their rendered appearance matters. The sliding-window implementations (`weber`, `fast`, `original`) require the
effective width and height to be at least `windowSize`; otherwise comparison throws
a `RangeError`. Bezkrovny retains partial-window support, including 1x1 images.

Read [Usage](docs/Usage.md) for algorithm choices and reproducibility details,
and [performance notes](docs/Performance.md) for timings and the large-window
Weber precision correction.
The [wiki](https://github.com/obartra/ssim/wiki) provides the same usage and loading
guides. Repository docs are reviewed with code changes.

## Development

Use Node.js 22.14+ and npm:

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

esbuild bundles ESM and the browser script; TypeScript emits the CommonJS files
and declarations. TypeScript tests run directly in Node with its native type stripping,
`node:test`, and `node:assert`; Jest and ts-jest are not dependencies.
The package check installs a tarball and compares its numerical outputs against `ssim.js@3.5.0`. Playwright checks both browser builds in Chromium,
Firefox, and WebKit. See [Contributing](CONTRIBUTING.md) and the
[completion report](docs/Completion.md) and [release notes](docs/Release.md).
WASM and a native Go executable were evaluated and excluded after complete-call
measurements failed to justify them; see [performance results](docs/Performance.md).

## Credits and validation

Based on Wang et al. (2004), _Image Quality Assessment: From Error Visibility to
Structural Similarity_ ([paper](assets/ssim.pdf),
[reference code](https://ece.uwaterloo.ca/~z70wang/research/iwssim/)).
The default Weber implementation was developed by Dan Weber in 2020 at
[notatypical.agency](https://notatypical.agency/).

The implementations make different speed/accuracy tradeoffs. Historical validation
against reference scripts does not imply every algorithm produces identical values.
See [Results Validation](https://github.com/obartra/ssim/wiki/Results-Validation).
Licensed under [MIT](LICENSE); retain third-party notices in [LICENSES](LICENSES).
External contributions use the [existing individual CLA](CLA.md). See
[Contributing](CONTRIBUTING.md) and [automated contributor setup](docs/Contributors.md).
