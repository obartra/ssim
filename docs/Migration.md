# Migrating from 3.5.0 to 5.x

## 5.0.1: two supported algorithms

5.0.1 corrects the accidental exposure of historical implementations in 5.0.0.
The supported algorithms are **`gaussian`** (default, author-reference fidelity)
and **`weber`** (the dense-box speed alternative). Their scores and map values
are unchanged from 5.0.0.

`fast`, `original` and `bezkrovny` are removed from runtime options, TypeScript
unions, the playground and shipped implementation files. Passing one now throws
`TypeError`. Replace those selections with Gaussian or Weber and recalibrate
thresholds; they are not aliases and scores can differ. This is a deliberate
5.x correction, including removal of those accidentally published options.

The `downsample: 'fast'` / `'original'` and `rgb2grayVersion: 'original'` values
are separate preprocessing controls and remain available. Historical benchmarks
are retained with their recorded version and settings.

The earlier handoff called this modernization v4, but npm already contains
4.0.0 and 4.0.1 from 2019. The modernization therefore ships as 5.0.0.

Version 5 makes the author-reference Gaussian profile the default and raises the
platform baseline. The core call and mean-score result field remain.
Default scores can change: calibrate application thresholds for the author profile,
or use `{ ssim: 'weber' }` to retain the previous default pipeline. The previous
release line is preserved locally on `legacy/v3`; the earlier rewrite history is
retained on `codex/modernize-ssim`.

Browser image-loading helpers are available through `ssim.js/browser`, separately
from the dependency-free core. Both entries have zero runtime dependencies.

Version 5 also returns the score without a local map by default. Existing
`.mssim` consumers keep the same result shape. Add `{ map: true }` when reading
`result.ssim_map`; TypeScript narrows that explicit call to a result with a map.
This removes full-map allocation from score-only calls for every algorithm while
preserving each algorithm's pooling order, including Weber's compensated rows.

## Supported platforms

- Maintained Node LTS releases starting with Node 22.14; CI covers Node 22, 24, and 26.
- Intended browser baseline: current and previous stable Chrome, Edge, Firefox,
  and Safari releases. Hosted CI passes Chromium/Firefox/WebKit, actual Safari,
  and Windows/macOS package checks; see [Release status](Release-status.md).
- ES2022 output. Older engines, Internet Explorer, and AMD loaders are unsupported.

Use a supported Node version or remain on 3.x. The ES2022 target is a syntax baseline,
not a promise to maintain every older browser that happens to parse that syntax.
There are no legacy-browser polyfills or Babel transforms in the production build.

## Imports

ESM (Node, browsers, or bundlers):

```js
import ssim, { ssim as compare } from 'ssim.js'
```

CommonJS:

```js
const { ssim } = require('ssim.js')
```

For a plain script tag, keep `dist/ssim.web.js` and call `ssim.ssim(image1, image2)`.
The file is now an IIFE global build, not UMD. Replace AMD `define`/`require` loading
with an ESM import or a plain script. Native browser imports can use the version-pinned
`dist/index.mjs` bundle URL. TypeScript declarations are provided for both module systems.

The export map supports the package root, `package.json`, and explicit `dist/*` paths.
Private `src/*` imports and extensionless deep imports are unsupported. Prefer the
package root; low-level internal modules are not a stable public API.

## Development and release tooling

Run `npm ci` instead of Yarn Classic. Webpack/ts-loader, the Airbnb/React ESLint
plugins, unused core-js/request/image-type/benchmark/nodemon dependencies, Commitizen,
semantic-release and its obsolete setup CLI, CircleCI, and Code Climate integration
have been removed. esbuild, TypeScript, TypeScript-aware ESLint flat config, Prettier, and Playwright
handle build, verification, and browser checks. Tests use Node's native TypeScript
stripping, `node:test`, and `node:assert`. Jest, ts-jest, and their Babel transformer
dependencies have been removed.

The compiler stays on supported 6.0.x because the installed typescript-eslint
version declares support for TypeScript <6.1; ts-jest no longer constrains it. Renovate proposes reviewed updates;
it cannot silently replace the frozen 3.5.0 numerical baseline.

`canvas` is kept as a test-only decoder so an image-library change does not silently
alter the scientific inputs. Application decoders remain separate from SSIM.js.

## Input validation

Version 5 reports malformed inputs before they reach the numerical kernels. Use
positive safe integer dimensions and exactly `width * height * 4` bytes in a
`Uint8ClampedArray`, `Uint8Array`, or Node `Buffer`. Plain arrays, encoded image
buffers used as an image object, other typed-array formats, and mismatched lengths
are rejected. Cross-realm byte arrays and subarray views are supported.

Unknown/inherited option names and invalid enum values are rejected. Numeric options
must be finite, window/max sizes must be positive safe integers, and `bitDepth` is
limited to 1–32. `k1`/`k2` remain nonnegative but may not overflow their stability
constants. Most explicit `undefined` numeric overrides are invalid; omit the option
to use its default. `maxSize: undefined` retains its existing fallback behavior.

For both `gaussian` and `weber`, ensure both dimensions **after downsampling**
are at least `windowSize`. For example, a 10x10 image with the default 11-pixel window
now produces a clear `RangeError`. Supply a smaller window or choose a suitable
window size.

These are deliberate validation changes, not silent resizing, padding, or option
coercion. See [Usage](Usage.md) for error types and numerical caveats.

## Numerical behavior and WASM

Gaussian and Weber option defaults are preserved from 5.0.0. Tests compare full maps and means against 3.5.0
and historical reference fixtures for unaffected configurations. The large-window
Weber overflow correction below intentionally changes affected scores. Alpha remains
ignored, and loading paths/URLs is still the application's responsibility.

WASM and a local Go executable were evaluated and excluded because measured
complete-call performance did not justify shipping them. The package remains
synchronous JavaScript with no runtime dependencies, automatic asset download,
server, or native process. See [Performance](Performance.md).

Both algorithms use the requested window size, including even sizes.

## Large-window Weber correction

The Weber implementation now uses Float64 sum buffers instead of signed 32-bit
buffers, while preserving the existing 1/1024 variance/covariance quantization.
Large windows could overflow in 3.5.0. With constant images at intensities 255 and
128, a 182x182 window previously returned approximately -0.000362 instead of the
closed-form SSIM value 0.801893. Version 5 returns the corrected result. This is a
deliberate score change for affected large-window comparisons, not blanket numerical
parity with 3.5.0 for every configuration. Default-window compatibility is checked
separately with full-map comparisons and historical image fixtures.

Public `ssim_map.data` remains a number array. The Weber kernel uses wide
rolling moments rather than prefix tables. The unused MATLAB emulation modules,
standalone `downsample`/`math` modules, and low-level prefix/window helpers have
been retired; importing those internal deep paths is unsupported in 5.x. Use the
public `ssim` entry point and its map instead.

## Floating-point pooling and direct kernels

Gaussian computes five weighted moments with optimized filtering. Weber uses one denominator product and compensated row pooling;
last-bit rounding can differ from the old sequential divisions/Welford mean.
Maps and means are validated within **1e-12 absolute error**, with unchanged
weights, sampling, grayscale rounding, fixed-point moment quantization, and
scientific reference scores. See [Algorithms](Algorithms.md) for measured error
bounds and the distinction between Gaussian and dense-box windows.

The default `gaussian` author-reference profile corrects the historical even-box
sampling origin and grayscale coefficient precision. Its scores can differ from
the old `fast`/`original` profile by about 0.047 on LIVE and 0.122 on IVC; review
application thresholds when adopting it. Those historical algorithm selections
were removed in 5.0.1. See [Reference fidelity](Reference-fidelity.md).
