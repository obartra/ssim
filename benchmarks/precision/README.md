# SSIM precision / speed experiments

These are isolated, fixed-default prototypes, not additional public entry points.
They use the current version-4 build as a frozen baseline and are excluded from the
npm consumer package. No library algorithm, default, dependency or benchmark claim
is changed by running this study.

The [generated report](../../docs/Precision-performance.md) summarizes ordinary
calls, reusable contexts, cached references, different output representations,
mixed precision, truncated support and scalar/SIMD WASM, including combinations.

## Frozen baseline

The recorded study lives on `research/precision-study` and uses the pre-score-only
baseline at commit `804eb56`. Reproduce it in a separate checkout of that branch,
run `npm ci` and `npm run build`, then use the commands below. The public API on
`main` subsequently makes maps opt-in. Source guards prevent treating these old
measurements as results for a different build.

## Reproduce

Use the repository's existing development dependencies and built `dist/`. Compiled
WASM modules and generated JavaScript kernels are included for reproducibility.

```sh
node benchmarks/precision/check.mjs
node --test --experimental-test-isolation=none spec/research/precision.spec.mjs
node benchmarks/precision/accuracy.mjs
node benchmarks/precision/benchmark.mjs
node benchmarks/precision/browser.mjs
node scripts/report-precision.mjs
```

On this host, browser runs additionally use
`PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` and
`SSIM_WEBKIT_EXECUTABLE=/tmp/ssim-webkit-launch` for the already prepared local
WebKit setup. Ordinary installations use their Playwright engines directly.

The full benchmark uses three fresh processes per variant, rotated order, eight
warmups, twelve samples per fixture/round and 8-ms target batches capped at 32.
`--quick` is only a harness smoke check and is rejected by the report generator.
The accuracy run evaluates all 1,167 published records and 20 adversarial pairs plus all seven benchmark fixtures (including non-dyadic scale factors).
It checks every returned map value; score-only variants have no map to validate.
Input hashes, source fingerprints, raw samples, cold setup and first-call timings
are preserved under `results/`. Benchmark medians are warm throughput, not cold
application latency. Map construction/copy and ordinary input copies are timed.
Fixed-reference and already-resident inputs have explicitly different contracts.

## Rebuild prototypes

```sh
node benchmarks/precision/generate.mjs
SSIM_CLANG=/path/to/clang SSIM_WASM_LD=/path/to/wasm-ld node benchmarks/precision/build-wasm.mjs
```

The recorded toolchain is Debian Clang/LLD 19.1.7, unpacked under `/tmp`; system
packages were not installed or changed. The build uses `-O3`, no libc, no
fast-math, and `-ffp-contract=off`. Scalar-control vectorization is disabled;
Float64 SIMD uses two lanes and Float32 SIMD four lanes. All modules export their
own memory and have no host imports. SIMD32 performs local arithmetic in Float32
but pools the mean in Float64. Source, compiler arguments and binary hashes are
recorded in `generated/build.json` and each result's source snapshot.

Regenerating/rebuilding changes fingerprints and requires fresh accuracy/timing
runs before writing a report. The current prototypes support the fixed default
configuration only: 11-pixel window, sigma 1.5, standard constants, 8-bit RGBA,
MATLAB luminance and Wang scale alignment. Promoting a prototype requires public
option/error handling, fallbacks, API ownership decisions and broader compatibility
checks. A successful research prototype is not a production-readiness claim.
