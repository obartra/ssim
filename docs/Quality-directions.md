# Can a different structural metric rank quality better?

This study ran four fixed metric configurations locally on all 964 distorted LIVE/IVC image records already supplied with this repository. This explores whether multi-scale evaluation, explicit chroma and different pooling merit a separate optional quality metric. It does not modify SSIM.js's author-reference score or establish a new metric's mathematical conformance.

## Measured quality ranking

Higher Spearman means stronger ranking agreement with existing human ratings. LIVE DMOS is negated; IVC MOS is used directly. These are measured predictions and recalculated ranks, not correlations quoted from a package author.

Full available-sample correlations, with coverage stated per metric:

| Fixed metric                    | LIVE Spearman (records) | IVC Spearman (records) |
| ------------------------------- | ----------------------: | ---------------------: |
| SSIM.js canonical Gaussian      |          0.947904 (779) |         0.901820 (185) |
| BlazeDiff Rust MS-SSIM          |          0.950811 (779) |         0.859713 (185) |
| BlazeDiff Rust Lab / chroma .25 |          0.922037 (779) |         0.825639 (185) |
| Same Lab profile + MAD pooling  |          0.927338 (758) |         0.851727 (185) |

The MAD profile fails on 21 LIVE records. For an identical-record comparison across all four profiles, the following table restricts LIVE to the 758 records where every profile is finite. **The canonical full-LIVE correlation remains 0.947904; the lower subset value is not a library regression.** Bootstrap intervals below refer to this common subset.

| Fixed metric                    | LIVE Spearman | IVC Spearman |
| ------------------------------- | ------------: | -----------: |
| SSIM.js canonical Gaussian      |      0.943774 |     0.901820 |
| BlazeDiff Rust MS-SSIM          |      0.946864 |     0.859713 |
| BlazeDiff Rust Lab / chroma .25 |      0.915726 |     0.825639 |
| Same Lab profile + MAD pooling  |      0.927338 |     0.851727 |

| Dataset | All records | Common finite records | Content groups |
| ------- | ----------: | --------------------: | -------------: |
| LIVE    |         779 |                   758 |             29 |
| IVC     |         185 |                   185 |             10 |

Nonfinite outputs by profile: SSIM.js canonical Gaussian: LIVE 0, IVC 0; BlazeDiff Rust MS-SSIM: LIVE 0, IVC 0; BlazeDiff Rust Lab / chroma .25: LIVE 0, IVC 0; Same Lab profile + MAD pooling: LIVE 21, IVC 0. Correlations use the same finite subset across all four profiles within each dataset. The canonical baseline is also checked independently on every original record against its published value, and its full-dataset correlations match the preceding reference report.

### Uncertainty from source content

Five hundred paired source-content bootstrap samples, seed 20261129, produce these descriptive 95% delta intervals:

| Delta from canonical SSIM       | LIVE paired content interval | IVC paired content interval |
| ------------------------------- | ---------------------------: | --------------------------: |
| BlazeDiff Rust MS-SSIM          |            -0.0004 to 0.0060 |          -0.0863 to -0.0045 |
| BlazeDiff Rust Lab / chroma .25 |           -0.0344 to -0.0216 |          -0.1396 to -0.0175 |
| Same Lab profile + MAD pooling  |           -0.0229 to -0.0098 |          -0.0868 to -0.0143 |

These are conditional on the four fixed metric choices, not simultaneous intervals, new human judgments or confirmation on a new dataset. No metric was fitted and no chroma weight or pooling parameter was tuned after observing this run. Existing LIVE/IVC images have already informed earlier research, so they cannot serve as an untouched external confirmation. Content-group counts, finite exclusions and raw predictions remain visible.

## Exactly what changed between profiles

- **Canonical SSIM.js:** current author Gaussian default, unchanged, recomputed for every image and checked against published means within 1e-10.
- **Pinned Rust MS-SSIM:** public five-scale default from @blazediff/ssim-native 6.2.1, with its default product pooling/weights.
- **Lab/chroma:** the same package's perceptual pipeline, explicit Lab color, chroma weight .25 and mean pooling; other settings are public defaults.
- **Lab/MAD:** the same Lab/chroma profile with MAD pooling and deviation weight 1.

The external pipelines differ in preparation, precision, scale handling, channel combination and pooling. A correlation difference cannot be attributed to any one knob as a controlled causal effect. The chroma weight .25 is a fixed exploratory choice, not a recommended or universally calibrated value. These scores are different algorithms and cannot replace the authors' mean SSIM while claiming identical results.

## Implications for the library

Preserve canonical SSIM and its published-reference tests as a clear contract. Regional map diagnostics already offer a measurable improvement for the planted local-defect task in [the application study](Applications.md), without changing local SSIM calculations. They also perform worse than the mean on the constructed duplicate task, so different application policies should stay explicit.

Treat multi-scale/color-aware quality as a separate optional algorithm only if it earns its cost on independent data and has a validated mathematical reference. A credible adoption gate includes per-distortion results and source-group validation on KADID-10k or BAPPS; the learned model's earlier LIVE gain and IVC regression already demonstrate why optimizing one corpus is insufficient. Performance, initialization, bundle size and RGB/alpha/color-management behavior must be measured as complete public calls before shipping.

The user-facing core remains zero-dependency JavaScript. No Rust/native dependency, learned model, chroma weight, new pooling default or public API was added by this experiment. Per-call times in raw data include complete decoded-RGBA calls but are diagnostics, not an isolated throughput comparison. [Existing performance evidence](Rust-changing-images.md) remains separate.

## Reproduce and inspect

Use the existing root/private comparator installs and the pinned NumPy/SciPy analysis environment in [reference requirements](../generate/reference-requirements.txt).

```sh
node benchmarks/applications/quality-variants.mjs
python scripts/analyze-application-quality.py
node scripts/report-application-quality.mjs
```

[Raw predictions, encoded/decoded hashes and fixed options](../benchmarks/applications/results/quality-variants.json); [correlations and paired bootstrap](../benchmarks/applications/results/quality-analysis.json). Sources and the native binary are hashed before/after the run; report generation verifies them again and independently recalculates Spearman in JavaScript against SciPy's results. Dataset use does not add those images to consumer packages or alter their existing provenance.
