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
- Sampled symmetric downsampling matches every reference value across odd/even
  strides, rectangular boundaries, and fractional matrices. A small edge example
  is checked independently. Only retained samples are computed; no rounding change
  is introduced by the optimized path.
- Historical IVC reference scores and their integer-grayscale map fixtures remain
  unchanged. Former Jest snapshots are explicit assertions or immutable JSON values.
- Twenty-four decoded Lena/aspect-ratio images are actually compared with 3.5.0.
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
WebKit is a Safari-engine proxy, not a test of actual Safari releases. Edge and
previous stable browser versions remain release-matrix responsibilities.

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
