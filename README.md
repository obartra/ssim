# SSIM.js

**How similar do two images look?** Compare image structure in JavaScript, in Node.js or your browser.

[**Try the playground**](https://obartra.github.io/ssim/) · [Get started](https://obartra.github.io/ssim/guide.html) · [Research & results](https://obartra.github.io/ssim/research.html)

## See the difference

The same pixel error can look very different. SSIM looks at local brightness, contrast and structure together.

|                                                         Original                                                          |                                                       Subtle distortion                                                        |                                                      Mild distortion                                                      |
| :-----------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: |
|     ![Original Einstein portrait](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q1.gif)     |   ![Einstein with subtle distortion](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q0988.gif)    |  ![Einstein with mild distortion](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q0913.gif)  |
|                                                  SSIM **1.000** · MSE 0                                                   |                                                    SSIM **0.988** · MSE 144                                                    |                                                 SSIM **0.913** · MSE 144                                                  |
| ![Einstein with medium distortion](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q0840.gif) | ![Einstein with alternative distortion](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q0694.gif) | ![Einstein with strong distortion](https://raw.githubusercontent.com/obartra/ssim/master/spec/samples/einstein/Q0662.gif) |
|                                                 SSIM **0.840** · MSE 144                                                  |                                                    SSIM **0.694** · MSE 144                                                    |                                                 SSIM **0.662** · MSE 142                                                  |

Images and rounded scores from the [authors’ original demonstration](https://www.cns.nyu.edu/~lcv/ssim/). Try these images or your own in the [playground](https://obartra.github.io/ssim/). Its scores are computed live with the selected settings.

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
For real files, see the [browser and Node examples](https://obartra.github.io/ssim/guide.html).

- **1 means identical structure** under the chosen settings. Higher is more similar; scores can be negative and are not percentages.
- **Need local differences?** Use `ssim(before, after, { map: true })`.
- **Node 22.14+ and modern browsers.** ESM, CommonJS and TypeScript declarations included.

## Two algorithms

**Gaussian** is the default and matches the authors’ reference. **Weber** is the
faster dense-box alternative: `ssim(before, after, { ssim: 'weber' })`.
Choose based on your workload; their scores are not interchangeable.

## Small library. Carefully checked.

<!-- BUNDLE_SIZE:START -->

**3.92 KiB gzip** / 9.01 KiB minified for the complete core ESM, with **zero runtime dependencies**.
[Reproduce the measurement](docs/bundle-size.json).

<!-- BUNDLE_SIZE:END -->

<!-- REFERENCE_SUMMARY:START -->

The author Gaussian profile matches all **1,167 published LIVE/IVC scores** with
maximum mean-score error **8.17e-14**, and reproduces the authors' human-rating
rank correlations. See the study for configurations and limits.

<!-- REFERENCE_SUMMARY:END -->

[See the evidence](https://obartra.github.io/ssim/research.html): published-score reproduction, human-rating agreement, compatibility checks and reproducible benchmarks.

<details>
<summary>Upgrading or using the initial 5.0.0 release?</summary>

5.0.1 removes the accidentally exposed `fast`, `original` and `bezkrovny` algorithms.
Use Gaussian or Weber and recalibrate thresholds if you selected a removed option.

Version 5 uses author-reference Gaussian SSIM by default and returns a score without a local map.
Use `{ ssim: 'weber', map: true }` for the previous default pipeline with map output.
Read the [migration guide](https://obartra.github.io/ssim/docs/Migration.html) before reusing thresholds.

</details>

## Explore

[Developer guide](https://obartra.github.io/ssim/guide.html) · [API & options](https://obartra.github.io/ssim/docs/Usage.html) · [Algorithms](https://obartra.github.io/ssim/docs/Algorithms.html) · [Upgrade guide](https://obartra.github.io/ssim/docs/Migration.html) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

Based on [Wang et al. (2004)](https://ece.uwaterloo.ca/~z70wang/research/ssim/).
[MIT](LICENSE) · [Acknowledgements and third-party licenses](LICENSES).
