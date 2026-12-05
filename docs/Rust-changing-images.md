# Rust comparison with changing images

Measured 2026-11-29T22:17:59.913Z on AMD EPYC 9V74 80-Core Processor, v24.22.3, linux/x64. These are the project’s own API measurements of @blazediff/ssim-native@6.2.1 and the current SSIM.js JavaScript/exact research implementations, not numbers copied from library authors. The pinned Rust native binding is required; its binary hash is recorded.

## Primary case: both images change

Every call rotates to another of eight independently allocated, predecoded pairs. Within each pair, the same color shift is applied to both original inputs, retaining their original local-edit/compression differences. Each pair's contents differ from the next pair. The 1080p pool occupies about 126 MiB. This is a finite rotating working set, not an infinite unique-image stream or a guarantee of cold hardware caches.

Reference-context variants rebuild reference preparation and two Gaussian moment fields **inside the timed call** whenever the reference changes. No saved score or old reference statistics can be used for the new pair.

| Workload       | Current JS | JS reference context | Exact SIMD | Exact SIMD reference context | Rust Gaussian |
| -------------- | ---------: | -------------------: | ---------: | ---------------------------: | ------------: |
| tiny-ui        |    0.24 ms |              0.24 ms |    0.11 ms |                      0.14 ms |       0.05 ms |
| noise-256      |    4.27 ms |              3.91 ms |    1.87 ms |                      2.46 ms |       0.78 ms |
| photo-jpeg     |   11.86 ms |             10.90 ms |    5.87 ms |                      6.66 ms |       1.81 ms |
| ui-1024        |   11.76 ms |             13.41 ms |    9.69 ms |                     10.49 ms |       2.86 ms |
| noise-1024     |   15.53 ms |             13.36 ms |    9.74 ms |                     10.66 ms |       2.83 ms |
| identical-1024 |   15.12 ms |             13.60 ms |    9.68 ms |                     10.54 ms |       2.73 ms |
| ui-1080p       |   24.43 ms |             28.37 ms |   24.09 ms |                     26.77 ms |       8.52 ms |

Exact uncached SIMD wins 0/7 fixtures against Rust (2.07–3.55× Rust's latency). The reference-context version with its rebuild cost wins 0/7 (2.67–3.86× Rust's latency). A cached-reference gain from another workload is not a universal speedup for arbitrary new pairs.

## Separate workflow: stable reference, changing comparison

The original reference remains fixed; each comparison image has a different small local edit. Cached implementations own prepared reference samples and two filtered fields. They still prepare the new comparison and recompute its three changing fields on every call. One-time reference construction is excluded from warm timing and recorded in the raw setup samples. The Rust public API used here does not expose a corresponding prepared-reference context, so its normal API is called every time.

| Workload       | Current JS | JS reference context | Exact SIMD | Exact SIMD reference context | Rust Gaussian |
| -------------- | ---------: | -------------------: | ---------: | ---------------------------: | ------------: |
| tiny-ui        |    0.22 ms |              0.12 ms |    0.10 ms |                      0.07 ms |       0.05 ms |
| noise-256      |    4.16 ms |              2.69 ms |    1.73 ms |                      1.11 ms |       0.77 ms |
| photo-jpeg     |   11.96 ms |              6.39 ms |    5.80 ms |                      3.28 ms |       1.82 ms |
| ui-1024        |   11.33 ms |              7.51 ms |    9.75 ms |                      5.15 ms |       2.67 ms |
| noise-1024     |   14.71 ms |              6.82 ms |    9.87 ms |                      5.22 ms |       2.72 ms |
| identical-1024 |   13.65 ms |              6.76 ms |    9.49 ms |                      5.18 ms |       2.79 ms |
| ui-1080p       |   24.56 ms |             14.21 ms |   24.51 ms |                     12.42 ms |       8.89 ms |

Exact cached SIMD wins 0/7 fixtures against Rust (1.39–1.93× Rust's latency). This is a conditional workflow benefit requiring a stable reference, not the primary default-API claim.

## Controls and interpretation

The same-pair control repeatedly supplies the original pair and the same buffers:

| Workload       | Current JS | JS reference context | Exact SIMD | Exact SIMD reference context | Rust Gaussian |
| -------------- | ---------: | -------------------: | ---------: | ---------------------------: | ------------: |
| tiny-ui        |    0.31 ms |              0.16 ms |    0.10 ms |                      0.07 ms |       0.05 ms |
| noise-256      |    4.30 ms |              2.16 ms |    1.78 ms |                      1.09 ms |       0.78 ms |
| photo-jpeg     |   12.09 ms |              5.58 ms |    5.62 ms |                      3.17 ms |       3.16 ms |
| ui-1024        |   12.06 ms |              6.92 ms |    9.63 ms |                      5.16 ms |       5.48 ms |
| noise-1024     |   15.32 ms |              7.03 ms |    9.54 ms |                      5.06 ms |       5.61 ms |
| identical-1024 |   14.41 ms |              6.84 ms |    9.95 ms |                      5.11 ms |       5.58 ms |
| ui-1080p       |   26.50 ms |             14.19 ms |   24.51 ms |                     12.22 ms |      17.78 ms |

The rotating-buffer control copies the same original pixel contents into eight independent pairs of buffers. It helps distinguish data-address/locality effects from changed image contents. Reference contexts rebuild inside every call in this control too:

| Workload       | Current JS | JS reference context | Exact SIMD | Exact SIMD reference context | Rust Gaussian |
| -------------- | ---------: | -------------------: | ---------: | ---------------------------: | ------------: |
| tiny-ui        |    0.23 ms |              0.24 ms |    0.10 ms |                      0.14 ms |       0.05 ms |
| noise-256      |    4.29 ms |              4.00 ms |    1.75 ms |                      2.39 ms |       0.78 ms |
| photo-jpeg     |   12.05 ms |             10.72 ms |    5.76 ms |                      6.69 ms |       1.81 ms |
| ui-1024        |   12.17 ms |             13.39 ms |    9.68 ms |                     10.57 ms |       2.79 ms |
| noise-1024     |   15.02 ms |             13.39 ms |   10.00 ms |                     10.65 ms |       2.75 ms |
| identical-1024 |   13.86 ms |             13.28 ms |    9.69 ms |                     10.90 ms |       2.79 ms |
| ui-1080p       |   25.51 ms |             27.71 ms |   24.98 ms |                     25.63 ms |       7.84 ms |

Changing the pixels changes both locality and numerical workloads. Differences between modes must not be attributed solely to cache hits. The input pool generation, unique byte hashes and reference hashes are retained. An earlier exploratory pass shifted the two images independently; this final protocol preserves their local-edit relation and adds the identical-pixels/different-buffers control.

## What “warm” means

All implementations perform the comparison again on every timed call. Warm means code/instance/workspace setup has completed; it does not mean comparison results are memoized. Only the explicitly named reference contexts retain image-specific prepared data, and only the stable-reference mode benefits from retaining it across calls. Current public `ssim(a,b)` does not cache image results or reference statistics.

Three rounds use a fresh Node process per implementation/mode (60 processes, each running seven fixtures) and rotate process order. Each fixture has eight warmups, twelve samples per round, 8-ms target batches capped at 32, and GC outside the timer. Medians use all 36 samples. All rows are score-only, with the same original decoded RGBA bytes, nominal 11×11 Gaussian windows and default constants. Validation, preparation, ordinary input copies, filtering, pooling, allocations and required cache rebuilds are timed. Imports, decoding, pool generation and one-time setup are excluded. Recorded first-measured calls occur after correctness prechecks and are not cold-start measurements. Threading defaults are unchanged; these are wall times, not normalized CPU costs.

## Precision and independent checks

Every non-Rust implementation is checked against the current author-reference JavaScript score for every pair in the changing pools; the scores match bit for bit. Inputs are hashed before and after measurement. Raw sample medians and score-error aggregates are recomputed when producing this report. Source/binding hashes are checked before and after the run and again during report generation.

The pinned Rust public Gaussian pipeline differs in preprocessing/numerics and is not claimed to return identical SSIM scores. In the separate full 1,167-record published-score run, its maximum author-score error is 0.1213, versus 8.17e-14 for the SSIM.js author profile. That is a reference-fidelity measurement, not a claim about the Rust language or universal perceptual quality. Independent centered-moment, negative-score and analytic constant-image tests complement the published-value checks.

## Why 11×11 is specialized

The authors' MATLAB default is `fspecial('gaussian',11,1.5)`; see [the preserved reference](../assets/ssim/ssim.m#L98). Other window sizes remain valid parameters and are supported by the production JavaScript. Matching their published default results specifically requires the default configuration.

The research WASM kernels use fixed 11-tap loops/ring sizes to let the compiler specialize that common case without changing any weight or window location. The production JavaScript kernel is generic; the experimental JavaScript 11-tap unrolling was not promoted because it did not consistently improve performance. A shipped compiled fast path must retain a generic implementation/fallback for custom windows, constants and preprocessing. Reducing the window size to gain speed changes the comparison configuration rather than being a fidelity-neutral implementation optimization.

## Reproduce and inspect

```sh
node benchmarks/precision/rust-changing.mjs
node scripts/report-rust-changing.mjs
```

Use the existing repository/private comparison dependencies and built core. [Raw runs, byte hashes, scores and setup samples](../benchmarks/precision/results/rust-changing.json) contain all four modes and the exact source snapshot. `--quick` is a smoke check and cannot generate this report. The research implementations remain isolated; this work makes no runtime/API change and performs no remote writes.
