# Modernization report

The current version is `ssim.js@5.0.0`. The
5.x version covers the new runtime floor, retired AMD/ES5 support, export map,
input validation, and corrected large-window Weber overflow. See
[Migration](../Migration.md) for the contract and [Release](../Release.md) for the
publishing procedure. Earlier measurement counts below describe their recorded milestones;
[Release status](Release-status.md) records the current verification.

## Implementation

The synchronous public API separates validation, luminance preparation, kernels,
and results. Grayscale preparation uses compact byte planes and fuses retained
box samples with conversion; Weber rounds once before its rolling kernel. Packed
integer conversion has an aligned little-endian path and a portable byte fallback.
Five rolling column moments use O(width) space. Gaussian variants compute the
five weighted moments directly; the separable version uses a row ring. Bezkrovny
avoids per-window crops. The unused MATLAB emulation layer and its helper-only
tests are removed. See [Algorithms](../Algorithms.md) for the equations and
[Dependencies](../Dependencies.md) for the cleanup and tooling audit.

Weber preserves fixed-point moment quantization while using compensated row pooling
and a single denominator product. Compatibility is checked to 1e-12, with measured
last-bit errors reported separately from actual algorithm differences.

Float64 moment buffers correct signed 32-bit squared-sum overflow. Explicit
truncation preserves the existing fixed-point quantization. Independent constant
and checkerboard regressions cover the correction; compatibility checks cover
scores and complete maps. Strict validation accepts byte-array RGBA inputs,
including Buffer and cross-realm views, and reports invalid shapes/options before
comparison. Bezkrovny retains partial-window and 1x1 support.

The JavaScript benchmark compares the rolling implementation with npm 3.5.0 and,
optionally, a previous local ESM candidate. At 1024x768, moment buffers are 40,960
bytes rather than the previous fused prefix kernel's 31,529,000 bytes, a 99.87%
reduction in that allocation alone. See [Performance](../Performance.md) for measured
timings and the limits of these host-specific results. An opt-in
WASM implementation and temporary Go executable were measured end to end and
excluded because they did not justify their cost. There is no native executable
or WASM runtime in the package. See [Performance](../Performance.md) for evidence.

## Tooling and package

- Node 22.14+ and evergreen browsers; ES2022 output without Babel/polyfills.
- ESM, CommonJS, declarations, source maps, and a plain browser script global.
  esbuild and TypeScript replace Webpack/ts-loader.
- Native Node TypeScript tests using `node:test` and `node:assert`; Jest, ts-jest,
  snapshot tooling, and custom test transformation are removed. Tests use Node's
  type stripping directly; published artifacts remain JavaScript.
- npm lockfile, flat TypeScript-aware ESLint, Prettier, and Playwright.
  CircleCI and the previous release automation are replaced by explicit workflows.
- Eleven direct development dependencies and zero runtime dependencies. TypeScript
  6.0.x remains within typescript-eslint's supported <6.1 peer range; Node 22 type
  definitions match the minimum runtime. These two major-version pins are deliberate.
  Canvas is a development-only decoder for historical fixtures.
- An exact copy of the existing individual CLA, historical signing evidence, and
  default-local setup tooling for a required App-bound contributor check. See
  [Contributors](../Contributors.md) for automation and owner activation.
- A supported research CLI replaces obsolete JS generation commands. It converts
  historical CSV and scores LIVE images with explicit paths and recorded settings.
  Historical MATLAB/Octave scripts and plots retain their provenance.
- Read-only Node 22/24/26 and browser CI, plus a separate manually dispatched,
  guarded npm trusted-publishing workflow. Neither has been run remotely.

## Validation evidence

Final checks on Node 24.22.3 pass after a clean `npm ci`: lint, build, source/test
TypeScript checks, 118 native tests, and 100% native V8 unit coverage for lines,
branches, and functions. The 112 unit tests also pass on minimum Node 22.14 and
Node 26.13.1. IVC scientific cases run separately from the unit coverage gate;
V8 metrics are not interchangeable with former Istanbul statement coverage.

The packed consumer passes 144 legacy compatibility configurations plus three
author-profile configurations across five loading paths, ESM/CJS declaration
consumers, invalid inputs, and
independent 181/182/256-window overflow checks. All six ESM/script browser checks
pass in Chromium, Firefox, and WebKit. Local WebKit uses temporary user-space
libraries; [Validation](../Validation.md) documents this environment setup and the
historical environment limits. Actual Safari and hosted Windows/macOS CI now pass
for the release commit. Current and previous
Chrome, Edge, and Firefox vendor builds also pass; raw evidence is in
[browser results](../browser-results.json).

Eight scalar snapshots became ordinary assertions and two map snapshots became
JSON fixtures without changing reference values. Previously dormant image loops
inspected an unresolved Promise; they now decode and compare 24 actual images.
Their old metadata remains historical, without a new accuracy claim. No scientific
reference values were regenerated to hide drift. The research command also passes
an actual LIVE-image smoke comparison with the stored reference.

## Local completion and external release

Repository docs and the local wiki clone describe the same version-4 API. The package,
source patch, wiki patch, and [completion checklist](Completion.md) are prepared
for local review. No push, repository unarchive, npm publication, or remote wiki
edit occurred in the completed local milestone. Release follow-through was later
authorized; see [Release status](Release-status.md) for the current access/approval
blockers and prepared platform jobs.

The repository was unarchived on 2026-12-05, the modernization was merged, and
all nine hosted CI jobs passed. npm trusted publishing is configured for the
manual release workflow and the `master`-only `npm` environment. The local release
guard checks the exact version/tag and cannot publish by itself.

The README now includes runnable examples and the [multi-library comparison](../Comparison.md),
with isolated benchmark dependencies and explicit sampling/output differences.

The broader follow-up uses contiguous row preparation and dedicated Gaussian hot
kernels. `original` prepares/reuses Float64 planes; `fast` retains compact byte
inputs when appropriate. Small default byte Bezkrovny blocks use rescaled integer
moments, with centered fallback for other cases. The all-mode study records the
measured gains and memory/browser tradeoffs. `fast` remains faster than `original`
on all matched Node/browser cases, so no algorithm is deprecated.

The author-reference follow-up adds an explicit `gaussian` profile, precise MATLAB
luminance and scale alignment, published LIVE/IVC goldens, and independently
reproduced subjective correlations. Its full reference gate is separate from
legacy compatibility. See [Reference fidelity](../Reference-fidelity.md).
