# Local reimplementation completion checklist

Completed local milestone scope: no pushes, unarchive actions, npm publication, or remote wiki edits.
A ten-minute progress review checks this list and continues the first incomplete item.
The final release can be locally ready without changing the archived remote repository.

- [x] Current Node/evergreen build, dependencies, native Node TypeScript tests, and package contract.
- [x] Validated RGBA/options API and independently tested large-window overflow correction.
- [x] Modular preparation/result/validation pipeline with preserved public entry points and API.
- [x] Fused JavaScript Weber kernel with measured allocations/timing and full parity checks.
- [x] WASM and a local Go executable evaluated end to end; both removed/not shipped because measured speed did not justify them.
- [x] Chromium, Firefox, and WebKit plus current/previous Chrome, Edge, and Firefox vendor builds verified locally; actual Safari and hosted/platform CI remain release checks.
- [x] Remaining research/generation scripts replaced with supported reproducible commands or explicitly archived with working replacements.
- [x] README, wiki files, migration, numerical validation, performance, and completion/release docs aligned.
- [x] Clean installation, lint, build, source/test typechecks, full numerical tests, coverage, packed consumers, and available browsers pass.
- [x] Final local review artifacts refreshed, remaining external release steps documented, ten-minute automation disabled, goal completed.

## Checkpoint log

- 2026-11-28 20:29 UTC: Goal and ten-minute reviews enabled. Existing evidence: native Node suite 164 passed; native unit coverage 100% lines/branches/functions; minimum Node 22.14 unit cases pass; package/browsers pass for Chromium/Firefox. WebKit host libraries, legacy generation scripts, core allocation rewrite, and optional WASM remain.

- 2026-11-28 20:39 UTC: Modular preparation/result/validation is implemented. Fused JS keeps exact maps and cuts typed-buffer allocation estimates roughly in half. Local unscaled timings are about 4–5x faster than npm 3.5.0. An explicit in-process WASM implementation now builds from auditable WAT, matches JS in Node, and passes both ESM/CJS packed consumers plus Chromium/Firefox. No service or implicit network request is introduced. Remaining: measured WASM comparison, supported research CLI, release workflow/files, final full checks/docs.

- 2026-11-28 20:49 UTC: WASM was removed at the user's direction after its final end-to-end measurements did not beat JS meaningfully. A checksum-verified Go 1.27.4 temporary executable matched the maps but was slower including startup/transfer, so no binary is included. WebKit now passes using extracted /tmp libraries and an unmodified-runtime wrapper; system packages/vendor files remain unchanged. Research CLI and guarded manual OIDC workflow are written; final docs and full validation are next.

- 2026-11-28 20:59 UTC: Core implementation is finished. Full native suite: 170 passed; unit/native coverage: 100% lines/branches/functions; installed-tarball checks pass; all six Chromium/Firefox/WebKit checks pass. Final JS benchmark shows about 4–6x speedups, including default downsampling. Eleven direct dev dependencies remain; only TypeScript 6.0 (eslint-supported range) and Node 22 type definitions are intentionally behind latest major. Final packaging/runtime checks and local artifacts are in progress.

- 2026-11-28 final validation: clean installation/lint/build/typechecks and 170 full tests pass; 164 unit tests reach 100% native V8 lines/branches/functions and also pass on Node 22.14 and 26.13.1. Packed consumers and all six browser cases pass. The final research/release tool checks pass after strict metadata validation. Documentation and local wiki now reflect the finished implementation. No implementation blockers remain; hosted CI, real Safari/Edge, upstream unarchive, and publisher configuration remain explicitly external release work. Next: create review artifacts, disable periodic review, and close the local goal.

- 2026-11-28 21:07 UTC: Local checklist complete. Prepared `/workspace/ssim.js-4.0.0-next.0.tgz`, `/workspace/ssim-modernization.patch`, and `/workspace/ssim-wiki-refresh.patch`. Package contents inspected; expected builds/declarations/docs present and no WASM/Go shipping artifacts. Periodic review disabled successfully and the active local SSIM goal marked complete. No local implementation blockers or unfinished checklist items remain. External release steps are recorded in Release.md; no remote changes or publication occurred.

## Default-kernel and contributor-agreement follow-up

The completed modernization above is the baseline for this follow-up. Remote work
remains excluded; repository/App activation is prepared for the owner.

- [x] Confirm the default Weber contribution and historical signing evidence.
- [x] Preserve the original CLA text, gist revision, and content hash.
- [x] Prepare default-local setup tooling and an additive App-bound CLA ruleset.
- [x] Test local planning, guarded activation, and refusal of missing/forged/stale statuses.
- [x] Implement O(width) rolling moments and direct mathematical window regressions.
- [x] Record final timings, full tests/coverage, packed consumers, browser validation, and updated review artifacts.

Follow-up complete locally: 174 full native tests pass; 168 unit tests pass on
Node 22.14, 24.22.3, and 26.13.1; native unit coverage remains 100% for lines,
branches, and functions. All 144 packed compatibility configurations and all six
Chromium/Firefox/WebKit checks pass. Repeated isolated benchmark output is recorded
in `benchmarks/weber-rolling-node24.json`: about 6–7x faster than npm 3.5.0 across
four cases, with 15%/33% further improvements over the prefix candidate at unscaled
1024x768/1080p. Moment storage is O(width), 40,960 bytes at width 1024.

The original Dan Weber contribution and CLA Assistant confirmation are linked in
Contributors.md. CLA.md preserves the live gist revision verbatim and is excluded
from formatting; the setup tool verifies its hash, live source revision, provider,
and signed test PR before applying a separate App-bound merge rule. The default
plan is local, and all activation tests use fixtures. No remote activation was
attempted. The tarball/source/wiki patches are refreshed for this follow-up, and
`/workspace/ssim-prefix-baseline.mjs` preserves the previous benchmark candidate.
No unfinished local implementation items remain. App installation, real signing
flow and repository rule activation remain owner work under the local-only scope.
The completed goal's periodic automation remains disabled.

## Release follow-through — 2026-11-29

The user authorized the remaining upstream/release actions. Concrete status and
access/approval evidence are in [Release status](Release-status.md).

- [x] Review the release candidate and fix Windows npm subprocess portability.
- [x] Verify current/previous vendor Chrome, Edge, and Firefox builds.
- [x] Validate the new W3C suite with actual Edge/Firefox; prepare actual Safari CI.
- [x] Prepare Windows/macOS package CI and restrict publication to the default branch.
- [x] Validate workflows with actionlint; rerun native, coverage, package, and engine gates.
- [x] Prepare precise release-environment templates and review/submission artifacts.
- [ ] Unarchive repository and submit commits/PR/wiki changes (integration returns 403).
- [ ] Run hosted platform/Safari CI and the real hosted CLA signing/enforcement flow.
- [ ] Obtain explicit approval to apply the proposed npm environment policy (automatic review rejected the write).
- [ ] Configure npm trusted publishing and publish/verify the prerelease (no npm authentication here).

All available local checks pass: 174 full tests, 168 unit tests with 100% native
line/branch/function coverage, 144 packed compatibility configurations across five
entry points, six standard engine checks, and the documented vendor release checks.
No upstream mutation or publication succeeded. The release environment templates
remain unapplied after automatic approval review rejected their creation.

## README and comparison follow-up — 2026-11-29

- [x] Reorganize README around runnable quick start, file/browser use, score/map interpretation, and library choice.
- [x] Pin comparison libraries in an isolated private benchmark project; keep production dependencies at zero.
- [x] Measure three isolated rounds on seven hashed fixtures, consuming returned maps and validating related adapters.
- [x] Include native Rust, sparse-window SSIM, and pixel-count alternatives; bound all speed claims to measured workloads.
- [x] Generate the comparison report/SVG and guard report updates against quick/stale-build/stale-lock data.
- [x] Remove per-window Bezkrovny copies with exact score/map regressions and unchanged scientific fixtures.
- [x] Verify actual README examples, 175 full tests, 169 unit cases on Node 22/24/26, 100% native coverage, packed consumers, and browser engines.
- [x] Refresh local wiki/review/package artifacts. Remote release/approval blockers remain unchanged.

The final map-consuming comparison shows lower median latency than the tested
BlazeDiff JS dense-box path on all seven fixtures. Native Rust is faster on all
seven dense comparisons. Pixel counts and sparse-window scores remain different
workloads; there is no unqualified fastest-image-comparison claim. Raw samples,
exact package versions, source/input hashes, and hardware accompany the README.

## Direct-moment optimization and documentation follow-up — 2026-11-29

- [x] Profile RGBA preparation and rolling SSIM; compare Rust/JS implementation costs.
- [x] Fuse retained grayscale/downsampling, use compact planes, test packed conversion over all RGB colors, and preserve unaligned-view fallback.
- [x] Replace Gaussian MATLAB matrix chains with five direct weighted moments and a bounded row ring.
- [x] Improve Weber pooling/pixel access, preserving moment quantization; document 1e-12 numerical compatibility instead of bitwise equality.
- [x] Remove unused MATLAB/downsample/prefix helpers and helper-only tests; retain independent/scientific/full-map coverage.
- [x] Fetch upstream wiki without overwriting local work; prepare reader paths and credential/access inventory without accessing secret values.
- [x] Audit root and isolated comparison dependencies; zero known advisories, deliberate TypeScript/Node-types pins recorded.
- [x] Finish isolated competitor and actual-engine before/after measurements; refresh generated claims/chart.
- [x] Run final corpus, full suite, coverage, package, runtime, and browser gates; refresh source/wiki artifacts.

2026-11-29 13:26 UTC checkpoint: the direct kernels and compact preparation are
implemented. A first 269-pair corpus run checks both grayscale modes and all four
algorithms (2,152 comparisons, over 105 million map values). Gaussian/block results
match 3.5.0 exactly; Weber maximum map/mean errors are 2.22e-16/1.79e-14. Independent
formula and fractional-window regressions pass. Previous unit coverage checkpoint
passes 97 tests with 100% lines/branches/functions; final rebuilt-candidate gates
remain. Full isolated comparisons are running. No new local blocker; remote access
and precise environment-policy approval blockers remain as previously documented.

2026-11-29 13:37 UTC checkpoint: full suite 103/103, unit cases 97/97 on
Node 22.14/24.22.3/26.13.1, and native coverage 100% lines/branches/functions.
All 144 packed configurations across five entry points pass, as do standard
Chromium/Firefox/WebKit and current/previous Chrome, Edge, Firefox builds plus
Edge's native WebDriver check. Before/after browser throughput improves every
measured case; all four algorithm timings improve. The expanded isolated report
now includes both Gaussian modes and fingerprints the entire timing harness;
stale-harness rejection is exercised. Full-corpus validation targets 1,201 image
pairs (all LIVE records as well as IVC/Lena/aspect ratio) and is paused only during
timed comparisons. Next: finish those runs and refresh documentation/artifacts.

2026-11-29 13:49 UTC checkpoint: the expanded benchmark completes all fifteen
profiles in three isolated rounds. The latest candidate wins all seven tested JS
dense comparisons (39–60% less latency) and three of seven native dense cases;
1080p is 39.09 ms versus native 55.44 ms. Changes in close native rankings between
runs remain visible rather than selecting the most favorable run. New independent
one-pixel/all-four and aligned-uniform-window equivalence tests pass. Final totals
are 105 full tests, 99 unit cases, 100% native coverage, Node 22/24/26, packed
consumers, all standard/vendor engines, and actionlint. The full corpus has passed
1,120 pairs; only completion of that report and final artifacts remain. Periodic
automation from the original goal remains disabled; this active turn performs the
progress reviews and implementation. No remote changes have occurred.

2026-11-29 13:50 UTC final checkpoint: full corpus completes 1,201 pairs, 9,608
comparisons, and 573,596,420 compatibility map values. All modes preserve their
reference outputs (Gaussian/block exact; Weber maximum map/mean error
2.22e-16/1.84e-14). Gaussian sibling maps/means agree to 4.45e-12/2.03e-13;
uniform/coarse weighting differences are quantified, not hidden. All available
local checks pass, and documentation/wiki/navigation/access inventory plus local
review artifacts are refreshed. No unfinished local implementation item or blocker
remains. Actual Safari/hosted platform CI, upstream administration, CLA activation,
and publishing remain the documented external access/approval steps. Original
periodic automation remains disabled.

## Broader-library and all-mode optimization — 2026-11-29

- [x] Survey additional independent implementations and inspect API/numerical differences.
- [x] Prototype and measure shared row streaming, homogeneous Gaussian planes, and exact byte-block moment algebra; discard regressing Gaussian indexing/unrolling probes.
- [x] Add scikit-image compiled Gaussian/uniform comparisons and browser scalar/SIMD Canvas comparisons; validate adapters on shared inputs.
- [x] Pass expanded 102-case unit suite, source/test typing, and lint.
- [x] Complete full isolated timing rounds for Node, scientific references, and browser/Canvas paths across all four algorithms.
- [x] Rerun full corpus, coverage, packed consumers, minimum/current runtimes and available browser gates.
- [x] Update numerical/memory/performance docs, local wiki, and review artifacts.

2026-11-29 14:51 UTC checkpoint: shared preparation streams contiguous byte rows;
Gaussian kernels normalize/reuse Float64 planes for monomorphic loads; small byte
Bezkrovny blocks use scaled integer moments, with centered fallback for fractional,
large, or custom-constant cases. Probe gains cover all modes, strongest in the
reference Gaussian path. Both scientific and scalar/SIMD browser adapters pass
quick validation. Full measurements and final numerical gates remain. Source and
wiki edits stay local; prior remote access/policy blockers are unchanged.

2026-11-29 15:17 UTC checkpoint: all four timing tracks complete and fingerprint
the same final bundle. All modes improve on the larger paired Node automatic
cases; small cases and some Chromium separable cases regress, and the report
shows those limits. Retain `fast`: it beats `original` on all seven Node fixtures
and all six matched browser cases. Full suite 108/108, unit cases 102/102 on
Node 22/24/26, native coverage 100%, packed configurations 144 across five entry
points, and all available standard/vendor browsers pass. Full corpus has passed
940 pairs; numerical report finalization, wiki sync, and local artifacts remain.

2026-11-29 15:20 UTC final checkpoint: all 1,201 corpus pairs pass (9,608
comparisons; 573,596,420 map values). Both Gaussian modes remain exact against
3.5.0. Byte-block Bezkrovny maximum map/mean drift is 3.89e-15/3.33e-16; Weber
remains 2.22e-16/1.84e-14. Independent scientific Gaussian mean drift is at most
9.44e-15. All available local gates pass; numerical/memory/performance docs, local
wiki, and source/package/review artifacts are refreshed. The larger paired Node
cases improve in all four modes, with engine-specific regressions retained in the
report. No new local blocker or unfinished implementation item remains. Prior
external access/platform/activation steps are unchanged, and no remote write or
publication was performed. The original periodic automation remains disabled.

## Author-reference fidelity — 2026-11-29

- [x] Verify primary MATLAB source and published LIVE/IVC score files against author downloads, byte for byte.
- [x] Trace the historical even-box sampling-origin mismatch and rounded luminance coefficients independently.
- [x] Add an explicit `gaussian` author profile, keeping existing modes/defaults and their historical outputs compatible.
- [x] Cover aligned preparation, explicit even Gaussian windows, piecewise zero-constant handling, published-score regressions, and centered full-map moments independently.
- [x] Complete all 1,167 published author-score comparisons, competitor accuracy and human-opinion correlation analysis.
- [x] Measure final author Gaussian throughput against relevant JavaScript/native alternatives.
- [x] Finish final runtime/package/browser gates, documentation/wiki, and local review artifacts.

2026-11-29 15:46 UTC checkpoint: the legacy Gaussian path differs from author
LIVE scores by up to 0.04696. A phase-correct imfilter origin and precise MATLAB
luminance coefficients remove the discrepancy in the probe cases. The new
`gaussian` profile selects those settings and the separable kernel; it also honors
the author's piecewise equation when constants vanish. Existing defaults remain
compatible. Primary MATLAB and both published score MAT files are byte-identical
to the author downloads. 113 full tests and 107 unit cases pass with 100% native
coverage; a further independent centered-map regression is added. Full reference
validation (including competitor public pipelines) is running; final speed and
release artifact refresh follow. All work remains local.

2026-11-29 15:51 UTC checkpoint: all 1,167 author-published LIVE/IVC records pass
(maximum mean-score error 7.25e-14; mean absolute error 6.01e-15). Both published
subjective correlations reproduce exactly at recorded precision: LIVE SRCC/KRCC
0.9479038/0.7962907, IVC 0.9018200/0.7223055. IVC order is recovered from original
MOS.xls Sheet2 and independently checked against every supplied opinion value.
The legacy Gaussian profile has maximum IVC drift 0.1216 and SRCC 0.8442. Source
goldens remain unmodified. 114 full tests and 108 unit cases pass with 100% native
coverage; packed consumers and available standard/vendor browsers pass. Final
17-profile isolated throughput rounds are running; docs/wiki/artifacts follow.

2026-11-29 16:00 UTC checkpoint: full three-round isolated throughput completes
17 profiles on seven fixtures. The author Gaussian profile beats tested BlazeDiff
JS Gaussian on 7/7 (1.39–4.32x); native Rust Gaussian is faster on 7/7. Legacy
compatibility is rechecked on 269 stratified pairs, both grayscale versions and
all four old modes, with no mismatch beyond the existing tolerance. Browser
WebDriver now includes two author-profile configurations (37 per build), passing
both Firefox versions and Edge alongside current/previous Chrome/Edge and all
standard engines. Final declaration/coverage/package checks, wiki sync and artifact
refresh are in progress. No source data, remote state or publication changed.

2026-11-29 16:03 UTC final checkpoint: author-reference scope is complete locally. All
1,167 published scores pass within 7.25e-14, both published opinion correlations
reproduce, all 17 benchmark profiles complete, and the current-bundle legacy
stratified corpus passes. Full suite 114, unit cases 108, native coverage 100%,
Node 22/24/26, 144 legacy plus three author-profile packed configurations across
five entry points, all standard/vendor browser gates, expanded WebDriver, typing,
lint, workflow/release guards, figure/link checks and matching-bundle report guards
pass. Local wiki, package, source patches/bundles and review summary are refreshed.
No unfinished local author-reference item remains. Defaults and legacy names stay
compatible; use `gaussian` for the canonical reference profile. Remote access,
protected-environment approval, actual Safari/hosted jobs and publication remain
the previously documented external steps; no remote mutation was performed.

## Evidence integrity and parallel learned-metric exploration

- [x] Spawn the explicitly requested learned-metric task in its own workspace; keep library/wiki ownership separate.
- [x] Capture reference harness/adapters/fixture fingerprints before and after measurement; record complete profile settings.
- [x] Check raw timing rounds, samples and medians plus per-image accuracy aggregates before generating claims.
- [x] Reject modified goldens, opinion labels, weakened tolerances and forged summaries through negative regressions.
- [x] Add analytical negative-SSIM regression and controlled mean/CoV pooling comparison.
- [x] Refresh full reference evidence without changing any score, aggregate or library bundle.
- [x] Complete final checks and refresh local source/wiki/package/review artifacts.

2026-11-29 16:18 UTC checkpoint: the independent model task is isolated under
`/workspace/ssim-quality-exploration`, with grouped content splits and cross-dataset
evaluation. Its initial gains on LIVE do not transfer reliably to IVC; experimental
weights are not adopted. Core library work independently hardens evidence integrity
and demonstrates CoV-versus-mean semantics with an explicit public-option control.
Full native suite passes 118 cases; final coverage/artifact refresh is in progress.
Every author-reference score and aggregate remains identical to commit 676e754;
only provenance metadata expands. No library algorithm/default or remote state changes.

2026-11-29 16:20 UTC evidence checkpoint: full suite 118/118; native unit suite 112/112
on Node 22/24/26 with 100% lines/branches/functions. Lint, typing, raw-evidence
consistency and current source fingerprints pass. A fresh full reference run
produces byte-identical score vectors/aggregates to the preceding run, with
expanded provenance only. Analytical controls show that mean-pooling configuration
restores negative checkerboard SSIM in the comparator; alternative CoV pooling
is explicitly documented. Library bundle remains 4225b674; no runtime algorithm,
default, production dependency, or previously measured timing changes. Local
wiki/package/review artifacts are refreshed; the separate learned-metric report
remains outside the library. Remote scope is unchanged.

## Wiki content audit — reopened after user review

The earlier completed flags covered implementation and a partial documentation
refresh. They did not establish a deep review of every historical wiki claim.
That completion statement was too broad. The user identified this remaining local
work; [Wiki review](Wiki-review.md) records the page-by-page scope and corrections.

- [x] Read all five original upstream pages and audit all 20 prepared wiki pages.
- [x] Correct superseded reference-discrepancy explanations and preserve old text/plots as history.
- [x] Clarify versions, profiles, API input/output, geometry, negative scores and MSSIM/MS-SSIM.
- [x] Separate current performance/release evidence from older milestones.
- [x] Add committed sources for every wiki page and local-only synchronization/drift/link checks.
- [x] Execute literal native-browser and worker examples in all three engines using rectangular inputs.
- [x] Finish final formatting/source/wiki checks and refresh local review artifacts.

No remote wiki edit, source image/golden change, library algorithm/default change,
or publication is part of this audit. Future completion claims must identify the
reviewed scope instead of implying that every possible improvement is exhausted.

Wiki audit verification: read-only upstream fetch still resolves to 7bba898 (2020-09-02).
All five original bodies are archived verbatim with checksums. All 20 prepared
pages have committed sources, valid local targets/assets/anchors and an exact
rendered match in the local wiki. Three synchronization regressions and nine
standard browser checks pass, including literal module/worker examples on 16x24
inputs. The Node/Sharp CLI also preserves those dimensions and matches its
closed-form score. Lint, source/test typing and actionlint pass. The core bundle
remains 4225b674; no algorithm, source image or scientific golden changed. This
content audit is a scoped completion statement, not a claim that further design,
performance, release or documentation improvements are impossible. All edits stay local.

README follow-up: the chooser now lists all five profiles, candidate installation
uses an explicit local tarball, and browser build guidance distinguishes stable
3.5.0 from the candidate. The packed-package gate executes the literal README quick
start and verifies the documented score/map dimensions on Node 22, 24 and 26;
all 144 legacy configurations and three author-profile configurations still pass
across five entry points. Wiki Home links the candidate instructions, and the wiki
plan describes the committed sources/checks. No runtime algorithm or dependency changed.

## Version 4 product direction and local demo

The user clarified the goal: reproduce the authors while improving JavaScript
speed, with the current README focused on the new version. `legacy/v3` preserves
the original release line, `codex/modernize-ssim` preserves earlier rewrite work,
and `main` contains version 4. The default is the author-reference Gaussian
profile; selecting Weber retains the old default pipeline. Symmetric pairing
uses all Gaussian taps and Float64 moments. The initial branch-heavy pairing
probe was slower and discarded; the specialized implementation passed centered
mathematical checks and the full published-score gate. An exact-order direct-loop
probe gave no reliable original-mode win, so the legacy original kernel is retained.

A separate dependency-free browser entry restores convenient image loading while
keeping decoding outside core timing. The static demo supports Einstein samples,
custom uploads, profile maps, worker benchmarks, cancellation and downloadable raw
results with source/input hashes. Comparator tools remain private development
inputs and are excluded from the consumer library. Managed preview startup reached
the server after its host/port-argument repair, but browser relay readiness failed;
visual UI QA remains an explicit verification limit. All work stays local.

Final v4 evidence: 1,167 published scores pass (maximum mean error 8.18e-14), with
unchanged LIVE/IVC rank correlations. All 269 stratified legacy image pairs pass;
118 full tests and 112 unit cases with 100% native core coverage pass on Node 24.
Installed-package and independent Gaussian/legacy checks also pass on Node 22/26.
All 12 engine checks and the built Einstein demo-worker integration pass. Full
three-round comparison measures author Gaussian 2.19–5.06x faster than the pinned
BlazeDiff JS Gaussian path on all seven fixtures; native Rust remains faster.
README accuracy/timing sections, plots, all 20 local wiki pages, bundle sizes and
review artifacts are refreshed from matching source fingerprints. The complete
core is 11,529 minified bytes / 4,831 gzip bytes; the optional browser entry,
including core, is 12,069 / 5,099 bytes. Runtime dependencies remain zero.

Consumer packaging excludes documentation/research reports, demo files and private
comparators. The verified v4 tarball is 93,038 bytes (399,240 bytes unpacked).
Optional browser exports and the literal README quick start pass in installed
consumers; archived v3/rewrite work remains on separate local branches.

## Precision / performance exploration

The user requested measured impact, precision and combinations for all proposed
directions. Work remains isolated under `benchmarks/precision`; the core bundle,
consumer dependencies and public APIs remain frozen.

- [x] Implement fused preparation, static filtering, reusable workspace, typed maps, score-only calls and reference caches.
- [x] Implement scalar Float64, Float64/Float32 SIMD and combined cached SIMD WASM prototypes.
- [x] Finish full published-score / adversarial / complete-map validation.
- [x] Finish isolated three-round timings and three-engine checks.
- [x] Generate and verify the precision/impact/combination report and review artifacts.

The study covers 25 configurations, 1,167 author records, 20 adversarial and seven
benchmark pairs. Nineteen configurations are bit-identical to the full-map baseline
on all checked scores/maps. Float64 SIMD plus cached reference and score-only output
measures 1.99–4.11x faster on seven fixtures; exact ordinary-map SIMD 1.00–2.28x.
Node and isolated/batched Chromium/Firefox/WebKit measurements are retained with
raw samples, source hashes, compile flags, setup costs and independent aggregate
checks. The source baseline is commit 804eb56 / bundle ed1d0fa3. Approximate
variants are documented separately; the core is unchanged at this study checkpoint.

The user explicitly chose score-by-default with an opt-in local map. That follow-up
will preserve the mean-score calculation and keep full-map validation available.

## Score-only default (user-selected follow-up)

- [x] Return `.mssim` by default and make `{ map: true }` opt into a typed, required-map result.
- [x] Skip full-map allocation for every algorithm while preserving its pooling arithmetic.
- [x] Pass 121 full numerical tests and 115 native unit cases with 100% core coverage.
- [x] Finish current-bundle author, legacy-map, package/browser/demo and performance checks.
- [x] Update current guides, bundle sizes, evidence and local review artifacts.

Final score-default verification: all 1,167 published means are bit-identical to
the frozen full-map baseline; maximum author-score error remains 8.18e-14.
All 269 current legacy-map pairs, 121 full tests / 115 unit cases with 100% native
coverage, 12 engine checks and the Einstein demo worker pass. Node 22/26 each pass
11 targeted score/Gaussian/legacy tests and installed-package/type checks. Explicit
maps retain their previous values; default calls avoid full-map allocation for all
five modes. Current core bundle is 89e08cd7, 11,985 minified / 5,030 gzip bytes,
with zero runtime dependencies. The WASM/cache prototypes remain research only.

The final score-default consumer tarball is 95,685 bytes (418,199 unpacked);
research, documentation and comparator payloads remain excluded. The frozen
precision study is preserved at 83fd733 on `research/precision-study`.

## Independently measured Rust / changing-image follow-up

- [x] Measure the current score default, exact JS contexts, exact SIMD and native Rust ourselves.
- [x] Rotate distinct image pairs and count reference-context rebuilds inside every changing-reference call.
- [x] Separate stable-reference, same-pair and identical-pixel/different-buffer controls.
- [x] Verify every non-Rust pool score bit for bit, input immutability and before/after source/binding hashes.
- [x] Independently recompute all sample medians and errors; publish raw data and a reproducible report.

The final run uses four modes, five implementations, seven fixtures and three
isolated process rounds (60 runs; 36 timing samples per fixture/mode/implementation).
The primary workload rotates eight predecoded pairs whose contents change while
preserving the base pair's local-edit relation. Exact uncached SIMD takes
2.07–3.55× native Rust's latency; exact cached SIMD with a genuinely fixed reference
takes 1.39–1.93×. Neither wins a fixture against Rust in these two modes. Same-pair
and rotating-buffer controls expose substantial workload sensitivity, so the
report does not infer arbitrary-pair performance from repeated-pair results.

The current public API caches neither scores nor reference statistics. Research
reference contexts own prepared samples and two Gaussian fields; changing the
reference invalidates those fields and their rebuild is timed. All non-Rust
pool scores are bit-identical to the current author-reference JavaScript.
The pinned native Gaussian pipeline's separately measured published-score error
remains distinct from its speed result. The 11×11 research specialization preserves
the authors' default weights; production JavaScript supports custom window sizes.
See [the report](Rust-changing-images.md) and its raw/source links. No runtime,
consumer dependency or remote state changed in this follow-up.

Verification: report generation checks all 5,040 sample values and recomputes every
median/error aggregate; all 11 research ownership/recomputation tests pass. Lint,
20 wiki source/link checks, three wiki workflow tests, exact local wiki sync and
repository Markdown file-target checks pass. Full runtime/consumer suites retain
the preceding checkpoint evidence because runtime and packaged inputs are unchanged.

## Measured applications and quality directions

- [x] Add isolated current ODiff/Resemble/looks-same comparators; override obsolete optional Canvas and audit the lockfile.
- [x] Run 704 application pairs with three recomputations per tool, immutable-input checks and source/native fingerprints.
- [x] Evaluate two screenshot policies, aligned duplicate verification and actual JPEG byte/SSIM selection with distinct calibration/evaluation sources.
- [x] Implement O(width × height) sliding regional diagnostics and compare with exhaustive mathematical tests.
- [x] Measure four fixed quality profiles on all 964 existing human-rated distorted images; disclose invalid outputs and common-record coverage.
- [x] Independently verify classifications, AUROCs and SciPy ranks; retain paired content bootstrap intervals and source-checked illustrations.
- [x] Document measured applications and limits in README and the 21-page local wiki; keep all runtime algorithms/dependencies unchanged.

Under the lossless screenshot policy, default mean detects 40/112 planted defects;
16×16 regional aggregation detects 96/112, both with 0/32 evaluation false alarms.
The remaining misses are equal-luminance color changes. Regional RGB alone and the
hybrid both detect 112/112, as do the dedicated pixel tools in this simple policy;
this pilot demonstrates no superiority or incremental hybrid benefit. Default
SSIM separates the constructed duplicate cases perfectly, but so do most other
continuous metrics: harder real-world negatives remain necessary. Across 24 JPEG
thumbnail sweeps, a .99 SSIM constraint saves median 38.2% of bytes against JPEG
quality .99; this is not an independent human-acceptability guarantee.

The pinned native MS-SSIM has LIVE/IVC Spearman .950811/.859713 against canonical
.947904/.901820. Fixed Lab/chroma variants perform worse; Lab/MAD yields 21 invalid
LIVE outputs, reported explicitly. The full available and common-finite samples
are both retained; bootstrap comparisons condition on fixed choices and existing
data. No new algorithm is promoted on these results. Next evidence requires a
separate human-rated corpus and labeled real-site defects/nuisance captures; the
controlled synthetic probes cannot establish universal perceptual quality.

All 18 research tests (seven new, eleven existing) and three wiki workflow tests
pass. Report generators recompute raw aggregates; source/binary hashes, 21 wiki
sources/links and exact local synchronization pass. Core bundle remains 89e08cd7
and consumer dependencies remain zero. Full runtime/browser validation retains
the preceding unchanged-code evidence; packaging is refreshed for README changes.
See [applications](Applications.md) and [quality directions](Quality-directions.md).

Final follow-up checks: lint, 18 research cases, all three wiki workflow cases,
21 managed wiki sources/synchronization and repository Markdown targets pass.
Installed consumers retain all 144 legacy and three author-profile configurations
across five entry points; the literal README quick start passes. The refreshed
consumer tarball is 96,206 bytes (420,143 unpacked), with all research/benchmark
dependencies and reports excluded. No remote writes occurred.
