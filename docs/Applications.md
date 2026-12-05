# Measured applications beyond a single quality score

> Version note: the multi-algorithm measurements below are recorded historical
> evidence from the modernization study. Since 5.0.1, the public API supports only
> Gaussian and Weber; removed algorithms are available only as pinned private
> research fixtures. See [Algorithms](Algorithms.md) and [Migration](Migration.md).

This is our own local exploratory study: 704 image pairs, 16 measurements and a two-gate application rule, with three repeated calls per tool. It tests operational policies and planted changes, not new human labels. The canonical author-reference SSIM equation, score, defaults and consumer dependencies are unchanged.

Measured 2026-11-29T22:42:53.324Z; Node v24.22.3, AMD EPYC 9V74 80-Core Processor, Canvas 3.2.3. New private comparators are ODiff 4.5.0, Resemble.js 5.0.0 and looks-same 10.0.1. Resemble's obsolete optional Canvas is overridden to our supported 3.2.3; the override is part of the recorded lock.

## What the measurements support

- **Regional screenshot diagnostics:** under the lossless-screenshot policy, the default mean detects 40/112 planted changes; regional 16×16 SSIM detects 96/112. Their evaluation false alarms are 0/32 and 0/32 respectively. These are conditional results on generated UIs, not a real-browser defect-detection claim.
- **A separate color guard:** regional SSIM plus regional RGB detects 112/112 with 0/32 false alarms. Equal-rounded-luminance changes demonstrate why luminance SSIM alone cannot enforce color fidelity.
- **Aligned thumbnail duplicate verification:** the default's evaluation AUROC is 1.000. At its independently calibrated threshold it rejects 24/24 unrelated-image pairs while falsely rejecting 0/72 same-source transformations. This is not crop-invariant, semantic or large-index duplicate retrieval.
- **Compression selection:** actual JPEG bytes can be minimized subject to a caller-selected SSIM target. The measured savings below establish an engineering tradeoff, not human acceptability or superiority over another perceptual metric.

Dedicated pixel tools and the regional RGB guard also catch all 112 strict-policy defects with no evaluation false alarms. The hybrid adds no detection benefit over regional RGB alone in this pilot. These results justify useful diagnostics, not an SSIM superiority claim.

![Source-checked missing-icon, equal-luminance color and tiny-mark probes](assets/application-probes.png)

## Screenshot policy, grouping and calibration

Thirty-two independently generated source screenshots use text, panels, colored buttons and icons at 320×240 or 768×512. All ten variants of one source stay together: 16 sources calibrate thresholds and 16 different sources evaluate. They share a synthetic rendering family and fixed font stack; no real-site or cross-browser labels are implied.

For each continuous metric, calibrate the largest damage score among accepted calibration variants, then flag strictly larger scores. This ensures zero calibration false alarms, not zero evaluation false alarms. No evaluation labels tune the thresholds. looks-same's adapter returns only equality, so its existing boolean decision is evaluated directly rather than applying a meaningless learned threshold to a boolean. Its calibration errors remain in the raw results. The hybrid applies an OR to separately calibrated regional SSIM and regional RGB gates; it is not a newly defined SSIM score.

### Lossless screenshot policy

Accept exact copies and deterministic per-channel ±1 rounding noise. Reject all seven planted defect classes. JPEG is excluded from this policy. Evaluation has 112 defect pairs and 32 accepted pairs.

| Method                              | Evaluation AUROC | Detected / planted changes | False alarms / accepted pairs |
| ----------------------------------- | ---------------: | -------------------------: | ----------------------------: |
| **SSIM.js default Gaussian**        |            0.714 |             40/112 (35.7%) |                   0/32 (0.0%) |
| SSIM.js full-resolution mean        |            0.643 |             40/112 (35.7%) |                   1/32 (3.1%) |
| Regional SSIM, 16×16                |            0.893 |             96/112 (85.7%) |                   0/32 (0.0%) |
| Regional SSIM, 32×32                |            0.893 |             96/112 (85.7%) |                   0/32 (0.0%) |
| Worst single SSIM window            |            0.893 |             96/112 (85.7%) |                   1/32 (3.1%) |
| SSIM.js Weber                       |            0.732 |             56/112 (50.0%) |                   0/32 (0.0%) |
| SSIM.js Bezkrovny                   |            0.804 |             56/112 (50.0%) |                   1/32 (3.1%) |
| BlazeDiff JS Gaussian               |            0.786 |             56/112 (50.0%) |                   0/32 (0.0%) |
| BlazeDiff Rust Gaussian             |            0.786 |             56/112 (50.0%) |                   0/32 (0.0%) |
| 4bitlabs block SSIM                 |            0.734 |             48/112 (42.9%) |                   0/32 (0.0%) |
| pixelmatch                          |            1.000 |           112/112 (100.0%) |                   0/32 (0.0%) |
| Global RGB RMSE                     |            0.964 |            104/112 (92.9%) |                   0/32 (0.0%) |
| Regional RGB RMSE                   |            1.000 |           112/112 (100.0%) |                   0/32 (0.0%) |
| Resemble.js                         |            1.000 |           112/112 (100.0%) |                   0/32 (0.0%) |
| looks-same (fixed default decision) |            1.000 |           112/112 (100.0%) |                   0/32 (0.0%) |
| ODiff                               |            1.000 |           112/112 (100.0%) |                   0/32 (0.0%) |
| **Regional SSIM + RGB guard**       |    — (two gates) |           112/112 (100.0%) |                   0/32 (0.0%) |

Per-class counts below show **flagged / total**. Flagging a planted change is a hit; flagging a nuisance is a false alarm. No method is credited merely for a high whole-frame similarity.

| Planted change / nuisance | **SSIM.js default Gaussian** | Regional SSIM, 16×16 | Regional RGB RMSE | **Regional SSIM + RGB guard** | pixelmatch | ODiff | looks-same (fixed default decision) |
| ------------------------- | ---------------------------: | -------------------: | ----------------: | ----------------------------: | ---------: | ----: | ----------------------------------: |
| identical                 |                         0/16 |                 0/16 |              0/16 |                          0/16 |       0/16 |  0/16 |                                0/16 |
| rounding-noise            |                         0/16 |                 0/16 |              0/16 |                          0/16 |       0/16 |  0/16 |                                0/16 |
| missing-icon              |                         0/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| missing-text              |                         8/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| moved-button              |                         8/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| color-only                |                         0/16 |                 0/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| border-line               |                         8/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| tiny-mark                 |                         0/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |
| blur                      |                        16/16 |                16/16 |             16/16 |                         16/16 |      16/16 | 16/16 |                               16/16 |

### More tolerant screenshot policy

Also accept JPEG quality .99 as a nuisance in both calibration and evaluation. This deliberately asks the detector to tolerate codec artifacts while catching small edits; some applications would reject that policy. Evaluation has 112 defect and 48 accepted pairs. The default detects 40/112 and the 16×16 regional rule detects 96/112. Policy changes can reverse or weaken an apparent win.

| Method                              | Evaluation AUROC | Detected / planted changes | False alarms / accepted pairs |
| ----------------------------------- | ---------------: | -------------------------: | ----------------------------: |
| **SSIM.js default Gaussian**        |            0.762 |             40/112 (35.7%) |                   0/48 (0.0%) |
| SSIM.js full-resolution mean        |            0.714 |             40/112 (35.7%) |                   1/48 (2.1%) |
| Regional SSIM, 16×16                |            0.881 |             96/112 (85.7%) |                   0/48 (0.0%) |
| Regional SSIM, 32×32                |            0.881 |             96/112 (85.7%) |                   0/48 (0.0%) |
| Worst single SSIM window            |            0.881 |             96/112 (85.7%) |                   1/48 (2.1%) |
| SSIM.js Weber                       |            0.774 |             56/112 (50.0%) |                   0/48 (0.0%) |
| SSIM.js Bezkrovny                   |            0.822 |             56/112 (50.0%) |                   1/48 (2.1%) |
| BlazeDiff JS Gaussian               |            0.833 |             56/112 (50.0%) |                   0/48 (0.0%) |
| BlazeDiff Rust Gaussian             |            0.833 |             56/112 (50.0%) |                   0/48 (0.0%) |
| 4bitlabs block SSIM                 |            0.793 |             48/112 (42.9%) |                   0/48 (0.0%) |
| pixelmatch                          |            0.988 |            104/112 (92.9%) |                   0/48 (0.0%) |
| Global RGB RMSE                     |            0.952 |            104/112 (92.9%) |                   0/48 (0.0%) |
| Regional RGB RMSE                   |            1.000 |           112/112 (100.0%) |                   0/48 (0.0%) |
| Resemble.js                         |            1.000 |           112/112 (100.0%) |                   0/48 (0.0%) |
| looks-same (fixed default decision) |            0.833 |           112/112 (100.0%) |                 16/48 (33.3%) |
| ODiff                               |            0.984 |            104/112 (92.9%) |                   0/48 (0.0%) |
| **Regional SSIM + RGB guard**       |    — (two gates) |           112/112 (100.0%) |                   0/48 (0.0%) |

## Aligned near-duplicate verification

Use the first 24 sorted existing LIVE reference photographs, resized to 320×240. Twelve sources calibrate and twelve different sources evaluate. Same-source variants are copies, JPEG .85/.55, 3×3 blur, a one-pixel translation and a 75% resize roundtrip. Negatives are two other photographs within the same partition. Both sides of a negative stay out of the opposite partition. Source provenance defines the task; these are deliberately limited negatives, not hard look-alike negatives from a production collection. Higher damage means "different source".

| Method                              | Evaluation AUROC | Detected / planted changes | False alarms / accepted pairs |
| ----------------------------------- | ---------------: | -------------------------: | ----------------------------: |
| **SSIM.js default Gaussian**        |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| SSIM.js full-resolution mean        |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| Regional SSIM, 16×16                |            0.972 |               3/24 (12.5%) |                   2/72 (2.8%) |
| Regional SSIM, 32×32                |            0.985 |              22/24 (91.7%) |                   1/72 (1.4%) |
| Worst single SSIM window            |            0.979 |                0/24 (0.0%) |                   1/72 (1.4%) |
| SSIM.js Weber                       |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| SSIM.js Bezkrovny                   |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| BlazeDiff JS Gaussian               |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| BlazeDiff Rust Gaussian             |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| 4bitlabs block SSIM                 |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| pixelmatch                          |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| Global RGB RMSE                     |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| Regional RGB RMSE                   |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| Resemble.js                         |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| looks-same (fixed default decision) |            0.583 |             24/24 (100.0%) |                 60/72 (83.3%) |
| ODiff                               |            1.000 |             24/24 (100.0%) |                   0/72 (0.0%) |
| **Regional SSIM + RGB guard**       |    — (two gates) |             24/24 (100.0%) |                   2/72 (2.8%) |

Most continuous metrics, including plain RGB error, also separate these easy unrelated-photo negatives perfectly. This pilot establishes feasibility but no SSIM-specific advantage. It supports evaluating SSIM as a final verifier after a cheap hash or embedding retrieval stage. It does not measure retrieval, candidate-index cost, rotated/cropped content, independent captures or semantic equivalence. One-pixel alignment and resampling behavior remain task-specific.

## JPEG size / structural-quality selection

Encode each of the 24 thumbnails at eight fixed quality settings, decode, and compare with the original using default author-reference SSIM. Choose the smallest actual encoded file among candidates meeting each target. Baseline bytes come from the same encoder at quality .99; decoding and encoding do not count as SSIM execution. Every candidate is inspected rather than assuming scores are monotonic with encoder quality.

| Canonical SSIM target | Photos with a passing setting | Median bytes saved vs JPEG .99 | Median chosen JPEG quality |
| --------------------- | ----------------------------: | -----------------------------: | -------------------------: |
| 0.95                  |                         24/24 |                          70.5% |                        0.8 |
| 0.99                  |                         24/24 |                          38.2% |                       0.95 |

The target is a caller-selected numerical constraint, not a human pass/fail label. Results depend on content, encoder, chroma subsampling and image size; they do not establish that SSIM .99 means "visually lossless" or protect color-only changes. Video-frame quality checks can reuse this pattern for aligned frames, but temporal flicker and video codecs were not tested.

## How to use regional SSIM without changing the reference metric

Request `ssim(a,b,{downsample:false,map:true})`. Keep `.mssim` as canonical mean SSIM. Separately inspect a sliding square mean over `.ssim_map`; the study's [O(width × height) implementation](../benchmarks/applications/regions.mjs) finds the worst 16×16 or 32×32 region. Its output is a diagnostic aggregation with different pooling. It is not the authors' published mean SSIM.

For the full-resolution 11×11 configuration used here, a map region starting at `(left,top)` with size `w×h` covers input pixels `(left,top,w+10,h+10)`. This is the union of those local windows, not an exact segmentation of the defect. The region may include unchanged pixels. Downsampled maps need additional scale/origin mapping; this study avoids that ambiguity by disabling scaling for regional diagnostics.

Worst-region processing avoids diluting a small defect across the whole frame. It also makes nuisance sensitivity and region size matter. The RGB guard complements luminance SSIM and remains a separate application rule. Alpha is ignored by these probes; transparent inputs need a defined compositing policy. Arbitrary alignment, ignoring dynamic regions and color management are not automatic properties of SSIM.

## Quality-metric directions

The separate [fixed multi-scale and color-aware quality study](Quality-directions.md) recomputes predictions on all 964 existing human-rated distorted images. It tests different algorithms explicitly, while keeping this library's canonical SSIM contract intact.

## Measurement integrity and limits

All tools receive identical opaque RGBA pixels; encoded APIs receive PNG encodings of those pixels. Inputs and encoded buffers have hashes. Every result must be finite and identical across three repeated calls; inputs are hashed before and after. Source scripts, protocol, locks, current bundle and native binaries are fingerprinted before/after the study and rechecked by this report generator. The report independently reconstructs thresholds/confusion counts and AUROCs from raw pair scores and verifies stored aggregates. Seven research tests check rank ties, sliding windows against exhaustive rectangles, negative scores, color blindness, tie handling and calibration separation.

Timers have separate domains. Our core, pixelmatch and other RGBA APIs receive decoded pixels. Resemble/looks-same decode PNGs; ODiff also performs local IPC and writes a temporary diff PNG because its server API requires output. PNG encoding is outside all comparison timers. Three interleaved repeats are diagnostic timings, not independent-process warm throughput runs or a fair performance ranking between these domains. Use [the controlled library benchmark](Comparison.md) and [changing-pair Rust measurements](Rust-changing-images.md) for those claims.

The study is exploratory and small. Synthetic defect labels do not measure human noticeability, severity, accessibility or functional importance. Thresholds are not universal defaults. These templates are not an untouched real-application benchmark. Existing LIVE/IVC human-rating results remain separate [evidence](Reference-fidelity.md), as does the [learned-quality exploration](../benchmarks/applications/README.md#next-evidence).

## Reproduce

```sh
npm ci
npm run build
npm ci --prefix benchmarks/competitors
npm ci --prefix benchmarks/applications
node --test --experimental-test-isolation=none spec/research/applications.spec.mjs
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
node scripts/illustrate-applications.mjs
```

ODiff needs its supported local platform binary. The pinned snapshot paths currently target Linux x64; other platforms need their actual binding paths recorded rather than pretending native results exist. `--quick` is a smoke run and cannot generate this report. [Raw pairs, thresholds, failures and timings](../benchmarks/applications/results/study.json), [frozen policy](../benchmarks/applications/protocol.json) and [fixture construction](../benchmarks/applications/fixtures.mjs) are committed. Nothing in this private study ships with the consumer library.
