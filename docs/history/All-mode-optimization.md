# Broader comparisons and all-mode optimization

> Version note: the multi-algorithm measurements below are recorded historical
> evidence from the modernization study. Since 5.0.1, the public API supports only
> Gaussian and Weber; removed algorithms are available only as pinned private
> research fixtures. See [Algorithms](../Algorithms.md) and [Migration](../Migration.md).

Historical measurement: commit `9882415`, bundle `1d6190df`. The later
[author-reference study](../Reference-fidelity.md) corrects preprocessing and adds
the canonical `gaussian` profile; these paired measurements predate it.

This follow-up uses the preceding local candidate `a2ea375` as its before snapshot.
It investigates all four SSIM modes and both grayscale conversions, keeping their
weights, windows, sampling, and documented numerical limits. The results complement
[the current comparison](../Comparison.md). Performance claims are bounded to the
recorded workloads and numerical/output contracts.

## Implementations investigated

| Implementation                     | What it computes / integration                                                                                                | Useful finding                                                                                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ssim-grey@0.1.0`                  | Dense uniform score from grayscale buffers; the benchmark includes an explicit scalar RGBA-to-gray adapter in each timed call | Five raw moments, reciprocal normalization, score-only output; its unquantized arithmetic cannot replace Weber's fixed-point quantization unchanged                    |
| scikit-image 0.26.0 / SciPy 1.18.1 | Independent compiled Gaussian/uniform filters, float64, population moments; matched RGBA grayscale/downsampling               | Input representation, separate filtering passes, and temporary arrays matter as much as language; valid-crop Gaussian means provide an independent numerical reference |
| FFmpeg 7.1.5                       | Overlapping 8×8 boxes at stride 4, reusing 4×4 sums, with different normalization                                             | Integer moments and scaling stability constants can remove moment divisions; the SSIM.js derivation retains population moments, configured blocks, and partial edges   |
| `@dannadori/image-score-js@1.0.13` | Public Canvas APIs, scalar/SIMD WASM, float32 per-channel/full-border scores                                                  | Modern dedicated SIMD builds work in all three engines; initialization needs a base64 Buffer shim, which stays confined to the comparator                              |
| `fast-ssim-wasm@0.1.0`             | Batch clustering/deduplication decisions                                                                                      | Inspected and removed from the isolated dependencies: no pairwise SSIM score/map API to compare honestly                                                               |
| `@rgba-image/ssim`                 | Registry lookup returns 404                                                                                                   | No invented benchmark adapter                                                                                                                                          |
| `image-ms-ssim`, DSSIM             | Multiscale/perceptual variants                                                                                                | Different metrics; not represented as interchangeable single-scale implementations                                                                                     |

Existing BlazeDiff JavaScript/Rust, image-ssim, 4bitlabs, and pixel-count profiles
remain in the main comparison. Nothing from these packages is copied into or
required by the production library. All new npm packages live in the isolated
benchmark project; Python packages live in a temporary environment with a pinned
requirements file.

Sources: [ssim-grey](https://github.com/paultendo/ssim-grey),
[scikit-image SSIM](https://scikit-image.org/docs/stable/api/skimage.metrics.html#skimage.metrics.structural_similarity),
[FFmpeg SSIM](https://github.com/FFmpeg/FFmpeg/blob/master/libavfilter/vf_ssim.c),
[Canvas/WASM package](https://www.npmjs.com/package/@dannadori/image-score-js), and
[fast-ssim-cluster](https://github.com/wxzhfa/fast-ssim-cluster).

## Controlled before/after results

![Paired timings for all four algorithms and both grayscale modes](../assets/all-modes.svg)

Integer grayscale, the default. Larger automatic comparisons improve in all four
Node modes; small full-resolution cases can be unchanged or slower.

<!-- ALL_MODE_INTEGER:START -->

| Mode      | 256×256, no downsampling: before → after | 1024×768, automatic: before → after |
| --------- | ---------------------------------------: | ----------------------------------: |
| weber     |                           1.39 → 1.47 ms |                      8.55 → 6.94 ms |
| fast      |                           7.10 → 7.08 ms |                    15.76 → 14.18 ms |
| original  |                         26.43 → 15.44 ms |                    35.30 → 25.18 ms |
| bezkrovny |                           0.41 → 0.41 ms |                      7.44 → 6.18 ms |

<!-- ALL_MODE_INTEGER:END -->

Original MATLAB-style grayscale conversion:

<!-- ALL_MODE_ORIGINAL:START -->

| Mode      | 256×256, no downsampling: before → after | 1024×768, automatic: before → after |
| --------- | ---------------------------------------: | ----------------------------------: |
| weber     |                           1.39 → 1.40 ms |                     13.00 → 8.40 ms |
| fast      |                           7.19 → 7.19 ms |                    19.78 → 15.72 ms |
| original  |                         27.79 → 15.59 ms |                    43.63 → 28.09 ms |
| bezkrovny |                           0.57 → 0.55 ms |                     11.66 → 7.57 ms |

<!-- ALL_MODE_ORIGINAL:END -->

Raw paired reports are under `docs/benchmarks/all-modes-*-node24.json`, including
both bundle hashes and all measured shapes. These one-process rotating comparisons
are separate from the isolated multi-library runs.

## Does `fast` still deserve its name?

<!-- ALL_MODE_DECISION:START -->

Historical result: `fast` beat `original` on **7/7 Node fixtures** and **6/6 matched browser cases** in these runs. The reference mode improved substantially, but did not overtake the separable mode. This historical comparison predates 5.0.1, which removes both selections in favor of the optimized author-reference Gaussian profile and Weber. Comparisons use matching odd windows; even-window geometry differs.

<!-- ALL_MODE_DECISION:END -->

## Changes retained

Preparation streams contiguous grayscale rows through the box sums. Small,
specialized conversion loops avoid a per-pixel format branch; reflection and
round-before-average semantics remain. No full grayscale image is allocated for
downsampling. This reduces preparation work for every algorithm and both conversion versions;
end-to-end effects depend on the engine and image size.

The Gaussian implementations have separate hot kernels. The separable `fast`
path retains byte inputs when no downsampling is needed. The direct `original`
path prepares/reuses Float64 planes, avoiding repeated byte-to-double conversions
and polymorphic loads across overlapping windows. Keeping them separate matters:
a blanket Float64 promotion helped reference filtering but regressed the separable
Canvas path, so it was rejected.

For small byte Bezkrovny blocks with default constants, five exact integer moments
replace the centered second pass. With N samples, let `sx`, `sy`, `xx`, `yy`, and
`xy` be the two sums, squared sums, and cross-product sum. Rescale C1 and C2 by N²:

```text
SSIM = ((2 sx sy + C1 N²) (2(N xy − sx sy) + C2 N²))
       / ((sx² + sy² + C1 N²) (N(xx + yy) − sx² − sy² + C2 N²))
```

This is the same population SSIM equation, evaluated without per-block moment
divisions. Blocks up to 64×64 keep these integer terms exact in JavaScript's
number representation. Fractional inputs, larger windows, and custom constants
retain the centered calculation. No sample correction, stride, partial-edge, or
quantization change is substituted for speed.

Discarded probes included flattened/pointer-based reference indexing, tap-major
row accumulation, pair-unrolled taps, full-image grayscale materialization, and
blanket Float64 promotion. Complete-call results did not justify those variants
across the tested modes and browsers. Timing failures do not change scientific
expected values.

## Measurement tracks

The main Node report uses the existing isolated three-round protocol. `ssim-grey`
converts RGBA inside timing; it receives no hidden precomputed grayscale advantage.
It returns only a score and uses different moment quantization. Grayscale-only
applications should measure their actual pipeline rather than pay this adapter.

The scientific report exports the same decoded RGBA bytes to temporary files,
verifies their hashes in each worker, and excludes file loading/import/startup.
Grayscale conversion, matched retained downsampling, filters, allocation, and an
observed map position are timed. scikit-image returns a reflected full-image map
and pools the valid crop; SSIM.js returns the valid map. Gaussian means are checked
within 1e-10 across implementations. Uniform scores retain their arithmetic differences.

The Canvas report times public pixel reads/copies and scoring. It uses dedicated
published scalar/SIMD entry points without changing the user agent. Initialization
and source drawing are excluded and recorded separately. The external WASM
implementation returns per-channel scores rather than a valid local map. Its
float32/reflected-border results are not asserted equal to the float64 reference.
A closed-form constant-image diagnostic records that numerical difference.

Both before/after browser and Node tracks include all four algorithms. Performance
numbers are host-specific evidence; no timing threshold is a correctness test.

## Independent scientific comparison

Compare Gaussian rows with Gaussian rows and uniform with uniform; their
sampling/downsampling work differs. The scientific library also computes reflected
border values that SSIM.js omits. Raw samples and versions:
[scientific-node24.json](../benchmarks/scientific-node24.json).

<!-- ALL_MODE_SCIENTIFIC:START -->

| Profile          | 256×256 noise | 1024×768 local edit | 1080p local edit |
| ---------------- | ------------: | ------------------: | ---------------: |
| ssim-gaussian    |       6.93 ms |            13.43 ms |         24.58 ms |
| ssim-reference   |      14.69 ms |            24.69 ms |         41.39 ms |
| ssim-uniform     |       1.31 ms |            15.29 ms |         41.19 ms |
| skimage-gaussian |       6.78 ms |            27.88 ms |         64.91 ms |
| skimage-uniform  |       5.97 ms |            98.37 ms |        171.69 ms |

Maximum Gaussian mean difference from scikit-image: 9.44e-15.

<!-- ALL_MODE_SCIENTIFIC:END -->

## Browser results across all modes

[Before/after browser data](../benchmarks/browser-all-algorithms.json) includes small
full-resolution cases as well as the larger automatic comparisons below. Changes
are engine-dependent: in particular, the Chromium `fast` samples can regress
slightly even when the Node/Firefox/WebKit automatic cases improve. Small integer
browser timer readings are coarse; do not infer a ratio from a zero-duration sample.

<!-- ALL_MODE_BROWSER:START -->

| Engine   | Mode      | 1024×768 automatic: before → after |
| -------- | --------- | ---------------------------------: |
| chromium | weber     |                     7.70 → 7.60 ms |
| chromium | fast      |                   17.00 → 17.80 ms |
| chromium | original  |                   33.50 → 27.20 ms |
| chromium | bezkrovny |                     6.80 → 5.90 ms |
| firefox  | weber     |                    10.00 → 9.00 ms |
| firefox  | fast      |                   20.00 → 18.00 ms |
| firefox  | original  |                   44.00 → 43.00 ms |
| firefox  | bezkrovny |                    10.00 → 8.00 ms |
| webkit   | weber     |                     9.00 → 6.00 ms |
| webkit   | fast      |                   17.00 → 14.00 ms |
| webkit   | original  |                   55.00 → 19.00 ms |
| webkit   | bezkrovny |                     8.00 → 5.00 ms |

<!-- ALL_MODE_BROWSER:END -->

## Public Canvas APIs versus scalar/SIMD WASM

The external package returns three float32 channel means plus alpha, with full
reflected boundaries; SSIM.js returns a float64 local map and a valid-window mean.
Drawing/import/init are outside timing; pixel reads and transfer into WASM are
included. [Complete Canvas samples and initialization times](../benchmarks/canvas-wasm.json).

<!-- ALL_MODE_CANVAS:START -->

| Engine, 512×384 Canvas | Gaussian fast: before → after | Gaussian original: before → after | External scalar WASM | External SIMD WASM |
| ---------------------- | ----------------------------: | --------------------------------: | -------------------: | -----------------: |
| chromium               |              24.65 → 22.85 ms |                  81.05 → 51.30 ms |             33.65 ms |           14.65 ms |
| firefox                |              38.00 → 37.00 ms |                110.00 → 100.50 ms |             41.00 ms |           17.00 ms |
| webkit                 |              29.00 → 30.00 ms |                  73.00 → 53.50 ms |             35.00 ms |           17.00 ms |

The external constant-image mean RGB error is 1.07e-4 versus the luminance closed form; this is not a same-output ranking.

<!-- ALL_MODE_CANVAS:END -->

## Memory and reproduction

`original` deliberately uses 8 bytes per grayscale sample instead of 1 when
working at full resolution. At 1024×768 this is 12,582,912 bytes for two planes,
versus 1,572,864 bytes for byte planes, excluding caller inputs and returned maps.
Automatic downsampling already used fractional Float64 samples, so that case does
not acquire full-size double planes. `fast`, Weber, and Bezkrovny keep their compact
byte representation when applicable. Downsampling needs one byte row and one row
of sums per image, plus retained samples and reflection columns.

```sh
npm ci
npm ci --prefix benchmarks/competitors
npm run build
npm run benchmark -- --baseline /path/to/a2ea375/index.mjs --algorithm original --compact
npm run benchmark -- --baseline /path/to/a2ea375/index.mjs --algorithm fast --grayscale original --compact
npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json

python -m venv /tmp/ssim-scientific
/tmp/ssim-scientific/bin/pip install -r benchmarks/competitors/python-requirements.txt
npm run benchmark:scientific -- --python /tmp/ssim-scientific/bin/python --output /tmp/scientific.json
npm run benchmark:browser -- --baseline /path/to/a2ea375/index.mjs --output /tmp/browsers.json
npm run benchmark:canvas -- --baseline /path/to/a2ea375/index.mjs --output /tmp/canvas.json
```

No WASM runtime or native executable is added to SSIM.js. The competitor's Buffer
shim and its old browser-selection behavior are not adopted by the library.

## Final numerical gates

The final bundle passes 108 full tests and 102 unit cases with 100% native
line/branch/function coverage; the unit suite also passes on Node 22/24/26.
All 144 packed configurations across five entry points and all available standard
and current/previous vendor browser checks pass. Actual Safari and hosted platform
CI remain external checks.

The full [corpus](../benchmarks/corpus-node24.json) checks 1,201 pairs, both grayscale
conversions, all four algorithms, and 573,596,420 map values. Gaussian legacy
compatibility is exact. Bezkrovny maximum map/mean differences are 3.89e-15/3.33e-16;
Weber differences remain 2.22e-16/1.84e-14. These are below the 1e-12 compatibility
limit. Weighting/sampling differences between algorithms remain explicit in
[Algorithms](../Algorithms.md). No reference image or scientific expected score changed.
