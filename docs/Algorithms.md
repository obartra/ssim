# Choosing an algorithm

SSIM.js has two algorithms. Gaussian gives the authors’ numbers. Weber gives up that match for time. This page puts figures on the trade.

|                                                      | `gaussian` (default)                                                            | `weber`                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Choose it when                                       | The score has to match published results, other tools or thresholds from papers | Time per comparison matters more than matching published values |
| Distance from the authors’ 1,167 published scores    | Mean 6.08 × 10<sup>−15</sup>, at most 8.17 × 10<sup>−14</sup>                   | Mean 0.024, at most 0.154                                       |
| Rank agreement with human ratings, LIVE (779 images) | Spearman 0.948                                                                  | Spearman 0.947                                                  |
| Rank agreement with human ratings, IVC (185 images)  | Spearman 0.902                                                                  | Spearman 0.849                                                  |
| Median time per call on those pairs                  | 13.0 ms                                                                         | 4.7 ms, 35% of Gaussian                                         |
| Local window                                         | 11×11 Gaussian, sigma 1.5                                                       | 11×11 uniform box                                               |

Select Weber with `ssim(a, b, { ssim: 'weber' })`. The two scores are not interchangeable: a threshold tuned on one does not carry to the other.

## What the figures mean

**Distance from the published scores** is the absolute difference between each algorithm’s score and the score the authors published for the same image pair, over their LIVE and IVC results. Gaussian agrees to floating-point precision. Weber is a different configuration of the metric, so its distance is a property of the algorithm, not an error.

**Rank agreement** is the Spearman correlation between an algorithm’s scores and people’s quality ratings of the same distorted images. Higher means the algorithm orders images more like people do. It is not a percentage of correct predictions. On LIVE the two algorithms are within 0.002 of each other. On IVC Weber is 0.053 lower.

**Time** is the median of score-only calls on decoded pixels, measured with Node 22.23 on an Intel Xeon at 2.30 GHz. Absolute times depend on the machine and the image size, so the ratio is the figure to keep. Run the benchmark in the [playground](../demo/README.md) to measure both on your own device.

Rank agreement by distortion type on LIVE (Spearman):

| Distortion    | Images | Gaussian | Weber |
| ------------- | -----: | -------: | ----: |
| JPEG 2000     |    169 |    0.961 | 0.960 |
| JPEG          |    175 |    0.976 | 0.976 |
| White noise   |    145 |    0.969 | 0.960 |
| Gaussian blur |    145 |    0.952 | 0.956 |
| Fast fading   |    145 |    0.956 | 0.954 |

[Raw report](benchmarks/algorithm-choice.json). Reproduce it with `npm run benchmark:algorithms`.

## How each one computes

Gaussian uses dense 11×11 Gaussian windows with sigma 1.5, MATLAB luminance, the authors’ scale selection and mean pooling. It filters separably and symmetrically for odd windows, and directly for explicit even windows. Every Gaussian tap is retained. Independent centered-moment tests cover every local map position. See [Reference fidelity](Reference-fidelity.md).

Weber uses uniform windows computed from rolling sums, integer luminance, its own downsampling origin and local moments quantized to 1/1024. Wide sums keep large windows from overflowing. Automatic downsampling converts pixels to luminance before averaging, and Weber rounds the retained samples to integers. Alpha is ignored. See [Usage](Usage.md) for preprocessing controls and window geometry.

Both return a score by default and a similarity map with `{ map: true }`.

## Verification

The release gate checks all 1,167 author scores for Gaussian. It holds Weber to pinned reference results on 1,201 image pairs, for both grayscale settings and every local map value. Zero-constant Gaussian patches follow the authors’ piecewise rule. Weber can return undefined scores for degenerate inputs.
