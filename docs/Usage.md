# Usage

```js
import { ssim } from 'ssim.js'
const { mssim, performance } = ssim(image1, image2, options)
// Request local scores when needed:
const { ssim_map } = ssim(image1, image2, { ...options, map: true })
```

`image1` and `image2` are decoded RGBA objects with matching positive integer
`width` and `height`, and a `Uint8ClampedArray` or `Uint8Array` (including Node `Buffer`) named `data` containing
`width * height * 4` values. Use browser `ImageData`, or construct the same shape
from a decoder. A path, URL, or encoded image buffer is not an image-data object.
Decode first; loading is outside the synchronous comparison API.

Alpha does not contribute to grayscale conversion. For transparency-sensitive
comparisons, composite both images against the same background first. Align images
and apply the same orientation and color handling in your decoder. SSIM does not
register images, detect objects, or compensate for shifts.

## Choose a profile

The default is the authors' Gaussian reference profile: `ssim: 'gaussian'`,
`rgb2grayVersion: 'matlab'` and `downsample: 'wang'`. Explicit legacy profiles
retain their historical preprocessing defaults. To keep the previous default
pipeline, select `{ ssim: 'weber' }`. See [Migration](Migration.md) and
[Reference fidelity](Reference-fidelity.md).

The default returns the mean score. `map: true` adds the local numeric map;
omitting it does not change the score calculation or precision.

## Options

| Option            | Default      | Accepted values / behavior                                     |
| ----------------- | ------------ | -------------------------------------------------------------- |
| `map`             | `false`      | Boolean; allocate and return the local map only when true      |
| `ssim`            | `'gaussian'` | `'gaussian'`, `'weber'`, `'bezkrovny'`, `'fast'`, `'original'` |
| `windowSize`      | `11`         | Local window size; use a positive integer                      |
| `k1`              | `0.01`       | Nonnegative first stability constant                           |
| `k2`              | `0.03`       | Nonnegative second stability constant                          |
| `bitDepth`        | `8`          | Channel bit depth used for the dynamic-range constants         |
| `downsample`      | `'wang'`     | `'wang'`, `'original'`, `false`, or legacy `'fast'`            |
| `maxSize`         | `256`        | Scale parameter used by `wang` / `original` downsampling       |
| `rgb2grayVersion` | `'matlab'`   | `'integer'`, `'original'`, or `'matlab'`                       |

The optional Weber implementation uses a fast approximation. Bezkrovny is another
approximation. Original retains the historical MATLAB port; fast uses an
optimized version of that approach. Do not assume equal scores across algorithms.
For reference comparisons, select the algorithm and grayscale conversion explicitly.

Original downsampling applies a low-pass filter and an integer stride derived from
image size and `maxSize`; it does not guarantee a strict output dimension limit.
`false` skips this step. The legacy `'fast'` setting also skips it: older versions
performed that resize during image loading, which the current package does not do.

`bitDepth` affects the stability constants, not image decoding or data storage.
Changing it does not convert 8-bit input into higher precision data. Zero stability
constants can create undefined divisions in legacy modes. The `gaussian` profile
preserves the authors' piecewise rule for degenerate patches. Use the defaults
unless reproducing a specific reference configuration.

## Downsampling and map size

For `original` and `wang`, the stride is
`max(1, round(min(width,height) / (maxSize ?? 256)))`. The retained dimensions
are `ceil(width / stride)` by `ceil(height / stride)`. `maxSize` is not a bound
on the longer dimension. A dense k×k map then has retained width/height minus
k plus one; legacy `fast` uses the next odd k when an even window is requested.
Bezkrovny instead returns `ceil(retainedWidth/k)` by `ceil(retainedHeight/k)`.

The two automatic modes differ in the averaging-window origin for even strides.
`wang` follows MATLAB; `original` retains the historical port. Both convert RGB
to rounded byte luminance before averaging. Only Weber then rounds averaged
samples to integers. `false` and legacy `fast` downsampling leave the pixels
unscaled; perform any desired resize explicitly before comparison.

## Results

| Field         | Meaning                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------- |
| `mssim`       | Mean structural similarity score; not the separate multi-scale MS-SSIM metric                 |
| `ssim_map`    | `{ width, height, data }` with local scores in row-major order, present only with `map: true` |
| `performance` | Elapsed comparison time in milliseconds, excluding decoding                                   |

Map dimensions depend on downsampling and implementation. Do not assume the map
has the same dimensions as the input. A score of `1` indicates maximum similarity
under the configuration, not proof of exact RGBA equality. Negative scores are possible; scores are not percentages.
There is no universal threshold for acceptable quality.

The `gaussian`, `weber`, `fast`, and `original` implementations throw `RangeError` if either
effective image dimension after downsampling is smaller than `windowSize`. Bezkrovny preserves partial
windows, including 1x1 images.

## Validation

Version 4 rejects malformed image objects, non-byte storage, mismatched dimensions,
and buffers whose length differs from exactly `width * height * 4`. Both dimensions
and the RGBA byte count must be positive safe integers. Byte views from another
realm and views into larger backing buffers are accepted; the view length determines
the pixel count. Validation does not copy the input pixels.

Unknown option names and invalid enum values throw `TypeError`. Numeric options
must be finite: `k1` and `k2` are nonnegative and must not overflow their squared
stability constants; `windowSize` and `maxSize` are positive safe integers;
`bitDepth` is an integer from 1 through 32. An explicit `maxSize: undefined` retains
the default downsampling fallback. Undefined values for other numeric options are
invalid, rather than silently overriding defaults and propagating NaN.

Malformed object/data/enum types produce `TypeError`; invalid dimensions, lengths,
numeric options, and oversized windows produce `RangeError`. Messages identify the
input or option involved. Input arrays and the options object are never mutated.
Zero stability constants remain available for reference/UQI use. Degenerate
legacy comparisons can have undefined results; the author profile uses its
documented piecewise rule.

To reproduce a result, record the package version, decoded pixels, dimensions,
algorithm, grayscale conversion, window, stability constants, bit depth, and
resize/downsample settings. For timing, measure several warmed-up comparisons on
the target device; the `performance` field is not a portable benchmark.

For the legacy `fast` implementation, an even `windowSize` uses the next odd kernel
size. For example, `windowSize: 2` requires an effective image of at least 3x3.
Other implementations use the configured size directly. Validation follows the
actual kernel without changing its arithmetic or silently choosing another window.

Large-window Weber comparisons use widened sum buffers in 4.x to prevent signed
32-bit overflow. Scores for previously overflowing comparisons intentionally change;
see [Migration](Migration.md) and [performance notes](Performance.md).

## Author-reference profile

Use `{ ssim: 'gaussian' }` to reproduce the authors' Gaussian SSIM configuration.
This selects `rgb2grayVersion: 'matlab'` and `downsample: 'wang'` unless explicitly
overridden. Explicit legacy profiles retain their historical preprocessing defaults.
Explicit even Gaussian windows keep the requested size. See [Reference fidelity](Reference-fidelity.md)
for the full published-score and numerical contract.
