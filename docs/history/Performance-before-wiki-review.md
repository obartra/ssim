# Archived performance writeup

Historical snapshot before the wiki content audit. Use [current performance](../Performance.md)
and [reference fidelity](../Reference-fidelity.md) for the latest claims.
Relative links in the archived body are adjusted to its archive location.

---

# Performance and numerical precision

[Author-reference fidelity and throughput](../Reference-fidelity.md) is the latest
study; it adds the canonical Gaussian profile and independently published goldens.

For the latest follow-up across all four modes and both grayscale conversions, see
[All-mode optimization](../All-mode-optimization.md). The direct/rolling experiments
below retain their original bundle hashes and paired reports; they precede that
follow-up. Current multi-library results live in [Comparison](../Comparison.md).

For the current multi-library benchmark, input/method differences, raw samples, and
reproduction commands, see [Image-comparison benchmarks](../Comparison.md). The local
rolling-kernel numbers below are the earlier 2026-11-28 measurement.

Build, then run `npm run benchmark`. It compares the current ESM implementation
with pinned npm 3.5.0 using identical decoded RGBA fixtures and the default Weber
algorithm/window. Decoding is excluded; validation, preparation, allocation, and
comparison are included. Eight warmups precede sixteen measurements in rotating
execution order. These are medians on one shared cloud host, not portable
performance guarantees. Timing assertions stay out of correctness tests.

## Direct-moment and compact-plane rewrite

The next pass removes full-size JavaScript grayscale arrays. Aligned little-endian
RGBA views use packed integer luminance; other views use a portable byte loop.
All 16,777,216 RGB colors match the scalar formula. Retained downsample samples are
computed directly from RGBA, with reflection indices prepared once. Weber rounds
those samples once, uses byte planes, and avoids rounding on every entering/leaving
row read. Compensated row pooling removes one division per window; the SSIM
ratio uses one denominator product. Moment quantization is retained, with measured
last-bit differences documented in [Algorithms](../Algorithms.md).

Both Gaussian variants now evaluate five weighted moments directly. The separable
kernel retains only a window of horizontal-moment rows and hoists ring indices out
of the pixel loop. The direct two-dimensional variant retains its original weights
and arithmetic. Neither needs a MATLAB matrix API or intermediate squared/product
images. The old utility layer and its helper-only tests are removed.

A controlled before/after run compares this rewrite with the preceding local
candidate (`93958ce8…`), using eight warmups, sixteen rotating samples, identical
synthetic inputs, and an observed returned map. These are one-process measurements,
separate from the three-round isolated competitor report:

| Algorithm           | 256², no downsampling: before → after | 1024×768, automatic: before → after |
| ------------------- | ------------------------------------: | ----------------------------------: |
| Weber               |                        2.30 → 1.34 ms |                     14.70 → 8.20 ms |
| Gaussian `fast`     |                       17.91 → 6.87 ms |                    33.76 → 15.82 ms |
| Gaussian `original` |                      55.30 → 27.63 ms |                    80.97 → 36.03 ms |
| Bezkrovny           |                        0.97 → 0.41 ms |                     13.64 → 7.51 ms |

Full-resolution 1080p Weber falls from 80.07 to 38.62 ms in that run. Raw reports:
[Weber](../benchmarks/direct-weber-node24.json),
[fast](../benchmarks/direct-fast-node24.json),
[original](../benchmarks/direct-original-node24.json), and
[Bezkrovny](../benchmarks/direct-bezkrovny-node24.json).

Complete-call before/after checks also improve all twelve measured browser cases:

| Engine   | 1024×768 full resolution: before → after | 1080p automatic: before → after |
| -------- | ---------------------------------------: | ------------------------------: |
| Chromium |                           23.9 → 15.9 ms |                  25.1 → 17.2 ms |
| Firefox  |                               40 → 22 ms |                      52 → 25 ms |
| WebKit   |                               23 → 15 ms |                      22 → 19 ms |

[Browser samples and versions](../benchmarks/browser-optimization.json) record three
alternating rounds, twelve samples per round, and both bundle hashes. Browser timers
have different resolution; small-case ratios are less precise. This uses a shared
page per engine, not the isolated Node competitor protocol. There are no user-agent
branches or retained Node 6 performance folklore in the implementation.

Discarded probes included pre-filling/pushing the result array, narrow column
buffers, and fusing the vertical/horizontal update loops: their complete-call
measurements did not justify keeping them. The public map remains a number array.
The native comparison includes Float32 maps, different luminance/quantization,
and native SIMD; it does not prove all implementations compute identical scores.
The earlier direct-moment run won three of seven native comparisons, with Rust
winning four in that run. Its raw comparison is retained in commit `a2ea375`;
see the latest report for the current run. See [Comparison](../Comparison.md) for the exact workload limits.

Reproduce before/after checks with an archived dependency-free ESM bundle:

```sh
npm run benchmark -- --baseline /path/to/previous/index.mjs
npm run benchmark -- --baseline /path/to/previous/index.mjs --algorithm fast --compact
npm run benchmark:browser -- --baseline /path/to/previous/index.mjs --output /tmp/browser-results.json
```

At 1080p, unscaled grayscale planes occupy 4,147,200 bytes instead of two nominal
8-byte-per-number arrays (33,177,600 bytes). Automatic Weber preparation retains
259,200 grayscale bytes plus small coordinate tables instead of those full arrays.
These are logical buffer sizes, excluding input/output arrays, JS headers, decoder
memory, and peak RSS. Rolling moment storage remains O(width).

## Rolling JavaScript implementation

The default `weber` kernel maintains five vertical column moments: sums, squared
sums, and cross-products. Removing the outgoing row and adding the incoming row
updates those moments; a horizontal sliding window then assembles scores directly.
This replaces five full-image prefix tables with O(image width) temporary storage.
All moments are exact integers for rounded byte inputs, so sliding introduces no
rounding drift. The fixed-point variance/covariance
quantization is unchanged. Pooling now uses compensated row sums; the single
denominator product can change the last bit of a local score. See
[Algorithms](../Algorithms.md) for measured bounds. Unused prefix helpers are removed.

The retained-sample path now fuses grayscale conversion with symmetric box
averaging. Integer byte sums are exact, so row-major traversal changes no sample.
Weber stores rounded samples as bytes; the Gaussian/block variants retain fractional
samples. No full-size JS grayscale arrays or padded convolution images are built.

A local Node 24.22.3 run measured complete API calls:

| Input     | Downsampling | npm 3.5.0 | Previous prefix candidate | Rolling candidate |
| --------- | ------------ | --------- | ------------------------- | ----------------- |
| 256x256   | Disabled     | 14.94 ms  | 3.10 ms                   | 2.34 ms           |
| 1024x768  | Disabled     | 186.00 ms | 31.87 ms                  | 26.96 ms          |
| 1024x768  | Original     | 91.71 ms  | 15.83 ms                  | 15.17 ms          |
| 1920x1080 | Disabled     | 517.71 ms | 124.12 ms                 | 83.10 ms          |

The rolling candidate is about 6–7x faster than npm 3.5.0 on these cases. Relative
to the previous local prefix candidate, call times fall about 24% at 256x256,
15% at unscaled 1024x768, 4% with default downsampling, and 33% at unscaled 1080p.
Preparation dominates more of the downsampled case. Small differences are sensitive
to JIT warmup and host load; the raw evidence is not a universal speed promise.

Raw output: [weber-rolling-node24.json](../benchmarks/weber-rolling-node24.json).
To include a previous dependency-free ESM candidate, run:

```sh
npm run benchmark -- --baseline /path/to/previous/dist/index.mjs
```

The comparison records that bundle's SHA-256. The previous local bundle is preserved
as `/workspace/ssim-prefix-baseline.mjs` for review; it is not shipped in the package.
Earlier [prefix-only results](../benchmarks/weber-final-node24.json) remain historical.

At unscaled 1024x768, the moment-buffer calculation falls from 31,529,000 bytes in
the fused prefix candidate to 40,960 bytes in the rolling candidate, a reduction
of about 99.87%. At 1080p it is 76,800 bytes instead of 83,064,040 bytes. These
figures describe typed moment allocations, not peak RSS or total memory. Public
score arrays, grayscale preparation, decoder memory, and the JS heap remain
additional costs. Raw output includes these estimates and the older unfused
wide-buffer allocation for context.

## Correctness limits retained deliberately

Signed 32-bit squared sums overflow above 33,025 maximum-brightness pixels. Wide
buffers fix the large-window case while explicit truncation preserves the existing
1/1024 variance/covariance quantization. The public result map remains a number array.
Independent constant/checkerboard checks and full-map reference comparisons accompany
the optimization; faster code is not accepted by silently regenerating expected scores.

## WASM experiment: removed

A small opt-in in-process WASM implementation was built and checked against JS,
packed consumers, and browser engines. Its final comparison measured 3.08 vs 3.14 ms
at 256x256 and 40.06 vs 33.86 ms at 1024x768 without downsampling (WASM vs JS).
Initialization was about 0.44 ms; copying and result creation were included in call
timings. The small-case difference is within ordinary noise and the larger case
regressed. The implementation, binary, export, compiler dependency, and associated
shipping code were removed as requested. There is no WASM entry in this package.
The experiment preceded the sampled-downsampling and rolling-moment optimizations;
its unscaled comparisons isolate the WASM implementation evaluated at that stage. Raw evidence:
[wasm-final-node24.json](../benchmarks/wasm-final-node24.json).

## Go executable experiment: not shipped

A temporary Go 1.27.4 Linux/amd64 executable was compiled from a checksum-verified
official toolchain. It used the same wide moments and a compact binary byte protocol.
Means and every map value matched JS. Complete call timings included preparation,
process startup, stdin/stdout transfer, and conversion back to an owned JS result:

| Input    | Downsampling | JavaScript | Go executable |
| -------- | ------------ | ---------- | ------------- |
| 256x256  | Disabled     | 3.77 ms    | 12.89 ms      |
| 1024x768 | Disabled     | 39.70 ms   | 75.89 ms      |
| 1024x768 | Original     | 15.97 ms   | 25.03 ms      |

The executable was 1,540,256 bytes and did not earn its distribution/integration cost.
No Go compiler, source, or binary is required by the library/build. The probe lived
under /tmp; [go-final-node24.json](../benchmarks/go-final-node24.json) records its protocol,
platform, toolchain, and timings. This evaluates a one-shot executable design; a
zero-copy in-process addon would require a separate benchmark. None is included.

JavaScript remains the synchronous, zero-runtime-dependency implementation in Node
and browsers. No server, hosted computation, automatic asset fetch, or native process
is introduced by the library.

## Bezkrovny allocation optimization

The README/comparison follow-up removes two cropped arrays per Bezkrovny window
and fuses the variance/covariance passes. Forward mean accumulation and reverse
moment accumulation retain their original order; constants move out of the window
loop. Scores and every map value remain exact against 3.5.0 across 108 combinations
of rectangular/partial windows, fractional inputs, window sizes, and stability constants.
Historical image/reference cases also pass unchanged. The current comparison includes
this mode with downsampling disabled and labels its non-overlapping sampling explicitly.
