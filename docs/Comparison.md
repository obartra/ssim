# Image-comparison benchmarks

This report compares the local `4.0.0-next.0` candidate with pinned npm releases.
[Author-reference fidelity](Reference-fidelity.md) checks published LIVE/IVC scores
and separates numerical accuracy from subjective quality correlations.
It reports native alternatives and faster pixel-count paths alongside SSIM.js.
[The all-mode study](All-mode-optimization.md) adds independent scientific filters,
scalar/SIMD Canvas APIs, both grayscale conversions, and paired per-mode timings.
The candidate is not the fastest implementation across all workloads.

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
inputs/non-finite results, checks current versus 3.5.0 default means, verifies the two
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

`ssim.js@3.5.0` is the pinned development baseline. The candidate bundle, benchmark lock, timing harness, adapters, and fixture generator have SHA-256 hashes in [the raw report](benchmarks/comparison-node24.json).
Fixture generation/decoding source and exact adapter options are committed in
`benchmarks/competitors/`. Nothing from that private package ships with SSIM.js.

## Results

Median milliseconds per call. **Columns are different workloads; rows are different algorithms.**

<!-- COMPARISON_TABLE:START -->

| API / mode | tiny-ui | noise-256 | photo-jpeg | ui-1024 | noise-1024 | identical-1024 | ui-1080p |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SSIM.js candidate · author Gaussian | 0.375 | 7.333 | 17.363 | 15.150 | 18.880 | 17.846 | 30.346 |
| SSIM.js candidate · default | 0.068 | 1.308 | 4.867 | 7.060 | 6.695 | 6.768 | 15.517 |
| SSIM.js candidate · full resolution | 0.076 | 1.280 | 7.622 | 15.556 | 15.668 | 15.685 | 41.564 |
| SSIM.js candidate · Bezkrovny | 0.032 | 0.395 | 2.388 | 4.773 | 4.788 | 4.929 | 13.684 |
| SSIM.js candidate · Gaussian fast | 0.363 | 6.989 | 13.033 | 13.838 | 14.315 | 14.007 | 25.671 |
| SSIM.js candidate · Gaussian original | 0.700 | 15.757 | 25.514 | 25.235 | 25.289 | 25.983 | 44.011 |
| ssim-grey · RGBA adapter | 0.119 | 1.443 | 9.129 | 18.876 | 18.382 | 18.782 | 48.049 |
| ssim.js 3.5.0 · default | 0.840 | 13.970 | 62.338 | 78.082 | 77.489 | 84.564 | 307.561 |
| @blazediff/ssim · Gaussian | 0.607 | 10.214 | 31.012 | 49.252 | 46.589 | 48.029 | 131.034 |
| @blazediff/ssim · dense boxes | 0.207 | 2.771 | 18.858 | 38.481 | 38.326 | 35.358 | 99.453 |
| @blazediff/ssim · Hitchhiker default | 0.182 | 1.964 | 11.809 | 28.428 | 28.730 | 28.095 | 81.915 |
| @blazediff/ssim-native · Gaussian | 0.050 | 0.764 | 3.286 | 5.481 | 5.529 | 5.547 | 17.302 |
| @blazediff/ssim-native · dense boxes | 0.057 | 0.990 | 6.444 | 13.955 | 13.998 | 19.433 | 57.475 |
| @4bitlabs/ssim | 0.035 | 0.554 | 3.360 | 6.629 | 6.812 | 6.736 | 18.152 |
| image-ssim | 0.110 | 1.401 | 7.622 | 12.240 | 17.938 | 19.042 | 65.308 |
| pixelmatch · OKLab | 0.020 | 4.104 | 14.202 | 2.148 | 49.475 | 0.682 | 5.825 |
| @blazediff/core · pixelmatch adapter | 0.021 | 2.627 | 10.848 | 0.909 | 31.710 | 0.066 | 2.398 |

<!-- COMPARISON_TABLE:END -->

![Dense SSIM comparison](assets/comparison.svg)

### Interpretation

<!-- COMPARISON_SUMMARY:START -->

The candidate had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (54–63% less time on those wins).

Native Rust was faster than the candidate on **5/7 dense comparisons**.

With matching defaults and mean scores within 1e-12, the candidate was **10.7–19.8× faster than ssim.js 3.5.0** across these 7 fixtures.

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
- The candidate's full-resolution box means retain fixed-point quantization and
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
