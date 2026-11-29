# SSIM.js

**The original SSIM authors’ results. Fast JavaScript.**

Compare two images with one call. Get a structural similarity score and, when requested, a map of
local differences, in Node.js or the browser.

- **Reference faithful by default:** Gaussian SSIM with MATLAB-compatible luminance and scale alignment.
- **Zero runtime dependencies.** No native binary or WASM startup.
- **Float64 calculations**, TypeScript declarations, ESM and CommonJS.

<!-- BUNDLE_SIZE:START -->

**4.91 KiB gzip** / 11.70 KiB minified for the complete core ESM, with **zero runtime dependencies**.
[Reproduce the measurement](docs/bundle-size.json).

<!-- BUNDLE_SIZE:END -->

[Quick start](#quick-start) · [Image files](#compare-image-files) · [Browser loading](#load-images-in-a-browser) · [Applications](#applications) · [Interactive demo](demo/README.md) · [Performance](#performance) · [API](docs/Usage.md)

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

const { mssim } = ssim(image, image)
console.log(mssim) // 1
```

CommonJS: `const { ssim } = require('ssim.js')`. Requires Node 22.14+ or an evergreen browser.
Pass matching decoded RGBA objects: `{ width, height, data }`, with exactly
`width * height * 4` bytes in a `Uint8Array`, `Uint8ClampedArray` or Node `Buffer`.
Browser `ImageData` works directly. Alpha is ignored; composite onto the same
background first when rendered transparency matters.

## Compare image files

Install an image decoder separately: `npm install sharp`. The library itself has no dependencies.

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

Save as `compare.mjs` and run `node compare.mjs before.png after.png`.
The loader normalizes orientation and preserves dimensions; it does not align or resize images.

## Load images in a browser

```js
import { compareImages, loadImage } from 'ssim.js/browser'
import { ssim } from 'ssim.js'

// URLs, File/Blob objects and HTMLImageElements are accepted.
const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)

// Decode once when comparing repeatedly or measuring performance.
const [before, after] = await Promise.all([
  loadImage('/before.png'),
  loadImage('/after.png'),
])
console.log(ssim(before, after).mssim)
```

The optional browser entry has no dependencies and keeps DOM/image-loading code
out of the core entry. Decoding is asynchronous and excluded from the result’s
comparison time. Cross-origin images need CORS; image dimensions must match.
For large comparisons, use a [worker](docs/Node-and-Browsers.md#browser-worker).
Without a bundler, serve `dist/browser.mjs` or `dist/index.mjs` directly.

## Understand the result

| Field         | Meaning                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `mssim`       | Mean SSIM. Higher means more similar under the chosen settings; negative scores are possible.                                      |
| `ssim_map`    | `{ width, height, data }`, with local scores in row-major order; present only with `map: true`.                                    |
| `performance` | Comparison milliseconds, including preparation and excluding decoding. Use `performance.now()` around warmed calls for benchmarks. |

SSIM is not a percentage, exact-pixel equality check, or universal pass/fail threshold.
A high mean can hide a small edit. Inspect the map or use a pixel-diff tool when
individual pixels matter. `mssim` means mean SSIM, not the separate MS-SSIM algorithm.

To inspect local differences, request a map explicitly:

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
console.log(mssim, ssim_map.width, ssim_map.height)
```

The default returns the score without allocating a full local map. It still
computes every required window with the same Gaussian weights and precision.

## Applications

| Task                                    | How SSIM helps                                                                                               | What else matters                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Compression and image-processing checks | Measure structural change against the original; select the smallest encoded file meeting your quality target | Calibrate targets for your content; a score is not a human acceptance guarantee |
| Screenshot diagnostics                  | Inspect a full-resolution map and its worst regions to find small structural defects                         | Add color/pixel checks when exact colors matter; calibrate nuisance tolerance   |
| Aligned near-duplicate verification     | Compare a retrieved candidate with a reference after resizing/alignment                                      | Retrieval, crops, rotations and semantic matching need additional methods       |

Our [measured application study](docs/Applications.md) includes 704 pairs,
separate calibration/evaluation images, competing screenshot tools and explicit
failure cases. Regional diagnostics retain the SSIM map but use different pooling;
they are separate from the author-reference mean returned by default.

## Accuracy

The default is the authors’ Gaussian profile: 11×11 windows, sigma 1.5, population
moments, MATLAB luminance and correctly aligned scale selection. Independent
centered-moment, negative-score and degenerate-patch tests complement the published
LIVE/IVC results. Scientific golden values are preserved.

<!-- REFERENCE_SUMMARY:START -->

The author Gaussian profile matches all **1,167 published LIVE/IVC scores** with
maximum mean-score error **8.17e-14**, and reproduces the authors' human-rating
rank correlations. It was **2.20–4.99× faster** than the tested BlazeDiff JavaScript
Gaussian path on **7/7 benchmark fixtures**. See the study for configurations and limits.

<!-- REFERENCE_SUMMARY:END -->

[Reference fidelity](docs/Reference-fidelity.md) records exact errors, input/source
hashes, human-rating correlations and comparator settings. Matching reference
SSIM does not imply the best possible predictor of human preference on every dataset.

## Performance

<!-- AUTHOR_PERFORMANCE:START -->

Default Gaussian SSIM, including normal preparation and score calculation:

| Implementation               | 256×256 noise | 1024×768 local edit | 1920×1080 local edit |
| ---------------------------- | ------------: | ------------------: | -------------------: |
| SSIM.js default · score only |       4.34 ms |            11.89 ms |             24.76 ms |
| BlazeDiff JS · score only    |      10.01 ms |            44.41 ms |            122.68 ms |
| BlazeDiff Rust · score only  |       0.77 ms |             6.00 ms |             18.87 ms |

Same decoded RGBA inputs; preprocessing, numerical precision and returned output differ.
Accuracy is validated independently against published scores, not inferred from speed.

<!-- AUTHOR_PERFORMANCE:END -->

The default Gaussian path uses separable filtering and symmetric taps with Float64
moments. Every Gaussian tap is retained. The local map is opt-in. Loading, imports and startup are excluded
from comparisons; normal preparation, score calculation and returned maps are included.

For box-window comparisons, select `{ ssim: 'weber' }` explicitly:

<!-- COMPARISON:START -->

Full-resolution, dense 11×11 box windows (stride 1, mean pooling):

| Implementation                      | 256×256 dense changes | 1024×768 local edit | 1920×1080 local edit |
| ----------------------------------- | --------------------: | ------------------: | -------------------: |
| SSIM.js Weber · numeric map         |               1.41 ms |            16.44 ms |             43.32 ms |
| BlazeDiff JS · score only           |               2.59 ms |            34.57 ms |             94.42 ms |
| BlazeDiff native Rust · Float32 map |               0.95 ms |            13.75 ms |             55.56 ms |

![Dense SSIM timings for SSIM.js, BlazeDiff JS and native Rust](docs/assets/comparison.svg)

SSIM.js had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (45–66% less time on those wins).
Native Rust was faster than SSIM.js on **5/7 dense comparisons**.
These paths differ in numerical details and returned output; this measures throughput, not equal scores or perceptual quality.

With explicit Weber settings and mean scores within 1e-12, SSIM.js was **10.2–20.1× faster than ssim.js 3.5.0** across these 7 fixtures.
Decoded RGBA on one shared linux/x64 host with Node v24.22.3; imports and decoding are excluded.

<!-- COMPARISON:END -->

These box-window results are a different SSIM configuration from the Gaussian default.
[Reproduce the benchmark](docs/Comparison.md), or [run the interactive demo](demo/README.md)
with Einstein samples or your own images. The demo exports raw measurements and
compares the same decoded pixels across all profiles and pinned browser comparators.
Native Rust can be faster; measured results do not establish a universal fastest-library claim.

## Choose a profile

| Profile                  | Purpose                                                                      |
| ------------------------ | ---------------------------------------------------------------------------- |
| **`gaussian` (default)** | Match the original authors’ Gaussian SSIM reference.                         |
| `weber`                  | Fast dense box windows, with the previous default pipeline.                  |
| `bezkrovny`              | Coarse non-overlapping boxes and partial edge blocks.                        |
| `fast`                   | Historical separable Gaussian pipeline and preprocessing.                    |
| `original`               | Historical direct Gaussian port, retained as a compatibility/reference path. |

Profiles are not numerically interchangeable. Gaussian weights, box weights,
preprocessing, stride and edge coverage affect scores. [Algorithms](docs/Algorithms.md)
explains what is equivalent and what differs.

By default, automatic downsampling uses the shorter dimension and `maxSize: 256`;
this is a scale parameter, not a strict size cap. Set `downsample: false` to inspect
every full-resolution window. Sliding windows must fit after scaling.

Upgrading from 3.x? The default now prioritizes author-reference fidelity. Review
thresholds, or select `{ ssim: 'weber' }` to retain the previous default pipeline.
See [Migration](docs/Migration.md).

## Choose the right tool

Use SSIM.js for Gaussian reference fidelity and numeric local maps across Node and
browsers. [BlazeDiff SSIM](https://github.com/teimurjan/blazediff) also offers MS-SSIM,
alternative pooling and native Rust acceleration. [@4bitlabs/ssim](https://github.com/32bitkid/4bitlabs.ssim)
offers sparse windows and reference reuse. [pixelmatch](https://github.com/mapbox/pixelmatch)
counts changed pixels instead. Their scores and workloads differ; see [Comparison](docs/Comparison.md).

## Validation and contributing

[Validation](docs/Validation.md) covers published scores, full maps, native Node
coverage, package consumers and browser engines. [Contributing](CONTRIBUTING.md)
explains the checks and existing [individual CLA](CLA.md).

Based on Wang et al. (2004), _Image Quality Assessment: From Error Visibility to
Structural Similarity_ ([paper](assets/ssim.pdf), [reference](https://ece.uwaterloo.ca/~z70wang/research/iwssim/)).
Dan Weber’s implementation and third-party attributions remain in [LICENSES](LICENSES).
[MIT](LICENSE).
