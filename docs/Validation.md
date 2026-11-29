# Numerical validation

## Independent correctness and compatibility

Compatibility with npm 3.5.0 is checked separately from mathematical correctness.
The large-window Weber overflow is intentionally corrected rather than preserved.

- Constant-image SSIM is compared with its closed-form luminance term, including
  181/182/256-pixel windows around the original overflow boundary.
- Wide moment sums and balanced-checkerboard population variance/covariance are
  checked independently. Full default-window maps also match the published kernel.
- Direct per-window moment calculations independently check the rolling kernel
  across row/column transitions, rectangular images, fractional rounding, 1-pixel
  windows, and large windows around the overflow boundary.
- Fused grayscale/symmetric downsampling matches the legacy preparation across
  odd/even strides and rectangular boundaries. Packed conversion is checked for
  every one of the 16,777,216 RGB colors, including a separate unaligned-view fallback. A small edge example
  is checked independently. Only retained samples are computed; no rounding change
  is introduced by the optimized path.
- Historical IVC reference scores and their integer-grayscale map fixtures remain
  unchanged. Former Jest snapshots are explicit assertions or immutable JSON values.
- Twenty-four decoded Lena/aspect-ratio images are actually compared with 3.5.0
  (1e-12 tolerance).
  The previous loops inspected an unresolved Promise and registered no tests. Their
  historical numeric JSON values lack matching decoding/settings provenance for
  the current API and are retained as artifacts, not presented as new accuracy proof.
- Packed consumers check 144 deterministic cases across CJS, ESM, browser-global,
  native Node imports, and browser-bundled imports; malformed inputs, declarations,
  default exports, and corrected large windows are also exercised.

## Reproducible local checks

```sh
npm ci
npm run lint
npm run build
npm run typecheck
npm test
npm run test:coverage
npm run test:package
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

Native V8 coverage checks lines, branches, and functions in the built unbundled
implementation using the unit suite. It is not the same metric as Istanbul
statement coverage. Full IVC comparisons run in the separate `npm test` gate.

Browser tests use actual Chromium, Firefox, and WebKit engines for both ESM and
script builds, checking scores and full maps with a 1e-12 cross-engine tolerance.
WebKit is a Safari-engine proxy, not a test of actual Safari releases. Current and previous Chrome, Edge, and Firefox releases have additional vendor-build
checks recorded below. Actual Safari remains a macOS release check.

This cloud environment initially lacked WebKit system libraries. Local verification
uses official Debian packages extracted under `/tmp`, an external wrapper preserving
WebKit's bundle resource paths while adding those libraries, and
`SSIM_WEBKIT_EXECUTABLE` to select that wrapper. Playwright's global `ldconfig` probe
is skipped only for that local setup because the libraries are not installed systemwide;
the real WebKit executable and loader then run the tests normally. Vendor files and
system packages were not modified. Normal CI installs dependencies with `--with-deps`.

## Research reproduction

The supported `npm run research` commands convert historical MATLAB CSV and score
LIVE images with explicit file destinations and recorded settings. See
[Research artifacts](../generate/README.md). Existing plots are historical; no new
MOS/correlation or perceptual-quality claims are inferred from compatibility tests.

## Contributor setup checks

Fixture-based tests verify that the default plan makes no requests, read-only
verification makes no writes, and activation only modifies the separate CLA ruleset.
They cover agreement content/version changes, unsigned/forged/stale statuses,
archived/wrong repositories, and duplicate/inherited rulesets. No signature is
fabricated. Real App installation/signing and ruleset activation remain owner work
outside this local scope; see [Contributors](Contributors.md).

## Vendor browser release checks (2026-11-29)

The candidate passes against these official Linux vendor builds:

| Browser            | Current stable | Previous stable | Runner                                |
| ------------------ | -------------- | --------------- | ------------------------------------- |
| Chrome for Testing | 158.0.8127.88  | 157.0.8103.78   | Playwright, ESM/script                |
| Microsoft Edge     | 158.0.4370.45  | 157.0.4341.60   | Playwright, ESM/script                |
| Firefox            | 161.0          | 160.0.1         | Mozilla WebDriver, 37 cases per build |

`browser-results.json` records versions, artifact URLs/hashes, and results. Edge and
Firefox archives were checked against published vendor hashes. Chrome artifacts came
from the official Chrome for Testing metadata and have their downloaded SHA-256
recorded. All browsers/drivers were unpacked under /tmp; no system browser was replaced.
The standard Chromium/Firefox/WebKit engine suite remains separate.

Optional installed vendor builds can be selected without changing the library:

```sh
SSIM_CHROME_EXECUTABLE=/path/to/chrome npm run test:browser
SSIM_EDGE_EXECUTABLE=/path/to/msedge npm run test:browser
npm run test:webdriver -- --browser firefox --driver /path/to/geckodriver --binary /path/to/firefox
```

The WebDriver runner serves only local fixture assets and uses vendor W3C commands.
It checks all four algorithms, grayscale/downsampling settings, full maps, malformed
options, and independent 181/182/256-window constant-image formulas in both builds.
It was exercised in actual Edge and both Firefox releases. It adds no npm dependency.

For actual Safari on a Mac, enable Apple's test driver once, then run:

```sh
safaridriver --enable
npm run build
npm run test:safari
```

See [Apple's WebDriver setup](https://developer.apple.com/documentation/safari-developer-tools/macos-enabling-webdriver).
The prepared macOS CI job uses this command. This Linux host cannot run Safari;
that job and the prepared Windows/macOS package jobs have not run remotely.
The Windows package checker now invokes npm's JS entry point through Node, avoiding
execution of the Windows .cmd shim with execFileSync.

## README and comparison follow-up

The centered Bezkrovny path preserves exact published maps across 108
configurations, including fractional matrices, 1×1 images, partial windows, and
zero stability constants. The byte-block shortcut is separately compared within
the 1e-12 compatibility tolerance. The full suite now passes 118 tests; 112 unit cases
also pass on Node 22.14 and Node 26.13.1. Native library coverage remains 100%.

The README quick start, Sharp file loader, and bundled browser Canvas example were
executed against a clean installed candidate. The literal README quick-start code
is now part of `test:package`: it runs by package name in a temporary installed
consumer and asserts its documented score and map dimensions. This gate passes on
Node 22, 24 and 26. Both file/browser examples match the
independent constant-image luminance formula. Comparison dependencies live in a
separate private package and are explicitly excluded by the packed-package check.
[Comparison](Comparison.md) records the separate performance methodology and limits;
no timing threshold is part of the correctness suite.

## Direct-moment rewrite and corpus equivalence

The library no longer ships the unused MATLAB emulation/downsampling/prefix
helpers. Removing their helper-only tests reduces the top-level test count;
independent formulas, scientific fixtures, and public pipeline checks remain.
Gaussian odd/even windows, fractional matrices, constant images, zero/underflowed
stability constants, and Weber's rounding/overflow boundaries are checked directly.

`npm run validate:corpus` checks 269 indexed image pairs in both grayscale modes
against 3.5.0, with full maps for all four algorithms. Add `--all-live` for all
1,201 pairs (195 IVC, 24 Lena/aspect ratio, and 982 LIVE records). The report records
encoded-file and decoded-RGBA hashes, settings, per-image scores, maximum map/mean
errors, and separate differences between algorithms. The command refuses to emit
a report if its compiled bundle changes during validation. The prepared CI includes
the stratified gate; the manual release workflow checks the entire index. No golden is rewritten.

See [Algorithms](Algorithms.md) for why the Gaussian variants should agree on odd
windows and why uniform/coarse/Gaussian scores need not agree. The numerical
compatibility tolerance is 1e-12; changing denominator/pooling evaluation order is
documented separately from the deliberate large-window overflow correction.

Before/after [browser performance evidence](benchmarks/browser-optimization.json)
is separate from correctness, and has no timing threshold in CI. Actual Safari
and hosted Windows/macOS jobs remain unrun on this Linux executor.

The retained pre-author-profile full-index run (bundle `1d6190df`) passes all
1,201 pairs, 9,608 legacy algorithm/grayscale
comparisons, and 573,596,420 compatibility map values. Gaussian outputs match
their 3.5.0 implementations exactly; Bezkrovny maximum map/mean differences are
3.89e-15/3.33e-16. Weber maximum map/mean differences are 2.22e-16/1.84e-14. Gaussian siblings differ by at most 4.45e-12 locally and
2.03e-13 in the mean; their separate local-map threshold is 1e-10. See the
[full report](benchmarks/corpus-node24.json) and [Algorithms](Algorithms.md).

The current bundle also passes a separate 269-pair stratified legacy gate;
[its report](benchmarks/legacy-reference-followup-node24.json) records that newer
fingerprint. The 1,167-record author-reference gate below tests a different contract
and is not a replacement for either legacy check.

The all-mode follow-up adds explicit small-byte/partial/low-contrast block checks
and custom-constant/large-window/mixed-matrix fallbacks. The revised 108-test suite
and 102 unit cases preserve 100% native coverage. Separate complete-call tracks
cover Node, both grayscale conversions, all browser algorithms, independent
scikit-image filters, and public scalar/SIMD Canvas APIs. Benchmarks remain outside
CI timing assertions; scientific sources and requirements are fingerprinted.

## Author-published reference gate

The [reference-fidelity study](Reference-fidelity.md) adds independent published
LIVE/IVC goldens and a corrected `gaussian` profile. These are separate from
compatibility with 3.5.0 and the historical Octave recreation. Run
`npm run validate:reference -- --output /tmp/reference.json` for the full gate,
or add `--competitors` after installing the isolated benchmark project. Source
MAT hashes and filename/MOS ordering are verified before decoding. The new
profile also has independent centered full-map moment, preparation-origin,
zero-constant and even-window regressions; all five packed entry points and
three browser engines exercise it. Existing numerical fixtures are unchanged.

The final author-reference candidate passes 118 full tests and 112 unit cases
with 100% native coverage on Node 22/24/26. CI and the guarded manual release
workflow now require the full author-score gate in addition to legacy compatibility.

## Evidence and analytical conformance

The report writers independently recompute timing medians from all raw samples,
require each full worker round, and recompute every accuracy aggregate from the
per-image scores. Reference, opinion and distortion flags must match the exported
author fixture. Source scripts, adapters and inputs are fingerprinted before and
after validation; subjective analysis fingerprints its script and requirements.
Regression tests deliberately remove rounds/samples, alter hashes/ratings, weaken
the tolerance and falsify summaries, and require those reports to be rejected.

An independent checkerboard derivation checks negative SSIM values for both even
and odd Gaussian windows. Optional `npm run validate:conformance` (after the private
comparison install) distinguishes alternative CoV pooling from mean SSIM using
opaque identity, uniform-luminance-change and contrast-reversal inputs. Its mean
pooling control changes only the public comparator option. See [Reference fidelity](Reference-fidelity.md).

## Documentation and wiki verification

`npm run docs:check` checks all 20 prepared wiki sources, target pages, anchors
and local assets, then tests local synchronization, stale-page rejection and
preservation of unrelated files. `npm run wiki:check` compares the rendered pages
with a local wiki checkout; it never contacts GitHub.

The standard browser suite includes three additional documentation-example checks:
native browser imports and the exact worker/client code from the guide execute in
Chromium, Firefox and WebKit. Rectangular inputs preserve their dimensions and
structured cloning leaves sender buffers usable. These are separate from the six
library ESM/script checks. See [Wiki review](Wiki-review.md) for the full content
audit, source ownership and explicit limits on external-link/platform verification.

## Version 4 default, browser loading and demo

The public default now selects the author-reference Gaussian configuration. Legacy
checks select their profile explicitly; saved scientific values are unchanged.
The independent Gaussian regressions also exercise symmetric paired filtering.
The core numerical suite passes 118 tests, with 112 unit cases and 100% native
line/branch/function coverage on the recorded Node 24 run. The browser loader is
excluded from native core coverage and exercised in all three browser engines.

Twelve engine checks cover library entry points, literal guide examples and the
new URL/File/Blob/HTMLImageElement loader. Blob URL cleanup is checked on successful
and failed decoding. The optional browser entry is checked from installed consumers.

`npm run demo:build`, `npm run bundle:size` and `npm run test:demo` build the same
core, browser helper and pinned comparators used in the static demo, then exercise
the exact benchmark worker on Einstein fixtures. The worker checks seven rows,
27 samples per row, result/map integration and bundle/input hashes. This Node
worker integration check is separate from a hosted visual browser review.
The managed preview relay could not open port 4173 here; the demo's visual layout
and complete UI flow are not browser-QA verified. No alternative preview or
publication was substituted. Prepared CI includes a dedicated demo job.

## Score-default API validation

The default result retains `.mssim` and the comparison timing but omits `ssim_map`.
All kernels skip full-map allocation unless `{ map: true }` is requested. Internal
map-producing kernel APIs remain available for numerical validation. The explicit
flag has a required-map TypeScript overload; default/generic calls expose an
optional map. Tests reject nonboolean flags and assert exact score equality for
all five algorithms, odd/even windows, scaling and zero-constant paths. The suite
now contains 121 full tests and 115 unit cases, retaining 100% native core coverage.
The original 25-configuration precision study is archived on `research/precision-study`;
its full-map baseline and raw fingerprints are historical, not silently relabeled
as timings for the new score-only default.
