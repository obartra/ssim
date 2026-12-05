# Frequently asked questions

## Which version does this guide describe?

SSIM.js 4. The authors' Gaussian reference profile is the default; explicit legacy
profiles remain available. See [Migration](Migration.md) for score changes and
`legacy/v3` for the previous release line.

## What input does SSIM.js accept?

Two decoded RGBA objects with matching positive integer `width`/`height` and exactly
`width * height * 4` bytes in `data`. Browser `ImageData`, `Uint8Array`,
`Uint8ClampedArray`, and Node `Buffer` work. Decode files/URLs first; the comparison
itself is synchronous. See [image-loading examples](Node-and-Browsers.md).

Alpha is ignored. Composite transparent images against the same background before
comparing if rendered transparency matters. Apply the same orientation, color
handling and dimensions to both images. The library does not align or resize them.

## Which algorithm should I choose?

| Goal                                          | Selection               |
| --------------------------------------------- | ----------------------- |
| Reproduce the authors' Gaussian reference     | Default `ssim(a, b)`    |
| Keep the existing 3.5.0 default configuration | `{ ssim: 'weber' }`     |
| Use a coarse map with partial edge blocks     | `{ ssim: 'bezkrovny' }` |
| Reproduce the old optimized Gaussian path     | `{ ssim: 'fast' }`      |
| Reproduce the old direct MATLAB-port path     | `{ ssim: 'original' }`  |

The names `original` and `fast` describe implementation history. They do not give
stronger author-reference fidelity than `gaussian`. See [Algorithms](Algorithms.md)
and [Reference fidelity](Reference-fidelity.md) for exact configuration differences.

## Why does original differ from the authors' published scores?

The historical port/recreation uses a different sampling origin for even-sized
averaging windows and rounded grayscale coefficients. The new Gaussian profile
corrects both. It matches all 1,167 published LIVE/IVC records within 8.18e-14 in
the recorded run, and reproduces their reported rank correlations. This does not
show that the authors' published data were inconsistent.

The old `fast` and `original` profiles remain compatible. Opting into `gaussian`
can change scores by up to about 0.047 on LIVE and 0.122 on IVC; review application
thresholds when switching. A matching decoded image/configuration is necessary
for meaningful comparisons across implementations.

## Does the npm package include an image-file CLI?

No image-loading CLI is exposed by the current package manifest. Use the runnable
Node file example in [Node and browsers](Node-and-Browsers.md). The repository's
`research` and validation commands are development/reproduction tools, not a
replacement public image-loading API. Old wiki path/CLI examples are historical.

## Where is the local map?

The default result contains the mean score. Request `{ map: true }` to include
`ssim_map`. All required local windows still contribute to score-only results;
this is an output/allocation choice, not a sparse or approximate SSIM algorithm.

## Is the score a percentage? Can it be negative?

SSIM is a similarity measure, not a percentage or probability. Negative covariance
can produce negative scores; a contrast-reversed checkerboard is an analytical
example. Do not clamp the returned values before numerical validation. A higher
mean score generally indicates greater similarity under the chosen configuration.

There is no universal pass/fail threshold. Calibrate it using representative
examples and the kinds of changes your application considers acceptable.

## Does a score of 1 prove that every pixel is identical?

No. Alpha is ignored; different colors can map to the same luminance; downsampling
and window selection can hide local differences. Other libraries may also use
alternative pooling rules. If exact byte equality is required, compare the decoded
buffers directly. SSIM answers a structural-similarity question.

## Does mssim mean multi-scale SSIM?

No. The result field `mssim` is the **mean of local SSIM scores**. It is not MS-SSIM,
the distinct multi-scale algorithm. Historical MS-SSIM/IW-SSIM research files in
this repository do not add those algorithms to the public runtime API.

## Does maxSize cap both image dimensions?

No. With automatic downsampling, the stride is based on the shorter dimension;
`maxSize` is a scale parameter, not an output-size guarantee. A 512×512 image at
`maxSize: 256` uses stride 2, retaining 256×256 samples and a 246×246 map with an
11-pixel dense window. A 256×1024 image uses stride 1 and retains its dimensions.
Use `downsample: false` to keep every input sample, accepting the extra work.

## Why does a small image throw RangeError?

Dense Gaussian/Weber windows must fit after downsampling. The legacy `fast` mode
rounds an even window to the next odd size: a requested window of 2 needs at least
3×3 effective pixels. `gaussian` retains the requested even size. Bezkrovny supports
partial blocks, including 1×1 inputs. See [Usage](Usage.md) for validation rules.

## Why do browsers or decoders produce different scores?

First compare decoded RGBA bytes, then package version, profile, grayscale,
downsampling and window settings. Color management, orientation and alpha
compositing can change the inputs. Sharing a decoded fixture isolates the library
from decoder differences. Historical Octave decoder warnings are additional
possible input differences, not an explanation for every reference discrepancy.

## Is WASM or a native executable required?

No. The library is synchronous JavaScript with zero runtime dependencies. The
measured own WASM/Go probes were excluded because they did not justify shipping.
That does not establish that every possible WASM design is slower. External SIMD
comparisons have different precision/output contracts. See [Performance](Performance.md).

## How do I keep a browser UI responsive?

Run large comparisons in a worker. Loading/decoding can be asynchronous, but `ssim`
itself is synchronous. The [worker example](Node-and-Browsers.md#browser-worker)
keeps the comparison off the main thread. The `performance` result is coarse
elapsed milliseconds, not a portable performance guarantee.

## Which browsers have actually been tested?

Local evidence covers Chromium, Firefox, WebKit and current/previous vendor
Chrome, Edge and Firefox builds. WebKit is an engine proxy, not an actual Safari
release test. Actual Safari and hosted Windows/macOS checks remain external
release gates. See [Validation](Validation.md) for the recorded versions and limits.
