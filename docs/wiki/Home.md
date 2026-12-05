# SSIM.js

Compare two decoded RGBA images synchronously and get a structural-similarity
score and an optional local map. The same API works in Node.js and evergreen browsers,
with TypeScript declarations and no runtime dependencies. Use `{ map: true }`
when you need local scores; the default returns the mean score.

[Quick start](../../README.md#quick-start) · [Interactive demo](../../demo/README.md) · [API](../Usage.md)

Version 5 defaults to the original authors' Gaussian SSIM reference, with
MATLAB-compatible luminance and scale alignment. Consumers need no runtime dependencies. The complete core is 4.91 KiB gzip;
[measured bundle sizes](../bundle-size.json) include the optional browser entry.

## Start with the task

| Task                                                     | Read                                                                                                     |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Compare decoded pixels and understand the result         | [Usage](../Usage.md)                                                                                     |
| Load files, use Canvas, or move work off the UI thread   | [Node and browsers](../Node-and-Browsers.md)                                                             |
| Choose a reference-faithful or compatible profile        | [Algorithms](../Algorithms.md) and [FAQ](../FAQ.md)                                                      |
| Check numerical correctness against the papers           | [Author-reference fidelity](../Reference-fidelity.md) and [Results validation](../Results-Validation.md) |
| Compare throughput without mixing metrics                | [Library comparison](../Comparison.md) and [Performance](../Performance.md)                              |
| Evaluate screenshot, compression and duplicate workflows | [Measured applications](../Applications.md)                                                              |
| Upgrade from the published package                       | [Migration](../Migration.md)                                                                             |

## Choose a profile

`ssim(a,b)` selects the author-reference Gaussian profile. The published LIVE/IVC
validation checks all 1,167 scores to floating-point precision; see the study for
exact bounds and settings. Use `{ ssim: 'weber' }` for the previous default pipeline.
`fast` and `original` retain legacy Gaussian behavior; Bezkrovny provides coarse
blocks. Their scores are not all interchangeable.

A score is not a percentage or exact-pixel equality check. `mssim` means mean
SSIM, not the separate MS-SSIM algorithm. See [Migration](../Migration.md) when
upgrading existing thresholds and [browser loading](../Node-and-Browsers.md)
for convenient URL/File input, Canvas and workers.

## Contribute and maintain

- [Validation](../Validation.md): equations, full maps, published scores, package and browser gates.
- [Contributor agreements](../Contributors.md): attribution, original terms and prepared signing enforcement.
- [Dependencies](../Dependencies.md): tool/dependency decisions and retired code.
- [Modernization](../Modernization.md): architecture and implementation.
- [Release](../Release.md), [release status](../Release-status.md) and [setup access](../Setup-access.md): verified local evidence and remaining external steps.
- [All-mode study](../All-mode-optimization.md): dated optimization experiments.

Historical plots remain in [Results validation](../Results-Validation.md) with
clear provenance. They do not override the new published-reference checks.
