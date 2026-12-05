# Image-comparison benchmarks

> Version note: the multi-algorithm measurements below are recorded historical
> evidence from the modernization study. Since 5.0.1, the public API supports only
> Gaussian and Weber; removed algorithms are available only as pinned private
> research fixtures. See [Algorithms](../Algorithms.md) and [Migration](../Migration.md).

This report compares the SSIM.js 4 with pinned npm releases.
[Author-reference fidelity](../Reference-fidelity.md) checks published LIVE/IVC scores
and separates numerical accuracy from subjective quality correlations.
It reports native alternatives and faster pixel-count paths alongside SSIM.js.
[The all-mode study](All-mode-optimization.md) adds independent scientific filters,
scalar/SIMD Canvas APIs, both grayscale conversions, and paired per-mode timings.
SSIM.js is not the fastest implementation across all workloads.

The README presents JavaScript comparisons for the library's Node/browser audience.
Its headline compares the current Gaussian default with the tested JavaScript
Gaussian peer, both score-only. This detailed report retains additional algorithms
and native measurements for engineering research. A native binding exposed through
an npm API belongs to a different deployment category from a pure JavaScript implementation.

## What a useful comparison should include

| Question                             | Evidence to report                                                                                                      | Current coverage                                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| How fast is the task?                | Complete decoded-input latency, output type, distributions and runtime/device                                           | Three-round Node repeated-pair results below; browser results have separate snapshots                                              |
| What happens with new images?        | Changing both inputs, stable reference with changing comparisons, repeated-pair control; count required reference setup | Separate [changing-image study](../Rust-changing-images.md); not a full changing-image run of every JS peer                           |
| What does deployment cost?           | Minified/gzip size, runtime dependencies, initialization, copying and peak memory                                       | [Core size](../bundle-size.json) and zero dependencies measured; comparative startup/peak-memory/bundle costs remain unmeasured       |
| Is it faithful SSIM?                 | Local weights, stride, scale, preprocessing, pooling, precision, published and analytical references                    | [Reference fidelity](../Reference-fidelity.md); speed alone does not establish equivalence                                            |
| Does it detect the intended problem? | Held-out misses/false alarms, localization, human-rating agreement or duplicate acceptance errors                       | [Controlled applications](../Applications.md) and LIVE/IVC ratings; real-site defects and hard duplicate negatives remain future work |

Keep Gaussian SSIM, dense uniform windows, sparse blocks and thresholded pixel
counts in distinct comparison families. A no-map fast path answers a different
output requirement from a requested local map; publish each output contract
explicitly. For user-facing performance claims, match score-only APIs when available.
The recorded full-map rows remain useful for consumers who need maps and are
identified as such. Cold imports, decoding, DOM/Canvas readback, native/WASM setup,
transfer and warmed comparison should be measured separately before making
end-to-end application claims. The application probes are quality experiments,
not a cross-library throughput ranking between raw and encoded-image APIs.

For current score-only JavaScript versus exact SIMD research and native Rust,
see the separate [changing-image comparison](../Rust-changing-images.md). It measures
both images changing, a stable reference, repeated pairs and rotating buffers with
identical pixels. All timings are the project’s own runs of the pinned implementations;
the changing-pair workload is primary. It avoids treating a reference-reuse result
as representative of every comparison.

[Measured applications](../Applications.md) evaluates planted screenshot defects,
aligned duplicate verification and JPEG size/quality selection. It adds ODiff,
Resemble.js and looks-same with separate calibration/evaluation content, and
distinguishes task utility from raw throughput or author-reference fidelity.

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
inputs/non-finite results, checks explicit Weber versus the 3.5.0 default and verifies the v5 default against the author profile, verifies the two
pixel-counter adapters agree, and checks the related block-score implementations.

## Environment and versions

<!-- COMPARISON_ENV:START -->

| Property    | Value                           |
| ----------- | ------------------------------- |
| node        | v24.22.3                        |
| platform    | linux                           |
| arch        | x64                             |
| cpu         | AMD EPYC 9V74 80-Core Processor |
| logicalCpus | 5                               |

<!-- COMPARISON_ENV:END -->

<!-- COMPARISON_VERSIONS:START -->

| Package                     | Pinned version |
| --------------------------- | -------------- |
| `@blazediff/ssim`           | 2.0.0          |
| `@blazediff/ssim-native`    | 6.2.1          |
| `@4bitlabs/ssim`            | 1.0.1          |
| `image-ssim`                | 0.2.0          |
| `pixelmatch`                | 8.0.0          |
| `@blazediff/core`           | 2.0.3          |
| `ssim-grey`                 | 0.1.0          |
| `@dannadori/image-score-js` | 1.0.13         |

<!-- COMPARISON_VERSIONS:END -->

`ssim.js@3.5.0` is the pinned development baseline. SSIM.js bundle, benchmark lock, timing harness, adapters, and fixture generator have SHA-256 hashes in [the raw report](../benchmarks/comparison-node24.json).
Fixture generation/decoding source and exact adapter options are committed in
`benchmarks/competitors/`. Nothing from that private package ships with SSIM.js.

## Results

Median milliseconds per call. **Columns are different workloads; rows are different algorithms.**

<!-- COMPARISON_TABLE:START -->

| API / mode                              | tiny-ui | noise-256 | photo-jpeg | ui-1024 | noise-1024 | identical-1024 | ui-1080p |
| --------------------------------------- | ------: | --------: | ---------: | ------: | ---------: | -------------: | -------: |
| SSIM.js · default author Gaussian score |   0.238 |     4.336 |     13.792 |  11.895 |     15.189 |         13.870 |   24.757 |
| SSIM.js · author Gaussian               |   0.232 |     4.495 |     13.432 |  11.756 |     15.101 |         14.161 |   24.560 |
| SSIM.js · Weber (3.x-compatible)        |   0.070 |     1.309 |      4.627 |   6.565 |      6.551 |          6.547 |   14.823 |
| SSIM.js · full resolution               |   0.071 |     1.414 |      8.048 |  16.437 |     15.628 |         15.688 |   43.316 |
| SSIM.js · Bezkrovny                     |   0.029 |     0.396 |      2.370 |   4.776 |      4.793 |          4.807 |   13.401 |
| SSIM.js · Gaussian fast                 |   0.366 |     6.891 |     12.822 |  14.161 |     13.664 |         13.502 |   24.841 |
| SSIM.js · Gaussian original             |   0.727 |    14.526 |     25.366 |  24.991 |     24.609 |         24.259 |   41.493 |
| ssim-grey · RGBA adapter                |   0.119 |     1.510 |      9.132 |  20.528 |     18.914 |         18.721 |   47.913 |
| ssim.js 3.5.0 · default                 |   0.829 |    13.317 |     62.323 |  77.803 |     78.132 |         80.587 |  298.275 |
| @blazediff/ssim · Gaussian              |   0.604 |    10.011 |     29.519 |  44.407 |     46.012 |         46.959 |  122.676 |
| @blazediff/ssim · dense boxes           |   0.205 |     2.587 |     16.070 |  34.574 |     34.693 |         33.998 |   94.416 |
| @blazediff/ssim · Hitchhiker default    |   0.176 |     1.948 |     12.061 |  25.375 |     25.831 |         24.963 |   82.187 |
| @blazediff/ssim-native · Gaussian       |   0.051 |     0.774 |      3.219 |   5.996 |      6.085 |          6.568 |   18.872 |
| @blazediff/ssim-native · dense boxes    |   0.056 |     0.948 |      6.081 |  13.755 |     14.069 |         19.376 |   55.562 |
| @4bitlabs/ssim                          |   0.034 |     0.543 |      3.303 |   6.598 |      6.541 |          6.522 |   17.643 |
| image-ssim                              |   0.102 |     1.411 |      6.916 |  12.007 |     25.403 |         13.990 |   55.154 |
| pixelmatch · OKLab                      |   0.022 |     3.976 |     13.938 |   2.146 |     47.551 |          0.664 |    5.693 |
| @blazediff/core · pixelmatch adapter    |   0.020 |     2.600 |     10.887 |   0.872 |     30.412 |          0.065 |    2.376 |

<!-- COMPARISON_TABLE:END -->

![Dense SSIM comparison](../assets/comparison.svg)

### Interpretation

<!-- COMPARISON_SUMMARY:START -->

SSIM.js had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (45–66% less time on those wins).

Native Rust was faster than SSIM.js on **5/7 dense comparisons**.

With explicit Weber settings and mean scores within 1e-12, SSIM.js was **10.2–20.1× faster than ssim.js 3.5.0** across these 7 fixtures.

<!-- COMPARISON_SUMMARY:END -->

- The canonical author Gaussian profile and both legacy Gaussian modes are
  measured as well as Weber/Bezkrovny.
  The Gaussian APIs automatically downsample; the dense box APIs in the table do not.
  Comparing their times as if they evaluated the same number/type of windows would
  be misleading. JS/native Gaussian and box implementations also use different precision.
- Bezkrovny and the two related block libraries examine non-overlapping windows.
  Their grayscale/alpha handling, precision, variance normalization, and edge behavior
  differ. The Bezkrovny mode returns a numeric map; the others return pooled scores.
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

## Default Gaussian timing

<!-- AUTHOR_PERFORMANCE:START -->

JavaScript Gaussian SSIM, including normal preparation and score calculation:

| Implementation               | 256×256 noise | 1024×768 local edit | 1920×1080 local edit |
| ---------------------------- | ------------: | ------------------: | -------------------: |
| SSIM.js default · score only |       4.34 ms |            11.89 ms |             24.76 ms |
| BlazeDiff JS · score only    |      10.01 ms |            44.41 ms |            122.68 ms |

The current default is **2.14–4.96× faster** than the measured BlazeDiff JS Gaussian path across all seven fixtures.
See the recorded configurations and workload limits below.

<!-- AUTHOR_PERFORMANCE:END -->

## Comparison families

<!-- COMPARISON:START -->

The broader JavaScript comparison separates three metric families:

| Family               | JavaScript implementations measured                                                 | Output / work                                               |
| -------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Gaussian SSIM        | SSIM.js, BlazeDiff JS                                                               | Dense weighted windows; default score-only calls above      |
| Uniform / block SSIM | SSIM.js Weber/Bezkrovny, ssim-grey, 4bitlabs, image-ssim, BlazeDiff JS box variants | Dense or non-overlapping windows; maps and pooling differ   |
| Pixel differences    | pixelmatch, BlazeDiff core                                                          | Thresholded color-difference counts and anti-alias handling |

Fewer windows or a pixel count changes the comparison contract. Compare timings within the required task, and evaluate detection quality separately.

<!-- COMPARISON:END -->
