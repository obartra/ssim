# Start with two images.

SSIM.js compares the structure of aligned images. Use it to measure compression quality, inspect image-processing changes, or investigate screenshot differences.

<div class="callout">New to SSIM? <a href="./#explorer">See the visual introduction</a>, then try a sample or your own images in the <a href="./playground.html">playground</a>. Your images stay in your browser.</div>

**Already using SSIM.js?** Start with the [upgrade guide](docs/Migration.md) for before/after examples and release-specific steps.

## Install

```sh
npm install ssim.js
```

Node 22.14+ or an evergreen browser: the current and previous stable versions of Chrome, Edge, Firefox and Safari. The build is ES2022, and older browsers are not tested. No runtime dependencies. ESM, CommonJS and TypeScript declarations are included.

## In a browser

With a bundler, compare image URLs or files directly:

```js
import { compareImages } from 'ssim.js/browser'

const result = await compareImages('/before.png', '/after.png')
console.log(result.mssim)
```

`compareImages` accepts URLs, `File`/`Blob` objects and `HTMLImageElement`s. The images must have matching dimensions. Cross-origin URLs need CORS permission.

<details>
<summary>Without a bundler</summary>

Serve the package’s `dist` directory with your site:

```html
<script type="module">
  import { compareImages } from './dist/browser.mjs'
  const { mssim } = await compareImages('./before.png', './after.png')
  document.querySelector('#score').textContent = mssim
</script>
<p id="score"></p>
```

Use an HTTP server rather than opening the HTML as a local file.

</details>

## In Node.js

The core works with pixels. To open files, install a decoder such as `sharp` separately:

```sh
npm install sharp
```

```js
import sharp from 'sharp'
import { ssim } from 'ssim.js'

async function pixels(file) {
  const { data, info } = await sharp(file)
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { width: info.width, height: info.height, data }
}

const [before, after] = await Promise.all([
  pixels('before.png'),
  pixels('after.png'),
])
console.log(ssim(before, after).mssim)
```

Save as `compare.mjs` and run `node compare.mjs`. This normalizes orientation but does not resize, crop or align the images.

<details>
<summary>Already have pixels? Use the core directly.</summary>

```js
import { ssim } from 'ssim.js'

const image = {
  width: 16,
  height: 16,
  data: new Uint8ClampedArray(16 * 16 * 4).fill(255),
}
console.log(ssim(image, image).mssim) // 1
```

Pass `{ width, height, data }` with exactly `width * height * 4` bytes. `Uint8Array`, `Uint8ClampedArray`, Node `Buffer`, and browser `ImageData` are supported. Alpha is ignored: composite both images onto the same background when transparency matters.

CommonJS: `const { ssim } = require('ssim.js')`.

</details>

## Read the result

| Field         | What you get                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| `mssim`       | Mean structural similarity. Higher is more similar; identical inputs score 1. Negative values are possible. |
| `performance` | Comparison time in milliseconds, including preparation but excluding image decoding.                        |
| `ssim_map`    | The similarity map: local scores, only when you request `{ map: true }`.                                    |

A score is **not a percentage** or a universal pass/fail threshold. Calibrate thresholds using examples from your own application. A high average can hide a small edit; use the similarity map or pixel differences when those edits matter.

## Find local differences

```js
const { mssim, ssim_map } = ssim(before, after, { map: true })
// ssim_map: { width, height, data } — scores in row-major order
```

By default, the authors’ automatic scale selection runs before comparison. Use `{ map: true, downsample: false }` for full-resolution local windows. Windows must fit inside the image. Map dimensions differ from input dimensions because only complete windows are scored.

<details>
<summary>Which algorithm should I choose?</summary>

Gaussian, the default, gives the authors’ numbers: it reproduces their 1,167 published scores to within 8.17 × 10<sup>−14</sup>. Choose it when a score has to match published results, other tools or thresholds from papers.

Weber gives up that match for time. On the same image pairs it takes 35% of Gaussian’s time. Its scores differ from the published ones by 0.024 on average and by up to 0.154, so thresholds do not transfer. It ranks image quality about as well as Gaussian on the LIVE dataset (Spearman 0.947 against 0.948) and less well on IVC (0.849 against 0.902).

| Algorithm  | Choose it when                                  | Select it with                  |
| ---------- | ----------------------------------------------- | ------------------------------- |
| `gaussian` | The score has to match published results        | `ssim(a, b)`                    |
| `weber`    | Time per comparison matters more than the match | `ssim(a, b, { ssim: 'weber' })` |

See [algorithms](docs/Algorithms.md) for the full figures and how they were measured. `mssim` means mean SSIM; it is not the separate MS-SSIM algorithm.

</details>

## Go further

- [API and all options](docs/Usage.md)
- [Browser workers, loading and TypeScript](docs/Node-and-Browsers.md)
- [Upgrade guide](docs/Migration.md)
- [Practical applications and failure cases](docs/Applications.md)
- [Frequently asked questions](docs/FAQ.md)
- [Research: how the results are validated](research.md)

See the [changelog](CHANGELOG.md) for what changed in each v5 release.
