# Performance and numerical precision

For the current multi-library benchmark, input/method differences, raw samples, and
reproduction commands, see [Image-comparison benchmarks](Comparison.md). The local
rolling-kernel numbers below are the earlier 2026-11-28 measurement.

Build, then run `npm run benchmark`. It compares the current ESM implementation
with pinned npm 3.5.0 using identical decoded RGBA fixtures and the default Weber
algorithm/window. Decoding is excluded; validation, preparation, allocation, and
comparison are included. Eight warmups precede sixteen measurements in rotating
execution order. These are medians on one shared cloud host, not portable
performance guarantees. Timing assertions stay out of correctness tests.

## Rolling JavaScript implementation

The default `weber` kernel maintains five vertical column moments: sums, squared
sums, and cross-products. Removing the outgoing row and adding the incoming row
updates those moments; a horizontal sliding window then assembles scores directly.
This replaces five full-image prefix tables with O(image width) temporary storage.
All moments are exact integers for rounded byte inputs, so sliding introduces no
rounding drift. The fixed-point variance/covariance truncation and mean accumulation
order are unchanged. Low-level reference helpers remain available internally.

The original downsampling path computes only retained symmetric-box samples,
preserving the reference's accumulation order and coefficient multiplication.
It does not materialize full padded/convolution images. Scientific reference
variants remain available.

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

Raw output: [weber-rolling-node24.json](benchmarks/weber-rolling-node24.json).
To include a previous dependency-free ESM candidate, run:

```sh
npm run benchmark -- --baseline /path/to/previous/dist/index.mjs
```

The comparison records that bundle's SHA-256. The previous local bundle is preserved
as `/workspace/ssim-prefix-baseline.mjs` for review; it is not shipped in the package.
Earlier [prefix-only results](benchmarks/weber-final-node24.json) remain historical.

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
[wasm-final-node24.json](benchmarks/wasm-final-node24.json).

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
under /tmp; [go-final-node24.json](benchmarks/go-final-node24.json) records its protocol,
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
