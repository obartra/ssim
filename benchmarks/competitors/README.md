# Isolated comparison dependencies

From the repository root:

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json
npm run benchmark:report
# With matplotlib installed:
python scripts/plot-comparison.py
```

Use `--quick` only to check adapters, not for published performance claims.
The private package has its own pinned dependency lock. None of these competitors
or their native bindings is a runtime dependency or included in the SSIM.js tarball.
The repository's Canvas decoder prepares the one historical LIVE photographic pair
before timing. Other pairs are deterministic opaque-RGBA fixtures generated here.

The runner isolates each library in a fresh Node process for each of three rounds,
rotates process order across rounds, warms each case, and measures repeated calls.
Samples include each API's normal preparation and output allocation. Imports,
process startup, image decoding, and fixture generation are outside the timer.
Inputs and source files are hashed; adapters must not modify them. It checks the
legacy/current default scores, equivalent pixel-count adapters, and the related
block-based implementations before producing a report.

Algorithms and outputs differ. Read `adapters.mjs` and docs/Comparison.md before
ranking timings. The native Gaussian path is not the same workload as full-resolution
dense boxes; sparse windows, CoV pooling, and pixel counts are distinct too.

`benchmark:report` rejects quick or stale-bundle data and refreshes the measured
README/report sections. Regenerate the chart too before committing new results.

Both candidate Gaussian modes are included alongside default/dense Weber and
Bezkrovny. They return maps; the external JS/native Gaussian adapters return only
scores. The report fingerprints the bundle, lockfile, adapters, fixture generator,
and timing harness, and refuses results if those sources change during measurement.
Report regeneration also rejects stale harnesses, not just stale compiled bundles.
