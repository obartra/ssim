# Image-comparison benchmarks

This report compares the local `4.0.0-next.0` candidate with pinned npm releases.
It reports native alternatives and faster pixel-count paths alongside SSIM.js.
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

| Property    | Value                           |
| ----------- | ------------------------------- |
| node        | v24.22.3                        |
| platform    | linux                           |
| arch        | x64                             |
| cpu         | AMD EPYC 9V74 80-Core Processor |
| logicalCpus | 5                               |

<!-- COMPARISON_ENV:END -->

<!-- COMPARISON_VERSIONS:START -->

| Package                  | Pinned version |
| ------------------------ | -------------- |
| `@blazediff/ssim`        | 2.0.0          |
| `@blazediff/ssim-native` | 6.2.1          |
| `@4bitlabs/ssim`         | 1.0.1          |
| `image-ssim`             | 0.2.0          |
| `pixelmatch`             | 8.0.0          |
| `@blazediff/core`        | 2.0.3          |

<!-- COMPARISON_VERSIONS:END -->

`ssim.js@3.5.0` is the pinned development baseline. The candidate bundle and
benchmark lock have SHA-256 hashes in [the raw report](benchmarks/comparison-node24.json).
Fixture generation/decoding source and exact adapter options are committed in
`benchmarks/competitors/`. Nothing from that private package ships with SSIM.js.

## Results

Median milliseconds per call. **Columns are different workloads; rows are different algorithms.**

<!-- COMPARISON_TABLE:START -->

| API / mode                           | tiny-ui | noise-256 | photo-jpeg | ui-1024 | noise-1024 | identical-1024 | ui-1080p |
| ------------------------------------ | ------: | --------: | ---------: | ------: | ---------: | -------------: | -------: |
| SSIM.js candidate · default          |   0.098 |     2.182 |      9.094 |  14.252 |     14.003 |         13.890 |   35.169 |
| SSIM.js candidate · full resolution  |   0.099 |     2.187 |     12.905 |  26.270 |     26.515 |         27.409 |   75.670 |
| SSIM.js candidate · Bezkrovny        |   0.036 |     0.881 |      5.068 |  10.071 |     10.171 |         10.411 |   28.663 |
| ssim.js 3.5.0 · default              |   0.826 |    13.697 |     61.257 |  77.553 |     75.601 |         75.190 |  293.773 |
| @blazediff/ssim · Gaussian           |   0.628 |     9.977 |     29.000 |  45.125 |     43.846 |         43.318 |  123.459 |
| @blazediff/ssim · dense boxes        |   0.209 |     2.671 |     16.685 |  35.546 |     35.637 |         35.372 |   98.425 |
| @blazediff/ssim · Hitchhiker default |   0.194 |     2.017 |     12.527 |  28.082 |     28.366 |         28.455 |   81.098 |
| @blazediff/ssim-native · Gaussian    |   0.051 |     0.768 |      3.250 |   6.254 |      6.409 |          6.337 |   19.518 |
| @blazediff/ssim-native · dense boxes |   0.053 |     0.914 |      6.082 |  13.658 |     14.090 |         14.057 |   58.143 |
| @4bitlabs/ssim                       |   0.038 |     0.565 |      3.350 |   6.772 |      6.740 |          6.654 |   18.211 |
| image-ssim                           |   0.103 |     1.369 |      7.459 |  11.866 |     19.711 |         14.756 |   47.014 |
| pixelmatch · OKLab                   |   0.017 |     4.251 |     15.245 |   2.180 |     49.416 |          0.674 |    5.774 |
| @blazediff/core · pixelmatch adapter |   0.029 |     2.640 |     10.778 |   0.896 |     31.264 |          0.069 |    2.393 |

<!-- COMPARISON_TABLE:END -->

![Dense SSIM comparison](assets/comparison.svg)

### Interpretation

<!-- COMPARISON_SUMMARY:START -->

The candidate had lower median latency than the tested BlazeDiff JS dense-box path on **7/7 fixtures** (18–52% less time on those wins).

Native Rust was faster than the candidate on **7/7 dense comparisons**.

With matching defaults and exact mean scores, the candidate was **5.4–8.4× faster than ssim.js 3.5.0** across these 7 fixtures.

<!-- COMPARISON_SUMMARY:END -->

- The Gaussian APIs automatically downsample; the dense box APIs in the table do not.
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
