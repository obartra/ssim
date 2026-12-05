# SSIM algorithms and author-reference fidelity

Version 5 supports two algorithms. Start with Gaussian; choose Weber when its
speed/quality tradeoff suits your workload.

| Algorithm                | Use it for                                                              | Numerical contract                                                                                     |
| ------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **`gaussian` (default)** | Reproducing the authors’ published SSIM results                         | Dense 11×11 Gaussian windows, sigma 1.5, MATLAB luminance and scale alignment, mean pooling.           |
| **`weber`**              | A faster dense-box alternative and compatibility with the 3.5.0 default | Uniform windows, integer luminance by default, historical downsampling and 1/1024 moment quantization. |

Both return a score by default and a numeric local map with `{ map: true }`.
Their scores are not interchangeable. Calibrate thresholds separately; the
fastest useful choice depends on image size, required output and error tolerance.

Gaussian uses separable, symmetric filtering for odd windows and direct filtering
for explicit even windows. Every Gaussian tap is retained. These are implementation
choices within one algorithm, not extra public profiles. Independent centered-moment
tests cover every local map position. See [Reference fidelity](Reference-fidelity.md).

Weber uses rolling sums. Wide sums avoid overflow for large windows while retaining
its historical quantization. Automatic downsampling converts pixels to luminance
before averaging; Weber rounds retained samples to integers. Alpha is ignored.
See [Usage](Usage.md) for preprocessing controls and window geometry.

## Verification and numerical contract

The 5.0.1 correction removes the accidentally exposed `fast`, `original` and
`bezkrovny` algorithms. Those names now throw `TypeError`; there is no silent
mapping to a different score. Gaussian and Weber retain their 5.0.0 results,
checked against the published package across odd/even windows, grayscale modes,
downsampling settings, score-only calls and full maps.

The release gate checks all 1,167 author scores for Gaussian and all 1,201 image
pairs against 3.5.0 for Weber. Both grayscale settings and every local map value
are compared. Zero-constant Gaussian patches follow the authors’ piecewise rule;
Weber retains its historical behavior, which can include undefined scores for
degenerate inputs.

The [5.0.0 implementation study](history/Algorithms-v5.0.0.md) and raw benchmark
reports remain historical evidence. Private research tools use a pinned 5.0.0
fixture when comparing removed algorithms; none of those implementations ships
in the current package. [Migration](Migration.md) explains the correction.
