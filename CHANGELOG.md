# Changelog

Version 5 brings SSIM.js back into active maintenance with two goals: reproduce
the authors’ reference results accurately, and offer a fast alternative with
clearly documented tradeoffs.

## 5.0.1 — 2026-12-05

**Algorithm cleanup:** removes the three legacy algorithms. Gaussian and Weber
keep their improved 5.0.0 behavior.

### Two algorithms, with a clear purpose

- **Gaussian** stays the default: use it for fidelity to the authors’ SSIM reference.
- **Weber** stays the fast, dense-box alternative: use `{ ssim: 'weber' }`.
- **Removed `fast`, `original` and `bezkrovny`** from the public algorithm option,
  TypeScript types, shipped kernels and playground. These historical implementations
  were accidentally carried into 5.0.0. This release corrects that within the 5.x line.

Passing a removed algorithm now throws `TypeError`. Choose Gaussian or Weber and
recalibrate any thresholds: the algorithms are not interchangeable. The separate
preprocessing options `downsample: 'fast'`, `downsample: 'original'` and
`rgb2grayVersion: 'original'` remain supported.

### Smaller, without changing the retained algorithms

- Gaussian and Weber keep their 5.0.0 scores and local maps. Exact comparisons
  against the published 5.0.0 package cover 108 combinations of algorithms,
  window sizes, grayscale modes, downsampling and map output.
- Removing the unused kernels reduces the complete core ESM from **4.91 to
  3.92 KiB gzip**. Both public entries still have zero runtime dependencies.
- Historical implementations remain pinned as development-only research fixtures,
  so previous measurements can be reproduced without shipping those algorithms.

### Documentation and playground

- Restored the README’s comparison images and shortened the getting-started path.
- Put the interactive playground first on GitHub Pages, with a developer guide,
  a gentle introduction, and deeper research and validation evidence.
- Migrated the wiki’s useful material to the website; old wiki pages point to their
  replacements. Added this changelog to keep release changes in one place.

### Migration

**From 5.0.0:** if you use the default Gaussian or explicitly select Weber,
no code or threshold change is needed for this correction. Their scores and maps
are unchanged.

If you selected `fast`, `original` or `bezkrovny`, choose one of the supported
algorithms explicitly:

```js
// Before: a removed algorithm
ssim(before, after, { ssim: 'fast' })

// After: author-reference fidelity
ssim(before, after, { ssim: 'gaussian' })

// Or: the faster dense-box alternative
ssim(before, after, { ssim: 'weber' })
```

Removed names now throw `TypeError`; they are not aliases. Re-run representative
comparisons and recalibrate thresholds after switching algorithms. Keep
`map: true` if you consume a local map.

The preprocessing options `downsample: 'fast'`, `downsample: 'original'` and
`rgb2grayVersion: 'original'` are still supported. Do not rename those options.

### More information

See the [migration guide](docs/Migration.md) and [algorithm guide](docs/Algorithms.md).

## 5.0.0 — 2026-12-05

**Algorithm improvements and modernization.** This release still supported all
five algorithm names; removal of the three legacy selections happened in 5.0.1.
Earlier planning called this work v4, but npm already held
4.0.0 and 4.0.1, both published on December 27, 2019, so this work shipped as v5.
The 3.5.0 package was published later, on October 12, 2020; version numbers alone
do not describe that historical release order. The old 4.x packages defaulted to
`fast` and offered no Weber algorithm. They are separate from the modernization
originally labeled “v4” in the handoff.

### Reference fidelity and numerical improvements

- Made the **author-reference Gaussian profile the default**, replacing Weber as
  the default selection. Corrected the historical even-box downsampling origin
  and added MATLAB-compatible grayscale coefficients for the reference pipeline.
- Optimized Gaussian filtering with symmetric, separable filtering for odd windows
  and a direct kernel for even windows, preserving the requested window size.
- Improved Weber with wide rolling moment buffers and compensated row pooling.
  Float64 sums fix signed 32-bit overflow for large windows while preserving its
  existing moment quantization. For example, a constant-image comparison with a
  182×182 window now returns approximately **0.801893**, instead of **−0.000362**.
- Validated the reference profile against **1,167 published LIVE/IVC scores**, with
  maximum mean-score error **8.17e-14**, and reproduced the authors’ rank
  correlations with subjective ratings. These are dataset-specific validation
  results, not a guarantee of human agreement for every image or application.

### API and platform changes

- Return a **score only by default**; request `{ map: true }` for a local SSIM map.
  This avoids allocating a full map when only the mean score is needed.
- Provide ESM, CommonJS, TypeScript declarations and a plain browser global build.
  Browser image-loading helpers live in the separate `ssim.js/browser` entry.
- Require **Node 22.14+** or modern browsers. Retired AMD loading, legacy-browser
  transforms and private internal helpers.
- Validate image dimensions, RGBA byte buffers and options before computation;
  malformed inputs and unsupported values produce explicit errors.
- Replaced obsolete build and test tooling with a modern build, native Node tests,
  browser checks and reproducible compatibility/reference validation. Restored
  releases through GitHub Actions with npm provenance.

**Upgrading from 3.x:** default scores can change. Select Weber explicitly to use
the previous default pipeline, and add `map: true` if you consume `ssim_map`.
Large-window overflow fixes and floating-point rounding still require attention
when comparing old results. Read the [migration guide](docs/Migration.md).

The initial 5.0.0 package still exposed five algorithm names. Their removal belongs
to **5.0.1**, above; it was not part of the published 5.0.0 API.

[Published 5.0.0 release](https://github.com/obartra/ssim/releases/tag/v5.0.0)

### Migration

**From 3.5.0 / 3.x:** 5.0.0 improves the algorithms and modernizes the API.
It does **not** remove `fast`, `original` or `bezkrovny`; those removals belong to
5.0.1. Review the following changes when adopting the 5.0.0 improvements.
**From historical 4.0.0 / 4.0.1:** the platform, map and input changes also apply,
but follow the dedicated algorithm instructions below; those packages had a
different default.

| If your application…                      | Change to make                                                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Uses the 3.x default algorithm            | Choose Gaussian for author-reference fidelity and recalibrate thresholds, or explicitly select Weber for the previous default pipeline. |
| Reads `result.ssim_map`                   | Pass `{ map: true }`; the default now returns only the score and timing.                                                                |
| Selects `fast`, `original` or `bezkrovny` | Follow the 5.0.1 instructions above when installing the current v5 release.                                                             |
| Runs on an older platform                 | Upgrade to Node 22.14+ or a modern browser. ES2022 output does not support IE or AMD loaders.                                           |
| Imports private helpers                   | Import from `ssim.js` or `ssim.js/browser`; private `src/*` and extensionless deep imports are unsupported.                             |

#### From historical 4.0.0 or 4.0.1

Both 2019 packages defaulted to `fast` and supported only `fast`, `original` and
`bezkrovny`. All three selections were retained in 5.0.0 and removed in 5.0.1. Choose
Gaussian (reference fidelity) or Weber (dense-box speed), and recalibrate your
thresholds. Weber is not a compatibility setting for the old 4.x default.

```js
// After upgrading an old 4.x consumer that needs a local map:
const result = ssim(before, after, { ssim: 'gaussian', map: true })
```

This keeps the score/map result fields, not the old algorithm's numerical values.
The published 4.0.0 and 4.0.1 entry points and defaults were inspected for this
guidance; no broad numerical-parity guarantee is made for those releases.

#### Keep the 3.x default pipeline and map

```js
import { ssim } from 'ssim.js'

// Before: 3.x selected Weber and returned a map by default.
const previous = ssim(before, after)

// After: choose both explicitly in v5.
const result = ssim(before, after, { ssim: 'weber', map: true })
console.log(result.mssim, result.ssim_map.data)
```

If you only need the mean, omit `map: true`. To adopt the research-matching
Gaussian profile, use `ssim(before, after)` and recalibrate thresholds on your
own images. Gaussian and Weber scores are not interchangeable.

#### Check inputs and imports

Pass decoded RGBA data in a `Uint8Array`, `Uint8ClampedArray` or Node `Buffer`,
with positive integer dimensions and exactly `width * height * 4` bytes.
Plain arrays, encoded files used as pixel buffers, unknown options and invalid
numeric values are rejected. Both images must have matching dimensions, and
both dimensions after downsampling must be at least `windowSize` (11 by default).

ESM and CommonJS imports remain supported:

```js
import { ssim } from 'ssim.js' // ESM
// const { ssim } = require('ssim.js') // CommonJS
```

For plain script tags, `dist/ssim.web.js` exposes `ssim.ssim(...)` as a global;
replace AMD loading with that script or an ESM import. Browser image-loading
helpers are available separately from `ssim.js/browser`.

#### Recheck numerical assumptions

Explicit Weber preserves the previous default pipeline, but does not promise
bit-for-bit parity with every 3.x result. Wide sums fix large-window overflow
(for example, a 182×182 constant-image comparison changes from approximately
−0.000362 to 0.801893), and optimized pooling can change last-bit rounding.
The new Gaussian default also corrects reference preprocessing and can change
scores materially. Validate thresholds rather than assuming old values transfer.

For repository development, use `npm ci` instead of Yarn Classic and the current
build/test scripts. Published consumers still have zero runtime dependencies.
