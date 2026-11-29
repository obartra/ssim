# SSIM.js

Compare two decoded RGBA images synchronously and get a structural-similarity
score plus a local map. The same API works in Node.js and evergreen browsers,
with TypeScript declarations and no runtime dependencies.

**This is the prepared, unpublished 4.x documentation.** The last checked stable
npm release is **3.5.0**. Its shared API works, but the new `gaussian` author profile
and 4.x behavior are not available by installing 3.5.0. Nothing in this local wiki
refresh has been published.

For installation and a first complete call, start with the
[README quick start](../../README.md#quick-start). To use the new profile now,
[build and install the local candidate](../../README.md#try-the-candidate-locally).
Then choose the task below.

## Start with the task

| Task                                                   | Read                                                                                                     |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Compare decoded pixels and understand the result       | [Usage](../Usage.md)                                                                                     |
| Load files, use Canvas, or move work off the UI thread | [Node and browsers](../Node-and-Browsers.md)                                                             |
| Choose a reference-faithful or compatible profile      | [Algorithms](../Algorithms.md) and [FAQ](../FAQ.md)                                                      |
| Check numerical correctness against the papers         | [Author-reference fidelity](../Reference-fidelity.md) and [Results validation](../Results-Validation.md) |
| Compare throughput without mixing metrics              | [Library comparison](../Comparison.md) and [Performance](../Performance.md)                              |
| Upgrade from the published package                     | [Migration](../Migration.md)                                                                             |

## Choose a profile

In the 4.x candidate, `{ ssim: 'gaussian' }` selects the authors' Gaussian settings,
including corrected MATLAB luminance and sampling alignment. The recorded full
reference run reproduces all 1,167 published LIVE/IVC scores to floating-point
precision. See the linked study for exact error bounds, settings and limitations.

`ssim(a,b)` still uses Weber for compatibility. `fast` and `original` retain the
old Gaussian pipeline; Bezkrovny offers coarse blocks. Their outputs are not all
numerically interchangeable. A score is not a percentage or an exact-byte equality
assertion, and `mssim` does not mean the separate MS-SSIM algorithm.

## Contribute and maintain

- [Validation](../Validation.md): equations, full maps, published scores, package and browser gates.
- [Contributor agreements](../Contributors.md): attribution, original terms and prepared signing enforcement.
- [Dependencies](../Dependencies.md): tool/dependency decisions and retired code.
- [Modernization](../Modernization.md): architecture and the local candidate.
- [Release](../Release.md), [release status](../Release-status.md) and [setup access](../Setup-access.md): verified local evidence and remaining external steps.
- [All-mode study](../All-mode-optimization.md): dated optimization experiments.

Historical plots remain in [Results validation](../Results-Validation.md) with
clear provenance. They do not override the new published-reference checks.
