# SSIM.js

**Fast structural image similarity for Node.js and browsers.**

Get a similarity score and a map of local differences from two decoded images.
Use it for visual regression testing, compression checks, and comparing image-processing results.

- **Score + local map** in one synchronous call.
- **Node, browsers, and TypeScript** with the same RGBA input shape.
- **Zero runtime dependencies**, native binaries, or WASM initialization.
- **Author-reference Gaussian profile** verified against 1,167 published LIVE/IVC scores (4.x candidate).
- **Five profiles**, including four legacy modes for compatible dense maps and coarse windows.

[Quick start](#quick-start) · [Try 4.x](#try-the-candidate-locally) · [Compare files](#compare-two-image-files) · [Browsers](#use-in-a-browser) · [Algorithms](#choose-an-algorithm) · [Performance](#performance) · [Choose a library](#which-library-fits-your-task) · [API](#api)

> This README describes the **unreleased 4.x candidate** (Node 22.14+ and evergreen browsers).
> `npm install ssim.js` currently installs stable **3.5.0**. The examples below use the shared API;
> candidate performance numbers apply to the local rewrite. See [Migration](docs/Migration.md).

## Quick start

```sh
npm install ssim.js
```

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}

const { mssim, ssim_map } = ssim(image, image)
console.log(mssim) // 1
console.log(ssim_map.width, ssim_map.height) // 6 6 with the default 11-pixel window
```

CommonJS: `const { ssim } = require('ssim.js')`.

**Inputs are decoded RGBA pixels**, with matching positive integer dimensions and
exactly `width * height * 4` bytes. `Uint8ClampedArray`, `Uint8Array`, and Node `Buffer`
are accepted. Decode PNG/JPEG files or URLs before calling `ssim`.

## Try the candidate locally

To try the new `gaussian` profile and the measured rewrite, build a package from
this candidate checkout:

```sh
npm ci
npm pack
```

`npm pack` builds the candidate and creates `ssim.js-4.0.0-next.0.tgz`. In a separate
consumer project, install that file, replacing the example path with its full path:

```sh
npm install /path/to/ssim.js-4.0.0-next.0.tgz
```

The imports below stay the same. This installs the local candidate without
publishing it or replacing the registry's stable version. Review [Migration](docs/Migration.md)
before using it with existing thresholds or older Node/browser targets.

## Compare two image files

Install an image decoder separately:

```sh
npm install ssim.js sharp
```

Save this as `compare.mjs`:

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function readPixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const files = process.argv.slice(2)
if (files.length !== 2)
  throw new Error('Usage: node compare.mjs before.png after.png')

const [before, after] = await Promise.all(files.map(readPixels))
console.log(ssim(before, after).mssim)
```

```sh
node compare.mjs before.png after.png
```

Images must have matching dimensions. SSIM.js converts RGB to grayscale and ignores
alpha. To compare rendered transparency, composite both images onto the same
background; with Sharp, add `.flatten({ background: '#ffffff' })` before `.ensureAlpha()`.

## Use in a browser

With a bundler, import `ssim` and pass Canvas `ImageData` directly:

```js
import { ssim } from 'ssim.js'

// Two same-sized canvases containing the images to compare:
const before = document.querySelector('#before')
const after = document.querySelector('#after')
const a = before
  .getContext('2d')
  .getImageData(0, 0, before.width, before.height)
const b = after.getContext('2d').getImageData(0, 0, after.width, after.height)
console.log(ssim(a, b).mssim)
```

[Complete browser image-loading examples](docs/Node-and-Browsers.md#browsers)
cover files/URLs, CORS, and canvas setup. Without a bundler, serve the **candidate's**
`dist/index.mjs` as a browser module, or `dist/ssim.web.js` and call `ssim.ssim(a, b)`.
These candidate formats are not available from stable 3.5.0; the guide shows local URLs.
Comparison is synchronous; use a worker for large images when UI responsiveness matters.

## Understand the result

| Field         | Meaning                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mssim`       | Mean structural similarity. `1` is maximum similarity under the selected settings; lower scores indicate less similarity. Negative scores are possible. |
| `ssim_map`    | `{ width, height, data }`, with local scores in a row-major number array. Its dimensions depend on the algorithm, window, and downsampling.             |
| `performance` | Time spent preparing and comparing the decoded images, in milliseconds.                                                                                 |

SSIM is **not a percentage or a universal pass/fail threshold**. Choose thresholds
using representative changes from your application. A high mean can hide a small
local change; inspect the map or use a pixel-diff tool when individual changes matter.

## Choose an algorithm

| Profile                        | Choose it for                                                                             | Map                     |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------- |
| **`gaussian`** (4.x candidate) | Reproducing the original authors' published Gaussian SSIM results.                        | Dense Gaussian windows. |
| **`weber`** (default)          | Keeping the existing default configuration and getting fast dense box-window comparisons. | Dense uniform windows.  |
| `bezkrovny`                    | Coarse comparisons, partial edge blocks, or inputs smaller than an 11-pixel window.       | Non-overlapping blocks. |
| `fast`                         | Reproducing the historical optimized Gaussian pipeline.                                   | Dense Gaussian windows. |
| `original`                     | Reproducing the historical direct MATLAB-port pipeline.                                   | Dense Gaussian windows. |

`gaussian` and the two legacy Gaussian profiles differ in preprocessing. Uniform
and Gaussian windows also give different scores. When changing profiles, recalibrate
application thresholds rather than expecting the old scores. The names `fast` and
`original` describe history; the author-reference profile is `gaussian`.
See [algorithm equivalence and numerical differences](docs/Algorithms.md).

## Match the original SSIM authors

In the **4.x candidate**, use `ssim(a, b, { ssim: 'gaussian' })` for the author-reference Gaussian profile.
It combines separable filtering with MATLAB-compatible luminance and scale
alignment. The legacy `original` mode retains the historical port's behavior;
`ssim(a,b)` remains Weber for compatibility. See the
[reference-fidelity study](docs/Reference-fidelity.md) for published LIVE/IVC scores,
independent mathematical checks, human-rating correlations, and scoped speed claims.

<!-- REFERENCE_SUMMARY:START -->

The author Gaussian profile matches all **1,167 published LIVE/IVC scores** with
maximum mean-score error **7.25e-14**, and reproduces the authors' human-rating
rank correlations. It was **1.39–4.32× faster** than the tested BlazeDiff JavaScript
Gaussian path on **7/7 benchmark fixtures**. See the study for configurations and limits.

<!-- REFERENCE_SUMMARY:END -->

## Performance

<!-- COMPARISON:START -->

Full-resolution, dense 11×11 box windows (stride 1, mean pooling):

| Implementation | 256×256 dense changes | 1024×768 local edit | 1920×1080 local edit |
| --- | ---: | ---: | ---: |
| SSIM.js candidate · numeric map | 1.28 ms | 15.56 ms | 41.56 ms |
| BlazeDiff JS · score only | 2.77 ms | 38.48 ms | 99.45 ms |
| BlazeDiff native Rust · Float32 map | 0.99 ms | 13.96 ms | 57.47 ms |

![Dense SSIM timings for SSIM.js, BlazeDiff JS and native Rust](docs/assets/comparison.svg)

The candidate had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (54–63% less time on those wins).
Native Rust was faster than the candidate on **5/7 dense comparisons**.
These paths differ in numerical details and returned output; this measures throughput, not equal scores or perceptual quality.

With matching defaults and mean scores within 1e-12, the candidate was **10.7–19.8× faster than ssim.js 3.5.0** across these 7 fixtures.
Decoded RGBA on one shared linux/x64 host with Node v24.22.3; imports and decoding are excluded.

<!-- COMPARISON:END -->

[Reproduce the comparison and inspect all results](docs/Comparison.md), including
native Rust, sparse-window SSIM, and pixel-count tools. The benchmark records exact
versions, settings, input hashes, hardware, raw samples, and differences in output.

The Weber kernel uses **O(effective image width)** temporary moment storage. With
downsampling disabled, 1024×768 uses **40 KiB**, down from 31.5 MB in the previous local implementation;
output maps, grayscale data, and other allocations are additional costs.
See [Performance and numerical precision](docs/Performance.md).

[All-mode optimization study](docs/All-mode-optimization.md) includes paired timings
for all four legacy algorithms and both legacy grayscale conversions, independent scikit-image
references, browser scalar/SIMD Canvas comparisons, numerical bounds, and memory
tradeoffs. `fast` remains quicker than `original` on those matched workloads.

## Which library fits your task?

| Need                                                                   | Consider                                                                                                                             | What you get                                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Structural similarity **and a numeric local map** in Node and browsers | **SSIM.js**                                                                                                                          | One synchronous API, dense or coarse maps, five candidate profiles, no runtime dependencies. |
| Gaussian SSIM, MS-SSIM, or Hitchhiker's pooling                        | [BlazeDiff SSIM](https://github.com/teimurjan/blazediff/tree/main/packages/ssim)                                                     | Additional structural metrics and sampling/pooling choices.                                  |
| Sparse-window SSIM scores or a cached reference for many comparisons   | [@4bitlabs/ssim](https://github.com/32bitkid/4bitlabs.ssim)                                                                          | Block-based scores and `compareWith` reference reuse.                                        |
| Changed-pixel counts, anti-alias filtering, or a rendered diff         | [pixelmatch](https://github.com/mapbox/pixelmatch), [BlazeDiff core](https://github.com/teimurjan/blazediff/tree/main/packages/core) | Per-pixel color comparison; a different result from SSIM.                                    |
| Native metrics and acceleration in Node                                | [BlazeDiff native](https://github.com/teimurjan/blazediff)                                                                           | Rust metrics and optional Float32 maps; wins some measured workloads.                        |

Scores from different SSIM variants are not interchangeable. Window stride,
grayscale conversion, downsampling, variance, and pooling can all change the result.
The [comparison report](docs/Comparison.md) lists those differences alongside timings.

## API

```js
const result = ssim(before, after, {
  ssim: 'weber', // default algorithm
  windowSize: 11,
  downsample: false, // keep full input resolution
})
```

By default, original prefilter/downsampling is enabled with `maxSize: 256`. This
parameter controls scale on the shorter side; it is not a strict size cap.
Disable it when every full-resolution window matters.

Sliding-window algorithms require both dimensions **after downsampling** to fit
their window. Lower `windowSize` for small images or use a suitable partial-window
algorithm. The `fast` algorithm rounds even window sizes up to the next odd size.
Other profiles keep the requested size; Bezkrovny includes partial blocks.

[All options, validation errors, and reproducibility details](docs/Usage.md).
[Migration from 3.5.0](docs/Migration.md) explains retired AMD/ES5 support, imports,
stricter validation, and the independently checked large-window overflow correction.

For screenshot assertions, [jest-image-snapshot supports SSIM.js](https://github.com/americanexpress/jest-image-snapshot#recommendations-when-using-ssim-comparison).

## Validation and contributing

The candidate has native Node numerical tests, installed-package checks, browser
engine/vendor checks, and independent mathematical regressions. Scientific reference
values are retained. See [Validation](docs/Validation.md) and [Contributing](CONTRIBUTING.md)
for evidence, supported research commands, and how to run the checks.
External contributions use the [existing individual CLA](CLA.md).

## Credits and license

Based on Wang et al. (2004), _Image Quality Assessment: From Error Visibility to
Structural Similarity_ ([paper](assets/ssim.pdf),
[reference code](https://ece.uwaterloo.ca/~z70wang/research/iwssim/)).
Dan Weber developed the original default implementation in 2020 at
[notatypical.agency](https://notatypical.agency/). Bezkrovny and other third-party
attributions are preserved in [LICENSES](LICENSES).

[MIT](LICENSE). [Historical scientific validation](https://github.com/obartra/ssim/wiki/Results-Validation).
