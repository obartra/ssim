# Results validation, December 2026 update

Archived. Current results are on the [research page](https://obartra.github.io/ssim/research.html) and in [Reference fidelity](../Reference-fidelity.md).

## Current reference results

The 5.x `gaussian` profile reproduces the SSIM authors' published numerical results.

A full run checks **982 LIVE records and 185 IVC distorted images**, with maximum
absolute mean-score error **8.17e-14**. Published MAT scores are exported unchanged;
encoded/decoded input hashes and settings are recorded. This is separate from
compatibility with the old JavaScript implementation.

```js
const result = ssim(referenceRGBA, testRGBA, { ssim: 'gaussian' })
```

The author-reference Gaussian profile is the default in SSIM.js 4.
Select `{ ssim: 'weber' }` for the previous default pipeline.

| Subjective dataset | Rated distorted images | Reproduced Spearman | Reproduced Kendall tau-b |
| --- | ---: | ---: | ---: |
| LIVE Release 2 | 779 | 0.947904 | 0.796291 |
| IVC | 185 | 0.901820 | 0.722305 |


LIVE's 203 original-image records are included in numerical reproduction but
excluded from subjective correlation. LIVE uses negated DMOS so higher means
better quality; IVC MOS already has that direction. These are rank correlations,
not a new subjective experiment or proof of universal perceptual superiority.

See [Reference fidelity](../Reference-fidelity.md) for mathematical equivalence,
preprocessing corrections, competitor settings, raw reports and limitations;
[Validation](../Validation.md) covers the independent equations, maps and browser gates.

## What changed from the historical wiki explanation?

The old page attributed roughly 1% disagreement to possible MATLAB/Octave behavior,
unreported study settings or dataset changes. Those explanations were speculative.
The current investigation verified the reference code and score files against the
authors' downloads and traced the port/recreation's mismatch to even-box sampling
alignment and grayscale-coefficient precision. Correcting those conventions removes
the discrepancy in the full published-score run.

It is therefore inaccurate to present the historical mismatch as evidence that
the authors' code disagrees with their published results. Matching an Octave
recreation or the old port alone does not establish published-reference fidelity.

## Historical plots

The older images remain available as research provenance. They have not been
regenerated as current 5.x accuracy measurements:

| Historical published-score plot                                                          | Historical recreation plot                                                                  |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| ![Historical published SSIM versus normalized opinion](../../generate/reported_results.png) | ![Historical Octave recreation versus normalized opinion](../../generate/computed_results.png) |

The old quoted correlation/RMSE figures have incomplete calculation/normalization
provenance and are not used as current accuracy claims. They must not be compared
directly with the fresh Spearman/Kendall results above. The exact old page is
preserved in [the historical archive](Results-validation-original.md),
with its superseded assertions explicitly identified.

Earlier Bezkrovny plots also describe a historical configuration:

| JPEG                                                                    | Gaussian blur                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![Historical Bezkrovny JPEG comparison](../../generate/bezkrovny/jpeg.png) | ![Historical Bezkrovny blur comparison](../../generate/bezkrovny/gblur.png)        |
| White noise                                                             | Fast fading                                                                     |
| ![Historical Bezkrovny noise comparison](../../generate/bezkrovny/wn.png)  | ![Historical Bezkrovny fading comparison](../../generate/bezkrovny/fastfading.png) |

Bezkrovny uses different sampling from the Gaussian reference. A high correlation
with MOS does not make their numerical scores interchangeable.

## Reproduce the current checks

From the repository root, after `npm ci` and `npm run build`:

```sh
npm run validate:reference -- --output /tmp/author-reference.json
npm run validate:corpus -- --output /tmp/legacy-compatibility.json
```

The first command tests the independent published reference; the second tests
legacy compatibility in both historical grayscale modes. Optional competitor and
subjective-analysis commands are in [Reference fidelity](../Reference-fidelity.md).
Historical MATLAB/Octave workflows remain documented under
[research artifacts](../../generate/README.md); they do not replace the new gate.
