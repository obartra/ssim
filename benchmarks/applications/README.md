# Application study

This private package measures SSIM in screenshot regression, aligned photographic
duplicate verification and JPEG quality/size selection. It adds no library runtime
dependencies. See the [fixed protocol](protocol.json) before running and the
[generated report](../../docs/Applications.md) for results and limitations.

```sh
npm ci --prefix benchmarks/applications
node benchmarks/applications/study.mjs --quick
node benchmarks/applications/study.mjs
node scripts/report-applications.mjs
```

The existing root and private competitor dependencies must also be installed.
ODiff uses a local native process. Resemble.js 5.0.0's old optional Canvas is
explicitly overridden to Canvas 3.2.3. These adapters use encoded PNGs and include
decoding, unlike raw RGBA APIs. ODiff also requires writing a diff PNG. Their
timings are not used to claim a cross-library throughput win.

All fixtures are opaque. Source-image provenance labels are not human labels.
Screenshot acceptance policies are deliberate test assumptions. A regional SSIM
aggregation or RGB guard is a separate diagnostic, not canonical mean SSIM.

## Next evidence

The next confirmation needs independently labeled real screenshot defects,
different browser/font/DPR nuisance captures, hard duplicate negatives and a
new human-rated quality dataset. Candidate sources:

- [KADID-10k](https://database.mmsp-kn.de/kadid-10k-database.html): 81 source
  images, 25 distortion types and five levels, with subjective ratings. Its full
  image archive is about 3.1 GB; ratings alone are not a substitute for running
  the pixels through our metrics.
- [BAPPS](https://github.com/richzhang/PerceptualSimilarity): human pairwise
  perceptual judgments, including traditional and learned processing distortions.
  This tests a different task from LIVE/IVC rank correlation.
- A screenshot dataset with source-site groups, genuine functional bugs,
  annotated changed regions and matched nuisance-only captures. Thresholds must
  be calibrated on different sites from evaluation; report misses, false alarms,
  localization and cost, not only average similarity.

Compare MS-SSIM, DSSIM and learned perceptual metrics as separate algorithms.
Do not rename a modified pooling or color-aware hybrid as author-reference SSIM.
The separate `/workspace/ssim-quality-exploration` already found that a small model
can improve LIVE while regressing on IVC, so a new independent dataset matters
more than further tuning on those two corpora.

Potential engineering follow-ups are streamed regional aggregation without a full
returned map, explicit crop/ROI helpers, prepared-reference contexts for repeated
baselines, and color/compositing examples. Each needs measured utility and complete
numerical validation before adding to the public API.
