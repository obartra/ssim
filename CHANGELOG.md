# Changelog

Version 5 brings SSIM.js back into active maintenance with two goals: reproduce
the authors’ reference results accurately, and offer a fast alternative with
clearly documented tradeoffs.

## 5.0.1 — 2026-12-05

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

See the [migration guide](docs/Migration.md) and [algorithm guide](docs/Algorithms.md).

## 5.0.0 — 2026-12-05

The modernization release. Earlier planning called it v4, but npm already held
4.0.0 and 4.0.1 from 2019, so this work shipped as v5.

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
