# Isolated comparison dependencies

From the repository root:

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm run benchmark:compare -- --output docs/benchmarks/comparison-node24.json
npm run benchmark:report
# With matplotlib installed (README JavaScript chart, then detailed dense chart):
python scripts/plot-comparison.py --readme-js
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

Algorithms and outputs differ. Read `adapters.mjs` and docs/history/Comparison-seven-fixtures.md before
ranking timings. The native Gaussian path is not the same workload as full-resolution
dense boxes; sparse windows, CoV pooling, and pixel counts are distinct too.

`benchmark:report` rejects quick or stale-bundle data and refreshes the measured
README/report sections. Regenerate the chart too before committing new results.

The current author-Gaussian default row returns only a score; explicitly mapped
author/legacy Gaussian modes are included alongside Weber and Bezkrovny. Outputs
are labeled; the external JS/native Gaussian adapters return only scores.
The README presents JavaScript comparisons and a separate Gaussian score-only
chart; native and other algorithm families remain in the detailed report.
The report fingerprints the bundle, lockfile, adapters, fixture generator,
and timing harness, and refuses results if those sources change during measurement.
Report regeneration also rejects stale harnesses, not just stale compiled bundles.

Additional tracks (all imports/decode/startup excluded; output costs explicit):

```sh
python -m venv /tmp/ssim-scientific
/tmp/ssim-scientific/bin/pip install -r benchmarks/competitors/python-requirements.txt
npm run benchmark:scientific -- --python /tmp/ssim-scientific/bin/python --output docs/benchmarks/scientific-node24.json
npm run benchmark:browser -- --baseline /path/to/previous/index.mjs --output docs/benchmarks/browser-all-algorithms.json
npm run benchmark:canvas -- --baseline /path/to/previous/index.mjs --output docs/benchmarks/canvas-wasm.json
npm run benchmark:report-all
python scripts/plot-all-modes.py
```

The `ssim-grey` RGBA adapter includes scalar conversion inside each timed call.
The scientific worker includes conversion/retained downsampling and returns a
reflected full map (valid-crop mean), unlike the candidate's valid map. Canvas
comparisons include getImageData and WASM copying; its initialization-only Buffer
shim and dedicated scalar/SIMD builds are recorded. Outputs/precision differ.
See docs/history/All-mode-optimization.md for results and the discarded candidates.

The author-reference profile is now included in the main isolated throughput run.
`npm run validate:reference -- --competitors --output /tmp/reference.json` separately
checks 1,167 unmodified published LIVE/IVC scores. Optional analysis uses
`generate/reference-requirements.txt`; `npm run benchmark:report-reference` refreshes
fidelity/opinion/speed claims only when reports match the current source bundle,
fixtures and lockfile. See `docs/Reference-fidelity.md`. The earlier all-mode paired
tracks are historical evidence for commit 9882415, not the canonical-profile run.

Report evidence is also checked against its raw measurements: missing worker
rounds/samples, inconsistent medians, altered source goldens/ratings or incorrect
accuracy aggregates are rejected. `npm run validate:conformance` records small
analytical identity/brightness/reversal probes with an explicit mean-pooling
control for the CoV comparator; these are not timing or subjective MOS tests.
