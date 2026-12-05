# Precision and performance exploration

Recorded 2026-11-29T21:27:51.870Z. This is a frozen research study against the full-map baseline at commit `804eb56` (bundle `ed1d0fa3`). The complete study is preserved on local branch `research/precision-study`. A subsequent change makes public maps opt-in; these timings remain scoped to the recorded full-map baseline.

The strongest measured exact ordinary-number-map configuration on this host is **wasm-indexed64** (1.00–2.28× across the seven fixtures). This ranking uses the geometric mean of per-fixture speedups, not a universal performance guarantee. Owned typed maps, score-only output and fixed references are separate contracts below. All exact variants retain the current published-author precision; approximations are unnecessary to obtain the demonstrated exact-result gains.

## What was tested

25 configurations on seven existing comparison fixtures, using 3 isolated Node processes per configuration and rotating process order. Each process performs eight warmups and twelve batched samples per fixture; medians combine all 36 samples. Input hashes, raw samples, setup/first-call times and source fingerprints are retained in [timing data](../benchmarks/precision/results/timing.json). Fixed-profile input/options checks, preparation, filtering, pooling and owned output are included. Imports, input decoding and file reads are excluded. Cached-reference and resident-input rows do less per-call work by explicit API design; they are not drop-in one-off comparisons.

Accuracy uses all 1167 author-published LIVE/IVC records plus 20 synthetic flat, near-flat, impulse and contrast-reversal pairs and 7 benchmark pairs, including factor-3 scaling, checking complete maps and input mutation. The frozen current JavaScript default is the map oracle; independent published values are the mean-score oracle. The 16,777,216 byte RGB combinations were also checked separately for exact LUT/rounding agreement. See [accuracy data](../benchmarks/precision/results/accuracy.json) and the recorded build flags.

These are fixed-default prototypes: 11-pixel Gaussian, sigma 1.5, default constants, MATLAB gray and Wang scaling. They do not implement the complete public options/error contract. Any public integration needs fallback/custom-option handling and further compatibility checks.

## Impact and precision

Speed above 1× is faster. Bounds below are observed maxima on the evaluated data, not universal error guarantees.

| Experiment            | Warm speed vs study full-map baseline | Largest mean drift | Largest local-map drift | Output / workload                  |
| --------------------- | ------------------------------------: | -----------------: | ----------------------: | ---------------------------------- |
| baseline              |                            1.00–1.00× |                  0 |                       0 | fresh numeric map                  |
| fused-prepare         |                            0.79–1.03× |                  0 |                       0 | fresh numeric map                  |
| unrolled11            |                            0.88–1.10× |                  0 |                       0 | fresh numeric map                  |
| combined              |                            0.83–1.15× |                  0 |                       0 | fresh numeric map                  |
| workspace             |                            0.85–1.17× |                  0 |                       0 | fresh numeric map                  |
| score-only            |                            0.88–1.15× |                  0 |                       — | score only                         |
| typed-map             |                            0.89–1.18× |                  0 |                       0 | fresh Float64 map                  |
| mixed-rows            |                            0.88–1.10× |            1.02e-5 |                 9.43e-5 | fresh numeric map                  |
| mixed-inputs          |                            0.88–1.16× |           4.30e-10 |                 1.06e-7 | fresh numeric map                  |
| mixed-both            |                            0.88–1.14× |            1.02e-5 |                 9.43e-5 | fresh numeric map                  |
| truncated9            |                            0.92–1.39× |            2.47e-2 |                 3.54e-1 | fresh numeric map                  |
| cached-reference      |                            1.51–2.15× |                  0 |                       0 | fixed reference, fresh map         |
| cached-score          |                            1.58–2.37× |                  0 |                       — | fixed reference, score only        |
| wasm-scalar64         |                            0.85–1.24× |                  0 |                       0 | fresh numeric map                  |
| wasm-simd64           |                            0.90–1.52× |                  0 |                       0 | fresh numeric map                  |
| wasm-indexed64        |                            1.00–2.28× |                  0 |                       0 | fresh numeric map                  |
| wasm-score64          |                            1.06–2.58× |                  0 |                       — | score only                         |
| wasm-typed64          |                            1.03–2.37× |                  0 |                       0 | fresh Float64 map                  |
| wasm-resident64       |                            0.97–1.55× |                  0 |                       0 | resident WASM inputs, fresh map    |
| wasm-simd32           |                            0.92–1.68× |            1.97e-5 |                 5.43e-4 | fresh numeric map                  |
| wasm-score32          |                            1.10–3.51× |            1.97e-5 |                       — | score only                         |
| wasm-cached64         |                            1.67–2.28× |                  0 |                       0 | fixed reference, fresh numeric map |
| wasm-cached-indexed64 |                            1.95–3.59× |                  0 |                       0 | fixed reference, fresh numeric map |
| wasm-cached-typed64   |                            1.99–3.58× |                  0 |                       0 | fixed reference, fresh Float64 map |
| wasm-cached-score64   |                            1.99–4.11× |                  0 |                       — | fixed reference, score only        |

All exact configurations (baseline, fused-prepare, unrolled11, combined, workspace, score-only, typed-map, cached-reference, cached-score, wasm-scalar64, wasm-simd64, wasm-indexed64, wasm-score64, wasm-typed64, wasm-resident64, wasm-cached64, wasm-cached-indexed64, wasm-cached-typed64, wasm-cached-score64) produced bit-identical mean scores and all available map values on the evaluated pairs. Their maximum published-author error is 8.17e-14, inherited from the current implementation. Score-only rows cannot establish map equality because they do not return a map.

The data separates several numerical choices: mixed-inputs stores fractional downsampled samples as Float32; mixed-rows rounds horizontal moment rows; mixed-both does both. SIMD32 uses Float32 prepared samples, weights, moments and local arithmetic with Float64 mean accumulation. Truncated9 renormalizes nine taps, keeping the original 11-window centers/output geometry, so its differences reflect support changes rather than extra output locations.

## Absolute warm timings

| Experiment            | 256×256 noise | 1024×768 UI | 1080p UI |
| --------------------- | ------------: | ----------: | -------: |
| baseline              |       4.57 ms |    12.33 ms | 25.61 ms |
| fused-prepare         |       4.44 ms |    14.10 ms | 29.16 ms |
| unrolled11            |       4.57 ms |    13.03 ms | 25.77 ms |
| combined              |       4.43 ms |    14.81 ms | 28.87 ms |
| workspace             |       4.28 ms |    13.80 ms | 30.11 ms |
| score-only            |       4.31 ms |    13.92 ms | 29.19 ms |
| typed-map             |       4.28 ms |    13.58 ms | 28.68 ms |
| mixed-rows            |       4.28 ms |    13.98 ms | 29.02 ms |
| mixed-inputs          |       4.46 ms |    13.98 ms | 29.16 ms |
| mixed-both            |       4.30 ms |    13.99 ms | 28.68 ms |
| truncated9            |       3.30 ms |    12.57 ms | 27.97 ms |
| cached-reference      |       2.42 ms |     7.35 ms | 14.95 ms |
| cached-score          |       2.12 ms |     6.95 ms | 13.96 ms |
| wasm-scalar64         |       4.46 ms |    13.22 ms | 30.10 ms |
| wasm-simd64           |       3.47 ms |    11.96 ms | 28.31 ms |
| wasm-indexed64        |       2.13 ms |    10.03 ms | 25.61 ms |
| wasm-score64          |       1.77 ms |     9.76 ms | 24.23 ms |
| wasm-typed64          |       1.92 ms |     9.62 ms | 24.75 ms |
| wasm-resident64       |       3.52 ms |    11.69 ms | 26.53 ms |
| wasm-simd32           |       3.00 ms |    11.49 ms | 27.81 ms |
| wasm-score32          |       1.30 ms |     8.83 ms | 23.19 ms |
| wasm-cached64         |       2.71 ms |     7.09 ms | 15.36 ms |
| wasm-cached-indexed64 |       1.40 ms |     5.52 ms | 13.14 ms |
| wasm-cached-typed64   |       1.28 ms |     5.17 ms | 12.84 ms |
| wasm-cached-score64   |       1.11 ms |     5.08 ms | 12.89 ms |

![Measured exact-result alternatives with different ownership and reuse contracts](assets/precision-speed.svg)

The baseline is remeasured in this experiment; do not divide timings from earlier studies to claim before/after speedups. Shared-host load, GC and JIT behavior affect results.

## How the changes combine

```mermaid
flowchart TD
  A[Author-reference Gaussian] --> B[Fused preparation and reusable workspace]
  B --> C[Float64 SIMD]
  C --> D[Indexed number-array map]
  C --> E[Owned Float64 map]
  C --> F[Score only]
  C --> G[Cache reference pixels and two moments]
  G --> H[Indexed number-array map]
  G --> I[Owned Float64 map]
  G --> J[Score only]
```

- **combined** = fused MATLAB/box preparation + statically unrolled 11-tap filtering + mean accumulation during map creation.
- **workspace** adds reusable prepared-image and moment buffers, while returning a fresh number array. **typed-map** adds a fresh owned Float64Array; **score-only** omits the returned map. Buffer reuse never permits overwriting a previously returned result.
- **cached-reference** additionally stores immutable prepared reference samples and their two filtered moments. Every comparison still prepares the new image and recomputes its three changing moments. **cached-score** combines that with score-only output. Reference setup and cache storage are reported separately.
- **wasm-simd64** combines a persistent instance, reusable linear memory, fused preparation and explicit two-lane Float64 SIMD. Both RGBA copies and conversion to an owned JavaScript number array are timed. **wasm-typed64** instead copies to an owned Float64Array; **wasm-score64** returns the scalar only.
- **wasm-indexed64** retains the ordinary number-array output but uses indexed readback instead of iterator-based Array.from conversion. **wasm-cached-indexed64** adds reference caching. This adapter change preserves the mathematical calculation and the output type.
- **wasm-cached64**, **wasm-cached-typed64** and **wasm-cached-score64** add prepared-reference/two-moment caching to the actual Float64 SIMD implementation. Their combined gains are measured directly; individual speedup factors must not be multiplied.
- **wasm-resident64** removes repeated RGBA copies for already-resident, unchanged input buffers. This is a diagnostic for a different input contract, not the ordinary caller-buffer API.

Cached JS uses approximately one prepared Float64 reference plane plus two Float64 filtered planes, in addition to transient workspace. WASM memory holds input copies, prepared samples, scratch, optional caches and output, grows by pages, and persists at its high-water mark. This exchanges allocation/GC pressure for retained memory. Async concurrency and changing references require independent contexts or explicit invalidation.

## When only the final score matters

The user's preferred direction is to prioritize the mean score and make ancillary output optional. The exact score-only paths evaluate all the same local windows and pool in the same order; they do not sample fewer windows or approximate SSIM. Omitting the map avoids allocating/writing/copying its output. The prototype still needs moment scratch buffers to calculate the score.

| Score-only configuration | 256×256 noise | 1080p UI | Largest mean drift |
| ------------------------ | ------------: | -------: | -----------------: |
| score-only               |       4.31 ms | 29.19 ms |                  0 |
| cached-score             |       2.12 ms | 13.96 ms |                  0 |
| wasm-score64             |       1.77 ms | 24.23 ms |                  0 |
| wasm-cached-score64      |       1.11 ms | 12.89 ms |                  0 |
| wasm-score32             |       1.30 ms | 23.19 ms |            1.97e-5 |

Keeping the familiar result object with `mssim` while making `ssim_map` opt-in can preserve score consumers. Changing the scalar result's wrapper or removing a tiny timing field is unlikely to deliver the gains associated with removing a large map. Map generation should remain available for diagnostics and internal full-map validation. The JavaScript score-only prototype also combines a different preparer/filter and regresses on some fixtures; its numbers do not isolate the cost of dropping a map alone. The matched SIMD full-map versus score-only rows show the actual combined implementation tradeoff. No public API/default is changed by this research.

## Initialization and payload

| WASM configuration | Raw bytes | Gzip bytes | First-fixture setup median | First call median |
| ------------------ | --------: | ---------: | -------------------------: | ----------------: |
| wasm-scalar64      |      5113 |       2154 |                    1.22 ms |           1.31 ms |
| wasm-simd64        |      5683 |       2672 |                    1.27 ms |           1.32 ms |
| wasm-simd32        |      9448 |       4071 |                    1.64 ms |           1.60 ms |
| wasm-cached64      |     11788 |       5447 |                    2.12 ms |           4.53 ms |

WASM compile/instantiate and cache setup are outside warm timings and separately recorded. First call includes initial scratch/memory growth. Input file fetching and network transfer are not measured. A few tiny one-off comparisons may not amortize these costs. The compiler is Clang 19.1.7, with no fast-math and floating-point contraction disabled; scalar vectorization is disabled for the scalar control. The optional WASM prototypes are absent from the npm consumer package.

## Browser checks and timing

| Engine                | Experiment            | Speed range vs engine baseline | Largest synthetic map drift |
| --------------------- | --------------------- | -----------------------------: | --------------------------: |
| chromium 159.0.8154.6 | workspace             |                     0.98–1.01× |                           0 |
| chromium 159.0.8154.6 | typed-map             |                     0.92–0.99× |                           0 |
| chromium 159.0.8154.6 | cached-reference      |                     1.54–1.73× |                           0 |
| chromium 159.0.8154.6 | wasm-simd64           |                     1.46–1.58× |                           0 |
| chromium 159.0.8154.6 | wasm-indexed64        |                     1.87–2.30× |                           0 |
| chromium 159.0.8154.6 | wasm-typed64          |                     1.97–2.25× |                           0 |
| chromium 159.0.8154.6 | wasm-score64          |                     2.05–2.42× |                           0 |
| chromium 159.0.8154.6 | wasm-cached-typed64   |                     3.39–3.45× |                           0 |
| chromium 159.0.8154.6 | wasm-cached-indexed64 |                     3.50–3.69× |                           0 |
| chromium 159.0.8154.6 | wasm-cached-score64   |                     3.75–4.04× |                           0 |
| firefox 159.0         | workspace             |                     1.00–1.33× |                           0 |
| firefox 159.0         | typed-map             |                     1.14–1.50× |                           0 |
| firefox 159.0         | cached-reference      |                     1.60–2.00× |                           0 |
| firefox 159.0         | wasm-simd64           |                     1.78–2.00× |                           0 |
| firefox 159.0         | wasm-indexed64        |                     1.81–2.48× |                           0 |
| firefox 159.0         | wasm-typed64          |                     2.67–3.00× |                           0 |
| firefox 159.0         | wasm-score64          |                     2.67–3.43× |                           0 |
| firefox 159.0         | wasm-cached-typed64   |                     3.84–4.57× |                           0 |
| firefox 159.0         | wasm-cached-indexed64 |                     4.00–4.80× |                           0 |
| firefox 159.0         | wasm-cached-score64   |                     4.57–5.65× |                           0 |
| webkit 27.2           | workspace             |                     1.50–2.10× |                           0 |
| webkit 27.2           | typed-map             |                     1.41–2.10× |                           0 |
| webkit 27.2           | cached-reference      |                     2.25–4.00× |                           0 |
| webkit 27.2           | wasm-simd64           |                     1.00–1.75× |                           0 |
| webkit 27.2           | wasm-indexed64        |                     1.33–2.10× |                           0 |
| webkit 27.2           | wasm-typed64          |                     1.20–2.00× |                           0 |
| webkit 27.2           | wasm-score64          |                     1.50–2.00× |                           0 |
| webkit 27.2           | wasm-cached-typed64   |                     2.00–3.50× |                           0 |
| webkit 27.2           | wasm-cached-indexed64 |                     2.00–3.50× |                           0 |
| webkit 27.2           | wasm-cached-score64   |                     2.40–3.50× |                           0 |

Browser measurements use three rotated rounds, eight warmups and twelve batched samples per round (8-ms target, at most 32 calls/sample), with a fresh page per implementation per round on synthetic 64/256/513-sized images. Very small timer-resolution-sensitive cases are retained in raw data and excluded from the speed-range table. Node accuracy covers the full author corpus; browser checks cover the stated synthetic fixtures, not the full corpus or actual Safari. They are library-kernel tests, not a visual demo review.

## Recommendation

Prioritize measured exact variants for the ordinary API. Reusable contexts, fixed-reference caching, typed maps and score-only calls are distinct ergonomic/API decisions with different ownership and setup costs. Float64 SIMD can be evaluated as an opt-in asset with a synchronous JavaScript fallback. Approximate variants need explicit tolerances for both mean and map error and application-level threshold review; average accuracy or speed alone is insufficient. Keep the author-faithful default free of silent support/precision changes.

## Reproduce

From the source checkout, with the built baseline and existing development dependencies:

```sh
node benchmarks/precision/check.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

The WebKit wrapper variables are only for this host; ordinary environments use installed Playwright engines. Regenerating kernels or rebuilding WASM changes source fingerprints and requires new validation/measurements. Use `generate.mjs` and `build-wasm.mjs`, with `SSIM_CLANG` and `SSIM_WASM_LD` pointing to a Clang/wasm-ld toolchain; no system install or production dependency is required. All work is local; nothing was pushed or published.
