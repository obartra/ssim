<p align="center">
  <a href="https://obartra.github.io/ssim/"><img src="https://raw.githubusercontent.com/obartra/ssim/master/demo/icon.png" width="72" height="72" alt="SSIM.js logo"></a>
</p>

<h1 align="center">SSIM.js</h1>

<p align="center"><strong>Structural image similarity for JavaScript</strong></p>

<p align="center">
  <a href="https://www.npmjs.com/package/ssim.js"><img src="https://img.shields.io/npm/v/ssim.js?label=npm&color=141414" alt="npm version"></a>
  <a href="https://github.com/obartra/ssim/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/obartra/ssim/ci.yml?branch=master&label=tests&color=141414" alt="Test status"></a>
  <a href="docs/bundle-size.json"><img src="https://img.shields.io/badge/gzip-3.92_KiB-141414" alt="3.92 KiB gzip"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/ssim.js?color=141414" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://obartra.github.io/ssim/playground.html"><strong>Try the playground</strong></a> ·
  <a href="https://obartra.github.io/ssim/guide.html">Read the guide</a> ·
  <a href="https://obartra.github.io/ssim/research.html">Read the research</a>
</p>

SSIM.js gives two images one similarity score and a map of where they differ. It runs in Node.js and browsers with no runtime dependencies, and its default algorithm reproduces the authors’ 1,167 published scores.

<p align="center">
  <a href="https://obartra.github.io/ssim/playground.html"><img src="https://raw.githubusercontent.com/obartra/ssim/master/demo/playground.png" width="820" alt="A reference portrait, a JPEG-compressed copy and their similarity map, with a mean SSIM of 0.711189"></a>
</p>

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

console.log(ssim(image, image).mssim) // 1
```

Pass two decoded RGBA images with matching dimensions. Browser `ImageData` works directly.
For files and URLs, follow the [guide](https://obartra.github.io/ssim/guide.html).

- **1 means identical structure.** Higher is more similar. Scores can be negative and are not percentages.
- **Pass `{ map: true }`** for a similarity map of where the images differ.
- **Node 22.14+ and evergreen browsers.** That is the current and previous stable versions of Chrome, Edge, Firefox and Safari. ESM, CommonJS and TypeScript declarations are included.

## What you get

<!-- REFERENCE_SUMMARY:START -->

**The authors’ numbers.** The default Gaussian algorithm matches all 1,167 scores the SSIM authors published, to within 8.17 × 10<sup>−14</sup>, and reproduces their agreement with human ratings. [Read the research](https://obartra.github.io/ssim/research.html).

<!-- REFERENCE_SUMMARY:END -->

<!-- SPEED_SUMMARY:START -->

**Timed against other SSIM libraries.** Gaussian runs 2.3 to 5.1 times as fast as the next-fastest JavaScript Gaussian SSIM in wide use. Weber runs 2.3 to 3.7 times as fast as the next-fastest of any kind on the 1920×1080 screenshot and the 1024×768 photo; on the 256×256 thumbnail, image-ssim is ahead at 0.94 ms against 1.03 ms. Weber runs 13 to 30 times as fast as ssim.js 3.5.0 and returns the same scores. [See every library and run it yourself](https://obartra.github.io/ssim/#speed-section).

<!-- SPEED_SUMMARY:END -->

**Two algorithms.** Gaussian is the default. Weber takes about a third of the time and moves scores by 0.024 on average: `ssim(a, b, { ssim: 'weber' })`. Their scores are not interchangeable. [Choose an algorithm](https://obartra.github.io/ssim/docs/Algorithms.html).

<!-- BUNDLE_SIZE:START -->

**3.92 KiB gzip.** The whole core, with no runtime dependencies. [See the measurement](docs/bundle-size.json).

<!-- BUNDLE_SIZE:END -->

## Documentation

Everything lives on the [SSIM.js site](https://obartra.github.io/ssim/).

- [Playground](https://obartra.github.io/ssim/): compare your own images in the browser. Nothing is uploaded.
- [Guide](https://obartra.github.io/ssim/guide.html): install, load images, read the result.
- [API and options](https://obartra.github.io/ssim/docs/Usage.html)
- [Choose an algorithm](https://obartra.github.io/ssim/docs/Algorithms.html)
- [Research](https://obartra.github.io/ssim/research.html): published scores, human ratings and speed, with raw reports.
- [Upgrade guide](https://obartra.github.io/ssim/docs/Migration.html) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

Based on [Wang et al. (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/).
[MIT](LICENSE) · [Acknowledgements and third-party licenses](LICENSES).
