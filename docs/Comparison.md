# Image-comparison benchmarks

This report compares the SSIM.js 4 with pinned npm releases.
[Author-reference fidelity](Reference-fidelity.md) checks published LIVE/IVC scores
and separates numerical accuracy from subjective quality correlations.
It reports native alternatives and faster pixel-count paths alongside SSIM.js.
[The all-mode study](All-mode-optimization.md) adds independent scientific filters,
scalar/SIMD Canvas APIs, both grayscale conversions, and paired per-mode timings.
SSIM.js is not the fastest implementation across all workloads.

## What was measured

Warm decoded-RGBA API calls on identical input buffers. Image decoding, process startup,
and imports are outside timing; preparation, score calculation, normal returned maps,
and allocations/GC during repeated calls are included. Pixel tools are count-only.
Every map-producing call samples a changing map index into a checked sink. No result is compared with a different library's score as a quality ranking.

Each library gets a fresh Node process per round. Three rounds rotate library order;
each fixture gets eight warmups and twelve batched samples per round. Batches target
8 ms, capped at 32 calls. GC runs after warmup, outside timing. The published median
uses all 36 samples, rather than the best run. Library-internal threading defaults are unchanged; these are wall times, not CPU-cost measurements. Native binding load/startup is excluded
just like JS module import. This is a warm-throughput benchmark on a shared host.

Input hashes must match across every library and round. The harness rejects modified
inputs/non-finite results, checks explicit Weber versus the 3.5.0 default and verifies the v4 default against the author profile, verifies the two
pixel-counter adapters agree, and checks the related block-score implementations.

## Environment and versions

<!-- COMPARISON_ENV:START -->

| Property | Value |
| --- | --- |
| node | v24.22.3 |
| platform | linux |
| arch | x64 |
| cpu | AMD EPYC 9V74 80-Core Processor |
| logicalCpus | 5 |

<!-- COMPARISON_ENV:END -->

<!-- COMPARISON_VERSIONS:START -->

| Package | Pinned version |
| --- | --- |
| `@blazediff/ssim` | 2.0.0 |
| `@blazediff/ssim-native` | 6.2.1 |
| `@4bitlabs/ssim` | 1.0.1 |
| `image-ssim` | 0.2.0 |
| `pixelmatch` | 8.0.0 |
| `@blazediff/core` | 2.0.3 |
| `ssim-grey` | 0.1.0 |
| `@dannadori/image-score-js` | 1.0.13 |

<!-- COMPARISON_VERSIONS:END -->

`ssim.js@3.5.0` is the pinned development baseline. SSIM.js bundle, benchmark lock, timing harness, adapters, and fixture generator have SHA-256 hashes in [the raw report](benchmarks/comparison-node24.json).
Fixture generation/decoding source and exact adapter options are committed in
`benchmarks/competitors/`. Nothing from that private package ships with SSIM.js.

## Results

Median milliseconds per call. **Columns are different workloads; rows are different algorithms.**

<!-- COMPARISON_TABLE:START -->

| API / mode | tiny-ui | noise-256 | photo-jpeg | ui-1024 | noise-1024 | identical-1024 | ui-1080p |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SSIM.js · default author Gaussian | 0.237 | 4.487 | 13.646 | 12.762 | 16.210 | 15.029 | 25.659 |
| SSIM.js · author Gaussian | 0.274 | 4.536 | 13.143 | 12.066 | 15.294 | 13.967 | 24.779 |
| SSIM.js · Weber (3.x-compatible) | 0.069 | 1.244 | 4.596 | 6.716 | 6.465 | 6.512 | 14.894 |
| SSIM.js · full resolution | 0.068 | 1.286 | 7.587 | 15.240 | 16.008 | 15.259 | 40.765 |
| SSIM.js · Bezkrovny | 0.029 | 0.393 | 2.273 | 4.588 | 4.775 | 4.813 | 13.022 |
| SSIM.js · Gaussian fast | 0.373 | 6.877 | 12.451 | 13.966 | 13.499 | 13.429 | 25.478 |
| SSIM.js · Gaussian original | 0.748 | 15.081 | 24.553 | 25.307 | 24.830 | 25.145 | 42.918 |
| ssim-grey · RGBA adapter | 0.117 | 1.454 | 9.913 | 18.970 | 19.185 | 19.348 | 46.990 |
| ssim.js 3.5.0 · default | 0.815 | 13.359 | 62.864 | 79.286 | 76.050 | 77.238 | 306.657 |
| @blazediff/ssim · Gaussian | 0.605 | 9.936 | 28.883 | 44.449 | 44.974 | 45.182 | 125.378 |
| @blazediff/ssim · dense boxes | 0.208 | 2.675 | 16.235 | 35.173 | 36.750 | 34.010 | 95.463 |
| @blazediff/ssim · Hitchhiker default | 0.184 | 2.078 | 13.844 | 28.060 | 26.802 | 26.597 | 78.082 |
| @blazediff/ssim-native · Gaussian | 0.050 | 0.766 | 3.547 | 5.447 | 5.709 | 5.708 | 17.823 |
| @blazediff/ssim-native · dense boxes | 0.054 | 0.927 | 6.069 | 20.481 | 20.721 | 20.672 | 56.621 |
| @4bitlabs/ssim | 0.037 | 0.562 | 3.418 | 6.696 | 6.802 | 6.688 | 18.089 |
| image-ssim | 0.112 | 1.181 | 7.254 | 13.079 | 23.180 | 14.418 | 50.298 |
| pixelmatch · OKLab | 0.028 | 3.993 | 14.414 | 2.183 | 47.676 | 0.670 | 5.683 |
| @blazediff/core · pixelmatch adapter | 0.027 | 2.692 | 10.923 | 0.912 | 30.111 | 0.066 | 2.393 |

<!-- COMPARISON_TABLE:END -->

![Dense SSIM comparison](assets/comparison.svg)

### Interpretation

<!-- COMPARISON_SUMMARY:START -->

SSIM.js had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (52–67% less time on those wins).

Native Rust was faster than SSIM.js on **3/7 dense comparisons**.

With explicit Weber settings and mean scores within 1e-12, SSIM.js was **10.7–20.6× faster than ssim.js 3.5.0** across these 7 fixtures.

<!-- COMPARISON_SUMMARY:END -->

- The canonical author Gaussian profile and both legacy Gaussian modes are
  measured as well as Weber/Bezkrovny.
  The Gaussian APIs automatically downsample; the dense box APIs in the table do not.
  Comparing their times as if they evaluated the same number/type of windows would
  be misleading. JS/native Gaussian and box implementations also use different precision.
- Bezkrovny and the two related block libraries examine non-overlapping windows.
  Their grayscale/alpha handling, precision, variance normalization, and edge behavior
  differ. Our Bezkrovny mode returns a numeric map; the others return pooled scores.
- Default Hitchhiker's SSIM uses non-overlapping windows and CoV pooling. The dense
  adapter explicitly sets stride 1 and ordinary mean pooling. Its score-only JS API
  differs from SSIM.js's returned numeric map and the native Float32 map.
- Pixelmatch and BlazeDiff core return changed-pixel counts using OKLab, threshold
  0.1 and anti-alias exclusion. Both omit rendered output and must return equal counts.
  Their identical/sparse-input shortcuts can be much faster than structural metrics.
- SSIM.js's full-resolution box means retain fixed-point quantization and
  rounded grayscale behavior. BlazeDiff's floating grayscale and other numerical
  choices produce different scores. Timings do not establish score equivalence.
- One CPU/runtime and seven fixtures do not establish behavior on all browsers,
  devices, datasets, cold starts, or quality requirements. Raw per-round samples are
  included so small/noisy differences can be inspected.
- Cached-reference APIs such as `compareWith`, other metrics, workers, codecs/I/O,
  cold starts, and every available library are outside this benchmark.

## Fixtures

| ID             | Description / dimensions |
| -------------- | ------------------------ |
| tiny-ui        | 64×64                    |
| noise-256      | 256×256                  |
| photo-jpeg     | 768×512                  |
| ui-1024        | 1024×768                 |
| noise-1024     | 1024×768                 |
| identical-1024 | 1024×768                 |
| ui-1080p       | 1920×1080                |

The UI pairs are deterministic opaque panels/text-like bars with a small changed
button-sized region. Dense-change pairs use deterministic color data. Identical pairs
use distinct copied buffers, not the same object. The photo case is the first historical
LIVE JPEG record with stored reference score between 0.90 and 0.95. Source image hashes
and decoded input hashes are recorded. See `fixtures.mjs` for every construction step.

## Reproduce

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json
npm run benchmark:report
# Chart regeneration requires Python with matplotlib installed
python scripts/plot-comparison.py
```

`--quick` checks integration in one short round; its output is not the published result.
Native rows are marked unavailable when their platform binding cannot load. There is
no silent native-to-JS fallback or missing-result speed claim.

## Upstream API references

- [BlazeDiff SSIM](https://github.com/teimurjan/blazediff/tree/main/packages/ssim): Gaussian, MS-SSIM and Hitchhiker options.
- [BlazeDiff](https://github.com/teimurjan/blazediff): native Rust metrics and pixelmatch-compatible pixel adapters.
- [@4bitlabs/ssim](https://github.com/32bitkid/4bitlabs.ssim): block scores and cached-reference comparisons.
- [image-ssim](https://github.com/darosh/image-ssim-js): the related original block implementation.
- [pixelmatch](https://github.com/mapbox/pixelmatch): changed-pixel counts and anti-alias filtering.
