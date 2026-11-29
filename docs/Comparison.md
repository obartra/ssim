# Image-comparison benchmarks

This report compares the local `4.0.0-next.0` candidate with pinned npm releases.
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
| SSIM.js candidate · default | 0.068 | 1.358 | 4.628 | 6.599 | 6.733 | 6.609 | 14.984 |
| SSIM.js candidate · full resolution | 0.073 | 1.329 | 7.792 | 15.760 | 16.232 | 15.287 | 41.393 |
| SSIM.js candidate · Bezkrovny | 0.029 | 0.399 | 2.577 | 4.865 | 4.795 | 4.789 | 13.881 |
| SSIM.js candidate · Gaussian fast | 0.363 | 7.130 | 12.647 | 13.655 | 14.493 | 14.027 | 26.201 |
| SSIM.js candidate · Gaussian original | 0.749 | 14.925 | 26.981 | 25.244 | 25.344 | 25.721 | 44.073 |
| ssim-grey · RGBA adapter | 0.135 | 1.539 | 9.339 | 19.654 | 20.400 | 19.640 | 49.339 |
| ssim.js 3.5.0 · default | 0.842 | 14.574 | 63.159 | 77.928 | 78.077 | 79.474 | 313.312 |
| @blazediff/ssim · Gaussian | 0.626 | 10.260 | 31.087 | 46.408 | 49.281 | 46.915 | 130.020 |
| @blazediff/ssim · dense boxes | 0.210 | 2.745 | 16.631 | 37.255 | 35.867 | 35.269 | 98.630 |
| @blazediff/ssim · Hitchhiker default | 0.183 | 2.029 | 12.189 | 27.833 | 27.500 | 27.363 | 78.238 |
| @blazediff/ssim-native · Gaussian | 0.054 | 0.800 | 3.264 | 5.868 | 5.905 | 5.738 | 18.342 |
| @blazediff/ssim-native · dense boxes | 0.054 | 0.948 | 6.274 | 15.200 | 15.057 | 14.009 | 57.015 |
| @4bitlabs/ssim | 0.039 | 0.563 | 3.475 | 6.844 | 6.899 | 6.988 | 18.490 |
| image-ssim | 0.103 | 1.305 | 7.568 | 12.597 | 21.257 | 17.453 | 49.226 |
| pixelmatch · OKLab | 0.025 | 4.277 | 14.724 | 2.230 | 52.096 | 0.697 | 6.182 |
| @blazediff/core · pixelmatch adapter | 0.025 | 2.686 | 11.205 | 1.006 | 31.834 | 0.068 | 2.460 |

<!-- COMPARISON_TABLE:END -->

![Dense SSIM comparison](assets/comparison.svg)

### Interpretation

<!-- COMPARISON_SUMMARY:START -->

The candidate had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (52–65% less time on those wins).

Native Rust was faster than the candidate on **6/7 dense comparisons**.

With matching defaults and mean scores within 1e-12, the candidate was **10.7–20.9× faster than ssim.js 3.5.0** across these 7 fixtures.

<!-- COMPARISON_SUMMARY:END -->

- Both candidate Gaussian modes are measured as well as Weber/Bezkrovny.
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
