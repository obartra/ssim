# Performance and numerical precision

> Version note: the multi-algorithm measurements below are recorded historical
> evidence from the modernization study. Since 5.0.1, the public API supports only
> Gaussian and Weber; removed algorithms are available only as pinned private
> research fixtures. See [Algorithms](../Algorithms.md) and [Migration](../Migration.md).

Choose the comparison contract before comparing timings. Gaussian reference SSIM,
uniform dense windows, sparse blocks and changed-pixel counts are different work.
The current [multi-library report](../Comparison.md) records the exact settings,
versions, input hashes and all samples. Its figures describe one shared host,
not a universal fastest-library guarantee.

## Choose a profile

| Need                                                | Profile / setting    | Consequence                                                                  |
| --------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------- |
| Match the authors' published Gaussian configuration | `ssim: 'gaussian'`   | Correct MATLAB luminance/scale alignment; mean and optional valid-window map |
| Preserve existing default scores                    | `{ ssim: 'weber' }`  | Uniform windows and legacy fixed-point moment quantization                   |
| Retain every input sample                           | `downsample: false`  | More windows/work; scores can change from automatic scaling                  |
| Use a small, coarse map                             | `ssim: 'bezkrovny'`  | Non-overlapping blocks including partial edges                               |
| Reproduce the old Gaussian pipeline                 | `fast` or `original` | Legacy preprocessing; these are not the canonical author profile             |

The author Gaussian profile is the default in version 5. Explicit Weber retains the previous default pipeline.
See [Reference fidelity](../Reference-fidelity.md) for its published-score checks and
generated Gaussian-throughput table. [Algorithms](../Algorithms.md) explains which
scores should agree and which should not. A faster sparse/count-only result is
not an interchangeable full-map Gaussian result.

## What determines cost?

Let W′×H′ be the retained image size and k the window size. Preparation reads input
RGBA pixels; automatic scaling can reduce later filtering and map allocation.
The Gaussian separable kernel does work proportional to W′H′k, while its direct
reference counterpart uses W′H′k². Weber updates rolling moments in linear image
work. Bezkrovny also scans the image but produces far fewer, non-overlapping scores.
These describe the implementation structure, not exact device timings.

`maxSize` is a scale parameter based on the shorter input dimension. It does not
cap both dimensions. Check [Usage](../Usage.md#downsampling-and-map-size) before
comparing full-resolution and automatically scaled calls.

Maps and allocations are observable work in the benchmark. Decoder startup,
imports and native initialization are excluded from the warm-throughput numbers;
application latency can still depend on all of them. For browser responsiveness,
use a [worker](../Node-and-Browsers.md#browser-worker), not the timing result field.

## Memory

Weber's five Float64 column buffers use `5 * retainedWidth * 8` bytes: **40 KiB** at
width 1024. That excludes grayscale planes, caller RGBA buffers, the returned map,
decoder memory, JavaScript headers and peak RSS. The requested public map remains a number
array, not a compact image buffer.

The separable Gaussian uses a bounded ring of horizontal-moment rows. Fractional
downsampled planes use Float64; byte planes remain compact where applicable. The
legacy direct `original` path can use full-resolution double planes to improve
filtering throughput, trading memory for speed. Detailed before/after allocation
estimates and browser-specific regressions are in the dated
[all-mode study](All-mode-optimization.md).

## WASM, native code and browser claims

The library ships JavaScript only: no WASM initialization, native executable,
automatic asset download or runtime dependency. The own WASM and one-shot Go
experiments did not improve their measured complete-call workloads enough to
keep. Those historical results do not rule out every possible future WASM/native
design or establish that JavaScript always wins.

The external scalar/SIMD Canvas comparator can be faster while returning different
precision, channel/border processing and outputs. Native Rust is also faster on
many current fixtures. See the scoped reports instead of treating language choice
as an accuracy or throughput ranking.

Current engine/vendor checks and before/after browser measurements are distinct.
WebKit is not actual Safari; the macOS Safari and hosted platform gates remain
unrun here. Old tables reporting gains for every case apply to their named earlier
snapshot. Later measurements include small Chromium regressions.

## Reproduce the current comparison

From the repository checkout:

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json
npm run benchmark:report
npm run benchmark:report-reference
```

The last command also requires matching full reference/opinion/conformance reports;
[Reference fidelity](../Reference-fidelity.md#reproduce) describes those prerequisites.
`--quick` is an integration smoke check and cannot update published speed claims.
No timing threshold is part of the numerical correctness suite.

The earlier rolling, direct-moment, WASM and Go writeups are preserved in the
[performance archive](Performance-before-wiki-review.md). Their bundle
hashes and raw reports identify historical experiments, not current guarantees.

## Precision / performance exploration

The [25-configuration study](../Precision-performance.md) measures exact and approximate
preparation, specialized filters, reusable buffers, typed maps, score-only output,
reference caching and scalar/SIMD WASM, including actual combinations. It separates
setup from warm timings and records complete-map/published-score error bounds.

The newer [changing-image Rust comparison](../Rust-changing-images.md) measures the
current score-only default and exact research variants directly, using the pinned
native package. Both images change in the primary workload; fixed-reference reuse,
repeated pairs and identical pixels in rotating buffers are separate controls.
Exact uncached SIMD still takes 2.07–3.55× Rust's latency on these seven fixtures.
Its scores match the current SSIM.js JavaScript bit for bit on every pool pair. Reference
contexts rebuild inside timing when the reference changes, so their reuse benefit
is not applied to arbitrary new comparisons. No research variant is shipped.
