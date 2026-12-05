# Historical algorithm guide — 5.0.0

Archived API description. Since 5.0.1 only Gaussian and Weber are supported.
See the [current guide](../Algorithms.md).

# SSIM algorithms and author-reference fidelity

The four legacy modes and the new author-reference Gaussian profile compare local luminance, contrast, and structure using the SSIM equation:

$$
\operatorname{SSIM}(x,y)=
\frac{(2\mu_x\mu_y+C_1)(2\sigma_{xy}+C_2)}
{(\mu_x^2+\mu_y^2+C_1)(\sigma_x^2+\sigma_y^2+C_2)}.
$$

For normalized weights $w_i$, the five required moments are
$\sum w_i x_i$, $\sum w_i y_i$, $\sum w_i x_i^2$,
$\sum w_i y_i^2$, and $\sum w_i x_i y_i$. Variance is the weighted
second moment minus the squared mean; covariance subtracts the product of means.
These are population moments, with no sample-variance correction. Constants use
$C_1=(k_1(2^{\text{bitDepth}}-1))^2$ and similarly for $C_2$.

The `gaussian` profile uses the separable Gaussian core with corrected MATLAB
preprocessing; see [Reference fidelity](../Reference-fidelity.md). `fast` and
`original` retain their historical preprocessing and differ from published author
scores despite agreeing closely with each other.

This is the implementation model now: prepare luminance samples, compute five
moments, evaluate the equation, and pool the local scores. It no longer needs a
JavaScript imitation of MATLAB's matrix arithmetic API.

Version 5 selects `gaussian` by default. Its odd-window filter pairs symmetric
taps: `w*xLeft + w*xRight` becomes `w*(xLeft+xRight)`. The same full Gaussian
weights and Float64 moments are used; no tail taps are omitted, approximated or
converted to Float32. The changed summation order can change the last floating-point
bits. The complete current published-score run has maximum mean-score error
8.18e-14, and centered-moment/negative-score tests check maps independently.
Explicit legacy kernels keep their old tap order. A direct-loop exact-order probe
did not show a reliable original-mode gain, so that probe was not adopted.

| Option      | Local weights and locations                                    | Numerical details                                                                                                             |
| ----------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `gaussian`  | Gaussian, sigma 1.5, every valid location                      | Author-reference MATLAB luminance and scale alignment; separable odd/direct even windows                                      |
| `weber`     | Uniform square, every valid pixel location                     | Rounds downsampled luminance to integers; retains legacy 1/1024 variance/covariance truncation; rolling exact integer moments |
| `fast`      | Gaussian, sigma 1.5, every valid location                      | Separable filtering; an even requested window uses the next odd size                                                          |
| `original`  | Gaussian, sigma 1.5, every valid location                      | Direct two-dimensional reference weights; supports even sizes as requested                                                    |
| `bezkrovny` | Uniform non-overlapping squares, including partial edge blocks | Exact byte moments for small default blocks, centered fallback otherwise; no fixed-point truncation; a coarse map             |

`fast` and `original` are mathematically equivalent for the same **odd** window
and prepared pixels. Floating-point tap order/normalization can change the last
few bits. `weber` and `bezkrovny` share uniform weighting but differ in sampling,
edge coverage, and quantization. Uniform and Gaussian weighting do not generally
produce equal scores. A smaller/faster map is a different amount of work.

The default author profile uses MATLAB-compatible byte luminance. The legacy
integer grayscale option uses `(77R + 150G + 29B + 128) >> 8`; the legacy
original option retains the rounded MATLAB coefficients. Alpha is ignored.
Automatic downsampling averages **already converted grayscale bytes**,
with repeated-edge symmetric reflection, then Weber rounds its retained samples.
Changing the order to average RGB first would change the algorithm's inputs.

## Verification and numerical contract

The recorded **legacy full-index** run (bundle `1d6190df`, before the canonical
profile was added) covers 1,201 image pairs: all 195 IVC records,
24 Lena/aspect-ratio records, and all 982 LIVE records. Both grayscale modes and
all four algorithms produce 9,608 compatibility comparisons and **573,596,420
checked map values**. Encoded-file and decoded-RGBA hashes, settings, per-image
scores, and maximum errors are in [the corpus report](../benchmarks/corpus-node24.json).

| Comparison                                            | Maximum local-map difference | Maximum mean difference |
| ----------------------------------------------------- | ---------------------------: | ----------------------: |
| Current Weber vs 3.5.0                                |                     2.22e-16 |                1.84e-14 |
| Each legacy Gaussian mode vs its 3.5.0 implementation |                            0 |                       0 |
| Bezkrovny vs 3.5.0                                    |                     3.89e-15 |                3.33e-16 |
| Gaussian `fast` vs `original`, same odd window        |                     4.45e-12 |                2.03e-13 |

The last row compares **different evaluation orders**, rather than a rewrite to
its own reference. The maximum Gaussian sibling map difference is below the
separate 1e-10 sibling-map threshold; mean and legacy-compatibility thresholds
are 1e-12. Uniform and coarse scores are not asserted equal to Gaussian scores:
maximum mean differences are 0.129 for Weber and 0.147 for Bezkrovny in this corpus.

Reproduce a shorter stratified run with `npm run validate:corpus` (269 pairs),
or the complete index with `npm run validate:corpus -- --all-live`. Supply
`--output /tmp/corpus.json` to save a report. Independent constant, checkerboard,
fractional-window, and overflow tests complement compatibility. No expected
scientific score files are regenerated.

The rewritten Gaussian kernels preserve the legacy arithmetic, including its 2x2
box shortcut. Weber now evaluates the displayed denominator as one product and
pools row sums with compensated accumulation instead of dividing for every window.
That preserves its weights, windows, rounding, and moment quantization; compatibility
checks allow **1e-12 absolute error** for maps and means rather than bitwise equality.
The byte-block Bezkrovny shortcut also preserves the equation within this
tolerance: its scaled-moment evaluation can change the last floating-point bits.
The large-window overflow correction remains an intentional, much larger fix.

With zero stability constants, legacy modes can produce undefined (NaN) scores.
`fast` and `original` retain the historical port's handling when either constant
underflows to zero. The `gaussian` profile follows the author's piecewise
formula instead, including a score of 1 for two zero-valued patches. See
[Reference fidelity](../Reference-fidelity.md) for the scope and independent checks.
Scores are not probabilities and can be negative; implementations do not silently
clamp them to `[0, 1]`.

Two further independent equivalence tests make the shared equation explicit:
with one-pixel windows all four modes reduce to the luminance-only closed form;
with four integer pixels per window, uniform dense and aligned coarse windows
agree because their moments are exactly representable at Weber's fixed-point
resolution. Those conditions do not imply equality for other window weights,
quantization, sampling locations, or partial edges.
